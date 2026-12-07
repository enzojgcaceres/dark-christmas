import Phaser from 'phaser';
import { DIFFICULTY, GAME_H, GAME_W, GROUND_BOTTOM, GROUND_TOP, type Difficulty, type DifficultySettings } from '../config';
import { Controls } from '../input/controls';
import { Hero, type HeroWorld } from '../entities/Hero';
import { Dummy } from '../entities/Dummy';
import { playSfx } from '../audio/sfx';
import { skyGradient } from './ui';

// Etapa 1: nivel de prueba en la ciudad, con muñecos de práctica.
export class LevelScene extends Phaser.Scene implements HeroWorld {
  worldW = 4000;
  difficulty!: DifficultySettings;
  hero!: Hero;
  dummies: Dummy[] = [];
  private controls!: Controls;

  constructor() {
    super('Level');
  }

  create(): void {
    const d = (this.registry.get('difficulty') as Difficulty) ?? 'grandes';
    this.difficulty = DIFFICULTY[d];
    this.dummies = [];
    this.registry.set('stars', 0);

    this.buildCity();

    this.hero = new Hero(this, this, 'akira', 200, 560);
    this.controls = new Controls(this, 0, true);

    const spots: [number, number][] = [[650, 520], [900, 640], [1300, 470], [1700, 600], [2200, 520], [2600, 650], [3100, 480], [3500, 580]];
    for (const [x, y] of spots) this.dummies.push(new Dummy(this, x, y, this.difficulty.dummyHp));

    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.worldW, GAME_H);
    cam.startFollow(this.hero.sprite, true, 0.12, 0, -120, 0);
    cam.fadeIn(300);

    this.scene.launch('UI');
  }

  private buildCity(): void {
    skyGradient(this, GAME_W, GAME_H).setScrollFactor(0).setDepth(-100);
    for (let i = 0; i < 8; i++) {
      const c = this.add.image(i * 600 + Phaser.Math.Between(0, 200), Phaser.Math.Between(60, 200), 'cloud')
        .setScrollFactor(0.3).setDepth(-90).setScale(Phaser.Math.FloatBetween(0.7, 1.3));
      this.tweens.add({ targets: c, x: c.x + 60, duration: 6000, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    // Fila de edificios al fondo de la calle
    const kinds = ['building-a', 'building-b', 'building-c'];
    let x = -40;
    let i = 0;
    while (x < this.worldW + 200) {
      const key = kinds[i % kinds.length];
      this.add.image(x, GROUND_TOP + 6, key).setOrigin(0, 1).setDepth(-50);
      x += this.textures.get(key).getSourceImage().width - 30;
      i++;
    }
    // Vereda y piso con baldosas diagonales
    this.add.tileSprite(0, GROUND_TOP - 6, this.worldW, 24, 'curb').setOrigin(0, 0).setDepth(-10);
    this.add.tileSprite(0, GROUND_TOP + 18, this.worldW, GAME_H - GROUND_TOP, 'ground').setOrigin(0, 0).setDepth(-20);
    const edge = this.add.graphics().setDepth(-5);
    edge.fillStyle(0x7cb342, 1);
    edge.fillRect(0, GROUND_BOTTOM + 14, this.worldW, GAME_H - GROUND_BOTTOM);
  }

  resolveHit(hero: Hero): void {
    let hitAny = false;
    for (const d of this.dummies) {
      if (!d.alive || !hero.reaches(d.x, d.y, d.z)) continue;
      hitAny = true;
      const broke = d.hit(hero.facing);
      this.sparks(d.x, d.y - 55);
      if (broke) this.breakDummy(d);
    }
    if (hitAny) {
      playSfx(this, 'hit');
      this.cameras.main.shake(80, 0.004);
    }
  }

  private sparks(x: number, y: number): void {
    const p = this.add.particles(x, y, 'spark', {
      speed: { min: 120, max: 300 }, lifespan: 300, scale: { start: 0.8, end: 0 }, emitting: false,
      tint: [0xffffff, 0xffd23f, 0xff8fab],
    }).setDepth(2000);
    p.explode(10);
    this.time.delayedCall(400, () => p.destroy());
  }

  private breakDummy(d: Dummy): void {
    playSfx(this, 'break');
    const p = this.add.particles(d.x, d.y - 50, 'star', {
      speed: { min: 200, max: 420 }, lifespan: 700, scale: { start: 1, end: 0 }, rotate: { start: 0, end: 360 },
      gravityY: 500, emitting: false,
    }).setDepth(2000);
    p.explode(16);
    this.time.delayedCall(800, () => p.destroy());
    this.tweens.add({ targets: d.sprite, scale: 0, angle: 360, duration: 300, onComplete: () => d.destroy() });

    // Tres estrellas vuelan al contador
    const cam = this.cameras.main;
    for (let i = 0; i < 3; i++) {
      const s = this.add.image(d.x, d.y - 60, 'star').setDepth(3000).setScale(1.2);
      this.tweens.add({
        targets: s, x: cam.scrollX + 70, y: 110, scale: 0.6, delay: i * 120, duration: 600, ease: 'Cubic.in',
        onComplete: () => {
          s.destroy();
          playSfx(this, 'star');
          this.registry.set('stars', (this.registry.get('stars') as number) + 1);
        },
      });
    }
  }

  update(_t: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.05);
    this.hero.update(dt, this.controls.read());
  }
}
