// All sounds are generated in code with the Web Audio API, so the game
// ships with no external audio files and no licensing concerns.
// The sounds are deliberately soft: gentle wooden "taps", rounded chimes,
// and a very quiet ambient pad.

type Sfx = 'move' | 'capture' | 'crown' | 'win' | 'select';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let musicStarted = false;
let muted = false;

const MASTER_VOLUME = 0.8;

const ensureContext = () => {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : MASTER_VOLUME;
    master.connect(ctx.destination);
  }
  return ctx;
};

/** Browsers block audio until a user gesture, so call this from one. */
export const unlockAudio = () => {
  const c = ensureContext();
  if (c && c.state === 'suspended') c.resume();
  startMusic();
};

export const setMuted = (value: boolean) => {
  muted = value;
  if (master && ctx) master.gain.setTargetAtTime(value ? 0 : MASTER_VOLUME, ctx.currentTime, 0.05);
};

// A soft sine/triangle note with a smooth fade in and out.
const tone = (
  freq: number,
  start: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.08,
  endFreq?: number
) => {
  if (!ctx || !master) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(master);
  osc.start(start);
  osc.stop(start + duration + 0.05);
};

// A short, muffled wooden "tap": a burst of filtered noise.
const tap = (start: number, freq = 700, volume = 0.25) => {
  if (!ctx || !master) return;
  const length = Math.floor(ctx.sampleRate * 0.06);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = 3;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(start);
};

export const playSfx = (name: Sfx) => {
  const c = ensureContext();
  if (!c || muted) return;
  if (c.state === 'suspended') c.resume();
  const t = c.currentTime;
  switch (name) {
    case 'select':
      tone(520, t, 0.07, 'sine', 0.04);
      break;
    case 'move':
      tap(t, 700, 0.3);
      tone(180, t, 0.12, 'sine', 0.07, 120);
      break;
    case 'capture':
      tap(t, 500, 0.35);
      tap(t + 0.07, 850, 0.22);
      tone(150, t, 0.2, 'sine', 0.09, 90);
      break;
    case 'crown':
      [523.25, 659.25, 783.99].forEach((f, i) => tone(f, t + i * 0.12, 0.5, 'sine', 0.06));
      break;
    case 'win':
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, t + i * 0.16, 0.8, 'sine', 0.07));
      break;
  }
};

// Calm ambient music: a very soft pad that glides through four chords, plus an
// occasional gentle high note. Everything is sine waves at low volume.
const CHORDS: number[][] = [
  [110.0, 164.81, 220.0, 261.63], // A minor
  [87.31, 130.81, 174.61, 220.0], // F major
  [130.81, 196.0, 261.63, 329.63], // C major
  [98.0, 146.83, 196.0, 246.94], // G major
];
const BELL_NOTES = [440.0, 523.25, 587.33, 659.25, 783.99]; // A minor pentatonic
const CHORD_SECONDS = 14;

const startMusic = () => {
  if (musicStarted || !ctx || !master) return;
  musicStarted = true;
  const audio = ctx;

  const padGain = audio.createGain();
  padGain.gain.value = 0.03;
  const filter = audio.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 650;
  filter.connect(padGain);
  padGain.connect(master);

  const bellGain = audio.createGain();
  bellGain.gain.value = 0.03;
  bellGain.connect(master);

  const playChord = (chord: number[]) => {
    const start = audio.currentTime;
    const end = start + CHORD_SECONDS + 4;
    chord.forEach(freq => {
      const osc = audio.createOscillator();
      const g = audio.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      // Slow fade in and out so chord changes are smooth and never abrupt.
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.25, start + 4);
      g.gain.linearRampToValueAtTime(0.25, end - 4);
      g.gain.linearRampToValueAtTime(0.0001, end);
      osc.connect(g);
      g.connect(filter);
      osc.start(start);
      osc.stop(end + 0.1);
    });
  };

  const playBell = () => {
    const start = audio.currentTime;
    const freq = BELL_NOTES[Math.floor(Math.random() * BELL_NOTES.length)];
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(0.5, start + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, start + 3.5);
    osc.connect(g);
    g.connect(bellGain);
    osc.start(start);
    osc.stop(start + 3.6);
  };

  let chordIndex = 0;
  playChord(CHORDS[chordIndex]);
  window.setInterval(() => {
    chordIndex = (chordIndex + 1) % CHORDS.length;
    playChord(CHORDS[chordIndex]);
  }, CHORD_SECONDS * 1000);

  const scheduleBell = () => {
    window.setTimeout(() => {
      if (document.visibilityState === 'visible') playBell();
      scheduleBell();
    }, 5000 + Math.random() * 5000);
  };
  scheduleBell();

  // Don't keep making sound while the tab is in the background.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') audio.suspend();
    else audio.resume();
  });
};
