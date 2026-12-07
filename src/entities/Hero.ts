import Phaser from 'phaser';
import { Actor } from './Actor';
import { GROUND_BOTTOM, GROUND_TOP, PLAYER, type DifficultySettings } from '../config';
import type { InputFrame } from '../input/controls';
import { playSfx } from '../audio/sfx';
import type { HeroPose } from '../art/textures';

export interface HeroWorld {
  difficulty: DifficultySettings;
  minX(): number;
  maxX(): number;
  // Lo llama el héroe en el momento justo del golpe.
  resolveHit(hero: Hero): void;
  // Se quedó sin corazones.
  onHeroDown(hero: Hero): void;
}

export class Hero extends Actor {
  facing = 1;
  vz = 0;
  flyLevel = 0; // 0 = en el piso, 1 = vuelo bajo, 2 = vuelo alto
  fuel = 1; // medidor de vuelo 0..1
  attackT = 0;
  dashT = 0;
  hearts: number;
  invuln = 0;
  hurtT = 0;
  frozen = false; // durante escenas (intro del jefe, perder una vida)
  private knockVx = 0;
  private hitDone = true;
  private dashCd = 0;
  private walkT = 0;
  private wasAir = false;

  constructor(scene: Phaser.Scene, private world: HeroWorld, readonly key: string, x: number, y: number) {
    super(scene, x, y, `${key}-idle`, 1.1);
    this.hearts = world.difficulty.hearts;
    this.syncVisual();
  }

  get flying(): boolean {
    return this.flyLevel > 0;
  }

  get onGround(): boolean {
    return this.z <= 0 && !this.flying;
  }

  // Zona del golpe: adelante del héroe, a una profundidad parecida y altura parecida.
  // halfW / halfD agrandan la zona para blancos grandes (jefes).
  reaches(tx: number, ty: number, tz: number, halfW = 0, halfD = 0): boolean {
    const dx = (tx - this.x) * this.facing;
    const zTol = this.flyLevel === 1 ? 170 : 90;
    return dx > -20 - halfW && dx < PLAYER.reach + halfW && Math.abs(ty - this.y) < 55 + halfD && Math.abs(tz - this.z) < zTol;
  }

  // Devuelve true si el golpe le hizo daño.
  takeDamage(fromX: number): boolean {
    if (this.invuln > 0 || this.frozen || this.hearts <= 0) return false;
    this.hearts -= 1;
    this.invuln = this.world.difficulty.invulnTime;
    this.hurtT = 0.35;
    this.attackT = 0;
    this.dashT = 0;
    this.knockVx = Math.sign(this.x - fromX || -this.facing) * 380;
    playSfx(this.scene, 'hurt');
    this.scene.cameras.main.shake(120, 0.006);
    if (this.hearts <= 0) this.world.onHeroDown(this);
    return true;
  }

  heal(n = 1): void {
    this.hearts = Math.min(this.world.difficulty.hearts, this.hearts + n);
  }

  respawn(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.z = 0;
    this.vz = 0;
    this.flyLevel = 0;
    this.fuel = 1;
    this.hearts = this.world.difficulty.hearts;
    this.invuln = 2;
    this.hurtT = 0;
    this.knockVx = 0;
    this.frozen = false;
    this.sprite.setAngle(0).setAlpha(1).setScale(1);
  }

  update(dt: number, inp: InputFrame): void {
    const cfg = PLAYER;
    this.dashCd -= dt;
    this.invuln = Math.max(0, this.invuln - dt);
    if (this.frozen) {
      this.syncVisual();
      return;
    }

    const canAct = this.hurtT <= 0;
    if (this.hurtT > 0) {
      this.hurtT -= dt;
      this.x += this.knockVx * dt;
      this.knockVx *= 0.9;
    }

    // Embestida (velocidad)
    if (canAct && inp.dashP && this.dashCd <= 0 && this.attackT <= 0) {
      this.dashT = cfg.dashTime;
      this.dashCd = cfg.dashCooldown;
      if (inp.x !== 0) this.facing = Math.sign(inp.x);
      playSfx(this.scene, 'dash');
    }

    // Golpe (fuerza)
    if (canAct && inp.attackP && this.attackT <= 0 && this.dashT <= 0) {
      this.attackT = cfg.attackTime;
      this.hitDone = false;
      playSfx(this.scene, 'punch');
    }

    // Movimiento
    if (this.dashT > 0) {
      this.dashT -= dt;
      this.x += this.facing * cfg.dashSpeed * dt;
      this.afterimage();
    } else if (canAct) {
      const slow = this.attackT > 0 && this.onGround ? 0.35 : 1;
      this.x += inp.x * cfg.speedX * slow * dt;
      this.y += inp.y * cfg.speedY * slow * dt;
      if (inp.x !== 0 && this.attackT <= 0) this.facing = Math.sign(inp.x);
    }
    this.x = Phaser.Math.Clamp(this.x, this.world.minX() + 50, this.world.maxX() - 50);
    this.y = Phaser.Math.Clamp(this.y, GROUND_TOP + 14, GROUND_BOTTOM - 10);

    // Volar: cada toque sube un nivel (1 → 2) y el tercero aterriza.
    if (canAct && inp.flyP) {
      if (this.flyLevel === 0 && this.fuel > 0.15) {
        this.flyLevel = 1;
        this.vz = 0;
        playSfx(this.scene, 'fly');
      } else if (this.flyLevel === 1) {
        this.flyLevel = 2;
        playSfx(this.scene, 'flyHigh');
      } else if (this.flyLevel === 2) {
        this.flyLevel = 0;
      }
    }

    if (this.flying) {
      this.fuel -= this.world.difficulty.flyDrain * dt;
      this.z += (cfg.flyZ[this.flyLevel] - this.z) * Math.min(1, dt * 5);
      if (this.fuel <= 0) {
        this.fuel = 0;
        this.flyLevel = 0;
      }
    } else {
      if (canAct && inp.jumpP && this.z <= 0) {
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
    if (this.hurtT > 0) pose = 'hurt';
    else if (this.attackT > 0) pose = 'punch';
    else if (this.flying) pose = 'fly';
    else if (this.z > 0) pose = 'jump';
    else if (moving) {
      this.walkT += dt;
      pose = Math.floor(this.walkT * 8) % 2 === 0 ? 'walk' : 'idle';
    }
    this.sprite.setTexture(`${this.key}-${pose}`);
    this.sprite.setFlipX(this.facing < 0);
    this.sprite.setAngle(this.flying && pose === 'fly' ? this.facing * 10 : 0);
    this.sprite.setAlpha(this.invuln > 0 && Math.floor(this.invuln * 12) % 2 === 0 ? 0.35 : 1);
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
