import Phaser from 'phaser';
import { Actor } from './Actor';
import { FONT, GROUND_BOTTOM, GROUND_TOP, type DifficultySettings } from '../config';
import type { Hero } from './Hero';
import type { CrabPose } from '../art/textures';
import { playSfx } from '../audio/sfx';

export interface BossWorld {
  hero: Hero;
  difficulty: DifficultySettings;
  arenaMin: number;
  arenaMax: number;
  throwBolt(x: number, y: number, vx: number): void;
  onBossHit(hp: number, max: number): void;
  onBossDefeated(): void;
}

type State = 'intro' | 'walk' | 'telegraph' | 'charge' | 'dizzy' | 'snapWindup' | 'snap' | 'throw' | 'dead';

// Jefe 1: Cangrejón Chatarra. Embiste de costado; si choca con el borde queda mareado.
export class Crab extends Actor {
  static readonly HALF_W = 170;
  static readonly HALF_D = 40;
  hp: number;
  readonly maxHp: number;
  state: State = 'intro';
  private t = 0;
  private dir = -1;
  private nextThink = 1.5;
  private bang: Phaser.GameObjects.Text;
  private dizzyStars: Phaser.GameObjects.Image[] = [];
  private hitThisCharge = false;

  constructor(scene: Phaser.Scene, private world: BossWorld, x: number, y: number) {
    super(scene, x, y, 'crab-idle', 3.2);
    this.sprite.setScale(1);
    this.hp = this.maxHp = world.difficulty.bossHp;
    this.bang = scene.add
      .text(x, y, '!', { fontFamily: FONT, fontSize: '90px', color: '#ffd23f', stroke: '#2b1a5a', strokeThickness: 12 })
      .setOrigin(0.5, 1)
      .setVisible(false);
    for (let i = 0; i < 4; i++) this.dizzyStars.push(scene.add.image(x, y, 'dizzy-star').setVisible(false).setScale(1.4));
  }

  get alive(): boolean {
    return this.state !== 'dead';
  }

  get vulnerable(): boolean {
    return this.alive && this.state !== 'intro' && this.state !== 'charge';
  }

  private pose(p: CrabPose): void {
    this.sprite.setTexture(`crab-${p}`);
  }

  // Le pegó el héroe. Devuelve true si el golpe contó.
  hit(): boolean {
    if (!this.vulnerable) return false;
    this.hp -= 1;
    this.sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(80, () => this.sprite.active && this.sprite.clearTint());
    this.world.onBossHit(this.hp, this.maxHp);
    if (this.hp <= 0) {
      this.state = 'dead';
      this.bang.setVisible(false);
      this.dizzyStars.forEach((s) => s.setVisible(false));
      this.pose('dizzy');
      this.world.onBossDefeated();
    }
    return true;
  }

  // Termina la presentación y empieza la pelea.
  startFight(): void {
    this.state = 'walk';
    this.nextThink = 1.2;
  }

  update(dt: number): void {
    if (!this.alive) return; // la animación de derrota maneja el dibujo
    if (this.state === 'intro') {
      this.syncVisual();
      return;
    }
    const hero = this.world.hero;
    const d = this.world.difficulty;
    this.t -= dt;
    this.nextThink -= dt;
    let shake = 0;

    switch (this.state) {
      case 'walk': {
        // Camina de costado para ponerse a la altura del héroe, a cierta distancia
        const side = this.x >= hero.x ? 1 : -1;
        const tx = Phaser.Math.Clamp(hero.x + side * 380, this.world.arenaMin + 200, this.world.arenaMax - 200);
        this.x += Phaser.Math.Clamp(tx - this.x, -140 * dt, 140 * dt);
        this.y += Phaser.Math.Clamp(hero.y - this.y, -110 * dt, 110 * dt);
        this.pose('idle');
        this.sprite.setFlipX(false);
        if (this.nextThink <= 0 && !hero.frozen) {
          const close = Math.abs(hero.x - this.x) < 260 && Math.abs(hero.y - this.y) < 70 && hero.z < 120;
          const lowHp = this.hp <= this.maxHp / 2;
          if (close) {
            this.state = 'snapWindup';
            this.t = d.enemyWindup + 0.2;
            this.pose('snap');
            playSfx(this.scene, 'alert');
            this.bang.setVisible(true);
          } else if (lowHp && d.bossThrowsBolts && Math.random() < 0.4) {
            this.state = 'throw';
            this.t = 1.2;
            this.pose('snap');
          } else {
            this.state = 'telegraph';
            this.t = d.enemyWindup + 0.4;
            this.dir = hero.x >= this.x ? 1 : -1;
            this.pose('charge');
            playSfx(this.scene, 'alert');
            this.bang.setVisible(true);
          }
        }
        break;
      }
      case 'telegraph':
        shake = Math.sin(this.scene.time.now / 25) * 6;
        if (this.t <= 0) {
          this.state = 'charge';
          this.hitThisCharge = false;
          this.bang.setVisible(false);
          playSfx(this.scene, 'bossRoar');
        }
        break;
      case 'charge': {
        this.x += this.dir * d.bossChargeSpeed * dt;
        const dx = Math.abs(hero.x - this.x);
        if (!this.hitThisCharge && dx < Crab.HALF_W && Math.abs(hero.y - this.y) < 70 && hero.z < 130) {
          if (hero.takeDamage(this.x)) this.hitThisCharge = true;
        }
        const limit = this.dir > 0 ? this.world.arenaMax - Crab.HALF_W : this.world.arenaMin + Crab.HALF_W;
        if ((this.dir > 0 && this.x >= limit) || (this.dir < 0 && this.x <= limit)) {
          this.x = limit;
          this.state = 'dizzy';
          this.t = 2.8;
          this.pose('dizzy');
          playSfx(this.scene, 'bossCrash');
          this.scene.cameras.main.shake(300, 0.012);
        }
        break;
      }
      case 'dizzy':
        this.dizzyStars.forEach((s, i) => {
          const a = this.scene.time.now / 300 + (i * Math.PI) / 2;
          s.setVisible(true).setPosition(this.x + Math.cos(a) * 80, this.y - 300 + Math.sin(a) * 20).setDepth(this.sprite.depth + 1);
        });
        if (this.t <= 0) {
          this.dizzyStars.forEach((s) => s.setVisible(false));
          this.state = 'walk';
          this.nextThink = 1.4;
        }
        break;
      case 'snapWindup':
        shake = Math.sin(this.scene.time.now / 30) * 4;
        if (this.t <= 0) {
          this.bang.setVisible(false);
          this.state = 'snap';
          this.t = 0.4;
          this.pose('charge');
          playSfx(this.scene, 'hit');
          if (Math.abs(hero.x - this.x) < 290 && Math.abs(hero.y - this.y) < 70 && hero.z < 130) hero.takeDamage(this.x);
        }
        break;
      case 'snap':
        if (this.t <= 0) {
          this.state = 'walk';
          this.nextThink = 1.6;
        }
        break;
      case 'throw':
        if (this.t <= 0.9 && this.t + dt > 0.9) this.boltVolley();
        if (this.t <= 0.3 && this.t + dt > 0.3) this.boltVolley();
        if (this.t <= 0) {
          this.state = 'walk';
          this.nextThink = 1.4;
        }
        break;
    }

    this.y = Phaser.Math.Clamp(this.y, GROUND_TOP + 30, GROUND_BOTTOM - 20);
    this.syncVisual();
    this.sprite.x += shake;
    this.bang.setPosition(this.x, this.y - 310).setDepth(this.sprite.depth + 1);
  }

  private boltVolley(): void {
    const dir = this.world.hero.x >= this.x ? 1 : -1;
    playSfx(this.scene, 'throw');
    this.world.throwBolt(this.x + dir * 120, this.world.hero.y, dir * 300);
  }

  destroy(): void {
    this.bang.destroy();
    this.dizzyStars.forEach((s) => s.destroy());
    super.destroy();
  }
}
