import Phaser from 'phaser';
import { GAME_H, GAME_W, type Difficulty } from '../config';
import { bigText, button } from './ui';
import { playSfx } from '../audio/sfx';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(): void {
    this.add.image(0, 0, 'space-bg-full').setOrigin(0, 0);
    for (let i = 0; i < 30; i++) {
      const s = this.add.image(Phaser.Math.Between(0, GAME_W), Phaser.Math.Between(0, GAME_H), 'spark')
        .setScale(Phaser.Math.FloatBetween(0.2, 0.5));
      this.tweens.add({ targets: s, alpha: 0.15, duration: Phaser.Math.Between(600, 1500), yoyo: true, repeat: -1 });
    }
    this.add.particles(GAME_W + 20, 0, 'dust', {
      y: { min: 0, max: GAME_H }, lifespan: 2600, speedX: { min: -700, max: -400 },
      scale: { min: 0.5, max: 1.4 }, alpha: { start: 0.6, end: 0.1 }, frequency: 100, quantity: 1,
    });

    bigText(this, GAME_W / 2, 80, 'EL SUERO DE LOS TITANES', 66, '#ffd23f');
    bigText(this, GAME_W / 2, 145, '¡Defendé la nave de los extraterrestres!', 32, '#9ff3ff');

    const heroes: [string, number, number, boolean][] = [
      ['luka-action', 170, 450, false], ['akira-fly', 410, 400, false], ['vera-idle', 640, 455, false],
      ['suri-carry', 870, 450, true], ['leon-idle', 1110, 450, true],
    ];
    for (const [key, x, y, flip] of heroes) {
      const parts: Phaser.GameObjects.Image[] = [this.add.image(0, 0, key).setScale(0.85).setFlipX(flip)];
      if (key.endsWith('carry')) parts.push(this.add.image(0, -128, 'rock-1').setScale(0.9));
      const e = this.add.container(x, y, parts);
      this.tweens.add({ targets: e, y: y - 18, duration: 700 + x / 3, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }

    // En iPhone no hay pantalla completa desde Safari: se explica cómo instalarlo
    const nav = navigator as Navigator & { standalone?: boolean };
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (ios && !nav.standalone) {
      bigText(this, GAME_W / 2, 195, 'Pantalla completa: tocá Compartir → «Agregar a inicio»', 24, '#ffffff').setName('ios-hint');
    }

    bigText(this, GAME_W / 2, 560, '¿Quién juega?', 34);
    const start = (d: Difficulty) => {
      playSfx(this, 'click');
      this.registry.set('difficulty', d);
      this.scene.start('Select');
    };
    button(this, GAME_W / 2 - 220, 640, 360, 90, 'Peques (4-5)', 0x2fb57a, () => start('peques')).setName('btn-peques');
    button(this, GAME_W / 2 + 220, 640, 360, 90, 'Grandes (6-9)', 0xff6a3d, () => start('grandes')).setName('btn-grandes');
  }
}
