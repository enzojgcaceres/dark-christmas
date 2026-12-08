import Phaser from 'phaser';

// Lo que un jugador quiere hacer en este cuadro, venga de teclado, toque o gamepad.
export interface InputFrame {
  x: number; // -1..1
  y: number; // -1..1 (profundidad)
  jump: boolean;
  attack: boolean;
  fly: boolean;
  dash: boolean;
  jumpP: boolean; // recién apretado en este cuadro
  attackP: boolean;
  flyP: boolean;
  dashP: boolean;
}

type Action = 'jump' | 'attack' | 'fly' | 'dash';
const ACTIONS: Action[] = ['jump', 'attack', 'fly', 'dash'];

// Estado de los controles táctiles. Lo escribe UIScene y lo lee el jugador 1.
export const touchState = { x: 0, y: 0, jump: false, attack: false, fly: false, dash: false };
// Toques guardados: un toque más corto que un cuadro no se pierde.
export const touchTaps: Record<'jump' | 'attack' | 'fly' | 'dash', boolean> = { jump: false, attack: false, fly: false, dash: false };

// Teclas del jugador 1 (en una sola persona valen flechas o WASD).
const KEYS_P1 = {
  left: ['LEFT', 'A'], right: ['RIGHT', 'D'], up: ['UP', 'W'], down: ['DOWN', 'S'],
  jump: ['SPACE'], attack: ['Z', 'J'], fly: ['X', 'K'], dash: ['C', 'L'],
};

export class Controls {
  private keys: Record<string, Phaser.Input.Keyboard.Key[]> = {};
  private prev: Record<Action, boolean> = { jump: false, attack: false, fly: false, dash: false };
  // Pulsaciones guardadas por evento: un toque más corto que un cuadro no se pierde.
  private latched: Record<Action, boolean> = { jump: false, attack: false, fly: false, dash: false };

  constructor(private scene: Phaser.Scene, private padIndex = 0, private useTouch = true) {
    const kb = scene.input.keyboard;
    if (kb) {
      for (const [name, codes] of Object.entries(KEYS_P1)) {
        this.keys[name] = codes.map((c) => kb.addKey(c, true, false));
        if ((ACTIONS as string[]).includes(name)) {
          for (const k of this.keys[name]) k.on('down', () => (this.latched[name as Action] = true));
        }
      }
    }
  }

  private down(name: string): boolean {
    return (this.keys[name] ?? []).some((k) => k.isDown);
  }

  read(): InputFrame {
    let x = (this.down('right') ? 1 : 0) - (this.down('left') ? 1 : 0);
    let y = (this.down('down') ? 1 : 0) - (this.down('up') ? 1 : 0);
    const held: Record<Action, boolean> = {
      jump: this.down('jump'), attack: this.down('attack'), fly: this.down('fly'), dash: this.down('dash'),
    };

    if (this.useTouch) {
      if (touchState.x !== 0 || touchState.y !== 0) {
        x = touchState.x;
        y = touchState.y;
      }
      for (const a of ACTIONS) {
        held[a] = held[a] || touchState[a];
        if (touchTaps[a]) this.latched[a] = true;
        touchTaps[a] = false;
      }
    }

    const pad = this.scene.input.gamepad?.getPad(this.padIndex);
    if (pad && pad.connected) {
      const sx = pad.leftStick.x;
      const sy = pad.leftStick.y;
      if (Math.abs(sx) > 0.25) x = sx;
      if (Math.abs(sy) > 0.25) y = sy;
      if (pad.left) x = -1;
      if (pad.right) x = 1;
      if (pad.up) y = -1;
      if (pad.down) y = 1;
      held.jump ||= pad.A;
      held.attack ||= pad.X;
      held.fly ||= pad.Y;
      held.dash ||= pad.B || pad.R1 > 0.5;
    }

    // En diagonal no se va más rápido
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }

    const pressed = (a: Action) => this.latched[a] || (held[a] && !this.prev[a]);
    const frame: InputFrame = {
      x, y, ...held,
      jumpP: pressed('jump'),
      attackP: pressed('attack'),
      flyP: pressed('fly'),
      dashP: pressed('dash'),
    };
    this.prev = held;
    this.latched = { jump: false, attack: false, fly: false, dash: false };
    return frame;
  }
}
