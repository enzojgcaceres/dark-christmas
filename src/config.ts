// Medidas base del juego (se escala para entrar en cualquier pantalla).
export const GAME_W = 1280;
export const GAME_H = 720;

// La calle: franja del piso en la vista 3/4. Y = profundidad (más abajo = más cerca).
export const GROUND_TOP = 400;
export const GROUND_BOTTOM = 690;

export const FONT = '"Arial Rounded MT Bold", "Trebuchet MS", "Verdana", sans-serif';

export type Difficulty = 'peques' | 'grandes';

export interface DifficultySettings {
  label: string;
  flyDrain: number; // cuánto medidor de vuelo se gasta por segundo
  flyRefill: number; // cuánto se recarga por segundo en el piso
  dummyHp: number; // golpes que aguanta un muñeco de práctica
}

export const DIFFICULTY: Record<Difficulty, DifficultySettings> = {
  peques: { label: 'Peques (4-5)', flyDrain: 0.12, flyRefill: 0.5, dummyHp: 2 },
  grandes: { label: 'Grandes (6-9)', flyDrain: 0.22, flyRefill: 0.35, dummyHp: 3 },
};

export const PLAYER = {
  speedX: 300,
  speedY: 200,
  jumpV: 620,
  gravity: 1600,
  flyZ: 140,
  dashSpeed: 900,
  dashTime: 0.18,
  dashCooldown: 0.55,
  attackTime: 0.26,
};
