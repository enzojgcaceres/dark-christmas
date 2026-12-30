import Phaser from 'phaser';
import { Actor } from './Actor';
import { GROUND_BOTTOM, GROUND_TOP } from '../config';
import type { Hero } from './Hero';
import type { MedusaPose } from '../art/textures';
import { playSfx } from '../audio/sfx';
import { babyExit, type BossActor, type BossWorld } from './Boss';

type State = 'intro' | 'float' | 'telegraph' | 'zap' | 'rest' | 'rise' | 'baby';

// Círculo del piso donde va a caer un latigazo
interface ZapMark {
  x: number;
  y: number;
  img: Phaser.GameObjects.Image;
}

// Jefe 2: Medusón Eléctrico. Flota alto: para pegarle hay que volar. Cada tanto marca
// círculos en el piso, baja y da latigazos eléctricos; después se queda abajo un rato
// y ahí se le puede pegar desde el piso. Volando se esquivan los latigazos.
export class Medusa extends Actor implements BossActor {
  static readonly SCALE = 0.7; // el dibujo es grande: así entra en pantalla cuando flota
  static readonly HALF_W = 110;
  static readonly HALF_D = 90;
  // franja de alto que ocupa el cuerpo (sobre su z): tentáculos de abajo a la campana
  static readonly BODY_FROM = 60;
  static readonly BODY_TO = 290;
  static readonly MIN_Y = GROUND_TOP + 150;
  static readonly ZAP_RX = 95;
  static readonly ZAP_RY = 42;
  hp: number;
  readonly maxHp: number;
  state: State = 'intro';
  marks: ZapMark[] = [];
  private t = 0;
  private bolts: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, private world: BossWorld, x: number, y: number) {
    super(scene, x, y, 'boss2-idle', 3);
    this.hp = this.maxHp = world.difficulty.bossHp;
    this.bolts = scene.add.graphics().setDepth(3300);
    this.sprite.setScale(Medusa.SCALE);
  }

  get alive(): boolean {
    return this.state !== 'baby';
  }

  get highZ(): number {
    return this.world.difficulty.medusaHighZ;
  }

  private pose(p: MedusaPose): void {
    this.sprite.setTexture(`boss2-${p}`);
  }

  private target(): Hero {
    const hs = this.world.heroes.filter((h) => !h.frozen);
    return (hs.length ? hs : this.world.heroes).reduce((a, b) => (Math.abs(b.x - this.x) < Math.abs(a.x - this.x) ? b : a));
  }

  hitTest(x: number, y: number, z: number): boolean {
    return this.alive && this.state !== 'intro'
      && Math.abs(x - this.x) < Medusa.HALF_W && Math.abs(y - this.y) < Medusa.HALF_D
      && z > this.z + Medusa.BODY_FROM && z < this.z + Medusa.BODY_TO;
  }

  hit(): boolean {
    if (!this.alive || this.state === 'intro') return false;
    this.hp -= 1;
    this.sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(80, () => this.sprite.active && this.sprite.clearTint());
    this.scene.tweens.add({ targets: this.sprite, scaleX: Medusa.SCALE * 1.08, scaleY: Medusa.SCALE * 0.92, duration: 80, yoyo: true });
    this.world.onBossHit(this.hp, this.maxHp);
    if (this.hp <= 0) this.becomeBaby();
    return true;
  }

  private becomeBaby(): void {
    this.state = 'baby';
    this.clearMarks();
    this.bolts.clear();
    this.pose('dizzy');
    this.syncVisual();
    babyExit(this.scene, this.sprite, this.shadow, 'boss2-baby', () => this.world.onBossDefeated());
  }

  startFight(): void {
    this.state = 'float';
    this.t = this.world.difficulty.medusaFloatTime;
  }

  private clearMarks(): void {
    this.marks.forEach((m) => m.img.destroy());
    this.marks = [];
  }

  // Marca los círculos del piso: uno debajo de cada héroe y otros al azar
  private telegraph(): void {
    const d = this.world.difficulty;
    this.state = 'telegraph';
    this.t = d.zapWarn;
    this.pose('angry');
    playSfx(this.scene, 'alert');
    const spots: [number, number][] = this.world.heroes.filter((h) => !h.frozen).map((h) => [h.x, h.y]);
    while (spots.length < d.zapCircles) {
      spots.push([
        Phaser.Math.Between(this.world.arenaMin + 80, this.world.arenaMax - 80),
        Phaser.Math.Between(GROUND_TOP + 40, GROUND_BOTTOM - 30),
      ]);
    }
    this.marks = spots.map(([x, y]) => {
      const cx = Phaser.Math.Clamp(x, this.world.arenaMin + 60, this.world.arenaMax - 60);
      const cy = Phaser.Math.Clamp(y, GROUND_TOP + 30, GROUND_BOTTOM - 20);
      const img = this.scene.add.image(cx, cy, 'warn-zap').setDepth(2).setAlpha(0.4);
      this.scene.tweens.add({ targets: img, alpha: 1, scale: 1.08, duration: 220, yoyo: true, repeat: -1 });
      return { x: cx, y: cy, img };
    });
    // Baja mientras avisa: cuando pega queda cerca del piso
    this.scene.tweens.add({ targets: this, z: 0, duration: d.zapWarn * 1000, ease: 'Sine.inOut' });
  }

  private zap(): void {
    this.state = 'zap';
    this.t = 0.45;
    this.pose('zap');
    playSfx(this.scene, 'zap');
    playSfx(this.scene, 'buzz');
    this.scene.cameras.main.shake(200, 0.01);
    const g = this.bolts;
    g.clear();
    for (const m of this.marks) {
      // Rayo en zigzag desde los tentáculos hasta el círculo
      const x0 = this.sprite.x;
      const y0 = this.sprite.y - 60;
      g.lineStyle(8, 0x7ff6ff, 0.5);
      this.zigzag(g, x0, y0, m.x, m.y);
      g.lineStyle(3, 0xffffff, 1);
      this.zigzag(g, x0, y0, m.x, m.y);
      for (const h of this.world.heroes) {
        const k = ((h.x - m.x) / Medusa.ZAP_RX) ** 2 + ((h.y - m.y) / Medusa.ZAP_RY) ** 2;
        if (k <= 1 && h.z < 90) h.stun(m.x);
      }
    }
  }

  private zigzag(g: Phaser.GameObjects.Graphics, x0: number, y0: number, x1: number, y1: number): void {
    g.beginPath();
    g.moveTo(x0, y0);
    for (let i = 1; i < 8; i++) {
      const t = i / 8;
      g.lineTo(x0 + (x1 - x0) * t + Phaser.Math.Between(-22, 22), y0 + (y1 - y0) * t + Phaser.Math.Between(-8, 8));
    }
    g.lineTo(x1, y1);
    g.strokePath();
  }

  update(dt: number): void {
    if (this.state === 'baby') return;
    if (this.state === 'intro') {
      this.syncVisual();
      return;
    }
    const d = this.world.difficulty;
    const hero = this.target();
    this.t -= dt;

    switch (this.state) {
      case 'float': {
        // Flota alto siguiendo de lejos al héroe
        const side = this.x >= hero.x ? 1 : -1;
        const tx = Phaser.Math.Clamp(hero.x + side * 260, this.world.arenaMin + 160, this.world.arenaMax - 160);
        this.x += Phaser.Math.Clamp(tx - this.x, -110 * dt, 110 * dt);
        this.y += Phaser.Math.Clamp(hero.y - this.y, -80 * dt, 80 * dt);
        this.z += (this.highZ - this.z) * Math.min(1, dt * 2);
        this.pose('idle');
        if (this.t <= 0 && !hero.frozen) this.telegraph();
        break;
      }
      case 'telegraph':
        if (this.t <= 0) this.zap();
        break;
      case 'zap':
        if (this.t <= 0) {
          this.bolts.clear();
          this.clearMarks();
          this.state = 'rest';
          this.t = d.medusaRest;
          this.pose('dizzy');
        }
        break;
      case 'rest':
        // Se queda abajo, cansado: se le puede pegar desde el piso
        if (this.t <= 0) {
          this.state = 'rise';
          this.t = 0.8;
          this.pose('idle');
        }
        break;
      case 'rise':
        this.z += (this.highZ - this.z) * Math.min(1, dt * 4);
        if (this.t <= 0) {
          this.state = 'float';
          this.t = d.medusaFloatTime;
        }
        break;
    }
    // Se queda adelante en el piso: así, flotando alto, la barra de vida no le tapa la cara
    this.y = Phaser.Math.Clamp(this.y, Medusa.MIN_Y, GROUND_BOTTOM - 20);
    const bob = this.state === 'rest' ? 0 : Math.sin(this.scene.time.now / 300) * 10;
    this.syncVisual(bob);
  }

  destroy(): void {
    this.clearMarks();
    this.bolts.destroy();
    super.destroy();
  }
}
