// Medidas base del juego (se escala para entrar en cualquier pantalla).
export const GAME_W = 1280;
export const GAME_H = 720;

// La cubierta de la nave: franja en la vista 3/4. Y = profundidad (más abajo = más cerca).
export const GROUND_TOP = 420;
export const GROUND_BOTTOM = 700;

export const FONT = '"Arial Rounded MT Bold", "Trebuchet MS", "Verdana", sans-serif';

export type Difficulty = 'peques' | 'grandes';

export interface DifficultySettings {
  label: string;
  rockGoal: number; // asteroides para cargar el cañón
  productionTime: number; // segundos que tarda la máquina en hacer un asteroide
  dizzyTime: number; // segundos que queda mareado un héroe si le pegan
  flyDrain: number; // medidor de vuelo que se gasta por segundo
  flyRefill: number; // cuánto se recarga por segundo en el piso
  alienSpeed: number;
  alienHits: number; // rayos para que un extraterrestre se escape
  alienWindup: number; // aviso "!" antes de pegar (más largo = más fácil)
  spawnEvery: number; // segundos entre extraterrestres
  maxAliens: number; // extraterrestres en pantalla a la vez
  ufoChance: number; // probabilidad de que venga en platillo volador
  bossHp: number; // asteroides que hay que tirarle al jefe
  bossRollSpeed: number;
  bossSpits: boolean; // el jefe escupe baba
  timeBonus: [number, number][]; // [segundos, estrellas]: más rápido = más estrellas
  teleChance: number; // nivel 2+: probabilidad de que venga un teletransportador
  teleWarn: number; // segundos que se ve el círculo antes de que aparezca
  medusaHighZ: number; // altura a la que flota el Medusón (más bajo = más fácil)
  medusaFloatTime: number; // segundos flotando entre latigazos
  medusaRest: number; // segundos que se queda abajo después del latigazo
  zapWarn: number; // aviso de los círculos antes del latigazo
  zapCircles: number; // cuántos círculos marca
}

export const DIFFICULTY: Record<Difficulty, DifficultySettings> = {
  peques: {
    label: 'Peques (4-5)', rockGoal: 12, productionTime: 1.3, dizzyTime: 1.2,
    flyDrain: 0.1, flyRefill: 0.5,
    alienSpeed: 55, alienHits: 2, alienWindup: 1.0, spawnEvery: 7, maxAliens: 3, ufoChance: 0.15,
    bossHp: 6, bossRollSpeed: 480, bossSpits: false,
    timeBonus: [[80, 15], [140, 8], [9999, 3]],
    teleChance: 0.2, teleWarn: 1.6,
    medusaHighZ: 90, medusaFloatTime: 4, medusaRest: 3.5, zapWarn: 1.7, zapCircles: 2,
  },
  grandes: {
    label: 'Grandes (6-9)', rockGoal: 20, productionTime: 1.8, dizzyTime: 2,
    flyDrain: 0.18, flyRefill: 0.35,
    alienSpeed: 75, alienHits: 3, alienWindup: 0.65, spawnEvery: 4.5, maxAliens: 5, ufoChance: 0.3,
    bossHp: 10, bossRollSpeed: 650, bossSpits: true,
    timeBonus: [[110, 15], [180, 8], [9999, 3]],
    teleChance: 0.3, teleWarn: 1.1,
    medusaHighZ: 110, medusaFloatTime: 2.8, medusaRest: 2.4, zapWarn: 1.1, zapCircles: 3,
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
  raySpeed: 900,
  rockThrowSpeed: 650,
};
