import Phaser from 'phaser';
import { Actor } from './Actor';
import { FONT, GROUND_BOTTOM, GROUND_TOP, type DifficultySettings } from '../config';
import type { Hero } from './Hero';
import type { MonkeyPose } from '../art/textures';
import { playSfx } from '../audio/sfx';

export type MonkeyKind = 'pegador' | 'bananero';

export interface MonkeyWorld {
  hero: Hero;
  difficulty: DifficultySettings;
  monkeys: Monkey[];
  // Turnos de ataque: así nunca pegan todos juntos.
  requestToken(m: Monkey): boolean;
  releaseToken(m: Monkey): void;
  throwBanana(m: Monkey): void;
}

type State = 'approach' | 'windup' | 'attack' | 'recover' | 'hurt' | 'dead';

// Monito de Decimogorgon. El Pegador se acerca y pega; el Bananero tira bananas de lejos.
// Siempre avisa con un "!" antes de atacar.
export class Monkey extends Actor {
  hp: number;
  state: State = 'approach';
  facing = -1;
  hasToken = false;
  private t = 0;
  private cooldown = 0;
  private walkT = 0;
  private side = 1;
  private hoverY = 0;
  private bang: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, private world: MonkeyWorld, readonly kind: MonkeyKind, x: number, y: number) {
    super(scene, x, y, kind === 'pegador' ? 'monkey-idle' : 'monkeyb-idle', 1);
    this.hp = world.difficulty.enemyHp;
    this.cooldown = Phaser.Math.FloatBetween(0.3, 1.2);
    this.hoverY = Phaser.Math.Between(-60, 60);
    this.bang = scene.add
      .text(x, y, '!', { fontFamily: FONT, fontSize: '64px', color: '#ffd23f', stroke: '#2b1a5a', strokeThickness: 10 })
      .setOrigin(0.5, 1)
      .setVisible(false);
  }

  get alive(): boolean {
    return this.state !== 'dead';
  }

  private get prefix(): string {
    return this.kind === 'pegador' ? 'monkey' : 'monkeyb';
  }

  private setPose(p: MonkeyPose): void {
    this.sprite.setTexture(`${this.prefix}-${p}`);
  }

  // Le pegó el héroe. Devuelve true si quedó fuera de combate.
  hit(dir: number): boolean {
    if (!this.alive) return false;
    this.hp -= 1;
    this.release();
    this.bang.setVisible(false);
    this.sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(80, () => this.sprite.active && this.sprite.clearTint());
    if (this.hp <= 0) {
      this.state = 'dead';
      this.setPose('hurt');
      this.scene.tweens.add({
        targets: this, x: this.x + dir * 260, z: 140, duration: 380, ease: 'Quad.out',
        onUpdate: () => this.syncVisual(),
      });
      this.scene.tweens.add({ targets: this.sprite, angle: dir * 540, alpha: 0, duration: 600, delay: 150, onComplete: () => this.destroy() });
      return true;
    }
    this.state = 'hurt';
    this.t = 0.4;
    this.x += dir * 50;
    this.setPose('hurt');
    return false;
  }

  private release(): void {
    if (this.hasToken) this.world.releaseToken(this);
    this.hasToken = false;
  }

  update(dt: number): void {
    if (!this.alive) return;
    const hero = this.world.hero;
    const d = this.world.difficulty;
    this.t -= dt;
    this.cooldown -= dt;

    if (this.state === 'hurt') {
      if (this.t <= 0) {
        this.state = 'approach';
        this.cooldown = d.enemyCooldown * 0.5;
      }
      this.finish();
      return;
    }

    this.facing = hero.x >= this.x ? 1 : -1;
    if (this.state === 'approach') {
      this.side = this.x >= hero.x ? 1 : -1;
      const wantsTurn = this.cooldown <= 0 && !hero.frozen && hero.z < 180;
      if (wantsTurn && !this.hasToken) this.hasToken = this.world.requestToken(this);
      const dist = this.kind === 'pegador' ? (this.hasToken ? 115 : 280) : 400;
      const tx = hero.x + this.side * dist;
      const ty = Phaser.Math.Clamp(hero.y + (this.hasToken ? 0 : this.hoverY), GROUND_TOP + 14, GROUND_BOTTOM - 10);
      const dx = tx - this.x;
      const dy = ty - this.y;
      const len = Math.hypot(dx, dy);
      const moving = len > 12;
      if (moving) {
        const sp = d.enemySpeed * (this.hasToken ? 1.1 : 0.8);
        this.x += (dx / len) * sp * dt;
        this.y += (dy / len) * sp * 0.7 * dt;
        this.walkT += dt;
        this.setPose(Math.floor(this.walkT * 6) % 2 === 0 ? 'walk' : 'idle');
      } else {
        this.setPose('idle');
      }
      const lined = Math.abs(dx) < 30 && Math.abs(hero.y - this.y) < 26;
      if (this.hasToken && lined && hero.z < 110) {
        this.state = 'windup';
        this.t = d.enemyWindup;
        this.setPose(this.kind === 'pegador' ? 'windup' : 'throw');
        this.bang.setVisible(true);
        playSfx(this.scene, 'alert');
      }
    } else if (this.state === 'windup') {
      if (this.t <= 0) {
        this.bang.setVisible(false);
        this.state = 'attack';
        this.t = 0.3;
        if (this.kind === 'pegador') {
          this.setPose('punch');
          const dx = (hero.x - this.x) * this.facing;
          if (dx > -10 && dx < 170 && Math.abs(hero.y - this.y) < 55 && hero.z < 100) hero.takeDamage(this.x);
        } else {
          this.setPose('idle');
          this.world.throwBanana(this);
        }
      }
    } else if (this.state === 'attack') {
      if (this.t <= 0) {
        this.state = 'approach';
        this.cooldown = d.enemyCooldown * Phaser.Math.FloatBetween(0.8, 1.3);
        this.release();
      }
    }
    this.finish();
  }

  private finish(): void {
    // No se amontonan unos arriba de otros
    for (const o of this.world.monkeys) {
      if (o === this || !o.alive) continue;
      const dx = this.x - o.x;
      const dy = this.y - o.y;
      if (Math.abs(dx) < 70 && Math.abs(dy) < 34) {
        this.x += (dx >= 0 ? 1 : -1) * 2;
        this.y += (dy >= 0 ? 1 : -1) * 1;
      }
    }
    this.y = Phaser.Math.Clamp(this.y, GROUND_TOP + 14, GROUND_BOTTOM - 10);
    this.sprite.setFlipX(this.facing < 0);
    this.syncVisual();
    // Tiembla un poquito mientras avisa
    if (this.state === 'windup') this.sprite.x += Math.sin(this.scene.time.now / 30) * 4;
    this.bang.setPosition(this.x, this.y - 200).setDepth(this.sprite.depth + 1);
  }

  destroy(): void {
    this.release();
    this.bang.destroy();
    super.destroy();
  }
}
