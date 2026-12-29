// Ground enemy. States: patrol -> chase -> windup -> strike -> recover.
// The windup is readable (arm raised, amber flash) and the recover is the player's opening.

import { ENEMY } from '../config/constants.js';
import { Enemy } from './Enemy.js';

export class ShadowWalker extends Enemy {
  constructor(scene, x, y, range) {
    super(scene, x, y, 'walker_walk_0', ENEMY.walker.hp);
    this.cfg = ENEMY.walker;
    this.body.setSize(14, 16).setOffset(7, 6);
    this.home = x;
    this.range = range * 16;
    this.dir = Math.random() < 0.5 ? -1 : 1;
    this.struck = false;
    this.lostSightAt = 0;
    this.lootTable = { coins: 2, energyChance: 0.3 };
    this.dieAnim = 'walker-die';
    this.setState('patrol');
    this.play('walker-walk');
  }

  get speedMul() { return this.empowered ? ENEMY.empowerSpeedMul : 1; }

  hasGroundAhead(dir) {
    const tile = this.scene.groundLayer.getTileAtWorldXY(this.x + dir * 14, this.body.bottom + 4);
    return !!tile && tile.collides;
  }

  canSeePlayer() {
    const p = this.player;
    if (!p.alive) return false;
    const dx = p.x - this.x;
    const dy = Math.abs(p.y - this.y);
    const sight = this.cfg.sight * (this.empowered ? 1.25 : 1);
    if (dy > 40 || Math.abs(dx) > sight) return false;
    return Math.sign(dx) === this.dir || Math.abs(dx) < 36;
  }

  update(time) {
    if (this.dead || !this.active) return;
    this.updateEmpowerment(time);
    const cfg = this.cfg;
    const p = this.player;
    const grounded = this.body.blocked.down;

    switch (this.state) {
      case 'patrol': {
        this.body.setVelocityX(this.dir * cfg.patrolSpeed * this.speedMul);
        const edge = !this.hasGroundAhead(this.dir) || this.body.blocked.left || this.body.blocked.right;
        if (edge || Math.abs(this.x - this.home) > this.range) {
          this.dir *= -1;
          if (Math.abs(this.x - this.home) > this.range) this.dir = Math.sign(this.home - this.x) || 1;
          this.setState('pause', 500);
        }
        if (this.canSeePlayer()) this.setState('chase');
        break;
      }
      case 'pause':
        this.body.setVelocityX(0);
        if (time > this.stateUntil) this.setState('patrol');
        if (this.canSeePlayer()) this.setState('chase');
        break;
      case 'chase': {
        const dx = p.x - this.x;
        this.dir = Math.sign(dx) || this.dir;
        const near = Math.abs(dx) < cfg.reach - 2;
        if (!p.alive) { this.setState('patrol'); break; }
        if (near && grounded && Math.abs(p.y - this.y) < 30) {
          this.body.setVelocityX(0);
          this.struck = false;
          this.setState('windup', cfg.windupMs);
          this.scene.audio.sfx('warn');
          break;
        }
        const blocked = !this.hasGroundAhead(this.dir);
        this.body.setVelocityX(blocked ? 0 : this.dir * cfg.chaseSpeed * this.speedMul);
        if (this.canSeePlayer()) this.lostSightAt = time;
        else if (time - this.lostSightAt > 1500) this.setState('patrol');
        break;
      }
      case 'windup':
        this.body.setVelocityX(0);
        this.setTint(Math.floor(time / 60) % 2 ? 0xffb060 : 0xffffff);
        if (time > this.stateUntil) { this.clearTint(); this.setState('strike', cfg.strikeMs); this.body.setVelocityX(this.dir * 85 * this.speedMul); }
        break;
      case 'strike':
        if (!this.struck && time > this.stateUntil - cfg.strikeMs + 40) {
          this.struck = true;
          const dx = (p.x - this.x) * this.dir;
          if (dx > -6 && dx < cfg.reach && Math.abs(p.y - this.y) < 24) p.takeDamage(this.damageOut, this.x);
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
    this.chooseFrame();
  }

  chooseFrame() {
    if (this.state === 'windup') this.setTexture('walker_windup');
    else if (this.state === 'strike') this.setTexture('walker_strike');
    else if (this.state === 'hurt') this.setTexture('walker_hurt');
    else if (Math.abs(this.body.velocity.x) > 5) this.play('walker-walk', true);
    else this.setTexture('walker_walk_0');
  }

  onHurt(fromX) {
    this.setState('hurt', 260);
    this.clearTint();
    this.body.setVelocity(Math.sign(this.x - fromX) * 90, -80);
  }
}
