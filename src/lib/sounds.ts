// Robust sound manager utility with Web Audio synthesizer fallback
let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!audioCtx) {
      const AudioCtxClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtxClass) {
        audioCtx = new AudioCtxClass();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

// Unlock audio context on first user interaction if suspended
if (typeof window !== 'undefined') {
  const unlockAudio = () => {
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  };
  window.addEventListener('pointerdown', unlockAudio, { once: true, passive: true });
  window.addEventListener('touchstart', unlockAudio, { once: true, passive: true });
  window.addEventListener('keydown', unlockAudio, { once: true, passive: true });
}

export type SoundType =
  | 'message'
  | 'join'
  | 'leave'
  | 'gift'
  | 'click'
  | 'roll'
  | 'win'
  | 'capture'
  | 'portal'
  | 'splash'
  | 'levelUp'
  | 'birthday';

const BIRTHDAY_MUSIC_DURATION_MS = 7000;
let birthdayMusicPlayingUntilMs = 0;
let activeBirthdayStopTimer: number | null = null;
let activeBirthdayNodes: Array<{ stop?: (when?: number) => void; disconnect: () => void }> = [];

export function stopBirthdayMusic() {
  birthdayMusicPlayingUntilMs = 0;
  if (activeBirthdayStopTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(activeBirthdayStopTimer);
    activeBirthdayStopTimer = null;
  }
  for (const node of activeBirthdayNodes) {
    try {
      node.stop?.();
    } catch {
      // Ignore already stopped oscillator
    }
    try {
      node.disconnect();
    } catch {
      // Ignore already disconnected node
    }
  }
  activeBirthdayNodes = [];
}

/**
 * Plays a warm, celebratory 7-second "Happy Birthday to You" melody once.
 * Subsequent calls during the 7-second playback window are ignored so it
 * never overlaps or restarts abruptly ("7 sec ek baar").
 */
export function playBirthdayMusic(): boolean {
  const nowWallMs = Date.now();
  if (nowWallMs < birthdayMusicPlayingUntilMs) {
    return false;
  }

  const ctx = getAudioContext();
  if (!ctx) return false;

  stopBirthdayMusic();
  birthdayMusicPlayingUntilMs = nowWallMs + BIRTHDAY_MUSIC_DURATION_MS;

  try {
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(0.32, ctx.currentTime + 0.03);
    masterGain.gain.setValueAtTime(0.32, ctx.currentTime + 6.45);
    masterGain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 7.0);
    masterGain.connect(ctx.destination);
    activeBirthdayNodes.push(masterGain);

    const startOffset = ctx.currentTime + 0.03;

    // 25-note "Happy Birthday to You" melody in C Major (3/4 waltz, 0.00s -> 7.00s)
    const melodyNotes: ReadonlyArray<readonly [number, number, number]> = [
      // Phrase 1: Hap-py Birth-day to you
      [392.0, 0.0, 0.16],
      [392.0, 0.17, 0.12],
      [440.0, 0.3, 0.28],
      [392.0, 0.6, 0.28],
      [523.25, 0.9, 0.28],
      [493.88, 1.2, 0.5],
      // Phrase 2: Hap-py Birth-day to you
      [392.0, 1.74, 0.16],
      [392.0, 1.91, 0.12],
      [440.0, 2.04, 0.28],
      [392.0, 2.34, 0.28],
      [587.33, 2.64, 0.28],
      [523.25, 2.94, 0.5],
      // Phrase 3: Hap-py Birth-day dear friend
      [392.0, 3.48, 0.16],
      [392.0, 3.65, 0.12],
      [783.99, 3.78, 0.28],
      [659.25, 4.08, 0.28],
      [523.25, 4.38, 0.26],
      [493.88, 4.66, 0.26],
      [440.0, 4.94, 0.44],
      // Phrase 4: Hap-py Birth-day to you!
      [698.46, 5.42, 0.16],
      [698.46, 5.59, 0.12],
      [659.25, 5.72, 0.26],
      [523.25, 6.0, 0.24],
      [587.33, 6.26, 0.24],
      [523.25, 6.52, 0.46],
    ];

    for (const [freq, timeOffset, dur] of melodyNotes) {
      const noteStart = startOffset + timeOffset;
      const noteEnd = noteStart + dur + 0.08;

      // Primary warm celesta/triangle voice
      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, noteStart);

      noteGain.gain.setValueAtTime(0.0001, noteStart);
      noteGain.gain.linearRampToValueAtTime(0.28, noteStart + 0.018);
      noteGain.gain.exponentialRampToValueAtTime(0.06, noteStart + dur);
      noteGain.gain.linearRampToValueAtTime(0.0001, noteEnd);

      osc.connect(noteGain);
      noteGain.connect(masterGain);
      osc.start(noteStart);
      osc.stop(noteEnd + 0.01);
      activeBirthdayNodes.push(osc, noteGain);

      // Soft bell harmonic shimmer an octave above
      const shimmerOsc = ctx.createOscillator();
      const shimmerGain = ctx.createGain();
      shimmerOsc.type = 'sine';
      shimmerOsc.frequency.setValueAtTime(freq * 2, noteStart);

      shimmerGain.gain.setValueAtTime(0.0001, noteStart);
      shimmerGain.gain.linearRampToValueAtTime(0.075, noteStart + 0.012);
      shimmerGain.gain.exponentialRampToValueAtTime(0.005, noteStart + dur * 0.85);
      shimmerGain.gain.linearRampToValueAtTime(0.0001, noteEnd);

      shimmerOsc.connect(shimmerGain);
      shimmerGain.connect(masterGain);
      shimmerOsc.start(noteStart);
      shimmerOsc.stop(noteEnd + 0.01);
      activeBirthdayNodes.push(shimmerOsc, shimmerGain);
    }

    // Soft warm harmonic accompaniment chords on phrase downbeats
    const chords: ReadonlyArray<{ time: number; dur: number; freqs: readonly number[] }> = [
      { time: 0.3, dur: 0.85, freqs: [261.63, 329.63] }, // C major
      { time: 1.2, dur: 0.55, freqs: [246.94, 293.66] }, // G major
      { time: 2.04, dur: 0.85, freqs: [246.94, 293.66] }, // G7 color
      { time: 2.94, dur: 0.55, freqs: [261.63, 329.63] }, // C major
      { time: 3.78, dur: 0.85, freqs: [261.63, 329.63] }, // C major
      { time: 4.66, dur: 0.72, freqs: [174.61, 220.0, 261.63] }, // F major
      { time: 5.72, dur: 0.72, freqs: [261.63, 329.63, 392.0] }, // C major
      { time: 6.52, dur: 0.48, freqs: [261.63, 329.63, 392.0, 659.25] }, // Final sparkle chord
    ];

    for (const chord of chords) {
      const cStart = startOffset + chord.time;
      const cEnd = cStart + chord.dur;
      for (const f of chord.freqs) {
        const padOsc = ctx.createOscillator();
        const padGain = ctx.createGain();
        padOsc.type = 'sine';
        padOsc.frequency.setValueAtTime(f, cStart);

        padGain.gain.setValueAtTime(0.0001, cStart);
        padGain.gain.linearRampToValueAtTime(0.06, cStart + 0.04);
        padGain.gain.linearRampToValueAtTime(0.0001, cEnd);

        padOsc.connect(padGain);
        padGain.connect(masterGain);
        padOsc.start(cStart);
        padOsc.stop(cEnd + 0.02);
        activeBirthdayNodes.push(padOsc, padGain);
      }
    }

    if (typeof window !== 'undefined') {
      activeBirthdayStopTimer = window.setTimeout(() => {
        stopBirthdayMusic();
      }, BIRTHDAY_MUSIC_DURATION_MS + 120);
    }

    return true;
  } catch {
    birthdayMusicPlayingUntilMs = 0;
    return false;
  }
}

function playSynthesizedSound(type: SoundType) {
  if (type === 'birthday') {
    playBirthdayMusic();
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    switch (type) {
      case 'click':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.exponentialRampToValueAtTime(200, now + 0.05);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.05);
        osc.start(now);
        osc.stop(now + 0.05);
        break;

      case 'win':
      case 'gift':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now); // C5
        osc.frequency.setValueAtTime(659.25, now + 0.08); // E5
        osc.frequency.setValueAtTime(783.99, now + 0.16); // G5
        osc.frequency.setValueAtTime(1046.5, now + 0.24); // C6
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
        break;

      case 'levelUp':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.3);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.35);
        osc.start(now);
        osc.stop(now + 0.35);
        break;

      default:
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
        break;
    }
  } catch {}
}

export type AudioEmojiId =
  | 'sleepy'
  | 'laugh'
  | 'kiss'
  | 'broken-heart'
  | 'heart'
  | 'devil'
  | 'crying'
  | 'angry';

export function playAudioEmojiSound(_emojiId: string) {
  // Audio disabled for live reaction stickers (silent animation-only reactions)
}

export function playSound(type: SoundType) {
  playSynthesizedSound(type);
}
