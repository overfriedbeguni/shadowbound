// Shared enemy behaviour: health, hit reaction, darkness empowerment and death.
// Concrete enemies provide a small state machine in update().

import { ENEMY } from '../config/constants.js';
import { audio } from '../systems/AudioManager.js';

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, texture, hp) {
    super(scene, x, y, texture);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    scene.enemies.add(this);
    this.setDepth(8);
    this.hp = hp;
    this.maxHp = hp;
    this.dead = false;
    this.state = 'patrol';
    this.stateUntil = 0;
    this.empowered = false;
    this.darknessSuppressedUntil = 0;
    this.aura = scene.add.ellipse(x, y, 26, 26, 0xc4622d, 0.0).setDepth(7);
  }

  get player() { return this.scene.player; }

  setState(state, duration = 0) {
    this.state = state;
    this.stateUntil = this.scene.time.now + duration;
  }

  suppressDarkness(time) { this.darknessSuppressedUntil = time + ENEMY.empowerSuppressMs; }

  // Enemies standing in a dark zone are stronger until a pulse burns the shadow off them.
  updateEmpowerment(time) {
    const inDark = this.scene.isDark(this.x);
    const now = inDark && time > this.darknessSuppressedUntil;
    if (now !== this.empowered) this.empowered = now;
    this.aura.setPosition(this.x, this.y).setFillStyle(0xc4622d, this.empowered ? 0.2 + Math.sin(time * 0.01) * 0.06 : 0);
  }

  get damageOut() { return (this.cfg?.damage ?? 2) + (this.empowered ? ENEMY.empowerDamageBonus : 0); }

  // Returns true if the hit landed.
  takeHit({ damage, kind, fromX }) {
    if (this.dead) return false;
    if (!this.canBeHurtBy(kind)) {
      this.scene.fx.burst('spark', this.x, this.y, 4);
      return false;
    }
    this.hp -= damage;
    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(70, () => { if (this.active) this.clearTint(); });
    this.scene.fx.burst('shade', this.x, this.y, 6);
    if (this.hp <= 0) { this.die(); return true; }
    this.onHurt(fromX, kind);
    return true;
  }

  canBeHurtBy() { return true; }
  onHurt() {}

  die() {
    this.dead = true;
    this.body.enable = false;
    this.aura.destroy();
    audio.sfx('enemyDie');
    this.scene.fx.burst('shade', this.x, this.y, 18);
    this.scene.dropLoot(this.x, this.y, this.lootTable);
    this.play(this.dieAnim);
    this.once('animationcomplete', () => this.destroy());
    this.scene.tweens.add({ targets: this, y: this.y - 6, alpha: 0.2, duration: 450 });
  }

  destroy(fromScene) {
    this.aura?.destroy();
    super.destroy(fromScene);
  }
}
