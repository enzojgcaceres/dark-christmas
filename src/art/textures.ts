import Phaser from 'phaser';

// Todos los dibujos del juego salen de este archivo. Cada uno tiene una clave
// (por ejemplo "akira-idle"). Para usar dibujos propios, cargá una imagen con
// la misma clave en BootScene.preload(): si la clave ya existe, no se genera.
//
// Estilo: muñequitos cabezones (cabeza casi la mitad del cuerpo), máscara bien
// visible y cuerpo musculoso en V. Mundo navideño con nieve.

type G = Phaser.GameObjects.Graphics;
const V = (x: number, y: number) => new Phaser.Math.Vector2(x, y);
const OUTLINE = 0x2b1a5a;

// ======================= Superduendes =======================

export const HERO_W = 256;
export const HERO_H = 262;
export type HeroPose = 'idle' | 'walk' | 'action' | 'fly' | 'jump' | 'hurt' | 'carry';
export const HERO_POSES: HeroPose[] = ['idle', 'walk', 'action', 'fly', 'jump', 'hurt', 'carry'];
export const HERO_NAMES = ['akira', 'luka', 'suri', 'leon'] as const;
export type HeroName = (typeof HERO_NAMES)[number];

export interface ElfLook {
  skin: number;
  hair: number;
  suit: number; // traje (torso, brazos)
  light: number; // pecho y abdominales del traje
  legs: number;
  hat: number;
  trim: number; // borde y pompón del gorro
  mask: number;
  cape: number;
  gear: number; // botas, guantes y cinturón
  emblem: number;
}

export const LOOKS: Record<HeroName, ElfLook> = {
  // Akira: pelo blanco (como el tigre blanco), verde clásico de duende
  akira: {
    skin: 0xffd9b8, hair: 0xf4f4f8, suit: 0x2fa84f, light: 0x5fd37c, legs: 0xe63946, hat: 0x2fa84f,
    trim: 0xffffff, mask: 0x2f8fe8, cape: 0xe63946, gear: 0x7a4a24, emblem: 0xffd23f,
  },
  // Luka: pelo dorado, traje rojo
  luka: {
    skin: 0xf6c9a0, hair: 0xf2b632, suit: 0xd62839, light: 0xf25c6c, legs: 0xffffff, hat: 0xd62839,
    trim: 0xffffff, mask: 0xffd23f, cape: 0x1f7a3d, gear: 0x2b2b3a, emblem: 0xffd23f,
  },
  // Suri: pelo azul noche, traje azul metalizado
  suri: {
    skin: 0xe8b48c, hair: 0x23306b, suit: 0x3557c9, light: 0x8fa8ff, legs: 0xe8ecff, hat: 0x3557c9,
    trim: 0xe8ecff, mask: 0xff4fa3, cape: 0xb8c4d8, gear: 0xff4fa3, emblem: 0xe8ecff,
  },
  // León: melena naranja (como un león), traje dorado
  leon: {
    skin: 0xc98b62, hair: 0xf07c1a, suit: 0xf2a922, light: 0xffd36b, legs: 0x7b2cbf, hat: 0xf2a922,
    trim: 0xffffff, mask: 0x7b2cbf, cape: 0x7b2cbf, gear: 0x7b2cbf, emblem: 0xffffff,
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

// Versión más oscura de un color (para contornos).
function shade(c: number, f = 0.72): number {
  const r = Math.round(((c >> 16) & 255) * f);
  const gg = Math.round(((c >> 8) & 255) * f);
  const b = Math.round((c & 255) * f);
  return (r << 16) | (gg << 8) | b;
}

// Brazo o pierna gruesa entre dos puntos, con articulaciones redondas y contorno.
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

export function drawGift(g: G, x: number, y: number, s: number, box: number, ribbon: number): void {
  g.fillStyle(shade(box, 0.8), 1);
  g.fillRoundedRect(x - s / 2, y - s / 2 + 4, s, s, 6);
  g.fillStyle(box, 1);
  g.fillRoundedRect(x - s / 2, y - s / 2, s, s, 6);
  g.fillStyle(ribbon, 1);
  g.fillRect(x - s * 0.09, y - s / 2, s * 0.18, s);
  g.fillRect(x - s / 2, y - s * 0.09, s, s * 0.18);
  g.fillEllipse(x - s * 0.18, y - s / 2 - 2, s * 0.36, s * 0.24);
  g.fillEllipse(x + s * 0.18, y - s / 2 - 2, s * 0.36, s * 0.24);
  g.fillStyle(0xffffff, 0.3);
  g.fillRoundedRect(x - s / 2 + 5, y - s / 2 + 4, s * 0.3, s * 0.12, 3);
}

// Cabeza grande de duende: orejas puntiagudas, gorro con pompón y antifaz.
export function drawElfHead(g: G, l: ElfLook, hx: number, hy: number, mood: 'normal' | 'shout' | 'hurt'): void {
  const f = 6; // los rasgos miran un poquito a la derecha
  const skinO = shade(l.skin, 0.8);
  // Orejas puntiagudas
  g.fillStyle(skinO, 1);
  g.fillTriangle(hx - 54, hy - 10, hx - 98, hy - 34, hx - 54, hy + 22);
  g.fillTriangle(hx + 54, hy - 10, hx + 98, hy - 34, hx + 54, hy + 22);
  g.fillStyle(l.skin, 1);
  g.fillTriangle(hx - 54, hy - 6, hx - 92, hy - 30, hx - 56, hy + 16);
  g.fillTriangle(hx + 54, hy - 6, hx + 92, hy - 30, hx + 56, hy + 16);
  // Cara
  g.fillStyle(l.skin, 1);
  g.fillRoundedRect(hx - 60, hy - 46, 120, 98, 44);
  g.lineStyle(4, skinO, 0.6);
  g.strokeRoundedRect(hx - 60, hy - 46, 120, 98, 44);
  // Pelo (flequillo y patillas)
  g.fillStyle(l.hair, 1);
  g.fillEllipse(hx - 46, hy - 26, 34, 40);
  g.fillEllipse(hx + 46, hy - 26, 34, 40);
  for (let i = 0; i < 5; i++) g.fillCircle(hx - 40 + i * 20, hy - 38, 14);
  // Gorro de duende que cae hacia atrás, con pompón
  g.fillStyle(l.hat, 1);
  g.fillPoints([V(hx - 62, hy - 40), V(hx + 62, hy - 40), V(hx + 30, hy - 88), V(hx - 30, hy - 112), V(hx - 84, hy - 96), V(hx - 50, hy - 84)], true);
  g.fillStyle(0xffffff, 0.2);
  g.fillEllipse(hx - 10, hy - 76, 50, 16);
  g.fillStyle(l.trim, 1);
  g.fillRoundedRect(hx - 66, hy - 52, 132, 22, 11);
  g.fillCircle(hx - 90, hy - 98, 16);
  // Antifaz de superhéroe
  g.fillStyle(l.mask, 1);
  g.fillPoints([
    V(hx - 62 + f, hy - 12), V(hx - 26 + f, hy - 22), V(hx + f, hy - 12), V(hx + 26 + f, hy - 22),
    V(hx + 62 + f, hy - 12), V(hx + 54 + f, hy + 14), V(hx + 24 + f, hy + 18), V(hx + f, hy + 8),
    V(hx - 24 + f, hy + 18), V(hx - 54 + f, hy + 14),
  ], true);
  g.fillStyle(0xffffff, 0.3);
  g.fillEllipse(hx - 30 + f, hy - 12, 24, 6);
  // Ojos grandes
  if (mood === 'hurt') {
    // Mareado: espirales
    g.lineStyle(4, OUTLINE, 1);
    for (const ex of [hx - 24 + f, hx + 24 + f]) {
      g.beginPath();
      for (let a = 0; a < Math.PI * 4; a += 0.4) g.lineTo(ex + Math.cos(a) * (1 + a * 0.9), hy + Math.sin(a) * (1 + a * 0.9));
      g.strokePath();
    }
  } else {
    g.fillStyle(0xffffff, 1);
    g.fillEllipse(hx - 24 + f, hy + 1, 30, 26);
    g.fillEllipse(hx + 24 + f, hy + 1, 30, 26);
    g.fillStyle(OUTLINE, 1);
    g.fillEllipse(hx - 21 + f, hy + 2, 17, 20);
    g.fillEllipse(hx + 27 + f, hy + 2, 17, 20);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(hx - 18 + f, hy - 3, 4);
    g.fillCircle(hx + 30 + f, hy - 3, 4);
  }
  // Cachetes, nariz y boca
  g.fillStyle(0xff8fab, 0.55);
  g.fillCircle(hx - 36 + f, hy + 30, 9);
  g.fillCircle(hx + 40 + f, hy + 30, 9);
  g.fillStyle(skinO, 1);
  g.fillCircle(hx + 2 + f, hy + 24, 7);
  if (mood === 'normal') {
    g.lineStyle(4, OUTLINE, 0.85);
    g.beginPath();
    g.arc(hx + 2 + f, hy + 30, 12, 0.3, Math.PI - 0.3);
    g.strokePath();
  } else {
    g.fillStyle(OUTLINE, 1);
    g.fillEllipse(hx + 2 + f, hy + 40, 20, 14);
    g.fillStyle(0xff6b8b, 1);
    g.fillEllipse(hx + 2 + f, hy + 44, 11, 6);
  }
}

function drawElf(g: G, l: ElfLook, pose: HeroPose): void {
  const cx = 128;
  const feetY = HERO_H - 6;
  const flying = pose === 'fly';
  const jumping = pose === 'jump';
  const shoulderY = 158;
  const waistY = 214;
  const ol = shade(l.suit);

  // --- Capa detrás ---
  g.fillStyle(l.cape, 1);
  if (flying || jumping) {
    g.fillPoints([V(cx - 46, shoulderY), V(cx + 30, shoulderY), V(cx - 104, 212), V(cx - 112, 242), V(cx - 70, 232)], true);
  } else {
    g.fillPoints([V(cx - 48, shoulderY), V(cx + 44, shoulderY), V(cx + 24, feetY - 18), V(cx - 70, feetY - 10)], true);
  }

  // --- Piernas con botas de punta enroscada ---
  const legW = 24;
  const legO = shade(l.legs);
  const boot = (x: number, y: number) => {
    g.fillStyle(l.gear, 1);
    g.fillEllipse(x, y, 40, 20);
    g.fillTriangle(x + 12, y - 8, x + 34, y - 16, x + 16, y + 6);
    g.fillCircle(x + 34, y - 18, 5);
    g.fillStyle(0xffd23f, 1);
    g.fillCircle(x + 34, y - 18, 3);
  };
  if (flying) {
    limb(g, cx - 14, waistY, cx - 46, feetY - 12, legW, l.legs, legO);
    limb(g, cx + 10, waistY, cx - 24, feetY - 2, legW, l.legs, legO);
    boot(cx - 54, feetY - 12);
    boot(cx - 32, feetY - 2);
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
    limb(g, cx - 16, waistY, lx, ly - 8, legW, l.legs, legO);
    limb(g, cx + 16, waistY, rx, ry - 8, legW, l.legs, legO);
    boot(lx + 2, ly);
    boot(rx + 4, ry);
  }

  // --- Torso en V (traje) ---
  g.fillStyle(l.suit, 1);
  g.fillPoints([V(cx - 52, shoulderY), V(cx + 52, shoulderY), V(cx + 32, waistY + 4), V(cx - 32, waistY + 4)], true);
  g.fillCircle(cx - 50, shoulderY + 10, 22);
  g.fillCircle(cx + 50, shoulderY + 10, 22);
  g.lineStyle(4, ol, 1);
  g.strokePoints([V(cx - 52, shoulderY + 24), V(cx - 32, waistY + 4), V(cx + 32, waistY + 4), V(cx + 52, shoulderY + 24)], false);
  g.fillStyle(l.light, 1);
  g.fillEllipse(cx - 18, shoulderY + 20, 36, 24);
  g.fillEllipse(cx + 18, shoulderY + 20, 36, 24);
  for (let r = 0; r < 2; r++) {
    g.fillRoundedRect(cx - 17, shoulderY + 36 + r * 11, 15, 9, 4);
    g.fillRoundedRect(cx + 2, shoulderY + 36 + r * 11, 15, 9, 4);
  }
  // Cuello de duende con puntas
  g.fillStyle(l.trim, 1);
  for (let i = 0; i < 5; i++) g.fillTriangle(cx - 40 + i * 20, shoulderY - 4, cx - 20 + i * 20, shoulderY - 4, cx - 30 + i * 20, shoulderY + 12);
  star(g, cx, shoulderY + 20, 13, l.emblem);
  g.fillStyle(l.gear, 1);
  g.fillRoundedRect(cx - 34, waistY - 6, 68, 12, 5);
  g.fillStyle(0xffd23f, 1);
  g.fillRoundedRect(cx - 9, waistY - 8, 18, 16, 4);
  g.fillStyle(l.gear, 1);
  g.fillRoundedRect(cx - 4, waistY - 3, 8, 6, 2);

  // --- Brazos musculosos con guantes ---
  const sL = [cx - 50, shoulderY + 10] as const;
  const sR = [cx + 50, shoulderY + 10] as const;
  const armW = 24;
  const glove = (x: number, y: number, r = 14) => {
    g.fillStyle(l.gear, 1);
    g.fillCircle(x, y, r);
    g.fillStyle(0xffffff, 0.3);
    g.fillCircle(x - r / 3, y - r / 3, r / 3);
  };
  const bicep = (x: number, y: number) => {
    g.fillStyle(l.suit, 1);
    g.fillEllipse(x, y, 30, 24);
    g.lineStyle(3, ol, 1);
    g.strokeEllipse(x, y, 30, 24);
  };
  if (pose === 'action') {
    // Brazo adelante: tira de la palanca / tira una bola de nieve
    limb(g, sL[0], sL[1], cx - 72, 194, armW, l.suit, ol);
    limb(g, cx - 72, 194, cx - 36, 210, armW - 2, l.suit, ol);
    glove(cx - 36, 210);
    limb(g, sR[0], sR[1], cx + 100, shoulderY - 6, armW, l.suit, ol);
    bicep(cx + 70, shoulderY);
    glove(cx + 104, shoulderY - 8, 18);
  } else if (pose === 'carry') {
    // Brazos arriba sosteniendo algo sobre la cabeza
    limb(g, sL[0], sL[1], cx - 66, 40, armW, l.suit, ol);
    limb(g, sR[0], sR[1], cx + 66, 40, armW, l.suit, ol);
    glove(cx - 66, 34);
    glove(cx + 66, 34);
  } else if (flying) {
    limb(g, sR[0], sR[1], cx + 84, 122, armW, l.suit, ol);
    glove(cx + 90, 116, 17);
    limb(g, sL[0], sL[1], cx - 56, 204, armW, l.suit, ol);
    glove(cx - 56, 208);
  } else if (jumping || pose === 'hurt') {
    const up = pose === 'hurt' ? 130 : 118;
    limb(g, sL[0], sL[1], cx - 80, up, armW, l.suit, ol);
    limb(g, sR[0], sR[1], cx + 80, up, armW, l.suit, ol);
    glove(cx - 84, up - 6);
    glove(cx + 84, up - 6);
  } else {
    // Puños en la cintura: pose de héroe
    limb(g, sL[0], sL[1], cx - 76, 190, armW, l.suit, ol);
    limb(g, cx - 76, 190, cx - 38, 210, armW - 2, l.suit, ol);
    limb(g, sR[0], sR[1], cx + 76, 190, armW, l.suit, ol);
    limb(g, cx + 76, 190, cx + 38, 210, armW - 2, l.suit, ol);
    bicep(cx - 66, 178);
    bicep(cx + 66, 178);
    glove(cx - 36, 210);
    glove(cx + 36, 210);
  }

  // --- Cabeza ---
  const hy = flying ? 104 : jumping ? 108 : 112;
  const mood = pose === 'hurt' ? 'hurt' : pose === 'action' || flying ? 'shout' : 'normal';
  drawElfHead(g, l, cx + (flying ? 8 : 0), hy, mood);
}

// ======================= Gnomos de Halloween =======================

export type GnomePose = 'idle' | 'walk' | 'windup' | 'bonk' | 'hurt' | 'carry' | 'broom';
export const GNOME_POSES: GnomePose[] = ['idle', 'walk', 'windup', 'bonk', 'hurt', 'carry', 'broom'];
export const GNOME_W = 230;
export const GNOME_H = 230;

function drawGnome(g: G, hat: number, band: number, pose: GnomePose): void {
  const cx = 110;
  const feetY = GNOME_H - 6;
  const skin = 0xb5d99c; // piel verdecita de Halloween
  const coat = 0x2d2340;
  const beard = 0xc9c9d6;
  const riding = pose === 'broom';
  const hy = riding ? 118 : 120;

  if (riding) {
    // Escoba
    g.lineStyle(10, 0x8d5524, 1);
    g.lineBetween(cx - 90, feetY - 36, cx + 96, feetY - 50);
    g.fillStyle(0xe0b050, 1);
    g.fillTriangle(cx - 86, feetY - 36, cx - 120, feetY - 62, cx - 120, feetY - 10);
    g.lineStyle(3, 0xa07830, 1);
    for (let i = 0; i < 4; i++) g.lineBetween(cx - 88, feetY - 36, cx - 118, feetY - 56 + i * 14);
  }

  // Zapatos puntiagudos
  const walk = pose === 'walk' ? 8 : 0;
  const shoe = (x: number, y: number) => {
    g.fillStyle(0x4a2f1b, 1);
    g.fillEllipse(x, y, 34, 14);
    g.fillTriangle(x + 10, y - 6, x + 30, y - 12, x + 12, y + 6);
  };
  if (riding) {
    shoe(cx - 4, feetY - 24);
  } else {
    limb(g, cx - 12, feetY - 40, cx - 14 - walk, feetY - 12, 16, coat);
    limb(g, cx + 12, feetY - 40, cx + 14 + walk, feetY - 14, 16, coat);
    shoe(cx - 14 - walk, feetY - 6);
    shoe(cx + 14 + walk, feetY - 8);
  }

  // Cuerpo con saco y botones naranjas
  const bodyY = riding ? feetY - 74 : feetY - 62;
  g.fillStyle(coat, 1);
  g.fillEllipse(cx, bodyY, 66, 62);
  g.fillStyle(band, 1);
  g.fillCircle(cx + 2, bodyY - 8, 4);
  g.fillCircle(cx + 2, bodyY + 8, 4);

  // Brazos
  const hand = (x: number, y: number, r = 10) => {
    g.fillStyle(skin, 1);
    g.fillCircle(x, y, r);
  };
  if (pose === 'windup') {
    limb(g, cx + 22, bodyY - 14, cx + 6, hy - 46, 14, coat);
    hand(cx + 4, hy - 52, 12);
    // Calabacita para tirar
    g.fillStyle(0xff8a1f, 1);
    g.fillCircle(cx + 4, hy - 66, 14);
    g.fillStyle(0x3a7d24, 1);
    g.fillRect(cx + 2, hy - 84, 4, 8);
    limb(g, cx - 22, bodyY - 14, cx - 38, bodyY + 16, 14, coat);
    hand(cx - 38, bodyY + 18);
  } else if (pose === 'bonk') {
    limb(g, cx + 22, bodyY - 14, cx + 80, bodyY - 20, 14, coat);
    hand(cx + 82, bodyY - 20, 12);
    g.fillStyle(0xff8a1f, 1);
    g.fillCircle(cx + 98, bodyY - 22, 14);
    limb(g, cx - 22, bodyY - 14, cx - 38, bodyY + 16, 14, coat);
    hand(cx - 38, bodyY + 18);
  } else if (pose === 'carry') {
    limb(g, cx - 22, bodyY - 14, cx - 40, hy - 70, 14, coat);
    limb(g, cx + 22, bodyY - 14, cx + 40, hy - 70, 14, coat);
    hand(cx - 40, hy - 74);
    hand(cx + 40, hy - 74);
  } else if (pose === 'hurt') {
    limb(g, cx - 22, bodyY - 14, cx - 54, bodyY - 50, 14, coat);
    limb(g, cx + 22, bodyY - 14, cx + 54, bodyY - 50, 14, coat);
    hand(cx - 56, bodyY - 54);
    hand(cx + 56, bodyY - 54);
  } else if (riding) {
    limb(g, cx + 20, bodyY - 10, cx + 50, feetY - 46, 14, coat);
    hand(cx + 52, feetY - 46);
  } else {
    const sw = pose === 'walk' ? 6 : 0;
    limb(g, cx - 22, bodyY - 14, cx - 38 - sw, bodyY + 18, 14, coat);
    limb(g, cx + 22, bodyY - 14, cx + 38 + sw, bodyY + 18, 14, coat);
    hand(cx - 38 - sw, bodyY + 20);
    hand(cx + 38 + sw, bodyY + 20);
  }

  // Cabeza: cara, barba larga, nariz grande
  g.fillStyle(skin, 1);
  g.fillRoundedRect(cx - 44, hy - 40, 88, 76, 34);
  g.fillStyle(beard, 1);
  g.fillPoints([V(cx - 44, hy + 4), V(cx + 46, hy + 4), V(cx + 30, hy + 40), V(cx + 4, hy + 64), V(cx - 26, hy + 40)], true);
  if (pose === 'hurt') {
    g.lineStyle(5, OUTLINE, 1);
    for (const ex of [cx - 14, cx + 18]) {
      g.lineBetween(ex - 7, hy - 18, ex + 7, hy - 4);
      g.lineBetween(ex + 7, hy - 18, ex - 7, hy - 4);
    }
  } else {
    // Ojos que brillan amarillo
    g.fillStyle(0xfff275, 1);
    g.fillEllipse(cx - 14, hy - 10, 22, 18);
    g.fillEllipse(cx + 18, hy - 10, 22, 18);
    g.fillStyle(OUTLINE, 1);
    g.fillCircle(cx - 11, hy - 9, 5);
    g.fillCircle(cx + 21, hy - 9, 5);
    g.lineStyle(5, OUTLINE, 1);
    g.lineBetween(cx - 26, hy - 26, cx - 6, hy - 18);
    g.lineBetween(cx + 8, hy - 18, cx + 30, hy - 26);
  }
  g.fillStyle(0x8fc477, 1);
  g.fillEllipse(cx + 6, hy + 6, 26, 20);
  if (pose === 'windup' || pose === 'bonk') {
    g.fillStyle(OUTLINE, 1);
    g.fillEllipse(cx + 4, hy + 24, 20, 10);
  } else {
    // Sonrisa traviesa con un diente
    g.lineStyle(4, OUTLINE, 1);
    g.beginPath();
    g.arc(cx + 4, hy + 14, 12, 0.4, Math.PI - 0.4);
    g.strokePath();
    g.fillStyle(0xffffff, 1);
    g.fillRect(cx, hy + 24, 6, 5);
  }

  // Gorro puntiagudo y doblado, con banda
  g.fillStyle(hat, 1);
  g.fillPoints([V(cx - 54, hy - 30), V(cx + 54, hy - 30), V(cx + 22, hy - 90), V(cx + 50, hy - 112), V(cx + 4, hy - 102), V(cx - 20, hy - 82)], true);
  g.fillStyle(band, 1);
  g.fillRoundedRect(cx - 54, hy - 42, 108, 16, 6);
  g.fillStyle(0xffffff, 0.25);
  g.fillEllipse(cx - 10, hy - 66, 26, 10);
  // Hebilla
  g.fillStyle(0xffd23f, 1);
  g.fillRect(cx - 8, hy - 44, 16, 20);
  g.fillStyle(band, 1);
  g.fillRect(cx - 4, hy - 40, 8, 12);
}

function drawSnowman(g: G, hat: number, band: number): void {
  const cx = 90;
  g.fillStyle(0xffffff, 1);
  g.fillCircle(cx, 170, 46);
  g.fillCircle(cx, 104, 36);
  g.fillCircle(cx, 52, 30);
  g.fillStyle(0xd6e9ff, 1);
  g.fillEllipse(cx + 14, 186, 50, 20);
  g.fillStyle(OUTLINE, 1);
  for (const y of [96, 112, 160]) g.fillCircle(cx, y, 5);
  g.fillCircle(cx - 10, 46, 5);
  g.fillCircle(cx + 12, 46, 5);
  g.fillStyle(0xff8a1f, 1);
  g.fillTriangle(cx, 54, cx, 64, cx + 30, 60);
  g.lineStyle(3, OUTLINE, 1);
  g.beginPath();
  g.arc(cx + 2, 64, 10, 0.4, Math.PI - 0.4);
  g.strokePath();
  // Se queda con el gorro del gnomo
  g.fillStyle(hat, 1);
  g.fillPoints([V(cx - 34, 30), V(cx + 34, 30), V(cx + 14, -2), V(cx + 34, -14 + 14), V(cx, 4)], true);
  g.fillTriangle(cx - 30, 30, cx + 30, 30, cx + 6, 0);
  g.fillStyle(band, 1);
  g.fillRoundedRect(cx - 34, 22, 68, 10, 4);
  // Bufanda
  g.fillStyle(0xe63946, 1);
  g.fillRoundedRect(cx - 34, 76, 68, 12, 6);
  g.fillRect(cx + 14, 80, 12, 30);
  // Brazos de ramita
  g.lineStyle(5, 0x7a4a24, 1);
  g.lineBetween(cx - 34, 100, cx - 70, 80);
  g.lineBetween(cx + 34, 100, cx + 70, 80);
}

// ======================= Jefe 1: Calabazón Gruñón =======================

export type PumpkinPose = 'idle' | 'angry' | 'roll' | 'dizzy' | 'spit';
export const PUMPKIN_POSES: PumpkinPose[] = ['idle', 'angry', 'roll', 'dizzy', 'spit'];
export const PUMPKIN_W = 420;
export const PUMPKIN_H = 400;

function drawPumpkin(g: G, pose: PumpkinPose): void {
  const cx = 210;
  const cy = pose === 'roll' ? 250 : 220;
  const orange = 0xff8a1f;
  const dark = 0xd9650a;
  const rolling = pose === 'roll';

  // Piernas y brazos cortitos (escondidos cuando rueda)
  if (!rolling) {
    limb(g, cx - 50, cy + 120, cx - 60, PUMPKIN_H - 20, 30, 0x2d6a2d);
    limb(g, cx + 50, cy + 120, cx + 60, PUMPKIN_H - 20, 30, 0x2d6a2d);
    g.fillStyle(0x2d2340, 1);
    g.fillEllipse(cx - 62, PUMPKIN_H - 12, 60, 24);
    g.fillEllipse(cx + 62, PUMPKIN_H - 12, 60, 24);
    const armUp = pose === 'angry' || pose === 'spit' ? -60 : 0;
    limb(g, cx - 140, cy + 10, cx - 186, cy + 50 + armUp, 26, 0x2d6a2d);
    limb(g, cx + 140, cy + 10, cx + 186, cy + 50 + armUp, 26, 0x2d6a2d);
    g.fillStyle(0x3a8a3a, 1);
    g.fillCircle(cx - 190, cy + 54 + armUp, 20);
    g.fillCircle(cx + 190, cy + 54 + armUp, 20);
  }

  // Calabaza gigante con gajos
  const r = rolling ? 140 : 150;
  g.fillStyle(dark, 1);
  g.fillEllipse(cx, cy, r * 2.1, r * 1.8);
  g.fillStyle(orange, 1);
  g.fillEllipse(cx - r * 0.6, cy, r * 0.9, r * 1.7);
  g.fillEllipse(cx + r * 0.6, cy, r * 0.9, r * 1.7);
  g.fillEllipse(cx, cy, r * 1.0, r * 1.78);
  g.fillStyle(0xffffff, 0.2);
  g.fillEllipse(cx - r * 0.55, cy - r * 0.5, r * 0.4, r * 0.25);
  // Cabito y hoja
  g.fillStyle(0x5a3a1a, 1);
  g.fillRoundedRect(cx - 14, cy - r * 0.9 - 40, 28, 48, 8);
  g.fillStyle(0x3a8a3a, 1);
  g.fillEllipse(cx + 40, cy - r * 0.9 - 20, 60, 26);

  // Cara tallada que brilla
  const glow = 0xffe14d;
  if (pose === 'dizzy') {
    g.lineStyle(7, 0x5a2a00, 1);
    for (const ex of [cx - 56, cx + 56]) {
      g.beginPath();
      for (let a = 0; a < Math.PI * 4; a += 0.3) g.lineTo(ex + Math.cos(a) * (2 + a * 2.4), cy - 40 + Math.sin(a) * (2 + a * 2.4));
      g.strokePath();
    }
    g.fillStyle(glow, 1);
    g.fillEllipse(cx, cy + 60, 70, 30);
  } else {
    g.fillStyle(0x5a2a00, 1);
    g.fillTriangle(cx - 90, cy - 20, cx - 20, cy - 20, cx - 60, cy - 80);
    g.fillTriangle(cx + 90, cy - 20, cx + 20, cy - 20, cx + 60, cy - 80);
    g.fillStyle(glow, 1);
    g.fillTriangle(cx - 80, cy - 26, cx - 28, cy - 26, cx - 58, cy - 68);
    g.fillTriangle(cx + 80, cy - 26, cx + 28, cy - 26, cx + 58, cy - 68);
    if (pose === 'angry' || pose === 'roll') {
      g.lineStyle(12, 0x5a2a00, 1);
      g.lineBetween(cx - 100, cy - 100, cx - 30, cy - 80);
      g.lineBetween(cx + 30, cy - 80, cx + 100, cy - 100);
    }
    // Boca dentada
    const open = pose === 'spit' ? 60 : 34;
    g.fillStyle(0x5a2a00, 1);
    g.fillRoundedRect(cx - 100, cy + 30, 200, open, 20);
    g.fillStyle(glow, 1);
    g.fillRoundedRect(cx - 92, cy + 36, 184, open - 12, 16);
    g.fillStyle(orange, 1);
    for (let i = 0; i < 4; i++) g.fillRect(cx - 70 + i * 44, cy + 30, 24, 14);
    g.fillRect(cx - 40, cy + 24 + open - 6, 24, 12);
    g.fillRect(cx + 20, cy + 24 + open - 6, 24, 12);
  }
}

function drawTree(g: G): void {
  const cx = 200;
  g.fillStyle(0x7a4a24, 1);
  g.fillRect(cx - 24, 360, 48, 50);
  const layers = [
    [cx, 70, 110, 190],
    [cx, 140, 150, 270],
    [cx, 210, 190, 360],
  ];
  for (const [x, top, half, bottom] of layers) {
    g.fillStyle(0x1f7a3d, 1);
    g.fillTriangle(x - half, bottom, x + half, bottom, x, top);
    g.fillStyle(0x2fa84f, 1);
    g.fillTriangle(x - half + 30, bottom - 10, x, bottom - 10, x, top + 30);
    g.fillStyle(0xffffff, 1);
    for (let i = -half + 10; i < half; i += 36) g.fillEllipse(x + i, bottom - 2, 30, 12);
  }
  // Guirnalda de luces y bolas
  const colors = [0xff4d6d, 0xffd23f, 0x3fa9f5, 0xff8fab, 0xffffff];
  const balls = [[cx - 40, 170], [cx + 50, 150], [cx - 70, 250], [cx + 20, 230], [cx + 100, 270], [cx - 120, 330], [cx - 20, 320], [cx + 80, 340], [cx - 10, 110]];
  balls.forEach(([x, y], i) => {
    g.fillStyle(colors[i % colors.length], 1);
    g.fillCircle(x, y, 12);
    g.fillStyle(0xffffff, 0.6);
    g.fillCircle(x - 4, y - 4, 4);
  });
  star(g, cx, 66, 34, 0xffd23f);
  star(g, cx, 68, 18, 0xfff3a0);
  // Regalos al pie
  drawGift(g, cx - 120, 392, 44, 0xe63946, 0xffd23f);
  drawGift(g, cx + 120, 392, 44, 0x3fa9f5, 0xffffff);
  drawGift(g, cx + 70, 398, 32, 0xffd23f, 0xe63946);
}

// ======================= Papá Noel, máquina, casa =======================

function drawSleigh(g: G): void {
  // Mirando a la derecha: renos adelante, trineo atrás con Papá Noel
  const reindeer = (x: number, y: number) => {
    g.lineStyle(10, 0x8d5524, 1);
    g.lineBetween(x - 30, y + 30, x - 40, y + 70);
    g.lineBetween(x + 30, y + 30, x + 44, y + 66);
    g.fillStyle(0xa86b3c, 1);
    g.fillEllipse(x, y + 20, 100, 50);
    g.fillStyle(0xf3dcc0, 1);
    g.fillEllipse(x + 4, y + 30, 50, 20);
    g.fillStyle(0xa86b3c, 1);
    g.fillRoundedRect(x + 36, y - 30, 26, 50, 12);
    g.fillEllipse(x + 62, y - 36, 50, 36);
    g.fillStyle(0x2b1a5a, 1);
    g.fillCircle(x + 86, y - 38, 7);
    g.fillCircle(x + 64, y - 44, 5);
    g.lineStyle(6, 0x6b4423, 1);
    g.lineBetween(x + 54, y - 50, x + 44, y - 86);
    g.lineBetween(x + 46, y - 72, x + 30, y - 80);
    g.lineBetween(x + 64, y - 52, x + 74, y - 88);
    g.lineBetween(x + 72, y - 76, x + 88, y - 84);
    g.fillStyle(0xe63946, 1);
    g.fillRect(x - 40, y + 4, 80, 8);
    g.fillStyle(0xffd23f, 1);
    g.fillCircle(x, y + 8, 6);
  };
  reindeer(440, 110);
  reindeer(560, 90);
  g.lineStyle(4, 0xffd23f, 1);
  g.lineBetween(300, 150, 400, 125);

  // Papá Noel
  const sx = 200;
  g.fillStyle(0xe63946, 1);
  g.fillEllipse(sx, 110, 120, 110);
  g.fillStyle(0xffffff, 1);
  g.fillRect(sx - 12, 60, 24, 100);
  g.fillStyle(0x2b2b3a, 1);
  g.fillRect(sx - 60, 120, 120, 14);
  g.fillStyle(0xffd23f, 1);
  g.fillRect(sx - 10, 118, 20, 18);
  g.fillStyle(0xffd9b8, 1);
  g.fillCircle(sx, 30, 34);
  g.fillStyle(0xffffff, 1);
  g.fillEllipse(sx, 58, 84, 66);
  g.fillEllipse(sx - 18, 42, 40, 18);
  g.fillEllipse(sx + 18, 42, 40, 18);
  g.fillStyle(0xff9fb8, 1);
  g.fillCircle(sx, 36, 8);
  g.fillStyle(0x2b1a5a, 1);
  g.fillCircle(sx - 12, 22, 4);
  g.fillCircle(sx + 12, 22, 4);
  g.fillStyle(0xe63946, 1);
  g.fillTriangle(sx - 36, 10, sx + 36, 10, sx + 50, -18 + 18);
  g.fillPoints([V(sx - 36, 12), V(sx + 34, 12), V(sx + 20, -14 + 14), V(sx + 56, 6), V(sx + 4, -10 + 10)], true);
  g.fillStyle(0xffffff, 1);
  g.fillRoundedRect(sx - 40, 4, 80, 14, 7);
  g.fillCircle(sx + 60, 10, 10);
  // Brazo saludando
  limb(g, sx + 50, 90, sx + 80, 50, 22, 0xe63946);
  g.fillStyle(0xffffff, 1);
  g.fillCircle(sx + 84, 44, 13);

  // Trineo
  g.fillStyle(0xc81d25, 1);
  g.fillPoints([V(90, 110), V(330, 110), V(320, 190), V(110, 190), V(70, 140)], true);
  g.fillStyle(0xffd23f, 1);
  g.fillRect(100, 116, 220, 8);
  g.fillRect(110, 176, 210, 8);
  g.lineStyle(8, 0xffd23f, 1);
  g.lineBetween(80, 220, 330, 220);
  g.beginPath();
  g.arc(340, 205, 15, -Math.PI / 2, Math.PI / 2);
  g.strokePath();
  g.lineBetween(140, 190, 140, 220);
  g.lineBetween(280, 190, 280, 220);
}

function drawMachine(g: G, on: boolean): void {
  // Cuerpo de la máquina de regalos (vista 3/4)
  const d = 30;
  g.fillStyle(0x1f7a3d, 1);
  g.fillPoints([V(20, 90 + d), V(20 + d, 90), V(270 + d, 90), V(270, 90 + d)], true);
  g.fillStyle(0x166030, 1);
  g.fillPoints([V(270, 90 + d), V(270 + d, 90), V(270 + d, 300), V(270, 300 + d)], true);
  g.fillStyle(0x2fa84f, 1);
  g.fillRoundedRect(20, 90 + d, 250, 210, 14);
  // Chimenea
  g.fillStyle(0xc81d25, 1);
  g.fillRect(60, 20, 40, 100);
  g.fillStyle(0xffffff, 1);
  g.fillRect(52, 14, 56, 14);
  // Engranaje
  g.fillStyle(0xffd23f, 1);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    g.fillCircle(200 + Math.cos(a) * 40, 180 + Math.sin(a) * 40, 12);
  }
  g.fillCircle(200, 180, 40);
  g.fillStyle(0x2fa84f, 1);
  g.fillCircle(200, 180, 16);
  // Ventanita con regalos adentro
  g.fillStyle(0xbfe6ff, 1);
  g.fillRoundedRect(46, 150, 90, 80, 12);
  drawGift(g, 76, 200, 30, 0xe63946, 0xffd23f);
  drawGift(g, 108, 196, 26, 0x3fa9f5, 0xffffff);
  // Luces
  const lights = [0xff4d6d, 0xffd23f, 0x3fa9f5, 0xff8fab, 0x66bb6a];
  for (let i = 0; i < 7; i++) {
    g.fillStyle(on ? lights[i % lights.length] : 0x5c6773, 1);
    g.fillCircle(40 + i * 36, 132, 9);
    if (on) {
      g.fillStyle(0xffffff, 0.7);
      g.fillCircle(37 + i * 36, 129, 3);
    }
  }
  // Tobogán de salida
  g.fillStyle(0xc81d25, 1);
  g.fillPoints([V(270, 250), V(340, 300), V(340, 330), V(270, 290)], true);
  g.fillStyle(0xffffff, 1);
  g.fillRect(274, 254, 8, 34);
  g.fillStyle(0x1f7a3d, 0.5);
  g.fillRect(20, 300, 250, 20 + d);
}

function drawLever(g: G, down: boolean): void {
  g.fillStyle(0x5c6773, 1);
  g.fillRoundedRect(14, 100, 44, 24, 8);
  g.lineStyle(10, 0x9aa5b1, 1);
  if (down) {
    g.lineBetween(36, 108, 76, 80);
    g.fillStyle(0xe63946, 1);
    g.fillCircle(80, 76, 16);
  } else {
    g.lineBetween(36, 108, 36, 30);
    g.fillStyle(0xe63946, 1);
    g.fillCircle(36, 24, 16);
  }
  g.fillStyle(0xffffff, 0.5);
  g.fillCircle(down ? 75 : 31, down ? 71 : 19, 5);
}

function drawBag(g: G): void {
  g.fillStyle(0xa3141c, 1);
  g.fillEllipse(110, 160, 190, 150);
  g.fillStyle(0xc81d25, 1);
  g.fillEllipse(104, 150, 170, 140);
  g.fillPoints([V(70, 90), V(150, 90), V(130, 50), V(90, 50)], true);
  // Regalos asomando
  drawGift(g, 90, 46, 40, 0x3fa9f5, 0xffffff);
  drawGift(g, 132, 40, 34, 0xffd23f, 0xe63946);
  g.fillStyle(0xc81d25, 1);
  g.fillRect(70, 62, 82, 30);
  g.lineStyle(8, 0xffd23f, 1);
  g.lineBetween(68, 84, 152, 84);
  star(g, 104, 160, 28, 0xffd23f);
  g.fillStyle(0xffffff, 0.25);
  g.fillEllipse(60, 130, 30, 50);
}

function drawHouse(g: G): void {
  // Casa de Papá Noel (frente + lateral 3/4) con techo nevado
  const w = 320;
  const h = 260;
  const d = 40;
  const top = 120;
  g.fillStyle(0x8a1c1c, 1);
  g.fillPoints([V(w, top + d), V(w + d, top), V(w + d, top + h), V(w, top + h + d)], true);
  g.fillStyle(0xc0392b, 1);
  g.fillRect(0, top + d, w, h);
  g.lineStyle(3, 0x8a1c1c, 1);
  for (let y = top + d + 26; y < top + d + h; y += 26) g.lineBetween(0, y, w, y);
  // Techo nevado
  g.fillStyle(0xffffff, 1);
  g.fillPoints([V(-10, top + d + 6), V(w / 2, 10), V(w + 10, top + d + 6)], true);
  g.fillPoints([V(w / 2, 10), V(w / 2 + d, -2 + 2), V(w + d + 10, top - 4), V(w + 10, top + d + 6)], true);
  g.fillStyle(0xd6e9ff, 1);
  for (let x = 0; x < w; x += 30) g.fillCircle(x + 10, top + d + 6, 12);
  // Chimenea
  g.fillStyle(0x7a4a24, 1);
  g.fillRect(w - 100, 20, 40, 70);
  g.fillStyle(0xffffff, 1);
  g.fillRoundedRect(w - 106, 12, 52, 16, 8);
  // Ventanas con luz cálida
  for (const x of [40, 220]) {
    g.fillStyle(0xffe08a, 1);
    g.fillRoundedRect(x, top + d + 50, 60, 70, 8);
    g.lineStyle(5, 0xffffff, 1);
    g.strokeRoundedRect(x, top + d + 50, 60, 70, 8);
    g.lineBetween(x + 30, top + d + 50, x + 30, top + d + 120);
  }
  // Puerta con corona navideña
  g.fillStyle(0x1f7a3d, 1);
  g.fillRoundedRect(w / 2 - 44, top + d + h - 150, 88, 150, { tl: 44, tr: 44, bl: 0, br: 0 });
  g.fillStyle(0x2fa84f, 1);
  g.fillCircle(w / 2, top + d + h - 100, 24);
  g.fillStyle(0x1f7a3d, 1);
  g.fillCircle(w / 2, top + d + h - 100, 12);
  g.fillStyle(0xe63946, 1);
  g.fillCircle(w / 2, top + d + h - 78, 7);
  g.fillStyle(0xffd23f, 1);
  g.fillCircle(w / 2 + 30, top + d + h - 60, 6);
}

function drawPine(g: G): void {
  g.fillStyle(0x6b4423, 1);
  g.fillRect(52, 190, 16, 30);
  for (const [top, half, bottom] of [[10, 44, 90], [50, 52, 140], [100, 60, 196]]) {
    g.fillStyle(0x1b5e34, 1);
    g.fillTriangle(60 - half, bottom, 60 + half, bottom, 60, top);
    g.fillStyle(0xffffff, 1);
    g.fillTriangle(60 - 14, top + 18, 60 + 14, top + 18, 60, top);
    for (let i = -half + 8; i < half; i += 22) g.fillEllipse(60 + i, bottom - 2, 20, 8);
  }
}

function snowyBuilding(g: G, w: number, h: number, wall: number, side: number, win: number): void {
  const d = 34;
  g.fillStyle(side, 1);
  g.fillPoints([V(w, d), V(w + d, 0), V(w + d, h), V(w, h + d)], true);
  g.fillStyle(wall, 1);
  g.fillRect(0, d, w, h);
  g.fillStyle(0xffffff, 1);
  g.fillPoints([V(-6, d + 6), V(d, -4), V(w + d + 6, -4), V(w + 6, d + 6)], true);
  for (let x = 0; x < w; x += 26) g.fillCircle(x + 10, d + 8, 10);
  g.fillStyle(win, 1);
  for (let y = d + 34; y < h - 30; y += 56) {
    for (let x = 18; x < w - 30; x += 46) g.fillRoundedRect(x, y, 28, 34, 8);
  }
}

// ======================= Generación =======================

function make(scene: Phaser.Scene, key: string, w: number, h: number, draw: (g: G) => void): void {
  if (scene.textures.exists(key)) return; // ya hay un dibujo propio con esa clave
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  draw(g);
  g.generateTexture(key, w, h);
  g.destroy();
}

export const GIFT_COLORS: [number, number][] = [
  [0xe63946, 0xffd23f], [0x3fa9f5, 0xffffff], [0x2fa84f, 0xe63946], [0xffd23f, 0x7b2cbf], [0xff8fab, 0x2fa84f],
];

export function generateTextures(scene: Phaser.Scene): void {
  for (const name of HERO_NAMES) {
    for (const pose of HERO_POSES) make(scene, `${name}-${pose}`, HERO_W, HERO_H, (g) => drawElf(g, LOOKS[name], pose));
    make(scene, `${name}-head`, 200, 200, (g) => drawElfHead(g, LOOKS[name], 100, 120, 'normal'));
  }
  for (const pose of GNOME_POSES) {
    make(scene, `gnome-${pose}`, GNOME_W, GNOME_H, (g) => drawGnome(g, 0x6a3fb5, 0xff8a1f, pose));
    make(scene, `gnomeb-${pose}`, GNOME_W, GNOME_H, (g) => drawGnome(g, 0x1b1b2a, 0x7bd84a, pose));
  }
  make(scene, 'snowman', 180, 220, (g) => drawSnowman(g, 0x6a3fb5, 0xff8a1f));
  make(scene, 'snowmanb', 180, 220, (g) => drawSnowman(g, 0x1b1b2a, 0x7bd84a));
  for (const pose of PUMPKIN_POSES) make(scene, `pumpkin-${pose}`, PUMPKIN_W, PUMPKIN_H, (g) => drawPumpkin(g, pose));
  make(scene, 'xmas-tree', 400, 420, drawTree);
  make(scene, 'sleigh', 660, 240, drawSleigh);
  make(scene, 'machine', 360, 360, (g) => drawMachine(g, false));
  make(scene, 'machine-on', 360, 360, (g) => drawMachine(g, true));
  make(scene, 'lever-up', 100, 130, (g) => drawLever(g, false));
  make(scene, 'lever-down', 100, 130, (g) => drawLever(g, true));
  make(scene, 'bag', 220, 240, drawBag);
  make(scene, 'house', 380, 430, drawHouse);
  make(scene, 'pine', 120, 220, drawPine);
  GIFT_COLORS.forEach(([b, r], i) => make(scene, `gift-${i}`, 64, 68, (g) => drawGift(g, 32, 38, 52, b, r)));

  make(scene, 'shadow', 100, 30, (g) => {
    g.fillStyle(0x3a4a7a, 0.28);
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
  make(scene, 'snowflake', 12, 12, (g) => {
    g.fillStyle(0xffffff, 1);
    g.fillCircle(6, 6, 5);
  });
  make(scene, 'snowball', 30, 30, (g) => {
    g.fillStyle(0xd6e9ff, 1);
    g.fillCircle(15, 16, 13);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(13, 13, 11);
  });
  make(scene, 'seed', 26, 34, (g) => {
    g.fillStyle(0xfff3c4, 1);
    g.fillEllipse(13, 17, 22, 32);
    g.fillStyle(0xe8d9a0, 1);
    g.fillEllipse(13, 20, 10, 20);
  });
  make(scene, 'dizzy-star', 24, 24, (g) => star(g, 12, 12, 11, 0xfff176));
  make(scene, 'clock', 44, 44, (g) => {
    g.fillStyle(0xffffff, 1);
    g.fillCircle(22, 22, 20);
    g.lineStyle(4, 0x2b1a5a, 1);
    g.strokeCircle(22, 22, 20);
    g.lineBetween(22, 22, 22, 10);
    g.lineBetween(22, 22, 32, 22);
  });
  make(scene, 'arrow', 120, 80, (g) => {
    g.fillStyle(0xffd23f, 1);
    g.fillPoints([V(0, 22), V(70, 22), V(70, 0), V(120, 40), V(70, 80), V(70, 58), V(0, 58)], true);
  });

  make(scene, 'building-a', 260, 300, (g) => snowyBuilding(g, 220, 260, 0x8fd3ff, 0x5fb0e0, 0xffe08a));
  make(scene, 'building-b', 220, 250, (g) => snowyBuilding(g, 180, 210, 0xff8fab, 0xe0708f, 0xffe08a));
  make(scene, 'building-c', 300, 340, (g) => snowyBuilding(g, 260, 300, 0xb39ddb, 0x8f77c4, 0xfff3a0));
  make(scene, 'ground', 96, 96, (g) => {
    g.fillStyle(0xf2f7ff, 1);
    g.fillRect(0, 0, 96, 96);
    g.lineStyle(3, 0xdde8f8, 1);
    g.lineBetween(0, 96, 96, 0);
    g.lineBetween(-48, 48, 48, -48);
    g.lineBetween(48, 144, 144, 48);
    g.fillStyle(0xdde8f8, 1);
    g.fillCircle(24, 70, 3);
    g.fillCircle(70, 26, 2);
  });
  make(scene, 'curb', 64, 24, (g) => {
    g.fillStyle(0xffffff, 1);
    g.fillRect(0, 0, 64, 24);
    g.fillStyle(0xcfe0f5, 1);
    g.fillRect(0, 16, 64, 8);
    g.fillCircle(16, 4, 10);
    g.fillCircle(48, 6, 12);
  });
}
