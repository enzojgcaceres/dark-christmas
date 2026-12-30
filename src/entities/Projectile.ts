import Phaser from 'phaser';
import { Actor } from './Actor';

export type ProjectileKind = 'ray' | 'rock' | 'goo';

// Rayo de energía o asteroide (los tiran los héroes) o baba (la escupe el jefe).
// Viaja a una profundidad (y) y altura (z) fijas.
export class Projectile extends Actor {
  alive = true;
  traveled = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, z: number, readonly vx: number, readonly kind: ProjectileKind, readonly color = 0) {
    super(scene, x, y, kind === 'rock' ? `rock-${color}` : kind, 0.35);
    this.z = z;
    this.sprite.setOrigin(0.5, 0.5);
    if (kind === 'ray') this.sprite.setFlipX(vx < 0);
    this.syncVisual();
  }

  get friendly(): boolean {
    return this.kind !== 'goo';
  }

  update(dt: number): void {
    this.x += this.vx * dt;
    this.traveled += Math.abs(this.vx * dt);
    if (this.kind !== 'ray') this.sprite.angle += 420 * dt * Math.sign(this.vx);
    this.syncVisual();
  }
}
