import Phaser from 'phaser';
import { FONT } from '../config';

// Texto grande, con borde, fácil de leer para chicos.
export function bigText(scene: Phaser.Scene, x: number, y: number, text: string, size = 48, color = '#ffffff'): Phaser.GameObjects.Text {
  return scene.add
    .text(x, y, text, {
      fontFamily: FONT, fontSize: `${size}px`, color, align: 'center',
      stroke: '#2b1a5a', strokeThickness: Math.max(4, size / 7),
    })
    .setOrigin(0.5);
}

// Botón redondeado que se agranda al tocarlo.
export function button(scene: Phaser.Scene, x: number, y: number, w: number, h: number, label: string, color: number, onClick: () => void): Phaser.GameObjects.Container {
  const bg = scene.add.graphics();
  bg.fillStyle(0x2b1a5a, 0.35);
  bg.fillRoundedRect(-w / 2 + 4, -h / 2 + 8, w, h, 24);
  bg.fillStyle(color, 1);
  bg.fillRoundedRect(-w / 2, -h / 2, w, h, 24);
  bg.fillStyle(0xffffff, 0.25);
  bg.fillRoundedRect(-w / 2 + 10, -h / 2 + 6, w - 20, h / 3, 14);
  const txt = bigText(scene, 0, 0, label, 38);
  const c = scene.add.container(x, y, [bg, txt]).setSize(w, h);
  c.setInteractive({ useHandCursor: true });
  c.on('pointerdown', () => {
    scene.tweens.add({ targets: c, scale: 0.92, duration: 70, yoyo: true, onComplete: onClick });
  });
  c.on('pointerover', () => c.setScale(1.05));
  c.on('pointerout', () => c.setScale(1));
  return c;
}

export function skyGradient(scene: Phaser.Scene, w: number, h: number, top = 0x7ec8ff, bottom = 0xd6f0ff): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  g.fillGradientStyle(top, top, bottom, bottom, 1);
  g.fillRect(0, 0, w, h);
  return g;
}
