import { LocalMusicTrack } from './deviceMusicStore';

interface BuiltInSongSpec {
  id: string;
  title: string;
  artist: string;
  album: string;
  bpm: number;
  durationSec: number;
  chords: number[][];
  melody: number[];
  style: 'lounge' | 'lofi' | 'party' | 'sunset' | 'club';
  dateAddedOffsetMs: number;
}

const BUILTIN_SPECS: BuiltInSongSpec[] = [
  {
    id: 'builtin-chill-lounge',
    title: 'Chill Lounge Vibes',
    artist: 'Nugget Studio',
    album: 'Nugget Room Beats',
    bpm: 92,
    durationSec: 16,
    chords: [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0],  // Am7
      [174.61, 220.0, 261.63, 349.23], // Fmaj7
      [196.0, 246.94, 293.66, 392.0],  // G6
    ],
    melody: [523.25, 659.25, 587.33, 523.25, 440.0, 523.25, 493.88, 392.0],
    style: 'lounge',
    dateAddedOffsetMs: 5000,
  },
  {
    id: 'builtin-desi-party',
    title: 'Desi Party Groove',
    artist: 'DJ Nugget',
    album: 'Nugget Room Beats',
    bpm: 116,
    durationSec: 16,
    chords: [
      [293.66, 349.23, 440.0], // Dm
      [261.63, 329.63, 392.0], // C
      [233.08, 293.66, 349.23], // Bb
      [220.0, 277.18, 329.63], // A
    ],
    melody: [587.33, 659.25, 698.46, 659.25, 587.33, 523.25, 587.33, 440.0],
    style: 'party',
    dateAddedOffsetMs: 4000,
  },
  {
    id: 'builtin-midnight-lofi',
    title: 'Late Night Lo-Fi',
    artist: 'Nugget Beats',
    album: 'Nugget Room Beats',
    bpm: 80,
    durationSec: 16,
    chords: [
      [293.66, 349.23, 440.0, 523.25], // Dm7
      [196.0, 246.94, 293.66, 349.23], // G7
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0],  // Am7
    ],
    melody: [440.0, 523.25, 493.88, 392.0, 349.23, 392.0, 329.63, 293.66],
    style: 'lofi',
    dateAddedOffsetMs: 3000,
  },
  {
    id: 'builtin-neon-club',
    title: 'Neon Club House',
    artist: 'Sonic Wave',
    album: 'Nugget Room Beats',
    bpm: 122,
    durationSec: 16,
    chords: [
      [220.0, 261.63, 329.63], // Am
      [174.61, 220.0, 261.63], // F
      [261.63, 329.63, 392.0], // C
      [196.0, 246.94, 293.66], // G
    ],
    melody: [659.25, 523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 493.88],
    style: 'club',
    dateAddedOffsetMs: 2000,
  },
  {
    id: 'builtin-sunset-chill',
    title: 'Sunset Acoustic Chill',
    artist: 'Aria Live',
    album: 'Nugget Room Beats',
    bpm: 88,
    durationSec: 16,
    chords: [
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [293.66, 369.99, 440.0, 523.25], // D7
    ],
    melody: [392.0, 493.88, 587.33, 493.88, 523.25, 440.0, 392.0, 369.99],
    style: 'sunset',
    dateAddedOffsetMs: 1000,
  },
];

const cachedBlobUrls = new Map<string, string>();
const BASE_TIMESTAMP = 1735689600000;

function writeWavString(view: DataView, offset: number, str: string): void {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

function synthesizeStereoWavBlobUrl(spec: BuiltInSongSpec): string {
  const existing = cachedBlobUrls.get(spec.id);
  if (existing) return existing;

  const sampleRate = 22050;
  const numChannels = 2;
  const totalSamples = sampleRate * spec.durationSec;
  const dataBytes = totalSamples * numChannels * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);

  writeWavString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeWavString(view, 8, 'WAVE');
  writeWavString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeWavString(view, 36, 'data');
  view.setUint32(40, dataBytes, true);

  const beatDur = 60 / spec.bpm;
  const barDur = beatDur * 4;
  const twoPi = Math.PI * 2;
  let noiseSeed = 1337;

  let byteOffset = 44;
  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const barIdx = Math.floor(t / barDur) % spec.chords.length;
    const chord = spec.chords[barIdx];
    const posInBar = t % barDur;
    const beatPos = t % beatDur;
    const eighthIdx = Math.floor(t / (beatDur * 0.5));
    const eighthPos = t % (beatDur * 0.5);

    // Warm electric piano / pad chord
    const chordEnv = Math.min(1, posInBar * 18) * Math.exp(-posInBar * 0.65);
    let padL = 0;
    let padR = 0;
    for (let c = 0; c < chord.length; c++) {
      const freq = chord[c];
      const voice =
        Math.sin(twoPi * freq * t) * 0.7 +
        Math.sin(twoPi * freq * 2 * t) * 0.18;
      if (c % 2 === 0) {
        padL += voice * 0.14;
        padR += voice * 0.09;
      } else {
        padL += voice * 0.09;
        padR += voice * 0.14;
      }
    }
    padL *= chordEnv;
    padR *= chordEnv;

    // Sub bass on chord root
    const bassFreq = chord[0] * 0.5;
    const bassEnv = Math.min(1, beatPos * 35) * Math.exp(-beatPos * 3.2);
    const bass = Math.sin(twoPi * bassFreq * t) * 0.24 * bassEnv;

    // Gentle plucked melody
    const melFreq = spec.melody[eighthIdx % spec.melody.length];
    const melEnv = Math.min(1, eighthPos * 50) * Math.exp(-eighthPos * 6.5);
    const mel =
      (Math.sin(twoPi * melFreq * t) + 0.3 * Math.sin(twoPi * melFreq * 2 * t)) *
      0.13 *
      melEnv;

    // Soft kick & hi-hat groove
    let drums = 0;
    const isKickBeat =
      spec.style === 'club' || spec.style === 'party'
        ? true
        : Math.floor(posInBar / beatDur) % 2 === 0;
    if (isKickBeat && beatPos < 0.18) {
      const kickFreq = 52 + 95 * Math.exp(-beatPos * 36);
      const kickEnv = Math.exp(-beatPos * 20);
      drums += Math.sin(twoPi * kickFreq * beatPos) * 0.32 * kickEnv;
    }

    // Crisp soft shaker / hat on off-beats
    noiseSeed = (noiseSeed * 16807) % 2147483647;
    const white = (noiseSeed / 1073741823.5) - 1;
    if (eighthPos < 0.045) {
      const hatGain = eighthIdx % 2 === 1 ? 0.055 : 0.025;
      drums += white * hatGain * Math.exp(-eighthPos * 75);
    }

    // Smooth loop crossfade at start/end (40ms)
    let masterEnv = 0.82;
    if (t < 0.04) masterEnv *= t / 0.04;
    else if (spec.durationSec - t < 0.04) masterEnv *= (spec.durationSec - t) / 0.04;

    const left = Math.max(-0.95, Math.min(0.95, (padL + bass + mel * 1.1 + drums) * masterEnv));
    const right = Math.max(-0.95, Math.min(0.95, (padR + bass + mel * 0.9 + drums) * masterEnv));

    view.setInt16(byteOffset, Math.round(left * 32767), true);
    view.setInt16(byteOffset + 2, Math.round(right * 32767), true);
    byteOffset += 4;
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  const url = URL.createObjectURL(blob);
  cachedBlobUrls.set(spec.id, url);
  return url;
}

const HIDDEN_BUILTIN_KEY = 'nugget_hidden_builtin_tracks';

function getHiddenBuiltInIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = localStorage.getItem(HIDDEN_BUILTIN_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as string[];
    return Array.isArray(arr) ? new Set(arr) : new Set();
  } catch {
    return new Set();
  }
}

export function hideBuiltInTrack(trackId: string): void {
  if (!trackId.startsWith('builtin-') || typeof window === 'undefined') return;
  const set = getHiddenBuiltInIds();
  set.add(trackId);
  try {
    localStorage.setItem(HIDDEN_BUILTIN_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // Ignore storage quota
  }
}

export function resetHiddenBuiltInTracks(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(HIDDEN_BUILTIN_KEY);
  } catch {
    // Ignore
  }
}

export function getBuiltInMusicTracks(includeHidden = false): LocalMusicTrack[] {
  if (typeof window === 'undefined') return [];
  const hidden = includeHidden ? new Set<string>() : getHiddenBuiltInIds();
  return BUILTIN_SPECS.filter((s) => !hidden.has(s.id)).map((spec) => ({
    id: spec.id,
    title: spec.title,
    artist: spec.artist,
    album: spec.album,
    path: `/NuggetRoomBeats/${spec.id}.wav`,
    folderName: 'Nugget Room Beats',
    folderPath: '/NuggetRoomBeats',
    durationMs: spec.durationSec * 1000,
    dateAdded: BASE_TIMESTAMP + spec.dateAddedOffsetMs,
    audioUrl: synthesizeStereoWavBlobUrl(spec),
  }));
}

export function getBuiltInTrackById(trackId: string): LocalMusicTrack | null {
  const spec = BUILTIN_SPECS.find((s) => s.id === trackId);
  if (!spec) return null;
  return {
    id: spec.id,
    title: spec.title,
    artist: spec.artist,
    album: spec.album,
    path: `/NuggetRoomBeats/${spec.id}.wav`,
    folderName: 'Nugget Room Beats',
    folderPath: '/NuggetRoomBeats',
    durationMs: spec.durationSec * 1000,
    dateAdded: BASE_TIMESTAMP + spec.dateAddedOffsetMs,
    audioUrl: synthesizeStereoWavBlobUrl(spec),
  };
}
