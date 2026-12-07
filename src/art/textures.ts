import Phaser from 'phaser';

// Todos los dibujos del juego salen de este archivo. Cada uno tiene una clave
// (por ejemplo "akira-idle"). Para usar dibujos propios, cargá una imagen con
// la misma clave en BootScene.preload(): si la clave ya existe, no se genera.

export const HERO_W = 120;
export const HERO_H = 150;
export type HeroPose = 'idle' | 'walk' | 'punch' | 'fly' | 'jump' | 'hurt';
export const HERO_POSES: HeroPose[] = ['idle', 'walk', 'punch', 'fly', 'jump', 'hurt'];

interface FelinePalette {
  fur: number;
  belly: number;
  stripe: number | null;
  mask: number;
  cape: number;
  emblem: number;
  inner: number; // interior de las orejas y nariz
}

export const AKIRA: FelinePalette = {
  fur: 0xffffff, belly: 0xfff3dc, stripe: 0x3a3a4a, mask: 0x3fa9f5,
  cape: 0x3fa9f5, emblem: 0xffd23f, inner: 0xff9fb8,
};

type G = Phaser.GameObjects.Graphics;

function star(g: G, cx: number, cy: number, r: number, color: number): void {
  const pts: Phaser.Math.Vector2[] = [];
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(new Phaser.Math.Vector2(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr));
  }
  g.fillStyle(color, 1);
  g.fillPoints(pts, true);
}

// Felino superhéroe mirando a la derecha. Pies en y = HERO_H - 4.
function drawFeline(g: G, p: FelinePalette, pose: HeroPose): void {
  const cx = 58;
  const outline = 0x2b1a5a;
  const flying = pose === 'fly';
  const bodyY = flying ? 92 : 98;

  // Capa (detrás de todo)
  g.fillStyle(p.cape, 1);
  if (flying || pose === 'jump') {
    g.fillPoints([
      new Phaser.Math.Vector2(cx - 10, bodyY - 26), new Phaser.Math.Vector2(cx + 8, bodyY - 26),
      new Phaser.Math.Vector2(cx - 50, bodyY + 4), new Phaser.Math.Vector2(cx - 56, bodyY + 22),
      new Phaser.Math.Vector2(cx - 30, bodyY + 18),
    ], true);
  } else {
    g.fillPoints([
      new Phaser.Math.Vector2(cx - 12, bodyY - 26), new Phaser.Math.Vector2(cx + 10, bodyY - 26),
      new Phaser.Math.Vector2(cx - 4, bodyY + 40), new Phaser.Math.Vector2(cx - 34, bodyY + 36),
    ], true);
  }

  // Cola con punta rayada
  const tail = flying
    ? [[cx - 24, bodyY + 14], [cx - 36, bodyY + 18], [cx - 46, bodyY + 16], [cx - 54, bodyY + 10]]
    : [[cx - 20, bodyY + 22], [cx - 30, bodyY + 16], [cx - 36, bodyY + 6], [cx - 36, bodyY - 4]];
  tail.forEach(([x, y], i) => {
    g.fillStyle(i === tail.length - 1 && p.stripe !== null ? p.stripe : p.fur, 1);
    g.fillCircle(x, y, 7);
  });

  // Piernas
  g.fillStyle(p.fur, 1);
  if (flying) {
    g.fillRoundedRect(cx - 22, bodyY + 16, 26, 12, 6);
    g.fillRoundedRect(cx - 24, bodyY + 4, 24, 12, 6);
  } else if (pose === 'walk') {
    g.fillRoundedRect(cx - 18, bodyY + 12, 13, 34, 6);
    g.fillRoundedRect(cx + 6, bodyY + 12, 13, 30, 6);
  } else if (pose === 'jump') {
    g.fillRoundedRect(cx - 14, bodyY + 10, 13, 24, 6);
    g.fillRoundedRect(cx + 2, bodyY + 14, 13, 22, 6);
  } else {
    g.fillRoundedRect(cx - 14, bodyY + 12, 13, 34, 6);
    g.fillRoundedRect(cx + 2, bodyY + 12, 13, 34, 6);
  }
  // Botas
  g.fillStyle(p.cape, 1);
  if (!flying) {
    const bootY = pose === 'jump' ? bodyY + 32 : bodyY + 42;
    const lx = pose === 'walk' ? cx - 18 : cx - 15;
    const rx = pose === 'walk' ? cx + 8 : cx + 4;
    g.fillEllipse(lx + 6, bootY, 20, 10);
    g.fillEllipse(rx + 6, pose === 'walk' ? bootY - 4 : bootY, 20, 10);
  }

  // Cuerpo
  g.fillStyle(p.fur, 1);
  g.fillEllipse(cx, bodyY, 46, 52);
  if (p.stripe !== null) {
    // Rayas de tigre a los costados del cuerpo
    g.fillStyle(p.stripe, 1);
    for (let i = 0; i < 3; i++) {
      const sy = bodyY - 12 + i * 12;
      g.fillTriangle(cx - 23, sy - 4, cx - 23, sy + 4, cx - 10, sy);
      g.fillTriangle(cx + 23, sy - 4, cx + 23, sy + 4, cx + 12, sy);
    }
  }
  g.fillStyle(p.belly, 1);
  g.fillEllipse(cx + 2, bodyY + 6, 26, 32);
  star(g, cx + 2, bodyY - 4, 10, p.emblem);
  g.lineStyle(3, outline, 0.15);
  g.strokeEllipse(cx, bodyY, 46, 52);

  // Brazos
  g.fillStyle(p.fur, 1);
  if (pose === 'punch') {
    g.fillRoundedRect(cx + 8, bodyY - 12, 40, 14, 7);
    g.fillStyle(p.emblem, 1);
    g.fillCircle(cx + 52, bodyY - 5, 11);
    g.fillStyle(p.fur, 1);
    g.fillRoundedRect(cx - 26, bodyY - 10, 12, 26, 6);
  } else if (flying) {
    g.fillRoundedRect(cx + 10, bodyY - 30, 34, 13, 6);
    g.fillStyle(p.emblem, 1);
    g.fillCircle(cx + 46, bodyY - 24, 9);
  } else if (pose === 'hurt') {
    g.fillRoundedRect(cx - 34, bodyY - 30, 12, 26, 6);
    g.fillRoundedRect(cx + 22, bodyY - 30, 12, 26, 6);
  } else {
    g.fillRoundedRect(cx - 28, bodyY - 12, 12, 28, 6);
    g.fillRoundedRect(cx + 16, bodyY - 12, 12, 28, 6);
  }

  // Cabeza
  const hx = cx + (flying ? 10 : 2);
  const hy = bodyY - 46;
  g.fillStyle(p.fur, 1);
  g.fillTriangle(hx - 26, hy - 6, hx - 20, hy - 34, hx - 4, hy - 20);
  g.fillTriangle(hx + 26, hy - 6, hx + 20, hy - 34, hx + 4, hy - 20);
  g.fillStyle(p.inner, 1);
  g.fillTriangle(hx - 21, hy - 10, hx - 18, hy - 26, hx - 9, hy - 18);
  g.fillTriangle(hx + 21, hy - 10, hx + 18, hy - 26, hx + 9, hy - 18);
  g.fillStyle(p.fur, 1);
  g.fillCircle(hx, hy, 28);
  g.lineStyle(3, outline, 0.15);
  g.strokeCircle(hx, hy, 28);
  // Rayas
  if (p.stripe !== null) {
    g.fillStyle(p.stripe, 1);
    g.fillRoundedRect(hx - 3, hy - 27, 6, 12, 3);
    g.fillRoundedRect(hx - 12, hy - 24, 5, 9, 3);
    g.fillRoundedRect(hx + 7, hy - 24, 5, 9, 3);
    g.fillRoundedRect(hx - 28, hy + 2, 9, 4, 2);
    g.fillRoundedRect(hx + 19, hy + 2, 9, 4, 2);
  }
  // Antifaz
  g.fillStyle(p.mask, 1);
  g.fillRoundedRect(hx - 24, hy - 10, 48, 16, 8);
  // Ojos grandes
  const eyeShut = pose === 'hurt';
  if (eyeShut) {
    g.lineStyle(4, outline, 1);
    g.lineBetween(hx - 15, hy - 6, hx - 7, hy);
    g.lineBetween(hx + 7, hy, hx + 15, hy - 6);
  } else {
    g.fillStyle(0xffffff, 1);
    g.fillCircle(hx - 10, hy - 2, 7);
    g.fillCircle(hx + 11, hy - 2, 7);
    g.fillStyle(outline, 1);
    g.fillCircle(hx - 8, hy - 2, 4.5);
    g.fillCircle(hx + 13, hy - 2, 4.5);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(hx - 7, hy - 4, 1.6);
    g.fillCircle(hx + 14, hy - 4, 1.6);
  }
  // Nariz y boca
  g.fillStyle(p.inner, 1);
  g.fillTriangle(hx - 4, hy + 9, hx + 4, hy + 9, hx, hy + 13);
  g.lineStyle(2.5, outline, 0.8);
  if (pose === 'punch' || pose === 'fly') {
    g.fillStyle(outline, 1);
    g.fillEllipse(hx, hy + 18, 9, 7);
  } else {
    g.beginPath();
    g.arc(hx - 4, hy + 14, 4, 0.2, Math.PI - 0.2);
    g.strokePath();
    g.beginPath();
    g.arc(hx + 4, hy + 14, 4, 0.2, Math.PI - 0.2);
    g.strokePath();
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
  // Techo
  g.fillStyle(roof, 1);
  g.fillPoints([
    new Phaser.Math.Vector2(0, d), new Phaser.Math.Vector2(d, 0),
    new Phaser.Math.Vector2(w + d, 0), new Phaser.Math.Vector2(w, d),
  ], true);
  // Lateral
  g.fillStyle(side, 1);
  g.fillPoints([
    new Phaser.Math.Vector2(w, d), new Phaser.Math.Vector2(w + d, 0),
    new Phaser.Math.Vector2(w + d, h), new Phaser.Math.Vector2(w, h + d),
  ], true);
  // Frente
  g.fillStyle(wall, 1);
  g.fillRect(0, d, w, h);
  // Ventanas
  g.fillStyle(win, 1);
  for (let y = d + 24; y < h - 30; y += 52) {
    for (let x = 18; x < w - 30; x += 44) g.fillRoundedRect(x, y, 26, 32, 6);
  }
  // Puerta
  g.fillStyle(0x2b1a5a, 0.6);
  g.fillRoundedRect(w / 2 - 18, h + d - 56, 36, 56, { tl: 18, tr: 18, bl: 0, br: 0 });
}

export function generateTextures(scene: Phaser.Scene): void {
  for (const pose of HERO_POSES) {
    make(scene, `akira-${pose}`, HERO_W, HERO_H, (g) => drawFeline(g, AKIRA, pose));
  }

  make(scene, 'shadow', 80, 24, (g) => {
    g.fillStyle(0x000000, 0.28);
    g.fillEllipse(40, 12, 80, 24);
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

  // Muñeco de práctica (robot de cartón)
  make(scene, 'dummy', 80, 110, (g) => {
    g.fillStyle(0x8d6e63, 1);
    g.fillRect(36, 70, 8, 38);
    g.fillStyle(0xffb74d, 1);
    g.fillRoundedRect(10, 24, 60, 54, 12);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(40, 51, 18);
    g.fillStyle(0xff4d6d, 1);
    g.fillCircle(40, 51, 12);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(40, 51, 6);
    g.fillStyle(0xffb74d, 1);
    g.fillRoundedRect(22, 2, 36, 26, 10);
    g.fillStyle(0x2b1a5a, 1);
    g.fillCircle(32, 14, 4);
    g.fillCircle(48, 14, 4);
    g.fillRect(34, 21, 12, 3);
  });

  // Edificios de la ciudad (vista 3/4)
  make(scene, 'building-a', 260, 330, (g) => building(g, 220, 290, 0xff8fab, 0xffc2d1, 0xe0708f, 0xfff3a0));
  make(scene, 'building-b', 220, 270, (g) => building(g, 180, 230, 0x7bdff2, 0xb8f2ff, 0x4fc0d8, 0xffffff));
  make(scene, 'building-c', 300, 380, (g) => building(g, 260, 340, 0xb39ddb, 0xd7c8f5, 0x8f77c4, 0xfff3a0));

  // Baldosa del piso con líneas diagonales a 45°
  make(scene, 'ground', 96, 96, (g) => {
    g.fillStyle(0x9ccc65, 1);
    g.fillRect(0, 0, 96, 96);
    g.lineStyle(3, 0x8bc34a, 1);
    g.lineBetween(0, 96, 96, 0);
    g.lineBetween(-48, 48, 48, -48);
    g.lineBetween(48, 144, 144, 48);
    g.lineStyle(2, 0xaed581, 1);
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
