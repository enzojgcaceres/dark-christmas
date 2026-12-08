import Phaser from 'phaser';
import { Actor } from './Actor';
import { FONT, GAME_W, GROUND_BOTTOM, GROUND_TOP, type DifficultySettings } from '../config';
import type { Hero } from './Hero';
import type { GnomePose } from '../art/textures';
import { playSfx } from '../audio/sfx';

export type GnomeKind = 'walker' | 'broom';

export interface GnomeWorld {
  heroes: Hero[];
  difficulty: DifficultySettings;
  gnomes: Gnome[];
  door: { x: number; y: number };
  // Intenta robar un regalo de la bolsa. Devuelve el color robado o -1 si no había.
  stealGift(g: Gnome): number;
  // Le sacaron el regalo robado: vuelve a la bolsa.
  recoverGift(g: Gnome): void;
  onGnomeChasedOff(g: Gnome): void;
}

type State = 'walk' | 'windup' | 'bonk' | 'knocked' | 'atDoor' | 'escape' | 'flee' | 'snowman' | 'gone';

const BROOM_Z = 240;

// Gnomo malo de Halloween: quiere entrar a la casa de Papá Noel y robar regalos.
// El de escoba viene volando alto: para frenarlo hay que volar.
export class Gnome extends Actor {
  state: State = 'walk';
  hits = 0;
  carrying = -1;
  facing = -1;
  private t = 0;
  private cooldown = 0;
  private walkT = 0;
  private bang: Phaser.GameObjects.Text;
  private carryImg: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, private world: GnomeWorld, readonly kind: GnomeKind, x: number, y: number) {
    super(scene, x, y, kind === 'broom' ? 'gnomeb-broom' : 'gnome-idle', 0.9);
    if (kind === 'broom') this.z = BROOM_Z;
    this.cooldown = Phaser.Math.FloatBetween(0.5, 1.5);
    this.bang = scene.add
      .text(x, y, '!', { fontFamily: FONT, fontSize: '60px', color: '#ffd23f', stroke: '#2b1a5a', strokeThickness: 10 })
      .setOrigin(0.5, 1)
      .setVisible(false);
    this.carryImg = scene.add.image(x, y, 'gift-0').setVisible(false).setScale(0.8);
    this.syncVisual();
  }

  // Sigue en juego (no se escapó ni es muñeco de nieve)
  get active(): boolean {
    return this.state !== 'flee' && this.state !== 'snowman' && this.state !== 'gone';
  }

  private get prefix(): string {
    return this.kind === 'broom' ? 'gnomeb' : 'gnome';
  }

  private pose(p: GnomePose): void {
    this.sprite.setTexture(`${this.prefix}-${p}`);
  }

  // Le pegó una bola de nieve.
  hitBySnowball(dir: number): void {
    if (!this.active) return;
    this.hits += 1;
    this.bang.setVisible(false);
    this.sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(90, () => this.sprite.active && this.sprite.clearTint());
    if (this.carrying >= 0) {
      this.world.recoverGift(this);
      this.carrying = -1;
    }
    if (this.hits >= this.world.difficulty.gnomeHits) {
      this.flee();
      return;
    }
    this.state = 'knocked';
    this.t = 0.6;
    this.x += dir * 40;
    this.pose('hurt');
  }

  private flee(): void {
    this.state = 'flee';
    this.pose('hurt');
    playSfx(this.scene, 'enemyDown');
    this.world.onGnomeChasedOff(this);
    this.scene.tweens.add({
      targets: this, x: GAME_W + 200, z: this.z + 80, duration: 900, ease: 'Quad.in',
      onUpdate: () => this.syncVisual(),
      onComplete: () => this.remove(),
    });
    this.scene.tweens.add({ targets: this.sprite, angle: 720, duration: 900 });
  }

  // La magia de Papá Noel lo convierte en muñeco de nieve.
  toSnowman(): void {
    if (this.state === 'gone') return;
    this.scene.tweens.killTweensOf(this);
    this.scene.tweens.killTweensOf(this.sprite);
    this.state = 'snowman';
    this.bang.setVisible(false);
    this.carryImg.setVisible(false);
    this.carrying = -1;
    this.sprite.setAngle(0).setAlpha(1).clearTint();
    this.sprite.setTexture(this.kind === 'broom' ? 'snowmanb' : 'snowman');
    this.sprite.setFlipX(false);
    this.scene.tweens.add({ targets: this, z: 0, duration: 400, ease: 'Bounce.out', onUpdate: () => this.syncVisual() });
    this.sprite.setScale(0.2);
    this.scene.tweens.add({ targets: this.sprite, scale: 1, duration: 500, ease: 'Back.out' });
    this.syncVisual();
  }

  update(dt: number): void {
    if (!this.active) return;
    const d = this.world.difficulty;
    const door = this.world.door;
    this.t -= dt;
    this.cooldown -= dt;

    switch (this.state) {
      case 'knocked':
        if (this.t <= 0) this.state = this.carrying >= 0 ? 'escape' : 'walk';
        break;
      case 'walk': {
        this.facing = door.x < this.x ? -1 : 1;
        // ¿Hay un duende en el camino? Le avisa y le pega.
        const blocker = this.kind === 'walker' ? this.world.heroes.find((h) => {
          const dx = (h.x - this.x) * this.facing;
          return dx > 0 && dx < 140 && Math.abs(h.y - this.y) < 50 && h.z < 100 && !h.dizzy && !h.frozen;
        }) : undefined;
        if (blocker && this.cooldown <= 0) {
          this.state = 'windup';
          this.t = d.gnomeWindup;
          this.pose('windup');
          this.bang.setVisible(true);
          playSfx(this.scene, 'alert');
          break;
        }
        if (blocker) {
          this.pose('idle');
          break;
        }
        const dx = door.x - this.x;
        const dy = door.y - this.y;
        const len = Math.hypot(dx, dy);
        if (len < 20) {
          this.state = 'atDoor';
          this.t = 0.8;
          break;
        }
        this.x += (dx / len) * d.gnomeSpeed * dt;
        this.y += (dy / len) * d.gnomeSpeed * dt;
        if (this.kind === 'broom') {
          // Baja en picada cuando llega cerca de la puerta
          const near = Math.abs(dx) < 220;
          this.z += ((near ? 0 : BROOM_Z) - this.z) * Math.min(1, dt * 2);
        } else {
          this.walkT += dt;
          this.pose(Math.floor(this.walkT * 6) % 2 === 0 ? 'walk' : 'idle');
        }
        break;
      }
      case 'windup':
        if (this.t <= 0) {
          this.bang.setVisible(false);
          this.state = 'bonk';
          this.t = 0.35;
          this.pose('bonk');
          for (const h of this.world.heroes) {
            const dx = (h.x - this.x) * this.facing;
            if (dx > -10 && dx < 170 && Math.abs(h.y - this.y) < 55 && h.z < 100) h.stun(this.x);
          }
        }
        break;
      case 'bonk':
        if (this.t <= 0) {
          this.state = 'walk';
          this.cooldown = 1.8;
        }
        break;
      case 'atDoor':
        // Golpea la puerta y se lleva un regalo (si hay)
        if (this.t <= 0) {
          this.carrying = this.world.stealGift(this);
          if (this.carrying >= 0) playSfx(this.scene, 'steal');
          this.state = 'escape';
          if (this.kind === 'broom') this.z = 10;
        }
        break;
      case 'escape':
        this.facing = 1;
        this.x += d.gnomeSpeed * 1.2 * dt;
        if (this.kind === 'broom') this.z += (BROOM_Z - this.z) * Math.min(1, dt * 2);
        else {
          this.walkT += dt;
          this.pose(this.carrying >= 0 ? 'carry' : Math.floor(this.walkT * 6) % 2 === 0 ? 'walk' : 'idle');
        }
        if (this.x > GAME_W + 120) this.remove();
        break;
    }
    if (!this.active) return;

    // No se amontonan
    for (const o of this.world.gnomes) {
      if (o === this || !o.active || o.kind !== this.kind) continue;
      const dx = this.x - o.x;
      const dy = this.y - o.y;
      if (Math.abs(dx) < 60 && Math.abs(dy) < 30) {
        this.y += (dy >= 0 ? 1 : -1) * 1.5;
        this.x += (dx >= 0 ? 1 : -1) * 0.8;
      }
    }
    this.y = Phaser.Math.Clamp(this.y, GROUND_TOP + 14, GROUND_BOTTOM - 10);
    this.sprite.setFlipX(this.facing < 0);
    this.syncVisual(this.kind === 'broom' ? Math.sin(this.scene.time.now / 180) * 8 : 0);
    if (this.state === 'atDoor') this.sprite.x += Math.sin(this.scene.time.now / 40) * 4;
    this.bang.setPosition(this.sprite.x, this.sprite.y - 210).setDepth(this.sprite.depth + 1);
    this.carryImg.setVisible(this.carrying >= 0);
    if (this.carrying >= 0) this.carryImg.setTexture(`gift-${this.carrying}`).setPosition(this.sprite.x, this.sprite.y - 200).setDepth(this.sprite.depth + 1);
  }

  private remove(): void {
    this.state = 'gone';
    this.destroy();
  }

  destroy(): void {
    this.bang.destroy();
    this.carryImg.destroy();
    super.destroy();
  }
}
