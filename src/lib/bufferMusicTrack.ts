import { getSavedDeviceMusicBlob } from './deviceMusicStore';

/**
 * Dedicated BufferSourceAudioTrack (AgoraRTC.createBufferSourceAudioTrack equivalent).
 * Decodes song audio into a Web Audio AudioBuffer and plays it via a dedicated
 * AudioBufferSourceNode inside the room AudioContext so:
 *  - musicTrack.start() plays locally via localOutGain -> audioCtx.destination
 *  - musicTrack.publish() broadcasts to all peers via publishOutGain -> WebRTC destination
 *  - musicTrack.stop() / unpublish() stops ONLY the song track without ever touching micTrack
 *    (preventing Android/iOS HTMLAudioElement audio-focus hijacking that mutes voice chat).
 */
export interface BufferSourceAudioTrack {
  readonly trackId: string;
  start: (offsetSec?: number) => void;
  stop: () => void;
  pause: () => void;
  resume: () => void;
  seek: (targetSec: number) => void;
  publish: () => void;
  unpublish: () => void;
  setLoop: (loop: boolean) => void;
  isPlaying: () => boolean;
  isPublished: () => boolean;
  getCurrentTimeSec: () => number;
  getDurationSec: () => number;
}

export interface CreateBufferSourceAudioTrackConfig {
  trackId: string;
  source: File | Blob | string;
  audioCtx: AudioContext;
  localOutGain: GainNode;
  publishOutGain: GainNode;
  loop?: boolean;
  onNaturallyEnded?: () => void;
}

interface CachedDecodedEntry {
  cacheKey: string;
  buffer: AudioBuffer;
}

const MAX_BUFFER_CACHE = 4;
const decodedBufferCache: CachedDecodedEntry[] = [];

function getCachedAudioBuffer(cacheKey: string): AudioBuffer | null {
  const idx = decodedBufferCache.findIndex((item) => item.cacheKey === cacheKey);
  if (idx < 0) return null;
  const [hit] = decodedBufferCache.splice(idx, 1);
  decodedBufferCache.push(hit);
  return hit.buffer;
}

function putCachedAudioBuffer(cacheKey: string, buffer: AudioBuffer): void {
  const existingIdx = decodedBufferCache.findIndex((item) => item.cacheKey === cacheKey);
  if (existingIdx >= 0) {
    decodedBufferCache.splice(existingIdx, 1);
  }
  decodedBufferCache.push({ cacheKey, buffer });
  while (decodedBufferCache.length > MAX_BUFFER_CACHE) {
    decodedBufferCache.shift();
  }
}

async function resolveSongArrayBuffer(
  trackId: string,
  source: File | Blob | string
): Promise<ArrayBuffer> {
  if (source instanceof Blob) {
    return source.arrayBuffer();
  }

  // Prefer direct IndexedDB Blob for saved device songs so expired object URLs never fail
  const idbBlob = await getSavedDeviceMusicBlob(trackId);
  if (idbBlob) {
    return idbBlob.arrayBuffer();
  }

  const response = await fetch(source);
  if (!response.ok) {
    throw new Error(`Failed to load audio source (${response.status})`);
  }
  return response.arrayBuffer();
}

export async function createBufferSourceAudioTrack(
  config: CreateBufferSourceAudioTrackConfig
): Promise<BufferSourceAudioTrack> {
  const {
    trackId,
    source,
    audioCtx,
    localOutGain,
    publishOutGain,
    loop = false,
    onNaturallyEnded,
  } = config;

  if (audioCtx.state === 'suspended') {
    await audioCtx.resume().catch(() => {});
  }

  const cacheKey =
    typeof source === 'string' ? `${trackId}::${source}` : `${trackId}::blob-${source.size}`;

  let decodedBuffer = getCachedAudioBuffer(cacheKey);
  if (!decodedBuffer) {
    const rawArrayBuffer = await resolveSongArrayBuffer(trackId, source);
    // Slice a copy because decodeAudioData detaches its input ArrayBuffer in some browsers
    decodedBuffer = await audioCtx.decodeAudioData(rawArrayBuffer.slice(0));
    putCachedAudioBuffer(cacheKey, decodedBuffer);
  }

  const bufferDurationSec = Math.max(0.01, decodedBuffer.duration || 0.01);

  // Per-track sub-routing node so publish()/unpublish() never interrupts local playback or micTrack
  const trackBusGain = audioCtx.createGain();
  trackBusGain.gain.value = 1;

  let activeSourceNode: AudioBufferSourceNode | null = null;
  let localConnected = false;
  let publishedConnected = false;
  let loopEnabled = Boolean(loop);
  let playing = false;
  let disposed = false;
  let pausedOffsetSec = 0;
  let startedAtCtxTime = 0;
  let suppressNextEndedEvent = false;

  const computeCurrentPositionSec = (): number => {
    if (!playing) {
      return Math.min(bufferDurationSec, Math.max(0, pausedOffsetSec));
    }
    const elapsed = Math.max(0, audioCtx.currentTime - startedAtCtxTime);
    const rawPos = pausedOffsetSec + elapsed;
    if (loopEnabled) {
      return rawPos % bufferDurationSec;
    }
    return Math.min(bufferDurationSec, rawPos);
  };

  const teardownActiveNode = () => {
    if (!activeSourceNode) return;
    const node = activeSourceNode;
    activeSourceNode = null;
    suppressNextEndedEvent = true;
    node.onended = null;
    try {
      node.stop();
    } catch {
      // Already stopped
    }
    try {
      node.disconnect();
    } catch {
      // Already disconnected
    }
  };

  const spawnAndStartNode = (offsetSec: number) => {
    if (disposed) return;
    teardownActiveNode();

    if (audioCtx.state === 'suspended') {
      void audioCtx.resume().catch(() => {});
    }

    if (!localConnected) {
      try {
        trackBusGain.connect(localOutGain);
        localConnected = true;
      } catch {
        // Ignore if context closing
      }
    }

    const clampedOffset = loopEnabled
      ? ((offsetSec % bufferDurationSec) + bufferDurationSec) % bufferDurationSec
      : Math.min(Math.max(0, offsetSec), Math.max(0, bufferDurationSec - 0.02));

    const node = audioCtx.createBufferSource();
    node.buffer = decodedBuffer;
    node.loop = loopEnabled;
    if (loopEnabled) {
      node.loopStart = 0;
      node.loopEnd = bufferDurationSec;
    }
    node.connect(trackBusGain);

    suppressNextEndedEvent = false;
    node.onended = () => {
      if (suppressNextEndedEvent || disposed) return;
      if (activeSourceNode === node) {
        activeSourceNode = null;
        playing = false;
        pausedOffsetSec = 0;
        onNaturallyEnded?.();
      }
    };

    pausedOffsetSec = clampedOffset;
    startedAtCtxTime = audioCtx.currentTime;
    playing = true;
    activeSourceNode = node;
    node.start(0, clampedOffset);
  };

  return {
    trackId,
    start: (offsetSec = 0) => {
      disposed = false;
      spawnAndStartNode(offsetSec);
    },
    stop: () => {
      disposed = true;
      playing = false;
      pausedOffsetSec = 0;
      teardownActiveNode();
      if (localConnected) {
        try {
          trackBusGain.disconnect(localOutGain);
        } catch {}
        localConnected = false;
      }
      if (publishedConnected) {
        try {
          trackBusGain.disconnect(publishOutGain);
        } catch {}
        publishedConnected = false;
      }
    },
    pause: () => {
      if (!playing) return;
      pausedOffsetSec = computeCurrentPositionSec();
      playing = false;
      teardownActiveNode();
    },
    resume: () => {
      if (playing || disposed) return;
      spawnAndStartNode(pausedOffsetSec);
    },
    seek: (targetSec: number) => {
      const clamped = Math.min(bufferDurationSec, Math.max(0, targetSec));
      pausedOffsetSec = clamped;
      if (playing && !disposed) {
        spawnAndStartNode(clamped);
      }
    },
    publish: () => {
      if (disposed || publishedConnected) return;
      try {
        trackBusGain.connect(publishOutGain);
        publishedConnected = true;
      } catch {
        // Ignore if context closing
      }
    },
    unpublish: () => {
      if (!publishedConnected) return;
      try {
        trackBusGain.disconnect(publishOutGain);
      } catch {}
      publishedConnected = false;
    },
    setLoop: (nextLoop: boolean) => {
      loopEnabled = Boolean(nextLoop);
      if (activeSourceNode) {
        activeSourceNode.loop = loopEnabled;
        if (loopEnabled) {
          activeSourceNode.loopStart = 0;
          activeSourceNode.loopEnd = bufferDurationSec;
        }
      }
    },
    isPlaying: () => playing && !disposed,
    isPublished: () => publishedConnected && !disposed,
    getCurrentTimeSec: () => computeCurrentPositionSec(),
    getDurationSec: () => bufferDurationSec,
  };
}
