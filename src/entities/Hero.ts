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
  // Botón de acción: palanca, rayo o tirar un asteroide (según dónde esté).
  resolveAction(hero: Hero): void;
  // Un extraterrestre lo mareó mientras llevaba un asteroide.
  onRockDropped(hero: Hero): void;
}

// Superhéroe: camina, salta, vuela en dos alturas, embiste y usa el botón de acción.
// No pierde vidas: si un extraterrestre le pega, queda mareado un ratito.
export class Hero extends Actor {
  facing = 1;
  vz = 0;
  flyLevel = 0; // 0 = en el piso, 1 = vuelo bajo, 2 = vuelo alto
  fuel = 1; // medidor de vuelo 0..1
  actionT = 0;
  dashT = 0;
  dizzyT = 0;
  invuln = 0;
  carrying = -1; // asteroide que lleva arriba de la cabeza (-1 = nada)
  frozen = false; // durante escenas (cañón, presentación del jefe)
  private knockVx = 0;
  private actionDone = true;
  private dashCd = 0;
  private walkT = 0;
  private wasAir = false;
  private carryImg: Phaser.GameObjects.Image;
  private dizzyStars: Phaser.GameObjects.Image[] = [];

  constructor(scene: Phaser.Scene, private world: HeroWorld, readonly key: string, x: number, y: number) {
    super(scene, x, y, `${key}-idle`, 1.1);
    this.carryImg = scene.add.image(x, y, 'rock-0').setVisible(false);
    for (let i = 0; i < 3; i++) this.dizzyStars.push(scene.add.image(x, y, 'dizzy-star').setVisible(false));
    this.syncVisual();
  }

  get flying(): boolean {
    return this.flyLevel > 0;
  }

  get onGround(): boolean {
    return this.z <= 0 && !this.flying;
  }

  get dizzy(): boolean {
    return this.dizzyT > 0;
  }

  // Le pegó un extraterrestre o el jefe: queda mareado. Devuelve true si le afectó.
  stun(fromX: number): boolean {
    if (this.invuln > 0 || this.frozen) return false;
    this.dizzyT = this.world.difficulty.dizzyTime;
    this.invuln = this.dizzyT + 1;
    this.actionT = 0;
    this.dashT = 0;
    this.knockVx = Math.sign(this.x - fromX || -this.facing) * 380;
    if (this.flying) this.flyLevel = 0;
    playSfx(this.scene, 'hurt');
    this.scene.cameras.main.shake(120, 0.006);
    if (this.carrying >= 0) {
      this.world.onRockDropped(this);
      this.carrying = -1;
    }
    return true;
  }

  update(dt: number, inp: InputFrame): void {
    const cfg = PLAYER;
    this.dashCd -= dt;
    this.invuln = Math.max(0, this.invuln - dt);
    if (this.frozen) {
      this.draw(inp, dt);
      return;
    }

    const canAct = this.dizzyT <= 0;
    if (this.dizzyT > 0) {
      this.dizzyT -= dt;
      this.x += this.knockVx * dt;
      this.knockVx *= 0.9;
    }

    // Embestida (velocidad)
    if (canAct && inp.dashP && this.dashCd <= 0 && this.actionT <= 0) {
      this.dashT = cfg.dashTime;
      this.dashCd = cfg.dashCooldown;
      if (inp.x !== 0) this.facing = Math.sign(inp.x);
      playSfx(this.scene, 'dash');
    }

    // Acción (palanca / rayo / tirar asteroide)
    if (canAct && inp.attackP && this.actionT <= 0 && this.dashT <= 0) {
      this.actionT = cfg.actionTime;
      this.actionDone = false;
    }

    // Movimiento
    if (this.dashT > 0) {
      this.dashT -= dt;
      this.x += this.facing * cfg.dashSpeed * dt;
      this.afterimage();
    } else if (canAct) {
      const slow = this.actionT > 0 && this.onGround ? 0.35 : 1;
      this.x += inp.x * cfg.speedX * slow * dt;
      this.y += inp.y * cfg.speedY * slow * dt;
      if (inp.x !== 0 && this.actionT <= 0) this.facing = Math.sign(inp.x);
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

    if (this.actionT > 0) {
      this.actionT -= dt;
      if (!this.actionDone && this.actionT < cfg.actionTime - 0.06) {
        this.actionDone = true;
        this.world.resolveAction(this);
      }
    }
    this.draw(inp, dt);
  }

  private draw(inp: InputFrame, dt: number): void {
    const moving = !this.frozen && (inp.x !== 0 || inp.y !== 0);
    let pose: HeroPose = 'idle';
    if (this.dizzyT > 0) pose = 'hurt';
    else if (this.actionT > 0) pose = 'action';
    else if (this.carrying >= 0) pose = 'carry';
    else if (this.flying) pose = 'fly';
    else if (this.z > 0) pose = 'jump';
    else if (moving) {
      this.walkT += dt;
      pose = Math.floor(this.walkT * 8) % 2 === 0 ? 'walk' : 'idle';
    }
    this.sprite.setTexture(`${this.key}-${pose}`);
    this.sprite.setFlipX(this.facing < 0);
    this.sprite.setAngle(this.flying && pose === 'fly' ? this.facing * 10 : 0);
    const blink = this.invuln > 0 && this.invuln < 10 && this.dizzyT <= 0 && !this.frozen;
    this.sprite.setAlpha(blink && Math.floor(this.invuln * 12) % 2 === 0 ? 0.4 : 1);
    const bob = this.flying ? Math.sin(this.scene.time.now / 200) * 6 : 0;
    this.syncVisual(bob);

    // Asteroide arriba de la cabeza
    this.carryImg.setVisible(this.carrying >= 0);
    if (this.carrying >= 0) {
      this.carryImg.setTexture(`rock-${this.carrying}`).setPosition(this.sprite.x, this.sprite.y - 262).setDepth(this.sprite.depth + 1);
    }
    // Estrellitas de mareo
    this.dizzyStars.forEach((s, i) => {
      s.setVisible(this.dizzyT > 0);
      if (this.dizzyT > 0) {
        const a = this.scene.time.now / 200 + (i * Math.PI * 2) / 3;
        s.setPosition(this.sprite.x + Math.cos(a) * 60, this.sprite.y - 250 + Math.sin(a) * 14).setDepth(this.sprite.depth + 1);
      }
    });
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
