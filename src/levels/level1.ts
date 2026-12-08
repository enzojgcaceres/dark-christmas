import { GROUND_TOP } from '../config';
import type { LevelData } from './types';

// Nivel 1: El taller de Papá Noel. Jefe: Calabazón Gruñón.
export const LEVEL1: LevelData = {
  number: 1,
  name: 'El taller',
  start: { x: 640, y: 600 },
  house: { x: -20 },
  door: { x: 150, y: GROUND_TOP + 40 },
  machine: { x: 380 },
  lever: { x: 560, y: GROUND_TOP + 70 },
  chute: { x: 710, y: GROUND_TOP - 20 },
  bag: { x: 860, y: GROUND_TOP + 50 },
  boss: { name: '¡CALABAZÓN GRUÑÓN!', tip: '¡Tirale regalos!' },
};
