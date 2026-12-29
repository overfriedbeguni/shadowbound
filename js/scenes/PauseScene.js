import { VIEW } from '../config/constants.js';
import { MenuList } from '../ui/MenuList.js';
import { audio } from '../systems/AudioManager.js';

export class PauseScene extends Phaser.Scene {
  constructor() { super('Pause'); }

  create() {
    this.add.rectangle(0, 0, VIEW.width, VIEW.height, 0x05040a, 0.72).setOrigin(0);
    this.add.bitmapText(VIEW.width / 2, 70, 'pixel', 'PAUSED').setOrigin(0.5).setScale(3).setTint(0xf6d98a);
    this.list = new MenuList(this, [
      { label: 'RESUME', action: () => this.resume() },
      { label: 'SETTINGS', action: () => { this.scene.launch('Settings', { from: 'Pause' }); this.scene.pause(); } },
      { label: 'RESTART FROM CHECKPOINT', action: () => this.restart() },
      { label: 'QUIT TO MENU', action: () => this.quit() },
    ], { x: VIEW.width / 2, y: 120, spacing: 16 });
    this.escGuard = this.time.now;
    this.input.keyboard.on('keydown-ESC', () => { if (this.time.now - this.escGuard > 250) this.resume(); });
    this.events.once('shutdown', () => this.list.destroy());
  }

  resume() {
    audio.sfx('select');
    this.scene.stop();
    this.scene.resume('Game');
  }

  restart() {
    this.scene.stop();
    const game = this.scene.get('Game');
    this.scene.stop('Game');
    this.scene.start('Game', { levelId: game.levelId, fresh: false });
  }

  quit() {
    this.scene.stop();
    this.scene.stop('Game');
    audio.stopAmbient();
    this.scene.start('Menu');
  }
}
