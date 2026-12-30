import Phaser from 'phaser';
import { Actor } from './Actor';

export type ProjectileKind = 'ray' | 'rock' | 'goo';

// Cómo se ve el disparo de un héroe (Akira: katanas, Luka: bengalas). El efecto es el del rayo.
export interface ShotLook {
  texture: string;
  spin?: boolean;
  trail?: string; // textura de partículas que deja atrás
}

// Rayo de energía (o la katana de Akira, la bengala de Luka) o asteroide (los tiran los héroes) o baba (la escupe el jefe).
// Viaja a una profundidad (y) y altura (z) fijas.
export class Projectile extends Actor {
  alive = true;
  traveled = 0;
  private spins: boolean;
  private trail?: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor(scene: Phaser.Scene, x: number, y: number, z: number, readonly vx: number, readonly kind: ProjectileKind, readonly color = 0, look?: ShotLook) {
    super(scene, x, y, look?.texture ?? (kind === 'rock' ? `rock-${color}` : kind), 0.35);
    this.spins = kind !== 'ray' || !!look?.spin;
    if (look?.trail) {
      // Estela de chispas (la bengala de Luka)
      this.trail = scene.add.particles(0, 0, look.trail, {
        follow: this.sprite, lifespan: 320, speed: { min: 20, max: 90 }, scale: { start: 0.7, end: 0 },
        blendMode: 'ADD', frequency: 25,
      });
    }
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
    if (this.spins) this.sprite.angle += (this.kind === 'ray' ? 1100 : 420) * dt * Math.sign(this.vx);
    this.syncVisual();
    this.trail?.setDepth(this.sprite.depth - 1);
  }

  destroy(): void {
    this.trail?.stop();
    const t = this.trail;
    if (t) this.scene.time.delayedCall(400, () => t.destroy());
    super.destroy();
  }
}
