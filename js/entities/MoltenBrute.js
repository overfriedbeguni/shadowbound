// Large, slow brute. It rears up (clear warning), then stomps: an instant quake around it plus
// two waves of cracked ground racing along the floor. Jump the waves, hit it while it recovers.

import { EMBER } from '../config/constants.js';
import { Enemy } from './Enemy.js';
import { audio } from '../systems/AudioManager.js';

export class MoltenBrute extends Enemy {
  constructor(scene, x, y, range) {
    super(scene, x, y, 'beast_walk_0', EMBER.brute.hp);
    this.cfg = EMBER.brute;
    this.body.setSize(40, 30).setOffset(8, 16);
    this.home = x;
    this.range = range * 16;
    this.dir = Math.random() < 0.5 ? -1 : 1;
    this.lootTable = { coins: 6, energyChance: 0.8 };
    this.dieAnim = 'beast-die';
    this.aura.setSize(54, 40);
    this.setState('patrol');
    this.play('beast-walk');
  }

  get speedMul() { return this.empowered ? 1.35 : 1; }

  hasGroundAhead(dir) {
    const tile = this.scene.groundLayer.getTileAtWorldXY(this.x + dir * 26, this.body.bottom + 4);
    return !!tile && tile.collides;
  }

  update(time) {
    if (this.dead || !this.active) return;
    this.updateEmpowerment(time);
    const cfg = this.cfg; const p = this.player;
    const near = p.alive && Math.abs(p.x - this.x) < cfg.sight && Math.abs(p.y - this.y) < 50;
    switch (this.state) {
      case 'patrol':
        this.body.setVelocityX(this.dir * cfg.patrolSpeed * this.speedMul);
        if (!this.hasGroundAhead(this.dir) || this.body.blocked.left || this.body.blocked.right || Math.abs(this.x - this.home) > this.range) {
          this.dir = Math.abs(this.x - this.home) > this.range ? Math.sign(this.home - this.x) || 1 : -this.dir;
          this.setState('pause', 700);
        }
        if (near) this.setState('chase');
        break;
      case 'pause':
        this.body.setVelocityX(0);
        if (time > this.stateUntil) this.setState('patrol');
        break;
      case 'chase': {
        const dx = p.x - this.x;
        this.dir = Math.sign(dx) || this.dir;
        if (Math.abs(dx) < 62 && near) { this.body.setVelocityX(0); this.setState('windup', cfg.windupMs / (this.empowered ? 1.2 : 1)); audio.sfx('warn'); break; }
        this.body.setVelocityX(this.hasGroundAhead(this.dir) ? this.dir * cfg.chaseSpeed * this.speedMul : 0);
        if (!near) this.setState('patrol');
        break;
      }
      case 'windup':
        this.body.setVelocityX(0);
        this.setX(this.x + Math.sin(time * 0.06) * 0.4);      // trembling
        if (time > this.stateUntil) this.stomp();
        break;
      case 'recover':
        this.body.setVelocityX(0);
        if (time > this.stateUntil) this.setState('chase');
        break;
      default:
    }
    this.setFlipX(this.dir < 0);
    if (this.state === 'windup') this.setTexture('beast_windup');
    else if (this.state === 'recover') this.setTexture(this.stateUntil - this.scene.time.now > this.cfg.recoverMs - 260 ? 'beast_stomp' : 'beast_walk_0');
    else if (Math.abs(this.body.velocity.x) > 4) this.play('beast-walk', true);
    else this.setTexture('beast_walk_0');
  }

  stomp() {
    audio.sfx('slam');
    this.scene.cameras.main.shake(200, 0.008);
    this.scene.fx.burst('dust', this.x, this.body.bottom, 12);
    this.scene.fx.burst('ember', this.x, this.body.bottom - 4, 8);
    const p = this.player;
    if (p.alive && p.body.blocked.down && Math.abs(p.x - this.x) < this.cfg.quakeRadius) p.takeDamage(this.damageOut, this.x);
    [-1, 1].forEach((d) => this.scene.spawnWave(this.x + d * 24, this.body.bottom, d, this.cfg.waveSpeed, 'lava_wave'));
    this.setState('recover', this.cfg.recoverMs);
  }

  onHurt(fromX) {
    // Too heavy to be shoved around; a flinch and a tiny slide only.
    this.clearTint();
    if (this.state === 'patrol' || this.state === 'pause') this.setState('chase');
    this.body.setVelocityX(Math.sign(this.x - fromX) * 20);
  }
}
