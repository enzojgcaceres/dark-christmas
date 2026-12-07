import Phaser from 'phaser';

// Sonidos hechos con código (Web Audio). Para reemplazarlos por archivos propios:
// cargá un audio con la clave "sfx-<nombre>" (por ejemplo "sfx-punch") en BootScene
// y se va a usar ese en lugar del sintetizado.
export type SfxName = 'punch' | 'hit' | 'jump' | 'fly' | 'land' | 'dash' | 'star' | 'break' | 'click';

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
