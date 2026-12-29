import { VIEW } from '../config/constants.js';
import { MenuList } from '../ui/MenuList.js';
import { Backdrop } from '../ui/Backdrop.js';
import { audio } from '../systems/AudioManager.js';
import { WORLDS } from '../data/levels.js';
import { saveManager } from '../systems/SaveManager.js';

const TAGLINES = { 1: 'A FIRST SPARK RETURNS TO THE FOREST', 2: 'THE FURNACE GOES COLD. THE DEPTHS BREATHE AGAIN' };

export class GameOverScene extends Phaser.Scene {
  constructor() { super('GameOver'); }

  init(data) { this.levelId = (data && data.levelId) || '1-1'; }

  create() {
    this.backdrop = new Backdrop(this, { dim: 0.7 });
    this.cameras.main.fadeIn(500, 0, 0, 0);
    audio.stopAmbient();
    this.add.bitmapText(VIEW.width / 2, 78, 'pixel', 'THE LIGHT FADES').setOrigin(0.5).setScale(3).setTint(0x8f2b3a).setDepth(100);
    this.add.bitmapText(VIEW.width / 2, 106, 'pixel', 'THE DARK REMEMBERS YOU. RISE AGAIN.').setOrigin(0.5).setTint(0x6d6784).setDepth(100);
    this.list = new MenuList(this, [
      { label: 'RETRY FROM CHECKPOINT', action: () => this.scene.start('Game', { levelId: this.levelId, fresh: false }) },
      { label: 'QUIT TO MENU', action: () => this.scene.start('Menu') },
    ], { x: VIEW.width / 2, y: 148, spacing: 17 });
    this.events.once('shutdown', () => this.list.destroy());
  }

  update(time) { this.backdrop.update(time); }
}

export class VictoryScene extends Phaser.Scene {
  constructor() { super('Victory'); }

  init(data) { this.stats = data; }

  // The level that follows this one, if it exists and is unlocked.
  nextLevel() {
    const flat = WORLDS.filter((w) => w.ready).flatMap((w) => w.levels.map((id) => ({ id, world: w.id })));
    const i = flat.findIndex((l) => l.id === this.stats.levelId);
    const next = flat[i + 1];
    return next && next.world <= saveManager.progress.unlockedWorld ? next : null;
  }

  create() {
    this.backdrop = new Backdrop(this, { dim: 0.4 });
    this.cameras.main.fadeIn(900, 230, 250, 255);
    audio.stopAmbient();
    audio.playMusic('menu');
    const s = this.stats;
    const mins = Math.floor(s.seconds / 60); const secs = String(s.seconds % 60).padStart(2, '0');
    this.add.bitmapText(VIEW.width / 2, 50, 'pixel', `WORLD ${s.world} COMPLETE`).setOrigin(0.5).setScale(3).setTint(0xf6d98a).setDepth(100);
    this.add.bitmapText(VIEW.width / 2, 76, 'pixel', TAGLINES[s.world] || 'THE LIGHT GROWS').setOrigin(0.5).setTint(0x9bf6ff).setDepth(100);
    [`LEVEL  ${s.levelName}`, `COINS  ${s.coins}`, `LIGHT FRAGMENTS  ${s.fragments}`, `TIME  ${mins}:${secs}`].forEach((line, i) => {
      this.add.bitmapText(VIEW.width / 2, 108 + i * 13, 'pixel', line).setOrigin(0.5).setTint(0xbdb7cf).setDepth(100);
    });
    const next = this.nextLevel();
    const nextWorld = WORLDS.find((w) => w.id === s.world + 1);
    if (!next) this.add.bitmapText(VIEW.width / 2, 170, 'pixel', nextWorld && !nextWorld.ready ? `${nextWorld.name} LIES SEALED IN THIS BUILD` : 'MORE OF THE DARK AWAITS').setOrigin(0.5).setTint(0x6d6784).setDepth(100);
    const items = [];
    if (next) items.push({ label: `NEXT: ${next.id}`, action: () => this.scene.start('Game', { levelId: next.id, fresh: true }) });
    items.push({ label: 'LEVEL SELECT', action: () => this.scene.start('LevelSelect') }, { label: 'MAIN MENU', action: () => this.scene.start('Menu') });
    this.list = new MenuList(this, items, { x: VIEW.width / 2, y: next ? 180 : 204, spacing: 16 });
    this.events.once('shutdown', () => this.list.destroy());
  }

  update(time) { this.backdrop.update(time); }
}
