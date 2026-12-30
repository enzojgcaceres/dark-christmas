import Phaser from 'phaser';

// Sonidos hechos con código (Web Audio). Para reemplazarlos por archivos propios:
// cargá un audio con la clave "sfx-<nombre>" (por ejemplo "sfx-punch") en BootScene
// y se va a usar ese en lugar del sintetizado.
export type SfxName =
  | 'punch' | 'hit' | 'jump' | 'fly' | 'flyHigh' | 'land' | 'dash' | 'star' | 'break' | 'click'
  | 'hurt' | 'loseLife' | 'enemyDown' | 'throw' | 'checkpoint' | 'fall' | 'alert' | 'bossRoar' | 'bossCrash' | 'win' | 'heart'
  | 'lever' | 'machine' | 'pop' | 'zap' | 'swish' | 'flare' | 'squeak' | 'fizz' | 'steal' | 'cannon' | 'boom' | 'beam' | 'magic' | 'shrink' | 'buzz';

let ctx: AudioContext | null = null;
let muted = false;

function audio(): AudioContext | null {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

// Los navegadores exigen un toque/tecla antes de sonar.
export function unlockAudio(): void {
  const unlock = () => audio();
  window.addEventListener('pointerdown', unlock, { once: true });
  window.addEventListener('keydown', unlock, { once: true });
  window.addEventListener('touchstart', unlock, { once: true });
}

export function setMuted(m: boolean): void {
  muted = m;
}

function tone(type: OscillatorType, f0: number, f1: number, dur: number, vol = 0.2, delay = 0): void {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur: number, vol = 0.2, freq = 1200): void {
  const a = audio();
  if (!a) return;
  const t = a.currentTime;
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  const g = a.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
}

const SYNTH: Record<SfxName, () => void> = {
  punch: () => noise(0.08, 0.15, 900),
  hit: () => { noise(0.1, 0.25, 500); tone('square', 180, 60, 0.12, 0.15); },
  jump: () => tone('square', 300, 750, 0.15, 0.1),
  fly: () => { tone('sine', 400, 1000, 0.35, 0.15); tone('triangle', 600, 1400, 0.35, 0.08, 0.05); },
  land: () => tone('sine', 160, 70, 0.1, 0.15),
  dash: () => noise(0.2, 0.2, 2500),
  star: () => { tone('triangle', 880, 880, 0.08, 0.15); tone('triangle', 1320, 1320, 0.12, 0.15, 0.07); },
  break: () => [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.12, 0.15, i * 0.07)),
  click: () => tone('sine', 700, 900, 0.06, 0.12),
  flyHigh: () => { tone('sine', 600, 1500, 0.35, 0.15); tone('triangle', 900, 2000, 0.35, 0.08, 0.05); },
  hurt: () => { tone('square', 500, 200, 0.2, 0.12); },
  loseLife: () => [523, 440, 349, 262].forEach((f, i) => tone('triangle', f, f * 0.98, 0.18, 0.15, i * 0.14)),
  enemyDown: () => { tone('square', 400, 900, 0.12, 0.1); tone('triangle', 1200, 1600, 0.1, 0.1, 0.1); },
  throw: () => tone('triangle', 500, 300, 0.12, 0.08),
  checkpoint: () => [659, 784, 988, 1319].forEach((f, i) => tone('square', f, f, 0.1, 0.08, i * 0.08)),
  fall: () => tone('sine', 800, 120, 0.6, 0.15),
  alert: () => { tone('square', 1100, 1100, 0.06, 0.06); tone('square', 1100, 1100, 0.06, 0.06, 0.1); },
  bossRoar: () => { noise(0.8, 0.3, 300); tone('sawtooth', 110, 60, 0.8, 0.15); },
  bossCrash: () => { noise(0.4, 0.35, 200); tone('square', 120, 40, 0.4, 0.15); },
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone('square', f, f, 0.16, 0.1, i * 0.13)),
  heart: () => [784, 988, 1175].forEach((f, i) => tone('sine', f, f, 0.12, 0.15, i * 0.08)),
  lever: () => { tone('square', 200, 120, 0.08, 0.12); noise(0.06, 0.15, 3000); },
  machine: () => [0, 0.15, 0.3, 0.45].forEach((d) => tone('square', 260, 200, 0.08, 0.06, d)),
  pop: () => { tone('sine', 500, 1200, 0.15, 0.15); tone('triangle', 1500, 1500, 0.1, 0.1, 0.12); },
  squeak: () => { tone('sine', 700, 1500, 0.09, 0.14); tone('sine', 1500, 900, 0.1, 0.12, 0.09); },
  flare: () => { noise(0.35, 0.16, 5000); tone('triangle', 1200, 600, 0.2, 0.05); },
  swish: () => { noise(0.18, 0.18, 3500); tone('sine', 900, 1800, 0.12, 0.05); },
  zap: () => { tone('sawtooth', 1400, 300, 0.14, 0.08); tone('sine', 2000, 900, 0.1, 0.06); },
  fizz: () => { noise(0.15, 0.15, 2500); tone('sine', 600, 200, 0.1, 0.08); },
  steal: () => [700, 600, 500].forEach((f, i) => tone('square', f, f, 0.08, 0.08, i * 0.08)),
  cannon: () => { noise(0.5, 0.35, 250); tone('square', 160, 40, 0.5, 0.18); },
  boom: () => { noise(0.45, 0.3, 400); tone('sawtooth', 220, 40, 0.4, 0.12); },
  beam: () => { tone('sine', 200, 900, 1.2, 0.1); tone('triangle', 300, 1200, 1.2, 0.06, 0.1); },
  magic: () => [523, 784, 1047, 1319, 1568, 2093].forEach((f, i) => tone('sine', f, f, 0.25, 0.12, i * 0.06)),
  shrink: () => [1319, 1047, 784, 1047, 1568].forEach((f, i) => tone('triangle', f, f, 0.18, 0.12, i * 0.08)),
  buzz: () => tone('square', 120, 110, 0.15, 0.06),
};

export function playSfx(scene: Phaser.Scene, name: SfxName): void {
  if (muted) return;
  const key = `sfx-${name}`;
  if (scene.cache.audio.exists(key)) {
    scene.sound.play(key);
    return;
  }
  try {
    SYNTH[name]();
  } catch {
    // sin audio disponible: seguimos jugando en silencio
  }
}
