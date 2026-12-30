import { GROUND_TOP } from '../config';
import type { LevelData } from './types';

// Nivel 1: La cubierta de la nave. Jefe: Glotón Galáctico.
export const LEVEL1: LevelData = {
  number: 1,
  name: 'La cubierta',
  theme: 'deck',
  teleport: false,
  start: { x: 640, y: 600 },
  ship: { x: -20 },
  door: { x: 150, y: GROUND_TOP + 40 },
  machine: { x: 380 },
  lever: { x: 560, y: GROUND_TOP + 70 },
  chute: { x: 710, y: GROUND_TOP - 20 },
  cannon: { x: 870, y: GROUND_TOP + 50 },
  boss: { kind: 'gloton', name: '¡GLOTÓN GALÁCTICO!', tip: '¡Tirale asteroides!' },
};
