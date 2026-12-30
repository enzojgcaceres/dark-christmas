// Datos de un nivel en la nave. Las posiciones están en coordenadas del juego (1280x720).
export interface LevelData {
  number: number;
  name: string;
  theme: 'deck' | 'engines'; // cubierta o sala de motores
  teleport: boolean; // aparecen extraterrestres teletransportadores
  start: { x: number; y: number };
  ship: { x: number }; // casco de la nave (la compuerta es lo que se defiende)
  door: { x: number; y: number };
  machine: { x: number }; // fábrica de asteroides
  lever: { x: number; y: number };
  chute: { x: number; y: number }; // por dónde salen los asteroides
  cannon: { x: number; y: number }; // cañón estelar que se carga
  boss: { kind: 'gloton' | 'medusa'; name: string; tip: string };
}
