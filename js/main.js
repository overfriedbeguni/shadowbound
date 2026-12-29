import { VIEW, GRAVITY } from './config/constants.js';
import { BootScene } from './scenes/BootScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { LevelSelectScene } from './scenes/LevelSelectScene.js';
import { SettingsScene } from './scenes/SettingsScene.js';
import { CreditsScene } from './scenes/CreditsScene.js';
import { GameScene } from './scenes/GameScene.js';
import { UIScene } from './scenes/UIScene.js';
import { ControlsScene } from './scenes/ControlsScene.js';
import { inputManager } from './systems/InputManager.js';
import { PauseScene } from './scenes/PauseScene.js';
import { GameOverScene, VictoryScene } from './scenes/EndScenes.js';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: VIEW.width,
  height: VIEW.height,
  backgroundColor: '#05040a',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { gravity: { y: GRAVITY }, debug: false } },
  // Stops arrow keys and space from scrolling the page while playing.
  input: { keyboard: { capture: [32, 37, 38, 39, 40, 16] } },
  scene: [BootScene, MenuScene, LevelSelectScene, SettingsScene, ControlsScene, CreditsScene, GameScene, UIScene, PauseScene, GameOverScene, VictoryScene],
});

inputManager.attach(game);

// Handy for debugging and automated tests from the browser console.
window.__shadowbound = game;
