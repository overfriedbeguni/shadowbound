// Everything the hero does to the world: sword arcs, light bolts and the pulse.
// Enemies expose takeHit({damage, kind, fromX}) and answer whether the hit landed,
// which lets "shades fear no blade" style immunities live with the enemy that has them.

import { PLAYER } from '../config/constants.js';
import { audio } from './AudioManager.js';

const boundsOf = (sprite) => new Phaser.Geom.Rectangle(sprite.body.x, sprite.body.y, sprite.body.width, sprite.body.height);

export class CombatSystem {
  constructor(scene) {
    this.scene = scene;
    this.bolts = scene.physics.add.group({ allowGravity: false });
    scene.physics.add.overlap(this.bolts, scene.enemies, (bolt, enemy) => this.onBoltHit(bolt, enemy));
    scene.physics.add.collider(this.bolts, scene.groundLayer, (bolt) => this.popBolt(bolt));
  }

  swordSwing(player) {
    const scene = this.scene;
    const dir = player.facing;
    const reach = PLAYER.swordReach;
    const box = new Phaser.Geom.Rectangle(dir > 0 ? player.x + 2 : player.x - 2 - reach - 6, player.y - 15, reach + 6, 30);

    const slash = scene.add.image(player.x + dir * 12, player.y - 1, 'slash').setFlipX(dir < 0).setDepth(12).setAlpha(0.9);
    scene.tweens.add({ targets: slash, alpha: 0, scaleX: 1.15, duration: 130, onComplete: () => slash.destroy() });

    let landed = 0;
    let deflected = false;
    scene.enemies.getChildren().forEach((enemy) => {
      if (!enemy.active || enemy.dead) return;
      if (!Phaser.Geom.Intersects.RectangleToRectangle(box, boundsOf(enemy))) return;
      if (enemy.takeHit({ damage: PLAYER.swordDamage, kind: 'sword', fromX: player.x })) landed += 1;
      else deflected = true;
    });
    if (landed > 0) {
      player.gainEnergy(2 * landed);
      scene.hitStop(55);
      scene.cameras.main.shake(70, 0.004);
      audio.sfx('hit');
    } else if (deflected) {
      audio.sfx('clink');
    }
    return landed;
  }

  // angle is null for keyboard bolts (straight ahead) and the cursor direction for mouse bolts.
  fireBolt(player, angle = null) {
    const dir = player.facing;
    const a = angle === null ? (dir > 0 ? 0 : Math.PI) : angle;
    const bolt = this.bolts.create(player.x + Math.cos(a) * 16, player.y - 5 + Math.sin(a) * 16, 'bolt').setDepth(12);
    bolt.setRotation(a);
    bolt.body.setSize(10, 10).setOffset(1, -1);
    bolt.body.setVelocity(Math.cos(a) * PLAYER.boltSpeed, Math.sin(a) * PLAYER.boltSpeed);
    bolt.light = true;
    this.scene.time.delayedCall(1000, () => this.popBolt(bolt, false));
    this.scene.fx.burst('spark', bolt.x, bolt.y, 4);
    audio.sfx('bolt');
  }

  onBoltHit(a, b) {
    // Group-vs-group overlaps do not guarantee argument order, so identify the enemy by its API.
    const [bolt, enemy] = typeof a.takeHit === 'function' ? [b, a] : [a, b];
    if (!bolt.active || enemy.dead) return;
    enemy.takeHit({ damage: PLAYER.boltDamage, kind: 'magic', fromX: bolt.x });
    this.popBolt(bolt);
  }

  popBolt(bolt, effect = true) {
    if (!bolt.active) return;
    if (effect) this.scene.fx.burst('spark', bolt.x, bolt.y, 6);
    bolt.destroy();
  }

  pulse(player) {
    const scene = this.scene;
    const R = PLAYER.pulseRadius;
    audio.sfx('pulse');
    const ring = scene.add.circle(player.x, player.y, 6).setStrokeStyle(2, 0x6fe7f2).setFillStyle(0x6fe7f2, 0.1).setDepth(46);
    scene.tweens.add({ targets: ring, scale: R / 6, alpha: 0, duration: 380, ease: 'Cubic.easeOut', onComplete: () => ring.destroy() });
    scene.fx.burst('spark', player.x, player.y, 18);
    scene.cameras.main.flash(120, 140, 230, 240, false, undefined, undefined);
    scene.revealAt(player.x, player.y, R + 24, 1800);
    scene.pulseFlashUntil = scene.time.now + 260;

    scene.enemies.getChildren().forEach((enemy) => {
      if (!enemy.active || enemy.dead) return;
      if (Phaser.Math.Distance.Between(player.x, player.y, enemy.x, enemy.y) > R + 12) return;
      enemy.suppressDarkness?.(scene.time.now);
      enemy.takeHit({ damage: PLAYER.pulseDamage, kind: 'pulse', fromX: player.x });
    });
    scene.enemyShots.getChildren().forEach((shot) => {
      if (shot.active && shot.isOrb && Phaser.Math.Distance.Between(player.x, player.y, shot.x, shot.y) < R) {
        scene.fx.burst('shade', shot.x, shot.y, 6);
        shot.destroy();
      }
    });
  }
}
