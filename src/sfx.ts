// All sounds are generated in code with the Web Audio API, so the game
// ships with no external audio files and no licensing concerns.

type Sfx = 'move' | 'capture' | 'crown' | 'win' | 'select';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let musicStarted = false;
let muted = false;

const ensureContext = () => {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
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
  if (master && ctx) master.gain.setTargetAtTime(value ? 0 : 1, ctx.currentTime, 0.05);
};

const tone = (
  freq: number,
  start: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.2,
  endFreq?: number
) => {
  if (!ctx || !master) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(master);
  osc.start(start);
  osc.stop(start + duration + 0.05);
};

export const playSfx = (name: Sfx) => {
  const c = ensureContext();
  if (!c || muted) return;
  if (c.state === 'suspended') c.resume();
  const t = c.currentTime;
  switch (name) {
    case 'select':
      tone(660, t, 0.08, 'sine', 0.12);
      break;
    case 'move':
      tone(320, t, 0.14, 'triangle', 0.25, 520);
      break;
    case 'capture':
      tone(180, t, 0.2, 'sawtooth', 0.18, 60);
      tone(520, t + 0.05, 0.18, 'square', 0.12, 880);
      break;
    case 'crown':
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, t + i * 0.09, 0.25, 'triangle', 0.2));
      break;
    case 'win':
      [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5].forEach((f, i) =>
        tone(f, t + i * 0.13, 0.35, 'triangle', 0.22)
      );
      break;
  }
};

// A quiet, slowly shifting space pad for background music.
const startMusic = () => {
  if (musicStarted || !ctx || !master) return;
  musicStarted = true;

  const musicGain = ctx.createGain();
  musicGain.gain.value = 0.05;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  filter.connect(musicGain);
  musicGain.connect(master);

  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = 0.08;
  lfoGain.gain.value = 400;
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);
  lfo.start();

  // A minor 9 chord, lightly detuned for width.
  [110, 164.81, 220, 261.63, 329.63].forEach((f, i) => {
    [-4, 4].forEach(detune => {
      const osc = ctx!.createOscillator();
      const g = ctx!.createGain();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = detune;
      g.gain.value = 0.15;
      osc.connect(g);
      g.connect(filter);
      osc.start();
    });
  });
};
