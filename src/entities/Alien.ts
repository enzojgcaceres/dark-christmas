import Phaser from 'phaser';
import { Actor } from './Actor';
import { FONT, GAME_W, GROUND_BOTTOM, GROUND_TOP, type DifficultySettings } from '../config';
import type { Hero } from './Hero';
import type { AlienPose } from '../art/textures';
import { playSfx } from '../audio/sfx';

export type AlienKind = 'walker' | 'ufo' | 'tele';

export interface AlienWorld {
  heroes: Hero[];
  difficulty: DifficultySettings;
  aliens: Alien[];
  door: { x: number; y: number };
  // Intenta robar un asteroide del cañón. Devuelve el tipo robado o -1 si no había.
  stealRock(g: Alien): number;
  // Le sacaron el asteroide robado: vuelve al cañón.
  recoverRock(g: Alien): void;
  onAlienChasedOff(g: Alien): void;
}

type State = 'walk' | 'windup' | 'bonk' | 'knocked' | 'atDoor' | 'escape' | 'flee' | 'boom' | 'gone';

const UFO_Z = 240;

// Extraterrestre malvado: quiere entrar a la nave por la compuerta y robar asteroides.
// El del platillo viene volando alto: para frenarlo hay que volar.
export class Alien extends Actor {
  state: State = 'walk';
  hits = 0;
  carrying = -1;
  facing = -1;
  private t = 0;
  private cooldown = 0;
  private walkT = 0;
  private bang: Phaser.GameObjects.Text;
  private carryImg: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, private world: AlienWorld, readonly kind: AlienKind, x: number, y: number) {
    super(scene, x, y, kind === 'ufo' ? 'ufo-idle' : kind === 'tele' ? 'alient-idle' : 'alien-idle', 0.9);
    if (kind === 'ufo') this.z = UFO_Z;
    this.cooldown = Phaser.Math.FloatBetween(0.5, 1.5);
    this.bang = scene.add
      .text(x, y, '!', { fontFamily: FONT, fontSize: '60px', color: '#ffd23f', stroke: '#2b1a5a', strokeThickness: 10 })
      .setOrigin(0.5, 1)
      .setVisible(false);
    this.carryImg = scene.add.image(x, y, 'rock-0').setVisible(false).setScale(0.8);
    this.syncVisual();
  }

  // Sigue en juego (no se escapó ni explotó)
  get active(): boolean {
    return this.state !== 'flee' && this.state !== 'boom' && this.state !== 'gone';
  }

  private get prefix(): string {
    return this.kind === 'ufo' ? 'ufo' : this.kind === 'tele' ? 'alient' : 'alien';
  }

  private pose(p: AlienPose): void {
    this.sprite.setTexture(`${this.prefix}-${p}`);
  }

  // Le pegó un rayo.
  hitByRay(dir: number): void {
    if (!this.active) return;
    this.hits += 1;
    this.bang.setVisible(false);
    this.sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(90, () => this.sprite.active && this.sprite.clearTint());
    if (this.carrying >= 0) {
      this.world.recoverRock(this);
      this.carrying = -1;
    }
    if (this.hits >= this.world.difficulty.alienHits) {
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
    this.world.onAlienChasedOff(this);
    this.scene.tweens.add({
      targets: this, x: GAME_W + 200, z: this.z + 80, duration: 900, ease: 'Quad.in',
      onUpdate: () => this.syncVisual(),
      onComplete: () => this.remove(),
    });
    this.scene.tweens.add({ targets: this.sprite, angle: 720, duration: 900 });
  }

  // Le cae un asteroide del cañón: explota y desaparece.
  explode(): void {
    if (this.state === 'gone') return;
    this.scene.tweens.killTweensOf(this);
    this.scene.tweens.killTweensOf(this.sprite);
    this.state = 'boom';
    this.bang.setVisible(false);
    this.carryImg.setVisible(false);
    this.carrying = -1;
    this.sprite.setTexture(`${this.prefix}-hurt`).setTintFill(0xffffff);
    this.scene.tweens.add({
      targets: this.sprite, scale: 1.4, alpha: 0, angle: 30, duration: 260, ease: 'Quad.out',
      onComplete: () => this.remove(),
    });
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
        // ¿Hay un héroe en el camino? Le avisa y le pega.
        const blocker = this.kind !== 'ufo' ? this.world.heroes.find((h) => {
          const dx = (h.x - this.x) * this.facing;
          return dx > 0 && dx < 140 && Math.abs(h.y - this.y) < 50 && h.z < 100 && !h.dizzy && !h.frozen;
        }) : undefined;
        if (blocker && this.cooldown <= 0) {
          this.state = 'windup';
          this.t = d.alienWindup;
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
        this.x += (dx / len) * d.alienSpeed * dt;
        this.y += (dy / len) * d.alienSpeed * dt;
        if (this.kind === 'ufo') {
          // Baja en picada cuando llega cerca de la puerta
          const near = Math.abs(dx) < 220;
          this.z += ((near ? 0 : UFO_Z) - this.z) * Math.min(1, dt * 2);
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
        // Golpea la compuerta y se lleva un asteroide (si hay)
        if (this.t <= 0) {
          this.carrying = this.world.stealRock(this);
          if (this.carrying >= 0) playSfx(this.scene, 'steal');
          this.state = 'escape';
          if (this.kind === 'ufo') this.z = 10;
        }
        break;
      case 'escape':
        this.facing = 1;
        this.x += d.alienSpeed * 1.2 * dt;
        if (this.kind === 'ufo') this.z += (UFO_Z - this.z) * Math.min(1, dt * 2);
        else {
          this.walkT += dt;
          this.pose(this.carrying >= 0 ? 'carry' : Math.floor(this.walkT * 6) % 2 === 0 ? 'walk' : 'idle');
        }
        if (this.x > GAME_W + 120) this.remove();
        break;
    }
    if (!this.active) return;

    // No se amontonan
    for (const o of this.world.aliens) {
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
    this.syncVisual(this.kind === 'ufo' ? Math.sin(this.scene.time.now / 180) * 8 : 0);
    if (this.state === 'atDoor') this.sprite.x += Math.sin(this.scene.time.now / 40) * 4;
    this.bang.setPosition(this.sprite.x, this.sprite.y - 210).setDepth(this.sprite.depth + 1);
    this.carryImg.setVisible(this.carrying >= 0);
    if (this.carrying >= 0) this.carryImg.setTexture(`rock-${this.carrying}`).setPosition(this.sprite.x, this.sprite.y - 200).setDepth(this.sprite.depth + 1);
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
