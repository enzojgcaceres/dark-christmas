import Phaser from 'phaser';
import { GAME_H, GAME_W, type Difficulty } from '../config';
import { bigText, button, skyGradient } from './ui';
import { playSfx } from '../audio/sfx';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(): void {
    skyGradient(this, GAME_W, GAME_H, 0x6a4bc4, 0xff9fb8);
    for (let i = 0; i < 40; i++) {
      const s = this.add.image(Phaser.Math.Between(0, GAME_W), Phaser.Math.Between(0, GAME_H), 'star')
        .setScale(Phaser.Math.FloatBetween(0.3, 0.8)).setAlpha(0.7);
      this.tweens.add({ targets: s, alpha: 0.15, duration: Phaser.Math.Between(600, 1500), yoyo: true, repeat: -1 });
    }

    bigText(this, GAME_W / 2, 100, 'EL SUERO DE LOS TITANES', 72, '#ffd23f');
    bigText(this, GAME_W / 2, 170, '¡Ayudá a Akira a salvar la ciudad!', 34);

    this.add.image(GAME_W / 2 - 330, 420, 'luka-idle').setScale(0.8);
    this.add.image(GAME_W / 2 + 330, 420, 'suri-idle').setScale(0.8).setFlipX(true);
    const akira = this.add.image(GAME_W / 2, 400, 'akira-fly').setScale(1.15);
    this.tweens.add({ targets: akira, y: 370, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    bigText(this, GAME_W / 2, 560, '¿Quién juega?', 34);
    const start = (d: Difficulty) => {
      playSfx(this, 'click');
      this.registry.set('difficulty', d);
      this.scene.start('Level');
    };
    button(this, GAME_W / 2 - 220, 640, 360, 90, 'Peques (4-5)', 0x66bb6a, () => start('peques')).setName('btn-peques');
    button(this, GAME_W / 2 + 220, 640, 360, 90, 'Grandes (6-9)', 0xff8a3d, () => start('grandes')).setName('btn-grandes');
  }
}
