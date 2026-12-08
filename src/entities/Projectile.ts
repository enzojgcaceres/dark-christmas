import Phaser from 'phaser';
import { Actor } from './Actor';

export type ProjectileKind = 'snowball' | 'gift' | 'seed';

// Bola de nieve o regalo (los tiran los duendes) o semilla (la escupe el jefe).
// Viaja a una profundidad (y) y altura (z) fijas.
export class Projectile extends Actor {
  alive = true;
  traveled = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, z: number, readonly vx: number, readonly kind: ProjectileKind, readonly color = 0) {
    super(scene, x, y, kind === 'gift' ? `gift-${color}` : kind, 0.35);
    this.z = z;
    this.sprite.setOrigin(0.5, 0.5);
    if (kind === 'gift') this.sprite.setScale(0.9);
    this.syncVisual();
  }

  get friendly(): boolean {
    return this.kind !== 'seed';
  }

  update(dt: number): void {
    this.x += this.vx * dt;
    this.traveled += Math.abs(this.vx * dt);
    this.sprite.angle += (this.kind === 'snowball' ? 360 : 540) * dt * Math.sign(this.vx);
    this.syncVisual();
  }
}
