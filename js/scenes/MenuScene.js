import { VIEW } from '../config/constants.js';
import { saveManager } from '../systems/SaveManager.js';
import { audio } from '../systems/AudioManager.js';
import { MenuList } from '../ui/MenuList.js';
import { Backdrop } from '../ui/Backdrop.js';

export class MenuScene extends Phaser.Scene {
  constructor() { super('Menu'); }

  create() {
    this.backdrop = new Backdrop(this);
    this.buildDiorama();
    this.logo = this.add.image(VIEW.width / 2, 58, 'logo').setDepth(50);
    this.tweens.add({ targets: this.logo, y: 62, duration: 3200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.add.bitmapText(VIEW.width / 2, 92, 'pixel', 'THE SUN HAS FALLEN SILENT').setOrigin(0.5).setTint(0x6d6784).setDepth(50);
    this.add.bitmapText(VIEW.width - 4, VIEW.height - 10, 'pixel', 'STAGE 1 BUILD').setOrigin(1, 0).setTint(0x3d3850).setDepth(50);

    this.showMain();
    audio.resume();
    audio.stopAmbient();
    audio.playMusic('menu');
    this.input.once('pointerdown', () => audio.resume());
    this.input.keyboard.once('keydown', () => audio.resume());
    this.events.once('shutdown', () => this.list?.destroy());
  }

  // A lone hooded figure on a ridge, facing the dead sun.
  buildDiorama() {
    for (let x = 0; x < VIEW.width; x += 16) {
      this.add.image(x, 232, 'tiles', 't0').setOrigin(0).setDepth(2);
      this.add.image(x, 248, 'tiles', 't1').setOrigin(0).setDepth(2);
    }
    this.add.image(410, 232, 'pillar_tall').setOrigin(0.5, 1).setDepth(1).setTint(0x8a84a0);
    this.add.image(60, 232, 'pillar_short').setOrigin(0.5, 1).setDepth(1).setTint(0x8a84a0);
    this.add.image(300, 232, 'mushroom').setOrigin(0.5, 1).setDepth(3);
    const glow = this.add.image(112, 222, 'lightmask').setDepth(2).setTint(0xe3b04b).setAlpha(0.22).setScale(0.8);
    this.tweens.add({ targets: glow, alpha: 0.32, scale: 0.86, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.add.sprite(100, 220, 'hero_idle_0').setDepth(5).play('hero-idle');
    this.add.particles(0, 0, 'px', {
      x: { min: 0, max: VIEW.width }, y: { min: 120, max: 230 }, lifespan: 6000, frequency: 260,
      speedX: { min: -8, max: 8 }, speedY: { min: -10, max: -2 }, scale: { start: 1, end: 0 }, alpha: { start: 0.6, end: 0 },
      tint: [0xe3b04b, 0x6fe7f2, 0x5d7f5c],
    }).setDepth(20);
  }

  clearList() { if (this.list) { this.list.destroy(); this.list = null; } this.extra?.forEach((o) => o.destroy()); this.extra = []; }

  showMain() {
    this.clearList();
    const has = saveManager.hasProgress;
    this.list = new MenuList(this, [
      { label: 'NEW GAME', action: () => (has ? this.showConfirm() : this.startNew()) },
      { label: 'CONTINUE', enabled: has, action: () => this.continueGame() },
      { label: 'LEVEL SELECT', action: () => this.scene.start('LevelSelect') },
      { label: 'SETTINGS', action: () => this.scene.start('Settings', { from: 'Menu' }) },
      { label: 'CREDITS', action: () => this.scene.start('Credits') },
    ], { x: VIEW.width / 2, y: 128, spacing: 15 });
  }

  showConfirm() {
    this.clearList();
    this.extra = [
      this.add.bitmapText(VIEW.width / 2, 120, 'pixel', 'THIS ERASES YOUR SAVED PROGRESS').setOrigin(0.5).setTint(0xc4622d).setDepth(100),
      this.add.bitmapText(VIEW.width / 2, 132, 'pixel', 'BEGIN A NEW ADVENTURE?').setOrigin(0.5).setTint(0x8c869e).setDepth(100),
    ];
    this.list = new MenuList(this, [
      { label: 'YES, BEGIN ANEW', action: () => this.startNew() },
      { label: 'NO, GO BACK', action: () => this.showMain() },
    ], { x: VIEW.width / 2, y: 156, spacing: 15 });
    // Default to the safe choice.
    this.list.index = 1;
    this.list.refresh();
  }

  startNew() {
    saveManager.startNewGame();
    this.go('1-1', true);
  }

  continueGame() {
    const cp = saveManager.progress.checkpoint;
    this.go(cp ? cp.levelId : '1-1', false);
  }

  go(levelId, fresh) {
    this.list?.destroy();
    this.cameras.main.fadeOut(500, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Game', { levelId, fresh }));
  }

  update(time) { this.backdrop.update(time); }
}
