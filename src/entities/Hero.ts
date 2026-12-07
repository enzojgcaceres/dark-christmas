import Phaser from 'phaser';
import { Actor } from './Actor';
import { GROUND_BOTTOM, GROUND_TOP, PLAYER, type DifficultySettings } from '../config';
import type { InputFrame } from '../input/controls';
import { playSfx } from '../audio/sfx';
import type { HeroPose } from '../art/textures';

export interface HeroWorld {
  worldW: number;
  difficulty: DifficultySettings;
  // Lo llama el héroe en el momento justo del golpe.
  resolveHit(hero: Hero): void;
}

export class Hero extends Actor {
  facing = 1;
  vz = 0;
  flying = false;
  fuel = 1; // medidor de vuelo 0..1
  attackT = 0;
  private hitDone = true;
  dashT = 0;
  private dashCd = 0;
  private walkT = 0;
  private wasAir = false;

  constructor(scene: Phaser.Scene, private world: HeroWorld, readonly key: string, x: number, y: number) {
    super(scene, x, y, `${key}-idle`);
    this.shadow.setData('base', 0.9);
    this.syncVisual();
  }

  get onGround(): boolean {
    return this.z <= 0 && !this.flying;
  }

  // Zona del golpe: adelante del héroe, a la misma profundidad y altura parecida.
  reaches(tx: number, ty: number, tz: number): boolean {
    const dx = (tx - this.x) * this.facing;
    const zTol = this.flying ? 170 : 80;
    return dx > -15 && dx < 110 && Math.abs(ty - this.y) < 48 && Math.abs(tz - this.z) < zTol;
  }

  update(dt: number, inp: InputFrame): void {
    const cfg = PLAYER;
    this.dashCd -= dt;

    // Embestida (velocidad)
    if (inp.dashP && this.dashCd <= 0 && this.attackT <= 0) {
      this.dashT = cfg.dashTime;
      this.dashCd = cfg.dashCooldown;
      if (inp.x !== 0) this.facing = Math.sign(inp.x);
      playSfx(this.scene, 'dash');
    }

    // Golpe (fuerza)
    if (inp.attackP && this.attackT <= 0 && this.dashT <= 0) {
      this.attackT = cfg.attackTime;
      this.hitDone = false;
      playSfx(this.scene, 'punch');
    }

    // Movimiento
    if (this.dashT > 0) {
      this.dashT -= dt;
      this.x += this.facing * cfg.dashSpeed * dt;
      this.afterimage();
    } else {
      const slow = this.attackT > 0 && this.onGround ? 0.35 : 1;
      this.x += inp.x * cfg.speedX * slow * dt;
      this.y += inp.y * cfg.speedY * slow * dt;
      if (inp.x !== 0 && this.attackT <= 0) this.facing = Math.sign(inp.x);
    }
    this.x = Phaser.Math.Clamp(this.x, 40, this.world.worldW - 40);
    this.y = Phaser.Math.Clamp(this.y, GROUND_TOP + 12, GROUND_BOTTOM - 8);

    // Volar (se prende y se apaga con el mismo botón)
    if (inp.flyP) {
      if (this.flying) {
        this.flying = false;
      } else if (this.fuel > 0.15) {
        this.flying = true;
        this.vz = 0;
        playSfx(this.scene, 'fly');
      }
    }

    if (this.flying) {
      this.fuel -= this.world.difficulty.flyDrain * dt;
      this.z += (cfg.flyZ - this.z) * Math.min(1, dt * 5);
      if (this.fuel <= 0) {
        this.fuel = 0;
        this.flying = false;
      }
    } else {
      if (inp.jumpP && this.z <= 0) {
        this.vz = cfg.jumpV;
        playSfx(this.scene, 'jump');
      }
      this.vz -= cfg.gravity * dt;
      this.z += this.vz * dt;
      if (this.z <= 0) {
        this.z = 0;
        this.vz = 0;
        this.fuel = Math.min(1, this.fuel + this.world.difficulty.flyRefill * dt);
      }
    }
    const inAir = this.z > 0;
    if (this.wasAir && !inAir) playSfx(this.scene, 'land');
    this.wasAir = inAir;

    // Momento del impacto del golpe
    if (this.attackT > 0) {
      this.attackT -= dt;
      if (!this.hitDone && this.attackT < cfg.attackTime - 0.06) {
        this.hitDone = true;
        this.world.resolveHit(this);
      }
    }

    // Dibujo
    const moving = inp.x !== 0 || inp.y !== 0;
    let pose: HeroPose = 'idle';
    if (this.attackT > 0) pose = 'punch';
    else if (this.flying) pose = 'fly';
    else if (this.z > 0) pose = 'jump';
    else if (moving) {
      this.walkT += dt;
      pose = Math.floor(this.walkT * 8) % 2 === 0 ? 'walk' : 'idle';
    }
    this.sprite.setTexture(`${this.key}-${pose}`);
    this.sprite.setFlipX(this.facing < 0);
    const bob = this.flying ? Math.sin(this.scene.time.now / 200) * 6 : 0;
    this.syncVisual(bob);
  }

  private afterimage(): void {
    const ghost = this.scene.add
      .image(this.sprite.x, this.sprite.y, this.sprite.texture.key)
      .setOrigin(0.5, 1)
      .setFlipX(this.sprite.flipX)
      .setDepth(this.sprite.depth - 1)
      .setTint(0x7bdff2)
      .setAlpha(0.6);
    this.scene.tweens.add({ targets: ghost, alpha: 0, duration: 220, onComplete: () => ghost.destroy() });
  }
}
