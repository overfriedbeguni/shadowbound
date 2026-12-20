// Keyboard + mouse driven vertical menu rendered with the pixel font.

import { audio } from '../systems/AudioManager.js';

const COLORS = { idle: 0x8c869e, active: 0xf6d98a, disabled: 0x3d3850 };

export class MenuList {
  constructor(scene, items, { x = 240, y = 140, spacing = 15, scale = 1, align = 0.5 } = {}) {
    this.scene = scene;
    this.items = items;
    this.index = Math.max(0, items.findIndex((i) => i.enabled !== false));
    this.texts = items.map((item, i) => {
      const t = scene.add.bitmapText(x, y + i * spacing, 'pixel', item.label).setOrigin(align, 0.5).setScale(scale).setDepth(100);
      if (item.enabled !== false) {
        t.setInteractive({ useHandCursor: true });
        t.on('pointerover', () => this.select(i));
        t.on('pointerdown', () => { this.select(i); this.activate(); });
      }
      return t;
    });
    this.keyHandlers = {
      'keydown-UP': () => this.move(-1), 'keydown-W': () => this.move(-1),
      'keydown-DOWN': () => this.move(1), 'keydown-S': () => this.move(1),
      'keydown-ENTER': () => this.activate(), 'keydown-SPACE': () => this.activate(),
    };
    Object.entries(this.keyHandlers).forEach(([ev, fn]) => scene.input.keyboard.on(ev, fn));
    this.refresh();
  }

  move(dir) {
    const n = this.items.length;
    let i = this.index;
    for (let k = 0; k < n; k++) {
      i = (i + dir + n) % n;
      if (this.items[i].enabled !== false) break;
    }
    this.select(i);
  }

  select(i) {
    if (i === this.index) return;
    this.index = i;
    audio.sfx('move');
    this.refresh();
  }

  activate() {
    const item = this.items[this.index];
    if (!item || item.enabled === false) { audio.sfx('deny'); return; }
    audio.sfx('select');
    item.action();
  }

  refresh() {
    this.texts.forEach((t, i) => {
      const item = this.items[i];
      const active = i === this.index;
      t.setText(active && item.enabled !== false ? `> ${item.label} <` : item.label);
      t.setTint(item.enabled === false ? COLORS.disabled : active ? COLORS.active : COLORS.idle);
    });
  }

  destroy() {
    Object.entries(this.keyHandlers).forEach(([ev, fn]) => this.scene.input.keyboard.off(ev, fn));
    this.texts.forEach((t) => t.destroy());
    this.texts = [];
  }
}
