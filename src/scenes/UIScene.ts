import Phaser from 'phaser';
import { GAME_H, GAME_W } from '../config';
import { touchState, touchTaps } from '../input/controls';
import { bigText, button } from './ui';
import type { BannerKind, LevelScene } from './LevelScene';
import { playSfx } from '../audio/sfx';

type TouchAction = 'attack' | 'jump' | 'fly' | 'dash';

interface VictoryInfo {
  stars: number;
  time: number;
  bonus: number;
  level: number;
  next: number; // 0 si era el último nivel
}

interface TouchButton {
  action: TouchAction;
  x: number;
  y: number;
  r: number;
  gfx: Phaser.GameObjects.Container;
  pointerId: number | null;
}

// Interfaz fija sobre el nivel: asteroides, reloj, estrellas, vuelo, jefe, carteles y controles táctiles.
export class UIScene extends Phaser.Scene {
  touchEnabled = false;
  buttons: TouchButton[] = [];
  bannerText = '';
  victoryShown = false;
  private starsText!: Phaser.GameObjects.Text;
  private giftsText!: Phaser.GameObjects.Text;
  private timeText!: Phaser.GameObjects.Text;
  private giftsGroup: Phaser.GameObjects.GameObject[] = [];
  private flyBar!: Phaser.GameObjects.Graphics;
  private bossBar!: Phaser.GameObjects.Graphics;
  private bossName!: Phaser.GameObjects.Text;
  private stick = { pointerId: null as number | null, bx: 0, by: 0 };
  private stickBase!: Phaser.GameObjects.Arc;
  private stickKnob!: Phaser.GameObjects.Arc;
  private offs: (() => void)[] = [];

  constructor() {
    super('UI');
  }

  create(): void {
    this.buttons = [];
    this.victoryShown = false;
    this.bannerText = '';

    // Asteroides en el cañón, reloj y estrellas
    const giftIcon = this.add.image(46, 46, 'rock-0').setScale(0.9);
    this.giftsText = bigText(this, 150, 48, '', 40, '#ffffff');
    const clock = this.add.image(250, 46, 'clock');
    this.timeText = bigText(this, 320, 48, '0:00', 34);
    this.giftsGroup = [giftIcon, this.giftsText, clock, this.timeText];
    const starIcon = this.add.image(46, 104, 'star').setScale(1.3);
    this.starsText = bigText(this, 106, 106, String(this.registry.get('stars') ?? 0), 36, '#ffd23f');
    const setGifts = () => this.giftsText.setText(`${this.registry.get('rocks')}/${this.registry.get('goal')}`);
    setGifts();

    const on = (event: string, fn: (...args: never[]) => void, emitter: Phaser.Events.EventEmitter) => {
      emitter.on(event, fn);
      this.offs.push(() => emitter.off(event, fn));
    };
    on('changedata-stars', (_p: unknown, v: number) => {
      this.starsText.setText(String(v));
      this.tweens.add({ targets: [starIcon, this.starsText], scale: 1.4, duration: 90, yoyo: true });
    }, this.registry.events);
    on('changedata-rocks', () => {
      setGifts();
      this.tweens.add({ targets: [giftIcon, this.giftsText], scale: 1.25, duration: 90, yoyo: true });
    }, this.registry.events);
    on('changedata-time', (_p: unknown, v: number) => {
      const s = Math.floor(v);
      this.timeText.setText(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
    }, this.registry.events);
    on('changedata-phase', (_p: unknown, v: string) => this.giftsGroup.forEach((o) => (o as Phaser.GameObjects.Image).setVisible(v === 'build')), this.registry.events);
    on('banner', (text: string, kind: BannerKind, sub: string) => this.showBanner(text, kind, sub), this.game.events);
    on('victory', (r: VictoryInfo) => this.showVictory(r), this.game.events);
    this.events.once('shutdown', () => {
      this.offs.forEach((f) => f());
      this.offs = [];
      Object.assign(touchState, { x: 0, y: 0, jump: false, attack: false, fly: false, dash: false });
    });

    bigText(this, GAME_W - 205, 30, 'VUELO', 24);
    this.flyBar = this.add.graphics();
    this.bossBar = this.add.graphics();
    this.bossName = bigText(this, GAME_W / 2, 150, '', 28).setVisible(false);

    const params = new URLSearchParams(window.location.search);
    this.touchEnabled = this.sys.game.device.input.touch || params.has('touch');
    if (this.touchEnabled) this.createTouchControls();
  }

  // ---------- Carteles ----------

  private showBanner(text: string, kind: BannerKind, sub: string): void {
    this.bannerText = text;
    const size = kind === 'small' ? 46 : kind === 'boss' ? 78 : 64;
    const color = kind === 'boss' ? '#ff4d6d' : '#ffd23f';
    const y = kind === 'small' ? 230 : 300;
    const t = bigText(this, GAME_W / 2, y, text, size, color).setScale(0).setDepth(100);
    const parts: Phaser.GameObjects.GameObject[] = [t];
    if (sub) parts.push(bigText(this, GAME_W / 2, y + 80, sub, 36).setDepth(100).setAlpha(0));
    this.tweens.add({ targets: t, scale: 1, duration: 300, ease: 'Back.out' });
    if (sub) this.tweens.add({ targets: parts[1], alpha: 1, duration: 300, delay: 300 });
    const stay = kind === 'small' ? 1200 : 2000;
    this.tweens.add({ targets: parts, alpha: 0, duration: 300, delay: stay, onComplete: () => parts.forEach((p) => p.destroy()) });
  }

  private showVictory(r: VictoryInfo): void {
    this.victoryShown = true;
    const panel = this.add.graphics().setDepth(200);
    panel.fillStyle(0x0b0f2e, 0.85);
    panel.lineStyle(4, 0x5fe3ff, 0.9);
    panel.strokeRoundedRect(240, 110, 800, 500, 40);
    panel.fillRoundedRect(240, 110, 800, 500, 40);
    const title = bigText(this, GAME_W / 2, 190, `¡GANASTE EL NIVEL ${r.level}!`, 64, '#ffd23f').setDepth(201);
    this.tweens.add({ targets: title, scale: 1.08, duration: 500, yoyo: true, repeat: -1 });
    this.add.image(GAME_W / 2 - 90, 300, 'star').setScale(2.4).setDepth(201);
    bigText(this, GAME_W / 2 + 40, 304, `${r.stars}`, 72, '#ffd23f').setDepth(201);
    const s = Math.floor(r.time);
    bigText(this, GAME_W / 2, 380, `Tiempo ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}  ·  premio +${r.bonus} estrellas`, 30).setDepth(201);
    bigText(this, GAME_W / 2, 430, '¡Salvaste la nave!', 36).setDepth(201);
    const again = () => {
      playSfx(this, 'click');
      this.scene.stop('UI');
      this.scene.get('Level').scene.restart();
    };
    const menu = () => {
      playSfx(this, 'click');
      this.scene.stop('Level');
      this.scene.start('Title');
    };
    if (r.next) {
      const next = () => {
        playSfx(this, 'click');
        this.registry.set('level', r.next);
        this.scene.stop('UI');
        this.scene.get('Level').scene.restart();
      };
      button(this, GAME_W / 2 - 250, 530, 230, 84, 'Otra vez', 0x66bb6a, again).setDepth(202).setName('btn-again');
      button(this, GAME_W / 2, 530, 230, 84, 'Siguiente', 0x2fa6ff, next).setDepth(202).setName('btn-next');
      button(this, GAME_W / 2 + 250, 530, 230, 84, 'Menú', 0xff8a3d, menu).setDepth(202).setName('btn-menu');
    } else {
      button(this, GAME_W / 2 - 190, 530, 340, 90, 'Otra vez', 0x66bb6a, again).setDepth(202).setName('btn-again');
      button(this, GAME_W / 2 + 190, 530, 340, 90, 'Menú', 0xff8a3d, menu).setDepth(202).setName('btn-menu');
    }
  }

  // ---------- Controles táctiles ----------

  private createTouchControls(): void {
    this.input.addPointer(3);

    this.stickBase = this.add.circle(190, 560, 110, 0xffffff, 0.18).setStrokeStyle(6, 0xffffff, 0.5);
    this.stickKnob = this.add.circle(190, 560, 50, 0xffffff, 0.55);

    const defs: { action: TouchAction; x: number; y: number; r: number; color: number }[] = [
      { action: 'attack', x: 1130, y: 590, r: 82, color: 0xff4d6d },
      { action: 'jump', x: 960, y: 640, r: 60, color: 0x66bb6a },
      { action: 'fly', x: 1170, y: 420, r: 60, color: 0x3fa9f5 },
      { action: 'dash', x: 990, y: 480, r: 56, color: 0xff8a3d },
    ];
    for (const d of defs) {
      const gfx = this.add.container(d.x, d.y, [this.buttonIcon(d.action, d.r, d.color)]).setAlpha(0.8);
      this.buttons.push({ ...d, gfx, pointerId: null });
    }

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.onDown(p));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.onMove(p));
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.onUp(p));
    this.input.on('pointerupoutside', (p: Phaser.Input.Pointer) => this.onUp(p));
  }

  private buttonIcon(action: TouchAction, r: number, color: number): Phaser.GameObjects.Graphics {
    const g = this.add.graphics();
    g.fillStyle(0x2b1a5a, 0.35);
    g.fillCircle(3, 6, r);
    g.fillStyle(color, 1);
    g.fillCircle(0, 0, r);
    g.lineStyle(5, 0xffffff, 0.9);
    g.strokeCircle(0, 0, r - 4);
    g.fillStyle(0xffffff, 1);
    const s = r / 60;
    if (action === 'attack') {
      // Rayo de energía: palanca, rayo o tirar asteroide
      g.fillPoints([
        new Phaser.Math.Vector2(-34 * s, -6 * s), new Phaser.Math.Vector2(10 * s, -6 * s), new Phaser.Math.Vector2(10 * s, -20 * s),
        new Phaser.Math.Vector2(36 * s, 0), new Phaser.Math.Vector2(10 * s, 20 * s), new Phaser.Math.Vector2(10 * s, 6 * s),
        new Phaser.Math.Vector2(-34 * s, 6 * s),
      ], true);
      g.fillCircle(-34 * s, 0, 10 * s);
    } else if (action === 'jump') {
      g.fillTriangle(0, -30 * s, -26 * s, 4 * s, 26 * s, 4 * s);
      g.fillRect(-10 * s, 2 * s, 20 * s, 26 * s);
    } else if (action === 'fly') {
      g.fillEllipse(-16 * s, -4 * s, 34 * s, 18 * s);
      g.fillEllipse(16 * s, -4 * s, 34 * s, 18 * s);
      g.fillEllipse(-22 * s, 8 * s, 24 * s, 12 * s);
      g.fillEllipse(22 * s, 8 * s, 24 * s, 12 * s);
    } else {
      g.fillPoints([
        new Phaser.Math.Vector2(6 * s, -32 * s), new Phaser.Math.Vector2(-18 * s, 4 * s), new Phaser.Math.Vector2(-2 * s, 4 * s),
        new Phaser.Math.Vector2(-8 * s, 32 * s), new Phaser.Math.Vector2(18 * s, -6 * s), new Phaser.Math.Vector2(2 * s, -6 * s),
      ], true);
    }
    return g;
  }

  private buttonAt(x: number, y: number): TouchButton | undefined {
    // Zona de toque un poco más grande que el dibujo: dedos chicos, puntería imprecisa
    return this.buttons.find((b) => Phaser.Math.Distance.Between(x, y, b.x, b.y) < b.r * 1.25);
  }

  private onDown(p: Phaser.Input.Pointer): void {
    if (this.victoryShown) return;
    const b = this.buttonAt(p.x, p.y);
    if (b) {
      b.pointerId = p.id;
      touchState[b.action] = true;
      touchTaps[b.action] = true;
      b.gfx.setScale(0.9).setAlpha(1);
      return;
    }
    if (p.x < GAME_W * 0.5 && this.stick.pointerId === null) {
      this.stick = { pointerId: p.id, bx: p.x, by: Phaser.Math.Clamp(p.y, 200, GAME_H - 60) };
      this.stickBase.setPosition(this.stick.bx, this.stick.by);
      this.stickKnob.setPosition(this.stick.bx, this.stick.by);
    }
  }

  private onMove(p: Phaser.Input.Pointer): void {
    if (p.id !== this.stick.pointerId) return;
    const dx = p.x - this.stick.bx;
    const dy = p.y - this.stick.by;
    const max = 90;
    const len = Math.min(Math.hypot(dx, dy), max);
    const a = Math.atan2(dy, dx);
    this.stickKnob.setPosition(this.stick.bx + Math.cos(a) * len, this.stick.by + Math.sin(a) * len);
    const dead = 18;
    touchState.x = len > dead ? (Math.cos(a) * len) / max : 0;
    touchState.y = len > dead ? (Math.sin(a) * len) / max : 0;
  }

  private onUp(p: Phaser.Input.Pointer): void {
    for (const b of this.buttons) {
      if (b.pointerId === p.id) {
        b.pointerId = null;
        touchState[b.action] = false;
        b.gfx.setScale(1).setAlpha(0.8);
      }
    }
    if (p.id === this.stick.pointerId) {
      this.stick.pointerId = null;
      touchState.x = 0;
      touchState.y = 0;
      this.stickKnob.setPosition(this.stick.bx, this.stick.by);
    }
  }

  // ---------- Cada cuadro ----------

  update(): void {
    const level = this.scene.get('Level') as LevelScene;
    const hero = level.hero;
    if (!hero) return;

    // Medidor de vuelo con las dos alturas marcadas
    const g = this.flyBar;
    g.clear();
    const x = GAME_W - 330;
    const y = 52;
    g.fillStyle(0x2b1a5a, 0.6);
    g.fillRoundedRect(x - 4, y - 4, 258, 32, 14);
    g.fillStyle(hero.fuel > 0.15 ? 0x3fa9f5 : 0xff4d6d, 1);
    g.fillRoundedRect(x, y, Math.max(24, 250 * hero.fuel), 24, 12);
    for (let i = 1; i <= 2; i++) {
      g.fillStyle(hero.flyLevel >= i ? 0xffd23f : 0xffffff, hero.flyLevel >= i ? 1 : 0.35);
      g.fillCircle(x + 276 + (i - 1) * 26, y + 12, 10);
    }

    // Barra del jefe
    const boss = this.registry.get('boss') as { name: string; hp: number; max: number } | null;
    this.bossBar.clear();
    this.bossName.setVisible(!!boss);
    if (boss) {
      this.bossName.setText(boss.name);
      const bx = GAME_W / 2 - 300;
      this.bossBar.fillStyle(0x2b1a5a, 0.7);
      this.bossBar.fillRoundedRect(bx - 6, 174, 612, 36, 16);
      this.bossBar.fillStyle(0xff4d6d, 1);
      this.bossBar.fillRoundedRect(bx, 180, Math.max(20, (600 * boss.hp) / boss.max), 24, 12);
    }
  }
}
