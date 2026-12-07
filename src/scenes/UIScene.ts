import Phaser from 'phaser';
import { GAME_H, GAME_W } from '../config';
import { touchState } from '../input/controls';
import { bigText } from './ui';
import type { LevelScene } from './LevelScene';

type TouchAction = 'attack' | 'jump' | 'fly' | 'dash';

interface TouchButton {
  action: TouchAction;
  x: number;
  y: number;
  r: number;
  gfx: Phaser.GameObjects.Container;
  pointerId: number | null;
}

// Interfaz fija sobre el nivel: vidas, estrellas, medidor de vuelo y controles táctiles.
export class UIScene extends Phaser.Scene {
  touchEnabled = false;
  buttons: TouchButton[] = [];
  private starsText!: Phaser.GameObjects.Text;
  private flyBar!: Phaser.GameObjects.Graphics;
  private stick = { pointerId: null as number | null, bx: 0, by: 0 };
  private stickBase!: Phaser.GameObjects.Arc;
  private stickKnob!: Phaser.GameObjects.Arc;

  constructor() {
    super('UI');
  }

  create(): void {
    for (let i = 0; i < 3; i++) this.add.image(46 + i * 48, 44, 'heart');

    const starIcon = this.add.image(60, 104, 'star').setScale(1.3);
    this.starsText = bigText(this, 130, 104, '0', 40, '#ffd23f');
    this.registry.events.on('changedata-stars', (_p: unknown, v: number) => {
      this.starsText.setText(String(v));
      this.tweens.add({ targets: [starIcon, this.starsText], scale: 1.5, duration: 90, yoyo: true });
    });
    this.events.once('shutdown', () => this.registry.events.off('changedata-stars'));

    bigText(this, GAME_W - 210, 40, 'VUELO', 26);
    this.flyBar = this.add.graphics();

    const params = new URLSearchParams(window.location.search);
    this.touchEnabled = this.sys.game.device.input.touch || params.has('touch');
    if (this.touchEnabled) this.createTouchControls();
  }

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
    this.events.once('shutdown', () => Object.assign(touchState, { x: 0, y: 0, jump: false, attack: false, fly: false, dash: false }));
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
      // puño
      g.fillRoundedRect(-26 * s, -20 * s, 46 * s, 40 * s, 12 * s);
      g.fillRoundedRect(-36 * s, -8 * s, 16 * s, 26 * s, 6 * s);
      g.fillStyle(color, 1);
      for (let i = 0; i < 3; i++) g.fillRect((-14 + i * 12) * s, -20 * s, 2.5 * s, 16 * s);
    } else if (action === 'jump') {
      g.fillTriangle(0, -30 * s, -26 * s, 4 * s, 26 * s, 4 * s);
      g.fillRect(-10 * s, 2 * s, 20 * s, 26 * s);
    } else if (action === 'fly') {
      // alas
      g.fillEllipse(-16 * s, -4 * s, 34 * s, 18 * s);
      g.fillEllipse(16 * s, -4 * s, 34 * s, 18 * s);
      g.fillEllipse(-22 * s, 8 * s, 24 * s, 12 * s);
      g.fillEllipse(22 * s, 8 * s, 24 * s, 12 * s);
    } else {
      // rayo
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
    const b = this.buttonAt(p.x, p.y);
    if (b) {
      b.pointerId = p.id;
      touchState[b.action] = true;
      b.gfx.setScale(0.9).setAlpha(1);
      return;
    }
    if (p.x < GAME_W * 0.5 && this.stick.pointerId === null) {
      // El joystick aparece donde apoyás el dedo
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

  update(): void {
    const level = this.scene.get('Level') as LevelScene;
    const fuel = level.hero?.fuel ?? 1;
    const g = this.flyBar;
    g.clear();
    const x = GAME_W - 280;
    const y = 64;
    g.fillStyle(0x2b1a5a, 0.6);
    g.fillRoundedRect(x - 4, y - 4, 248, 32, 14);
    g.fillStyle(fuel > 0.15 ? 0x3fa9f5 : 0xff4d6d, 1);
    g.fillRoundedRect(x, y, Math.max(24, 240 * fuel), 24, 12);
  }
}
