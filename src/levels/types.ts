// Datos de un nivel del taller. Las posiciones están en coordenadas del juego (1280x720).
export interface LevelData {
  number: number;
  name: string;
  start: { x: number; y: number };
  house: { x: number }; // casa de Papá Noel (la puerta es lo que se defiende)
  door: { x: number; y: number };
  machine: { x: number }; // máquina de regalos
  lever: { x: number; y: number };
  chute: { x: number; y: number }; // por dónde salen los regalos
  bag: { x: number; y: number };
  boss: { name: string; tip: string };
}
