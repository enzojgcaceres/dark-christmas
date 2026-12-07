import Phaser from 'phaser';
import { Actor } from './Actor';

// Muñeco de práctica: aguanta unos golpes y explota en estrellas.
export class Dummy extends Actor {
  hp: number;
  alive = true;

  constructor(scene: Phaser.Scene, x: number, y: number, hp: number) {
    super(scene, x, y, 'dummy');
    this.hp = hp;
    this.shadow.setData('base', 0.9);
    this.syncVisual();
    // Se balancea un poquito para llamar la atención
    scene.tweens.add({ targets: this.sprite, angle: { from: -3, to: 3 }, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  // Devuelve true si con este golpe se rompió.
  hit(dir: number): boolean {
    if (!this.alive) return false;
    this.hp -= 1;
    this.sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(80, () => this.sprite.clearTint());
    this.x += dir * 18;
    this.syncVisual();
    this.scene.tweens.add({ targets: this.sprite, scaleX: 1.15, scaleY: 0.88, duration: 70, yoyo: true });
    if (this.hp <= 0) {
      this.alive = false;
      return true;
    }
    return false;
  }
}
