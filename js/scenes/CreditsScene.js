import { VIEW } from '../config/constants.js';
import { MenuList } from '../ui/MenuList.js';
import { Backdrop } from '../ui/Backdrop.js';

const LINES = [
  ['SHADOWBOUND', 0xf6d98a], ['', 0], ['DESIGN AND CODE', 0x8c869e], ['BUILT WITH PHASER 3', 0xbdb7cf], ['', 0],
  ['PIXEL ART', 0x8c869e], ['DRAWN IN CODE, FRAME BY FRAME', 0xbdb7cf], ['', 0],
  ['MUSIC AND SOUND', 0x8c869e], ['SYNTHESISED LIVE WITH WEB AUDIO', 0xbdb7cf], ['', 0],
  ['INSPIRED BY THE QUIET OF', 0x8c869e], ['HOLLOW KNIGHT, ORI, DEAD CELLS, BLASPHEMOUS', 0xbdb7cf],
  ['NO ASSETS OR DESIGNS WERE COPIED', 0x6d6784],
];

export class CreditsScene extends Phaser.Scene {
  constructor() { super('Credits'); }

  create() {
    this.backdrop = new Backdrop(this, { dim: 0.5 });
    LINES.forEach(([text, color], i) => {
      if (!text) return;
      this.add.bitmapText(VIEW.width / 2, 36 + i * 12, 'pixel', text).setOrigin(0.5).setTint(color).setScale(i === 0 ? 2 : 1).setDepth(100);
    });
    this.list = new MenuList(this, [{ label: 'BACK', action: () => this.scene.start('Menu') }], { x: VIEW.width / 2, y: VIEW.height - 24 });
    this.input.keyboard.on('keydown-ESC', () => this.scene.start('Menu'));
    this.events.once('shutdown', () => this.list.destroy());
  }

  update(time) { this.backdrop.update(time); }
}
