import Phaser from 'phaser';
import { Actor } from './Actor';

// Caja con premio: aguanta unos golpes y explota en estrellas (a veces un corazón).
export class Crate extends Actor {
  hp: number;
  alive = true;

  constructor(scene: Phaser.Scene, x: number, y: number, hp: number, readonly loot: 'stars' | 'heart') {
    super(scene, x, y, 'crate', 1);
    this.hp = hp;
  }

  // Devuelve true si con este golpe se rompió.
  hit(dir: number): boolean {
    if (!this.alive) return false;
    this.hp -= 1;
    this.sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(80, () => this.sprite.active && this.sprite.clearTint());
    this.x += dir * 10;
    this.syncVisual();
    this.scene.tweens.add({ targets: this.sprite, scaleX: 1.15, scaleY: 0.88, duration: 70, yoyo: true });
    if (this.hp <= 0) {
      this.alive = false;
      return true;
    }
    return false;
  }
}
