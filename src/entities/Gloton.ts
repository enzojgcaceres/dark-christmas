import Phaser from 'phaser';
import { Actor } from './Actor';
import { FONT, GROUND_BOTTOM, GROUND_TOP, type DifficultySettings } from '../config';
import type { Hero } from './Hero';
import type { BossPose } from '../art/textures';
import { playSfx } from '../audio/sfx';

export interface BossWorld {
  heroes: Hero[];
  difficulty: DifficultySettings;
  arenaMin: number;
  arenaMax: number;
  spitGoo(x: number, y: number, vx: number): void;
  onBossHit(hp: number, max: number): void;
  onBossDefeated(): void;
}

type State = 'intro' | 'walk' | 'telegraph' | 'roll' | 'dizzy' | 'spit' | 'baby';

// Jefe 1: Glotón Galáctico. Se hace bola y rueda para aplastar héroes; si choca con el borde
// queda mareado. Se le gana tirándole asteroides; al final queda como un bebé en su platillito.
export class Gloton extends Actor {
  static readonly HALF_W = 150;
  static readonly HALF_D = 60;
  static readonly HEIGHT = 340;
  hp: number;
  readonly maxHp: number;
  state: State = 'intro';
  private t = 0;
  private dir = -1;
  private nextThink = 1.5;
  private bang: Phaser.GameObjects.Text;
  private dizzyStars: Phaser.GameObjects.Image[] = [];
  private hitThisRoll = new Set<Hero>();

  constructor(scene: Phaser.Scene, private world: BossWorld, x: number, y: number) {
    super(scene, x, y, 'boss1-idle', 3.4);
    this.hp = this.maxHp = world.difficulty.bossHp;
    this.bang = scene.add
      .text(x, y, '!', { fontFamily: FONT, fontSize: '90px', color: '#ffd23f', stroke: '#2b1a5a', strokeThickness: 12 })
      .setOrigin(0.5, 1)
      .setVisible(false);
    for (let i = 0; i < 4; i++) this.dizzyStars.push(scene.add.image(x, y, 'dizzy-star').setVisible(false).setScale(1.4));
  }

  get alive(): boolean {
    return this.state !== 'baby';
  }

  get vulnerable(): boolean {
    return this.alive && this.state !== 'intro' && this.state !== 'roll';
  }

  private pose(p: BossPose): void {
    this.sprite.setTexture(`boss1-${p}`);
  }

  private target(): Hero {
    // El héroe más cercano que no esté congelado
    const hs = this.world.heroes.filter((h) => !h.frozen);
    return (hs.length ? hs : this.world.heroes).reduce((a, b) => (Math.abs(b.x - this.x) < Math.abs(a.x - this.x) ? b : a));
  }

  // Le pegó un asteroide. Devuelve true si contó.
  hit(): boolean {
    if (!this.vulnerable) return false;
    this.hp -= 1;
    this.sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(80, () => this.sprite.active && this.sprite.clearTint());
    this.scene.tweens.add({ targets: this.sprite, scaleX: 1.08, scaleY: 0.92, duration: 80, yoyo: true });
    this.world.onBossHit(this.hp, this.maxHp);
    if (this.hp <= 0) this.becomeBaby();
    return true;
  }

  private becomeBaby(): void {
    this.state = 'baby';
    this.bang.setVisible(false);
    this.dizzyStars.forEach((s) => s.setVisible(false));
    this.pose('dizzy');
    this.sprite.setAngle(0);
    this.syncVisual();
    // Se achica girando y queda como un extraterrestre bebé que se va en su platillito
    this.scene.tweens.add({
      targets: this.sprite, scale: 0.1, angle: 360, duration: 700, delay: 300, ease: 'Quad.in',
      onComplete: () => {
        this.sprite.setTexture('boss1-baby').setAngle(0);
        this.shadow.setVisible(false);
        playSfx(this.scene, 'shrink');
        this.scene.tweens.add({ targets: this.sprite, scale: 1, duration: 500, ease: 'Back.out' });
        this.scene.tweens.add({
          targets: this.sprite, y: this.sprite.y - 120, duration: 900, delay: 600, ease: 'Sine.inOut',
          onComplete: () => this.scene.tweens.add({ targets: this.sprite, x: this.sprite.x + 900, y: -200, angle: -15, duration: 1400, ease: 'Quad.in' }),
        });
        this.world.onBossDefeated();
      },
    });
  }

  startFight(): void {
    this.state = 'walk';
    this.nextThink = 1.2;
  }

  update(dt: number): void {
    if (this.state === 'baby') return;
    if (this.state === 'intro') {
      this.syncVisual();
      return;
    }
    const hero = this.target();
    const d = this.world.difficulty;
    this.t -= dt;
    this.nextThink -= dt;
    let shake = 0;

    switch (this.state) {
      case 'walk': {
        const side = this.x >= hero.x ? 1 : -1;
        const tx = Phaser.Math.Clamp(hero.x + side * 400, this.world.arenaMin + 180, this.world.arenaMax - 180);
        this.x += Phaser.Math.Clamp(tx - this.x, -120 * dt, 120 * dt);
        this.y += Phaser.Math.Clamp(hero.y - this.y, -100 * dt, 100 * dt);
        this.pose('idle');
        this.sprite.setAngle(Math.sin(this.scene.time.now / 150) * 4);
        if (this.nextThink <= 0 && !hero.frozen) {
          const lowHp = this.hp <= this.maxHp / 2;
          if (lowHp && d.bossSpits && Math.random() < 0.45) {
            this.state = 'spit';
            this.t = 1.3;
            this.pose('spit');
          } else {
            this.state = 'telegraph';
            this.t = d.alienWindup + 0.5;
            this.dir = hero.x >= this.x ? 1 : -1;
            this.pose('angry');
            playSfx(this.scene, 'alert');
            this.bang.setVisible(true);
          }
        }
        break;
      }
      case 'telegraph':
        shake = Math.sin(this.scene.time.now / 25) * 6;
        if (this.t <= 0) {
          this.state = 'roll';
          this.hitThisRoll.clear();
          this.bang.setVisible(false);
          this.pose('roll');
          playSfx(this.scene, 'bossRoar');
        }
        break;
      case 'roll': {
        this.x += this.dir * d.bossRollSpeed * dt;
        this.sprite.angle += this.dir * 400 * dt;
        for (const h of this.world.heroes) {
          if (this.hitThisRoll.has(h)) continue;
          if (Math.abs(h.x - this.x) < Gloton.HALF_W && Math.abs(h.y - this.y) < 70 && h.z < 200) {
            if (h.stun(this.x)) this.hitThisRoll.add(h);
          }
        }
        const limit = this.dir > 0 ? this.world.arenaMax - Gloton.HALF_W : this.world.arenaMin + Gloton.HALF_W;
        if ((this.dir > 0 && this.x >= limit) || (this.dir < 0 && this.x <= limit)) {
          this.x = limit;
          this.state = 'dizzy';
          this.t = 3;
          this.pose('dizzy');
          this.sprite.setAngle(0);
          playSfx(this.scene, 'bossCrash');
          this.scene.cameras.main.shake(300, 0.012);
        }
        break;
      }
      case 'dizzy':
        this.dizzyStars.forEach((s, i) => {
          const a = this.scene.time.now / 300 + (i * Math.PI) / 2;
          s.setVisible(true).setPosition(this.x + Math.cos(a) * 90, this.y - 380 + Math.sin(a) * 20).setDepth(this.sprite.depth + 1);
        });
        if (this.t <= 0) {
          this.dizzyStars.forEach((s) => s.setVisible(false));
          this.state = 'walk';
          this.nextThink = 1.4;
        }
        break;
      case 'spit':
        if (this.t <= 1.0 && this.t + dt > 1.0) this.spit(hero);
        if (this.t <= 0.4 && this.t + dt > 0.4) this.spit(hero);
        if (this.t <= 0) {
          this.state = 'walk';
          this.nextThink = 1.4;
        }
        break;
    }

    this.y = Phaser.Math.Clamp(this.y, GROUND_TOP + 30, GROUND_BOTTOM - 20);
    this.syncVisual();
    this.sprite.x += shake;
    this.bang.setPosition(this.x + 190, this.y - 260).setDepth(this.sprite.depth + 1);
  }

  private spit(hero: Hero): void {
    const dir = hero.x >= this.x ? 1 : -1;
    playSfx(this.scene, 'throw');
    this.world.spitGoo(this.x + dir * 120, hero.y, dir * 320);
  }

  destroy(): void {
    this.bang.destroy();
    this.dizzyStars.forEach((s) => s.destroy());
    super.destroy();
  }
}
