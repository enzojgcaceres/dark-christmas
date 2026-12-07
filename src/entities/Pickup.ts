import Phaser from 'phaser';
import { Actor } from './Actor';

// Estrella o corazón para juntar. Puede estar en el piso o flotando en el aire (z).
export class Pickup extends Actor {
  alive = true;

  constructor(scene: Phaser.Scene, x: number, y: number, z: number, readonly kind: 'star' | 'heart') {
    super(scene, x, y, kind === 'star' ? 'star' : 'heart', 0.3);
    this.z = z;
    this.sprite.setOrigin(0.5, 0.5).setScale(kind === 'star' ? 1.5 : 1.1);
    this.syncVisual(-20);
    scene.tweens.add({ targets: this.sprite, scale: this.sprite.scale * 1.2, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  // ¿El héroe la está tocando? (cerca en avance, profundidad y altura)
  touches(x: number, y: number, z: number): boolean {
    return Math.abs(x - this.x) < 70 && Math.abs(y - this.y) < 60 && Math.abs(z - this.z) < 90;
  }
}
