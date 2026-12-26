import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';
import {
  db,
  OperationType,
  handleFirestoreError,
  sanitizeFirestoreId,
  buildRtcSignalDocId,
  writeRtcSignalInFirestore,
  deleteRtcSignalInFirestore,
  RoomMusicFirestoreState,
} from './firebase';
import { getBuiltInTrackById } from './builtInTracks';
import { LocalMusicTrack } from './deviceMusicStore';
import {
  BufferSourceAudioTrack,
  createBufferSourceAudioTrack,
} from './bufferMusicTrack';
import { Seat, User } from '../types';

const RTC_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
];

const OPUS_TARGET_BITRATE_BPS = 128_000;
const ADAPTIVE_JITTER_BUFFER_SEC = 0.08;

/**
 * Optimizes WebRTC SDP for crystal-clear, stutter-free 48kHz Opus voice:
 * - usedtx=0 prevents mid-sentence syllable clipping/chopping ("atak atak kr")
 * - useinbandfec=1 recovers lost packets smoothly on mobile networks
 * - maxaveragebitrate=128000 upgrades audio from default ~32kbps to HD studio clarity
 */
function tuneOpusAudioSdp(sdp: string): string {
  if (!sdp || !sdp.includes('opus/48000')) return sdp;
  const lines = sdp.split('\r\n');
  const opusPts = new Set<string>();

  for (const line of lines) {
    const match = line.match(/^a=rtpmap:(\d+)\s+opus\/48000/i);
    if (match?.[1]) {
      opusPts.add(match[1]);
    }
  }
  if (opusPts.size === 0) return sdp;

  const desiredParams: Array<[string, string]> = [
    ['minptime', '10'],
    ['useinbandfec', '1'],
    ['usedtx', '0'],
    ['maxplaybackrate', '48000'],
    ['maxaveragebitrate', String(OPUS_TARGET_BITRATE_BPS)],
    ['cbr', '0'],
    ['stereo', '1'],
    ['sprop-stereo', '1'],
  ];

  const applyParams = (existingRaw: string): string => {
    const map = new Map<string, string>();
    const order: string[] = [];
    for (const part of existingRaw.split(';')) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      const eq = trimmed.indexOf('=');
      if (eq > 0) {
        const k = trimmed.slice(0, eq).trim().toLowerCase();
        const v = trimmed.slice(eq + 1).trim();
        if (!map.has(k)) order.push(k);
        map.set(k, v);
      } else {
        if (!map.has(trimmed)) order.push(trimmed);
        map.set(trimmed, '');
      }
    }
    for (const [k, v] of desiredParams) {
      if (!map.has(k)) order.push(k);
      map.set(k, v);
    }
    return order
      .map((k) => {
        const v = map.get(k);
        return v === '' ? k : `${k}=${v}`;
      })
      .join(';');
  };

  const foundFmtp = new Set<string>();
  const outLines: string[] = [];

  for (const line of lines) {
    const fmtpMatch = line.match(/^a=fmtp:(\d+)\s+(.*)$/i);
    if (fmtpMatch && opusPts.has(fmtpMatch[1])) {
      foundFmtp.add(fmtpMatch[1]);
      outLines.push(`a=fmtp:${fmtpMatch[1]} ${applyParams(fmtpMatch[2])}`);
      continue;
    }
    outLines.push(line);
    const rtpmapMatch = line.match(/^a=rtpmap:(\d+)\s+opus\/48000/i);
    if (rtpmapMatch && opusPts.has(rtpmapMatch[1]) && !foundFmtp.has(rtpmapMatch[1])) {
      // If fmtp didn't exist before rtpmap, check ahead; if none exists anywhere, append after rtpmap
      const pt = rtpmapMatch[1];
      const hasFmtpLater = lines.some((l) => l.startsWith(`a=fmtp:${pt} `));
      if (!hasFmtpLater) {
        foundFmtp.add(pt);
        outLines.push(`a=fmtp:${pt} ${applyParams('')}`);
      }
    }
  }

  return outLines.join('\r\n');
}

async function configureAudioSenderParameters(pc: RTCPeerConnection): Promise<void> {
  try {
    const senders = pc.getSenders();
    for (const sender of senders) {
      if (sender.track?.kind !== 'audio') continue;
      if (typeof sender.getParameters !== 'function' || typeof sender.setParameters !== 'function') {
        continue;
      }
      const params = sender.getParameters();
      if (!params.encodings || params.encodings.length === 0) {
        params.encodings = [{}];
      }
      params.encodings = params.encodings.map((enc) => ({
        ...enc,
        maxBitrate: OPUS_TARGET_BITRATE_BPS,
        priority: 'high',
        networkPriority: 'high',
      }));
      await sender.setParameters(params).catch(() => {});
    }
  } catch {
    // Some WebViews disallow updating certain encoding fields
  }
}

function configureAudioReceiverJitterBuffer(receiver?: RTCRtpReceiver | null): void {
  if (!receiver) return;
  try {
    const ext = receiver as RTCRtpReceiver & {
      playoutDelayHint?: number;
      jitterBufferTarget?: number;
    };
    if ('playoutDelayHint' in ext) {
      ext.playoutDelayHint = ADAPTIVE_JITTER_BUFFER_SEC;
    }
    if ('jitterBufferTarget' in ext) {
      ext.jitterBufferTarget = Math.round(ADAPTIVE_JITTER_BUFFER_SEC * 1000);
    }
  } catch {
    // Ignore unsupported receiver properties
  }
}

async function acquireHighQualityMicStream(): Promise<MediaStream> {
  const hdConstraints: MediaTrackConstraints & { voiceIsolation?: boolean } = {
    echoCancellation: { ideal: true },
    noiseSuppression: { ideal: true },
    autoGainControl: { ideal: true },
    sampleRate: { ideal: 48000 },
    sampleSize: { ideal: 16 },
    channelCount: { ideal: 1 },
    voiceIsolation: true,
  };

  try {
    return await navigator.mediaDevices.getUserMedia({ audio: hdConstraints });
  } catch {
    try {
      return await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: { ideal: 48000 },
          channelCount: { ideal: 1 },
        },
      });
    } catch {
      try {
        return await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
      } catch {
        return await navigator.mediaDevices.getUserMedia({ audio: true });
      }
    }
  }
}

interface PeerAudioEntry {
  peerUid: string;
  pc: RTCPeerConnection;
  sessionId: string;
  audioEl: HTMLAudioElement;
  analyser: AnalyserNode | null;
  sourceNode: MediaStreamAudioSourceNode | null;
  sentSignalId: string;
  lastHelloAtMs: number;
  disconnectTimer: ReturnType<typeof setTimeout> | null;
}

interface CaptureCapableMediaElement extends HTMLAudioElement {
  captureStream?: () => MediaStream;
  mozCaptureStream?: () => MediaStream;
}

function waitForIceGathering(pc: RTCPeerConnection, maxWaitMs = 1100): Promise<void> {
  if (pc.iceGatheringState === 'complete') {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    let settled = false;
    let srflxQuickTimer: ReturnType<typeof setTimeout> | null = null;

    const finish = () => {
      if (settled) return;
      settled = true;
      pc.removeEventListener('icegatheringstatechange', onStateChange);
      pc.removeEventListener('icecandidate', onCandidate);
      clearTimeout(hardTimer);
      if (srflxQuickTimer) clearTimeout(srflxQuickTimer);
      resolve();
    };

    const onStateChange = () => {
      if (pc.iceGatheringState === 'complete') {
        finish();
      }
    };

    const onCandidate = (ev: RTCPeerConnectionIceEvent) => {
      if (!ev.candidate) {
        finish();
        return;
      }
      if (ev.candidate.candidate && ev.candidate.candidate.includes('srflx') && !srflxQuickTimer) {
        srflxQuickTimer = setTimeout(finish, 260);
      }
    };

    const hardTimer = setTimeout(finish, maxWaitMs);
    pc.addEventListener('icegatheringstatechange', onStateChange);
    pc.addEventListener('icecandidate', onCandidate);
  });
}

interface VoiceSignalMetrics {
  rms: number;
  peak: number;
  vocalBandAvg: number;
}

function measureVoiceSignal(
  analyser: AnalyserNode,
  timeScratch: Uint8Array<ArrayBuffer>,
  freqScratch: Uint8Array<ArrayBuffer>
): VoiceSignalMetrics {
  analyser.getByteTimeDomainData(timeScratch);
  let sumSq = 0;
  let peak = 0;
  for (let i = 0; i < timeScratch.length; i++) {
    const centered = (timeScratch[i] - 128) / 128;
    const abs = centered < 0 ? -centered : centered;
    if (abs > peak) peak = abs;
    sumSq += centered * centered;
  }
  const rms = Math.sqrt(sumSq / timeScratch.length);

  analyser.getByteFrequencyData(freqScratch);
  // Bins 5..72 at fftSize=1024 (~46.9Hz/bin @ 48kHz) cover ~235Hz–3380Hz human speech band
  const startBin = Math.min(5, freqScratch.length - 1);
  const endBin = Math.min(72, freqScratch.length - 1);
  let vocalSum = 0;
  let vocalCount = 0;
  for (let b = startBin; b <= endBin; b++) {
    vocalSum += freqScratch[b];
    vocalCount += 1;
  }
  const vocalBandAvg = vocalCount > 0 ? vocalSum / vocalCount : 0;

  return { rms, peak, vocalBandAvg };
}

export interface UseRoomAudioEngineParams {
  roomId: string | null;
  authUid: string | null;
  isSeated: boolean;
  isMuted: boolean;
  seats: Seat[];
  onlineUsers: User[];
  bgmAudioRef: React.RefObject<HTMLAudioElement | null>;
  isLocalBgmPlaying: boolean;
  musicVolume: number;
  isMusicLoop?: boolean;
  onMicPermissionGranted?: () => void;
  onMicPermissionRevoked?: () => void;
  onLocalSongNaturallyEnded?: () => void;
}

export interface RoomAudioEngineState {
  isSpeakerMuted: boolean;
  toggleSpeakerMuted: () => void;
  needsAudioUnlock: boolean;
  unlockRoomAudio: () => Promise<void>;
  requestLiveMicStream: () => Promise<boolean>;
  playSong: (
    track: LocalMusicTrack,
    options?: { loop?: boolean }
  ) => Promise<{ ok: boolean; durationSec: number }>;
  stopSong: () => void;
  pauseSong: () => number;
  resumeSong: () => boolean;
  seekSong: (targetSec: number) => number;
  getSongCurrentTimeSec: () => number;
  songCurrentTimeSec: number;
  songDurationSec: number;
  liveSpeakingUserIds: ReadonlySet<string>;
  connectedPeerCount: number;
  remoteMusicState: RoomMusicFirestoreState | null;
  micError: string | null;
}

export function useRoomAudioEngine({
  roomId,
  authUid,
  isSeated,
  isMuted,
  seats,
  onlineUsers,
  bgmAudioRef,
  isLocalBgmPlaying,
  musicVolume,
  isMusicLoop = false,
  onMicPermissionGranted,
  onMicPermissionRevoked,
  onLocalSongNaturallyEnded,
}: UseRoomAudioEngineParams): RoomAudioEngineState {
  const [isSpeakerMuted, setIsSpeakerMuted] = useState<boolean>(false);
  const [needsAudioUnlock, setNeedsAudioUnlock] = useState<boolean>(false);
  const [speakingUidsList, setSpeakingUidsList] = useState<string[]>([]);
  const [connectedPeerUids, setConnectedPeerUids] = useState<string[]>([]);
  const [remoteMusicState, setRemoteMusicState] = useState<RoomMusicFirestoreState | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [songCurrentTimeSec, setSongCurrentTimeSec] = useState<number>(0);
  const [songDurationSec, setSongDurationSec] = useState<number>(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const outgoingDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const keepAliveOscRef = useRef<OscillatorNode | null>(null);

  // Dedicated micTrack refs (Baat karne ke liye — NEVER touched when music starts/stops)
  const micStreamRef = useRef<MediaStream | null>(null);
  const micSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const micHighpassRef = useRef<BiquadFilterNode | null>(null);
  const micPresenceRef = useRef<BiquadFilterNode | null>(null);
  const micCompressorRef = useRef<DynamicsCompressorNode | null>(null);
  const micGainRef = useRef<GainNode | null>(null);
  const micAnalyserRef = useRef<AnalyserNode | null>(null);

  // Dedicated musicTrack refs (Gaana bajane ke liye — isolated BufferSourceAudioTrack)
  const musicTrackRef = useRef<BufferSourceAudioTrack | null>(null);
  const musicLoadGenRef = useRef<number>(0);
  const musicLocalGainRef = useRef<GainNode | null>(null);
  const bgmBroadcastGainRef = useRef<GainNode | null>(null);
  const bgmStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const usingFallbackHtmlAudioRef = useRef<boolean>(false);
  const usingNativeExoPlayerRef = useRef<boolean>(false);
  const exoPositionSecRef = useRef<number>(0);

  const onLocalSongEndedRef = useRef(onLocalSongNaturallyEnded);
  onLocalSongEndedRef.current = onLocalSongNaturallyEnded;
  const onMicPermissionGrantedRef = useRef(onMicPermissionGranted);
  onMicPermissionGrantedRef.current = onMicPermissionGranted;
  const onMicPermissionRevokedRef = useRef(onMicPermissionRevoked);
  onMicPermissionRevokedRef.current = onMicPermissionRevoked;
  const remoteMusicStateRef = useRef<RoomMusicFirestoreState | null>(remoteMusicState);
  remoteMusicStateRef.current = remoteMusicState;
  const musicVolumeRef = useRef<number>(musicVolume);
  musicVolumeRef.current = musicVolume;
  const isMusicLoopRef = useRef<boolean>(isMusicLoop);
  isMusicLoopRef.current = isMusicLoop;

  const peersMapRef = useRef<Map<string, PeerAudioEntry>>(new Map());
  const handledSignalKeyRef = useRef<Map<string, string>>(new Map());
  const syncedFallbackAudioRef = useRef<HTMLAudioElement | null>(null);
  const speakerMutedRef = useRef<boolean>(false);
  speakerMutedRef.current = isSpeakerMuted;

  const isSeatedRef = useRef<boolean>(isSeated);
  isSeatedRef.current = isSeated;
  const isMutedRef = useRef<boolean>(isMuted);
  isMutedRef.current = isMuted;

  const ensureAudioGraph = useCallback((): {
    ctx: AudioContext;
    dest: MediaStreamAudioDestinationNode;
    micGain: GainNode;
    musicLocalGain: GainNode;
    bgmGain: GainNode;
  } | null => {
    if (typeof window === 'undefined') return null;
    const AudioCtxCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtxCtor) return null;

    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      // 'balanced' latency + 48kHz clock avoids mobile audio-buffer underruns/crackling
      let ctx: AudioContext;
      try {
        ctx = new AudioCtxCtor({ latencyHint: 'balanced', sampleRate: 48000 });
      } catch {
        ctx = new AudioCtxCtor({ latencyHint: 'balanced' });
      }
      const dest = ctx.createMediaStreamDestination();
      dest.stream.getAudioTracks().forEach((track) => {
        if ('contentHint' in track) {
          track.contentHint = 'speech';
        }
      });

      ctx.onstatechange = () => {
        if (
          ctx.state === 'suspended' &&
          ((isSeatedRef.current && !isMutedRef.current) || peersMapRef.current.size > 0)
        ) {
          void ctx.resume().catch(() => {});
        }
      };

      // Sub-audible keepalive tone ensures outgoing MediaStream always has an active audio track
      // so peers never need SDP renegotiation when mic unmutes or room music starts
      const osc = ctx.createOscillator();
      const silentGain = ctx.createGain();
      osc.frequency.value = 40;
      silentGain.gain.value = 0.00001;
      osc.connect(silentGain);
      silentGain.connect(dest);
      osc.start();

      // 1. micTrack bus -> published to room peers ONLY (no local self-echo)
      const micGain = ctx.createGain();
      micGain.gain.value = 0;
      micGain.connect(dest);

      // 2. musicTrack local speaker bus -> plays locally without <audio> element stealing voice mode
      const musicLocalGain = ctx.createGain();
      musicLocalGain.gain.value = speakerMutedRef.current
        ? 0
        : Math.max(0, Math.min(1, musicVolumeRef.current));
      musicLocalGain.connect(ctx.destination);

      // 3. musicTrack publish bus -> broadcasts crystal-clear digital song audio to all peers
      const bgmGain = ctx.createGain();
      bgmGain.gain.value = Math.max(0, Math.min(1, musicVolumeRef.current)) * 0.85;
      bgmGain.connect(dest);

      audioCtxRef.current = ctx;
      outgoingDestRef.current = dest;
      keepAliveOscRef.current = osc;
      micGainRef.current = micGain;
      musicLocalGainRef.current = musicLocalGain;
      bgmBroadcastGainRef.current = bgmGain;
    }

    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume().catch(() => {});
    }

    return {
      ctx: audioCtxRef.current,
      dest: outgoingDestRef.current!,
      micGain: micGainRef.current!,
      musicLocalGain: musicLocalGainRef.current!,
      bgmGain: bgmBroadcastGainRef.current!,
    };
  }, []);

  const unlockRoomAudio = useCallback(async () => {
    const graph = ensureAudioGraph();
    if (graph && graph.ctx.state === 'suspended') {
      try {
        await graph.ctx.resume();
      } catch {
        // Ignore if gesture still required
      }
    }

    let blocked = false;
    for (const entry of peersMapRef.current.values()) {
      entry.audioEl.muted = speakerMutedRef.current;
      entry.audioEl.volume = speakerMutedRef.current ? 0 : 1;
      if (entry.audioEl.srcObject) {
        try {
          await entry.audioEl.play();
        } catch {
          blocked = true;
        }
      }
    }

    const liveRemoteMusic = remoteMusicStateRef.current;
    if (syncedFallbackAudioRef.current && syncedFallbackAudioRef.current.src && !speakerMutedRef.current) {
      if (liveRemoteMusic?.isPlaying && liveRemoteMusic.djUid !== authUid) {
        try {
          await syncedFallbackAudioRef.current.play();
        } catch {
          blocked = true;
        }
      }
    }

    setNeedsAudioUnlock(blocked);
  }, [authUid, ensureAudioGraph]);

  // Global gesture listener to automatically resume AudioContext & unlock remote <audio> elements
  useEffect(() => {
    if (!roomId) return;
    const handleGesture = () => {
      if (audioCtxRef.current?.state === 'suspended') {
        void audioCtxRef.current.resume().catch(() => {});
      }
      for (const entry of peersMapRef.current.values()) {
        if (entry.audioEl.paused && entry.audioEl.srcObject) {
          void entry.audioEl
            .play()
            .then(() => setNeedsAudioUnlock(false))
            .catch(() => {});
        }
      }
    };
    window.addEventListener('pointerdown', handleGesture, { passive: true });
    window.addEventListener('touchstart', handleGesture, { passive: true });
    window.addEventListener('keydown', handleGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleGesture);
      window.removeEventListener('touchstart', handleGesture);
      window.removeEventListener('keydown', handleGesture);
    };
  }, [roomId]);

  const requestLiveMicStream = useCallback(async (): Promise<boolean> => {
    setMicError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicError('Microphone API is unavailable in this browser.');
      return false;
    }

    const graph = ensureAudioGraph();
    if (!graph) return false;

    const hasLiveTrack =
      micStreamRef.current &&
      micStreamRef.current.getAudioTracks().some((t) => t.readyState === 'live');

    if (!hasLiveTrack) {
      try {
        const stream = await acquireHighQualityMicStream();
        micStreamRef.current = stream;

        // Auto-recover micTrack if mobile OS briefly interrupts the hardware track while seated & unmuted
        stream.getAudioTracks().forEach((track) => {
          if ('contentHint' in track) {
            track.contentHint = 'speech';
          }
          track.onended = () => {
            if (isSeatedRef.current && !isMutedRef.current) {
              void requestLiveMicStream();
            }
          };
        });

        try { micSourceRef.current?.disconnect(); } catch {}
        try { micHighpassRef.current?.disconnect(); } catch {}
        try { micPresenceRef.current?.disconnect(); } catch {}
        try { micCompressorRef.current?.disconnect(); } catch {}

        const source = graph.ctx.createMediaStreamSource(stream);

        // Studio Voice Conditioning Chain:
        // 1) 85Hz Highpass removes wind, breath thumps & handling rumble
        const highpass = graph.ctx.createBiquadFilter();
        highpass.type = 'highpass';
        highpass.frequency.value = 85;
        highpass.Q.value = 0.7;

        // 2) Subtle 3kHz vocal presence lift for crisp consonant intelligibility
        const presence = graph.ctx.createBiquadFilter();
        presence.type = 'peaking';
        presence.frequency.value = 3000;
        presence.Q.value = 0.9;
        presence.gain.value = 2.5;

        // 3) Smooth DynamicsCompressor levels soft/loud voice & prevents harsh digital clipping
        const compressor = graph.ctx.createDynamicsCompressor();
        compressor.threshold.value = -22;
        compressor.knee.value = 18;
        compressor.ratio.value = 3.5;
        compressor.attack.value = 0.004;
        compressor.release.value = 0.14;

        const analyser = graph.ctx.createAnalyser();
        analyser.fftSize = 1024;
        analyser.smoothingTimeConstant = 0.45;

        source.connect(highpass);
        highpass.connect(presence);
        presence.connect(compressor);
        compressor.connect(analyser);
        compressor.connect(graph.micGain);

        micSourceRef.current = source;
        micHighpassRef.current = highpass;
        micPresenceRef.current = presence;
        micCompressorRef.current = compressor;
        micAnalyserRef.current = analyser;
      } catch (err: unknown) {
        const e = err as Error;
        if (e?.name === 'NotAllowedError' || e?.name === 'PermissionDeniedError') {
          setMicError('Microphone permission denied. Allow mic access in browser settings.');
          onMicPermissionRevokedRef.current?.();
        } else {
          setMicError('Could not access microphone device.');
        }
        return false;
      }
    }

    onMicPermissionGrantedRef.current?.();

    const active = isSeatedRef.current && !isMutedRef.current;
    micStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = active;
    });
    graph.micGain.gain.setTargetAtTime(active ? 1 : 0, graph.ctx.currentTime, 0.02);
    return true;
  }, [ensureAudioGraph]);

  // Automatically acquire & publish micTrack when seated & unmuted in a room
  useEffect(() => {
    if (!roomId || !authUid) {
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((t) => {
          t.onended = null;
          t.stop();
        });
        micStreamRef.current = null;
      }
      try { micSourceRef.current?.disconnect(); } catch {}
      try { micHighpassRef.current?.disconnect(); } catch {}
      try { micPresenceRef.current?.disconnect(); } catch {}
      try { micCompressorRef.current?.disconnect(); } catch {}
      micSourceRef.current = null;
      micHighpassRef.current = null;
      micPresenceRef.current = null;
      micCompressorRef.current = null;
      micAnalyserRef.current = null;
      return;
    }

    const graph = ensureAudioGraph();
    if (isSeated && !isMuted) {
      void requestLiveMicStream();
    } else {
      if (micStreamRef.current) {
        micStreamRef.current.getAudioTracks().forEach((t) => {
          t.enabled = false;
        });
      }
      if (graph) {
        graph.micGain.gain.setTargetAtTime(0, graph.ctx.currentTime, 0.02);
      }
    }
  }, [roomId, authUid, isSeated, isMuted, ensureAudioGraph, requestLiveMicStream]);

  // Stop & unpublish ONLY musicTrack (micTrack remains 100% untouched so voice never disappears)
  const stopSong = useCallback(() => {
    musicLoadGenRef.current += 1;

    if (musicTrackRef.current) {
      musicTrackRef.current.stop();
      musicTrackRef.current.unpublish();
      musicTrackRef.current = null;
    }

    if (bgmStreamSourceRef.current) {
      try {
        bgmStreamSourceRef.current.disconnect();
      } catch {}
      bgmStreamSourceRef.current = null;
    }

    if (usingFallbackHtmlAudioRef.current && bgmAudioRef.current) {
      bgmAudioRef.current.pause();
      bgmAudioRef.current.currentTime = 0;
      usingFallbackHtmlAudioRef.current = false;
    }

    if (usingNativeExoPlayerRef.current) {
      usingNativeExoPlayerRef.current = false;
      exoPositionSecRef.current = 0;
      try {
        window.AndroidMediaStore?.exoStop?.();
      } catch {}
    }

    setSongCurrentTimeSec(0);
  }, [bgmAudioRef]);

  // Play & publish a new song via BufferSourceAudioTrack without touching micTrack
  const playSong = useCallback(
    async (
      track: LocalMusicTrack,
      options?: { loop?: boolean }
    ): Promise<{ ok: boolean; durationSec: number }> => {
      const graph = ensureAudioGraph();
      if (!graph) return { ok: false, durationSec: 0 };

      const myGen = ++musicLoadGenRef.current;

      // 1. Agar pehle se koi gaana baj raha hai, usko band + unpublish kar (micTrack untouched!)
      if (musicTrackRef.current) {
        musicTrackRef.current.stop();
        musicTrackRef.current.unpublish();
        musicTrackRef.current = null;
      }
      if (bgmStreamSourceRef.current) {
        try {
          bgmStreamSourceRef.current.disconnect();
        } catch {}
        bgmStreamSourceRef.current = null;
      }
      if (bgmAudioRef.current && !bgmAudioRef.current.paused) {
        bgmAudioRef.current.pause();
      }
      usingFallbackHtmlAudioRef.current = false;
      if (usingNativeExoPlayerRef.current) {
        usingNativeExoPlayerRef.current = false;
        exoPositionSecRef.current = 0;
        try {
          window.AndroidMediaStore?.exoStop?.();
        } catch {}
      }

      const resolvedLoop =
        options?.loop !== undefined ? options.loop : isMusicLoopRef.current;
      const clampedVol = Math.max(0, Math.min(1, musicVolumeRef.current));
      graph.musicLocalGain.gain.setTargetAtTime(
        speakerMutedRef.current ? 0 : clampedVol,
        graph.ctx.currentTime,
        0.02
      );
      graph.bgmGain.gain.setTargetAtTime(clampedVol * 0.85, graph.ctx.currentTime, 0.02);

      // Gaana dabate hi: Native ExoPlayer turant bajaye, poori list ya full decode wait na kare
      const canUseNativeExoPlayer =
        typeof window !== 'undefined' &&
        Boolean(window.AndroidMediaStore?.isExoPlayerAvailable?.()) &&
        Boolean(window.AndroidMediaStore?.exoPlay) &&
        !track.audioUrl.startsWith('blob:');

      if (canUseNativeExoPlayer) {
        try {
          usingNativeExoPlayerRef.current = true;
          exoPositionSecRef.current = 0;
          const started = window.AndroidMediaStore!.exoPlay!(
            track.audioUrl,
            track.id,
            resolvedLoop,
            speakerMutedRef.current ? 0 : clampedVol
          );
          if (started) {
            const initialDur = track.durationMs > 0 ? track.durationMs / 1000 : 0;
            setSongDurationSec(initialDur);
            setSongCurrentTimeSec(0);
            return { ok: true, durationSec: initialDur };
          }
          usingNativeExoPlayerRef.current = false;
        } catch {
          usingNativeExoPlayerRef.current = false;
        }
      }

      // Fast progressive <audio> streaming first (plays immediately without waiting to decode entire file)
      const audioEl = bgmAudioRef.current as CaptureCapableMediaElement | null;
      if (audioEl) {
        try {
          usingFallbackHtmlAudioRef.current = true;
          if (audioEl.src !== track.audioUrl) {
            audioEl.src = track.audioUrl;
          }
          audioEl.loop = resolvedLoop;
          audioEl.muted = speakerMutedRef.current;
          audioEl.volume = speakerMutedRef.current ? 0 : clampedVol;
          audioEl.onended = () => {
            if (usingFallbackHtmlAudioRef.current && !audioEl.loop) {
              setSongCurrentTimeSec(0);
              onLocalSongEndedRef.current?.();
            }
          };
          audioEl.onloadedmetadata = () => {
            if (Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
              setSongDurationSec(audioEl.duration);
            }
          };
          await audioEl.play();
          if (musicLoadGenRef.current !== myGen) {
            audioEl.pause();
            return { ok: false, durationSec: 0 };
          }

          if (typeof audioEl.captureStream === 'function' || typeof audioEl.mozCaptureStream === 'function') {
            try {
              const captured = audioEl.captureStream
                ? audioEl.captureStream()
                : audioEl.mozCaptureStream!();
              if (captured.getAudioTracks().length > 0) {
                const srcNode = graph.ctx.createMediaStreamSource(captured);
                srcNode.connect(graph.bgmGain);
                bgmStreamSourceRef.current = srcNode;
              }
            } catch {}
          }
          const dur = Number.isFinite(audioEl.duration)
            ? audioEl.duration
            : Math.max(0, track.durationMs / 1000);
          setSongDurationSec(dur);
          setSongCurrentTimeSec(0);
          return { ok: true, durationSec: dur };
        } catch {
          usingFallbackHtmlAudioRef.current = false;
        }
      }

      // Fallback to WebAudio BufferSourceAudioTrack when <audio> stream fails
      try {
        const nextMusicTrack = await createBufferSourceAudioTrack({
          trackId: track.id,
          source: track.audioUrl,
          audioCtx: graph.ctx,
          localOutGain: graph.musicLocalGain,
          publishOutGain: graph.bgmGain,
          loop: resolvedLoop,
          onNaturallyEnded: () => {
            if (musicTrackRef.current === nextMusicTrack) {
              nextMusicTrack.unpublish();
              musicTrackRef.current = null;
              setSongCurrentTimeSec(0);
              onLocalSongEndedRef.current?.();
            }
          },
        });

        if (musicLoadGenRef.current !== myGen) {
          nextMusicTrack.stop();
          nextMusicTrack.unpublish();
          return { ok: false, durationSec: 0 };
        }

        musicTrackRef.current = nextMusicTrack;
        nextMusicTrack.start(0);
        nextMusicTrack.publish();

        const dur = nextMusicTrack.getDurationSec();
        setSongDurationSec(dur);
        setSongCurrentTimeSec(0);
        return { ok: true, durationSec: dur };
      } catch {
        return { ok: false, durationSec: 0 };
      }
    },
    [bgmAudioRef, ensureAudioGraph]
  );

  const pauseSong = useCallback((): number => {
    if (usingNativeExoPlayerRef.current) {
      try {
        window.AndroidMediaStore?.exoPause?.();
      } catch {}
      return exoPositionSecRef.current;
    }
    if (musicTrackRef.current) {
      const pos = musicTrackRef.current.getCurrentTimeSec();
      musicTrackRef.current.pause();
      musicTrackRef.current.unpublish();
      setSongCurrentTimeSec(pos);
      return pos;
    }
    if (usingFallbackHtmlAudioRef.current && bgmAudioRef.current) {
      bgmAudioRef.current.pause();
      const pos = bgmAudioRef.current.currentTime || 0;
      setSongCurrentTimeSec(pos);
      return pos;
    }
    return songCurrentTimeSec;
  }, [bgmAudioRef, songCurrentTimeSec]);

  const resumeSong = useCallback((): boolean => {
    if (usingNativeExoPlayerRef.current) {
      try {
        window.AndroidMediaStore?.exoResume?.();
        return true;
      } catch {
        return false;
      }
    }
    const graph = ensureAudioGraph();
    if (musicTrackRef.current && graph) {
      musicTrackRef.current.resume();
      musicTrackRef.current.publish();
      return true;
    }
    if (usingFallbackHtmlAudioRef.current && bgmAudioRef.current) {
      void bgmAudioRef.current.play().catch(() => {});
      return true;
    }
    return false;
  }, [bgmAudioRef, ensureAudioGraph]);

  const seekSong = useCallback(
    (targetSec: number): number => {
      const clamped = Math.max(0, targetSec);
      if (usingNativeExoPlayerRef.current) {
        exoPositionSecRef.current = clamped;
        setSongCurrentTimeSec(clamped);
        try {
          window.AndroidMediaStore?.exoSeekTo?.(Math.round(clamped * 1000));
        } catch {}
        return clamped;
      }
      if (musicTrackRef.current) {
        musicTrackRef.current.seek(clamped);
        const nextPos = musicTrackRef.current.getCurrentTimeSec();
        setSongCurrentTimeSec(nextPos);
        return nextPos;
      }
      if (usingFallbackHtmlAudioRef.current && bgmAudioRef.current) {
        bgmAudioRef.current.currentTime = clamped;
        setSongCurrentTimeSec(clamped);
        return clamped;
      }
      setSongCurrentTimeSec(clamped);
      return clamped;
    },
    [bgmAudioRef]
  );

  const getSongCurrentTimeSec = useCallback((): number => {
    if (usingNativeExoPlayerRef.current) {
      return exoPositionSecRef.current;
    }
    if (musicTrackRef.current) {
      return musicTrackRef.current.getCurrentTimeSec();
    }
    if (usingFallbackHtmlAudioRef.current && bgmAudioRef.current) {
      return bgmAudioRef.current.currentTime || 0;
    }
    return songCurrentTimeSec;
  }, [bgmAudioRef, songCurrentTimeSec]);

  // Smoothly update musicTrack local & broadcast gains when musicVolume changes (never touches micTrack)
  useEffect(() => {
    const clampedVol = Math.max(0, Math.min(1, musicVolume));
    if (usingNativeExoPlayerRef.current) {
      try {
        window.AndroidMediaStore?.exoSetVolume?.(speakerMutedRef.current ? 0 : clampedVol);
      } catch {}
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      const now = audioCtxRef.current.currentTime;
      if (musicLocalGainRef.current) {
        musicLocalGainRef.current.gain.setTargetAtTime(
          speakerMutedRef.current ? 0 : clampedVol,
          now,
          0.02
        );
      }
      if (bgmBroadcastGainRef.current) {
        bgmBroadcastGainRef.current.gain.setTargetAtTime(clampedVol * 0.85, now, 0.02);
      }
    }
    if (usingFallbackHtmlAudioRef.current && bgmAudioRef.current) {
      bgmAudioRef.current.volume = speakerMutedRef.current ? 0 : clampedVol;
    }
  }, [musicVolume, bgmAudioRef]);

  // Sync loop flag on active BufferSourceAudioTrack / ExoPlayer without restarting or touching micTrack
  useEffect(() => {
    if (usingNativeExoPlayerRef.current) {
      try {
        window.AndroidMediaStore?.exoSetLoop?.(isMusicLoop);
      } catch {}
    }
    if (musicTrackRef.current) {
      musicTrackRef.current.setLoop(isMusicLoop);
    }
    if (usingFallbackHtmlAudioRef.current && bgmAudioRef.current) {
      bgmAudioRef.current.loop = isMusicLoop;
    }
  }, [isMusicLoop, bgmAudioRef]);

  // Sync progress & ended callbacks from native Android ExoPlayer
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onExoState = (ev: Event) => {
      if (!usingNativeExoPlayerRef.current) return;
      const detail = (
        ev as CustomEvent<{
          trackId?: string;
          isPlaying?: boolean;
          positionSec?: number;
          durationSec?: number;
          ended?: boolean;
        }>
      ).detail;
      if (!detail) return;
      if (typeof detail.positionSec === 'number') {
        exoPositionSecRef.current = detail.positionSec;
        setSongCurrentTimeSec(detail.positionSec);
      }
      if (typeof detail.durationSec === 'number' && detail.durationSec > 0) {
        setSongDurationSec(detail.durationSec);
      }
      if (detail.ended) {
        setSongCurrentTimeSec(0);
        exoPositionSecRef.current = 0;
        onLocalSongEndedRef.current?.();
      }
    };
    window.addEventListener('android-exoplayer-state', onExoState);
    return () => window.removeEventListener('android-exoplayer-state', onExoState);
  }, []);

  // Update song progress bar smoothly while local BufferSourceAudioTrack or HTML5 audio is playing
  useEffect(() => {
    if (!isLocalBgmPlaying) return;
    const timer = setInterval(() => {
      if (musicTrackRef.current && musicTrackRef.current.isPlaying()) {
        setSongCurrentTimeSec(musicTrackRef.current.getCurrentTimeSec());
        const d = musicTrackRef.current.getDurationSec();
        if (d > 0) {
          setSongDurationSec(d);
        }
      } else if (usingFallbackHtmlAudioRef.current && bgmAudioRef.current) {
        setSongCurrentTimeSec(bgmAudioRef.current.currentTime || 0);
        if (Number.isFinite(bgmAudioRef.current.duration) && bgmAudioRef.current.duration > 0) {
          setSongDurationSec(bgmAudioRef.current.duration);
        }
      }
    }, 250);
    return () => clearInterval(timer);
  }, [isLocalBgmPlaying, bgmAudioRef]);

  // Sync speaker mute across all remote peer audio elements + local music bus + fallback music element
  const toggleSpeakerMuted = useCallback(() => {
    setIsSpeakerMuted((prev) => {
      const next = !prev;
      speakerMutedRef.current = next;
      for (const entry of peersMapRef.current.values()) {
        entry.audioEl.muted = next;
        entry.audioEl.volume = next ? 0 : 1;
        if (!next && entry.audioEl.paused && entry.audioEl.srcObject) {
          void entry.audioEl.play().catch(() => {});
        }
      }
      if (
        musicLocalGainRef.current &&
        audioCtxRef.current &&
        audioCtxRef.current.state !== 'closed'
      ) {
        const clampedVol = Math.max(0, Math.min(1, musicVolumeRef.current));
        musicLocalGainRef.current.gain.setTargetAtTime(
          next ? 0 : clampedVol,
          audioCtxRef.current.currentTime,
          0.02
        );
      }
      if (usingNativeExoPlayerRef.current) {
        const clampedVol = Math.max(0, Math.min(1, musicVolumeRef.current));
        try {
          window.AndroidMediaStore?.exoSetVolume?.(next ? 0 : clampedVol);
        } catch {}
      }
      if (usingFallbackHtmlAudioRef.current && bgmAudioRef.current) {
        bgmAudioRef.current.muted = next;
      }
      if (syncedFallbackAudioRef.current) {
        syncedFallbackAudioRef.current.muted = next;
      }
      if (!next && audioCtxRef.current?.state === 'suspended') {
        void audioCtxRef.current.resume().catch(() => {});
      }
      return next;
    });
  }, [bgmAudioRef]);

  // Subscribe to shared Room Music State (/rooms/{roomId}/audioState/music)
  useEffect(() => {
    if (!roomId || !authUid) {
      setRemoteMusicState(null);
      return;
    }
    const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
    const musicDocRef = doc(db, 'rooms', safeRoomId, 'audioState', 'music');

    const unsub = onSnapshot(
      musicDocRef,
      (snap) => {
        if (!snap.exists()) {
          setRemoteMusicState(null);
          return;
        }
        const d = snap.data();
        setRemoteMusicState({
          id: 'music',
          roomId: (d.roomId as string) || safeRoomId,
          visibility: 'public',
          djUid: (d.djUid as string) || '',
          djName: (d.djName as string) || 'Room DJ',
          trackId: (d.trackId as string) || '',
          title: (d.title as string) || 'Room Music',
          artist: (d.artist as string) || 'Nugget Studio',
          isPlaying: Boolean(d.isPlaying),
          isLoop: Boolean(d.isLoop),
          volume: typeof d.volume === 'number' ? d.volume : 0.8,
          positionSec: typeof d.positionSec === 'number' ? d.positionSec : 0,
          startedAtMs: typeof d.startedAtMs === 'number' ? d.startedAtMs : Date.now(),
        });
      },
      (error) => {
        handleFirestoreError(
          error,
          OperationType.GET,
          `rooms/${safeRoomId}/audioState/music`
        );
      }
    );

    return () => unsub();
  }, [roomId, authUid]);

  // Dual-Path Built-in Music Sync Fallback (plays built-in track locally if DJ's WebRTC stream isn't connected yet; pauses when WebRTC connects so zero echo!)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!syncedFallbackAudioRef.current) {
      const el = new Audio();
      el.preload = 'auto';
      syncedFallbackAudioRef.current = el;
    }
    const fallbackEl = syncedFallbackAudioRef.current;

    const shouldPlayFallback =
      Boolean(roomId) &&
      Boolean(authUid) &&
      Boolean(remoteMusicState?.isPlaying) &&
      Boolean(remoteMusicState?.djUid) &&
      remoteMusicState!.djUid !== authUid &&
      !isLocalBgmPlaying &&
      remoteMusicState!.trackId.startsWith('builtin-') &&
      !connectedPeerUids.includes(remoteMusicState!.djUid);

    if (!shouldPlayFallback || !remoteMusicState) {
      if (!fallbackEl.paused) {
        fallbackEl.pause();
      }
      return;
    }

    const builtIn = getBuiltInTrackById(remoteMusicState.trackId);
    if (!builtIn) {
      fallbackEl.pause();
      return;
    }

    if (fallbackEl.src !== builtIn.audioUrl) {
      fallbackEl.src = builtIn.audioUrl;
    }
    fallbackEl.loop = true;
    fallbackEl.muted = isSpeakerMuted;
    fallbackEl.volume = isSpeakerMuted
      ? 0
      : Math.max(0.1, Math.min(1, remoteMusicState.volume || 0.8));

    const durationSec = Math.max(1, builtIn.durationMs / 1000);
    const elapsedSec = Math.max(0, (Date.now() - remoteMusicState.startedAtMs) / 1000);
    const targetSec = elapsedSec % durationSec;
    if (Math.abs((fallbackEl.currentTime || 0) - targetSec) > 1.5) {
      try {
        fallbackEl.currentTime = targetSec;
      } catch {
        // Ignore seek before metadata ready
      }
    }

    if (fallbackEl.paused) {
      fallbackEl
        .play()
        .then(() => setNeedsAudioUnlock(false))
        .catch(() => setNeedsAudioUnlock(true));
    }
  }, [
    roomId,
    authUid,
    remoteMusicState,
    isLocalBgmPlaying,
    connectedPeerUids,
    isSpeakerMuted,
  ]);

  // Compute active target peer UIDs in this room (seated users + DJ + online room presence, capped at 12)
  const targetPeerKey = useMemo(() => {
    if (!roomId || !authUid) return '';
    const safeMe = sanitizeFirestoreId(authUid, '');
    const ordered: string[] = [];
    const addUid = (raw?: string | null) => {
      if (!raw) return;
      const cleaned = sanitizeFirestoreId(raw, '');
      // Ignore mock placeholder IDs like user-2, user-3, host-2
      if (
        !cleaned ||
        cleaned === safeMe ||
        cleaned.startsWith('user-') ||
        cleaned.startsWith('host-') ||
        cleaned === 'nugget-official-host-101'
      ) {
        return;
      }
      if (!ordered.includes(cleaned)) {
        ordered.push(cleaned);
      }
    };

    if (remoteMusicState?.djUid) {
      addUid(remoteMusicState.djUid);
    }
    for (const s of seats) {
      if (s.status === 'occupied') {
        addUid(s.user?.uid || s.userId || s.user?.id);
      }
    }
    for (const u of onlineUsers) {
      addUid(u.uid || u.id);
    }
    return ordered.slice(0, 12).join('|');
  }, [roomId, authUid, seats, onlineUsers, remoteMusicState?.djUid]);

  const targetPeerUids = useMemo(
    () => (targetPeerKey ? targetPeerKey.split('|') : []),
    [targetPeerKey]
  );

  const closePeerEntry = useCallback(
    (peerUid: string, currentRoomId?: string | null) => {
      const entry = peersMapRef.current.get(peerUid);
      if (!entry) return;
      peersMapRef.current.delete(peerUid);

      if (entry.disconnectTimer) {
        clearTimeout(entry.disconnectTimer);
      }
      try {
        entry.sourceNode?.disconnect();
      } catch {}
      try {
        entry.audioEl.pause();
        entry.audioEl.srcObject = null;
      } catch {}
      try {
        entry.pc.ontrack = null;
        entry.pc.onconnectionstatechange = null;
        entry.pc.close();
      } catch {}

      if (currentRoomId && entry.sentSignalId) {
        void deleteRtcSignalInFirestore(currentRoomId, entry.sentSignalId);
      }

      const nextConnected = Array.from(peersMapRef.current.values())
        .filter((e) => e.pc.connectionState === 'connected')
        .map((e) => e.peerUid);
      setConnectedPeerUids((prev) =>
        prev.length === nextConnected.length &&
        prev.every((id, idx) => id === nextConnected[idx])
          ? prev
          : nextConnected
      );
    },
    []
  );

  const createPeerConnectionEntry = useCallback(
    (activeRoomId: string, myUid: string, peerUid: string, sessionId: string): PeerAudioEntry | null => {
      const graph = ensureAudioGraph();
      if (!graph || typeof RTCPeerConnection === 'undefined') return null;

      closePeerEntry(peerUid);

      const pc = new RTCPeerConnection({
        iceServers: RTC_ICE_SERVERS,
        iceCandidatePoolSize: 4,
      });
      for (const track of graph.dest.stream.getAudioTracks()) {
        pc.addTrack(track, graph.dest.stream);
      }
      void configureAudioSenderParameters(pc);

      const audioEl = new Audio();
      audioEl.autoplay = true;
      audioEl.setAttribute('playsinline', 'true');
      audioEl.muted = speakerMutedRef.current;
      audioEl.volume = speakerMutedRef.current ? 0 : 1;

      const entry: PeerAudioEntry = {
        peerUid,
        pc,
        sessionId,
        audioEl,
        analyser: null,
        sourceNode: null,
        sentSignalId: buildRtcSignalDocId(myUid, peerUid),
        lastHelloAtMs: 0,
        disconnectTimer: null,
      };

      pc.ontrack = (event) => {
        configureAudioReceiverJitterBuffer(event.receiver);
        const remoteStream =
          event.streams && event.streams[0]
            ? event.streams[0]
            : new MediaStream([event.track]);
        audioEl.srcObject = remoteStream;
        audioEl.muted = speakerMutedRef.current;
        audioEl.volume = speakerMutedRef.current ? 0 : 1;

        try {
          if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
            const remSource = audioCtxRef.current.createMediaStreamSource(remoteStream);
            const remAnalyser = audioCtxRef.current.createAnalyser();
            remAnalyser.fftSize = 1024;
            remAnalyser.smoothingTimeConstant = 0.45;
            remSource.connect(remAnalyser);
            entry.sourceNode = remSource;
            entry.analyser = remAnalyser;
          }
        } catch {
          // Analyser optional if context busy
        }

        audioEl
          .play()
          .then(() => setNeedsAudioUnlock(false))
          .catch(() => setNeedsAudioUnlock(true));
      };

      pc.onconnectionstatechange = () => {
        const st = pc.connectionState;
        const nextConnected = Array.from(peersMapRef.current.values())
          .filter((e) => e.pc.connectionState === 'connected')
          .map((e) => e.peerUid);
        setConnectedPeerUids((prev) =>
          prev.length === nextConnected.length &&
          prev.every((id, idx) => id === nextConnected[idx])
            ? prev
            : nextConnected
        );

        if (st === 'connected') {
          if (entry.disconnectTimer) {
            clearTimeout(entry.disconnectTimer);
            entry.disconnectTimer = null;
          }
          void configureAudioSenderParameters(pc);
        } else if (st === 'failed' || st === 'disconnected') {
          if (st === 'disconnected') {
            try {
              pc.restartIce?.();
            } catch {}
          }
          if (entry.disconnectTimer) clearTimeout(entry.disconnectTimer);
          entry.disconnectTimer = setTimeout(() => {
            if (
              peersMapRef.current.get(peerUid) === entry &&
              (pc.connectionState === 'failed' || pc.connectionState === 'disconnected')
            ) {
              closePeerEntry(peerUid);
              // Trigger fresh negotiation on next reconcile cycle
              if (myUid < peerUid) {
                void initiateOfferToPeer(activeRoomId, myUid, peerUid);
              } else {
                void writeRtcSignalInFirestore({
                  roomId: activeRoomId,
                  fromUid: myUid,
                  toUid: peerUid,
                  type: 'hello',
                  sdp: null,
                  sessionId: `h-${Date.now()}`,
                });
              }
            }
          }, st === 'failed' ? 2200 : 4500);
        }
      };

      peersMapRef.current.set(peerUid, entry);
      return entry;
    },
    [closePeerEntry, ensureAudioGraph]
  );

  const initiateOfferToPeer = useCallback(
    async (activeRoomId: string, myUid: string, peerUid: string) => {
      const sessionId = `s-${Date.now()}-${myUid.slice(0, 6)}`;
      const entry = createPeerConnectionEntry(activeRoomId, myUid, peerUid, sessionId);
      if (!entry) return;

      try {
        const offer = await entry.pc.createOffer({ offerToReceiveAudio: true });
        const tunedOfferSdp = offer.sdp ? tuneOpusAudioSdp(offer.sdp) : offer.sdp;
        await entry.pc.setLocalDescription({
          type: offer.type,
          sdp: tunedOfferSdp,
        });
        await configureAudioSenderParameters(entry.pc);
        await waitForIceGathering(entry.pc, 1100);
        const rawLocalSdp = entry.pc.localDescription?.sdp;
        const finalSdp = rawLocalSdp ? tuneOpusAudioSdp(rawLocalSdp) : rawLocalSdp;
        if (!finalSdp || peersMapRef.current.get(peerUid) !== entry) return;

        await writeRtcSignalInFirestore({
          roomId: activeRoomId,
          fromUid: myUid,
          toUid: peerUid,
          type: 'offer',
          sdp: finalSdp,
          sessionId,
        });
      } catch {
        closePeerEntry(peerUid);
      }
    },
    [closePeerEntry, createPeerConnectionEntry]
  );

  // Listen to incoming WebRTC SDP signals addressed to authUid (/rooms/{roomId}/signals)
  useEffect(() => {
    if (!roomId || !authUid) return;
    const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
    const safeMe = sanitizeFirestoreId(authUid, '');
    if (!safeMe) return;

    const signalsQuery = query(
      collection(db, 'rooms', safeRoomId, 'signals'),
      where('roomId', '==', safeRoomId),
      where('toUid', '==', safeMe)
    );

    const unsubSignals = onSnapshot(
      signalsQuery,
      (snap) => {
        const now = Date.now();
        snap.docs.forEach((sigDoc) => {
          const d = sigDoc.data();
          const fromUid = typeof d.fromUid === 'string' ? d.fromUid : '';
          const type = d.type as 'offer' | 'answer' | 'hello' | undefined;
          const sdp = typeof d.sdp === 'string' ? d.sdp : null;
          const sessionId = typeof d.sessionId === 'string' ? d.sessionId : '';
          const createdAtMs = typeof d.createdAtMs === 'number' ? d.createdAtMs : 0;

          if (!fromUid || fromUid === safeMe || !type || !sessionId) return;
          // Ignore stale signaling docs older than 90 seconds
          if (createdAtMs > 0 && now - createdAtMs > 90000) return;

          const dedupeKey = `${type}:${sessionId}:${createdAtMs}`;
          if (handledSignalKeyRef.current.get(sigDoc.id) === dedupeKey) {
            return;
          }
          handledSignalKeyRef.current.set(sigDoc.id, dedupeKey);

          if (type === 'hello') {
            if (safeMe < fromUid) {
              void initiateOfferToPeer(safeRoomId, safeMe, fromUid);
            }
            return;
          }

          if (type === 'offer' && sdp) {
            void (async () => {
              const entry = createPeerConnectionEntry(safeRoomId, safeMe, fromUid, sessionId);
              if (!entry) return;
              try {
                await entry.pc.setRemoteDescription({
                  type: 'offer',
                  sdp: tuneOpusAudioSdp(sdp),
                });
                const answer = await entry.pc.createAnswer();
                const tunedAnswerSdp = answer.sdp ? tuneOpusAudioSdp(answer.sdp) : answer.sdp;
                await entry.pc.setLocalDescription({
                  type: answer.type,
                  sdp: tunedAnswerSdp,
                });
                await configureAudioSenderParameters(entry.pc);
                await waitForIceGathering(entry.pc, 1100);
                const rawAnswerSdp = entry.pc.localDescription?.sdp;
                const answerSdp = rawAnswerSdp ? tuneOpusAudioSdp(rawAnswerSdp) : rawAnswerSdp;
                if (!answerSdp || peersMapRef.current.get(fromUid) !== entry) return;

                await writeRtcSignalInFirestore({
                  roomId: safeRoomId,
                  fromUid: safeMe,
                  toUid: fromUid,
                  type: 'answer',
                  sdp: answerSdp,
                  sessionId,
                });
              } catch {
                closePeerEntry(fromUid);
              }
            })();
            return;
          }

          if (type === 'answer' && sdp) {
            const existing = peersMapRef.current.get(fromUid);
            if (
              existing &&
              existing.sessionId === sessionId &&
              existing.pc.signalingState === 'have-local-offer'
            ) {
              void existing.pc
                .setRemoteDescription({
                  type: 'answer',
                  sdp: tuneOpusAudioSdp(sdp),
                })
                .then(() => configureAudioSenderParameters(existing.pc))
                .catch(() => {
                  closePeerEntry(fromUid);
                });
            }
          }
        });
      },
      (error) => {
        handleFirestoreError(
          error,
          OperationType.LIST,
          `rooms/${safeRoomId}/signals`
        );
      }
    );

    return () => {
      unsubSignals();
      handledSignalKeyRef.current.clear();
      for (const peerUid of Array.from(peersMapRef.current.keys())) {
        closePeerEntry(peerUid, safeRoomId);
      }
    };
  }, [roomId, authUid, closePeerEntry, createPeerConnectionEntry, initiateOfferToPeer]);

  // Reconcile WebRTC mesh connections whenever room peers join/leave
  useEffect(() => {
    if (!roomId || !authUid) return;
    const safeRoomId = sanitizeFirestoreId(roomId, 'room-101');
    const safeMe = sanitizeFirestoreId(authUid, '');
    if (!safeMe) return;

    const targetSet = new Set(targetPeerUids);

    // Prune peers who left the room
    for (const existingPeerUid of Array.from(peersMapRef.current.keys())) {
      if (!targetSet.has(existingPeerUid)) {
        closePeerEntry(existingPeerUid, safeRoomId);
      }
    }

    // Connect to newly discovered peers
    const now = Date.now();
    for (const peerUid of targetPeerUids) {
      const current = peersMapRef.current.get(peerUid);
      const isHealthy =
        current &&
        (current.pc.connectionState === 'connected' ||
          current.pc.connectionState === 'connecting' ||
          current.pc.connectionState === 'new');

      if (isHealthy) continue;

      if (safeMe < peerUid) {
        void initiateOfferToPeer(safeRoomId, safeMe, peerUid);
      } else {
        // Polite answerer nudges initiator ('hello') so reconnects after refresh are instant
        if (!current || now - current.lastHelloAtMs > 5000) {
          void writeRtcSignalInFirestore({
            roomId: safeRoomId,
            fromUid: safeMe,
            toUid: peerUid,
            type: 'hello',
            sdp: null,
            sessionId: `h-${now}-${safeMe.slice(0, 5)}`,
          });
        }
      }
    }
  }, [roomId, authUid, targetPeerUids, closePeerEntry, initiateOfferToPeer]);

  // Real-time Voice Activity Detection (local mic + all remote WebRTC streams)
  useEffect(() => {
    if (!roomId || !authUid) {
      setSpeakingUidsList([]);
      return;
    }

    const timeScratch: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(1024));
    const freqScratch: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(512));
    const holdUntilMap = new Map<string, number>();
    const noiseFloorMap = new Map<string, number>();

    const MIN_VOICE_RMS = 0.036;
    const MIN_VOICE_PEAK = 0.092;
    const MIN_VOCAL_BAND_AVG = 16;
    const HOLD_MS = 240;

    const evaluateActiveVoice = (uid: string, analyser: AnalyserNode): boolean => {
      const { rms, peak, vocalBandAvg } = measureVoiceSignal(analyser, timeScratch, freqScratch);
      const prevFloor = noiseFloorMap.get(uid) ?? 0.015;
      const isCurrentlyVoiced =
        rms > Math.max(MIN_VOICE_RMS, prevFloor * 1.9) &&
        peak > MIN_VOICE_PEAK &&
        vocalBandAvg > MIN_VOCAL_BAND_AVG;

      if (!isCurrentlyVoiced) {
        // Slowly adapt ambient noise floor upward/downward only during non-speech silence
        const clampedSample = Math.min(rms, 0.03);
        noiseFloorMap.set(uid, prevFloor * 0.9 + clampedSample * 0.1);
      }
      return isCurrentlyVoiced;
    };

    const interval = setInterval(() => {
      if (audioCtxRef.current && audioCtxRef.current.state !== 'running') {
        if ((isSeatedRef.current && !isMutedRef.current) || peersMapRef.current.size > 0) {
          void audioCtxRef.current.resume().catch(() => {});
        }
        setSpeakingUidsList((prev) => (prev.length === 0 ? prev : []));
        return;
      }

      const now = Date.now();
      const activeList: string[] = [];

      // 1. Check local mic energy (only when seated and unmuted)
      if (isSeatedRef.current && !isMutedRef.current && micAnalyserRef.current) {
        if (evaluateActiveVoice(authUid, micAnalyserRef.current)) {
          holdUntilMap.set(authUid, now + HOLD_MS);
        }
      } else {
        holdUntilMap.delete(authUid);
      }
      if ((holdUntilMap.get(authUid) || 0) > now && isSeatedRef.current && !isMutedRef.current) {
        activeList.push(authUid);
      }

      // 2. Check remote peers' incoming audio energy
      for (const entry of peersMapRef.current.values()) {
        if (entry.analyser && entry.pc.connectionState === 'connected') {
          if (evaluateActiveVoice(entry.peerUid, entry.analyser)) {
            holdUntilMap.set(entry.peerUid, now + HOLD_MS);
          }
        }
        if ((holdUntilMap.get(entry.peerUid) || 0) > now) {
          activeList.push(entry.peerUid);
        }
      }

      setSpeakingUidsList((prev) => {
        if (
          prev.length === activeList.length &&
          prev.every((id, idx) => id === activeList[idx])
        ) {
          return prev;
        }
        return activeList;
      });
    }, 100);

    return () => clearInterval(interval);
  }, [roomId, authUid]);

  // Cleanup everything on full unmount
  useEffect(() => {
    return () => {
      if (musicTrackRef.current) {
        musicTrackRef.current.stop();
        musicTrackRef.current.unpublish();
        musicTrackRef.current = null;
      }
      for (const peerUid of Array.from(peersMapRef.current.keys())) {
        closePeerEntry(peerUid);
      }
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((t) => {
          t.onended = null;
          t.stop();
        });
        micStreamRef.current = null;
      }
      if (syncedFallbackAudioRef.current) {
        syncedFallbackAudioRef.current.pause();
        syncedFallbackAudioRef.current.removeAttribute('src');
      }
      if (keepAliveOscRef.current) {
        try {
          keepAliveOscRef.current.stop();
        } catch {}
      }
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [closePeerEntry]);

  const liveSpeakingUserIds = useMemo(
    () => new Set(speakingUidsList),
    [speakingUidsList]
  );

  return {
    isSpeakerMuted,
    toggleSpeakerMuted,
    needsAudioUnlock,
    unlockRoomAudio,
    requestLiveMicStream,
    playSong,
    stopSong,
    pauseSong,
    resumeSong,
    seekSong,
    getSongCurrentTimeSec,
    songCurrentTimeSec,
    songDurationSec,
    liveSpeakingUserIds,
    connectedPeerCount: connectedPeerUids.length,
    remoteMusicState,
    micError,
  };
}
