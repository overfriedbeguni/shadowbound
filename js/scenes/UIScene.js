// Heads-up display. Runs in parallel with GameScene and only reads the shared `hud` object.

import { VIEW, PLAYER } from '../config/constants.js';
import { inputManager } from '../systems/InputManager.js';

const ABILITIES = [
  { icon: 'ico_sword', key: 'J', action: 'sword', cost: 0 },
  { icon: 'ico_bolt', key: 'K', action: 'bolt', cost: PLAYER.boltCost },
  { icon: 'ico_pulse', key: 'Q', action: 'pulse', cost: PLAYER.pulseCost },
  { icon: 'ico_shield', key: 'F', action: 'shield', cost: PLAYER.shieldCost },
  { icon: 'ico_reveal', key: 'R', action: 'reveal', cost: 1 },
  { icon: 'ico_dash', key: 'SH', action: 'dash', cost: PLAYER.dashCost, needs: 'dash' },
];

export class UIScene extends Phaser.Scene {
  constructor() { super('UI'); }

  create() {
    this.hud = this.registry.get('hud');
    this.hearts = Array.from({ length: 7 }, (_, i) => this.add.image(8 + i * 13, 8, 'heart_full').setOrigin(0).setVisible(false));
    this.bars = this.add.graphics();
    this.add.image(VIEW.width - 52, 7, 'ico_coin').setOrigin(0);
    this.add.image(VIEW.width - 52, 19, 'ico_shard').setOrigin(0);
    this.coinText = this.add.bitmapText(VIEW.width - 40, 8, 'pixel', '0').setTint(0xf6d98a);
    this.fragText = this.add.bitmapText(VIEW.width - 40, 20, 'pixel', '0').setTint(0x9bf6ff);
    this.slots = ABILITIES.map((a, i) => ({
      def: a,
      icon: this.add.image(8 + i * 17, VIEW.height - 25, a.icon).setOrigin(0),
      label: this.add.bitmapText(8 + i * 17 + 6, VIEW.height - 10, 'pixel', a.key).setOrigin(0.5, 0).setTint(0x6d6784),
    }));
    this.bossName = this.add.bitmapText(VIEW.width / 2, VIEW.height - 34, 'pixel', '').setOrigin(0.5).setTint(0xc9c3b2).setVisible(false);
    this.toast = this.add.bitmapText(VIEW.width / 2, 40, 'pixel', '').setOrigin(0.5).setScale(1);
    this.dialogBox = this.add.graphics().setVisible(false);
    this.dialogText = this.add.bitmapText(32, 0, 'pixel', '').setTint(0xd9d3e6).setVisible(false);
    this.dialogHint = this.add.bitmapText(VIEW.width - 34, 0, 'pixel', 'E CLOSE').setOrigin(1, 0).setTint(0x6d6784).setVisible(false);
    this.dialogShown = null;
    this.dialogStart = 0;
  }

  update(time) {
    const h = this.hud;
    if (!h) return;
    this.drawHearts(h);
    this.drawEnergy(h, time);
    this.coinText.setText(String(h.coins));
    this.fragText.setText(String(h.fragments));
    this.drawAbilities(h);
    this.drawBoss(h);
    this.drawTimer(h, time);
    this.drawToast(h, time);
    this.drawDialog(h, time);
  }

  drawHearts(h) {
    const count = Math.ceil(h.maxHp / 2);
    this.hearts.forEach((img, i) => {
      if (i >= count) { img.setVisible(false); return; }
      const units = h.hp - i * 2;
      img.setVisible(true).setTexture(units >= 2 ? 'heart_full' : units === 1 ? 'heart_half' : 'heart_empty');
    });
  }

  drawEnergy(h, time) {
    const g = this.bars;
    g.clear();
    const x = 8; const y = 24;
    const w = Math.round(h.maxEnergy * 0.8);
    g.fillStyle(0x07050e, 1).fillRect(x - 1, y - 1, w + 2, 8);
    g.fillStyle(0x3a3350, 1).fillRect(x - 1, y - 1, w + 2, 1).fillRect(x - 1, y - 1, 1, 8);
    const ratio = Phaser.Math.Clamp(h.energy / h.maxEnergy, 0, 1);
    const low = ratio < 0.25;
    const flash = time - (h.flashEnergy || 0) < 220;
    const color = flash ? 0xc4622d : low ? (Math.floor(time / 180) % 2 ? 0xc4622d : 0x2b8f9c) : 0x6fe7f2;
    g.fillStyle(color, 1).fillRect(x, y, Math.round(w * ratio), 6);
    g.fillStyle(0xd9fbff, 0.6).fillRect(x, y, Math.round(w * ratio), 1);
    // Ticks mark what each ability would cost, so spending is never a surprise.
    [[PLAYER.shieldCost, 0xe3b04b], [PLAYER.pulseCost, 0xc4622d]].forEach(([cost, c]) => {
      const tx = x + Math.round((cost / h.maxEnergy) * w);
      g.fillStyle(c, 0.9).fillRect(tx, y + 6, 1, 2);
    });
  }

  drawAbilities(h) {
    this.slots.forEach(({ def, icon, label }) => {
      const locked = def.needs && !h.abilities[def.needs];
      const afford = h.energy >= def.cost;
      let alpha = locked ? 0.25 : afford ? 1 : 0.45;
      if (def.action === 'shield' && h.shielded) alpha = 1;
      if (def.action === 'reveal' && h.revealing) alpha = 1;
      if (def.action === 'pulse' && !h.pulseReady) alpha = Math.min(alpha, 0.5);
      label.setText(inputManager.hint(def.action));
      icon.setAlpha(alpha);
      label.setAlpha(locked ? 0.3 : 1);
    });
  }

  drawBoss(h) {
    const b = h.boss;
    this.bossName.setVisible(!!b);
    if (!b) return;
    this.bossName.setText(b.name);
    const w = 220; const x = (VIEW.width - w) / 2; const y = VIEW.height - 24;
    const g = this.bars;
    g.fillStyle(0x07050e, 1).fillRect(x - 2, y - 2, w + 4, 8);
    g.fillStyle(0x3a3350, 1).fillRect(x - 2, y - 2, w + 4, 1);
    g.fillStyle(0x8f2b3a, 1).fillRect(x, y, Math.round(w * Math.max(0, b.hp) / b.max), 4);
    g.fillStyle(0xd47080, 0.7).fillRect(x, y, Math.round(w * Math.max(0, b.hp) / b.max), 1);
    g.fillStyle(0x07050e, 1).fillRect(x + w / 2, y, 1, 4);
  }

  drawTimer(h, time) {
    const t = h.timer;
    this.timerText = this.timerText || this.add.bitmapText(VIEW.width / 2, 58, 'pixel', '').setOrigin(0.5).setTint(0xffb04a);
    this.timerText.setVisible(!!t);
    if (!t) return;
    const left = Phaser.Math.Clamp((t.until - time) / t.total, 0, 1);
    const w = 140; const x = (VIEW.width - w) / 2; const y = 66;
    const g = this.bars;
    g.fillStyle(0x07050e, 1).fillRect(x - 1, y - 1, w + 2, 7);
    g.fillStyle(left < 0.3 && Math.floor(time / 120) % 2 ? 0xffffff : 0xe2562a, 1).fillRect(x, y, Math.round(w * left), 5);
    this.timerText.setText(t.label);
  }

  drawToast(h, time) {
    const t = h.toast;
    if (!t) { this.toast.setAlpha(0); return; }
    const left = t.until - time;
    this.toast.setText(t.text).setTint(0xf6d98a).setAlpha(Phaser.Math.Clamp(Math.min(left / 400, (2400 - left) / 250), 0, 1));
  }

  drawDialog(h, time) {
    const open = !!h.dialog;
    this.dialogBox.setVisible(open);
    this.dialogText.setVisible(open);
    this.dialogHint.setVisible(open);
    if (!open) { this.dialogShown = null; return; }
    if (this.dialogShown !== h.dialog) { this.dialogShown = h.dialog; this.dialogStart = time; }
    const lines = this.wrap(h.dialog, 68);
    const boxH = lines.length * 10 + 16;
    const y = VIEW.height - 38 - boxH;
    this.dialogBox.clear().fillStyle(0x07050e, 0.92).fillRect(24, y, VIEW.width - 48, boxH)
      .lineStyle(1, 0x57536a, 1).strokeRect(24.5, y + 0.5, VIEW.width - 49, boxH - 1)
      .fillStyle(0x2b8f9c, 1).fillRect(24, y, 3, boxH);
    const shown = Math.floor((time - this.dialogStart) / 22);
    this.dialogText.setPosition(34, y + 8).setText(lines.join('\n').slice(0, shown));
    this.dialogHint.setPosition(VIEW.width - 30, y + boxH - 9);
  }

  wrap(text, width) {
    const out = []; let line = '';
    text.split(' ').forEach((word) => {
      if ((line + ' ' + word).trim().length > width) { out.push(line); line = word; } else line = (line + ' ' + word).trim();
    });
    if (line) out.push(line);
    return out;
  }
}
