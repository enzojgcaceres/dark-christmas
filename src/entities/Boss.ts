import Phaser from 'phaser';
import type { DifficultySettings } from '../config';
import type { Hero } from './Hero';
import { playSfx } from '../audio/sfx';

// Lo que el nivel le ofrece a un jefe.
export interface BossWorld {
  heroes: Hero[];
  difficulty: DifficultySettings;
  arenaMin: number;
  arenaMax: number;
  spitGoo(x: number, y: number, vx: number): void;
  onBossHit(hp: number, max: number): void;
  onBossDefeated(): void;
}

// Lo que el nivel necesita de cualquier jefe.
export interface BossActor {
  x: number;
  y: number;
  z: number;
  hp: number;
  readonly maxHp: number;
  state: string;
  readonly alive: boolean;
  readonly sprite: Phaser.GameObjects.Image;
  syncVisual(offsetY?: number): void;
  update(dt: number): void;
  startFight(): void;
  // Le pegó un asteroide. Devuelve true si le sacó vida.
  hit(): boolean;
  // ¿Un proyectil en (x, y, z) lo está tocando?
  hitTest(x: number, y: number, z: number): boolean;
  destroy(): void;
}

// Final de todos los jefes: se achica girando y queda como un bebé que se va en su platillito.
export function babyExit(scene: Phaser.Scene, sprite: Phaser.GameObjects.Image, shadow: Phaser.GameObjects.Image, babyTex: string, onDone: () => void): void {
  scene.tweens.add({
    targets: sprite, scale: 0.1, angle: 360, duration: 700, delay: 300, ease: 'Quad.in',
    onComplete: () => {
      sprite.setTexture(babyTex).setAngle(0);
      shadow.setVisible(false);
      playSfx(scene, 'shrink');
      scene.tweens.add({ targets: sprite, scale: 1, duration: 500, ease: 'Back.out' });
      scene.tweens.add({
        targets: sprite, y: sprite.y - 120, duration: 900, delay: 600, ease: 'Sine.inOut',
        onComplete: () => scene.tweens.add({ targets: sprite, x: sprite.x + 900, y: -200, angle: -15, duration: 1400, ease: 'Quad.in' }),
      });
      onDone();
    },
  });
}
