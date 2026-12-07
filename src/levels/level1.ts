import type { LevelData } from './types';

const row = (x0: number, n: number, step: number, y: number, z: number) =>
  Array.from({ length: n }, (_, i) => ({ x: x0 + i * step, y, z }));

// Nivel 1: La ciudad. Tres oleadas de monitos, dos pozos de obra y el Cangrejón Chatarra.
export const LEVEL1: LevelData = {
  number: 1,
  name: 'La ciudad',
  worldW: 7300,
  start: { x: 220, y: 580 },
  checkpoints: [2750, 4950, 6000],
  crates: [
    { x: 720, y: 520, loot: 'stars' },
    { x: 860, y: 650, loot: 'stars' },
    { x: 2550, y: 600, loot: 'heart' },
    { x: 4550, y: 520, loot: 'stars' },
    { x: 4700, y: 650, loot: 'heart' },
    { x: 5850, y: 560, loot: 'heart' },
  ],
  stars: [
    ...row(420, 4, 70, 580, 0), // en el piso, para arrancar
    ...row(1500, 4, 80, 520, 120), // vuelo bajo
    ...row(2160, 3, 70, 560, 170), // arriba del primer pozo (saltando)
    ...row(3200, 4, 80, 560, 250), // vuelo alto
    ...row(3930, 5, 75, 560, 250), // arriba del pozo grande
  ],
  pits: [
    { x: 2150, w: 190, hint: '¡Saltá!' },
    { x: 3900, w: 400, hint: '¡Volá!' },
  ],
  waves: [
    {
      trigger: 1150, lockX: 650,
      spawns: [
        { kind: 'pegador', side: 'right', delay: 0 },
        { kind: 'pegador', side: 'right', delay: 0.8 },
        { kind: 'pegador', side: 'left', delay: 2.5 },
      ],
    },
    {
      trigger: 3050, lockX: 2580,
      spawns: [
        { kind: 'pegador', side: 'right', delay: 0 },
        { kind: 'bananero', side: 'right', delay: 0.6 },
        { kind: 'pegador', side: 'left', delay: 1.5 },
        { kind: 'pegador', side: 'right', delay: 5 },
      ],
    },
    {
      trigger: 5250, lockX: 4800,
      spawns: [
        { kind: 'pegador', side: 'right', delay: 0 },
        { kind: 'pegador', side: 'left', delay: 0.5 },
        { kind: 'bananero', side: 'right', delay: 1.5 },
        { kind: 'pegador', side: 'right', delay: 4 },
        { kind: 'bananero', side: 'left', delay: 5 },
      ],
    },
  ],
  boss: {
    trigger: 6450, arenaMin: 6020, arenaMax: 7300,
    name: '¡CANGREJÓN CHATARRA!',
    tip: 'Pegale cuando esté mareado',
  },
};
