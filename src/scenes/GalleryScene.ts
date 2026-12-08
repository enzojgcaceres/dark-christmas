import Phaser from 'phaser';
import { GAME_W } from '../config';
import { GNOME_POSES, HERO_NAMES, HERO_POSES, PUMPKIN_POSES } from '../art/textures';
import { bigText, skyGradient } from './ui';

// Galería para revisar los dibujos: ?galeria (duendes), ?galeria=1 (gnomos y jefe), ?galeria=2 (escenario)
export class GalleryScene extends Phaser.Scene {
  constructor() {
    super('Gallery');
  }

  create(): void {
    skyGradient(this, GAME_W, 720, 0x9ec9ff, 0xe8f3ff);
    const page = Number(new URLSearchParams(location.search).get('galeria') || 0);
    if (page === 1) {
      bigText(this, GAME_W / 2, 26, 'Gnomos de Halloween · Calabazón Gruñón', 28);
      GNOME_POSES.forEach((p, i) => {
        this.add.image(90 + i * 180, 170, `gnome-${p}`).setScale(0.8);
        this.add.image(90 + i * 180, 340, `gnomeb-${p}`).setScale(0.6);
      });
      PUMPKIN_POSES.forEach((p, i) => this.add.image(130 + i * 255, 580, `pumpkin-${p}`).setScale(0.55));
      return;
    }
    if (page === 2) {
      bigText(this, GAME_W / 2, 26, 'Taller de Papá Noel', 28);
      this.add.image(200, 260, 'house').setScale(0.8);
      this.add.image(560, 230, 'machine-on').setScale(0.8);
      this.add.image(720, 260, 'lever-down');
      this.add.image(870, 250, 'bag');
      this.add.image(1110, 240, 'xmas-tree').setScale(0.7);
      this.add.image(400, 560, 'sleigh').setScale(0.8);
      this.add.image(800, 590, 'snowman');
      this.add.image(960, 590, 'snowmanb');
      for (let i = 0; i < 5; i++) this.add.image(1080 + (i % 3) * 64, 540 + Math.floor(i / 3) * 70, `gift-${i}`);
      this.add.image(1230, 640, 'pine').setScale(0.6);
      return;
    }
    bigText(this, GAME_W / 2, 26, 'Akira · Luka · Suri · León', 28);
    HERO_NAMES.forEach((h, row) => {
      HERO_POSES.forEach((p, i) => this.add.image(90 + i * 180, 120 + row * 168, `${h}-${p}`).setScale(0.62));
    });
  }
}
