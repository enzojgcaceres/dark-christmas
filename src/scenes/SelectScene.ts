import Phaser from 'phaser';
import { GAME_H, GAME_W } from '../config';
import { HERO_DISPLAY as DISPLAY, HERO_NAMES, LOOKS, type HeroName } from '../art/textures';
import { bigText, button } from './ui';
import { playSfx } from '../audio/sfx';

// Elegir héroe: tocar uno (o flechas + Enter/Espacio/Z) y arranca el nivel.
export class SelectScene extends Phaser.Scene {
  selected = 0;
  chosen: HeroName | null = null;
  private cards: Phaser.GameObjects.Container[] = [];
  private frames: Phaser.GameObjects.Graphics[] = [];

  constructor() {
    super('Select');
  }

  create(): void {
    this.cards = [];
    this.frames = [];
    this.chosen = null;
    const prev = this.registry.get('hero') as HeroName | undefined;
    this.selected = Math.max(0, HERO_NAMES.indexOf(prev ?? 'akira'));

    this.add.image(0, 0, 'space-bg-full').setOrigin(0, 0);
    this.add.particles(GAME_W + 20, 0, 'dust', {
      y: { min: 0, max: GAME_H }, lifespan: 2600, speedX: { min: -700, max: -400 },
      scale: { min: 0.5, max: 1.4 }, alpha: { start: 0.6, end: 0.1 }, frequency: 120, quantity: 1,
    });
    bigText(this, GAME_W / 2, 70, '¿Con quién jugás?', 64, '#ffd23f');

    HERO_NAMES.forEach((name, i) => {
      const x = 140 + i * 250;
      const y = 380;
      const frame = this.add.graphics();
      const img = this.add.image(0, 30, `${name}-idle`).setScale(0.9);
      const label = bigText(this, 0, 205, DISPLAY[name], 42);
      const card = this.add.container(x, y, [frame, img, label]).setSize(226, 460);
      card.setInteractive({ useHandCursor: true });
      card.on('pointerover', () => this.highlight(i));
      card.on('pointerdown', () => {
        this.highlight(i);
        this.choose();
      });
      this.tweens.add({ targets: img, y: 14, duration: 600 + i * 90, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.cards.push(card);
      this.frames.push(frame);
    });
    this.highlight(this.selected);

    button(this, 110, 60, 180, 64, 'Volver', 0x7b6bd6, () => {
      playSfx(this, 'click');
      this.scene.start('Title');
    }).setName('btn-back');

    const kb = this.input.keyboard;
    if (kb) {
      const keys = (codes: string[]) => codes.map((c) => kb.addKey(c, true, false));
      this.keys = { left: keys(['LEFT', 'A']), right: keys(['RIGHT', 'D']), ok: keys(['ENTER', 'SPACE', 'Z', 'J']) };
    }
  }

  private keys: { left: Phaser.Input.Keyboard.Key[]; right: Phaser.Input.Keyboard.Key[]; ok: Phaser.Input.Keyboard.Key[] } | null = null;

  update(): void {
    if (!this.keys) return;
    const n = HERO_NAMES.length;
    const just = (ks: Phaser.Input.Keyboard.Key[]) => ks.some((k) => Phaser.Input.Keyboard.JustDown(k));
    if (just(this.keys.left)) this.highlight((this.selected + n - 1) % n, true);
    if (just(this.keys.right)) this.highlight((this.selected + 1) % n, true);
    if (just(this.keys.ok)) this.choose();
  }

  private highlight(i: number, sound = false): void {
    if (this.chosen) return;
    if (sound && i !== this.selected) playSfx(this, 'click');
    this.selected = i;
    this.frames.forEach((g, j) => {
      const on = j === i;
      const color = LOOKS[HERO_NAMES[j]].suit;
      g.clear();
      g.fillStyle(0x0b0f2e, on ? 0.75 : 0.5);
      g.fillRoundedRect(-113, -220, 226, 460, 26);
      g.lineStyle(on ? 8 : 3, on ? 0x5fe3ff : color, 1);
      g.strokeRoundedRect(-113, -220, 226, 460, 26);
      this.cards[j].setScale(on ? 1.06 : 0.94);
    });
  }

  private choose(): void {
    if (this.chosen) return;
    const name = HERO_NAMES[this.selected];
    this.chosen = name;
    this.registry.set('hero', name);
    playSfx(this, 'magic');
    const card = this.cards[this.selected];
    const img = card.list[1] as Phaser.GameObjects.Image;
    img.setTexture(`${name}-jump`);
    this.tweens.add({ targets: card, y: card.y - 40, duration: 220, yoyo: true, ease: 'Quad.out' });
    const p = this.add.particles(card.x, card.y - 40, 'star', {
      speed: { min: 200, max: 420 }, lifespan: 700, scale: { start: 1, end: 0 }, gravityY: 400, emitting: false,
    }).setDepth(100);
    p.explode(20);
    const t = bigText(this, GAME_W / 2, GAME_H - 60, `¡Vamos, ${DISPLAY[name]}!`, 54, '#ffd23f').setScale(0);
    this.tweens.add({ targets: t, scale: 1, duration: 300, ease: 'Back.out' });
    this.time.delayedCall(900, () => this.scene.start('Level'));
  }
}
