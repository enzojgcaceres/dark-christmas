// Medidas base del juego (se escala para entrar en cualquier pantalla).
export const GAME_W = 1280;
export const GAME_H = 720;

// El piso nevado: franja en la vista 3/4. Y = profundidad (más abajo = más cerca).
export const GROUND_TOP = 420;
export const GROUND_BOTTOM = 700;

export const FONT = '"Arial Rounded MT Bold", "Trebuchet MS", "Verdana", sans-serif';

export type Difficulty = 'peques' | 'grandes';

export interface DifficultySettings {
  label: string;
  giftGoal: number; // regalos para que venga Papá Noel
  productionTime: number; // segundos que tarda la máquina en hacer un regalo
  dizzyTime: number; // segundos que queda mareado un duende si un gnomo le pega
  flyDrain: number; // medidor de vuelo que se gasta por segundo
  flyRefill: number; // cuánto se recarga por segundo en el piso
  gnomeSpeed: number;
  gnomeHits: number; // bolas de nieve para que un gnomo se escape
  gnomeWindup: number; // aviso "!" antes de pegar (más largo = más fácil)
  spawnEvery: number; // segundos entre gnomos
  maxGnomes: number; // gnomos en pantalla a la vez
  broomChance: number; // probabilidad de que venga volando en escoba
  bossHp: number; // regalos que hay que tirarle al jefe
  bossRollSpeed: number;
  bossSpits: boolean; // el jefe escupe semillas
  timeBonus: [number, number][]; // [segundos, estrellas]: más rápido = más estrellas
}

export const DIFFICULTY: Record<Difficulty, DifficultySettings> = {
  peques: {
    label: 'Peques (4-5)', giftGoal: 12, productionTime: 1.3, dizzyTime: 1.2,
    flyDrain: 0.1, flyRefill: 0.5,
    gnomeSpeed: 55, gnomeHits: 2, gnomeWindup: 1.0, spawnEvery: 7, maxGnomes: 3, broomChance: 0.15,
    bossHp: 6, bossRollSpeed: 480, bossSpits: false,
    timeBonus: [[80, 15], [140, 8], [9999, 3]],
  },
  grandes: {
    label: 'Grandes (6-9)', giftGoal: 20, productionTime: 1.8, dizzyTime: 2,
    flyDrain: 0.18, flyRefill: 0.35,
    gnomeSpeed: 75, gnomeHits: 3, gnomeWindup: 0.65, spawnEvery: 4.5, maxGnomes: 5, broomChance: 0.3,
    bossHp: 10, bossRollSpeed: 650, bossSpits: true,
    timeBonus: [[110, 15], [180, 8], [9999, 3]],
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
  actionTime: 0.26,
  snowballSpeed: 700,
  giftThrowSpeed: 650,
};
