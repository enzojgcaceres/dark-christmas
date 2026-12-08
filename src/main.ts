import Phaser from 'phaser';
import { GAME_H, GAME_W } from './config';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { LevelScene } from './scenes/LevelScene';
import { UIScene } from './scenes/UIScene';
import { GalleryScene } from './scenes/GalleryScene';
import { SelectScene } from './scenes/SelectScene';
import { unlockAudio } from './audio/sfx';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_W,
  height: GAME_H,
  backgroundColor: '#2b1a5a',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { gamepad: true, activePointers: 4 },
  scene: [BootScene, TitleScene, SelectScene, LevelScene, UIScene, GalleryScene],
});

unlockAudio();

// Aviso para girar el teléfono: en vertical con pantalla táctil se pausa el juego.
function checkOrientation(): void {
  const touch = navigator.maxTouchPoints > 0 || 'ontouchstart' in window;
  const portrait = window.innerHeight > window.innerWidth;
  const show = touch && portrait;
  document.body.classList.toggle('portrait-touch', show);
  if (show && !game.isPaused) game.pause();
  else if (!show && game.isPaused) game.resume();
}
window.addEventListener('resize', checkOrientation);
window.addEventListener('orientationchange', checkOrientation);
game.events.once(Phaser.Core.Events.READY, checkOrientation);

// Para las pruebas automáticas
(window as unknown as { __game: Phaser.Game }).__game = game;
