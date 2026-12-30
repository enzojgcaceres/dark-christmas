import Phaser from 'phaser';
import { Actor } from './Actor';

// Algo para agarrar: un asteroide en el piso (para tirarle al jefe).
export class Pickup extends Actor {
  alive = true;

  constructor(scene: Phaser.Scene, x: number, y: number, readonly color: number) {
    super(scene, x, y, `rock-${color}`, 0.5);
    this.sprite.setOrigin(0.5, 1);
    this.syncVisual();
    scene.tweens.add({ targets: this.sprite, scaleY: 1.1, scaleX: 0.94, duration: 400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  // ¿El héroe lo está tocando?
  touches(x: number, y: number, z: number): boolean {
    return Math.abs(x - this.x) < 80 && Math.abs(y - this.y) < 60 && z < 80;
  }
}
