import { VIEW } from '../config/constants.js';
import { saveManager } from '../systems/SaveManager.js';
import { audio } from '../systems/AudioManager.js';
import { Backdrop } from '../ui/Backdrop.js';

const ROWS = ['master', 'music', 'sfx', 'muted', 'controls', 'back'];
const LABELS = { master: 'MASTER VOLUME', music: 'MUSIC VOLUME', sfx: 'EFFECTS VOLUME', muted: 'MUTE ALL', controls: 'CUSTOMISE CONTROLS', back: 'BACK' };

export class SettingsScene extends Phaser.Scene {
  constructor() { super('Settings'); }

  init(data) { this.from = (data && data.from) || 'Menu'; }

  create() {
    if (this.from === 'Menu') this.backdrop = new Backdrop(this, { dim: 0.55 });
    else this.add.rectangle(0, 0, VIEW.width, VIEW.height, 0x05040a, 0.85).setOrigin(0).setDepth(-1);
    this.add.bitmapText(VIEW.width / 2, 24, 'pixel', 'SETTINGS').setOrigin(0.5).setScale(2).setTint(0xf6d98a);
    this.index = 0;
    this.gfx = this.add.graphics();
    this.rowTexts = ROWS.map((row, i) => {
      const t = this.add.bitmapText(120, 52 + i * 18, 'pixel', LABELS[row]);
      t.setInteractive({ useHandCursor: true }).on('pointerdown', () => { this.index = i; this.activate(); });
      t.on('pointerover', () => { this.index = i; });
      return t;
    });
    this.valueTexts = ROWS.map((_, i) => this.add.bitmapText(352, 52 + i * 18, 'pixel', ''));
    this.add.bitmapText(VIEW.width / 2, 176, 'pixel', 'EVERY ACTION CAN BE REBOUND TO ANY KEY OR MOUSE BUTTON').setOrigin(0.5).setTint(0x6d6784);
    this.add.bitmapText(VIEW.width / 2, 190, 'pixel', 'LIGHT BOLTS FIRED WITH THE MOUSE AIM AT THE CURSOR').setOrigin(0.5).setTint(0x6d6784);

    const kb = this.input.keyboard;
    this.handlers = {
      'keydown-UP': () => this.move(-1), 'keydown-W': () => this.move(-1),
      'keydown-DOWN': () => this.move(1), 'keydown-S': () => this.move(1),
      'keydown-LEFT': () => this.adjust(-0.1), 'keydown-A': () => this.adjust(-0.1),
      'keydown-RIGHT': () => this.adjust(0.1), 'keydown-D': () => this.adjust(0.1),
      'keydown-ENTER': () => this.activate(), 'keydown-SPACE': () => this.activate(),
      'keydown-ESC': () => this.back(),
    };
    Object.entries(this.handlers).forEach(([ev, fn]) => kb.on(ev, fn));
    this.events.once('shutdown', () => Object.entries(this.handlers).forEach(([ev, fn]) => kb.off(ev, fn)));
    this.render();
  }

  move(d) { this.index = (this.index + d + ROWS.length) % ROWS.length; audio.sfx('move'); this.render(); }

  adjust(delta) {
    const row = ROWS[this.index];
    const s = saveManager.settings;
    if (row === 'controls') return;
    if (row === 'muted') { s.muted = !s.muted; } else if (row !== 'back') { s[row] = Phaser.Math.Clamp(Math.round((s[row] + delta) * 10) / 10, 0, 1); } else return;
    this.apply(row);
  }

  activate() {
    const row = ROWS[this.index];
    if (row === 'back') this.back();
    else if (row === 'controls') { this.scene.launch('Controls', { from: this.from }); this.scene.pause(); }
    else if (row === 'muted') { saveManager.settings.muted = !saveManager.settings.muted; this.apply(row); }
  }

  apply(row) {
    audio.applySettings();
    saveManager.saveSettings();
    if (row === 'sfx' || row === 'master') audio.sfx('select');
    this.render();
  }

  back() {
    audio.sfx('select');
    if (this.from === 'Pause') { this.scene.stop(); this.scene.resume('Pause'); } else this.scene.start('Menu');
  }

  render() {
    const s = saveManager.settings;
    this.gfx.clear();
    ROWS.forEach((row, i) => {
      const active = i === this.index;
      this.rowTexts[i].setTint(active ? 0xf6d98a : 0x8c869e);
      const y = 52 + i * 18;
      if (row === 'muted') this.valueTexts[i].setText(s.muted ? 'ON' : 'OFF').setTint(s.muted ? 0xc4622d : 0x8c869e);
      else if (row === 'back' || row === 'controls') this.valueTexts[i].setText('');
      else {
        this.valueTexts[i].setText(`${Math.round(s[row] * 100)}%`).setTint(active ? 0xf6d98a : 0x8c869e);
        this.gfx.fillStyle(0x07050e, 1).fillRect(244, y + 1, 102, 6);
        this.gfx.fillStyle(active ? 0x6fe7f2 : 0x2b8f9c, 1).fillRect(245, y + 2, Math.round(100 * s[row]), 4);
      }
      if (active) this.gfx.fillStyle(0xf6d98a, 1).fillRect(108, y + 2, 4, 4);
    });
  }

  update(time) { this.backdrop?.update(time); }
}
