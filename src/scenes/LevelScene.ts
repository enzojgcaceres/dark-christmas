import Phaser from 'phaser';
import { DIFFICULTY, GAME_H, GAME_W, GROUND_BOTTOM, GROUND_TOP, PLAYER, type Difficulty, type DifficultySettings } from '../config';
import { Controls } from '../input/controls';
import { Hero, type HeroWorld } from '../entities/Hero';
import { Gnome, type GnomeWorld } from '../entities/Gnome';
import { Pumpkin, type BossWorld } from '../entities/Pumpkin';
import { Projectile } from '../entities/Projectile';
import { Pickup } from '../entities/Pickup';
import { playSfx } from '../audio/sfx';
import { bigText, skyGradient } from './ui';
import { LEVEL1 } from '../levels/level1';
import type { LevelData } from '../levels/types';
import { GIFT_COLORS } from '../art/textures';

export type BannerKind = 'big' | 'small' | 'boss';
export type Phase = 'build' | 'santa' | 'bossIntro' | 'boss' | 'won';

// El taller de Papá Noel: fabricar regalos con la máquina y frenar a los gnomos de
// Halloween. Con la meta de regalos llega Papá Noel; después aparece el jefe.
export class LevelScene extends Phaser.Scene implements HeroWorld, GnomeWorld, BossWorld {
  level!: LevelData;
  difficulty!: DifficultySettings;
  phase: Phase = 'build';
  hero!: Hero;
  heroes: Hero[] = [];
  gnomes: Gnome[] = [];
  projectiles: Projectile[] = [];
  pickups: Pickup[] = [];
  boss: Pumpkin | null = null;
  gifts: number[] = []; // colores de los regalos que hay en la bolsa
  machineT = 0; // > 0 mientras la máquina fabrica
  elapsed = 0; // segundos de la etapa de fabricar
  timeBonus = 0;
  arenaMin = 380;
  arenaMax = GAME_W;
  door = { x: 0, y: 0 };
  private spawnT = 3;
  private controls!: Controls;
  private machineImg!: Phaser.GameObjects.Image;
  private leverImg!: Phaser.GameObjects.Image;
  private bagImg!: Phaser.GameObjects.Image;
  private bagText!: Phaser.GameObjects.Text;
  private progress!: Phaser.GameObjects.Graphics;
  private leverHint!: Phaser.GameObjects.Text;

  constructor() {
    super('Level');
  }

  create(): void {
    const d = (this.registry.get('difficulty') as Difficulty) ?? 'grandes';
    this.difficulty = DIFFICULTY[d];
    this.level = LEVEL1;
    this.phase = 'build';
    this.gnomes = [];
    this.projectiles = [];
    this.pickups = [];
    this.boss = null;
    this.gifts = [];
    this.machineT = 0;
    this.elapsed = 0;
    this.timeBonus = 0;
    this.spawnT = 3;
    this.door = { ...this.level.door };
    this.registry.set('stars', 0);
    this.registry.set('gifts', 0);
    this.registry.set('goal', this.difficulty.giftGoal);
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
    this.time.delayedCall(300, () => this.banner(`Nivel ${this.level.number}: ${this.level.name}`, 'big', `¡Hacé ${this.difficulty.giftGoal} regalos!`));
  }

  // ---------- Mundo ----------

  private buildWorld(): void {
    const L = this.level;
    skyGradient(this, GAME_W, GAME_H, 0x3b4a9c, 0xb9c8f5).setDepth(-100);
    // Estrellitas en el cielo
    for (let i = 0; i < 30; i++) {
      const s = this.add.image(Phaser.Math.Between(0, GAME_W), Phaser.Math.Between(10, 200), 'spark')
        .setScale(Phaser.Math.FloatBetween(0.15, 0.35)).setDepth(-99);
      this.tweens.add({ targets: s, alpha: 0.2, duration: Phaser.Math.Between(500, 1400), yoyo: true, repeat: -1 });
    }
    // Pueblito nevado y pinos al fondo
    const kinds = ['building-a', 'building-b', 'building-c'];
    let x = 330;
    let i = 0;
    while (x < GAME_W + 100) {
      const key = kinds[i % kinds.length];
      this.add.image(x, GROUND_TOP + 4, key).setOrigin(0, 1).setDepth(-50).setTint(0xdfe6ff);
      x += this.textures.get(key).getSourceImage().width + 10;
      i++;
    }
    for (let p = 0; p < 9; p++) this.add.image(360 + p * 120 + Phaser.Math.Between(-20, 20), GROUND_TOP + 10, 'pine').setOrigin(0.5, 1).setDepth(-40);
    this.add.tileSprite(0, GROUND_TOP - 8, GAME_W, 24, 'curb').setOrigin(0, 0).setDepth(-10);
    this.add.tileSprite(0, GROUND_TOP + 16, GAME_W, GAME_H - GROUND_TOP, 'ground').setOrigin(0, 0).setDepth(-20);

    // Casa, máquina, palanca y bolsa (se ordenan por profundidad como los personajes)
    const houseBase = GROUND_TOP + 40;
    this.add.image(L.house.x, houseBase, 'house').setOrigin(0, 1).setDepth(100 + houseBase - 30);
    const machBase = GROUND_TOP + 50;
    this.machineImg = this.add.image(L.machine.x, machBase, 'machine').setOrigin(0, 1).setDepth(100 + machBase - 30);
    this.leverImg = this.add.image(L.lever.x, L.lever.y, 'lever-up').setOrigin(0.5, 1).setDepth(100 + L.lever.y);
    this.bagImg = this.add.image(L.bag.x, L.bag.y, 'bag').setOrigin(0.5, 1).setDepth(100 + L.bag.y - 20);
    this.bagText = bigText(this, L.bag.x, L.bag.y - 250, '', 40, '#ffd23f').setDepth(3000);
    this.progress = this.add.graphics().setDepth(3000);
    this.leverHint = bigText(this, L.lever.x, L.lever.y - 150, '¡Palanca!', 30, '#ffffff').setDepth(3000);
    this.tweens.add({ targets: this.leverHint, y: this.leverHint.y - 10, duration: 500, yoyo: true, repeat: -1 });
    this.updateBag();

    // Nieve que cae siempre
    this.add.particles(0, -10, 'snowflake', {
      x: { min: 0, max: GAME_W }, lifespan: 9000, speedY: { min: 40, max: 90 }, speedX: { min: -25, max: 25 },
      scale: { min: 0.3, max: 0.9 }, alpha: { start: 0.95, end: 0.6 }, frequency: 70, quantity: 1,
    }).setDepth(4000);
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

  private updateBag(): void {
    this.bagText.setText(`${this.gifts.length}/${this.difficulty.giftGoal}`);
    this.bagText.setVisible(this.phase === 'build');
    this.registry.set('gifts', this.gifts.length);
  }

  // ---------- Botón de acción ----------

  nearLever(h: Hero): boolean {
    return Math.abs(h.x - this.level.lever.x) < 110 && Math.abs(h.y - (this.level.lever.y + 30)) < 60 && h.z < 60;
  }

  resolveAction(hero: Hero): void {
    if (hero.carrying >= 0) {
      playSfx(this, 'throw');
      this.projectiles.push(new Projectile(this, hero.x + hero.facing * 70, hero.y, hero.z + 120, hero.facing * PLAYER.giftThrowSpeed, 'gift', hero.carrying));
      hero.carrying = -1;
      return;
    }
    // La palanca solo si la máquina está libre; si no, bola de nieve (ningún toque queda en el vacío)
    if (this.nearLever(hero) && this.canPull()) {
      this.pullLever();
      return;
    }
    playSfx(this, 'snowball');
    this.projectiles.push(new Projectile(this, hero.x + hero.facing * 70, hero.y, hero.z + 110, hero.facing * PLAYER.snowballSpeed, 'snowball'));
  }

  canPull(): boolean {
    if (this.phase !== 'build' && this.phase !== 'boss') return false;
    if (this.machineT > 0) return false;
    // En la pelea con el jefe, máximo 2 regalos esperando en el piso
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

  private popGift(): void {
    this.leverImg.setTexture('lever-up');
    this.machineImg.setTexture('machine').setScale(1);
    playSfx(this, 'giftPop');
    const color = Phaser.Math.Between(0, GIFT_COLORS.length - 1);
    const c = this.level.chute;
    if (this.phase === 'build') {
      // Sale por el tobogán y salta a la bolsa
      const g = this.add.image(c.x, c.y, `gift-${color}`).setDepth(3000);
      const b = this.level.bag;
      this.tweens.add({ targets: g, x: b.x, duration: 500, ease: 'Linear' });
      this.tweens.add({
        targets: g, y: c.y - 120, duration: 250, ease: 'Quad.out', yoyo: true,
        onComplete: () => {
          g.destroy();
          this.addGiftToBag(color);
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

  private addGiftToBag(color: number): void {
    if (this.phase !== 'build') return;
    this.gifts.push(color);
    this.tweens.add({ targets: this.bagImg, scaleX: 1.12, scaleY: 0.92, duration: 100, yoyo: true });
    this.updateBag();
    if (this.gifts.length >= this.difficulty.giftGoal) this.startSanta();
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

  private burst(x: number, y: number, tex = 'star', n = 14): void {
    const p = this.add.particles(x, y, tex, {
      speed: { min: 180, max: 420 }, lifespan: 700, scale: { start: 1, end: 0 }, rotate: { start: 0, end: 360 },
      gravityY: 400, emitting: false,
    }).setDepth(3500);
    p.explode(n);
    this.time.delayedCall(800, () => p.destroy());
  }

  onGiftDropped(hero: Hero): void {
    // Se le cae el regalo al piso: se puede volver a agarrar
    this.pickups.push(new Pickup(this, hero.x, hero.y, hero.carrying));
  }

  // ---------- Gnomos ----------

  stealGift(g: Gnome): number {
    if (this.phase !== 'build' || this.gifts.length === 0) return -1;
    const color = this.gifts.pop()!;
    this.updateBag();
    const t = bigText(this, this.level.bag.x, this.level.bag.y - 300, '-1', 44, '#ff4d6d').setDepth(3500);
    this.tweens.add({ targets: t, y: t.y - 60, alpha: 0, duration: 900, onComplete: () => t.destroy() });
    this.banner('¡Se robaron un regalo!', 'small');
    void g;
    return color;
  }

  recoverGift(g: Gnome): void {
    const color = g.carrying;
    const img = this.add.image(g.sprite.x, g.sprite.y - 200, `gift-${color}`).setDepth(3500);
    this.tweens.add({
      targets: img, x: this.level.bag.x, y: this.level.bag.y - 150, duration: 600, ease: 'Quad.inOut',
      onComplete: () => {
        img.destroy();
        playSfx(this, 'giftPop');
        this.addGiftToBag(color);
      },
    });
  }

  onGnomeChasedOff(g: Gnome): void {
    this.flyStars(g.sprite.x, g.sprite.y - 120, 1);
  }

  private spawnGnome(): void {
    const kind = Math.random() < this.difficulty.broomChance ? 'broom' : 'walker';
    const y = Phaser.Math.Between(GROUND_TOP + 40, GROUND_BOTTOM - 30);
    this.gnomes.push(new Gnome(this, this, kind, GAME_W + 80, y));
  }

  // ---------- Papá Noel ----------

  private startSanta(): void {
    this.setPhase('santa');
    this.updateBag();
    this.timeBonus = this.difficulty.timeBonus.find(([s]) => this.elapsed <= s)![1];
    this.heroes.forEach((h) => {
      h.frozen = true;
      h.flyLevel = 0;
    });
    this.projectiles.forEach((p) => p.destroy());
    this.projectiles = [];
    const b = this.level.bag;
    const sleigh = this.add.image(GAME_W + 400, 80, 'sleigh').setFlipX(true).setDepth(3200);
    playSfx(this, 'bells');
    this.banner('¡Llegó Papá Noel!', 'big');
    this.tweens.add({
      targets: sleigh, x: b.x - 60, y: 230, duration: 1800, ease: 'Sine.out',
      onComplete: () => {
        // Se lleva la bolsa
        this.tweens.add({ targets: this.bagImg, y: 230, scale: 0.4, alpha: 0, duration: 500 });
        this.time.delayedCall(500, () => this.christmasMagic(b.x, b.y - 80));
        this.time.delayedCall(1700, () => {
          playSfx(this, 'bells');
          this.tweens.add({
            targets: sleigh, x: -500, y: -40, duration: 1800, ease: 'Sine.in',
            onComplete: () => {
              sleigh.destroy();
              this.startBoss();
            },
          });
        });
      },
    });
  }

  // La magia navideña convierte a todos los gnomos en muñecos de nieve
  private christmasMagic(x: number, y: number): void {
    playSfx(this, 'magic');
    this.banner('¡Jo, jo, jo! ¡Gracias, duendes!', 'small');
    const ring = this.add.circle(x, y, 20, 0xffffff, 0).setStrokeStyle(16, 0xfff3a0, 0.9).setDepth(3400);
    this.tweens.add({ targets: ring, radius: 1400, alpha: 0, duration: 1100, onComplete: () => ring.destroy() });
    this.burst(x, y, 'star', 30);
    for (const g of this.gnomes) {
      if (!g.active) continue;
      const delay = Math.abs(g.x - x) * 0.7;
      this.time.delayedCall(delay, () => {
        this.burst(g.sprite.x, g.sprite.y - 100, 'snowflake', 18);
        g.toSnowman();
      });
    }
  }

  // ---------- Jefe ----------

  private startBoss(): void {
    this.setPhase('bossIntro');
    const boss = new Pumpkin(this, this, 1020, 580);
    boss.z = 700;
    boss.syncVisual();
    this.boss = boss;
    this.tweens.add({
      targets: boss, z: 0, duration: 700, ease: 'Quad.in', delay: 300,
      onUpdate: () => boss.syncVisual(),
      onComplete: () => {
        playSfx(this, 'bossCrash');
        this.cameras.main.shake(500, 0.02);
        this.burst(boss.x, boss.y - 20, 'snowflake', 30);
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
  }

  private bossName(): string {
    return this.level.boss.name.replace(/[¡!]/g, '');
  }

  spitSeeds(x: number, y: number, vx: number): void {
    for (const dy of [-60, 0, 60]) {
      this.projectiles.push(new Projectile(this, x, Phaser.Math.Clamp(y + dy, GROUND_TOP + 20, GROUND_BOTTOM - 10), 90, vx, 'seed'));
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
    // Lucecitas que titilan en el árbol
    for (let i = 0; i < 10; i++) {
      const s = this.add.image(boss.x + Phaser.Math.Between(-130, 130), boss.y - Phaser.Math.Between(60, 330), 'spark')
        .setDepth(boss.sprite.depth + 1).setScale(0.6).setTint([0xffd23f, 0xff4d6d, 0x3fa9f5][i % 3]);
      this.tweens.add({ targets: s, alpha: 0.1, duration: 300 + i * 40, yoyo: true, repeat: -1 });
    }
    this.flyStars(boss.x, boss.y - 200, 10);
    this.time.delayedCall(2000, () => {
      this.registry.set('boss', null);
      playSfx(this, 'win');
      this.heroes.forEach((h) => (h.frozen = true));
      this.registry.set('stars', (this.registry.get('stars') as number) + this.timeBonus);
      this.game.events.emit('victory', { stars: this.registry.get('stars'), time: this.elapsed, bonus: this.timeBonus });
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
        this.popGift();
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
      const active = this.gnomes.filter((g) => g.active).length;
      if (this.spawnT <= 0 && active < this.difficulty.maxGnomes) {
        this.spawnGnome();
        this.spawnT = this.difficulty.spawnEvery * Phaser.Math.FloatBetween(0.8, 1.2);
      }
      for (const g of this.gnomes) g.update(dt);
    }
    this.gnomes = this.gnomes.filter((g) => g.state !== 'gone');
    this.boss?.update(dt);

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

    // Agarrar regalos del piso
    for (const pk of this.pickups) {
      for (const h of this.heroes) {
        if (!pk.alive || h.carrying >= 0 || h.dizzy || !pk.touches(h.x, h.y, h.z)) continue;
        pk.alive = false;
        h.carrying = pk.color;
        playSfx(this, 'giftPop');
        pk.destroy();
      }
    }
    this.pickups = this.pickups.filter((p) => p.alive);
  }

  private checkFriendlyHit(p: Projectile): void {
    if (p.kind === 'snowball') {
      for (const g of this.gnomes) {
        if (!g.active) continue;
        if (Math.abs(p.x - g.x) < 60 && Math.abs(p.y - g.y) < 50 && Math.abs(p.z - (g.z + 80)) < 100) {
          g.hitBySnowball(Math.sign(p.vx));
          this.splat(p);
          return;
        }
      }
    }
    const b = this.boss;
    if (b && b.alive && b.state !== 'intro' && Math.abs(p.x - b.x) < Pumpkin.HALF_W && Math.abs(p.y - b.y) < Pumpkin.HALF_D + 30 && p.z < Pumpkin.HEIGHT) {
      if (p.kind === 'gift' && b.hit()) {
        playSfx(this, 'hit');
        this.burst(p.x, p.y - p.z, 'star', 12);
        this.cameras.main.shake(100, 0.006);
      } else {
        this.splat(p);
        if (p.kind === 'snowball') this.banner('¡Con regalos!', 'small');
      }
      p.alive = false;
    }
  }

  private splat(p: Projectile): void {
    playSfx(this, 'splat');
    this.burst(p.x, p.y - p.z, 'snowflake', 10);
    p.alive = false;
  }
}
