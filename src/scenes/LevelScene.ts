import Phaser from 'phaser';
import { DIFFICULTY, GAME_H, GAME_W, GROUND_BOTTOM, GROUND_TOP, type Difficulty, type DifficultySettings } from '../config';
import { Controls } from '../input/controls';
import { Hero, type HeroWorld } from '../entities/Hero';
import { Crate } from '../entities/Crate';
import { Monkey, type MonkeyWorld } from '../entities/Monkey';
import { Crab, type BossWorld } from '../entities/Crab';
import { Projectile } from '../entities/Projectile';
import { Pickup } from '../entities/Pickup';
import { playSfx } from '../audio/sfx';
import { bigText, skyGradient } from './ui';
import { LEVEL1 } from '../levels/level1';
import type { LevelData, WaveData } from '../levels/types';

export type BannerKind = 'big' | 'small' | 'boss';

export class LevelScene extends Phaser.Scene implements HeroWorld, MonkeyWorld, BossWorld {
  data_!: LevelData;
  difficulty!: DifficultySettings;
  hero!: Hero;
  crates: Crate[] = [];
  monkeys: Monkey[] = [];
  projectiles: Projectile[] = [];
  pickups: Pickup[] = [];
  crab: Crab | null = null;
  lives = 3;
  checkpointX = 0;
  waveIndex = 0;
  activeWave: WaveData | null = null;
  pendingSpawns = 0;
  bossStarted = false;
  won = false;
  arenaMin = 0;
  arenaMax = 0;
  private lock: [number, number] | null = null;
  private attackers = new Set<Monkey>();
  private flags: { x: number; img: Phaser.GameObjects.Image; on: boolean }[] = [];
  private controls!: Controls;
  private arrow!: Phaser.GameObjects.Image;

  constructor() {
    super('Level');
  }

  create(): void {
    const d = (this.registry.get('difficulty') as Difficulty) ?? 'grandes';
    this.difficulty = DIFFICULTY[d];
    this.data_ = LEVEL1;
    this.crates = [];
    this.monkeys = [];
    this.projectiles = [];
    this.pickups = [];
    this.crab = null;
    this.flags = [];
    this.attackers.clear();
    this.lock = null;
    this.activeWave = null;
    this.waveIndex = 0;
    this.pendingSpawns = 0;
    this.bossStarted = false;
    this.won = false;
    this.lives = this.difficulty.lives;
    this.checkpointX = this.data_.start.x;
    this.arenaMin = this.data_.boss.arenaMin;
    this.arenaMax = this.data_.boss.arenaMax;
    this.registry.set('stars', 0);
    this.registry.set('lives', this.lives);
    this.registry.set('boss', null);

    this.buildCity();
    this.buildLevel();

    this.hero = new Hero(this, this, 'akira', this.data_.start.x, this.data_.start.y);
    this.controls = new Controls(this, 0, true);

    this.arrow = this.add.image(0, 300, 'arrow').setScrollFactor(0).setDepth(5000).setVisible(false);
    this.arrow.setPosition(GAME_W - 110, 300);
    this.tweens.add({ targets: this.arrow, x: GAME_W - 80, duration: 400, yoyo: true, repeat: -1 });

    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.data_.worldW, GAME_H);
    cam.startFollow(this.hero.sprite, true, 0.12, 0, -120, 0);
    cam.fadeIn(300);

    this.scene.launch('UI');
    this.time.delayedCall(300, () => this.banner(`Nivel ${this.data_.number}: ${this.data_.name}`, 'big'));
  }

  // ---------- Mundo ----------

  private buildCity(): void {
    skyGradient(this, GAME_W, GAME_H).setScrollFactor(0).setDepth(-100);
    for (let i = 0; i < 12; i++) {
      const c = this.add.image(i * 600 + Phaser.Math.Between(0, 200), Phaser.Math.Between(50, 170), 'cloud')
        .setScrollFactor(0.3).setDepth(-90).setScale(Phaser.Math.FloatBetween(0.7, 1.3));
      this.tweens.add({ targets: c, x: c.x + 60, duration: 6000, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    const kinds = ['building-a', 'building-b', 'building-c'];
    let x = -40;
    let i = 0;
    while (x < this.data_.worldW + 200) {
      const key = kinds[i % kinds.length];
      this.add.image(x, GROUND_TOP + 4, key).setOrigin(0, 1).setDepth(-50);
      x += this.textures.get(key).getSourceImage().width - 30;
      i++;
    }
    this.add.tileSprite(0, GROUND_TOP - 8, this.data_.worldW, 24, 'curb').setOrigin(0, 0).setDepth(-10);
    this.add.tileSprite(0, GROUND_TOP + 16, this.data_.worldW, GAME_H - GROUND_TOP, 'ground').setOrigin(0, 0).setDepth(-20);
  }

  private buildLevel(): void {
    for (const p of this.data_.pits) {
      this.add.image(p.x, GROUND_TOP + 16, 'pit').setOrigin(0, 0).setDisplaySize(p.w, GAME_H - GROUND_TOP - 16).setDepth(-15);
      if (p.hint) {
        const t = bigText(this, p.x - 90, GROUND_TOP - 60, p.hint, 40, '#ffd23f').setDepth(-5);
        this.tweens.add({ targets: t, y: t.y - 12, duration: 500, yoyo: true, repeat: -1 });
      }
    }
    for (const x of this.data_.checkpoints) {
      const img = this.add.image(x, GROUND_TOP + 10, 'flag-off').setOrigin(0.15, 1).setDepth(-4);
      this.flags.push({ x, img, on: false });
    }
    for (const c of this.data_.crates) this.crates.push(new Crate(this, c.x, c.y, this.difficulty.crateHp, c.loot));
    for (const s of this.data_.stars) this.pickups.push(new Pickup(this, s.x, s.y, s.z, 'star'));
  }

  minX(): number {
    return this.lock ? this.lock[0] : 0;
  }

  maxX(): number {
    return this.lock ? this.lock[1] : this.data_.worldW;
  }

  banner(text: string, kind: BannerKind = 'big', sub = ''): void {
    this.game.events.emit('banner', text, kind, sub);
  }

  // ---------- Golpes del héroe ----------

  resolveHit(hero: Hero): void {
    let hitAny = false;
    for (const c of this.crates) {
      if (!c.alive || !hero.reaches(c.x, c.y, c.z)) continue;
      hitAny = true;
      this.sparks(c.x, c.y - 50);
      if (c.hit(hero.facing)) this.breakCrate(c);
    }
    for (const m of this.monkeys) {
      if (!m.alive || !hero.reaches(m.x, m.y, m.z)) continue;
      hitAny = true;
      this.sparks(m.x, m.y - 110);
      if (m.hit(hero.facing)) this.monkeyDown(m);
    }
    if (this.crab && this.crab.alive && hero.reaches(this.crab.x, this.crab.y, 0, Crab.HALF_W - 40, Crab.HALF_D)) {
      hitAny = true;
      if (this.crab.hit()) this.sparks(hero.x + hero.facing * 120, hero.y - 120);
      else this.sparks(hero.x + hero.facing * 120, hero.y - 120, 0x9aa5b1); // ¡clanc! (mientras embiste)
    }
    if (hitAny) {
      playSfx(this, 'hit');
      this.cameras.main.shake(80, 0.004);
    }
  }

  private sparks(x: number, y: number, tint = 0xffd23f): void {
    const p = this.add.particles(x, y, 'spark', {
      speed: { min: 120, max: 320 }, lifespan: 320, scale: { start: 0.9, end: 0 }, emitting: false,
      tint: [0xffffff, tint, 0xff8fab],
    }).setDepth(2000);
    p.explode(12);
    this.time.delayedCall(400, () => p.destroy());
  }

  private starBurst(x: number, y: number, n = 16): void {
    const p = this.add.particles(x, y, 'star', {
      speed: { min: 200, max: 460 }, lifespan: 800, scale: { start: 1.1, end: 0 }, rotate: { start: 0, end: 360 },
      gravityY: 500, emitting: false,
    }).setDepth(2000);
    p.explode(n);
    this.time.delayedCall(900, () => p.destroy());
  }

  // Estrellas que vuelan al contador de arriba
  private flyStars(x: number, y: number, n: number): void {
    const cam = this.cameras.main;
    for (let i = 0; i < n; i++) {
      const s = this.add.image(x, y, 'star').setDepth(3000).setScale(1.2);
      this.tweens.add({
        targets: s, x: cam.scrollX + 70, y: 150, scale: 0.6, delay: i * 110, duration: 600, ease: 'Cubic.in',
        onComplete: () => {
          s.destroy();
          this.addStars(1);
        },
      });
    }
  }

  addStars(n: number): void {
    playSfx(this, 'star');
    this.registry.set('stars', (this.registry.get('stars') as number) + n);
  }

  private breakCrate(c: Crate): void {
    playSfx(this, 'break');
    this.starBurst(c.x, c.y - 45);
    this.tweens.add({ targets: c.sprite, scale: 0, angle: 360, duration: 300, onComplete: () => c.destroy() });
    if (c.loot === 'heart') this.pickups.push(new Pickup(this, c.x, c.y, 0, 'heart'));
    else this.flyStars(c.x, c.y - 60, 3);
  }

  private monkeyDown(m: Monkey): void {
    playSfx(this, 'enemyDown');
    this.attackers.delete(m);
    this.starBurst(m.x, m.y - 100, 10);
    this.flyStars(m.x, m.y - 120, 2);
  }

  // ---------- Monitos ----------

  requestToken(m: Monkey): boolean {
    if (this.attackers.size >= this.difficulty.maxAttackers) return false;
    this.attackers.add(m);
    return true;
  }

  releaseToken(m: Monkey): void {
    this.attackers.delete(m);
  }

  throwBanana(m: Monkey): void {
    playSfx(this, 'throw');
    this.projectiles.push(new Projectile(this, m.x + m.facing * 60, m.y, 90, m.facing * this.difficulty.bananaSpeed, 'banana'));
  }

  throwBolt(x: number, y: number, vx: number): void {
    for (const dy of [-60, 0, 60]) {
      this.projectiles.push(new Projectile(this, x, Phaser.Math.Clamp(y + dy, GROUND_TOP + 20, GROUND_BOTTOM - 10), 80, vx, 'bolt'));
    }
  }

  private startWave(w: WaveData): void {
    this.activeWave = w;
    this.lock = [w.lockX, w.lockX + GAME_W];
    this.cameras.main.setBounds(w.lockX, 0, GAME_W, GAME_H);
    this.banner('¡Cuidado, monitos!', 'small');
    const n = Math.max(1, Math.ceil(w.spawns.length * this.difficulty.waveScale));
    const spawns = w.spawns.slice(0, n);
    this.pendingSpawns = spawns.length;
    for (const s of spawns) {
      this.time.delayedCall(s.delay * 1000 + 400, () => {
        const x = s.side === 'right' ? w.lockX + GAME_W + 80 : w.lockX - 80;
        const y = Phaser.Math.Between(GROUND_TOP + 50, GROUND_BOTTOM - 40);
        this.monkeys.push(new Monkey(this, this, s.kind, x, y));
        this.pendingSpawns--;
      });
    }
  }

  private checkWave(): void {
    if (!this.activeWave || this.pendingSpawns > 0) return;
    if (this.monkeys.some((m) => m.alive)) return;
    this.activeWave = null;
    this.lock = null;
    this.cameras.main.setBounds(0, 0, this.data_.worldW, GAME_H);
    this.banner('¡Muy bien! ¡Seguí!', 'small');
    playSfx(this, 'checkpoint');
    this.arrow.setVisible(true);
    this.time.delayedCall(3500, () => this.arrow.setVisible(false));
  }

  // ---------- Jefe ----------

  private startBoss(): void {
    this.bossStarted = true;
    const b = this.data_.boss;
    this.lock = [b.arenaMin, b.arenaMax];
    this.cameras.main.setBounds(b.arenaMin, 0, b.arenaMax - b.arenaMin, GAME_H);
    this.hero.frozen = true;
    this.hero.flyLevel = 0;
    this.hero.z = 0;
    const crab = new Crab(this, this, b.arenaMax - 300, 560);
    crab.z = 700;
    crab.syncVisual();
    this.crab = crab;
    this.tweens.add({
      targets: crab, z: 0, duration: 700, ease: 'Quad.in', delay: 400,
      onUpdate: () => crab.syncVisual(),
      onComplete: () => {
        playSfx(this, 'bossCrash');
        this.cameras.main.shake(500, 0.02);
        this.starBurst(crab.x, crab.y - 20, 12);
        this.time.delayedCall(300, () => {
          playSfx(this, 'bossRoar');
          this.banner(b.name, 'boss', b.tip);
        });
        this.time.delayedCall(2600, () => {
          this.hero.frozen = false;
          crab.startFight();
          this.registry.set('boss', { name: b.name.replace(/[¡!]/g, ''), hp: crab.hp, max: crab.maxHp });
        });
      },
    });
  }

  onBossHit(hp: number, max: number): void {
    this.registry.set('boss', { name: this.data_.boss.name.replace(/[¡!]/g, ''), hp: Math.max(0, hp), max });
  }

  onBossDefeated(): void {
    const crab = this.crab!;
    this.won = true;
    this.hero.invuln = 99;
    this.projectiles.forEach((p) => p.destroy());
    this.projectiles = [];
    playSfx(this, 'bossCrash');
    this.cameras.main.shake(700, 0.015);
    for (let i = 0; i < 5; i++) {
      this.time.delayedCall(i * 220, () => this.starBurst(crab.x + Phaser.Math.Between(-140, 140), crab.y - Phaser.Math.Between(40, 200), 14));
    }
    this.tweens.add({ targets: crab.sprite, alpha: 0, scale: 0.2, angle: 30, duration: 1200, delay: 300 });
    this.tweens.add({ targets: crab.shadow, alpha: 0, duration: 1200, delay: 300 });
    this.flyStars(crab.x, crab.y - 150, 10);
    this.time.delayedCall(1800, () => {
      this.registry.set('boss', null);
      playSfx(this, 'win');
      this.hero.frozen = true;
      this.game.events.emit('victory', this.registry.get('stars'));
    });
  }

  // ---------- Vidas ----------

  onHeroDown(hero: Hero): void {
    hero.frozen = true;
    playSfx(this, 'loseLife');
    this.tweens.add({ targets: hero.sprite, angle: 360 * 2, scale: 0.6, alpha: 0.3, duration: 900 });
    this.lives -= 1;
    if (this.lives <= 0) {
      // Castigo suave: nunca se reinicia todo. Se recargan las vidas y se sigue desde la bandera.
      this.lives = this.difficulty.lives;
      this.banner('¡Otra vez! ¡Vos podés!', 'big');
    } else {
      this.banner('¡Perdiste una vida!', 'big');
    }
    this.registry.set('lives', this.lives);
    this.time.delayedCall(1600, () => {
      this.projectiles.forEach((p) => p.destroy());
      this.projectiles = [];
      let x = this.checkpointX;
      if (this.crab && this.crab.alive) x = this.arenaMin + 200;
      else if (this.lock) x = this.lock[0] + 200;
      hero.respawn(x, 560);
      this.cameras.main.flash(250, 255, 255, 255);
    });
  }

  private fallInPit(pitX: number): void {
    const hero = this.hero;
    hero.frozen = true;
    playSfx(this, 'fall');
    this.tweens.add({ targets: hero, z: -140, duration: 600, ease: 'Quad.in' });
    this.tweens.add({
      targets: hero.sprite, scale: 0.3, alpha: 0, duration: 600,
      onComplete: () => {
        hero.hearts -= 1;
        if (hero.hearts <= 0) {
          hero.hearts = 0;
          this.onHeroDown(hero);
          return;
        }
        const hearts = hero.hearts;
        hero.respawn(pitX - 90, hero.y);
        hero.hearts = hearts;
        playSfx(this, 'hurt');
      },
    });
  }

  // ---------- Cada cuadro ----------

  update(_t: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.05);
    const hero = this.hero;
    hero.update(dt, this.controls.read());

    if (!hero.frozen && !this.won) {
      // Pozos: solo te caés si estás en el piso
      if (hero.onGround) {
        const pit = this.data_.pits.find((p) => hero.x > p.x + 20 && hero.x < p.x + p.w - 20);
        if (pit) this.fallInPit(pit.x);
      }
      // Banderas
      for (const f of this.flags) {
        if (!f.on && hero.x > f.x) {
          f.on = true;
          f.img.setTexture('flag-on');
          this.checkpointX = f.x;
          playSfx(this, 'checkpoint');
          this.banner('¡Bandera!', 'small');
          this.tweens.add({ targets: f.img, scaleY: 1.2, duration: 120, yoyo: true });
        }
      }
      // Oleadas y jefe
      const w = this.data_.waves[this.waveIndex];
      if (!this.activeWave && w && hero.x > w.trigger) {
        this.waveIndex++;
        this.startWave(w);
      }
      if (!this.activeWave && !this.bossStarted && hero.x > this.data_.boss.trigger) this.startBoss();
    }

    for (const m of this.monkeys) m.update(dt);
    this.monkeys = this.monkeys.filter((m) => m.alive || m.sprite.active);
    this.checkWave();
    this.crab?.update(dt);

    for (const p of this.projectiles) {
      p.update(dt);
      const hit = Math.abs(p.x - hero.x) < 50 && Math.abs(p.y - hero.y) < 40 && hero.z < 110;
      if (hit && hero.takeDamage(p.x)) p.alive = false;
      if (p.traveled > 1100) p.alive = false;
      if (!p.alive) p.destroy();
    }
    this.projectiles = this.projectiles.filter((p) => p.alive);

    for (const pk of this.pickups) {
      if (!pk.alive || !pk.touches(hero.x, hero.y, hero.z)) continue;
      pk.alive = false;
      if (pk.kind === 'star') {
        this.addStars(1);
        this.sparks(pk.x, pk.y - pk.z - 20);
      } else {
        hero.heal(1);
        playSfx(this, 'heart');
      }
      this.tweens.add({ targets: pk.sprite, scale: 0, y: pk.sprite.y - 60, duration: 250, onComplete: () => pk.destroy() });
    }
    this.pickups = this.pickups.filter((p) => p.alive);
  }
}
