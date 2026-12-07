import Phaser from 'phaser';
import { Actor } from './Actor';

// Banana o tuerca que viaja por la calle a una profundidad fija.
export class Projectile extends Actor {
  alive = true;
  traveled = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, z: number, readonly vx: number, texture: string, readonly vy = 0) {
    super(scene, x, y, texture, 0.35);
    this.z = z;
    this.sprite.setOrigin(0.5, 0.5);
    this.syncVisual();
  }

  update(dt: number): void {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.traveled += Math.abs(this.vx * dt);
    this.sprite.angle += 720 * dt * Math.sign(this.vx);
    this.syncVisual();
  }
}
