import Phaser from 'phaser';

// Algo que vive en la calle 3/4: x = avance, y = profundidad (piso), z = altura.
// El dibujo se pone en (x, y - z) y la sombra siempre en el piso (x, y).
export class Actor {
  x: number;
  y: number;
  z = 0;
  readonly sprite: Phaser.GameObjects.Image;
  readonly shadow: Phaser.GameObjects.Image;

  constructor(protected scene: Phaser.Scene, x: number, y: number, texture: string, shadowScale = 1) {
    this.x = x;
    this.y = y;
    this.shadow = scene.add.image(x, y, 'shadow').setDepth(1).setData('base', shadowScale);
    this.sprite = scene.add.image(x, y, texture).setOrigin(0.5, 1);
    this.syncVisual();
  }

  syncVisual(offsetY = 0): void {
    this.sprite.setPosition(this.x, this.y - this.z + offsetY);
    this.sprite.setDepth(100 + this.y);
    this.shadow.setPosition(this.x, this.y);
    const s = Phaser.Math.Clamp(1 - this.z / 400, 0.45, 1);
    this.shadow.setScale(s * (this.shadow.getData('base') ?? 1));
    this.shadow.setAlpha(s);
  }

  destroy(): void {
    this.sprite.destroy();
    this.shadow.destroy();
  }
}
