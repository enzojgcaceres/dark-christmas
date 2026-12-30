import { GROUND_TOP } from '../config';
import type { LevelData } from './types';

// Nivel 2: La sala de motores. Llegan teletransportadores. Jefe: Medusón Eléctrico.
export const LEVEL2: LevelData = {
  number: 2,
  name: 'La sala de motores',
  theme: 'engines',
  teleport: true,
  start: { x: 640, y: 600 },
  ship: { x: -20 },
  door: { x: 150, y: GROUND_TOP + 40 },
  machine: { x: 380 },
  lever: { x: 560, y: GROUND_TOP + 70 },
  chute: { x: 710, y: GROUND_TOP - 20 },
  cannon: { x: 870, y: GROUND_TOP + 50 },
  boss: { kind: 'medusa', name: '¡MEDUSÓN ELÉCTRICO!', tip: '¡Volá y tirale asteroides!' },
};
