import Phaser from 'phaser';
import { Actor } from './Actor';

// Algo para agarrar: un regalo en el piso (para tirarle al jefe).
export class Pickup extends Actor {
  alive = true;

  constructor(scene: Phaser.Scene, x: number, y: number, readonly color: number) {
    super(scene, x, y, `gift-${color}`, 0.5);
    this.sprite.setOrigin(0.5, 1);
    this.syncVisual();
    scene.tweens.add({ targets: this.sprite, scaleY: 1.12, scaleX: 0.92, duration: 400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  // ¿El duende lo está tocando?
  touches(x: number, y: number, z: number): boolean {
    return Math.abs(x - this.x) < 80 && Math.abs(y - this.y) < 60 && z < 80;
  }
}
