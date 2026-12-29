// Armoured melee enemy. Its tower shield turns away sword and bolt hits from the front, so the
// answers are: pulse (pierces the guard), strike it from behind (dash through it), or punish the
// recovery after it swings. States: patrol -> chase (guarding) -> windup -> strike -> recover.

import { EMBER } from '../config/constants.js';
import { Enemy } from './Enemy.js';
import { audio } from '../systems/AudioManager.js';

export class EmberKnight extends Enemy {
  constructor(scene, x, y, range) {
    super(scene, x, y, 'knight_walk_0', EMBER.knight.hp);
    this.cfg = EMBER.knight;
    this.body.setSize(16, 30).setOffset(11, 6);
    this.home = x;
    this.range = range * 16;
    this.dir = Math.random() < 0.5 ? -1 : 1;
    this.struck = false;
    this.lostSightAt = 0;
    this.lootTable = { coins: 4, energyChance: 0.5 };
    this.dieAnim = 'knight-die';
    this.aura.setSize(34, 40);
    this.setState('patrol');
    this.play('knight-walk');
  }

  get guarding() { return this.state === 'patrol' || this.state === 'chase' || this.state === 'pause'; }
  get speedMul() { return this.empowered ? 1.3 : 1; }

  hasGroundAhead(dir) {
    const tile = this.scene.groundLayer.getTileAtWorldXY(this.x + dir * 16, this.body.bottom + 4);
    return !!tile && tile.collides;
  }

  canSeePlayer() {
    const p = this.player;
    if (!p.alive) return false;
    const dx = p.x - this.x;
    return Math.abs(p.y - this.y) < 44 && Math.abs(dx) < this.cfg.sight * (this.empowered ? 1.25 : 1) && (Math.sign(dx) === this.dir || Math.abs(dx) < 40);
  }

  canBeHurtBy(kind, fromX) {
    if (kind === 'pulse') return true;                       // light pierces the shield
    const attackerInFront = Math.sign((fromX ?? this.x) - this.x) === this.dir;
    return !(this.guarding && attackerInFront);
  }

  takeHit(hit) {
    if (this.dead) return false;
    if (!this.canBeHurtBy(hit.kind, hit.fromX)) {
      audio.sfx('clink');
      this.scene.fx.burst('spark', this.x + this.dir * 14, this.y - 2, 8);
      if (hit.kind === 'sword') this.player.body.setVelocityX(-this.dir * 90);   // the shield shoves you back
      return false;
    }
    return super.takeHit(hit);
  }

  update(time) {
    if (this.dead || !this.active) return;
    this.updateEmpowerment(time);
    const cfg = this.cfg; const p = this.player;
    switch (this.state) {
      case 'patrol':
        this.body.setVelocityX(this.dir * cfg.patrolSpeed * this.speedMul);
        if (!this.hasGroundAhead(this.dir) || this.body.blocked.left || this.body.blocked.right || Math.abs(this.x - this.home) > this.range) {
          this.dir = Math.abs(this.x - this.home) > this.range ? Math.sign(this.home - this.x) || 1 : -this.dir;
          this.setState('pause', 600);
        }
        if (this.canSeePlayer()) this.setState('chase');
        break;
      case 'pause':
        this.body.setVelocityX(0);
        if (time > this.stateUntil) this.setState('patrol');
        if (this.canSeePlayer()) this.setState('chase');
        break;
      case 'chase': {
        const dx = p.x - this.x;
        this.dir = Math.sign(dx) || this.dir;
        if (!p.alive) { this.setState('patrol'); break; }
        if (Math.abs(dx) < cfg.reach && Math.abs(p.y - this.y) < 34 && this.body.blocked.down) {
          this.body.setVelocityX(0);
          this.struck = false;
          this.setState('windup', cfg.windupMs);
          audio.sfx('warn');
          break;
        }
        this.body.setVelocityX(this.hasGroundAhead(this.dir) ? this.dir * cfg.chaseSpeed * this.speedMul : 0);
        if (this.canSeePlayer()) this.lostSightAt = time; else if (time - this.lostSightAt > 1800) this.setState('patrol');
        break;
      }
      case 'windup':
        this.body.setVelocityX(0);
        this.setTint(Math.floor(time / 55) % 2 ? 0xffa060 : 0xffffff);
        if (time > this.stateUntil) { this.clearTint(); this.setState('strike', cfg.strikeMs); this.body.setVelocityX(this.dir * 60); }
        break;
      case 'strike':
        if (!this.struck && time > this.stateUntil - cfg.strikeMs + 50) {
          this.struck = true;
          audio.sfx('sword');
          const dx = (p.x - this.x) * this.dir;
          if (dx > -8 && dx < cfg.reach + 8 && Math.abs(p.y - this.y) < 28) p.takeDamage(this.damageOut, this.x);
        }
        if (time > this.stateUntil) { this.body.setVelocityX(0); this.setState('recover', cfg.recoverMs); }
        break;
      case 'recover':
        this.body.setVelocityX(0);
        if (time > this.stateUntil) this.setState(this.canSeePlayer() ? 'chase' : 'patrol');
        break;
      case 'hurt':
        if (time > this.stateUntil) this.setState('chase');
        break;
      default:
    }
    this.setFlipX(this.dir < 0);
    if (this.state === 'windup') this.setTexture('knight_windup');
    else if (this.state === 'strike') this.setTexture('knight_strike');
    else if (this.state === 'recover') this.setTexture('knight_open');
    else if (this.state === 'hurt') this.setTexture('knight_hurt');
    else if (Math.abs(this.body.velocity.x) > 4) this.play('knight-walk', true);
    else this.setTexture('knight_walk_0');
  }

  onHurt(fromX) {
    this.setState('hurt', 300);
    this.clearTint();
    this.body.setVelocity(Math.sign(this.x - fromX) * 60, -50);
  }
}
