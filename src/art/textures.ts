import Phaser from 'phaser';

// Todos los dibujos del juego salen de este archivo. Cada uno tiene una clave
// (por ejemplo "akira-idle"). Para usar dibujos propios, cargá una imagen con
// la misma clave en BootScene.preload(): si la clave ya existe, no se genera.
//
// Estilo: muñequitos cabezones (cabeza casi la mitad del cuerpo), máscara bien
// visible y cuerpo musculoso en V.

type G = Phaser.GameObjects.Graphics;
const V = (x: number, y: number) => new Phaser.Math.Vector2(x, y);
const OUTLINE = 0x2b1a5a;

export const HERO_W = 256;
export const HERO_H = 236;
export type HeroPose = 'idle' | 'walk' | 'punch' | 'fly' | 'jump' | 'hurt';
export const HERO_POSES: HeroPose[] = ['idle', 'walk', 'punch', 'fly', 'jump', 'hurt'];

export interface HeroLook {
  species: 'feline' | 'eagle';
  fur: number; // color principal
  light: number; // pecho, abdominales, hocico
  stripe: number | null; // rayas de tigre
  mask: number;
  cape: number; // capa (felinos) o alas (águila)
  gear: number; // botas, guantes y cinturón
  emblem: number;
  inner: number; // orejas por dentro y nariz
  shine: boolean; // brillo metalizado
}

export const LOOKS: Record<string, HeroLook> = {
  akira: {
    species: 'feline', fur: 0xffffff, light: 0xfff1dc, stripe: 0x34344a, mask: 0x2f8fe8,
    cape: 0x3fa9f5, gear: 0x2f8fe8, emblem: 0xffd23f, inner: 0xff9fb8, shine: false,
  },
  luka: {
    species: 'eagle', fur: 0xc98a2b, light: 0xffe08a, stripe: null, mask: 0xe63946,
    cape: 0x9c6418, gear: 0xe63946, emblem: 0xffffff, inner: 0xffb703, shine: true,
  },
  suri: {
    species: 'feline', fur: 0x3557c9, light: 0x8fa8ff, stripe: null, mask: 0xff4fa3,
    cape: 0x7b2cbf, gear: 0xff4fa3, emblem: 0xe8ecff, inner: 0xff9fd0, shine: true,
  },
};

function star(g: G, cx: number, cy: number, r: number, color: number): void {
  const pts: Phaser.Math.Vector2[] = [];
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(V(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr));
  }
  g.fillStyle(color, 1);
  g.fillPoints(pts, true);
}

// Versión más oscura de un color (para contornos de músculos).
function shade(c: number, f = 0.72): number {
  const r = Math.round(((c >> 16) & 255) * f);
  const gg = Math.round(((c >> 8) & 255) * f);
  const b = Math.round((c & 255) * f);
  return (r << 16) | (gg << 8) | b;
}

// Brazo o pierna gruesa entre dos puntos, con articulaciones redondas.
// Si se pasa outline, primero dibuja un contorno para que se lea sobre el cuerpo.
function limb(g: G, x1: number, y1: number, x2: number, y2: number, w: number, color: number, outline?: number): void {
  if (outline !== undefined) {
    g.lineStyle(w + 6, outline, 1);
    g.lineBetween(x1, y1, x2, y2);
    g.fillStyle(outline, 1);
    g.fillCircle(x1, y1, w / 2 + 3);
    g.fillCircle(x2, y2, w / 2 + 3);
  }
  g.lineStyle(w, color, 1);
  g.lineBetween(x1, y1, x2, y2);
  g.fillStyle(color, 1);
  g.fillCircle(x1, y1, w / 2);
  g.fillCircle(x2, y2, w / 2);
}

// Cabeza grande (la máscara es la protagonista). mood cambia ojos y boca.
export function drawHeroHead(g: G, l: HeroLook, hx: number, hy: number, mood: 'normal' | 'shout' | 'hurt'): void {
  const f = 6; // los rasgos miran un poquito a la derecha
  if (l.species === 'feline') {
    g.fillStyle(l.fur, 1);
    g.fillTriangle(hx - 60, hy - 18, hx - 50, hy - 66, hx - 14, hy - 44);
    g.fillTriangle(hx + 60, hy - 18, hx + 50, hy - 66, hx + 14, hy - 44);
    g.fillStyle(l.inner, 1);
    g.fillTriangle(hx - 50, hy - 26, hx - 46, hy - 54, hx - 24, hy - 40);
    g.fillTriangle(hx + 50, hy - 26, hx + 46, hy - 54, hx + 24, hy - 40);
  } else {
    // Cresta de plumas
    g.fillStyle(l.light, 1);
    g.fillTriangle(hx - 30, hy - 40, hx - 20, hy - 72, hx - 6, hy - 44);
    g.fillTriangle(hx - 8, hy - 44, hx + 4, hy - 80, hx + 16, hy - 44);
    g.fillTriangle(hx + 12, hy - 42, hx + 28, hy - 70, hx + 34, hy - 38);
  }
  g.fillStyle(l.fur, 1);
  g.fillRoundedRect(hx - 62, hy - 50, 124, 100, 42);
  g.lineStyle(4, OUTLINE, 0.18);
  g.strokeRoundedRect(hx - 62, hy - 50, 124, 100, 42);
  if (l.shine) {
    g.fillStyle(0xffffff, 0.35);
    g.fillEllipse(hx - 30, hy - 30, 40, 18);
  }
  if (l.stripe !== null) {
    g.fillStyle(l.stripe, 1);
    g.fillRoundedRect(hx - 5, hy - 50, 10, 20, 5);
    g.fillRoundedRect(hx - 22, hy - 47, 8, 15, 4);
    g.fillRoundedRect(hx + 14, hy - 47, 8, 15, 4);
    g.fillTriangle(hx - 62, hy + 12, hx - 62, hy + 24, hx - 40, hy + 18);
    g.fillTriangle(hx + 62, hy + 12, hx + 62, hy + 24, hx + 40, hy + 18);
  }
  // Hocico claro
  if (l.species === 'feline') {
    g.fillStyle(l.light, 1);
    g.fillEllipse(hx + f, hy + 28, 56, 34);
  }
  // Máscara de superhéroe
  g.fillStyle(l.mask, 1);
  g.fillPoints([
    V(hx - 64 + f, hy - 16), V(hx - 26 + f, hy - 26), V(hx + f, hy - 16), V(hx + 26 + f, hy - 26),
    V(hx + 64 + f, hy - 16), V(hx + 56 + f, hy + 12), V(hx + 24 + f, hy + 16), V(hx + f, hy + 6),
    V(hx - 24 + f, hy + 16), V(hx - 56 + f, hy + 12),
  ], true);
  g.fillStyle(0xffffff, 0.3);
  g.fillEllipse(hx - 30 + f, hy - 16, 24, 6);
  // Ojos grandes
  if (mood === 'hurt') {
    g.lineStyle(6, OUTLINE, 1);
    for (const ex of [hx - 24 + f, hx + 24 + f]) {
      g.lineBetween(ex - 9, hy - 10, ex + 9, hy + 6);
      g.lineBetween(ex + 9, hy - 10, ex - 9, hy + 6);
    }
  } else {
    g.fillStyle(0xffffff, 1);
    g.fillEllipse(hx - 24 + f, hy - 2, 30, 26);
    g.fillEllipse(hx + 24 + f, hy - 2, 30, 26);
    g.fillStyle(OUTLINE, 1);
    g.fillEllipse(hx - 21 + f, hy - 1, 17, 20);
    g.fillEllipse(hx + 27 + f, hy - 1, 17, 20);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(hx - 18 + f, hy - 6, 4);
    g.fillCircle(hx + 30 + f, hy - 6, 4);
  }
  // Nariz / pico y boca
  if (l.species === 'feline') {
    g.fillStyle(l.inner, 1);
    g.fillTriangle(hx - 7 + f, hy + 18, hx + 7 + f, hy + 18, hx + f, hy + 25);
    if (mood === 'normal') {
      g.lineStyle(3.5, OUTLINE, 0.85);
      g.beginPath();
      g.arc(hx - 6 + f, hy + 27, 6, 0.2, Math.PI - 0.2);
      g.strokePath();
      g.beginPath();
      g.arc(hx + 6 + f, hy + 27, 6, 0.2, Math.PI - 0.2);
      g.strokePath();
    } else {
      g.fillStyle(OUTLINE, 1);
      g.fillEllipse(hx + f, hy + 34, 16, 12);
      g.fillStyle(0xff6b8b, 1);
      g.fillEllipse(hx + f, hy + 37, 9, 5);
    }
  } else {
    g.fillStyle(l.inner, 1);
    g.fillPoints([V(hx - 14 + f, hy + 12), V(hx + 16 + f, hy + 12), V(hx + 26 + f, hy + 26), V(hx + 10 + f, hy + 40), V(hx - 4 + f, hy + 30)], true);
    g.fillStyle(0xffffff, 0.4);
    g.fillEllipse(hx + f, hy + 16, 16, 5);
    if (mood !== 'normal') {
      g.fillStyle(OUTLINE, 1);
      g.fillTriangle(hx - 4 + f, hy + 30, hx + 10 + f, hy + 40, hx + 14 + f, hy + 30);
    }
  }
}

function drawHero(g: G, l: HeroLook, pose: HeroPose): void {
  const cx = 120;
  const ol = shade(l.fur);
  const feetY = HERO_H - 6;
  const flying = pose === 'fly';
  const jumping = pose === 'jump';
  const shoulderY = 132;
  const waistY = 188;

  // --- Detrás: capa o alas, y cola ---
  if (l.species === 'eagle') {
    g.fillStyle(l.cape, 1);
    if (flying || jumping) {
      g.fillPoints([V(cx - 30, shoulderY + 6), V(cx - 104, 70), V(cx - 96, 110), V(cx - 108, 130), V(cx - 60, 170)], true);
      g.fillPoints([V(cx + 20, shoulderY + 6), V(cx + 100, 72), V(cx + 92, 110), V(cx + 104, 128), V(cx + 50, 166)], true);
      g.fillStyle(l.light, 1);
      g.fillTriangle(cx - 104, 70, cx - 84, 96, cx - 96, 110);
      g.fillTriangle(cx + 100, 72, cx + 80, 98, cx + 92, 110);
    } else {
      g.fillPoints([V(cx - 40, shoulderY), V(cx - 84, 150), V(cx - 78, 206), V(cx - 46, 190)], true);
      g.fillPoints([V(cx + 40, shoulderY), V(cx + 84, 150), V(cx + 78, 206), V(cx + 46, 190)], true);
    }
  } else {
    g.fillStyle(l.cape, 1);
    if (flying || jumping) {
      g.fillPoints([V(cx - 46, shoulderY), V(cx + 30, shoulderY), V(cx - 104, 186), V(cx - 110, 214), V(cx - 70, 206)], true);
    } else {
      g.fillPoints([V(cx - 48, shoulderY), V(cx + 44, shoulderY), V(cx + 24, feetY - 18), V(cx - 70, feetY - 10)], true);
    }
    // Cola
    const tail = flying
      ? [[cx - 34, waistY + 6], [cx - 52, waistY + 10], [cx - 68, waistY + 6], [cx - 80, waistY - 4]]
      : [[cx - 30, waistY + 14], [cx - 48, waistY + 8], [cx - 60, waistY - 6], [cx - 62, waistY - 22]];
    tail.forEach(([x, y], i) => {
      g.fillStyle(i === tail.length - 1 && l.stripe !== null ? l.stripe : l.fur, 1);
      g.fillCircle(x, y, 10);
    });
  }

  // --- Piernas cortas y fuertes ---
  const legW = 26;
  if (flying) {
    limb(g, cx - 14, waistY, cx - 46, feetY - 12, legW, l.fur, ol);
    limb(g, cx + 10, waistY, cx - 24, feetY - 2, legW, l.fur, ol);
    g.fillStyle(l.gear, 1);
    g.fillEllipse(cx - 54, feetY - 12, 30, 22);
    g.fillEllipse(cx - 32, feetY - 2, 30, 22);
  } else {
    let lx = cx - 18;
    let rx = cx + 18;
    let ly = feetY - 8;
    let ry = feetY - 8;
    if (pose === 'walk') {
      lx -= 10;
      rx += 10;
      ry -= 6;
    }
    if (jumping) {
      ly -= 18;
      ry -= 10;
      lx -= 6;
    }
    limb(g, cx - 16, waistY, lx, ly - 8, legW, l.fur, ol);
    limb(g, cx + 16, waistY, rx, ry - 8, legW, l.fur, ol);
    g.fillStyle(l.gear, 1);
    g.fillEllipse(lx + 2, ly, 40, 20);
    g.fillEllipse(rx + 4, ry, 40, 20);
    g.fillStyle(0xffffff, 0.3);
    g.fillEllipse(lx - 2, ly - 4, 18, 5);
    g.fillEllipse(rx, ry - 4, 18, 5);
  }

  // --- Torso en V ---
  g.fillStyle(l.fur, 1);
  g.fillPoints([V(cx - 52, shoulderY), V(cx + 52, shoulderY), V(cx + 32, waistY + 4), V(cx - 32, waistY + 4)], true);
  g.fillCircle(cx - 50, shoulderY + 10, 22);
  g.fillCircle(cx + 50, shoulderY + 10, 22);
  g.lineStyle(4, ol, 1);
  g.strokePoints([V(cx - 52, shoulderY + 24), V(cx - 32, waistY + 4), V(cx + 32, waistY + 4), V(cx + 52, shoulderY + 24)], false);
  g.beginPath();
  g.arc(cx - 50, shoulderY + 10, 22, Math.PI * 0.55, Math.PI * 1.45);
  g.strokePath();
  g.beginPath();
  g.arc(cx + 50, shoulderY + 10, 22, -Math.PI * 0.45, Math.PI * 0.45);
  g.strokePath();
  if (l.stripe !== null) {
    g.fillStyle(l.stripe, 1);
    for (let i = 0; i < 3; i++) {
      const sy = shoulderY + 22 + i * 13;
      g.fillTriangle(cx - 46 + i * 5, sy - 5, cx - 46 + i * 5, sy + 5, cx - 30 + i * 4, sy);
      g.fillTriangle(cx + 46 - i * 5, sy - 5, cx + 46 - i * 5, sy + 5, cx + 30 - i * 4, sy);
    }
  }
  // Pectorales y abdominales
  g.fillStyle(l.light, 1);
  g.fillEllipse(cx - 18, shoulderY + 20, 36, 24);
  g.fillEllipse(cx + 18, shoulderY + 20, 36, 24);
  for (let r = 0; r < 2; r++) {
    g.fillRoundedRect(cx - 17, shoulderY + 36 + r * 11, 15, 9, 4);
    g.fillRoundedRect(cx + 2, shoulderY + 36 + r * 11, 15, 9, 4);
  }
  if (l.shine) {
    g.fillStyle(0xffffff, 0.35);
    g.fillEllipse(cx - 40, shoulderY + 6, 18, 8);
  }
  star(g, cx, shoulderY + 18, 13, l.emblem);
  // Cinturón
  g.fillStyle(l.gear, 1);
  g.fillRoundedRect(cx - 34, waistY - 6, 68, 12, 5);
  g.fillStyle(l.emblem, 1);
  g.fillRoundedRect(cx - 8, waistY - 7, 16, 14, 4);

  // --- Brazos musculosos con guantes ---
  const sL = [cx - 50, shoulderY + 10] as const;
  const sR = [cx + 50, shoulderY + 10] as const;
  const armW = 26;
  const glove = (x: number, y: number, r = 15) => {
    g.fillStyle(l.gear, 1);
    g.fillCircle(x, y, r);
    g.fillStyle(0xffffff, 0.3);
    g.fillCircle(x - r / 3, y - r / 3, r / 3);
  };
  const bicep = (x: number, y: number) => {
    g.fillStyle(l.fur, 1);
    g.fillEllipse(x, y, 30, 24);
    g.lineStyle(3, ol, 1);
    g.strokeEllipse(x, y, 30, 24);
  };
  if (pose === 'punch') {
    limb(g, sL[0], sL[1], cx - 72, 168, armW, l.fur, ol);
    limb(g, cx - 72, 168, cx - 36, 184, armW - 2, l.fur, ol);
    glove(cx - 36, 184);
    limb(g, sR[0], sR[1], cx + 100, shoulderY + 8, armW, l.fur, ol);
    bicep(cx + 70, shoulderY + 4);
    glove(cx + 104, shoulderY + 8, 20);
  } else if (flying) {
    limb(g, sR[0], sR[1], cx + 84, 96, armW, l.fur, ol);
    glove(cx + 90, 90, 18);
    limb(g, sL[0], sL[1], cx - 56, 178, armW, l.fur, ol);
    glove(cx - 56, 182);
  } else if (jumping || pose === 'hurt') {
    const up = pose === 'hurt' ? 104 : 92;
    limb(g, sL[0], sL[1], cx - 80, up, armW, l.fur, ol);
    limb(g, sR[0], sR[1], cx + 80, up, armW, l.fur, ol);
    glove(cx - 84, up - 6);
    glove(cx + 84, up - 6);
  } else {
    // Puños en la cintura: pose de héroe
    limb(g, sL[0], sL[1], cx - 76, 164, armW, l.fur, ol);
    limb(g, cx - 76, 164, cx - 38, 184, armW - 2, l.fur, ol);
    limb(g, sR[0], sR[1], cx + 76, 164, armW, l.fur, ol);
    limb(g, cx + 76, 164, cx + 38, 184, armW - 2, l.fur, ol);
    bicep(cx - 66, 152);
    bicep(cx + 66, 152);
    glove(cx - 36, 184);
    glove(cx + 36, 184);
  }

  // --- Cabeza ---
  const hy = flying ? 76 : jumping ? 80 : 84;
  const mood = pose === 'hurt' ? 'hurt' : pose === 'punch' || flying ? 'shout' : 'normal';
  drawHeroHead(g, l, cx + (flying ? 8 : 0), hy, mood);
}

// --- Monitos de Decimogorgon (secuaces) ---
export type MonkeyPose = 'idle' | 'walk' | 'windup' | 'punch' | 'hurt' | 'throw';
export const MONKEY_POSES: MonkeyPose[] = ['idle', 'walk', 'windup', 'punch', 'hurt', 'throw'];
export const MONKEY_W = 214;
export const MONKEY_H = 190;

function drawMonkey(g: G, helmet: number, pose: MonkeyPose): void {
  const cx = 88;
  const feetY = MONKEY_H - 6;
  const fur = 0x9a5b2e;
  const face = 0xf3c99b;
  const hy = 70;

  // Cola enroscada
  g.lineStyle(10, fur, 1);
  g.beginPath();
  g.arc(cx - 46, feetY - 54, 18, Math.PI * 0.1, Math.PI * 1.6);
  g.strokePath();

  // Piernas
  const walk = pose === 'walk' ? 8 : 0;
  limb(g, cx - 12, feetY - 40, cx - 16 - walk, feetY - 10, 20, fur);
  limb(g, cx + 12, feetY - 40, cx + 16 + walk, feetY - 12, 20, fur);
  g.fillStyle(face, 1);
  g.fillEllipse(cx - 18 - walk, feetY - 4, 28, 14);
  g.fillEllipse(cx + 18 + walk, feetY - 6, 28, 14);

  // Cuerpo redondo con chaleco
  g.fillStyle(fur, 1);
  g.fillEllipse(cx, feetY - 62, 70, 66);
  g.fillStyle(helmet, 1);
  g.fillRoundedRect(cx - 30, feetY - 84, 60, 40, 12);
  g.fillStyle(face, 1);
  g.fillEllipse(cx, feetY - 58, 30, 30);

  // Brazos largos
  const fist = (x: number, y: number, r = 12) => {
    g.fillStyle(face, 1);
    g.fillCircle(x, y, r);
  };
  if (pose === 'windup') {
    limb(g, cx + 28, feetY - 80, cx + 8, 50, 18, fur);
    fist(cx + 4, 44, 16);
    limb(g, cx - 28, feetY - 80, cx - 46, feetY - 44, 18, fur);
    fist(cx - 46, feetY - 42);
  } else if (pose === 'punch') {
    limb(g, cx + 28, feetY - 80, cx + 92, feetY - 84, 18, fur);
    fist(cx + 94, feetY - 84, 17);
    limb(g, cx - 28, feetY - 80, cx - 46, feetY - 44, 18, fur);
    fist(cx - 46, feetY - 42);
  } else if (pose === 'throw') {
    limb(g, cx + 28, feetY - 80, cx + 44, 36, 18, fur);
    fist(cx + 46, 32);
    g.fillStyle(0xffe14d, 1);
    g.fillEllipse(cx + 58, 22, 30, 12);
    limb(g, cx - 28, feetY - 80, cx - 46, feetY - 44, 18, fur);
    fist(cx - 46, feetY - 42);
  } else if (pose === 'hurt') {
    limb(g, cx - 28, feetY - 80, cx - 56, 50, 18, fur);
    limb(g, cx + 28, feetY - 80, cx + 56, 50, 18, fur);
    fist(cx - 58, 46);
    fist(cx + 58, 46);
  } else {
    const sw = pose === 'walk' ? 6 : 0;
    limb(g, cx - 28, feetY - 80, cx - 44 - sw, feetY - 30, 18, fur);
    limb(g, cx + 28, feetY - 80, cx + 44 + sw, feetY - 30, 18, fur);
    fist(cx - 44 - sw, feetY - 26);
    fist(cx + 44 + sw, feetY - 26);
  }

  // Cabeza grande
  g.fillStyle(fur, 1);
  g.fillCircle(cx - 50, hy + 4, 18);
  g.fillCircle(cx + 50, hy + 4, 18);
  g.fillStyle(face, 1);
  g.fillCircle(cx - 50, hy + 4, 10);
  g.fillCircle(cx + 50, hy + 4, 10);
  g.fillStyle(fur, 1);
  g.fillRoundedRect(cx - 48, hy - 44, 96, 92, 40);
  // Casco
  g.fillStyle(helmet, 1);
  g.beginPath();
  g.arc(cx, hy - 14, 48, Math.PI, 0);
  g.closePath();
  g.fillPath();
  g.fillRect(cx - 52, hy - 18, 104, 10);
  g.fillStyle(0xffffff, 0.35);
  g.fillEllipse(cx - 18, hy - 42, 30, 10);
  // Cara
  g.fillStyle(face, 1);
  g.fillEllipse(cx + 4, hy + 14, 76, 56);
  // Antifaz de bandido
  g.fillStyle(0x222233, 1);
  g.fillRoundedRect(cx - 38, hy - 6, 84, 22, 10);
  if (pose === 'hurt') {
    g.lineStyle(5, 0xffffff, 1);
    for (const ex of [cx - 12, cx + 20]) {
      g.lineBetween(ex - 7, hy - 2, ex + 7, hy + 12);
      g.lineBetween(ex + 7, hy - 2, ex - 7, hy + 12);
    }
  } else {
    g.fillStyle(0xffffff, 1);
    g.fillCircle(cx - 12, hy + 5, 9);
    g.fillCircle(cx + 20, hy + 5, 9);
    g.fillStyle(OUTLINE, 1);
    g.fillCircle(cx - 9, hy + 6, 5);
    g.fillCircle(cx + 23, hy + 6, 5);
    // Cejas enojadas (pero no tanto: es para chicos)
    g.lineStyle(5, OUTLINE, 1);
    g.lineBetween(cx - 22, hy - 10, cx - 4, hy - 4);
    g.lineBetween(cx + 10, hy - 4, cx + 30, hy - 10);
  }
  // Nariz y boca
  g.fillStyle(0x7a4422, 1);
  g.fillEllipse(cx + 4, hy + 24, 16, 8);
  if (pose === 'windup' || pose === 'punch' || pose === 'throw') {
    g.fillStyle(OUTLINE, 1);
    g.fillEllipse(cx + 4, hy + 36, 22, 12);
    g.fillStyle(0xffffff, 1);
    g.fillRect(cx - 4, hy + 30, 16, 4);
  } else {
    g.lineStyle(4, OUTLINE, 0.9);
    g.lineBetween(cx - 8, hy + 36, cx + 16, hy + 34);
  }
}

// --- Jefe 1: Cangrejón Chatarra ---
export type CrabPose = 'idle' | 'charge' | 'dizzy' | 'snap';
export const CRAB_POSES: CrabPose[] = ['idle', 'charge', 'dizzy', 'snap'];
export const CRAB_W = 580;
export const CRAB_H = 300;

function drawCrab(g: G, pose: CrabPose): void {
  const cx = 290;
  const shellY = 170;
  const metal = 0x9aa5b1;
  const dark = 0x5c6773;
  const rust = 0xf07c3a;

  // Patas
  g.lineStyle(14, dark, 1);
  for (let i = 0; i < 3; i++) {
    const off = i * 34;
    g.lineBetween(cx - 60 - off * 0.6, shellY + 30, cx - 100 - off, CRAB_H - 10);
    g.lineBetween(cx + 60 + off * 0.6, shellY + 30, cx + 100 + off, CRAB_H - 10);
  }
  g.fillStyle(dark, 1);
  for (let i = 0; i < 3; i++) {
    g.fillCircle(cx - 100 - i * 34, CRAB_H - 10, 9);
    g.fillCircle(cx + 100 + i * 34, CRAB_H - 10, 9);
  }

  // Tenazas
  const claw = (x: number, y: number, open: boolean, flip: number) => {
    g.fillStyle(rust, 1);
    g.fillEllipse(x, y, 92, 70);
    g.fillStyle(metal, 1);
    if (open) {
      g.fillTriangle(x + flip * 10, y - 20, x + flip * 62, y - 44, x + flip * 40, y - 6);
      g.fillTriangle(x + flip * 10, y + 14, x + flip * 62, y + 34, x + flip * 40, y + 4);
    } else {
      g.fillTriangle(x + flip * 10, y - 16, x + flip * 66, y - 4, x + flip * 10, y + 10);
    }
    g.fillStyle(0xffffff, 0.3);
    g.fillEllipse(x - 14, y - 16, 34, 12);
  };
  const reach = pose === 'charge' ? 26 : pose === 'snap' ? 14 : 0;
  g.lineStyle(18, rust, 1);
  g.lineBetween(cx - 90, shellY, cx - 150 - reach, shellY - 40);
  g.lineBetween(cx + 90, shellY, cx + 150 + reach, shellY - 40);
  claw(cx - 160 - reach, shellY - 56, pose === 'snap' || pose === 'charge', -1);
  claw(cx + 160 + reach, shellY - 56, pose === 'snap' || pose === 'charge', 1);

  // Caparazón de chatarra
  g.fillStyle(rust, 1);
  g.fillEllipse(cx, shellY, 240, 140);
  g.fillStyle(metal, 1);
  g.fillRoundedRect(cx - 80, shellY - 54, 70, 46, 10);
  g.fillRoundedRect(cx + 4, shellY - 60, 78, 52, 10);
  g.fillStyle(0xc8d0d8, 1);
  g.fillRoundedRect(cx - 40, shellY - 4, 84, 40, 10);
  g.fillStyle(dark, 1);
  for (const [rx, ry] of [[-72, -46], [-18, -46], [12, -52], [74, -52], [-32, 4], [36, 4]]) g.fillCircle(cx + rx, shellY + ry, 5);
  g.fillStyle(0xffffff, 0.25);
  g.fillEllipse(cx - 60, shellY - 46, 60, 16);

  // Ojos en palitos
  const eyeY = shellY - 110;
  g.lineStyle(10, dark, 1);
  g.lineBetween(cx - 30, shellY - 60, cx - 36, eyeY);
  g.lineBetween(cx + 30, shellY - 60, cx + 36, eyeY);
  for (const ex of [cx - 36, cx + 36]) {
    g.fillStyle(0xffffff, 1);
    g.fillCircle(ex, eyeY, 24);
    if (pose === 'dizzy') {
      g.lineStyle(4, OUTLINE, 1);
      g.beginPath();
      for (let a = 0; a < Math.PI * 4; a += 0.3) {
        const r = 2 + a * 1.4;
        g.lineTo(ex + Math.cos(a) * r, eyeY + Math.sin(a) * r);
      }
      g.strokePath();
    } else {
      g.fillStyle(OUTLINE, 1);
      g.fillCircle(ex + 4, eyeY + 4, 11);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(ex + 8, eyeY, 4);
      g.lineStyle(7, OUTLINE, 1);
      const side = ex < cx ? -1 : 1;
      g.lineBetween(ex - 22 * side, eyeY - 30, ex + 14 * side, eyeY - 20);
    }
  }
  // Boca
  if (pose === 'dizzy') {
    g.lineStyle(5, OUTLINE, 1);
    g.beginPath();
    g.arc(cx, shellY + 52, 14, Math.PI + 0.3, -0.3);
    g.strokePath();
  } else {
    g.fillStyle(OUTLINE, 1);
    g.fillRoundedRect(cx - 30, shellY + 42, 60, pose === 'charge' ? 22 : 14, 6);
    g.fillStyle(0xffffff, 1);
    for (let i = 0; i < 5; i++) g.fillTriangle(cx - 26 + i * 12, shellY + 42, cx - 16 + i * 12, shellY + 42, cx - 21 + i * 12, shellY + 50);
  }
}

function make(scene: Phaser.Scene, key: string, w: number, h: number, draw: (g: G) => void): void {
  if (scene.textures.exists(key)) return; // ya hay un dibujo propio con esa clave
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  draw(g);
  g.generateTexture(key, w, h);
  g.destroy();
}

function building(g: G, w: number, h: number, wall: number, roof: number, side: number, win: number): void {
  const d = 34; // profundidad diagonal (vista 3/4)
  g.fillStyle(roof, 1);
  g.fillPoints([V(0, d), V(d, 0), V(w + d, 0), V(w, d)], true);
  g.fillStyle(side, 1);
  g.fillPoints([V(w, d), V(w + d, 0), V(w + d, h), V(w, h + d)], true);
  g.fillStyle(wall, 1);
  g.fillRect(0, d, w, h);
  g.fillStyle(win, 1);
  for (let y = d + 24; y < h - 30; y += 52) {
    for (let x = 18; x < w - 30; x += 44) g.fillRoundedRect(x, y, 26, 32, 6);
  }
  g.fillStyle(OUTLINE, 0.6);
  g.fillRoundedRect(w / 2 - 18, h + d - 56, 36, 56, { tl: 18, tr: 18, bl: 0, br: 0 });
}

export function generateTextures(scene: Phaser.Scene): void {
  for (const [name, look] of Object.entries(LOOKS)) {
    for (const pose of HERO_POSES) make(scene, `${name}-${pose}`, HERO_W, HERO_H, (g) => drawHero(g, look, pose));
    make(scene, `${name}-head`, 150, 160, (g) => drawHeroHead(g, look, 75, 88, 'normal'));
  }
  for (const pose of MONKEY_POSES) {
    make(scene, `monkey-${pose}`, MONKEY_W, MONKEY_H, (g) => drawMonkey(g, 0x43aa8b, pose));
    make(scene, `monkeyb-${pose}`, MONKEY_W, MONKEY_H, (g) => drawMonkey(g, 0x9b5de5, pose));
  }
  for (const pose of CRAB_POSES) make(scene, `crab-${pose}`, CRAB_W, CRAB_H, (g) => drawCrab(g, pose));

  make(scene, 'shadow', 100, 30, (g) => {
    g.fillStyle(0x000000, 0.28);
    g.fillEllipse(50, 15, 100, 30);
  });
  make(scene, 'star', 32, 32, (g) => {
    star(g, 16, 16, 15, 0xffd23f);
    star(g, 16, 17, 8, 0xfff3a0);
  });
  make(scene, 'spark', 16, 16, (g) => {
    g.fillStyle(0xffffff, 1);
    g.fillCircle(8, 8, 8);
  });
  make(scene, 'heart', 40, 36, (g) => {
    g.fillStyle(0xff4d6d, 1);
    g.fillCircle(11, 12, 11);
    g.fillCircle(29, 12, 11);
    g.fillTriangle(1, 16, 39, 16, 20, 35);
    g.fillStyle(0xffffff, 0.6);
    g.fillCircle(9, 9, 4);
  });
  make(scene, 'heart-empty', 40, 36, (g) => {
    g.fillStyle(0x2b1a5a, 0.45);
    g.fillCircle(11, 12, 11);
    g.fillCircle(29, 12, 11);
    g.fillTriangle(1, 16, 39, 16, 20, 35);
  });
  make(scene, 'banana', 40, 24, (g) => {
    g.lineStyle(10, 0xffe14d, 1);
    g.beginPath();
    g.arc(20, -2, 18, 0.5, Math.PI - 0.5);
    g.strokePath();
    g.fillStyle(0x7a5c1e, 1);
    g.fillCircle(5, 10, 3);
    g.fillCircle(35, 10, 3);
  });
  make(scene, 'bolt', 30, 30, (g) => {
    g.fillStyle(0x9aa5b1, 1);
    const pts: Phaser.Math.Vector2[] = [];
    for (let i = 0; i < 6; i++) pts.push(V(15 + Math.cos((i * Math.PI) / 3) * 14, 15 + Math.sin((i * Math.PI) / 3) * 14));
    g.fillPoints(pts, true);
    g.fillStyle(0x5c6773, 1);
    g.fillCircle(15, 15, 6);
  });
  make(scene, 'crate', 90, 90, (g) => {
    g.fillStyle(0xc68642, 1);
    g.fillRoundedRect(0, 0, 90, 90, 10);
    g.lineStyle(8, 0x8d5524, 1);
    g.strokeRoundedRect(4, 4, 82, 82, 8);
    g.lineBetween(8, 8, 82, 82);
    star(g, 45, 45, 16, 0xffd23f);
  });
  make(scene, 'flag-off', 70, 170, (g) => {
    g.fillStyle(0x9e9e9e, 1);
    g.fillRect(8, 0, 8, 170);
    g.fillStyle(0x90a4ae, 1);
    g.fillTriangle(16, 8, 66, 30, 16, 52);
  });
  make(scene, 'flag-on', 70, 170, (g) => {
    g.fillStyle(0xffd23f, 1);
    g.fillRect(8, 0, 8, 170);
    g.fillStyle(0x3fa9f5, 1);
    g.fillTriangle(16, 8, 66, 30, 16, 52);
    star(g, 32, 30, 9, 0xffd23f);
  });
  make(scene, 'pit', 200, 300, (g) => {
    g.fillStyle(0x3e2723, 1);
    g.fillRect(0, 0, 200, 300);
    g.fillStyle(0x1b0f0b, 1);
    g.fillRect(14, 14, 172, 272);
    // Vallas de obra arriba y abajo
    for (const y of [0, 286]) {
      for (let x = 0; x < 200; x += 28) {
        g.fillStyle(0xff8a3d, 1);
        g.fillRect(x, y, 14, 14);
        g.fillStyle(0xffffff, 1);
        g.fillRect(x + 14, y, 14, 14);
      }
    }
  });
  make(scene, 'arrow', 120, 80, (g) => {
    g.fillStyle(0xffd23f, 1);
    g.fillPoints([V(0, 22), V(70, 22), V(70, 0), V(120, 40), V(70, 80), V(70, 58), V(0, 58)], true);
  });
  make(scene, 'dizzy-star', 24, 24, (g) => star(g, 12, 12, 11, 0xfff176));

  make(scene, 'building-a', 260, 330, (g) => building(g, 220, 290, 0xff8fab, 0xffc2d1, 0xe0708f, 0xfff3a0));
  make(scene, 'building-b', 220, 270, (g) => building(g, 180, 230, 0x7bdff2, 0xb8f2ff, 0x4fc0d8, 0xffffff));
  make(scene, 'building-c', 300, 380, (g) => building(g, 260, 340, 0xb39ddb, 0xd7c8f5, 0x8f77c4, 0xfff3a0));
  make(scene, 'ground', 96, 96, (g) => {
    g.fillStyle(0xc5cae9, 1);
    g.fillRect(0, 0, 96, 96);
    g.lineStyle(3, 0xb0b6dd, 1);
    g.lineBetween(0, 96, 96, 0);
    g.lineBetween(-48, 48, 48, -48);
    g.lineBetween(48, 144, 144, 48);
    g.lineStyle(2, 0xd6daf2, 1);
    g.lineBetween(0, 48, 96, 48);
  });
  make(scene, 'curb', 64, 24, (g) => {
    g.fillStyle(0xe0e0e0, 1);
    g.fillRect(0, 0, 64, 24);
    g.fillStyle(0xbdbdbd, 1);
    g.fillRect(0, 16, 64, 8);
    g.fillStyle(0x9e9e9e, 1);
    g.fillRect(62, 0, 2, 24);
  });
  make(scene, 'cloud', 160, 70, (g) => {
    g.fillStyle(0xffffff, 0.95);
    g.fillCircle(40, 44, 24);
    g.fillCircle(75, 32, 30);
    g.fillCircle(112, 44, 24);
    g.fillRect(40, 44, 72, 24);
  });
}
