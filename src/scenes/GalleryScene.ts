import Phaser from 'phaser';
import { GAME_W } from '../config';
import { ALIEN_POSES, BOSS1_POSES, BOSS2_POSES, HERO_NAMES, HERO_POSES, ROCK_COLORS } from '../art/textures';
import { bigText } from './ui';

// Galería para revisar los dibujos: ?galeria (héroes), ?galeria=1 (extraterrestres y jefe), ?galeria=2 (nave), ?galeria=3 (héroes de cerca), ?galeria=4 (nivel 2)
export class GalleryScene extends Phaser.Scene {
  constructor() {
    super('Gallery');
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#2a2f55');
    const page = Number(new URLSearchParams(location.search).get('galeria') || 0);
    if (page === 1) {
      bigText(this, GAME_W / 2, 26, 'Extraterrestres · Glotón Galáctico', 28);
      ALIEN_POSES.forEach((p, i) => {
        this.add.image(110 + i * 200, 170, `alien-${p}`).setScale(0.8);
        this.add.image(110 + i * 200, 340, `ufo-${p}`).setScale(0.6);
      });
      BOSS1_POSES.forEach((p, i) => this.add.image(120 + i * 225, 580, `boss1-${p}`).setScale(0.5));
      this.add.image(1210, 580, 'boss1-baby').setScale(0.6);
      return;
    }
    if (page === 4) {
      bigText(this, GAME_W / 2, 26, 'Nivel 2: teletransportador · Medusón Eléctrico', 28);
      ALIEN_POSES.forEach((p, i) => this.add.image(110 + i * 200, 170, `alient-${p}`).setScale(0.8));
      BOSS2_POSES.forEach((p, i) => this.add.image(150 + i * 260, 560, `boss2-${p}`).setScale(0.55));
      this.add.image(1180, 600, 'boss2-baby').setScale(0.6);
      ['shot-katana', 'shot-flare', 'shot-heart', 'shot-plush'].forEach((k, i) => this.add.image(200 + i * 220, 330, k).setScale(1.6));
      this.add.image(1180, 330, 'engine').setScale(0.5);
      this.add.image(1180, 440, 'warn-zap').setScale(0.5);
      this.add.image(1180, 480, 'warn-tele').setScale(0.5);
      return;
    }
    if (page === 3) {
      bigText(this, GAME_W / 2, 26, 'Héroes de cerca', 28);
      HERO_NAMES.forEach((h, i) => this.add.image(130 + i * 255, 400, `${h}-idle`).setScale(1.3).setOrigin(0.5, 1));
      ['luka-action', 'luka-fly', 'luka-hurt', 'akira-action', 'vera-jump'].forEach((k, i) => this.add.image(130 + i * 255, 715, k).setScale(1.15).setOrigin(0.5, 1));
      return;
    }
    if (page === 2) {
      this.add.image(0, 0, 'space-bg').setOrigin(0, 0).setScale(1, 0.75);
      bigText(this, GAME_W / 2, 26, 'La nave', 28);
      this.add.image(200, 270, 'ship').setScale(0.8);
      this.add.image(560, 240, 'machine-on').setScale(0.8);
      this.add.image(740, 260, 'lever-down');
      this.add.image(900, 250, 'cannon');
      this.add.image(1110, 140, 'saucer').setScale(0.6);
      this.add.image(1110, 420, 'beam').setScale(0.5);
      ROCK_COLORS.forEach((_, i) => this.add.image(80 + i * 80, 560, `rock-${i}`));
      this.add.tileSprite(500, 520, 380, 200, 'deck').setOrigin(0, 0);
      this.add.tileSprite(500, 500, 380, 32, 'rail').setOrigin(0, 0);
      ['ray', 'goo', 'fire', 'star'].forEach((k, i) => this.add.image(80 + i * 80, 660, k));
      return;
    }
    bigText(this, GAME_W / 2, 20, 'Akira · Luka · Suri · León · Vera', 26);
    HERO_NAMES.forEach((h, row) => {
      HERO_POSES.forEach((p, i) => this.add.image(90 + i * 180, 158 + row * 140, `${h}-${p}`).setScale(0.52).setOrigin(0.5, 1));
    });
  }
}
