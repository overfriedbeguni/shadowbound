// World 1 mini-boss. The Warden is only vulnerable in the windows after it overextends:
//   slam   - telegraphed leap onto where you stood, sends two ground waves, then recovers
//   charge - telegraphed rush across the arena; hitting the wall stuns it and exposes its core
//   volley - (phase 2) a fan of shadow orbs
// Phase 2 starts at half health: faster, shorter pauses, and the volley joins the rotation.

import { BOSS } from '../config/constants.js';
import { Enemy } from './Enemy.js';
import { audio } from '../systems/AudioManager.js';

export class Gloomwarden extends Enemy {
  constructor(scene, x, groundY, arena) {
    super(scene, x, groundY - 22, 'warden_idle_0', BOSS.hp);
    this.isBoss = true;
    this.arena = arena;
    this.body.setSize(46, 38).setOffset(13, 14);
    this.setDepth(9);
    this.groundY = groundY;
    this.dir = -1;
    this.phase = 1;
    this.lastAttack = '';
    this.leapTarget = 0;
    this.leaving = false;
    this.hitPlayerThisMove = false;
    this.aura.setVisible(false);
    this.marker = scene.add.ellipse(x, groundY - 2, 52, 9, 0xc4622d, 0).setStrokeStyle(1, 0xe3b04b, 0).setDepth(6);
    this.dieAnim = 'warden-die';
    this.lootTable = { coins: 0, energyChance: 0 };
    this.setState('dormant');
    this.play('warden-idle');
    this.body.setAllowGravity(true);
  }

  get speedMul() { return this.phase === 2 ? 1.25 : 1; }
  get vulnerable() { return this.state === 'stun' || this.state === 'slamRecover'; }

  awaken() {
    this.setState('roar', 1400);
    this.scene.hud.boss = { name: 'THE GLOOMWARDEN', hp: this.hp, max: this.maxHp };
    audio.sfx('roar');
    this.scene.cameras.main.shake(900, 0.005);
  }

  // ---- damage ------------------------------------------------------------

  takeHit(hit) {
    if (this.dead || this.state === 'dormant' || this.state === 'roar') return false;
    if (!this.vulnerable) {
      this.scene.fx.burst('spark', this.x + this.dir * 12, this.y - 4, 5);
      audio.sfx('clink');
      return false;
    }
    const landed = super.takeHit(hit);
    if (landed && !this.dead) {
      this.scene.hud.boss.hp = this.hp;
      this.setTexture('warden_hurt');
      if (this.phase === 1 && this.hp <= this.maxHp * BOSS.phase2At) this.enterPhaseTwo();
    }
    return landed;
  }

  enterPhaseTwo() {
    this.phase = 2;
    this.setState('roar', 1200);
    this.body.setVelocityX(0);
    audio.sfx('roar');
    this.scene.cameras.main.shake(700, 0.007);
    this.scene.fx.burst('ember', this.x, this.y - 10, 20);
    this.scene.showToast('THE WARDEN RAGES');
  }

  die() {
    this.dead = true;
    this.body.enable = false;
    this.marker.destroy();
    this.scene.hud.boss = null;
    audio.sfx('roar');
    this.scene.onBossDefeated(this);
    this.play(this.dieAnim);
    this.scene.tweens.add({ targets: this, y: this.y + 6, duration: 1800 });
    const scene = this.scene;
    scene.time.addEvent({ delay: 220, repeat: 8, callback: () => { if (this.active) scene.fx.burst('shade', this.x + Phaser.Math.Between(-24, 24), this.y + Phaser.Math.Between(-20, 14), 8); } });
    this.once('animationcomplete', () => this.scene.tweens.add({ targets: this, alpha: 0, duration: 600, onComplete: () => this.destroy() }));
  }

  // ---- behaviour ---------------------------------------------------------

  update(time) {
    if (this.dead || !this.active) return;
    const p = this.player;
    const grounded = this.body.blocked.down;
    const dx = p.x - this.x;

    switch (this.state) {
      case 'dormant': return;
      case 'roar':
        this.setTexture('warden_windup');
        if (time > this.stateUntil) this.setState('idle', 700);
        break;
      case 'idle':
        this.body.setVelocityX(0);
        this.dir = Math.sign(dx) || this.dir;
        this.play('warden-idle', true);
        if (time > this.stateUntil) this.pickAttack();
        break;
      case 'slamTelegraph':
        this.setTexture('warden_windup');
        this.marker.setFillStyle(0xc4622d, 0.15 + (Math.floor(time / 90) % 2) * 0.15).setStrokeStyle(1, 0xe3b04b, 1);
        if (time > this.stateUntil) this.beginLeap();
        break;
      case 'leap':
        this.setTexture('warden_slam');
        if (grounded && time > this.stateUntil) this.land();
        break;
      case 'slamRecover':
        this.body.setVelocityX(0);
        this.setTexture('warden_stun');
        if (time > this.stateUntil) this.setState('idle', 500 / this.speedMul);
        break;
      case 'chargeTelegraph':
        this.dir = Math.sign(dx) || this.dir;
        this.setTexture('warden_windup');
        this.setTint(Math.floor(time / 80) % 2 ? 0xffa060 : 0xffffff);
        if (time > this.stateUntil) { this.clearTint(); this.hitPlayerThisMove = false; this.setState('charge', 1800); audio.sfx('roar'); }
        break;
      case 'charge':
        this.setTexture('warden_charge');
        this.body.setVelocityX(this.dir * BOSS.chargeSpeed * this.speedMul);
        if (!this.hitPlayerThisMove && Math.abs(dx) < 34 && Math.abs(p.y - this.y) < 36) this.hitPlayerThisMove = p.takeDamage(BOSS.damage, this.x);
        if (this.body.blocked.left || this.body.blocked.right || time > this.stateUntil) this.crash();
        break;
      case 'stun':
        this.body.setVelocityX(0);
        this.setTexture('warden_stun');
        this.body.setSize(46, 30).setOffset(13, 22);
        if (time > this.stateUntil) { this.body.setSize(46, 38).setOffset(13, 14); this.setState('idle', 500 / this.speedMul); }
        break;
      case 'volleyTelegraph':
        this.dir = Math.sign(dx) || this.dir;
        this.setTexture('warden_windup');
        if (time > this.stateUntil) this.fireVolley();
        break;
      case 'volleyRecover':
        this.setTexture('warden_idle_0');
        if (time > this.stateUntil) this.setState('idle', 500);
        break;
      default:
    }
    this.setFlipX(this.dir < 0);
    this.leaving = false;
  }

  pickAttack() {
    const options = this.phase === 2 ? ['slam', 'charge', 'volley'] : ['slam', 'charge'];
    const choices = options.filter((o) => o !== this.lastAttack);
    const choice = Phaser.Utils.Array.GetRandom(choices);
    this.lastAttack = choice;
    const time = this.scene.time.now;
    if (choice === 'slam') {
      this.marker.setPosition(Phaser.Math.Clamp(this.player.x, this.arena.minX + 30, this.arena.maxX - 30), this.groundY - 2);
      this.leapTarget = this.marker.x;
      this.setState('slamTelegraph', BOSS.slamTelegraphMs / this.speedMul);
      audio.sfx('warn');
    } else if (choice === 'charge') {
      this.setState('chargeTelegraph', BOSS.chargeTelegraphMs / this.speedMul);
      audio.sfx('warn');
    } else {
      this.setState('volleyTelegraph', 650);
      audio.sfx('warn');
    }
    this.stateUntil = Math.max(this.stateUntil, time);
  }

  beginLeap() {
    const airTime = 0.8;
    this.body.setVelocity((this.leapTarget - this.x) / airTime, -(0.5 * 720 * airTime));
    this.setState('leap', 200);
    this.marker.setFillStyle(0xc4622d, 0.3);
  }

  land() {
    this.body.setVelocityX(0);
    this.marker.setFillStyle(0xc4622d, 0).setStrokeStyle(1, 0xe3b04b, 0);
    audio.sfx('slam');
    this.scene.cameras.main.shake(260, 0.012);
    this.scene.fx.burst('dust', this.x, this.groundY, 16);
    const p = this.player;
    if (p.alive && p.body.blocked.down && Math.abs(p.x - this.x) < 34) p.takeDamage(BOSS.damage, this.x);
    [-1, 1].forEach((d) => this.scene.spawnWave(this.x + d * 26, this.groundY, d, BOSS.waveSpeed * this.speedMul));
    this.setState('slamRecover', 1100);
  }

  crash() {
    this.body.setVelocityX(0);
    audio.sfx('slam');
    this.scene.cameras.main.shake(320, 0.014);
    this.scene.fx.burst('dust', this.x + this.dir * 20, this.groundY, 14);
    this.scene.fx.burst('spark', this.x + this.dir * 20, this.y, 10);
    this.setState('stun', BOSS.stunMs / (this.phase === 2 ? 1.15 : 1));
  }

  fireVolley() {
    const p = this.player;
    const base = Phaser.Math.Angle.Between(this.x, this.y - 10, p.x, p.y);
    [-0.35, 0, 0.35].forEach((off) => this.scene.spawnOrb(this.x + this.dir * 28, this.y - 10, base + off, 118));
    audio.sfx('bolt');
    this.setState('volleyRecover', 700);
  }

  destroy(fromScene) {
    this.marker?.destroy();
    super.destroy(fromScene);
  }
}
