import Phaser from 'phaser';
import { GAME_H, GAME_W, type Difficulty } from '../config';
import { bigText, button, skyGradient } from './ui';
import { playSfx } from '../audio/sfx';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(): void {
    skyGradient(this, GAME_W, GAME_H, 0x2a3a8c, 0xb9c8f5);
    for (let i = 0; i < 40; i++) {
      const s = this.add.image(Phaser.Math.Between(0, GAME_W), Phaser.Math.Between(0, GAME_H), 'star')
        .setScale(Phaser.Math.FloatBetween(0.3, 0.7)).setAlpha(0.6);
      this.tweens.add({ targets: s, alpha: 0.15, duration: Phaser.Math.Between(600, 1500), yoyo: true, repeat: -1 });
    }
    this.add.particles(0, -10, 'snowflake', {
      x: { min: 0, max: GAME_W }, lifespan: 9000, speedY: { min: 40, max: 90 }, speedX: { min: -25, max: 25 },
      scale: { min: 0.3, max: 0.9 }, frequency: 60, quantity: 1,
    }).setDepth(50);

    bigText(this, GAME_W / 2, 80, 'EL SUERO DE LOS TITANES', 66, '#ffd23f');
    bigText(this, GAME_W / 2, 145, '¡Ayudá a los superduendes a salvar la Navidad!', 32);

    const elves: [string, number, number, boolean][] = [
      ['luka-idle', 230, 450, false], ['akira-fly', 520, 400, false], ['suri-carry', 790, 450, true], ['leon-idle', 1060, 450, true],
    ];
    for (const [key, x, y, flip] of elves) {
      const parts: Phaser.GameObjects.Image[] = [this.add.image(0, 0, key).setScale(0.85).setFlipX(flip)];
      if (key.endsWith('carry')) parts.push(this.add.image(0, -232, 'gift-1').setScale(0.9));
      const e = this.add.container(x, y, parts);
      this.tweens.add({ targets: e, y: y - 18, duration: 700 + x / 3, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }

    bigText(this, GAME_W / 2, 560, '¿Quién juega?', 34);
    const start = (d: Difficulty) => {
      playSfx(this, 'click');
      this.registry.set('difficulty', d);
      this.scene.start('Select');
    };
    button(this, GAME_W / 2 - 220, 640, 360, 90, 'Peques (4-5)', 0x66bb6a, () => start('peques')).setName('btn-peques');
    button(this, GAME_W / 2 + 220, 640, 360, 90, 'Grandes (6-9)', 0xff8a3d, () => start('grandes')).setName('btn-grandes');
  }
}
