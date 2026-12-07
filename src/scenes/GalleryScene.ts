import Phaser from 'phaser';
import { GAME_W } from '../config';
import { CRAB_POSES, HERO_POSES, MONKEY_POSES } from '../art/textures';
import { bigText, skyGradient } from './ui';

// Galería de personajes para revisar los dibujos: abrí el juego con ?galeria
export class GalleryScene extends Phaser.Scene {
  constructor() {
    super('Gallery');
  }

  create(): void {
    skyGradient(this, GAME_W, 720);
    const page = Number(new URLSearchParams(location.search).get('galeria') || 0);
    if (page === 1) {
      bigText(this, GAME_W / 2, 30, 'Monitos y Cangrejón Chatarra', 30);
      MONKEY_POSES.forEach((p, i) => {
        this.add.image(110 + i * 205, 200, `monkey-${p}`);
        this.add.image(110 + i * 205, 400, `monkeyb-${p}`).setScale(0.8);
      });
      CRAB_POSES.forEach((p, i) => this.add.image(170 + i * 315, 600, `crab-${p}`).setScale(0.7));
      return;
    }
    bigText(this, GAME_W / 2, 30, 'Akira · Luka · Suri', 30);
    ['akira', 'luka', 'suri'].forEach((h, row) => {
      HERO_POSES.forEach((p, i) => this.add.image(110 + i * 205, 170 + row * 220, `${h}-${p}`).setScale(0.85));
    });
  }
}
