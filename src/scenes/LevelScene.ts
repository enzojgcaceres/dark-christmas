import Phaser from 'phaser';
import { DIFFICULTY, GAME_H, GAME_W, GROUND_BOTTOM, GROUND_TOP, PLAYER, type Difficulty, type DifficultySettings } from '../config';
import { Controls } from '../input/controls';
import { Hero, type HeroWorld } from '../entities/Hero';
import { Alien, type AlienWorld } from '../entities/Alien';
import { Gloton } from '../entities/Gloton';
import { Medusa } from '../entities/Medusa';
import type { BossActor, BossWorld } from '../entities/Boss';
import { Projectile, type ShotLook } from '../entities/Projectile';
import { Pickup } from '../entities/Pickup';
import { playSfx, type SfxName } from '../audio/sfx';
import { bigText } from './ui';
import { LEVELS } from '../levels';
import { unlockLevel } from '../progress';
import type { LevelData } from '../levels/types';
import { ROCK_COLORS } from '../art/textures';

// Lo que dispara cada héroe con el botón de acción (si no está, el rayo de energía).
// Akira katanas, Luka bengalas, Suri corazones, Vera peluches; el efecto es el mismo.
const HERO_SHOT: Record<string, { look: ShotLook; sfx: SfxName }> = {
  akira: { look: { texture: 'shot-katana', spin: true }, sfx: 'swish' },
  luka: { look: { texture: 'shot-flare', spin: true, trail: 'fire' }, sfx: 'flare' },
  suri: { look: { texture: 'shot-heart', trail: 'star' }, sfx: 'heart' },
  vera: { look: { texture: 'shot-plush', spin: true }, sfx: 'squeak' },
};

export type BannerKind = 'big' | 'small' | 'boss';
export type Phase = 'build' | 'fire' | 'bossIntro' | 'boss' | 'won';

// La nave: fabricar asteroides con la máquina para cargar el cañón y frenar a los
// extraterrestres. Con el cañón lleno dispara y explotan todos; después llega el jefe.
export class LevelScene extends Phaser.Scene implements HeroWorld, AlienWorld, BossWorld {
  level!: LevelData;
  difficulty!: DifficultySettings;
  phase: Phase = 'build';
  hero!: Hero;
  heroes: Hero[] = [];
  aliens: Alien[] = [];
  projectiles: Projectile[] = [];
  pickups: Pickup[] = [];
  boss: BossActor | null = null;
  rocks: number[] = []; // asteroides cargados en el cañón (tipo de cada uno)
  machineT = 0; // > 0 mientras la máquina fabrica
  elapsed = 0; // segundos de la etapa de fabricar
  timeBonus = 0;
  arenaMin = 380;
  arenaMax = GAME_W;
  door = { x: 0, y: 0 };
  private spawnT = 3;
  private pendingTele = 0;
  private flyHintT = 0;
  private controls!: Controls;
  private machineImg!: Phaser.GameObjects.Image;
  private leverImg!: Phaser.GameObjects.Image;
  private cannonImg!: Phaser.GameObjects.Image;
  private cannonText!: Phaser.GameObjects.Text;
  private progress!: Phaser.GameObjects.Graphics;
  private leverHint!: Phaser.GameObjects.Text;

  constructor() {
    super('Level');
  }

  create(): void {
    const d = (this.registry.get('difficulty') as Difficulty) ?? 'grandes';
    this.difficulty = DIFFICULTY[d];
    const n = (this.registry.get('level') as number) ?? 1;
    this.level = LEVELS[Phaser.Math.Clamp(n, 1, LEVELS.length) - 1];
    this.phase = 'build';
    this.aliens = [];
    this.projectiles = [];
    this.pickups = [];
    this.boss = null;
    this.rocks = [];
    this.machineT = 0;
    this.elapsed = 0;
    this.timeBonus = 0;
    this.spawnT = 3;
    this.pendingTele = 0;
    this.flyHintT = 0;
    this.door = { ...this.level.door };
    this.registry.set('stars', 0);
    this.registry.set('rocks', 0);
    this.registry.set('goal', this.difficulty.rockGoal);
    this.registry.set('time', 0);
    this.registry.set('boss', null);
    this.registry.set('phase', 'build');

    this.buildWorld();

    const heroKey = (this.registry.get('hero') as string) ?? 'akira';
    this.hero = new Hero(this, this, heroKey, this.level.start.x, this.level.start.y);
    this.heroes = [this.hero];
    this.controls = new Controls(this, 0, true);
    this.cameras.main.setBounds(0, 0, GAME_W, GAME_H);
    this.cameras.main.fadeIn(300);

    this.scene.launch('UI');
    this.time.delayedCall(300, () => this.banner(`Nivel ${this.level.number}: ${this.level.name}`, 'big', `¡Cargá el cañón con ${this.difficulty.rockGoal} asteroides!`));
  }

  // ---------- Mundo ----------

  private buildWorld(): void {
    const L = this.level;
    this.cameras.main.setBackgroundColor('#04061a');
    this.add.image(0, 0, 'space-bg').setOrigin(0, 0).setDepth(-100);
    // Estrellas que titilan y polvo espacial que pasa (la nave avanza)
    for (let i = 0; i < 24; i++) {
      const s = this.add.image(Phaser.Math.Between(0, GAME_W), Phaser.Math.Between(10, GROUND_TOP - 60), 'spark')
        .setScale(Phaser.Math.FloatBetween(0.2, 0.45)).setDepth(-99);
      this.tweens.add({ targets: s, alpha: 0.15, duration: Phaser.Math.Between(500, 1400), yoyo: true, repeat: -1 });
    }
    this.add.particles(GAME_W + 20, 0, 'dust', {
      y: { min: 0, max: GROUND_TOP - 40 }, lifespan: 2600, speedX: { min: -700, max: -400 },
      scale: { min: 0.5, max: 1.4 }, alpha: { start: 0.7, end: 0.2 }, frequency: 90, quantity: 1,
    }).setDepth(-90);
    // Estructuras de la nave al fondo
    if (L.theme === 'engines') {
      // Sala de motores: motores gigantes encendidos que largan fuego hacia arriba
      for (const x of [470, 760, 1050]) {
        this.add.image(x, GROUND_TOP + 6, 'engine').setOrigin(0.5, 1).setDepth(-50);
        this.add.particles(x, GROUND_TOP - 334, 'fire', {
          x: { min: -60, max: 60 }, speedY: { min: -260, max: -140 }, speedX: { min: -20, max: 20 }, lifespan: 600,
          scale: { start: 1.6, end: 0 }, alpha: { start: 0.9, end: 0 }, blendMode: 'ADD', frequency: 30,
        }).setDepth(-51);
      }
      this.add.tileSprite(0, GROUND_TOP - 14, GAME_W, 32, 'rail-orange').setOrigin(0, 0).setDepth(-10);
      this.add.tileSprite(0, GROUND_TOP + 16, GAME_W, GAME_H - GROUND_TOP, 'grate').setOrigin(0, 0).setDepth(-20);
    } else {
      const towers: [string, number][] = [['tower-a', 420], ['tower-b', 560], ['tower-a', 980], ['tower-b', 1120], ['tower-b', 1230]];
      for (const [key, x] of towers) this.add.image(x, GROUND_TOP + 4, key).setOrigin(0.5, 1).setDepth(-50);
      this.add.tileSprite(0, GROUND_TOP - 14, GAME_W, 32, 'rail').setOrigin(0, 0).setDepth(-10);
      this.add.tileSprite(0, GROUND_TOP + 16, GAME_W, GAME_H - GROUND_TOP, 'deck').setOrigin(0, 0).setDepth(-20);
    }

    // Nave, máquina, palanca y cañón (se ordenan por profundidad como los personajes)
    const shipBase = GROUND_TOP + 40;
    this.add.image(L.ship.x, shipBase, 'ship').setOrigin(0, 1).setDepth(100 + shipBase - 30);
    const machBase = GROUND_TOP + 50;
    this.machineImg = this.add.image(L.machine.x, machBase, 'machine').setOrigin(0, 1).setDepth(100 + machBase - 30);
    this.leverImg = this.add.image(L.lever.x, L.lever.y, 'lever-up').setOrigin(0.5, 1).setDepth(100 + L.lever.y);
    this.cannonImg = this.add.image(L.cannon.x, L.cannon.y, 'cannon').setOrigin(0.5, 1).setDepth(100 + L.cannon.y - 20);
    this.cannonText = bigText(this, L.cannon.x, L.cannon.y - 260, '', 40, '#ffd23f').setDepth(3000);
    this.progress = this.add.graphics().setDepth(3000);
    this.leverHint = bigText(this, L.lever.x, L.lever.y - 150, '¡Palanca!', 30, '#ffffff').setDepth(3000);
    this.tweens.add({ targets: this.leverHint, y: this.leverHint.y - 10, duration: 500, yoyo: true, repeat: -1 });
    this.updateCannon();
  }

  minX(): number {
    return 0;
  }

  maxX(): number {
    return GAME_W;
  }

  banner(text: string, kind: BannerKind = 'big', sub = ''): void {
    this.game.events.emit('banner', text, kind, sub);
  }

  private setPhase(p: Phase): void {
    this.phase = p;
    this.registry.set('phase', p);
  }

  private updateCannon(): void {
    this.cannonText.setText(`${this.rocks.length}/${this.difficulty.rockGoal}`);
    this.cannonText.setVisible(this.phase === 'build');
    this.registry.set('rocks', this.rocks.length);
  }

  // ---------- Botón de acción ----------

  nearLever(h: Hero): boolean {
    return Math.abs(h.x - this.level.lever.x) < 110 && Math.abs(h.y - (this.level.lever.y + 30)) < 60 && h.z < 60;
  }

  resolveAction(hero: Hero): void {
    if (hero.carrying >= 0) {
      playSfx(this, 'throw');
      this.projectiles.push(new Projectile(this, hero.x + hero.facing * 70, hero.y, hero.z + 120, hero.facing * PLAYER.rockThrowSpeed, 'rock', hero.carrying));
      hero.carrying = -1;
      return;
    }
    // La palanca solo si la máquina está libre; si no, rayo (ningún toque queda en el vacío)
    if (this.nearLever(hero) && this.canPull()) {
      this.pullLever();
      return;
    }
    // Cada héroe dispara a su manera (Akira katanas, Luka bengalas, infinitas); el efecto es el mismo
    const shot = HERO_SHOT[hero.key];
    playSfx(this, shot?.sfx ?? 'zap');
    this.projectiles.push(new Projectile(this, hero.x + hero.facing * 80, hero.y, hero.z + 130, hero.facing * PLAYER.raySpeed, 'ray', 0, shot?.look));
  }

  canPull(): boolean {
    if (this.phase !== 'build' && this.phase !== 'boss') return false;
    if (this.machineT > 0) return false;
    // En la pelea con el jefe, máximo 2 asteroides esperando en el piso
    return !(this.phase === 'boss' && this.pickups.length >= 2);
  }

  pullLever(): void {
    this.machineT = this.difficulty.productionTime;
    playSfx(this, 'lever');
    playSfx(this, 'machine');
    this.leverImg.setTexture('lever-down');
    this.machineImg.setTexture('machine-on');
    this.tweens.add({ targets: this.machineImg, scaleY: 1.04, scaleX: 0.98, duration: 120, yoyo: true, repeat: Math.ceil(this.machineT / 0.24) });
  }

  private popRock(): void {
    this.leverImg.setTexture('lever-up');
    this.machineImg.setTexture('machine').setScale(1);
    playSfx(this, 'pop');
    const color = Phaser.Math.Between(0, ROCK_COLORS.length - 1);
    const c = this.level.chute;
    if (this.phase === 'build') {
      // Sale por el tobogán y salta al cañón
      const g = this.add.image(c.x, c.y, `rock-${color}`).setDepth(3000);
      const k = this.level.cannon;
      this.tweens.add({ targets: g, x: k.x, angle: 360, duration: 500, ease: 'Linear' });
      this.tweens.add({
        targets: g, y: c.y - 120, duration: 250, ease: 'Quad.out', yoyo: true,
        onComplete: () => {
          g.destroy();
          this.loadCannon(color);
          this.addStars(1);
        },
      });
    } else if (this.phase === 'boss') {
      // Cae al piso para que lo agarren y se lo tiren al jefe
      const p = new Pickup(this, c.x + 70, GROUND_TOP + 120, color);
      p.sprite.y -= 120;
      this.tweens.add({ targets: p.sprite, y: p.sprite.y + 120, duration: 400, ease: 'Bounce.out' });
      this.pickups.push(p);
    }
  }

  private loadCannon(color: number): void {
    if (this.phase !== 'build') return;
    this.rocks.push(color);
    this.tweens.add({ targets: this.cannonImg, scaleX: 1.08, scaleY: 0.94, duration: 100, yoyo: true });
    this.updateCannon();
    if (this.rocks.length >= this.difficulty.rockGoal) this.fireCannon();
  }

  addStars(n: number): void {
    playSfx(this, 'star');
    this.registry.set('stars', (this.registry.get('stars') as number) + n);
  }

  // Estrellas que vuelan al contador de arriba
  private flyStars(x: number, y: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const s = this.add.image(x, y, 'star').setDepth(3500).setScale(1.2);
      this.tweens.add({
        targets: s, x: 180, y: 100, scale: 0.6, delay: i * 90, duration: 600, ease: 'Cubic.in',
        onComplete: () => {
          s.destroy();
          this.addStars(1);
        },
      });
    }
  }

  // Explosión de un asteroide: fuego, humo y una onda
  explosion(x: number, y: number, big = false): void {
    playSfx(this, 'boom');
    const fire = this.add.particles(x, y, 'fire', {
      speed: { min: 60, max: big ? 380 : 240 }, lifespan: { min: 300, max: 600 }, scale: { start: big ? 2.2 : 1.4, end: 0 },
      blendMode: 'ADD', emitting: false,
    }).setDepth(3500);
    fire.explode(big ? 30 : 18);
    const smoke = this.add.particles(x, y, 'smoke', {
      speed: { min: 30, max: 120 }, lifespan: 900, scale: { start: 1, end: 2.4 }, alpha: { start: 0.7, end: 0 }, emitting: false,
    }).setDepth(3490);
    smoke.explode(big ? 12 : 7);
    const ring = this.add.circle(x, y, 10, 0xffffff, 0).setStrokeStyle(6, 0xffc04a, 0.9).setDepth(3500);
    this.tweens.add({ targets: ring, radius: big ? 160 : 90, alpha: 0, duration: 380, onComplete: () => ring.destroy() });
    this.time.delayedCall(1000, () => {
      fire.destroy();
      smoke.destroy();
    });
  }

  private burst(x: number, y: number, tex = 'star', n = 14): void {
    const p = this.add.particles(x, y, tex, {
      speed: { min: 180, max: 420 }, lifespan: 700, scale: { start: 1, end: 0 }, rotate: { start: 0, end: 360 },
      gravityY: 400, emitting: false,
    }).setDepth(3500);
    p.explode(n);
    this.time.delayedCall(800, () => p.destroy());
  }

  onRockDropped(hero: Hero): void {
    // Se le cae el asteroide al piso: se puede volver a agarrar
    this.pickups.push(new Pickup(this, hero.x, hero.y, hero.carrying));
  }

  // ---------- Extraterrestres ----------

  stealRock(g: Alien): number {
    if (this.phase !== 'build' || this.rocks.length === 0) return -1;
    const color = this.rocks.pop()!;
    this.updateCannon();
    const t = bigText(this, this.level.cannon.x, this.level.cannon.y - 310, '-1', 44, '#ff4d6d').setDepth(3500);
    this.tweens.add({ targets: t, y: t.y - 60, alpha: 0, duration: 900, onComplete: () => t.destroy() });
    this.banner('¡Se robaron un asteroide!', 'small');
    void g;
    return color;
  }

  recoverRock(g: Alien): void {
    const color = g.carrying;
    const img = this.add.image(g.sprite.x, g.sprite.y - 200, `rock-${color}`).setDepth(3500);
    this.tweens.add({
      targets: img, x: this.level.cannon.x, y: this.level.cannon.y - 150, duration: 600, ease: 'Quad.inOut',
      onComplete: () => {
        img.destroy();
        playSfx(this, 'pop');
        this.loadCannon(color);
      },
    });
  }

  onAlienChasedOff(g: Alien): void {
    this.flyStars(g.sprite.x, g.sprite.y - 120, 1);
  }

  private spawnAlien(): void {
    const r = Math.random();
    const d = this.difficulty;
    if (this.level.teleport && r < d.teleChance) {
      this.spawnTeleporter();
      return;
    }
    const kind = r < (this.level.teleport ? d.teleChance : 0) + d.ufoChance ? 'ufo' : 'walker';
    const y = Phaser.Math.Between(GROUND_TOP + 40, GROUND_BOTTOM - 30);
    this.aliens.push(new Alien(this, this, kind, GAME_W + 80, y));
  }

  // Teletransportador: primero un círculo celeste en el piso (cerca del cañón) y después aparece
  spawnTeleporter(x = Phaser.Math.Between(880, 1180), y = Phaser.Math.Between(GROUND_TOP + 50, GROUND_BOTTOM - 30)): void {
    const ring = this.add.image(x, y, 'warn-tele').setDepth(2).setScale(0.3);
    this.pendingTele += 1;
    playSfx(this, 'beam');
    this.tweens.add({ targets: ring, scale: 1, duration: 300, ease: 'Back.out' });
    this.tweens.add({ targets: ring, angle: 360, duration: this.difficulty.teleWarn * 1000 });
    this.time.delayedCall(this.difficulty.teleWarn * 1000, () => {
      this.pendingTele -= 1;
      ring.destroy();
      if (this.phase !== 'build') return;
      this.burst(x, y - 100, 'spark', 16);
      playSfx(this, 'magic');
      const a = new Alien(this, this, 'tele', x, y);
      a.sprite.setScale(0.1, 2);
      this.tweens.add({ targets: a.sprite, scaleX: 1, scaleY: 1, duration: 280, ease: 'Back.out' });
      this.aliens.push(a);
    });
  }

  // ---------- Cañón estelar ----------

  private fireCannon(): void {
    this.setPhase('fire');
    this.updateCannon();
    this.timeBonus = this.difficulty.timeBonus.find(([s]) => this.elapsed <= s)![1];
    this.heroes.forEach((h) => {
      h.frozen = true;
      h.flyLevel = 0;
    });
    this.projectiles.forEach((p) => p.destroy());
    this.projectiles = [];
    const k = this.level.cannon;
    const muzzle = { x: k.x + 70, y: k.y - 190 };
    this.banner('¡Cañón cargado!', 'big', '¡Fuego!');
    const targets = this.aliens.filter((g) => g.active);
    // Un disparo por cada extraterrestre, y unos cuantos más para el show
    const shots = Math.max(5, targets.length + 3);
    for (let i = 0; i < shots; i++) {
      this.time.delayedCall(700 + i * 260, () => {
        playSfx(this, 'cannon');
        this.cameras.main.shake(120, 0.008);
        this.tweens.add({ targets: this.cannonImg, scaleX: 0.92, scaleY: 1.06, duration: 80, yoyo: true });
        this.burst(muzzle.x, muzzle.y, 'fire', 8);
        const target = targets[i];
        const color = this.rocks[i % Math.max(1, this.rocks.length)] ?? 0;
        const tx = target ? target.sprite.x : Phaser.Math.Between(100, GAME_W - 100);
        const ty = target ? target.sprite.y - 80 : Phaser.Math.Between(80, GROUND_TOP - 80);
        const rock = this.add.image(muzzle.x, muzzle.y, `rock-${color}`).setDepth(3300).setScale(0.8);
        // Sube y cae sobre el objetivo
        this.tweens.add({ targets: rock, x: tx, angle: 540, duration: 650, ease: 'Linear' });
        this.tweens.add({
          targets: rock, y: Math.min(muzzle.y, ty) - 220, duration: 300, ease: 'Quad.out',
          onComplete: () => this.tweens.add({
            targets: rock, y: ty, duration: 350, ease: 'Quad.in',
            onComplete: () => {
              rock.destroy();
              this.explosion(tx, ty, !!target);
              target?.explode();
            },
          }),
        });
      });
    }
    // Por si apareció alguno durante el show
    const end = 700 + shots * 260 + 800;
    this.time.delayedCall(end, () => {
      for (const g of this.aliens) {
        if (!g.active) continue;
        this.explosion(g.sprite.x, g.sprite.y - 80, true);
        g.explode();
      }
      this.rocks = [];
      this.banner('¡Chau, extraterrestres!', 'small');
    });
    this.time.delayedCall(end + 1400, () => this.startBoss());
  }

  // ---------- Jefe ----------

  private startBoss(): void {
    this.setPhase('bossIntro');
    // Llega un platillo gigante y baja al jefe con un rayo de luz
    const bx = 1020;
    const by = 580;
    const saucer = this.add.image(GAME_W + 300, 175, 'saucer').setDepth(3200);
    const beam = this.add.image(bx, 200, 'beam').setOrigin(0.5, 0).setDepth(3150).setAlpha(0).setScale(1.2, 1);
    playSfx(this, 'beam');
    this.tweens.add({
      targets: saucer, x: bx, duration: 1200, ease: 'Sine.out',
      onComplete: () => {
        this.tweens.add({ targets: beam, alpha: 1, duration: 300 });
        const boss: BossActor = this.level.boss.kind === 'medusa' ? new Medusa(this, this, bx, by) : new Gloton(this, this, bx, by);
        boss.z = 520;
        boss.sprite.setAlpha(0);
        boss.syncVisual();
        this.boss = boss;
        this.tweens.add({ targets: boss.sprite, alpha: 1, duration: 300 });
        this.tweens.add({
          targets: boss, z: 0, duration: 1100, ease: 'Quad.in', delay: 200,
          onUpdate: () => boss.syncVisual(),
          onComplete: () => {
            playSfx(this, 'bossCrash');
            this.cameras.main.shake(500, 0.02);
            this.burst(boss.x, boss.y - 20, 'smoke', 20);
            this.tweens.add({ targets: beam, alpha: 0, duration: 300, onComplete: () => beam.destroy() });
            this.tweens.add({ targets: saucer, x: -400, y: 40, duration: 1500, delay: 300, ease: 'Sine.in', onComplete: () => saucer.destroy() });
            this.time.delayedCall(300, () => {
              playSfx(this, 'bossRoar');
              this.banner(this.level.boss.name, 'boss', this.level.boss.tip);
            });
            this.time.delayedCall(2600, () => {
              this.heroes.forEach((h) => (h.frozen = false));
              boss.startFight();
              this.setPhase('boss');
              this.registry.set('boss', { name: this.bossName(), hp: boss.hp, max: boss.maxHp });
            });
          },
        });
      },
    });
  }

  private bossName(): string {
    return this.level.boss.name.replace(/[¡!]/g, '');
  }

  spitGoo(x: number, y: number, vx: number): void {
    for (const dy of [-60, 0, 60]) {
      this.projectiles.push(new Projectile(this, x, Phaser.Math.Clamp(y + dy, GROUND_TOP + 20, GROUND_BOTTOM - 10), 90, vx, 'goo'));
    }
  }

  onBossHit(hp: number, max: number): void {
    this.registry.set('boss', { name: this.bossName(), hp: Math.max(0, hp), max });
  }

  onBossDefeated(): void {
    const boss = this.boss!;
    this.setPhase('won');
    this.heroes.forEach((h) => (h.invuln = 99));
    this.projectiles.forEach((p) => p.destroy());
    this.projectiles = [];
    this.pickups.forEach((p) => p.destroy());
    this.pickups = [];
    this.cameras.main.flash(300, 255, 255, 255);
    for (let i = 0; i < 4; i++) {
      this.time.delayedCall(i * 250, () => this.burst(boss.x + Phaser.Math.Between(-140, 140), boss.y - Phaser.Math.Between(80, 320), 'star', 14));
    }
    this.flyStars(boss.x, boss.y - 200, 10);
    this.time.delayedCall(2000, () => {
      this.registry.set('boss', null);
      playSfx(this, 'win');
      this.heroes.forEach((h) => (h.frozen = true));
      this.registry.set('stars', (this.registry.get('stars') as number) + this.timeBonus);
      const next = this.level.number < LEVELS.length ? this.level.number + 1 : 0;
      if (next) unlockLevel(next);
      this.game.events.emit('victory', { stars: this.registry.get('stars'), time: this.elapsed, bonus: this.timeBonus, level: this.level.number, next });
    });
  }

  // ---------- Cada cuadro ----------

  update(_t: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.05);
    const frame = this.controls.read();
    for (const h of this.heroes) h.update(dt, frame);

    // Máquina
    if (this.machineT > 0) {
      this.machineT -= dt;
      if (this.machineT <= 0) {
        this.machineT = 0;
        this.popRock();
      }
    }
    this.progress.clear();
    if (this.machineT > 0) {
      const k = 1 - this.machineT / this.difficulty.productionTime;
      const px = this.level.machine.x + 40;
      const py = GROUND_TOP - 330;
      this.progress.fillStyle(0x2b1a5a, 0.7);
      this.progress.fillRoundedRect(px - 4, py - 4, 228, 28, 12);
      this.progress.fillStyle(0xffd23f, 1);
      this.progress.fillRoundedRect(px, py, Math.max(20, 220 * k), 20, 10);
    }
    this.leverHint.setVisible(this.canPull() && this.heroes.some((h) => this.nearLever(h) && h.carrying < 0));

    // Gnomos
    if (this.phase === 'build') {
      this.elapsed += dt;
      this.registry.set('time', this.elapsed);
      this.spawnT -= dt;
      const active = this.aliens.filter((g) => g.active).length + this.pendingTele;
      if (this.spawnT <= 0 && active < this.difficulty.maxAliens) {
        this.spawnAlien();
        this.spawnT = this.difficulty.spawnEvery * Phaser.Math.FloatBetween(0.8, 1.2);
      }
      for (const g of this.aliens) g.update(dt);
    }
    this.aliens = this.aliens.filter((g) => g.state !== 'gone');
    this.boss?.update(dt);
    this.flyHintT = Math.max(0, this.flyHintT - dt);

    // Proyectiles
    for (const p of this.projectiles) {
      p.update(dt);
      if (p.friendly) this.checkFriendlyHit(p);
      else {
        for (const h of this.heroes) {
          if (Math.abs(p.x - h.x) < 50 && Math.abs(p.y - h.y) < 40 && h.z < 120 && h.stun(p.x)) p.alive = false;
        }
      }
      if (p.traveled > 1400 || p.x < -100 || p.x > GAME_W + 100) p.alive = false;
      if (!p.alive) p.destroy();
    }
    this.projectiles = this.projectiles.filter((p) => p.alive);

    // Agarrar asteroides del piso
    for (const pk of this.pickups) {
      for (const h of this.heroes) {
        if (!pk.alive || h.carrying >= 0 || h.dizzy || !pk.touches(h.x, h.y, h.z)) continue;
        pk.alive = false;
        h.carrying = pk.color;
        playSfx(this, 'pop');
        pk.destroy();
      }
    }
    this.pickups = this.pickups.filter((p) => p.alive);
  }

  private checkFriendlyHit(p: Projectile): void {
    if (p.kind === 'ray') {
      for (const g of this.aliens) {
        if (!g.active) continue;
        if (Math.abs(p.x - g.x) < 60 && Math.abs(p.y - g.y) < 50 && Math.abs(p.z - (g.z + 90)) < 110) {
          g.hitByRay(Math.sign(p.vx));
          this.fizz(p);
          return;
        }
      }
    }
    const b = this.boss;
    if (b && b instanceof Medusa && p.kind === 'rock' && !b.hitTest(p.x, p.y, p.z) && b.alive && Math.abs(p.x - b.x) < 60
      && Math.abs(p.y - b.y) < Medusa.HALF_D && p.z < b.z + Medusa.BODY_FROM && this.flyHintT <= 0) {
      // Pasó por abajo del Medusón: hay que volar
      this.flyHintT = 4;
      this.banner('¡Volá para pegarle!', 'small');
    }
    if (b && b.hitTest(p.x, p.y, p.z)) {
      if (p.kind === 'rock') {
        // El asteroide explota siempre; solo le saca vida si no está hecho bola
        this.explosion(p.x, p.y - p.z);
        if (b.hit()) {
          playSfx(this, 'hit');
          this.cameras.main.shake(140, 0.01);
        }
      } else {
        this.fizz(p);
        this.banner('¡Con asteroides!', 'small');
      }
      p.alive = false;
    }
  }

  private fizz(p: Projectile): void {
    playSfx(this, 'fizz');
    this.burst(p.x, p.y - p.z, 'spark', 10);
    p.alive = false;
  }
}
