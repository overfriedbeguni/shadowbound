// Airborne enemy. Hovers on a lazy figure-eight, telegraphs, then dives at where the
// player was standing. Steel passes through it; only light (bolt or pulse) hurts.

import { ENEMY } from '../config/constants.js';
import { Enemy } from './Enemy.js';

export class FlyingWraith extends Enemy {
  constructor(scene, x, y) {
    super(scene, x, y, 'wraith_float_0', ENEMY.wraith.hp);
    this.cfg = ENEMY.wraith;
    this.body.setAllowGravity(false);
    this.body.setSize(14, 16).setOffset(6, 5);
    this.anchor = new Phaser.Math.Vector2(x, y);
    this.phase = Math.random() * 6;
    this.nextAttackAt = 0;
    this.diveVec = new Phaser.Math.Vector2();
    this.dealtDamage = false;
    this.lootTable = { coins: 1, energyChance: 0.7 };
    this.dieAnim = 'wraith-die';
    this.setState('hover');
    this.play('wraith-float');
  }

  canBeHurtBy(kind) { return kind !== 'sword'; }

  update(time) {
    if (this.dead || !this.active) return;
    this.updateEmpowerment(time);
    const p = this.player;
    const cfg = this.cfg;
    const mul = this.empowered ? ENEMY.empowerSpeedMul : 1;

    switch (this.state) {
      case 'hover': {
        const t = time * 0.0016 + this.phase;
        const tx = this.anchor.x + Math.sin(t) * 56;
        const ty = this.anchor.y + Math.sin(t * 2) * 12;
        this.body.setVelocity((tx - this.x) * 3, (ty - this.y) * 3);
        const d = Phaser.Math.Distance.Between(this.x, this.y, p.x, p.y);
        if (p.alive && d < cfg.sight && time > this.nextAttackAt) this.setState('telegraph', cfg.telegraphMs);
        break;
      }
      case 'telegraph':
        this.body.setVelocity(0, 0);
        if (this.stateUntil - time > cfg.telegraphMs - 20) this.scene.audio.sfx('warn');
        this.setTexture('wraith_tele');
        if (time > this.stateUntil) {
          this.diveVec.set(p.x - this.x, p.y - 4 - this.y).normalize();
          this.dealtDamage = false;
          this.setState('dive', cfg.diveMs);
          this.setTexture('wraith_dive');
        }
        break;
      case 'dive':
        this.body.setVelocity(this.diveVec.x * cfg.diveSpeed * mul, this.diveVec.y * cfg.diveSpeed * mul);
        if (!this.dealtDamage && Phaser.Math.Distance.Between(this.x, this.y, p.x, p.y) < 15) {
          this.dealtDamage = p.takeDamage(this.damageOut, this.x);
        }
        if (time > this.stateUntil || this.body.blocked.down || this.body.blocked.up) this.setState('recover', cfg.recoverMs);
        break;
      case 'recover': {
        const ax = this.anchor.x - this.x; const ay = this.anchor.y - this.y;
        this.body.setVelocity(ax * 1.6, ay * 1.6);
        this.play('wraith-float', true);
        if (time > this.stateUntil) { this.nextAttackAt = time + 1300; this.setState('hover'); }
        break;
      }
      default:
    }
    this.setFlipX(p.x < this.x);
  }

  onHurt(fromX) {
    this.setState('recover', 700);
    this.body.setVelocity(Math.sign(this.x - fromX) * 90, -30);
  }
}
