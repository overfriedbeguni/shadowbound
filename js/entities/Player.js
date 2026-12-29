// The hooded hero. Movement is acceleration based with coyote time, jump buffering,
// variable jump height and a short invulnerable dash; combat and light abilities
// delegate to the CombatSystem so this class stays about the body and the input.

import { PLAYER } from '../config/constants.js';
import { audio } from '../systems/AudioManager.js';
import { inputManager } from '../systems/InputManager.js';

const State = { NORMAL: 'normal', ATTACK: 'attack', CAST: 'cast', DASH: 'dash', HURT: 'hurt', DEAD: 'dead' };

export class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, run) {
    super(scene, x, y, 'hero_idle_0');
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(10);
    this.body.setSize(10, 20).setOffset(11, 4);
    this.body.setMaxVelocityY(PLAYER.maxFall);

    this.abilities = run.abilities;
    this.maxHp = run.maxHealth;
    this.hp = this.maxHp;
    this.fragments = run.fragments;
    this.maxEnergy = this.energyCapacity();
    this.energy = this.maxEnergy;

    this.state = State.NORMAL;
    this.facing = 1;
    this.airJumps = 0;
    this.jumping = false;
    this.lastGroundedAt = 0;
    this.jumpBufferedUntil = 0;
    this.landLockUntil = 0;
    this.stateUntil = 0;
    this.attackStartedAt = 0;
    this.swingDone = false;
    this.dashReadyAt = 0;
    this.attackReadyAt = 0;
    this.boltReadyAt = 0;
    this.pulseReadyAt = 0;
    this.invulnerableUntil = 0;
    this.shieldUntil = 0;
    this.lastEnergyUseAt = 0;
    this.lastVy = 0;
    this.wasGrounded = false;
    this.revealing = false;
    this.inDark = false;
    this.safeSpot = { x, y };
    this.groundedFor = 0;
    this.nextGhostAt = 0;

    this.shieldRing = scene.add.circle(x, y, 15).setStrokeStyle(1, 0x6fe7f2).setFillStyle(0x6fe7f2, 0.12).setDepth(11).setVisible(false);
    this.play('hero-idle');
  }

  held(action) { return inputManager.held(action); }

  pressed(action) { return inputManager.pressed(action); }

  // Mouse aim: the pointer position in world space, relative to the hero.
  aimAngle() {
    const ptr = this.scene.input.activePointer;
    return Phaser.Math.Angle.Between(this.x, this.y - 4, ptr.worldX, ptr.worldY);
  }

  faceTowardPointer() {
    this.facing = this.scene.input.activePointer.worldX >= this.x ? 1 : -1;
  }

  energyCapacity() { return PLAYER.baseEnergy + this.fragments * PLAYER.energyPerFragment; }
  get shielded() { return this.scene.time.now < this.shieldUntil; }
  get alive() { return this.state !== State.DEAD; }
  get isDashing() { return this.state === State.DASH; }

  spendEnergy(amount) {
    if (this.energy < amount) { audio.sfx('deny'); this.scene.hud.flashEnergy = this.scene.time.now; return false; }
    this.energy -= amount;
    this.lastEnergyUseAt = this.scene.time.now;
    return true;
  }

  gainEnergy(amount) { this.energy = Math.min(this.maxEnergy, this.energy + amount); }
  heal(amount) { this.hp = Math.min(this.maxHp, this.hp + amount); }

  addFragment() {
    this.fragments += 1;
    this.maxEnergy = this.energyCapacity();
    this.energy = this.maxEnergy;
  }

  update(time, delta) {
    if (!this.alive) return;
    const dt = delta / 1000;
    const body = this.body;
    const grounded = body.blocked.down || body.touching.down;
    const left = this.held('left');
    const right = this.held('right');
    const dir = (right ? 1 : 0) - (left ? 1 : 0);

    // ---- ground bookkeeping ----
    if (grounded) {
      this.lastGroundedAt = time;
      this.airJumps = this.abilities.doubleJump ? 1 : 0;
      this.jumping = false;
      this.groundedFor += delta;
      if (this.groundedFor > 250 && body.blocked.down && this.scene.isSolidGround(this.x, this.y + 14)) this.safeSpot = { x: this.x - this.facing * 10, y: this.y };
      if (!this.wasGrounded && this.lastVy > 170) this.onLand(time);
    } else {
      this.groundedFor = 0;
    }
    this.wasGrounded = grounded;
    this.lastVy = body.velocity.y;

    // ---- state transitions that expire ----
    if (this.state === State.HURT && time > this.stateUntil) this.state = State.NORMAL;
    if (this.state === State.DASH && time > this.stateUntil) this.endDash();
    if (this.state === State.ATTACK) this.updateAttack(time);
    if (this.state === State.CAST && time > this.stateUntil) this.state = State.NORMAL;

    const canAct = this.state === State.NORMAL || this.state === State.ATTACK || this.state === State.CAST;

    // ---- horizontal movement ----
    if (this.state === State.DASH) {
      body.setVelocity(this.facing * PLAYER.dashSpeed, 0);
      this.spawnGhost(time);
    } else if (this.state !== State.HURT) {
      const slow = this.state === State.NORMAL ? 1 : 0.55;
      body.setMaxVelocityX(PLAYER.runSpeed * slow);
      if (dir !== 0) {
        const turning = Math.sign(body.velocity.x) === -dir;
        this.setAccelerationX(dir * PLAYER.accel * (turning ? PLAYER.turnBoost : 1));
        this.setDragX(0);
        if (this.state === State.NORMAL) this.facing = dir;
      } else {
        this.setAccelerationX(0);
        this.setDragX(grounded ? PLAYER.friction : PLAYER.friction * 0.35);
      }
    } else {
      this.setAccelerationX(0);
    }
    this.setFlipX(this.facing < 0);

    // ---- jumping ----
    if (canAct) {
      if (this.pressed('jump')) this.jumpBufferedUntil = time + PLAYER.jumpBufferMs;
      if (time < this.jumpBufferedUntil) {
        if (!this.jumping && time - this.lastGroundedAt <= PLAYER.coyoteMs) this.jump(time, false);
        else if (!grounded && this.airJumps > 0) this.jump(time, true);
      }
      const held = this.held('jump');
      if (!held && this.jumping && body.velocity.y < 0) {
        body.setVelocityY(body.velocity.y * PLAYER.jumpCut);
        this.jumping = false;
      }
    }
    if (this.state !== State.DASH) body.setGravityY(body.velocity.y > 0 ? PLAYER.fallGravityBoost : 0);

    // ---- abilities ----
    if (canAct) this.handleAbilities(time);

    // ---- light energy ----
    const holdingReveal = canAct && this.held('reveal') && this.energy > 0.5;
    this.revealing = holdingReveal;
    if (holdingReveal) {
      this.energy = Math.max(0, this.energy - PLAYER.revealDrainPerSec * dt);
      this.lastEnergyUseAt = time;
    } else if (time - this.lastEnergyUseAt > PLAYER.energyRegenDelayMs && !this.shielded) {
      this.energy = Math.min(this.maxEnergy, this.energy + PLAYER.energyRegenPerSec * (this.inDark ? 0.5 : 1) * dt);
    }

    // ---- visuals ----
    this.shieldRing.setVisible(this.shielded).setPosition(this.x, this.y);
    if (this.shielded) this.shieldRing.setAlpha(0.7 + Math.sin(time * 0.02) * 0.3);
    this.setAlpha(time < this.invulnerableUntil && this.state !== State.DASH ? (Math.floor(time / 70) % 2 ? 0.35 : 1) : 1);
    this.pickAnimation(time, grounded);
  }

  jump(time, air) {
    this.body.setVelocityY(PLAYER.jumpVelocity);
    this.jumping = true;
    this.jumpBufferedUntil = 0;
    this.lastGroundedAt = -9999;
    if (air) {
      this.airJumps -= 1;
      this.scene.fx.burst('spark', this.x, this.y + 10, 8);
    } else {
      this.scene.fx.burst('dust', this.x, this.y + 11, 4);
    }
    audio.sfx('jump');
  }

  onLand(time) {
    this.landLockUntil = time + 80;
    this.scene.fx.burst('dust', this.x, this.y + 11, 6);
    audio.sfx('land');
  }

  handleAbilities(time) {
    if (this.pressed('sword') && this.state === State.NORMAL && time >= this.attackReadyAt) this.startAttack(time);
    if (this.pressed('bolt') && this.state === State.NORMAL && time >= this.boltReadyAt) this.castBolt(time);
    if (this.pressed('pulse') && time >= this.pulseReadyAt && this.spendEnergy(PLAYER.pulseCost)) {
      this.pulseReadyAt = time + PLAYER.pulseCooldownMs;
      this.scene.combat.pulse(this);
    }
    if (this.pressed('shield') && !this.shielded && this.spendEnergy(PLAYER.shieldCost)) {
      this.shieldUntil = time + PLAYER.shieldMs;
      audio.sfx('shield');
    }
    if (this.pressed('dash') && this.abilities.dash && time >= this.dashReadyAt && this.energy >= PLAYER.dashCost) this.startDash(time);
  }

  startAttack(time) {
    if (inputManager.lastSource('sword') === 'mouse') this.faceTowardPointer();
    this.state = State.ATTACK;
    this.attackStartedAt = time;
    this.swingDone = false;
    this.attackReadyAt = time + PLAYER.swordWindupMs + PLAYER.swordActiveMs + PLAYER.swordRecoverMs;
    this.play('hero-attack', true);
  }

  updateAttack(time) {
    const elapsed = time - this.attackStartedAt;
    if (!this.swingDone && elapsed >= PLAYER.swordWindupMs) {
      this.swingDone = true;
      audio.sfx('sword');
      this.scene.combat.swordSwing(this);
    }
    if (elapsed >= PLAYER.swordWindupMs + PLAYER.swordActiveMs + PLAYER.swordRecoverMs) this.state = State.NORMAL;
  }

  castBolt(time) {
    if (!this.spendEnergy(PLAYER.boltCost)) return;
    const aimed = inputManager.lastSource('bolt') === 'mouse';
    if (aimed) this.faceTowardPointer();
    this.state = State.CAST;
    this.stateUntil = time + 260;
    this.boltReadyAt = time + PLAYER.boltCooldownMs;
    this.play('hero-cast', true);
    this.scene.time.delayedCall(90, () => { if (this.alive && this.active) this.scene.combat.fireBolt(this, aimed ? this.aimAngle() : null); });
  }

  startDash(time) {
    this.energy -= PLAYER.dashCost;
    this.lastEnergyUseAt = time;
    this.state = State.DASH;
    this.stateUntil = time + PLAYER.dashMs;
    this.dashReadyAt = time + PLAYER.dashCooldownMs;
    this.invulnerableUntil = Math.max(this.invulnerableUntil, time + PLAYER.dashMs + 60);
    this.body.setAllowGravity(false);
    this.setAccelerationX(0);
    audio.sfx('dash');
    this.scene.fx.burst('spark', this.x - this.facing * 8, this.y, 6);
  }

  endDash() {
    this.state = State.NORMAL;
    this.body.setAllowGravity(true);
    this.body.setVelocityX(this.facing * PLAYER.runSpeed);
  }

  spawnGhost(time) {
    if (time < this.nextGhostAt) return;
    this.nextGhostAt = time + 35;
    const ghost = this.scene.add.image(this.x, this.y, this.texture.key, this.frame.name).setFlipX(this.flipX).setDepth(9).setTint(0x6fe7f2).setAlpha(0.5);
    this.scene.tweens.add({ targets: ghost, alpha: 0, duration: 200, onComplete: () => ghost.destroy() });
  }

  // amount is in half hearts. Returns true if the hit landed.
  takeDamage(amount, fromX) {
    const time = this.scene.time.now;
    if (!this.alive || time < this.invulnerableUntil) return false;
    if (this.shielded) {
      amount = Math.max(1, amount - 1);
      audio.sfx('clink');
      this.scene.fx.burst('spark', this.x, this.y, 8);
    }
    this.hp -= amount;
    this.invulnerableUntil = time + PLAYER.invulnerableMs;
    this.scene.cameras.main.shake(110, 0.006);
    this.scene.hitStop(60);
    this.scene.fx.burst('shade', this.x, this.y, 10);
    if (this.hp <= 0) { this.die(); return true; }
    this.state = State.HURT;
    this.stateUntil = time + PLAYER.hurtStunMs;
    if (!this.body.allowGravity) this.body.setAllowGravity(true);
    const away = this.x >= fromX ? 1 : -1;
    this.body.setVelocity(away * PLAYER.knockbackX, PLAYER.knockbackY);
    audio.sfx('hurt');
    return true;
  }

  die() {
    this.hp = 0;
    this.state = State.DEAD;
    this.body.setAllowGravity(true);
    this.setAccelerationX(0).setVelocityX(0);
    this.shieldRing.setVisible(false);
    this.setAlpha(1);
    this.play('hero-death');
    audio.sfx('death');
    this.scene.onPlayerDied();
  }

  pickAnimation(time, grounded) {
    if (this.state === State.HURT) return this.play('hero-hurt', true);
    if (this.state === State.DASH) return this.play('hero-dash', true);
    if (this.state === State.ATTACK || this.state === State.CAST) return undefined;
    if (!grounded) return this.play(this.body.velocity.y < 0 ? 'hero-jump' : 'hero-fall', true);
    if (time < this.landLockUntil) return this.play('hero-land', true);
    return this.play(Math.abs(this.body.velocity.x) > 24 ? 'hero-run' : 'hero-idle', true);
  }

  respawnAt(spot, time) {
    // reset() moves body and sprite together; it is safe to call from inside a physics callback.
    this.body.reset(spot.x, spot.y);
    this.invulnerableUntil = time + 1400;
  }

  destroy(fromScene) {
    this.shieldRing?.destroy();
    super.destroy(fromScene);
  }
}
