import type { MonkeyKind } from '../entities/Monkey';

export interface WaveData {
  trigger: number; // al pasar esta x, se traba la pantalla
  lockX: number; // borde izquierdo de la pantalla trabada (ancho = GAME_W)
  spawns: { kind: MonkeyKind; side: 'left' | 'right'; delay: number }[];
}

export interface LevelData {
  number: number;
  name: string;
  worldW: number;
  start: { x: number; y: number };
  checkpoints: number[];
  crates: { x: number; y: number; loot: 'stars' | 'heart' }[];
  stars: { x: number; y: number; z: number }[]; // z > 0 = flotando (para juntar volando)
  pits: { x: number; w: number; hint?: string }[];
  waves: WaveData[];
  boss: { trigger: number; arenaMin: number; arenaMax: number; name: string; tip: string };
}
