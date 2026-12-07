import Phaser from 'phaser';
import { generateTextures } from '../art/textures';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    // Acá se cargan los dibujos y sonidos propios cuando existan, con la misma clave
    // que el generado. Ejemplo:
    //   this.load.image('akira-idle', 'assets/akira-idle.png');
    //   this.load.audio('sfx-punch', 'assets/punch.mp3');
  }

  create(): void {
    generateTextures(this);
    this.registry.set('stars', 0);
    this.scene.start(new URLSearchParams(location.search).has('galeria') ? 'Gallery' : 'Title');
  }
}
