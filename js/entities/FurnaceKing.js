// World 2 boss. The Furnace King is only vulnerable while it is recovering from an attack:
//   eruption - fire columns rise under marked spots (move off the glowing cracks)
//   sweep    - a telegraphed arm swing plus a wave of lava along the floor (jump or dash it)
//   boulders - molten rocks lobbed in arcs that leave burning patches on the ground
// At half health it enrages: more columns and boulders, shorter pauses.

import { KING } from '../config/constants.js';
import { Enemy } from './Enemy.js';
import { audio } from '../systems/AudioManager.js';

export class FurnaceKing extends Enemy {
  constructor(scene, x, groundY, arena) {
    super(scene, x, groundY - 38, 'king_idle_0', KING.hp);
    this.isBoss = true;
    this.arena = arena;
    this.groundY = groundY;
    this.body.setSize(60, 62).setOffset(22, 18);
    this.setDepth(9);
    this.dir = -1;
    this.phase = 1;
    this.lastAttack = '';
    this.columns = [];
    this.markers = [];
    this.aura.setVisible(false);
    this.dieAnim = 'king-die';
    this.lootTable = { coins: 0, energyChance: 0 };
    this.setState('dormant');
    this.play('king-idle');
  }

  get vulnerable() { return this.state === 'eruptRecover' || this.state === 'sweepRecover'; }
  get exposed() { return this.vulnerable; }
  get gap() { return this.phase === 2 ? 450 : 750; }

  awaken() {
    this.setState('roar', 1500);
    this.scene.hud.boss = { name: 'THE FURNACE KING', hp: this.hp, max: this.maxHp };
    audio.sfx('roar');
    this.scene.cameras.main.shake(1000, 0.006);
  }

  takeHit(hit) {
    if (this.dead || this.state === 'dormant' || this.state === 'roar') return false;
    if (!this.vulnerable) {
      this.scene.fx.burst('spark', this.x + this.dir * 20, this.y - 10, 5);
      audio.sfx('clink');
      return false;
    }
    const landed = super.takeHit(hit);
    if (landed && !this.dead) {
      this.scene.hud.boss.hp = this.hp;
      this.setTexture('king_hurt');
      if (this.phase === 1 && this.hp <= this.maxHp * KING.phase2At) this.enrage();
    }
    return landed;
  }

  enrage() {
    this.phase = 2;
    this.clearAttacks();
    this.setState('roar', 1300);
    audio.sfx('roar');
    this.scene.cameras.main.shake(800, 0.008);
    this.scene.fx.burst('ember', this.x, this.y - 20, 30);
    this.scene.showToast('THE FURNACE ROARS');
  }

  die() {
    this.dead = true;
    this.body.enable = false;
    this.clearAttacks();
    this.scene.hud.boss = null;
    audio.sfx('roar');
    this.scene.onBossDefeated(this);
    this.play(this.dieAnim);
    const scene = this.scene;
    scene.tweens.add({ targets: this, y: this.y + 8, duration: 2400 });
    scene.time.addEvent({ delay: 200, repeat: 12, callback: () => { if (this.active) scene.fx.burst('ember', this.x + Phaser.Math.Between(-30, 30), this.y + Phaser.Math.Between(-30, 20), 8); } });
    this.once('animationcomplete', () => scene.tweens.add({ targets: this, alpha: 0, duration: 800, onComplete: () => this.destroy() }));
  }

  clearAttacks() {
    this.columns.forEach((c) => c.destroy());
    this.markers.forEach((m) => m.destroy());
    this.columns = [];
    this.markers = [];
  }

  update(time) {
    if (this.dead || !this.active) return;
    const p = this.player; const dx = p.x - this.x;
    switch (this.state) {
      case 'dormant': return;
      case 'roar':
        this.setTexture('king_windup');
        if (time > this.stateUntil) this.setState('idle', this.gap);
        break;
      case 'idle':
        this.dir = Math.sign(dx) || this.dir;
        this.play('king-idle', true);
        if (time > this.stateUntil) this.pickAttack();
        break;
      case 'eruptTelegraph':
        this.setTexture('king_windup');
        this.markers.forEach((m) => m.setAlpha(0.35 + (Math.floor(time / 90) % 2) * 0.4));
        if (time > this.stateUntil) this.erupt();
        break;
      case 'erupt':
        this.setTexture('king_slam');
        this.eruptDamage(p);
        if (time > this.stateUntil) { this.clearAttacks(); this.setState('eruptRecover', KING.eruptRecoverMs); }
        break;
      case 'eruptRecover':
        this.setTexture('king_stagger');
        if (time > this.stateUntil) this.setState('idle', this.gap);
        break;
      case 'sweepTelegraph':
        this.dir = Math.sign(dx) || this.dir;
        this.setTexture('king_windup');
        this.setTint(Math.floor(time / 80) % 2 ? 0xffa060 : 0xffffff);
        if (time > this.stateUntil) this.sweep();
        break;
      case 'sweep':
        this.setTexture('king_sweep');
        if (time > this.stateUntil) this.setState('sweepRecover', KING.sweepRecoverMs);
        break;
      case 'sweepRecover':
        this.setTexture('king_stagger');
        if (time > this.stateUntil) this.setState('idle', this.gap);
        break;
      case 'boulderTelegraph':
        this.dir = Math.sign(dx) || this.dir;
        this.setTexture('king_windup');
        if (time > this.stateUntil) this.lob();
        break;
      case 'boulderRecover':
        this.setTexture('king_idle_1');
        if (time > this.stateUntil) this.setState('idle', this.gap);
        break;
      default:
    }
    this.setFlipX(this.dir < 0);
  }

  pickAttack() {
    const options = ['eruption', 'sweep', 'boulders'].filter((o) => o !== this.lastAttack);
    const choice = Phaser.Utils.Array.GetRandom(options);
    this.lastAttack = choice;
    audio.sfx('warn');
    if (choice === 'eruption') this.beginEruption();
    else if (choice === 'sweep') this.setState('sweepTelegraph', KING.sweepTelegraphMs / (this.phase === 2 ? 1.15 : 1));
    else this.setState('boulderTelegraph', KING.boulderTelegraphMs);
  }

  beginEruption() {
    const { minX, maxX } = this.arena;
    const spots = this.phase === 2 ? [-96, -48, 0, 48, 96] : [-64, 0, 64];
    this.spots = spots.map((o) => Phaser.Math.Clamp(this.player.x + o, minX + 24, maxX - 24));
    this.markers = this.spots.map((x) => this.scene.add.ellipse(x, this.groundY - 2, 30, 7, 0xe2562a, 0.5).setStrokeStyle(1, 0xffb04a).setDepth(6));
    this.setState('eruptTelegraph', KING.eruptTelegraphMs);
  }

  erupt() {
    audio.sfx('vent');
    this.scene.cameras.main.shake(300, 0.01);
    this.columns = this.spots.map((x) => {
      const c = this.scene.add.sprite(x, this.groundY, 'flame_0').setOrigin(0.5, 1).setDepth(8).setScale(1.5, 1.45);
      c.play('flame');
      this.scene.fx.burst('ember', x, this.groundY - 6, 8);
      this.scene.addLight(x, this.groundY - 40, 46, null, () => c.active);
      return c;
    });
    this.markers.forEach((m) => m.destroy());
    this.markers = [];
    this.hitByColumns = false;
    this.setState('erupt', 900);
  }

  eruptDamage(p) {
    if (this.hitByColumns || !p.alive) return;
    if (this.spots.some((x) => Math.abs(p.x - x) < 14) && p.y > this.groundY - 84) this.hitByColumns = p.takeDamage(KING.damage, p.x + (Math.random() < 0.5 ? -1 : 1));
  }

  sweep() {
    this.clearTint();
    audio.sfx('slam');
    this.scene.cameras.main.shake(260, 0.012);
    const p = this.player;
    const ahead = (p.x - this.x) * this.dir;
    if (ahead > -10 && ahead < 84 && p.y > this.groundY - 44) p.takeDamage(KING.damage, this.x);
    this.scene.spawnWave(this.x + this.dir * 70, this.groundY, this.dir, 130, 'lava_wave');
    this.scene.fx.burst('ember', this.x + this.dir * 70, this.groundY - 8, 14);
    this.setState('sweep', 350);
  }

  lob() {
    audio.sfx('bolt');
    const count = this.phase === 2 ? 5 : 3;
    for (let i = 0; i < count; i++) {
      const target = Phaser.Math.Clamp(this.player.x + (i - (count - 1) / 2) * 52, this.arena.minX + 20, this.arena.maxX - 20);
      this.scene.spawnBoulder(this.x + this.dir * 30, this.y - 36, target, this.groundY);
    }
    this.setState('boulderRecover', 900);
  }

  destroy(fromScene) {
    this.clearAttacks();
    super.destroy(fromScene);
  }
}
