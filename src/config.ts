// Medidas base del juego (se escala para entrar en cualquier pantalla).
export const GAME_W = 1280;
export const GAME_H = 720;

// La calle: franja del piso en la vista 3/4. Y = profundidad (más abajo = más cerca).
export const GROUND_TOP = 420;
export const GROUND_BOTTOM = 700;

export const FONT = '"Arial Rounded MT Bold", "Trebuchet MS", "Verdana", sans-serif';

export type Difficulty = 'peques' | 'grandes';

export interface DifficultySettings {
  label: string;
  hearts: number; // salud del héroe
  lives: number;
  invulnTime: number; // segundos sin recibir daño después de un golpe
  flyDrain: number; // medidor de vuelo que se gasta por segundo
  flyRefill: number; // cuánto se recarga por segundo en el piso
  crateHp: number;
  enemyHp: number;
  enemySpeed: number;
  enemyWindup: number; // aviso "!" antes de pegar (más largo = más fácil)
  enemyCooldown: number;
  maxAttackers: number; // cuántos monitos pueden atacar a la vez
  bananaSpeed: number;
  bossHp: number;
  bossChargeSpeed: number;
  bossThrowsBolts: boolean;
  waveScale: number; // multiplicador de enemigos por oleada
}

export const DIFFICULTY: Record<Difficulty, DifficultySettings> = {
  peques: {
    label: 'Peques (4-5)', hearts: 5, lives: 3, invulnTime: 1.8,
    flyDrain: 0.1, flyRefill: 0.5, crateHp: 1,
    enemyHp: 2, enemySpeed: 95, enemyWindup: 0.95, enemyCooldown: 2.0, maxAttackers: 1, bananaSpeed: 230,
    bossHp: 12, bossChargeSpeed: 520, bossThrowsBolts: false, waveScale: 0.6,
  },
  grandes: {
    label: 'Grandes (6-9)', hearts: 3, lives: 3, invulnTime: 1.2,
    flyDrain: 0.18, flyRefill: 0.35, crateHp: 2,
    enemyHp: 3, enemySpeed: 135, enemyWindup: 0.6, enemyCooldown: 1.3, maxAttackers: 2, bananaSpeed: 320,
    bossHp: 20, bossChargeSpeed: 720, bossThrowsBolts: true, waveScale: 1,
  },
};

export const PLAYER = {
  speedX: 320,
  speedY: 210,
  jumpV: 640,
  gravity: 1600,
  flyZ: [0, 120, 250], // altura de vuelo 1 y 2
  dashSpeed: 950,
  dashTime: 0.18,
  dashCooldown: 0.55,
  attackTime: 0.26,
  reach: 150, // alcance del golpe hacia adelante
};
