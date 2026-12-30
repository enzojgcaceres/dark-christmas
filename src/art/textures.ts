import Phaser from 'phaser';

// Todos los dibujos del juego salen de este archivo. Cada uno tiene una clave
// (por ejemplo "luka-idle"). Para usar dibujos propios, cargá una imagen con
// la misma clave en BootScene.preload(): si la clave ya existe, no se genera.
//
// Estilo: superhéroes de proporciones heroicas (cabeza ~1/3 del cuerpo), volumen con
// degradés, contorno fino y luces neón. Mundo: una nave espacial atacada por extraterrestres.
// Se dibuja con Canvas 2D (degradés y brillos reales).

type C = CanvasRenderingContext2D;
type P = [number, number];
const OL = '#130f24'; // contorno
const TAU = Math.PI * 2;

// Color numérico → CSS. f < 1 oscurece, f > 1 aclara hacia blanco.
function css(n: number, f = 1, a = 1): string {
  let r = (n >> 16) & 255;
  let g = (n >> 8) & 255;
  let b = n & 255;
  if (f < 1) {
    r *= f;
    g *= f;
    b *= f;
  } else if (f > 1) {
    const t = Math.min(1, f - 1);
    r += (255 - r) * t;
    g += (255 - g) * t;
    b += (255 - b) * t;
  }
  return `rgba(${r | 0},${g | 0},${b | 0},${a})`;
}

// Dibuja varias partes como una sola figura: primero el contorno de todas, después el relleno.
function solid(c: C, parts: (() => void)[], fill: string | CanvasGradient, ow = 3): void {
  c.lineJoin = 'round';
  c.lineCap = 'round';
  if (ow > 0) {
    c.strokeStyle = OL;
    c.lineWidth = ow * 2;
    for (const p of parts) {
      c.beginPath();
      p();
      c.stroke();
    }
  }
  c.fillStyle = fill;
  for (const p of parts) {
    c.beginPath();
    p();
    c.fill();
  }
}

const circ = (c: C, x: number, y: number, r: number) => () => c.arc(x, y, r, 0, TAU);
const ell = (c: C, x: number, y: number, rx: number, ry: number, rot = 0) => () => c.ellipse(x, y, rx, ry, rot, 0, TAU);
const poly = (c: C, pts: P[]) => () => {
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
};
function rrect(c: C, x: number, y: number, w: number, h: number, r: number) {
  return () => c.roundRect(x, y, w, h, r);
}

// Brazo o pierna: cápsula que se afina, con degradé de volumen.
function limb(c: C, a: P, b: P, r1: number, r2: number, col: number, ow = 3): void {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const nx = -Math.sin(ang);
  const ny = Math.cos(ang);
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const r = Math.max(r1, r2);
  // la luz viene de arriba a la izquierda
  const sgn = nx + ny < 0 ? 1 : -1;
  const g = c.createLinearGradient(mx + nx * r * sgn, my + ny * r * sgn, mx - nx * r * sgn, my - ny * r * sgn);
  g.addColorStop(0, css(col, 1.35));
  g.addColorStop(0.45, css(col));
  g.addColorStop(1, css(col, 0.6));
  solid(c, [
    poly(c, [[a[0] + nx * r1, a[1] + ny * r1], [b[0] + nx * r2, b[1] + ny * r2], [b[0] - nx * r2, b[1] - ny * r2], [a[0] - nx * r1, a[1] - ny * r1]]),
    circ(c, a[0], a[1], r1),
    circ(c, b[0], b[1], r2),
  ], g, ow);
}

function radial(c: C, x: number, y: number, r: number, col: number, hi = 1.45, lo = 0.55): CanvasGradient {
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r * 1.1);
  g.addColorStop(0, css(col, hi));
  g.addColorStop(0.5, css(col));
  g.addColorStop(1, css(col, lo));
  return g;
}

function starPath(c: C, cx: number, cy: number, r: number, inner = 0.45) {
  return () => {
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 === 0 ? r : r * inner;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      if (i === 0) c.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      else c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    c.closePath();
  };
}

function glow(c: C, col: string, blur: number, draw: () => void): void {
  c.save();
  c.shadowColor = col;
  c.shadowBlur = blur;
  draw();
  c.restore();
}

// ======================= Superhéroes =======================

export const HERO_W = 256;
export const HERO_H = 262;
export type HeroPose = 'idle' | 'walk' | 'action' | 'fly' | 'jump' | 'hurt' | 'carry';
export const HERO_POSES: HeroPose[] = ['idle', 'walk', 'action', 'fly', 'jump', 'hurt', 'carry'];
export const HERO_NAMES = ['akira', 'luka', 'suri', 'leon', 'vera'] as const;
export type HeroName = (typeof HERO_NAMES)[number];
export const HERO_DISPLAY: Record<HeroName, string> = { akira: 'Akira', luka: 'Luka', suri: 'Suri', leon: 'León', vera: 'Vera' };

export interface HeroLook {
  skin: number;
  hair: number;
  hairStyle: 'mane' | 'curly' | 'ponytail' | 'hood';
  suit: number; // traje (y capucha, si tiene)
  suit2: number; // paneles del traje
  legs?: number; // calzas (si no, el color del traje)
  accent: number; // emblema y luces
  gloves: number;
  boots: number;
  mask: number;
  cape: number | null;
  emblem: 'bolt' | 'star' | 'diamond' | 'heart' | 'none';
  belt: number;
  buckle: 'glow' | 'silver' | 'pouches';
  flameEdge?: number; // borde de color en las llamas de los ojos (Akira)
  swords?: number; // katanas en la espalda
  pads?: 'black' | 'gold'; // hombreras de armadura
  bands?: number; // aros de armadura en brazos y piernas (Akira)
  harness?: boolean; // correas doradas en el pecho (Akira)
  straps?: boolean; // correas negras en el muslo (Luka)
  skirt?: number; // pollera (Suri)
  catMask?: boolean; // antifaz de gata (Suri)
}

export const LOOKS: Record<HeroName, HeroLook> = {
  // Akira (según su imagen): ninja negro con armadura dorada, dos katanas y un rayo. Tira katanas.
  akira: {
    skin: 0x4a4a55, hair: 0x4a4a55, hairStyle: 'hood', suit: 0x3b3b45, suit2: 0x4d4d58,
    accent: 0xf5c842, gloves: 0x18181e, boots: 0x18181e, mask: 0x08080c, cape: null, emblem: 'bolt',
    belt: 0xe9b730, buckle: 'pouches', flameEdge: 0xf5c842, swords: 2, pads: 'gold', bands: 0xe9b730, harness: true,
  },
  // Luka (según la foto del disfraz): ninja rojo, ojos blancos con llamas negras, katana.
  luka: {
    skin: 0xd3202a, hair: 0xd3202a, hairStyle: 'hood', suit: 0xd3202a, suit2: 0xa8141d, accent: 0xf2c230,
    gloves: 0x18161f, boots: 0x18161f, mask: 0x111111, cape: null, emblem: 'none',
    belt: 0xf2c230, buckle: 'silver', swords: 1, pads: 'black', straps: true,
  },
  // Suri (según su imagen): rulos, antifaz de gata rosa, traje turquesa, corazón, pollera amarilla.
  suri: {
    skin: 0xe0ac86, hair: 0x5a3018, hairStyle: 'curly', suit: 0x17a99a, suit2: 0x7fe3d4, legs: 0x8c1d6a,
    accent: 0xff5cb8, gloves: 0x9c1f70, boots: 0x9c1f70, mask: 0xff5cb8, cape: 0xa8236e, emblem: 'heart',
    belt: 0x9c1f70, buckle: 'glow', skirt: 0xffc21f, catMask: true,
  },
  // León: traje dorado, melena naranja (provisorio hasta su imagen).
  leon: {
    skin: 0xb97a52, hair: 0xf07c1a, hairStyle: 'mane', suit: 0xe8a21c, suit2: 0xffd36b, accent: 0x9b4dff,
    gloves: 0x5b2a9e, boots: 0x5b2a9e, mask: 0x7b2cbf, cape: 0x6a23b0, emblem: 'star', belt: 0x5b2a9e, buckle: 'glow',
  },
  // Vera: traje violeta con naranja, cola de caballo (provisorio hasta su imagen).
  vera: {
    skin: 0xf0c3a0, hair: 0x4a2516, hairStyle: 'ponytail', suit: 0x7b3fd6, suit2: 0xc9a8ff, accent: 0xffa62b,
    gloves: 0x3a1f7a, boots: 0x3a1f7a, mask: 0xffa62b, cape: 0xff7a1f, emblem: 'star', belt: 0x3a1f7a, buckle: 'glow',
  },
};

interface Joints {
  hipL: P; kneeL: P; footL: P; hipR: P; kneeR: P; footR: P;
  shL: P; elL: P; haL: P; shR: P; elR: P; haR: P;
  head: P;
}

const BASE: Joints = {
  hipL: [114, 172], kneeL: [108, 211], footL: [104, 246], hipR: [142, 172], kneeR: [148, 211], footR: [154, 246],
  shL: [86, 120], elL: [62, 150], haL: [92, 170], shR: [170, 120], elR: [194, 150], haR: [164, 170],
  head: [128, 64],
};

function joints(pose: HeroPose): Joints {
  const j: Joints = { ...BASE };
  switch (pose) {
    case 'walk':
      Object.assign(j, { kneeL: [100, 209], footL: [88, 244], kneeR: [156, 207], footR: [168, 243], elL: [72, 152], haL: [70, 184], elR: [186, 152], haR: [194, 182] });
      break;
    case 'action':
      Object.assign(j, { kneeL: [102, 211], footL: [90, 246], kneeR: [158, 209], footR: [172, 244], elL: [64, 148], haL: [78, 176], elR: [206, 116], haR: [238, 106], head: [132, 64] });
      break;
    case 'fly':
      Object.assign(j, {
        kneeL: [96, 205], footL: [72, 234], hipR: [140, 172], kneeR: [124, 209], footR: [104, 242],
        elL: [74, 150], haL: [84, 180], elR: [202, 94], haR: [228, 68], head: [134, 64],
      });
      break;
    case 'jump':
      Object.assign(j, { kneeL: [100, 198], footL: [98, 232], kneeR: [158, 192], footR: [152, 228], elL: [62, 96], haL: [56, 66], elR: [194, 96], haR: [200, 66], head: [128, 62] });
      break;
    case 'hurt':
      Object.assign(j, { kneeL: [104, 211], footL: [94, 246], kneeR: [152, 213], footR: [164, 245], elL: [58, 104], haL: [44, 82], elR: [198, 104], haR: [214, 84], head: [124, 66] });
      break;
    case 'carry':
      Object.assign(j, { kneeL: [104, 211], footL: [98, 246], kneeR: [152, 211], footR: [160, 246], elL: [70, 78], haL: [94, 26], elR: [186, 78], haR: [162, 26] });
      break;
  }
  return j;
}

function boot(c: C, foot: P, knee: P, col: number, dangling: boolean): void {
  limb(c, knee, [foot[0], foot[1] - 8], 11, 11, col, 3);
  const [x, y] = foot;
  const g = c.createLinearGradient(x, y - 14, x, y + 6);
  g.addColorStop(0, css(col, 1.4));
  g.addColorStop(1, css(col, 0.6));
  if (dangling) solid(c, [ell(c, x - 6, y + 2, 12, 16, 0.6)], g);
  else solid(c, [() => c.roundRect(x - 14, y - 12, 34, 16, [8, 12, 4, 4])], g);
}

function glove(c: C, at: P, col: number, r = 11): void {
  solid(c, [circ(c, at[0], at[1], r)], radial(c, at[0], at[1], r, col));
}

function drawHeroHead(c: C, l: HeroLook, hx: number, hy: number, mood: 'normal' | 'shout' | 'hurt'): void {
  const f = 5; // los rasgos miran un poco a la derecha
  // --- Pelo de atrás ---
  if (l.hairStyle === 'mane') {
    const g = radial(c, hx, hy - 4, 62, l.hair, 1.3, 0.6);
    const lobes: (() => void)[] = [];
    for (let i = 0; i < 11; i++) {
      const a = Math.PI * 0.55 + (i / 10) * Math.PI * 1.9;
      lobes.push(circ(c, hx - 6 + Math.cos(a) * 44, hy - 4 + Math.sin(a) * 46, 20));
    }
    solid(c, lobes, g);
  } else if (l.hairStyle === 'ponytail') {
    const g = c.createLinearGradient(hx - 90, hy, hx - 20, hy);
    g.addColorStop(0, css(l.hair, 0.6));
    g.addColorStop(1, css(l.hair, 1.25));
    solid(c, [() => {
      c.moveTo(hx - 28, hy - 30);
      c.bezierCurveTo(hx - 70, hy - 40, hx - 92, hy + 10, hx - 76, hy + 62);
      c.bezierCurveTo(hx - 64, hy + 40, hx - 54, hy + 10, hx - 26, hy - 6);
      c.closePath();
    }], g);
    solid(c, [circ(c, hx - 34, hy - 26, 9)], css(l.accent));
  } else if (l.hairStyle === 'curly') {
    // Rulos largos hasta los hombros
    const g = radial(c, hx - 6, hy + 10, 70, l.hair, 1.4, 0.55);
    const lobes: (() => void)[] = [];
    for (const [dx, dy, r] of [[-30, -34, 26], [6, -44, 26], [36, -30, 24], [-46, -6, 24], [44, -4, 22], [-50, 24, 22], [46, 24, 20],
      [-48, 52, 20], [40, 50, 18], [-34, 72, 16], [-12, 28, 30]] as const) lobes.push(circ(c, hx + dx, hy + dy, r));
    solid(c, lobes, g);
    c.strokeStyle = css(l.hair, 1.5, 0.8);
    c.lineWidth = 2.5;
    for (const [dx, dy] of [[-44, -10], [-50, 26], [-44, 56], [42, 4], [40, 40], [-30, -40], [20, -46]] as const) {
      c.beginPath();
      c.arc(hx + dx, hy + dy, 7, 0.4, Math.PI * 1.6);
      c.stroke();
    }
  }

  if (l.hairStyle === 'hood') {
    // --- Capucha ninja: toda la cabeza tapada ---
    solid(c, [ell(c, hx, hy, 37, 42)], radial(c, hx, hy, 42, l.suit, 1.3, 0.55));
    c.strokeStyle = css(l.suit, 0.55, 0.6);
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(hx + f + 2, hy - 40);
    c.quadraticCurveTo(hx + f + 8, hy, hx + f + 2, hy + 40);
    c.stroke();
    // brillo de la tela
    c.fillStyle = 'rgba(255,255,255,0.16)';
    c.beginPath();
    c.ellipse(hx - 16, hy - 24, 12, 7, -0.5, 0, TAU);
    c.fill();
    // Ojos blancos grandes con el borde negro en forma de llamas
    for (const side of [-1, 1]) {
      c.save();
      c.translate(hx + f + side * 16, hy - 2);
      c.scale(1.22, 1.22);
      const ex = 0;
      const ey = 0;
      c.fillStyle = css(l.mask);
      c.beginPath();
      c.moveTo(ex - side * 4, ey + 15);
      c.quadraticCurveTo(ex - side * 22, ey + 6, ex - side * 18, ey - 10);
      c.lineTo(ex - side * 10, ey - 24); // llamas hacia arriba
      c.lineTo(ex - side * 4, ey - 14);
      c.lineTo(ex + side * 4, ey - 30);
      c.lineTo(ex + side * 8, ey - 15);
      c.lineTo(ex + side * 18, ey - 26);
      c.lineTo(ex + side * 18, ey - 10);
      c.quadraticCurveTo(ex + side * 26, ey + 2, ex + side * 16, ey + 14);
      c.closePath();
      c.fill();
      if (l.flameEdge !== undefined) {
        c.strokeStyle = css(l.flameEdge, 1.1);
        c.lineWidth = 2;
        c.lineJoin = 'miter';
        c.stroke();
      }
      const top = mood === 'shout' ? -3 : -9;
      const lens = c.createLinearGradient(ex, ey - 10, ex, ey + 12);
      lens.addColorStop(0, '#ffffff');
      lens.addColorStop(1, '#c9d2e3');
      c.fillStyle = lens;
      c.beginPath();
      c.moveTo(ex - side * 13, ey + 7);
      c.quadraticCurveTo(ex - side * 12, ey + top, ex + side * 2, ey + top - 1);
      c.quadraticCurveTo(ex + side * 14, ey + top, ex + side * 14, ey + 4);
      c.quadraticCurveTo(ex + side * 4, ey + 12, ex - side * 13, ey + 7);
      c.fill();
      if (mood === 'hurt') {
        c.strokeStyle = OL;
        c.lineWidth = 2.5;
        c.beginPath();
        for (let a = 0; a < Math.PI * 4; a += 0.4) c.lineTo(ex + Math.cos(a) * (0.5 + a * 0.6), ey + 1 + Math.sin(a) * (0.5 + a * 0.6));
        c.stroke();
      }
      c.restore();
    }
    return;
  }

  // --- Cara ---
  solid(c, [() => {
    c.moveTo(hx - 32, hy - 18);
    c.bezierCurveTo(hx - 34, hy - 50, hx + 36, hy - 50, hx + 34, hy - 16);
    c.bezierCurveTo(hx + 34, hy + 14, hx + 20, hy + 40, hx + f, hy + 42);
    c.bezierCurveTo(hx - 16, hy + 40, hx - 32, hy + 16, hx - 32, hy - 18);
    c.closePath();
  }], radial(c, hx, hy, 40, l.skin, 1.2, 0.72));
  // oreja
  solid(c, [ell(c, hx - 31, hy + 2, 6, 10)], css(l.skin, 0.85), 2);

  // --- Antifaz ---
  const mg = c.createLinearGradient(hx, hy - 30, hx, hy + 12);
  mg.addColorStop(0, css(l.mask, 1.3));
  mg.addColorStop(1, css(l.mask, 0.72));
  if (l.catMask) {
    solid(c, [() => {
      c.moveTo(hx - 38, hy - 22);
      c.quadraticCurveTo(hx + f, hy - 40, hx + 42, hy - 22);
      c.quadraticCurveTo(hx + 46, hy, hx + 34, hy + 12);
      c.quadraticCurveTo(hx + f + 12, hy + 16, hx + f + 2, hy + 8);
      c.quadraticCurveTo(hx + f - 10, hy + 16, hx - 30, hy + 12);
      c.quadraticCurveTo(hx - 42, hy, hx - 38, hy - 22);
      c.closePath();
    }], mg, 2.5);
  } else {
    solid(c, [() => {
      c.moveTo(hx - 34, hy - 10);
      c.quadraticCurveTo(hx + f, hy - 22, hx + 38, hy - 12);
      c.lineTo(hx + 34, hy + 6);
      c.quadraticCurveTo(hx + f + 14, hy + 12, hx + f + 2, hy + 4);
      c.quadraticCurveTo(hx + f - 12, hy + 12, hx - 30, hy + 6);
      c.closePath();
    }], mg, 2);
  }
  // Ojos
  for (const side of [-1, 1]) {
    const ex = hx + f + side * 14;
    const ey = hy - 4;
    if (mood === 'hurt') {
      c.strokeStyle = OL;
      c.lineWidth = 2.5;
      c.beginPath();
      for (let a = 0; a < Math.PI * 4; a += 0.4) c.lineTo(ex + Math.cos(a) * (0.5 + a * 0.5), ey + Math.sin(a) * (0.5 + a * 0.5));
      c.stroke();
      continue;
    }
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.ellipse(ex, ey, 8, mood === 'shout' ? 4.5 : 6, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#2a1d14';
    c.beginPath();
    c.arc(ex + 2, ey + 0.5, 3.6, 0, TAU);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(ex + 3, ey - 1, 1.2, 0, TAU);
    c.fill();
  }
  // Cejas decididas (el antifaz de gata las tapa)
  if (!l.catMask) {
    c.strokeStyle = css(l.hair === 0xf4f6fb ? 0x9aa3b8 : l.hair, 0.7);
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(hx + f - 24, hy - 21);
    c.lineTo(hx + f - 6, hy - 17);
    c.moveTo(hx + f + 6, hy - 17);
    c.lineTo(hx + f + 24, hy - 22);
    c.stroke();
  }
  // Nariz y boca
  c.strokeStyle = css(l.skin, 0.62);
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(hx + f + 3, hy + 6);
  c.lineTo(hx + f + 6, hy + 15);
  c.lineTo(hx + f + 1, hy + 16);
  c.stroke();
  if (mood === 'normal') {
    c.strokeStyle = css(l.skin, 0.45);
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(hx + f - 8, hy + 25);
    c.quadraticCurveTo(hx + f + 2, hy + 30, hx + f + 12, hy + 23);
    c.stroke();
  } else {
    solid(c, [() => c.roundRect(hx + f - 9, hy + 22, 20, 12, [3, 3, 8, 8])], '#4a1520', 2);
    c.fillStyle = '#ffffff';
    c.fillRect(hx + f - 7, hy + 23, 16, 3);
  }

  // --- Pelo de adelante ---
  const hg = radial(c, hx - 6, hy - 34, 34, l.hair, 1.35, 0.6);
  if (l.hairStyle === 'mane') {
    solid(c, [poly(c, [
      [hx - 34, hy - 10], [hx - 36, hy - 36], [hx - 16, hy - 50], [hx + 10, hy - 52], [hx + 34, hy - 40],
      [hx + 38, hy - 22], [hx + 20, hy - 32], [hx + 8, hy - 22], [hx - 6, hy - 32], [hx - 20, hy - 20],
    ])], hg);
  } else if (l.hairStyle === 'ponytail') {
    solid(c, [poly(c, [
      [hx - 34, hy - 6], [hx - 36, hy - 30], [hx - 16, hy - 48], [hx + 14, hy - 50], [hx + 36, hy - 34],
      [hx + 38, hy - 18], [hx + 24, hy - 28], [hx + 14, hy - 22], [hx - 2, hy - 30], [hx - 18, hy - 22], [hx - 26, hy - 6],
    ])], hg);
  } else if (l.hairStyle === 'curly') {
    solid(c, [circ(c, hx - 20, hy - 40, 15), circ(c, hx + 2, hy - 46, 15), circ(c, hx + 24, hy - 40, 14), circ(c, hx - 36, hy - 24, 12)], hg, 2.5);
  }
  if (l.catMask) {
    // Orejas de gata, nariz y bigotes del antifaz
    for (const [a, b, cc] of [[[hx - 36, hy - 22], [hx - 32, hy - 58], [hx - 8, hy - 34]], [[hx + 16, hy - 34], [hx + 38, hy - 58], [hx + 42, hy - 20]]] as const) {
      solid(c, [poly(c, [a as unknown as P, b as unknown as P, cc as unknown as P])], mg, 2.5);
      c.fillStyle = css(l.mask, 0.75);
      c.beginPath();
      c.moveTo((a[0] + b[0] + cc[0]) / 3 - 6, (a[1] + b[1] + cc[1]) / 3 + 6);
      c.lineTo(b[0], b[1] + 10);
      c.lineTo((a[0] + b[0] + cc[0]) / 3 + 6, (a[1] + b[1] + cc[1]) / 3 + 6);
      c.fill();
    }
    c.fillStyle = css(l.mask, 0.55);
    c.beginPath();
    c.moveTo(hx + f - 3, hy + 4);
    c.lineTo(hx + f + 7, hy + 4);
    c.lineTo(hx + f + 2, hy + 9);
    c.fill();
    c.strokeStyle = css(l.mask, 0.45);
    c.lineWidth = 1.5;
    c.beginPath();
    for (const s of [-1, 1]) {
      const x0 = hx + f + 2 + s * 10;
      c.moveTo(x0, hy + 6);
      c.lineTo(x0 + s * 16, hy + 3);
      c.moveTo(x0, hy + 8);
      c.lineTo(x0 + s * 16, hy + 10);
    }
    c.stroke();
  }
}

function emblemDraw(c: C, l: HeroLook, x: number, y: number): void {
  if (l.emblem === 'none') return;
  const col = css(l.accent, 1.15);
  glow(c, css(l.accent, 1, 0.9), 12, () => {
    if (l.emblem === 'star') solid(c, [starPath(c, x, y, 12)], col, 2);
    else if (l.emblem === 'diamond') solid(c, [poly(c, [[x, y - 13], [x + 10, y], [x, y + 13], [x - 10, y]])], col, 2);
    else if (l.emblem === 'heart') {
      solid(c, [() => {
        c.moveTo(x, y + 13);
        c.bezierCurveTo(x - 18, y, x - 14, y - 15, x, y - 7);
        c.bezierCurveTo(x + 14, y - 15, x + 18, y, x, y + 13);
        c.closePath();
      }], col, 2);
      c.fillStyle = '#5a0c3a';
      for (const s of [-1, 1]) {
        c.beginPath();
        c.ellipse(x + s * 5, y - 1, 3, 2, 0, 0, TAU);
        c.fill();
      }
    }
    else solid(c, [poly(c, [[x + 3, y - 14], [x - 8, y + 2], [x - 1, y + 2], [x - 4, y + 14], [x + 8, y - 3], [x + 1, y - 3]])], col, 2);
  });
}

// Aro de armadura alrededor de un brazo o una pierna, en la posición t (0..1) del segmento
function band(c: C, a: P, b: P, t: number, r: number, col: number, w = 8): void {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  c.save();
  c.translate(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t);
  c.rotate(ang);
  const g = c.createLinearGradient(0, -r, 0, r);
  g.addColorStop(0, css(col, 1.45));
  g.addColorStop(0.5, css(col));
  g.addColorStop(1, css(col, 0.6));
  solid(c, [rrect(c, -w / 2, -r - 2, w, r * 2 + 4, 3)], g, 1.5);
  c.restore();
}

function katana(c: C, angle: number): void {
  c.save();
  c.translate(128, 140);
  c.rotate(angle);
  solid(c, [rrect(c, -70, -5, 120, 10, 4)], '#22202b', 2);
  solid(c, [rrect(c, 50, -6, 34, 12, 3)], '#141218', 2);
  c.fillStyle = '#d8b64a';
  for (let i = 0; i < 4; i++) c.fillRect(54 + i * 8, -6, 3, 12);
  solid(c, [rrect(c, 44, -10, 6, 20, 2)], '#d8b64a', 2);
  c.restore();
}

function drawHero(c: C, l: HeroLook, pose: HeroPose): void {
  const j = joints(pose);
  const flying = pose === 'fly';
  const airy = flying || pose === 'jump';
  const legs = l.legs ?? l.suit;
  const gold = l.bands;

  // --- Katanas en la espalda ---
  if (l.swords) katana(c, -0.85);
  if (l.swords && l.swords > 1) {
    c.save();
    c.translate(256, 0);
    c.scale(-1, 1);
    katana(c, -0.85);
    c.restore();
  }

  // --- Capa ---
  if (l.cape !== null) {
    const g = c.createLinearGradient(60, 120, 150, 250);
    g.addColorStop(0, css(l.cape, 1.2));
    g.addColorStop(1, css(l.cape, 0.5));
    if (airy) {
      solid(c, [() => {
        c.moveTo(96, 112);
        c.lineTo(158, 112);
        c.bezierCurveTo(120, 160, 60, 160, 14, 196);
        c.lineTo(30, 214);
        c.bezierCurveTo(60, 200, 90, 190, 96, 112);
        c.closePath();
      }], g);
    } else {
      solid(c, [() => {
        c.moveTo(92, 112);
        c.lineTo(166, 112);
        c.bezierCurveTo(176, 170, 172, 210, 160, 240);
        c.quadraticCurveTo(120, 232, 70, 244);
        c.bezierCurveTo(72, 200, 78, 150, 92, 112);
        c.closePath();
      }], g);
    }
  }

  // --- Pierna y brazo de atrás (más oscuros) ---
  c.save();
  c.filter = 'brightness(0.78)';
  limb(c, j.hipL, j.kneeL, 15, 12, legs);
  boot(c, j.footL, j.kneeL, l.boots, flying);
  if (gold !== undefined) band(c, j.kneeL, j.footL, 0.35, 11, gold);
  limb(c, j.shL, j.elL, 13, 11, l.suit);
  limb(c, j.elL, j.haL, 11, 9, l.suit);
  if (gold !== undefined) band(c, j.elL, j.haL, 0.45, 10, gold);
  glove(c, j.haL, l.gloves);
  if (l.pads) shoulderPad(c, j.shL, j.elL, l.pads);
  c.restore();

  // --- Pierna de adelante ---
  limb(c, j.hipR, j.kneeR, 15, 12, legs);
  boot(c, j.footR, j.kneeR, l.boots, flying);
  if (gold !== undefined) {
    band(c, j.kneeR, j.footR, 0.35, 11, gold);
    band(c, j.hipR, j.kneeR, 0.45, 14, gold);
  }
  if (l.straps) {
    // Correas negras en el muslo
    for (const t of [0.3, 0.7]) {
      const x = j.hipR[0] + (j.kneeR[0] - j.hipR[0]) * t;
      const y = j.hipR[1] + (j.kneeR[1] - j.hipR[1]) * t;
      solid(c, [rrect(c, x - 16, y - 4, 32, 8, 3)], '#18161f', 1.5);
      c.fillStyle = '#ff5a1f';
      c.fillRect(x + 8, y - 3, 5, 6);
    }
  }

  // --- Torso en V ---
  const tg = c.createLinearGradient(80, 110, 176, 180);
  tg.addColorStop(0, css(l.suit, 1.3));
  tg.addColorStop(0.5, css(l.suit));
  tg.addColorStop(1, css(l.suit, 0.62));
  const torso = () => {
    c.moveTo(84, 110);
    c.quadraticCurveTo(128, 100, 172, 110);
    c.quadraticCurveTo(170, 140, 154, 160);
    c.lineTo(152, 176);
    c.lineTo(104, 176);
    c.lineTo(102, 160);
    c.quadraticCurveTo(86, 140, 84, 110);
    c.closePath();
  };
  solid(c, [torso], tg);
  c.save();
  c.beginPath();
  torso();
  c.clip();
  // paneles del traje: pecho
  c.fillStyle = css(l.suit2, 1, 0.85);
  c.beginPath();
  c.moveTo(102, 112);
  c.quadraticCurveTo(128, 136, 154, 112);
  c.quadraticCurveTo(150, 132, 128, 140);
  c.quadraticCurveTo(106, 132, 102, 112);
  c.fill();
  // pectorales y abdominales
  c.strokeStyle = css(l.suit, 0.55, 0.55);
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(128, 118);
  c.lineTo(128, 170);
  c.moveTo(104, 136);
  c.quadraticCurveTo(116, 144, 128, 138);
  c.quadraticCurveTo(140, 144, 152, 136);
  for (const yy of [150, 160]) {
    c.moveTo(116, yy);
    c.lineTo(140, yy);
  }
  c.stroke();
  // brillo
  c.fillStyle = 'rgba(255,255,255,0.18)';
  c.beginPath();
  c.ellipse(108, 124, 16, 8, -0.4, 0, TAU);
  c.fill();
  if (l.harness && gold !== undefined) {
    // Correas doradas que enmarcan el rayo del pecho
    const hg = c.createLinearGradient(90, 110, 166, 170);
    hg.addColorStop(0, css(gold, 1.4));
    hg.addColorStop(1, css(gold, 0.7));
    c.strokeStyle = OL;
    c.lineWidth = 11;
    c.beginPath();
    c.moveTo(100, 108);
    c.quadraticCurveTo(96, 140, 110, 164);
    c.moveTo(156, 108);
    c.quadraticCurveTo(160, 140, 146, 164);
    c.moveTo(102, 128);
    c.lineTo(154, 128);
    c.stroke();
    c.strokeStyle = hg;
    c.lineWidth = 7;
    c.stroke();
  }
  c.restore();
  if (l.pads === 'black') {
    // Cruce del gi ninja
    c.strokeStyle = css(l.suit, 0.5);
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(108, 108);
    c.lineTo(140, 160);
    c.moveTo(148, 108);
    c.lineTo(130, 138);
    c.stroke();
  }

  // Cinturón
  const bg = c.createLinearGradient(0, 166, 0, 177);
  bg.addColorStop(0, css(l.belt, 1.3));
  bg.addColorStop(1, css(l.belt, 0.75));
  solid(c, [rrect(c, 101, 166, 54, 11, 4)], bg, 2);
  if (l.buckle === 'silver') {
    solid(c, [rrect(c, 120, 164, 16, 15, 3)], '#c7ccd6', 2);
    c.fillStyle = css(l.belt);
    c.fillRect(124, 168, 8, 7);
  } else if (l.buckle === 'pouches') {
    solid(c, [rrect(c, 118, 163, 20, 16, 3)], css(l.belt, 1.25), 2);
    for (const x of [104, 140]) solid(c, [rrect(c, x, 164, 11, 14, 2)], css(l.belt, 0.95), 1.5);
  } else {
    glow(c, css(l.accent), 10, () => solid(c, [circ(c, 128, 171, 6)], css(l.accent, 1.2), 2));
  }
  // Pollera
  if (l.skirt !== undefined) {
    const sg = c.createLinearGradient(100, 176, 160, 204);
    sg.addColorStop(0, css(l.skirt, 1.25));
    sg.addColorStop(1, css(l.skirt, 0.75));
    solid(c, [() => {
      c.moveTo(102, 176);
      c.lineTo(154, 176);
      c.quadraticCurveTo(166, 192, 170, 204);
      c.quadraticCurveTo(128, 212, 86, 204);
      c.quadraticCurveTo(90, 192, 102, 176);
      c.closePath();
    }], sg, 2.5);
    c.strokeStyle = css(l.skirt, 0.7);
    c.lineWidth = 2;
    c.beginPath();
    for (const x of [112, 128, 144]) {
      c.moveTo(x, 182);
      c.lineTo(x + (x - 128) * 0.3, 204);
    }
    c.stroke();
  }
  emblemDraw(c, l, 128, 128);

  // Cuello
  solid(c, [rrect(c, 117, 92, 22, 20, 6)], l.hairStyle === 'hood' ? css(l.suit, 0.85) : css(l.skin, 0.88), 2);

  // --- Cabeza ---
  const mood = pose === 'hurt' ? 'hurt' : pose === 'action' || flying ? 'shout' : 'normal';
  drawHeroHead(c, l, j.head[0], j.head[1], mood);

  // --- Brazo de adelante ---
  limb(c, j.shR, j.elR, 14, 11, l.suit);
  limb(c, j.elR, j.haR, 11, 9, l.suit);
  solid(c, [circ(c, j.shR[0], j.shR[1] + 2, 15)], radial(c, j.shR[0], j.shR[1], 15, l.suit));
  if (gold !== undefined) {
    for (const t of [0.35, 0.6, 0.85]) band(c, j.shR, j.elR, t, 13, gold);
    band(c, j.elR, j.haR, 0.5, 11, gold);
  } else if (!l.pads) {
    // muñequera
    const x = j.elR[0] + (j.haR[0] - j.elR[0]) * 0.72;
    const y = j.elR[1] + (j.haR[1] - j.elR[1]) * 0.72;
    solid(c, [circ(c, x, y, 10)], css(l.gloves, 0.9), 2);
  }
  glove(c, j.haR, l.gloves, 12);
  if (l.pads) shoulderPad(c, j.shR, j.elR, l.pads);
}

// Hombrera de armadura en placas que bajan por el brazo (negra en Luka, dorada en Akira)
function shoulderPad(c: C, sh: P, el: P, kind: 'black' | 'gold'): void {
  const ang = Math.atan2(el[1] - sh[1], el[0] - sh[0]);
  const cols = kind === 'gold' ? ['#fff0a0', '#e9b730', '#8a5e10'] : ['#5a5666', '#2a2733', '#0f0d14'];
  c.save();
  c.translate(sh[0], sh[1]);
  c.rotate(ang - Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    const y = -8 + i * 11;
    const w = 19 - i * 1.5;
    const g = c.createLinearGradient(-w, 0, w, 0);
    g.addColorStop(0, cols[0]);
    g.addColorStop(0.5, cols[1]);
    g.addColorStop(1, cols[2]);
    solid(c, [() => {
      c.moveTo(-w, y + 4);
      c.quadraticCurveTo(0, y - 8, w, y + 4);
      c.lineTo(w - 2, y + 12);
      c.quadraticCurveTo(0, y + 4, -w + 2, y + 12);
      c.closePath();
    }], g, 1.5);
  }
  c.restore();
}

// ======================= Extraterrestres malvados =======================

export type AlienPose = 'idle' | 'walk' | 'windup' | 'bonk' | 'hurt' | 'carry';
export const ALIEN_POSES: AlienPose[] = ['idle', 'walk', 'windup', 'bonk', 'hurt', 'carry'];
export const ALIEN_W = 230;
export const ALIEN_H = 230;
const ALIEN_SKIN = 0x7fd94a;
const ALIEN_TELE_SKIN = 0x4fc8ff; // el teletransportador es celeste
const ALIEN_ARMOR = 0x3a2763;
const ALIEN_NEON = 0xff3fd0;

function alienHead(c: C, cx: number, hy: number, pose: AlienPose, skin = ALIEN_SKIN): void {
  // Antenas
  for (const [x2, y2] of [[cx - 30, hy - 74], [cx + 26, hy - 78]] as const) {
    c.strokeStyle = OL;
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(cx + (x2 - cx) * 0.3, hy - 40);
    c.quadraticCurveTo(x2 - 4, hy - 56, x2, y2);
    c.stroke();
    c.strokeStyle = css(skin, 0.8);
    c.lineWidth = 3;
    c.stroke();
    glow(c, css(ALIEN_NEON), 12, () => solid(c, [circ(c, x2, y2, 7)], css(ALIEN_NEON, 1.2), 2));
  }
  // Cabeza de huevo invertido: frente grande, mentón finito
  solid(c, [() => {
    c.moveTo(cx - 48, hy - 8);
    c.bezierCurveTo(cx - 54, hy - 66, cx + 56, hy - 66, cx + 50, hy - 8);
    c.bezierCurveTo(cx + 46, hy + 24, cx + 18, hy + 46, cx + 4, hy + 48);
    c.bezierCurveTo(cx - 12, hy + 46, cx - 44, hy + 24, cx - 48, hy - 8);
    c.closePath();
  }], radial(c, cx, hy - 10, 56, skin, 1.35, 0.55));
  // Manchitas
  c.fillStyle = css(skin, 0.75, 0.6);
  for (const [x, y, r] of [[-26, -36, 6], [-10, -46, 4], [30, -34, 5]] as const) {
    c.beginPath();
    c.arc(cx + x, hy + y, r, 0, TAU);
    c.fill();
  }
  if (pose === 'hurt') {
    c.strokeStyle = OL;
    c.lineWidth = 5;
    for (const ex of [cx - 18, cx + 22]) {
      c.beginPath();
      c.moveTo(ex - 9, hy - 10);
      c.lineTo(ex + 9, hy + 6);
      c.moveTo(ex + 9, hy - 10);
      c.lineTo(ex - 9, hy + 6);
      c.stroke();
    }
    c.lineWidth = 3;
    c.beginPath();
    for (let x = -12; x <= 16; x += 4) c.lineTo(cx + 2 + x, hy + 26 + (x % 8 === 0 ? 3 : -3));
    c.stroke();
    return;
  }
  // Ojos enormes, negros y rasgados, con brillo rojo
  for (const side of [-1, 1]) {
    const ex = cx + 2 + side * 20;
    const ey = hy - 4;
    c.save();
    c.translate(ex, ey);
    c.rotate(side * 0.45);
    const eg = c.createLinearGradient(0, -12, 0, 12);
    eg.addColorStop(0, '#2a1240');
    eg.addColorStop(1, '#05030a');
    solid(c, [ell(c, 0, 0, 18, 10)], eg, 2);
    c.restore();
    glow(c, '#ff2a2a', 8, () => {
      c.fillStyle = '#ff3b3b';
      c.beginPath();
      c.arc(ex + 4, ey + 1, 3.5, 0, TAU);
      c.fill();
    });
    c.fillStyle = 'rgba(255,255,255,0.8)';
    c.beginPath();
    c.ellipse(ex - side * 4 - 2, ey - 4, 5, 2.5, side * 0.45, 0, TAU);
    c.fill();
  }
  // Ceño malvado
  c.strokeStyle = css(skin, 0.45);
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(cx - 34, hy - 24);
  c.lineTo(cx - 6, hy - 14);
  c.moveTo(cx + 10, hy - 14);
  c.lineTo(cx + 38, hy - 24);
  c.stroke();
  // Boca con colmillitos
  const open = pose === 'windup' || pose === 'bonk';
  solid(c, [() => {
    c.moveTo(cx - 12, hy + 24);
    c.quadraticCurveTo(cx + 4, hy + (open ? 40 : 30), cx + 18, hy + 24);
    c.quadraticCurveTo(cx + 4, hy + 28, cx - 12, hy + 24);
    c.closePath();
  }], '#2a0d22', 2);
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.moveTo(cx - 6, hy + 25);
  c.lineTo(cx - 3, hy + 31);
  c.lineTo(cx, hy + 26);
  c.moveTo(cx + 8, hy + 26);
  c.lineTo(cx + 11, hy + 31);
  c.lineTo(cx + 14, hy + 25);
  c.fill();
}

function baton(c: C, from: P, to: P, charged: boolean): void {
  c.strokeStyle = OL;
  c.lineWidth = 11;
  c.beginPath();
  c.moveTo(from[0], from[1]);
  c.lineTo(to[0], to[1]);
  c.stroke();
  c.strokeStyle = '#8f96ab';
  c.lineWidth = 6;
  c.stroke();
  glow(c, css(ALIEN_NEON), charged ? 22 : 10, () => solid(c, [circ(c, to[0], to[1], charged ? 11 : 8)], css(ALIEN_NEON, 1.25), 2));
  if (charged) {
    c.strokeStyle = css(0xfff0ff);
    c.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4;
      c.beginPath();
      c.moveTo(to[0] + Math.cos(a) * 12, to[1] + Math.sin(a) * 12);
      c.lineTo(to[0] + Math.cos(a + 0.3) * 20, to[1] + Math.sin(a - 0.2) * 22);
      c.lineTo(to[0] + Math.cos(a) * 28, to[1] + Math.sin(a) * 28);
      c.stroke();
    }
  }
}

function drawAlien(c: C, pose: AlienPose, skin = ALIEN_SKIN): void {
  const cx = 110;
  const feet = ALIEN_H - 8;
  const hy = 92;
  const w = pose === 'walk' ? 10 : 0;
  // Piernas finitas con botas de armadura
  c.save();
  c.filter = 'brightness(0.78)';
  limb(c, [cx - 10, feet - 52], [cx - 12 - w, feet - 6], 8, 7, skin);
  solid(c, [() => c.roundRect(cx - 26 - w, feet - 14, 30, 14, [6, 10, 3, 3])], css(ALIEN_ARMOR, 1.1), 2);
  c.restore();
  limb(c, [cx + 12, feet - 52], [cx + 14 + w, feet - 6], 8, 7, skin);
  solid(c, [() => c.roundRect(cx + 4 + w, feet - 14, 30, 14, [6, 10, 3, 3])], css(ALIEN_ARMOR, 1.1), 2);

  // Brazo de atrás
  const sh: P = [cx - 22, 148];
  const shF: P = [cx + 22, 148];
  let backHand: P = [cx - 34, 186];
  let frontHand: P = [cx + 36, 186];
  if (pose === 'windup') frontHand = [cx + 12, 112];
  if (pose === 'bonk') frontHand = [cx + 70, 150];
  if (pose === 'carry') {
    backHand = [cx - 34, 70];
    frontHand = [cx + 36, 70];
  }
  if (pose === 'hurt') {
    backHand = [cx - 58, 110];
    frontHand = [cx + 60, 110];
  }
  c.save();
  c.filter = 'brightness(0.78)';
  limb(c, sh, backHand, 7, 6, skin);
  solid(c, [circ(c, backHand[0], backHand[1], 7)], css(skin, 0.9), 2);
  c.restore();

  // Cuerpo con armadura y luces neón
  const ag = c.createLinearGradient(cx - 30, 140, cx + 30, 190);
  ag.addColorStop(0, css(ALIEN_ARMOR, 1.35));
  ag.addColorStop(1, css(ALIEN_ARMOR, 0.6));
  solid(c, [() => c.roundRect(cx - 30, 136, 60, 58, [18, 18, 12, 12])], ag);
  solid(c, [() => c.roundRect(cx - 34, 136, 68, 16, 8)], css(ALIEN_ARMOR, 0.8), 2);
  glow(c, css(ALIEN_NEON), 10, () => {
    c.fillStyle = css(ALIEN_NEON, 1.2);
    c.beginPath();
    c.moveTo(cx - 10, 160);
    c.lineTo(cx + 2, 176);
    c.lineTo(cx + 14, 160);
    c.lineTo(cx + 2, 166);
    c.closePath();
    c.fill();
  });

  alienHead(c, cx + 2, hy, pose, skin);

  // Brazo de adelante (con bastón eléctrico)
  limb(c, shF, frontHand, 7, 6, skin);
  if (pose === 'windup') baton(c, frontHand, [frontHand[0] - 10, frontHand[1] - 46], true);
  else if (pose === 'bonk') baton(c, frontHand, [frontHand[0] + 44, frontHand[1] + 10], true);
  else if (pose !== 'carry' && pose !== 'hurt') baton(c, frontHand, [frontHand[0] + 6, frontHand[1] + 36], false);
  solid(c, [circ(c, frontHand[0], frontHand[1], 8)], css(skin, 1.05), 2);
}

// Extraterrestre en platillo volador (viene volando alto)
function drawUfoAlien(c: C, pose: AlienPose): void {
  const cx = 115;
  const sy = 176;
  // Brillo de abajo
  glow(c, 'rgba(120,255,200,0.9)', 18, () => {
    c.fillStyle = 'rgba(140,255,210,0.85)';
    c.beginPath();
    c.ellipse(cx, sy + 22, 46, 8, 0, 0, TAU);
    c.fill();
  });
  // Cúpula de vidrio (atrás)
  c.fillStyle = 'rgba(140,220,255,0.25)';
  c.beginPath();
  c.ellipse(cx, sy - 30, 62, 58, 0, Math.PI, 0);
  c.fill();
  // Extraterrestre adentro (cabeza y hombros)
  solid(c, [() => c.roundRect(cx - 26, sy - 44, 52, 40, 14)], css(ALIEN_ARMOR, 1.1));
  alienHead(c, cx, sy - 78, pose === 'hurt' ? 'hurt' : pose === 'windup' ? 'windup' : 'idle');
  // Reflejo de la cúpula
  c.strokeStyle = 'rgba(200,240,255,0.8)';
  c.lineWidth = 3;
  c.beginPath();
  c.ellipse(cx, sy - 30, 62, 58, 0, Math.PI, 0);
  c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.7)';
  c.lineWidth = 5;
  c.beginPath();
  c.arc(cx, sy - 30, 48, Math.PI * 1.15, Math.PI * 1.4);
  c.stroke();
  // Disco metálico
  const dg = c.createLinearGradient(cx, sy - 22, cx, sy + 22);
  dg.addColorStop(0, '#e6ebf5');
  dg.addColorStop(0.45, '#9aa4bb');
  dg.addColorStop(1, '#3d4560');
  solid(c, [ell(c, cx, sy, 108, 24)], dg);
  solid(c, [ell(c, cx, sy - 6, 70, 10)], '#c5ccdc', 2);
  for (let i = 0; i < 7; i++) {
    const x = cx - 84 + i * 28;
    glow(c, css(i % 2 ? ALIEN_NEON : 0x7bff5a), 10, () => solid(c, [circ(c, x, sy + 8, 5)], css(i % 2 ? ALIEN_NEON : 0x7bff5a, 1.2), 1.5));
  }
}

// ======================= Jefe 1: Glotón Galáctico =======================

export type BossPose = 'idle' | 'angry' | 'roll' | 'dizzy' | 'spit';
export const BOSS1_POSES: BossPose[] = ['idle', 'angry', 'roll', 'dizzy', 'spit'];
export const BOSS1_W = 420;
export const BOSS1_H = 400;
const BOSS_SKIN = 0x9b4dff;

function drawBoss1(c: C, pose: BossPose): void {
  const cx = 210;
  const rolling = pose === 'roll';
  const cy = rolling ? 245 : 215;
  const R = rolling ? 140 : 150;

  if (!rolling) {
    // Patitas y tentáculos
    for (const s of [-1, 1]) {
      limb(c, [cx + s * 56, cy + 110], [cx + s * 68, BOSS1_H - 26], 26, 22, BOSS_SKIN, 4);
      solid(c, [() => c.roundRect(cx + s * 68 - 34, BOSS1_H - 40, 68, 30, [14, 14, 6, 6])], css(0x2a1a4a, 1.2), 4);
      const up = pose === 'angry' || pose === 'spit' ? -70 : 0;
      limb(c, [cx + s * 128, cy + 10], [cx + s * 168, cy + 30 + up], 24, 18, BOSS_SKIN, 4);
      limb(c, [cx + s * 168, cy + 30 + up], [cx + s * 182, cy - 8 + up], 18, 12, BOSS_SKIN, 4);
      solid(c, [circ(c, cx + s * 184, cy - 14 + up, 15)], radial(c, cx + s * 184, cy - 14 + up, 15, 0x7bff5a), 3);
    }
    // Antenas con orbes
    for (const s of [-1, 1]) {
      c.strokeStyle = OL;
      c.lineWidth = 12;
      c.beginPath();
      c.moveTo(cx + s * 40, cy - R * 0.8);
      c.quadraticCurveTo(cx + s * 90, cy - R - 40, cx + s * 70, cy - R - 60);
      c.stroke();
      c.strokeStyle = css(BOSS_SKIN, 0.8);
      c.lineWidth = 6;
      c.stroke();
      glow(c, css(0x7bff5a), 20, () => solid(c, [circ(c, cx + s * 70, cy - R - 62, 14)], css(0x7bff5a, 1.2), 3));
    }
  }

  // Cuerpo redondo
  solid(c, [circ(c, cx, cy, R)], radial(c, cx, cy, R, BOSS_SKIN, 1.4, 0.45), 5);
  c.save();
  c.beginPath();
  c.arc(cx, cy, R, 0, TAU);
  c.clip();
  if (rolling) {
    // Hecho bola: placas de armadura
    c.strokeStyle = css(BOSS_SKIN, 0.45);
    c.lineWidth = 6;
    for (let i = -2; i <= 2; i++) {
      c.beginPath();
      c.ellipse(cx, cy, R * (1 - Math.abs(i) * 0.15), R, 0, 0, TAU);
      c.ellipse(cx + i * 60, cy, 4, R, 0, 0, TAU);
      c.stroke();
    }
  } else {
    // Panza más clara y manchas
    c.fillStyle = css(BOSS_SKIN, 1.35, 0.6);
    c.beginPath();
    c.ellipse(cx, cy + 80, R * 0.75, R * 0.6, 0, 0, TAU);
    c.fill();
    c.fillStyle = css(BOSS_SKIN, 0.6, 0.6);
    for (const [x, y, r] of [[-100, -40, 18], [-80, 30, 10], [96, -60, 14], [110, 20, 20], [70, -110, 9]] as const) {
      c.beginPath();
      c.arc(cx + x, cy + y, r, 0, TAU);
      c.fill();
    }
  }
  c.restore();
  if (rolling) {
    // ojo cerrado apretado
    c.strokeStyle = OL;
    c.lineWidth = 8;
    c.beginPath();
    c.moveTo(cx - 40, cy - 50);
    c.lineTo(cx + 40, cy - 40);
    c.stroke();
    return;
  }

  // Un solo ojo gigante
  const ey = cy - 50;
  solid(c, [circ(c, cx, ey, 56)], radial(c, cx, ey, 56, 0xffffff, 1, 0.82), 5);
  if (pose === 'dizzy') {
    c.strokeStyle = OL;
    c.lineWidth = 6;
    c.beginPath();
    for (let a = 0; a < Math.PI * 5; a += 0.3) c.lineTo(cx + Math.cos(a) * (2 + a * 2.6), ey + Math.sin(a) * (2 + a * 2.6));
    c.stroke();
  } else {
    const iris = pose === 'angry' || pose === 'spit' ? 0xff3b3b : 0x7bff5a;
    glow(c, css(iris), 18, () => solid(c, [circ(c, cx + 8, ey + 4, 28)], radial(c, cx + 8, ey + 4, 28, iris, 1.3, 0.5), 3));
    c.fillStyle = OL;
    c.beginPath();
    c.ellipse(cx + 8, ey + 4, 7, 22, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(cx - 6, ey - 12, 8, 0, TAU);
    c.fill();
  }
  // Ceja enojada
  if (pose === 'angry' || pose === 'spit') {
    solid(c, [poly(c, [[cx - 70, ey - 72], [cx + 70, ey - 50], [cx + 66, ey - 34], [cx - 66, ey - 54]])], css(BOSS_SKIN, 0.4), 4);
  }

  // Boca con colmillos
  const mOpen = pose === 'spit' ? 70 : pose === 'dizzy' ? 26 : 38;
  const my = cy + 46;
  solid(c, [() => {
    c.moveTo(cx - 96, my);
    c.quadraticCurveTo(cx, my + 16, cx + 96, my);
    c.quadraticCurveTo(cx + 70, my + mOpen + 10, cx, my + mOpen + 14);
    c.quadraticCurveTo(cx - 70, my + mOpen + 10, cx - 96, my);
    c.closePath();
  }], '#2a0a2e', 5);
  c.fillStyle = '#ff6fae';
  c.beginPath();
  c.ellipse(cx + 10, my + mOpen, 40, 12, 0, 0, TAU);
  c.fill();
  c.fillStyle = '#ffffff';
  for (let i = 0; i < 6; i++) {
    const x = cx - 75 + i * 30;
    c.beginPath();
    c.moveTo(x, my + 4);
    c.lineTo(x + 10, my + 24);
    c.lineTo(x + 20, my + 6);
    c.fill();
  }
  if (pose === 'spit') {
    glow(c, css(0x7bff5a), 16, () => solid(c, [circ(c, cx + 40, my + 50, 18), circ(c, cx + 70, my + 40, 12)], css(0x7bff5a, 1.1), 3));
  }
}

// Vencido: queda como un extraterrestre bebé en su platillito
function drawBossBaby(c: C): void {
  const cx = 110;
  const sy = 140;
  glow(c, 'rgba(140,255,210,0.9)', 16, () => {
    c.fillStyle = 'rgba(140,255,210,0.85)';
    c.beginPath();
    c.ellipse(cx, sy + 16, 34, 6, 0, 0, TAU);
    c.fill();
  });
  c.fillStyle = 'rgba(140,220,255,0.25)';
  c.beginPath();
  c.ellipse(cx, sy - 20, 48, 50, 0, Math.PI, 0);
  c.fill();
  solid(c, [circ(c, cx, sy - 30, 30)], radial(c, cx, sy - 30, 30, BOSS_SKIN, 1.4, 0.5), 3);
  solid(c, [circ(c, cx, sy - 36, 14)], '#ffffff', 2);
  c.fillStyle = '#2f9e2a';
  c.beginPath();
  c.arc(cx + 2, sy - 34, 7, 0, TAU);
  c.fill();
  c.fillStyle = OL;
  c.beginPath();
  c.arc(cx + 3, sy - 34, 3.5, 0, TAU);
  c.fill();
  c.strokeStyle = OL;
  c.lineWidth = 3;
  c.beginPath();
  c.arc(cx, sy - 20, 9, 0.3, Math.PI - 0.3);
  c.stroke();
  c.strokeStyle = 'rgba(200,240,255,0.85)';
  c.beginPath();
  c.ellipse(cx, sy - 20, 48, 50, 0, Math.PI, 0);
  c.stroke();
  const dg = c.createLinearGradient(cx, sy - 16, cx, sy + 16);
  dg.addColorStop(0, '#e6ebf5');
  dg.addColorStop(1, '#3d4560');
  solid(c, [ell(c, cx, sy, 80, 18)], dg);
  for (let i = 0; i < 5; i++) glow(c, css(0xffd23f), 8, () => solid(c, [circ(c, cx - 56 + i * 28, sy + 5, 4)], css(0xffd23f, 1.2), 1.5));
}

// ======================= Nave, máquina, cañón =======================

function drawShip(c: C): void {
  // Casco de la nave (frente + lateral 3/4) con la compuerta que hay que defender
  const w = 330;
  const top = 70;
  const bottom = 430;
  const d = 40;
  const side = c.createLinearGradient(w, 0, w + d, 0);
  side.addColorStop(0, '#3a4362');
  side.addColorStop(1, '#232a42');
  solid(c, [poly(c, [[w, top + 20], [w + d, top], [w + d, bottom - d], [w, bottom]])], side);
  const hull = c.createLinearGradient(0, top, w, bottom);
  hull.addColorStop(0, '#c9d2e6');
  hull.addColorStop(0.5, '#8a96b4');
  hull.addColorStop(1, '#4b5576');
  solid(c, [() => {
    c.moveTo(0, top + 40);
    c.quadraticCurveTo(w * 0.4, top - 30, w, top + 20);
    c.lineTo(w, bottom);
    c.lineTo(0, bottom);
    c.closePath();
  }], hull);
  // Paneles y remaches
  c.strokeStyle = 'rgba(30,36,60,0.45)';
  c.lineWidth = 2;
  for (const y of [150, 230]) {
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(w, y);
    c.stroke();
  }
  for (const x of [80, 260]) {
    c.beginPath();
    c.moveTo(x, top + 10);
    c.lineTo(x, bottom);
    c.stroke();
  }
  c.fillStyle = 'rgba(30,36,60,0.5)';
  for (let x = 12; x < w; x += 24) {
    c.beginPath();
    c.arc(x, 156, 2.5, 0, TAU);
    c.arc(x, 236, 2.5, 0, TAU);
    c.fill();
  }
  // Ojos de buey con luz
  for (const x of [44, 296]) {
    solid(c, [circ(c, x, 190, 24)], '#5c6788', 3);
    glow(c, '#5fe3ff', 16, () => solid(c, [circ(c, x, 190, 16)], radial(c, x, 190, 16, 0x5fe3ff, 1.6, 0.6), 2));
  }
  // Nombre de la nave
  c.font = 'bold 34px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif';
  c.textAlign = 'center';
  c.fillStyle = 'rgba(25,30,55,0.75)';
  c.fillText('TITÁN', 170, 128);
  // Compuerta con franjas de peligro
  const hx = 115;
  const hw = 110;
  const ht = 180;
  const hyTop = bottom - ht;
  c.save();
  c.beginPath();
  c.roundRect(hx - 14, hyTop - 14, hw + 28, ht + 14, [30, 30, 0, 0]);
  c.clip();
  for (let i = -10; i < 20; i++) {
    c.fillStyle = i % 2 ? '#f2c230' : '#1d1d26';
    c.beginPath();
    c.moveTo(hx - 20 + i * 18, hyTop - 20);
    c.lineTo(hx - 20 + i * 18 + 18, hyTop - 20);
    c.lineTo(hx - 20 + i * 18 - 60, bottom);
    c.lineTo(hx - 20 + i * 18 - 78, bottom);
    c.fill();
  }
  c.restore();
  const dg = c.createLinearGradient(hx, hyTop, hx + hw, bottom);
  dg.addColorStop(0, '#7d88a6');
  dg.addColorStop(1, '#3a4260');
  solid(c, [() => c.roundRect(hx, hyTop, hw, ht, [22, 22, 0, 0])], dg);
  c.strokeStyle = '#1c2136';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(hx + hw / 2, hyTop + 4);
  c.lineTo(hx + hw / 2, bottom);
  c.stroke();
  glow(c, '#5fe3ff', 10, () => {
    c.strokeStyle = '#5fe3ff';
    c.lineWidth = 3;
    c.beginPath();
    c.roundRect(hx + 4, hyTop + 4, hw - 8, ht - 4, [18, 18, 0, 0]);
    c.stroke();
  });
  glow(c, '#ff3b3b', 14, () => solid(c, [circ(c, hx + hw / 2, hyTop - 26, 9)], '#ff4d4d', 2));
  // Antena
  c.strokeStyle = OL;
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(250, top + 6);
  c.lineTo(262, 6);
  c.stroke();
  glow(c, '#7bff5a', 12, () => solid(c, [circ(c, 262, 8, 7)], '#9dff7a', 2));
}

function drawMachine(c: C, on: boolean): void {
  // Fábrica de asteroides (vista 3/4)
  const d = 30;
  const x0 = 20;
  const x1 = 270;
  const yT = 120;
  const yB = 330;
  solid(c, [poly(c, [[x0, yT], [x0 + d, yT - d], [x1 + d, yT - d], [x1, yT]])], '#5d6886', 2);
  solid(c, [poly(c, [[x1, yT], [x1 + d, yT - d], [x1 + d, yB - d], [x1, yB]])], '#2b3250', 2);
  const fg = c.createLinearGradient(x0, yT, x1, yB);
  fg.addColorStop(0, '#9aa6c4');
  fg.addColorStop(1, '#4a5474');
  solid(c, [rrect(c, x0, yT, x1 - x0, yB - yT, 10)], fg);
  // Chimenea / tubo con vapor
  solid(c, [rrect(c, 54, 20, 36, 90, 6)], '#6b7593');
  solid(c, [rrect(c, 46, 14, 52, 14, 5)], '#f28c28');
  solid(c, [rrect(c, 120, 50, 22, 60, 5)], '#6b7593');
  // Cámara de vidrio con un asteroide que brilla
  solid(c, [rrect(c, 44, 150, 110, 110, 14)], '#1a1f38', 3);
  if (on) glow(c, '#ff9a2a', 30, () => drawRockShape(c, 99, 205, 34, 0xff8a1f));
  else drawRockShape(c, 99, 205, 34, 0xff8a1f);
  c.strokeStyle = on ? 'rgba(95,227,255,0.9)' : 'rgba(95,227,255,0.35)';
  c.lineWidth = 3;
  for (const r of [44, 50]) {
    c.beginPath();
    c.ellipse(99, 205, r, r * 0.35, -0.3, 0, TAU);
    c.stroke();
  }
  c.fillStyle = 'rgba(255,255,255,0.16)';
  c.beginPath();
  c.moveTo(50, 156);
  c.lineTo(94, 156);
  c.lineTo(56, 230);
  c.closePath();
  c.fill();
  // Medidores
  for (const [x, y] of [[206, 168], [206, 236]] as const) {
    solid(c, [circ(c, x, y, 24)], '#e9edf5', 3);
    c.strokeStyle = '#d33';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + (on ? 14 : -12), y - (on ? 14 : 10));
    c.stroke();
  }
  // Luces de estado
  const lights = [0xff4d6d, 0xffd23f, 0x5fe3ff, 0x7bff5a, 0xff3fd0];
  for (let i = 0; i < 7; i++) {
    const col = on ? lights[i % lights.length] : 0x4d566f;
    const draw = () => solid(c, [circ(c, 40 + i * 34, 134, 7)], css(col, on ? 1.2 : 1), 2);
    if (on) glow(c, css(col), 10, draw);
    else draw();
  }
  // Tobogán de salida
  solid(c, [poly(c, [[x1, 250], [340, 296], [340, 330], [x1, 300]])], '#f28c28');
  solid(c, [poly(c, [[x1 + 4, 262], [330, 300], [330, 318], [x1 + 4, 292]])], '#1a1f38', 0);
  c.fillStyle = 'rgba(20,24,44,0.4)';
  c.fillRect(x0, yB - 10, x1 - x0, 10 + d);
}

function drawLever(c: C, down: boolean): void {
  solid(c, [rrect(c, 12, 100, 48, 26, 8)], '#4d566f');
  const [tx, ty] = down ? [78, 78] : [36, 26];
  c.strokeStyle = OL;
  c.lineWidth = 12;
  c.beginPath();
  c.moveTo(36, 110);
  c.lineTo(tx, ty);
  c.stroke();
  c.strokeStyle = '#b7bfd2';
  c.lineWidth = 7;
  c.stroke();
  glow(c, '#ff3b3b', 10, () => solid(c, [circ(c, tx, ty, 16)], radial(c, tx, ty, 16, 0xff3b3b), 3));
}

function drawCannon(c: C): void {
  // Cañón estelar: base giratoria y caño apuntando al cielo
  const cx = 110;
  const by = 214;
  solid(c, [ell(c, cx, by, 96, 24)], '#2b3250');
  const bg = c.createLinearGradient(cx - 80, 150, cx + 80, 210);
  bg.addColorStop(0, '#a9b4cf');
  bg.addColorStop(1, '#465071');
  solid(c, [() => {
    c.moveTo(cx - 80, by - 4);
    c.lineTo(cx - 60, 150);
    c.quadraticCurveTo(cx, 120, cx + 60, 150);
    c.lineTo(cx + 80, by - 4);
    c.quadraticCurveTo(cx, by + 18, cx - 80, by - 4);
    c.closePath();
  }], bg);
  // Caño
  c.save();
  c.translate(cx, 150);
  c.rotate(-0.85);
  const pg = c.createLinearGradient(0, -26, 0, 26);
  pg.addColorStop(0, '#d5dceb');
  pg.addColorStop(0.5, '#7e89a8');
  pg.addColorStop(1, '#353d5c');
  solid(c, [rrect(c, -10, -24, 150, 48, 10)], pg);
  for (const x of [30, 70, 110]) {
    glow(c, '#5fe3ff', 10, () => solid(c, [rrect(c, x, -27, 10, 54, 4)], '#5fe3ff', 2));
  }
  solid(c, [rrect(c, 138, -30, 22, 60, 6)], '#3b4362');
  c.restore();
  // Luz del centro
  glow(c, '#ffd23f', 14, () => solid(c, [circ(c, cx, 170, 12)], radial(c, cx, 170, 12, 0xffd23f), 2));
}

function drawSaucer(c: C): void {
  // Platillo grande que trae al jefe
  const cx = 230;
  const sy = 110;
  c.fillStyle = 'rgba(140,220,255,0.3)';
  c.beginPath();
  c.ellipse(cx, sy - 20, 90, 70, 0, Math.PI, 0);
  c.fill();
  c.strokeStyle = 'rgba(200,240,255,0.8)';
  c.lineWidth = 3;
  c.stroke();
  const dg = c.createLinearGradient(cx, sy - 30, cx, sy + 34);
  dg.addColorStop(0, '#eef2fa');
  dg.addColorStop(0.5, '#8d97b0');
  dg.addColorStop(1, '#353c56');
  solid(c, [ell(c, cx, sy, 220, 40)], dg, 4);
  solid(c, [ell(c, cx, sy + 26, 90, 16)], '#2b3250', 3);
  for (let i = 0; i < 11; i++) {
    const x = cx - 180 + i * 36;
    const col = i % 2 ? ALIEN_NEON : 0x7bff5a;
    glow(c, css(col), 10, () => solid(c, [circ(c, x, sy + 10, 7)], css(col, 1.2), 2));
  }
}

function drawBeam(c: C): void {
  const g = c.createLinearGradient(0, 0, 0, 520);
  g.addColorStop(0, 'rgba(140,255,210,0.75)');
  g.addColorStop(1, 'rgba(140,255,210,0.08)');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(90, 0);
  c.lineTo(170, 0);
  c.lineTo(260, 520);
  c.lineTo(0, 520);
  c.closePath();
  c.fill();
}

// ======================= Asteroides y efectos =======================

export const ROCK_COLORS: number[] = [0xff8a1f, 0x35d0ff, 0x7bff5a, 0xff3fa4, 0xffd23f];

function drawRockShape(c: C, x: number, y: number, r: number, vein: number): void {
  const pts: P[] = [];
  const bumps = [1, 0.86, 1.02, 0.9, 1.05, 0.84, 0.98, 0.9, 1.04, 0.88];
  bumps.forEach((k, i) => {
    const a = (i / bumps.length) * TAU;
    pts.push([x + Math.cos(a) * r * k, y + Math.sin(a) * r * k * 0.92]);
  });
  solid(c, [poly(c, pts)], radial(c, x, y, r, 0x8a7a6e, 1.4, 0.45), 2.5);
  // Cráteres
  c.fillStyle = 'rgba(40,30,30,0.35)';
  for (const [dx, dy, rr] of [[-0.35, -0.3, 0.2], [0.3, 0.25, 0.16], [0.35, -0.35, 0.1]] as const) {
    c.beginPath();
    c.arc(x + dx * r, y + dy * r, rr * r, 0, TAU);
    c.fill();
  }
  // Vetas de cristal que brillan
  glow(c, css(vein), 8, () => {
    c.strokeStyle = css(vein, 1.25);
    c.lineWidth = Math.max(2, r * 0.12);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x - r * 0.6, y + r * 0.2);
    c.lineTo(x - r * 0.1, y - r * 0.05);
    c.lineTo(x + r * 0.15, y + r * 0.45);
    c.moveTo(x - r * 0.1, y - r * 0.05);
    c.lineTo(x + r * 0.3, y - r * 0.5);
    c.stroke();
  });
}

function drawSpaceBg(c: C, w: number, h: number): void {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#04061a');
  g.addColorStop(0.6, '#140f3d');
  g.addColorStop(1, '#2e1a5e');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  // Nebulosas
  for (const [x, y, r, col] of [[300, 260, 320, 'rgba(255,60,170,0.18)'], [900, 180, 380, 'rgba(60,140,255,0.2)'], [640, 380, 300, 'rgba(140,60,255,0.18)']] as const) {
    const ng = c.createRadialGradient(x, y, 0, x, y, r);
    ng.addColorStop(0, col);
    ng.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = ng;
    c.fillRect(0, 0, w, h);
  }
  // Estrellas fijas
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = rnd() < 0.08 ? 1.8 : rnd() * 1.1 + 0.3;
    c.fillStyle = `rgba(255,255,255,${0.35 + rnd() * 0.6})`;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
  }
  // Planeta con anillos
  const px = 1060;
  const py = 120;
  const pr = 78;
  c.strokeStyle = 'rgba(255,214,150,0.55)';
  c.lineWidth = 8;
  c.beginPath();
  c.ellipse(px, py, pr * 1.9, pr * 0.42, -0.3, Math.PI, TAU);
  c.stroke();
  const pg = c.createRadialGradient(px - 30, py - 30, 10, px, py, pr);
  pg.addColorStop(0, '#ffcf8a');
  pg.addColorStop(0.6, '#e0783a');
  pg.addColorStop(1, '#5a1f2a');
  c.fillStyle = pg;
  c.beginPath();
  c.arc(px, py, pr, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(120,40,30,0.35)';
  c.lineWidth = 6;
  for (const dy of [-30, -6, 22]) {
    c.beginPath();
    c.ellipse(px, py + dy, pr * 0.95, 8, -0.1, 0, Math.PI);
    c.stroke();
  }
  c.strokeStyle = 'rgba(255,224,170,0.75)';
  c.lineWidth = 8;
  c.beginPath();
  c.ellipse(px, py, pr * 1.9, pr * 0.42, -0.3, 0, Math.PI);
  c.stroke();
  // Luna
  const mg = c.createRadialGradient(200, 84, 4, 210, 96, 34);
  mg.addColorStop(0, '#f2f4ff');
  mg.addColorStop(1, '#7b84a8');
  c.fillStyle = mg;
  c.beginPath();
  c.arc(210, 96, 32, 0, TAU);
  c.fill();
  c.fillStyle = 'rgba(80,90,130,0.4)';
  for (const [x, y, r] of [[200, 90, 7], [222, 106, 5], [214, 80, 4]] as const) {
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
  }
}

function drawDeck(c: C): void {
  // Piso de chapa de la cubierta (se repite)
  const s = 128;
  const g = c.createLinearGradient(0, 0, s, s);
  g.addColorStop(0, '#3b4466');
  g.addColorStop(1, '#2c3352');
  c.fillStyle = g;
  c.fillRect(0, 0, s, s);
  c.strokeStyle = '#1b2038';
  c.lineWidth = 3;
  c.strokeRect(1.5, 1.5, s - 3, s - 3);
  c.strokeStyle = 'rgba(160,180,230,0.18)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(4, 4);
  c.lineTo(s - 4, 4);
  c.moveTo(4, 4);
  c.lineTo(4, s - 4);
  c.stroke();
  c.fillStyle = '#1b2038';
  for (const [x, y] of [[12, 12], [s - 12, 12], [12, s - 12], [s - 12, s - 12]]) {
    c.beginPath();
    c.arc(x, y, 3.5, 0, TAU);
    c.fill();
  }
  // rejilla antideslizante
  c.strokeStyle = 'rgba(20,24,44,0.35)';
  c.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    c.beginPath();
    c.moveTo(40 + i * 10, 50);
    c.lineTo(48 + i * 10, 78);
    c.stroke();
  }
}

function drawRail(c: C): void {
  // Baranda del borde de la cubierta, con franja de luz
  c.fillStyle = '#4b5576';
  c.fillRect(0, 10, 64, 14);
  c.fillStyle = '#7e89a8';
  c.fillRect(0, 10, 64, 4);
  c.fillStyle = '#2b3250';
  c.fillRect(28, 0, 8, 12);
  c.save();
  c.shadowColor = '#5fe3ff';
  c.shadowBlur = 8;
  c.fillStyle = '#5fe3ff';
  c.fillRect(0, 26, 64, 4);
  c.restore();
}

function drawTower(c: C, w: number, h: number, col: number): void {
  // Estructuras de la nave al fondo (antenas, tanques)
  const g = c.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, css(col, 1.2));
  g.addColorStop(1, css(col, 0.5));
  c.fillStyle = g;
  c.beginPath();
  c.roundRect(w * 0.15, 40, w * 0.7, h - 40, [18, 18, 0, 0]);
  c.fill();
  c.fillStyle = 'rgba(95,227,255,0.8)';
  for (let y = 70; y < h - 20; y += 40) c.fillRect(w * 0.3, y, w * 0.4, 8);
  c.strokeStyle = css(col, 0.7);
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(w / 2, 40);
  c.lineTo(w / 2, 4);
  c.stroke();
  c.fillStyle = '#ff4d6d';
  c.beginPath();
  c.arc(w / 2, 6, 5, 0, TAU);
  c.fill();
}

// ======================= Jefe 2: Medusón Eléctrico =======================

export type MedusaPose = 'idle' | 'angry' | 'zap' | 'dizzy';
export const BOSS2_POSES: MedusaPose[] = ['idle', 'angry', 'zap', 'dizzy'];
export const BOSS2_W = 400;
export const BOSS2_H = 440;
const MEDUSA = 0xd05cff;
const ZAP = 0x7ff6ff;

function bolt(c: C, x1: number, y1: number, x2: number, y2: number, seed: number): void {
  // Rayo en zigzag
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const n = 7;
  c.beginPath();
  c.moveTo(x1, y1);
  for (let i = 1; i < n; i++) {
    const t = i / n;
    c.lineTo(x1 + (x2 - x1) * t + (rnd() - 0.5) * 30, y1 + (y2 - y1) * t + (rnd() - 0.5) * 10);
  }
  c.lineTo(x2, y2);
  glow(c, css(ZAP), 14, () => {
    c.strokeStyle = css(ZAP, 1.2);
    c.lineWidth = 5;
    c.stroke();
  });
  c.strokeStyle = '#ffffff';
  c.lineWidth = 2;
  c.stroke();
}

function drawMedusa(c: C, pose: MedusaPose): void {
  const cx = 200;
  const by = 220; // base de la campana
  const t0 = pose === 'zap' ? 1 : pose === 'angry' ? 0.5 : 0;
  // Tentáculos ondulados (atrás de la campana)
  for (let i = 0; i < 7; i++) {
    const x = cx - 120 + i * 40;
    const len = 170 + (i % 2) * 30;
    const sway = (i % 2 ? 1 : -1) * (pose === 'dizzy' ? 26 : 14);
    c.strokeStyle = OL;
    c.lineWidth = 16;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x, by - 10);
    c.bezierCurveTo(x + sway, by + len * 0.35, x - sway, by + len * 0.7, x + sway * 0.5, by + len);
    c.stroke();
    const tg = c.createLinearGradient(0, by, 0, by + len);
    tg.addColorStop(0, css(MEDUSA, 1.1));
    tg.addColorStop(1, css(MEDUSA, 1.5, 0.6));
    c.strokeStyle = tg;
    c.lineWidth = 10;
    c.stroke();
    if (t0 > 0) {
      glow(c, css(ZAP), 10, () => solid(c, [circ(c, x + sway * 0.5, by + len, 7)], css(ZAP, 1.2), 2));
    }
  }
  // Campana translúcida que brilla
  glow(c, css(MEDUSA, 1, 0.9), 30, () => {
    const g = c.createRadialGradient(cx - 50, by - 120, 10, cx, by - 60, 190);
    g.addColorStop(0, css(MEDUSA, 1.6, 0.98));
    g.addColorStop(0.6, css(MEDUSA, 1, 0.92));
    g.addColorStop(1, css(MEDUSA, 0.5, 0.92));
    solid(c, [() => {
      c.moveTo(cx - 170, by);
      c.bezierCurveTo(cx - 180, by - 230, cx + 180, by - 230, cx + 170, by);
      for (let i = 0; i < 8; i++) {
        const x0 = cx + 170 - i * 42.5;
        c.quadraticCurveTo(x0 - 21, by + 26, x0 - 42.5, by);
      }
      c.closePath();
    }], g, 5);
  });
  // Órganos internos y manchas de luz
  c.fillStyle = css(MEDUSA, 1.7, 0.45);
  for (const [x, y, r] of [[-90, -110, 22], [80, -130, 16], [110, -60, 12], [-120, -40, 10]] as const) {
    c.beginPath();
    c.arc(cx + x, by + y, r, 0, TAU);
    c.fill();
  }
  c.fillStyle = 'rgba(255,255,255,0.35)';
  c.beginPath();
  c.ellipse(cx - 70, by - 150, 40, 18, -0.5, 0, TAU);
  c.fill();
  // Ojos
  for (const s of [-1, 1]) {
    const ex = cx + s * 52;
    const ey = by - 80;
    if (pose === 'dizzy') {
      solid(c, [circ(c, ex, ey, 26)], '#ffffff', 4);
      c.strokeStyle = OL;
      c.lineWidth = 4;
      c.beginPath();
      for (let a = 0; a < Math.PI * 4; a += 0.35) c.lineTo(ex + Math.cos(a) * (1 + a * 1.6), ey + Math.sin(a) * (1 + a * 1.6));
      c.stroke();
      continue;
    }
    solid(c, [circ(c, ex, ey, 28)], radial(c, ex, ey, 28, 0xffffff, 1, 0.85), 4);
    const iris = pose === 'idle' ? 0x4dd2ff : 0xffe14d;
    glow(c, css(iris), 12, () => solid(c, [circ(c, ex + 6, ey + 3, 14)], radial(c, ex + 6, ey + 3, 14, iris, 1.3, 0.5), 2));
    c.fillStyle = OL;
    c.beginPath();
    c.arc(ex + 7, ey + 4, 6, 0, TAU);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(ex - 2, ey - 6, 5, 0, TAU);
    c.fill();
    if (pose !== 'idle') {
      // Cejas enojadas
      solid(c, [poly(c, [[ex - 30, ey - 34 - s * 8], [ex + 30, ey - 34 + s * 8], [ex + 28, ey - 24 + s * 8], [ex - 28, ey - 24 - s * 8]])], css(MEDUSA, 0.4), 3);
    }
  }
  // Boca
  if (pose === 'dizzy') {
    c.strokeStyle = OL;
    c.lineWidth = 5;
    c.beginPath();
    for (let x = -30; x <= 30; x += 10) c.lineTo(cx + x, by - 30 + (x % 20 === 0 ? 5 : -5));
    c.stroke();
  } else {
    const open = pose === 'zap' ? 26 : 12;
    solid(c, [() => {
      c.moveTo(cx - 36, by - 38);
      c.quadraticCurveTo(cx, by - 30 + open, cx + 36, by - 38);
      c.quadraticCurveTo(cx, by - 30, cx - 36, by - 38);
      c.closePath();
    }], '#3a0a3e', 4);
    c.fillStyle = '#ffffff';
    for (let i = 0; i < 4; i++) {
      const x = cx - 24 + i * 16;
      c.beginPath();
      c.moveTo(x, by - 36);
      c.lineTo(x + 5, by - 26);
      c.lineTo(x + 10, by - 36);
      c.fill();
    }
  }
  // Chispas eléctricas
  if (pose === 'zap') {
    bolt(c, cx - 170, by - 60, cx - 195, by + 60, 11);
    bolt(c, cx + 170, by - 60, cx + 195, by + 60, 29);
    bolt(c, cx - 60, by - 200, cx - 100, by - 236, 5);
    bolt(c, cx + 60, by - 200, cx + 100, by - 236, 17);
  } else if (pose === 'angry') {
    bolt(c, cx - 150, by - 120, cx - 185, by - 150, 3);
    bolt(c, cx + 150, by - 120, cx + 185, by - 150, 7);
  }
}

function drawMedusaBaby(c: C): void {
  const cx = 110;
  const sy = 140;
  glow(c, 'rgba(140,255,210,0.9)', 16, () => {
    c.fillStyle = 'rgba(140,255,210,0.85)';
    c.beginPath();
    c.ellipse(cx, sy + 16, 34, 6, 0, 0, TAU);
    c.fill();
  });
  c.fillStyle = 'rgba(140,220,255,0.25)';
  c.beginPath();
  c.ellipse(cx, sy - 20, 48, 50, 0, Math.PI, 0);
  c.fill();
  solid(c, [() => {
    c.moveTo(cx - 30, sy - 20);
    c.bezierCurveTo(cx - 32, sy - 66, cx + 32, sy - 66, cx + 30, sy - 20);
    c.closePath();
  }], radial(c, cx, sy - 40, 32, MEDUSA, 1.5, 0.6), 3);
  for (const s of [-1, 1]) {
    solid(c, [circ(c, cx + s * 11, sy - 36, 7)], '#ffffff', 2);
    c.fillStyle = OL;
    c.beginPath();
    c.arc(cx + s * 11 + 2, sy - 35, 3.2, 0, TAU);
    c.fill();
  }
  c.strokeStyle = OL;
  c.lineWidth = 2.5;
  c.beginPath();
  c.arc(cx, sy - 26, 6, 0.3, Math.PI - 0.3);
  c.stroke();
  c.strokeStyle = 'rgba(200,240,255,0.85)';
  c.lineWidth = 3;
  c.beginPath();
  c.ellipse(cx, sy - 20, 48, 50, 0, Math.PI, 0);
  c.stroke();
  const dg = c.createLinearGradient(cx, sy - 16, cx, sy + 16);
  dg.addColorStop(0, '#e6ebf5');
  dg.addColorStop(1, '#3d4560');
  solid(c, [ell(c, cx, sy, 80, 18)], dg);
  for (let i = 0; i < 5; i++) glow(c, css(ZAP), 8, () => solid(c, [circ(c, cx - 56 + i * 28, sy + 5, 4)], css(ZAP, 1.2), 1.5));
}

// ======================= Sala de motores =======================

function drawEngine(c: C, w: number, h: number): void {
  // Motor gigante de la nave: cilindro con la tobera arriba que larga fuego
  const cx = w / 2;
  const body = c.createLinearGradient(0, 0, w, 0);
  body.addColorStop(0, '#9aa6c4');
  body.addColorStop(0.45, '#5d6886');
  body.addColorStop(1, '#262d48');
  solid(c, [() => c.roundRect(cx - 70, 110, 140, h - 110, [10, 10, 0, 0])], body);
  for (const y of [150, 210, 270]) {
    solid(c, [() => c.roundRect(cx - 76, y, 152, 14, 5)], '#3b4362', 2);
    glow(c, '#ff8a2a', 8, () => {
      c.fillStyle = '#ffb04a';
      c.fillRect(cx - 50, y + 5, 100, 4);
    });
  }
  // Tobera
  const nz = c.createLinearGradient(0, 40, 0, 120);
  nz.addColorStop(0, '#2b3250');
  nz.addColorStop(1, '#6b7593');
  solid(c, [poly(c, [[cx - 95, 40], [cx + 95, 40], [cx + 70, 118], [cx - 70, 118]])], nz);
  glow(c, '#ffb04a', 30, () => {
    const g = c.createRadialGradient(cx, 42, 4, cx, 42, 90);
    g.addColorStop(0, '#fff6c2');
    g.addColorStop(0.4, '#ff9a2a');
    g.addColorStop(1, 'rgba(255,80,20,0)');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(cx, 42, 92, 22, 0, 0, TAU);
    c.fill();
  });
  // Tubos a los costados
  c.strokeStyle = OL;
  c.lineWidth = 16;
  c.beginPath();
  c.moveTo(cx - 70, 240);
  c.quadraticCurveTo(cx - 100, 240, cx - 100, h);
  c.moveTo(cx + 70, 200);
  c.quadraticCurveTo(cx + 104, 200, cx + 104, h);
  c.stroke();
  c.strokeStyle = '#7e89a8';
  c.lineWidth = 10;
  c.stroke();
}

function drawGrate(c: C): void {
  // Piso de rejilla de la sala de motores, con brillo naranja que sube de abajo
  const s = 128;
  c.fillStyle = '#2a2230';
  c.fillRect(0, 0, s, s);
  const g = c.createRadialGradient(64, 64, 4, 64, 64, 90);
  g.addColorStop(0, 'rgba(255,120,40,0.35)');
  g.addColorStop(1, 'rgba(255,120,40,0.05)');
  c.fillStyle = g;
  c.fillRect(0, 0, s, s);
  c.fillStyle = '#4a4258';
  for (let i = 0; i <= s; i += 16) {
    c.fillRect(i - 2, 0, 4, s);
    c.fillRect(0, i - 2, s, 4);
  }
  c.strokeStyle = '#17121c';
  c.lineWidth = 3;
  c.strokeRect(1.5, 1.5, s - 3, s - 3);
  c.fillStyle = '#17121c';
  for (const [x, y] of [[10, 10], [s - 10, 10], [10, s - 10], [s - 10, s - 10]]) {
    c.beginPath();
    c.arc(x, y, 4, 0, TAU);
    c.fill();
  }
}

function drawRailOrange(c: C): void {
  c.fillStyle = '#4b4058';
  c.fillRect(0, 10, 64, 14);
  for (let i = -1; i < 5; i++) {
    c.fillStyle = i % 2 ? '#f2c230' : '#1d1d26';
    c.beginPath();
    c.moveTo(i * 16, 24);
    c.lineTo(i * 16 + 16, 24);
    c.lineTo(i * 16 + 24, 10);
    c.lineTo(i * 16 + 8, 10);
    c.fill();
  }
  c.save();
  c.shadowColor = '#ff8a2a';
  c.shadowBlur = 8;
  c.fillStyle = '#ff9a3a';
  c.fillRect(0, 26, 64, 4);
  c.restore();
}

// Círculo de aviso en el piso (teletransporte y latigazos)
function drawWarnRing(c: C, col: string): void {
  c.save();
  c.shadowColor = col;
  c.shadowBlur = 12;
  c.strokeStyle = col;
  c.lineWidth = 6;
  c.beginPath();
  c.ellipse(100, 40, 92, 32, 0, 0, TAU);
  c.stroke();
  c.globalAlpha = 0.25;
  c.fillStyle = col;
  c.fill();
  c.restore();
}

// ======================= Generación =======================

function make(scene: Phaser.Scene, key: string, w: number, h: number, draw: (c: C) => void): void {
  if (scene.textures.exists(key)) return; // ya hay un dibujo propio con esa clave
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return;
  const c = tex.getContext();
  draw(c);
  tex.refresh();
}

export function generateTextures(scene: Phaser.Scene): void {
  for (const name of HERO_NAMES) {
    for (const pose of HERO_POSES) make(scene, `${name}-${pose}`, HERO_W, HERO_H, (c) => drawHero(c, LOOKS[name], pose));
    make(scene, `${name}-head`, 160, 170, (c) => drawHeroHead(c, LOOKS[name], 80, 95, 'normal'));
  }
  for (const pose of ALIEN_POSES) {
    make(scene, `alien-${pose}`, ALIEN_W, ALIEN_H, (c) => drawAlien(c, pose));
    make(scene, `alient-${pose}`, ALIEN_W, ALIEN_H, (c) => drawAlien(c, pose, ALIEN_TELE_SKIN));
    make(scene, `ufo-${pose}`, ALIEN_W, ALIEN_H, (c) => drawUfoAlien(c, pose));
  }
  for (const pose of BOSS1_POSES) make(scene, `boss1-${pose}`, BOSS1_W, BOSS1_H, (c) => drawBoss1(c, pose));
  make(scene, 'boss1-baby', 220, 170, drawBossBaby);
  make(scene, 'ship', 380, 430, drawShip);
  make(scene, 'machine', 360, 360, (c) => drawMachine(c, false));
  make(scene, 'machine-on', 360, 360, (c) => drawMachine(c, true));
  make(scene, 'lever-up', 100, 130, (c) => drawLever(c, false));
  make(scene, 'lever-down', 100, 130, (c) => drawLever(c, true));
  make(scene, 'cannon', 220, 240, drawCannon);
  make(scene, 'saucer', 460, 170, drawSaucer);
  make(scene, 'beam', 260, 520, drawBeam);
  ROCK_COLORS.forEach((v, i) => make(scene, `rock-${i}`, 70, 70, (c) => drawRockShape(c, 35, 35, 28, v)));
  make(scene, 'space-bg', 1280, 440, (c) => drawSpaceBg(c, 1280, 440));
  make(scene, 'space-bg-full', 1280, 720, (c) => drawSpaceBg(c, 1280, 720));
  make(scene, 'deck', 128, 128, drawDeck);
  make(scene, 'rail', 64, 32, drawRail);
  make(scene, 'tower-a', 110, 300, (c) => drawTower(c, 110, 300, 0x4b5576));
  make(scene, 'tower-b', 90, 220, (c) => drawTower(c, 90, 220, 0x3e466a));
  for (const pose of BOSS2_POSES) make(scene, `boss2-${pose}`, BOSS2_W, BOSS2_H, (c) => drawMedusa(c, pose));
  make(scene, 'boss2-baby', 220, 170, drawMedusaBaby);
  make(scene, 'engine', 240, 380, (c) => drawEngine(c, 240, 380));
  make(scene, 'grate', 128, 128, drawGrate);
  make(scene, 'rail-orange', 64, 32, drawRailOrange);
  make(scene, 'warn-tele', 200, 80, (c) => drawWarnRing(c, '#4fc8ff'));
  make(scene, 'warn-zap', 200, 80, (c) => drawWarnRing(c, '#ffe14d'));

  make(scene, 'shadow', 100, 30, (c) => {
    const g = c.createRadialGradient(50, 15, 2, 50, 15, 50);
    g.addColorStop(0, 'rgba(5,5,20,0.55)');
    g.addColorStop(1, 'rgba(5,5,20,0)');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(50, 15, 50, 15, 0, 0, TAU);
    c.fill();
  });
  make(scene, 'star', 34, 34, (c) => {
    glow(c, 'rgba(255,210,63,0.9)', 6, () => solid(c, [starPath(c, 17, 17, 14)], '#ffd23f', 1.5));
    solid(c, [starPath(c, 17, 18, 7)], '#fff3a0', 0);
  });
  make(scene, 'spark', 16, 16, (c) => {
    const g = c.createRadialGradient(8, 8, 0, 8, 8, 8);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 16, 16);
  });
  make(scene, 'dust', 26, 4, (c) => {
    const g = c.createLinearGradient(0, 0, 26, 0);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 26, 4);
  });
  make(scene, 'fire', 40, 40, (c) => {
    const g = c.createRadialGradient(20, 20, 0, 20, 20, 20);
    g.addColorStop(0, '#fff6c2');
    g.addColorStop(0.35, '#ffb02e');
    g.addColorStop(0.7, 'rgba(255,70,30,0.8)');
    g.addColorStop(1, 'rgba(255,40,20,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 40, 40);
  });
  make(scene, 'smoke', 40, 40, (c) => {
    const g = c.createRadialGradient(20, 20, 0, 20, 20, 20);
    g.addColorStop(0, 'rgba(140,140,170,0.7)');
    g.addColorStop(1, 'rgba(90,90,120,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 40, 40);
  });
  make(scene, 'ray', 64, 26, (c) => {
    glow(c, '#35d0ff', 10, () => {
      const g = c.createLinearGradient(0, 0, 64, 0);
      g.addColorStop(0, 'rgba(53,208,255,0)');
      g.addColorStop(0.6, '#7fe6ff');
      g.addColorStop(1, '#ffffff');
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(36, 13, 26, 7, 0, 0, TAU);
      c.fill();
    });
  });
  make(scene, 'shot-katana', 100, 24, (c) => {
    // Katana arrojada (gira en el aire)
    const g = c.createLinearGradient(0, 6, 0, 16);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, '#9aa3b8');
    solid(c, [() => {
      c.moveTo(30, 8);
      c.lineTo(88, 8);
      c.quadraticCurveTo(97, 10, 96, 14);
      c.lineTo(30, 15);
      c.closePath();
    }], g, 1.5);
    solid(c, [rrect(c, 24, 3, 6, 18, 2)], '#d8b64a', 1.5);
    solid(c, [rrect(c, 3, 7, 22, 10, 3)], '#141218', 1.5);
    c.fillStyle = '#d8b64a';
    for (let i = 0; i < 3; i++) c.fillRect(7 + i * 6, 7, 2.5, 10);
  });
  make(scene, 'shot-heart', 96, 92, (c) => {
    // Corazón brillante de Suri (con margen para que el brillo no se corte)
    c.translate(16, 16);
    const heart = () => {
      c.moveTo(32, 52);
      c.bezierCurveTo(4, 34, 4, 8, 20, 8);
      c.bezierCurveTo(28, 8, 32, 16, 32, 18);
      c.bezierCurveTo(32, 16, 36, 8, 44, 8);
      c.bezierCurveTo(60, 8, 60, 34, 32, 52);
      c.closePath();
    };
    glow(c, '#ff5cb8', 14, () => solid(c, [heart], radial(c, 24, 20, 34, 0xff5cb8, 1.4, 0.75), 3));
    c.fillStyle = 'rgba(255,255,255,0.8)';
    c.beginPath();
    c.ellipse(21, 18, 6, 4, -0.6, 0, TAU);
    c.fill();
  });
  make(scene, 'shot-plush', 70, 70, (c) => {
    // Osito de peluche de Vera (violeta con moño naranja)
    const fur = 0x9b6ad8;
    for (const s of [-1, 1]) solid(c, [circ(c, 35 + s * 17, 13, 9)], radial(c, 35 + s * 17, 11, 9, fur, 1.2, 0.8), 2.5);
    for (const s of [-1, 1]) solid(c, [circ(c, 35 + s * 17, 13, 4)], '#f3b8d8', 0);
    for (const s of [-1, 1]) {
      solid(c, [ell(c, 35 + s * 20, 46, 8, 10)], radial(c, 35 + s * 20, 44, 10, fur, 1.1, 0.8), 2.5);
      solid(c, [ell(c, 35 + s * 12, 62, 9, 7)], radial(c, 35 + s * 12, 60, 9, fur, 1.1, 0.8), 2.5);
    }
    solid(c, [ell(c, 35, 50, 15, 15)], radial(c, 31, 46, 16, fur, 1.25, 0.8), 2.5);
    solid(c, [ell(c, 35, 51, 8, 9)], '#f6d8ea', 0);
    solid(c, [circ(c, 35, 26, 17)], radial(c, 30, 21, 18, fur, 1.3, 0.8), 2.5);
    solid(c, [ell(c, 35, 31, 8, 6)], '#f6d8ea', 1.5);
    c.fillStyle = OL;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.arc(35 + s * 7, 23, 2.6, 0, TAU);
      c.fill();
    }
    c.beginPath();
    c.ellipse(35, 29, 3, 2.2, 0, 0, TAU);
    c.fill();
    solid(c, [poly(c, [[35, 38], [24, 33], [24, 43]]), poly(c, [[35, 38], [46, 33], [46, 43]])], '#ff8a2a', 2);
    solid(c, [circ(c, 35, 38, 3.5)], '#ffb04a', 1.5);
  });
  make(scene, 'shot-flare', 90, 40, (c) => {
    // Bengala encendida: palito rojo con la punta que larga chispas
    solid(c, [rrect(c, 4, 15, 52, 10, 4)], '#c81d25', 1.5);
    c.fillStyle = '#f2c230';
    c.fillRect(40, 15, 5, 10);
    glow(c, '#ffb02e', 18, () => {
      const g = c.createRadialGradient(66, 20, 0, 66, 20, 18);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.4, '#ffe37a');
      g.addColorStop(1, 'rgba(255,90,30,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(66, 20, 18, 0, TAU);
      c.fill();
    });
    c.strokeStyle = '#fff3b0';
    c.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      c.beginPath();
      c.moveTo(66 + Math.cos(a) * 8, 20 + Math.sin(a) * 8);
      c.lineTo(66 + Math.cos(a) * 17, 20 + Math.sin(a) * 17);
      c.stroke();
    }
  });
  make(scene, 'goo', 34, 34, (c) => {
    glow(c, '#7bff5a', 8, () => solid(c, [circ(c, 17, 17, 12)], radial(c, 17, 17, 12, 0x7bff5a), 2));
  });
  make(scene, 'dizzy-star', 24, 24, (c) => solid(c, [starPath(c, 12, 12, 10)], '#fff176', 1.5));
  make(scene, 'clock', 44, 44, (c) => {
    solid(c, [circ(c, 22, 22, 18)], '#e9f6ff', 3);
    c.strokeStyle = OL;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(22, 22);
    c.lineTo(22, 10);
    c.moveTo(22, 22);
    c.lineTo(31, 22);
    c.stroke();
  });
  make(scene, 'arrow', 120, 80, (c) => solid(c, [poly(c, [[2, 24], [70, 24], [70, 4], [118, 40], [70, 76], [70, 56], [2, 56]])], '#ffd23f', 2));
}
