// Rebinding screen. Every action has two slots; each takes any key or mouse button.
// Enter / click: rebind the selected slot. Backspace: clear it. Escape while listening: cancel.

import { VIEW } from '../config/constants.js';
import { ACTIONS, inputManager } from '../systems/InputManager.js';
import { audio } from '../systems/AudioManager.js';
import { Backdrop } from '../ui/Backdrop.js';
import { addBackButton } from '../ui/BackButton.js';

const ROW_Y = 44;
const ROW_H = 13;
const COL_X = [236, 340];
const SLOT_W = 98;

export class ControlsScene extends Phaser.Scene {
  constructor() { super('Controls'); }

  init(data) { this.from = (data && data.from) || 'Menu'; }

  create() {
    if (this.from === 'Menu') this.backdrop = new Backdrop(this, { dim: 0.7 });
    else this.add.rectangle(0, 0, VIEW.width, VIEW.height, 0x05040a, 0.97).setOrigin(0).setDepth(-1);
    addBackButton(this, () => this.back());
    this.add.bitmapText(VIEW.width / 2, 22, 'pixel', 'CONTROLS').setOrigin(0.5).setScale(2).setTint(0xf6d98a);
    this.add.bitmapText(COL_X[0] + SLOT_W / 2, 36, 'pixel', 'PRIMARY').setOrigin(0.5).setTint(0x6d6784);
    this.add.bitmapText(COL_X[1] + SLOT_W / 2, 36, 'pixel', 'SECONDARY').setOrigin(0.5).setTint(0x6d6784);

    this.row = 0;
    this.slot = 0;
    this.listening = false;
    this.ignoreUntil = 0;
    this.gfx = this.add.graphics();
    this.labels = ACTIONS.map((a, i) => this.add.bitmapText(50, ROW_Y + i * ROW_H + 1, 'pixel', a.label));
    this.cells = ACTIONS.map((a, i) => [0, 1].map((slot) => {
      const text = this.add.bitmapText(COL_X[slot] + SLOT_W / 2, ROW_Y + i * ROW_H + 1, 'pixel', '').setOrigin(0.5, 0);
      this.add.rectangle(COL_X[slot], ROW_Y + i * ROW_H - 2, SLOT_W, ROW_H - 1, 0xffffff, 0).setOrigin(0).setInteractive({ useHandCursor: true })
        .on('pointerover', () => { if (!this.listening) { this.row = i; this.slot = slot; this.render(); } })
        .on('pointerdown', () => { this.row = i; this.slot = slot; this.beginListen(); });
      return text;
    }));

    const footerY = ROW_Y + ACTIONS.length * ROW_H + 10;
    this.reset = this.add.bitmapText(VIEW.width / 2, footerY, 'pixel', 'RESET TO DEFAULTS').setOrigin(0.5).setTint(0x8c869e);
    this.reset.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.resetDefaults());
    this.message = this.add.bitmapText(VIEW.width / 2, footerY + 14, 'pixel', '').setOrigin(0.5).setTint(0xc4622d);
    this.add.bitmapText(VIEW.width / 2, VIEW.height - 10, 'pixel', 'ENTER OR CLICK TO REBIND   BACKSPACE CLEARS   MOUSE BUTTONS WORK TOO').setOrigin(0.5).setTint(0x55506a);

    const kb = this.input.keyboard;
    this.handlers = {
      'keydown-UP': () => this.nav(-1, 0), 'keydown-DOWN': () => this.nav(1, 0),
      'keydown-LEFT': () => this.nav(0, -1), 'keydown-RIGHT': () => this.nav(0, 1),
      'keydown-ENTER': () => this.beginListen(), 'keydown-BACKSPACE': () => this.clearSlot(),
      'keydown-DELETE': () => this.clearSlot(), 'keydown-ESC': () => this.back(),
    };
    Object.entries(this.handlers).forEach(([ev, fn]) => kb.on(ev, (e) => { if (!this.guard()) fn(e); }));
    this.events.once('shutdown', () => { kb.removeAllListeners(); inputManager.cancelCapture(); });
    this.render();
  }

  // While listening (and for a moment after) the key that was just bound must not also navigate.
  guard() { return this.listening || performance.now() < this.ignoreUntil; }

  nav(dr, dc) {
    if (dr) this.row = (this.row + dr + ACTIONS.length) % ACTIONS.length;
    if (dc) this.slot = (this.slot + dc + 2) % 2;
    audio.sfx('move');
    this.render();
  }

  beginListen() {
    if (this.listening) return;
    this.listening = true;
    this.message.setText('');
    this.render();
    audio.sfx('select');
    inputManager.capture((code) => {
      this.listening = false;
      this.ignoreUntil = performance.now() + 140;
      if (code) {
        const displaced = inputManager.assign(ACTIONS[this.row].id, this.slot, code);
        if (displaced) this.message.setText(`${inputManager.nameOf(code)} WAS MOVED FROM ${ACTIONS.find((a) => a.id === displaced).label}`);
        audio.sfx('checkpoint');
      }
      this.render();
    });
  }

  clearSlot() {
    inputManager.clear(ACTIONS[this.row].id, this.slot);
    this.message.setText('');
    audio.sfx('deny');
    this.render();
  }

  resetDefaults() {
    inputManager.reset();
    this.message.setText('DEFAULT CONTROLS RESTORED');
    audio.sfx('select');
    this.render();
  }

  back() {
    audio.sfx('select');
    this.scene.stop();
    this.scene.resume('Settings');
  }

  render() {
    const g = this.gfx;
    g.clear();
    ACTIONS.forEach((a, i) => {
      const active = i === this.row;
      this.labels[i].setTint(active ? 0xf6d98a : 0x8c869e);
      [0, 1].forEach((slot) => {
        const selected = active && slot === this.slot;
        const x = COL_X[slot]; const y = ROW_Y + i * ROW_H - 2;
        g.fillStyle(0x07050e, 0.9).fillRect(x, y, SLOT_W, ROW_H - 1);
        g.lineStyle(1, selected ? 0xf6d98a : 0x2d2a3f, 1).strokeRect(x + 0.5, y + 0.5, SLOT_W - 1, ROW_H - 2);
        const text = this.cells[i][slot];
        if (selected && this.listening) text.setText('PRESS INPUT...').setTint(0x9bf6ff);
        else {
          const code = inputManager.bindings[a.id][slot];
          text.setText(inputManager.nameOf(code)).setTint(!code ? 0x45405a : selected ? 0xf6d98a : 0xd9d3e6);
        }
      });
    });
  }
}
