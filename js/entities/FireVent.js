// A floor vent on a repeating cycle: idle, a glowing warning, then a column of fire.
// The warning is long enough to read and the timing never changes, so it can be learned.

import { EMBER } from '../config/constants.js';
import { audio } from '../systems/AudioManager.js';

const IDLE_MS = 1700;
const WARN_MS = 750;
const FIRE_MS = 1000;

export class FireVent {
  constructor(scene, x, groundY, offset = 0) {
    this.scene = scene;
    this.x = x;
    this.groundY = groundY;
    this.offset = offset;
    this.period = IDLE_MS + WARN_MS + FIRE_MS;
    this.base = scene.add.image(x, groundY, 'vent').setOrigin(0.5, 1).setDepth(3);
    this.flame = scene.add.sprite(x, groundY - 6, 'flame_0').setOrigin(0.5, 1).setDepth(7).setVisible(false);
    this.flame.play('flame');
    this.phase = 'idle';
    this.lastEmber = 0;
    scene.addLight(0, 0, 44, { get x() { return x; }, get y() { return groundY - 24; } }, () => this.phase !== 'idle');
  }

  update(time) {
    const t = (time + this.offset) % this.period;
    const next = t < IDLE_MS ? 'idle' : t < IDLE_MS + WARN_MS ? 'warn' : 'fire';
    if (next !== this.phase) {
      if (next === 'fire') audio.sfx('vent');
      this.phase = next;
      this.flame.setVisible(next === 'fire');
    }
    if (this.phase === 'warn') {
      this.base.setTint(Math.floor(time / 70) % 2 ? 0xff9a50 : 0xffffff);
      if (time - this.lastEmber > 120) { this.lastEmber = time; this.scene.fx.burst('ember', this.x, this.groundY - 8, 2); }
    } else {
      this.base.clearTint();
    }
    if (this.phase === 'fire') {
      this.flame.setScale(1, 0.9 + Math.sin(time * 0.03) * 0.08);
      const p = this.scene.player;
      if (p.alive && Math.abs(p.x - this.x) < 10 && p.y > this.groundY - 64 && p.y < this.groundY + 4) p.takeDamage(EMBER.ventDamage, this.x);
    }
  }
}
