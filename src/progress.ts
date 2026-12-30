// Avance guardado en el dispositivo: hasta qué nivel se desbloqueó.
const KEY = 'titanes-nivel';

export function unlockedLevel(): number {
  // En el servidor local (npm run dev) están todos abiertos, para probar
  if (import.meta.env.DEV) return 99;
  try {
    return Math.max(1, Number(localStorage.getItem(KEY)) || 1);
  } catch {
    return 1;
  }
}

export function unlockLevel(n: number): void {
  try {
    if (n > unlockedLevel()) localStorage.setItem(KEY, String(n));
  } catch {
    // sin almacenamiento (modo privado): se juega igual
  }
}
