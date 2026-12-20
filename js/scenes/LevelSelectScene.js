import { VIEW } from '../config/constants.js';
import { WORLDS, LEVELS } from '../data/levels.js';
import { saveManager } from '../systems/SaveManager.js';
import { MenuList } from '../ui/MenuList.js';
import { Backdrop } from '../ui/Backdrop.js';

export class LevelSelectScene extends Phaser.Scene {
  constructor() { super('LevelSelect'); }

  create() {
    this.backdrop = new Backdrop(this, { dim: 0.45 });
    this.add.bitmapText(VIEW.width / 2, 36, 'pixel', 'SELECT LEVEL', ).setOrigin(0.5).setScale(2).setTint(0xf6d98a).setDepth(100);
    const prog = saveManager.progress;
    const items = [];
    WORLDS.forEach((w) => {
      const unlocked = w.ready && w.id <= prog.unlockedWorld;
      if (!w.ready) {
        items.push({ label: `WORLD ${w.id}  ${w.name}  -  SEALED`, enabled: false, action: () => {} });
        return;
      }
      w.levels.forEach((id) => {
        const done = prog.completedLevels.includes(id);
        items.push({
          label: `${id}  ${LEVELS[id].name}${done ? '  - CLEARED' : ''}`,
          enabled: unlocked,
          action: () => this.start(id),
        });
      });
    });
    items.push({ label: 'BACK', action: () => this.scene.start('Menu') });
    this.list = new MenuList(this, items, { x: VIEW.width / 2, y: 90, spacing: 18 });
    this.add.bitmapText(VIEW.width / 2, VIEW.height - 20, 'pixel', 'WORLDS 2 TO 4 ARE NOT BUILT YET IN THIS STAGE', ).setOrigin(0.5).setTint(0x6d6784).setDepth(100);
    this.input.keyboard.on('keydown-ESC', () => this.scene.start('Menu'));
    this.events.once('shutdown', () => this.list.destroy());
  }

  start(levelId) {
    if (!saveManager.hasProgress) saveManager.startNewGame();
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Game', { levelId, fresh: true }));
  }

  update(time) { this.backdrop.update(time); }
}
