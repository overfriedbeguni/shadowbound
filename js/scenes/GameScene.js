// The playable level. Builds the tilemap and entities from data/levels.js, wires the
// colliders, and runs the per-frame systems (reveal platforms, darkness, checkpoints, boss arena).

import { VIEW, TILE, PLAYER, COL } from '../config/constants.js';
import { LEVELS } from '../data/levels.js';
import { saveManager } from '../systems/SaveManager.js';
import { audio } from '../systems/AudioManager.js';
import { Effects } from '../systems/Effects.js';
import { CombatSystem } from '../systems/CombatSystem.js';
import { Player } from '../entities/Player.js';
import { ShadowWalker } from '../entities/ShadowWalker.js';
import { FlyingWraith } from '../entities/FlyingWraith.js';
import { Gloomwarden } from '../entities/Gloomwarden.js';

const px = (col) => col * TILE + TILE / 2;
const RENDER_H = VIEW.height;

export class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }

  init(data) {
    this.levelId = (data && data.levelId) || '1-1';
    this.fresh = !!(data && data.fresh);
  }

  create() {
    this.audio = audio;
    const level = this.level = LEVELS[this.levelId];
    const prog = saveManager.progress;
    const cp = !this.fresh && prog.checkpoint && prog.checkpoint.levelId === this.levelId ? prog.checkpoint : null;
    this.run = {
      coins: prog.coins, fragments: prog.fragments, maxHealth: prog.maxHealth,
      abilities: { ...prog.abilities }, collected: new Set(prog.collected), startedAt: this.time.now,
    };
    this.hud = { hp: 0, maxHp: 0, energy: 0, maxEnergy: 0, coins: 0, fragments: 0, abilities: this.run.abilities, boss: null, toast: null, dialog: null, flashEnergy: 0 };
    this.registry.set('hud', this.hud);
    this.worldW = level.cols * TILE;
    this.worldH = level.rows * TILE;
    this.arenaActive = false;
    this.bossDead = false;
    this.hitStopUntil = 0;
    this.pulseFlashUntil = 0;
    this.darkAlpha = 0.36;
    this.activeCheckpoints = new Set();
    this.interactables = [];
    this.lights = [];
    this.leverUsed = false;

    this.buildBackground();
    this.buildTilemap();
    this.physics.world.setBounds(0, 0, this.worldW, this.worldH + 240);
    this.physics.world.setBoundsCollision(true, true, true, false);

    this.enemies = this.add.group({ runChildUpdate: true });
    this.enemyShots = this.physics.add.group({ allowGravity: false });
    this.pickups = this.physics.add.group({ allowGravity: false });
    this.hazards = this.physics.add.staticGroup();
    this.hiddenPlats = this.physics.add.staticGroup();
    this.fx = new Effects(this);

    this.buildProps();
    this.combat = new CombatSystem(this);

    const start = cp ? { x: cp.x, y: cp.y } : { x: px(level.start.col), y: level.start.row * TILE - 12 };
    this.player = new Player(this, start.x, start.y, this.run);
    this.player.setCollideWorldBounds(true);
    this.player.invulnerableUntil = this.time.now + 1200; // a moment of grace on (re)spawn
    this.spawnEntities(start);
    this.wireColliders();
    this.buildDarkness();
    this.buildAmbientFg();

    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.worldW, RENDER_H);
    cam.startFollow(this.player, true, 0.12, 0.12);
    cam.setDeadzone(24, 16);
    cam.fadeIn(600, 0, 0, 0);

    this.prompt = this.add.bitmapText(0, 0, 'pixel', 'E').setOrigin(0.5).setDepth(50).setTint(0xf6d98a).setVisible(false);
    this.input.keyboard.on('keydown-ESC', () => this.openPause());
    this.scene.launch('UI');
    audio.resume();
    audio.playMusic(level.music);
    audio.startAmbient();
    this.showToast(level.name);
    this.events.once('shutdown', () => this.onShutdown());
  }

  onShutdown() {
    this.scene.stop('UI');
    audio.stopAmbient();
  }

  // ------------------------------------------------------------ building ----

  buildBackground() {
    this.add.image(0, 0, 'bg_sky').setOrigin(0).setScrollFactor(0).setDepth(-20);
    this.parallax = [['bg_far', 0.08, -19], ['bg_mid', 0.25, -18], ['bg_near', 0.5, -16]].map(([key, factor, depth]) => ({
      factor, sprite: this.add.tileSprite(0, 0, VIEW.width, VIEW.height, key).setOrigin(0).setScrollFactor(0).setDepth(depth),
    }));
    this.fogBack = this.add.tileSprite(0, 150, VIEW.width, 100, 'fog').setOrigin(0).setScrollFactor(0).setDepth(-14).setAlpha(0.9);
    this.fogFront = this.add.tileSprite(0, 190, VIEW.width, 100, 'fog').setOrigin(0).setScrollFactor(0).setDepth(24).setAlpha(0.55);
  }

  surfaceRow(col) {
    const tops = [...this.level.spans, ...this.level.blocks].filter((s) => col >= s.from && col < s.to).map((s) => s.top);
    return tops.length ? Math.min(...tops) : null;
  }

  buildTilemap() {
    const { cols, rows, spans, blocks, planks, walls } = this.level;
    const data = Array.from({ length: rows }, () => Array(cols).fill(-1));
    const fill = (from, to, top, bottom, kind) => {
      for (let x = from; x < to; x++) {
        for (let y = top; y <= bottom; y++) {
          const edge = y === top;
          data[y][x] = kind === 'earth' ? (edge ? 0 : 1) : (edge ? 5 : 2);
        }
      }
    };
    spans.forEach((s) => fill(s.from, s.to, s.top, rows - 1, s.kind));
    blocks.forEach((b) => fill(b.from, b.to, b.top, b.bottom, b.kind));
    planks.forEach(([col, row, len]) => { for (let i = 0; i < len; i++) data[row][col + i] = 3; });
    walls.forEach((w) => { for (let y = 0; y <= w.bottom; y++) data[y][w.col] = 4; });

    const map = this.make.tilemap({ data, tileWidth: TILE, tileHeight: TILE });
    const tileset = map.addTilesetImage('tiles', 'tiles', TILE, TILE, 0, 0);
    this.groundLayer = map.createLayer(0, tileset, 0, 0).setDepth(2);
    this.groundLayer.setCollision([0, 1, 2, 4, 5]);
    this.groundLayer.setCollision(3, true);
    // Planks are one-way: solid from above only, so the hero can jump up through them.
    this.groundLayer.forEachTile((t) => { if (t.index === 3) t.setCollision(false, false, true, false); });
  }

  addLight(x, y, radius, sprite = null) { this.lights.push({ x, y, radius, sprite }); }

  buildProps() {
    const L = this.level;
    L.pillars.forEach((p) => this.add.image(px(p.col), p.row * TILE, p.kind === 'tall' ? 'pillar_tall' : 'pillar_short').setOrigin(0.5, 1).setDepth(1).setTint(0xb5aec8));
    L.mushrooms.forEach(([col, row]) => {
      this.add.image(px(col) + (col % 2 ? 3 : -3), row * TILE, 'mushroom').setOrigin(0.5, 1).setDepth(3);
      this.addLight(px(col), row * TILE - 4, 22);
    });
    L.tablets.forEach((t) => {
      this.add.image(px(t.col), t.row * TILE, 'tablet').setOrigin(0.5, 1).setDepth(3);
      this.addLight(px(t.col), t.row * TILE - 10, 18);
      this.interactables.push({ type: 'tablet', x: px(t.col), y: t.row * TILE - 8, text: t.text });
    });
    L.checkpoints.forEach((c) => {
      c.sprite = this.add.image(px(c.col), c.row * TILE, 'shrine_off').setOrigin(0.5, 1).setDepth(3);
    });
    const lv = L.lever;
    this.leverSprite = this.add.image(px(lv.col), lv.row * TILE, 'lever_off').setOrigin(0.5, 1).setDepth(3);
    this.interactables.push({ type: 'lever', x: px(lv.col), y: lv.row * TILE - 6 });

    const g = L.gate;
    this.gate = this.physics.add.staticImage(px(g.col), g.row * TILE - 24, 'gate').setDepth(4);
    this.gate.body.setSize(14, 48);

    L.spikes.forEach(([col, n]) => {
      for (let i = 0; i < n; i++) {
        const c = col + i;
        const spike = this.hazards.create(px(c), this.surfaceRow(c) * TILE - 4, 'spikes').setDepth(3);
        spike.body.setSize(12, 6).setOffset(2, 3);
      }
    });

    L.hiddenPlatforms.forEach(([col, row, len]) => {
      for (let i = 0; i < len; i++) {
        const plat = this.hiddenPlats.create(px(col + i), row * TILE + 4, 'hidden_plat').setDepth(3).setAlpha(0);
        plat.revealUntil = 0;
        plat.body.setSize(16, 6).setOffset(0, 0);
      }
      // A faint glimmer marks where the old stone is hiding.
      this.add.particles(px(col) + (len - 1) * 8, row * TILE, 'px', {
        x: { min: -len * 8, max: len * 8 }, y: { min: -2, max: 5 }, frequency: 650, lifespan: 1500,
        speedY: { min: -9, max: -3 }, scale: { start: 1, end: 0 }, alpha: { start: 0.9, end: 0 }, tint: [0x6fe7f2, 0xd9fbff],
      }).setDepth(3);
    });

    // Foreground tufts frame the ground line and pass in front of the hero.
    for (let col = 2; col < L.cols - 2; col += 3 + (col % 4)) {
      const row = this.surfaceRow(col);
      if (row !== null) this.add.image(px(col), row * TILE + 1, 'fg_grass').setOrigin(0.5, 1).setDepth(20).setAlpha(0.95);
    }
  }

  buildAmbientFg() {
    this.fx.motes.setDepth(26);
  }

  spawnEntities(start) {
    const L = this.level;
    const keyFor = (kind, col, row) => `${kind}:${col}:${row}`;
    L.coins.forEach(([col, row]) => this.addPickup('coin', px(col), row * TILE + 4, keyFor('coin', col, row)));
    L.fragments.forEach((f) => this.addPickup('fragment', px(f.col), f.row * TILE + 4, keyFor('fragment', f.col, f.row)));
    L.hearts.forEach((h) => this.addPickup('heart', px(h.col), h.row * TILE + 4, keyFor('heart', h.col, h.row)));
    L.energyOrbs.forEach((e) => this.addPickup('energy', px(e.col), e.row * TILE + 4, keyFor('energy', e.col, e.row)));
    if (!this.run.abilities.dash) this.addPickup('sigil', px(L.dashSigil.col), L.dashSigil.row * TILE - 14, 'sigil:dash');

    L.walkers.forEach((w) => new ShadowWalker(this, px(w.col), w.row * TILE - 11, w.range));
    L.wraiths.forEach((w) => new FlyingWraith(this, px(w.col), w.row * TILE));

    const a = L.arena;
    this.boss = new Gloomwarden(this, a.bossCol * TILE, a.bossRow * TILE, { minX: a.from * TILE, maxX: (a.to) * TILE });

    L.checkpoints.forEach((c) => {
      if (Math.abs(px(c.col) - start.x) < 2) this.lightCheckpoint(c, true);
    });
    // Resuming beyond the gate means the lever was already pulled.
    if (start.x > px(L.gate.col)) this.gateOpen(true);
  }

  wireColliders() {
    const { player } = this;
    this.physics.add.collider(player, this.groundLayer);
    this.physics.add.collider(this.enemies, this.groundLayer);
    // Hidden stone only collides while its reveal timer is running (bodies stay in the physics tree).
    this.physics.add.collider(player, this.hiddenPlats, null, (_p, plat) => this.time.now < plat.revealUntil);
    this.physics.add.collider(player, this.gate);
    this.physics.add.collider(this.enemies, this.gate);
    this.physics.add.overlap(player, this.pickups, (_p, pickup) => this.collect(pickup));
    this.physics.add.overlap(player, this.hazards, (p, spike) => {
      if (p.takeDamage(2, spike.x)) p.body.setVelocityY(-190);
    });
    this.physics.add.overlap(player, this.enemyShots, (p, shot) => {
      const hit = p.takeDamage(shot.isOrb ? 2 : 3, shot.x);
      if (hit && shot.isOrb) { this.fx.burst('shade', shot.x, shot.y, 8); shot.destroy(); }
    });
    this.physics.add.collider(this.enemyShots, this.groundLayer, (shot) => {
      this.fx.burst('shade', shot.x, shot.y, 6);
      shot.destroy();
    }, (shot) => shot.isOrb === true);
  }

  buildDarkness() {
    this.darkRT = this.add.renderTexture(0, 0, VIEW.width, VIEW.height).setOrigin(0).setScrollFactor(0).setDepth(40);
    this.lightStamp = this.make.image({ key: 'lightmask', add: false }).setOrigin(0.5);
  }

  // ------------------------------------------------------------- pickups ----

  addPickup(kind, x, y, id) {
    if (id && this.run.collected.has(id)) return null;
    const keys = { coin: 'coin_0', fragment: 'fragment_0', heart: 'pickup_heart', energy: 'pickup_energy', sigil: 'sigil_dash' };
    const sprite = this.pickups.create(x, y, keys[kind]).setDepth(6);
    sprite.kind = kind;
    sprite.pid = id;
    if (kind === 'coin') sprite.play('coin-spin');
    if (kind === 'fragment') sprite.play('fragment-glow');
    if (kind !== 'coin') this.addLight(0, 0, kind === 'fragment' || kind === 'sigil' ? 34 : 20, sprite);
    this.tweens.add({ targets: sprite, y: y - 3, duration: 900 + (x % 7) * 40, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    return sprite;
  }

  dropLoot(x, y, table = {}) {
    for (let i = 0; i < (table.coins || 0); i++) {
      const c = this.addPickup('coin', x, y - 4, null);
      if (c) this.tweens.add({ targets: c, x: x + Phaser.Math.Between(-14, 14), duration: 250, ease: 'Quad.easeOut' });
    }
    if (Math.random() < (table.energyChance || 0)) this.addPickup('energy', x, y - 6, null);
  }

  collect(pickup) {
    if (!pickup.active) return;
    const { player, run } = this;
    switch (pickup.kind) {
      case 'coin':
        run.coins += 1;
        audio.sfx('coin');
        this.fx.burst('gold', pickup.x, pickup.y, 4);
        if (run.coins % PLAYER.coinsPerHeart === 0) {
          if (player.maxHp < PLAYER.maxHealthCap) {
            run.maxHealth = player.maxHp = player.maxHp + 2;
            player.heal(player.maxHp);
            this.showToast('HEART CONTAINER');
          } else {
            player.heal(4);
          }
          audio.sfx('heart');
        }
        break;
      case 'fragment':
        player.addFragment();
        run.fragments = player.fragments;
        audio.sfx('fragment');
        this.fx.burst('spark', pickup.x, pickup.y, 22);
        this.cameras.main.flash(250, 160, 240, 250);
        this.showToast('LIGHT FRAGMENT - FLAME GROWS');
        break;
      case 'heart':
        if (player.hp >= player.maxHp) return;
        player.heal(4);
        audio.sfx('heart');
        this.fx.burst('shade', pickup.x, pickup.y, 6);
        break;
      case 'energy':
        if (player.energy >= player.maxEnergy - 1) return;
        player.gainEnergy(30);
        audio.sfx('energy');
        this.fx.burst('spark', pickup.x, pickup.y, 8);
        break;
      case 'sigil':
        run.abilities.dash = true;
        player.abilities = run.abilities;
        audio.sfx('unlock');
        this.fx.burst('gold', pickup.x, pickup.y, 24);
        this.cameras.main.flash(300, 250, 210, 120);
        this.showToast('LIGHT DASH - SHIFT');
        saveManager.commit({ abilities: { ...run.abilities } });
        break;
      default:
    }
    if (pickup.pid) run.collected.add(pickup.pid);
    this.lights = this.lights.filter((l) => l.sprite !== pickup);
    pickup.destroy();
  }

  // --------------------------------------------------------- interactions ----

  lightCheckpoint(cp, silent = false) {
    if (this.activeCheckpoints.has(cp.id)) return;
    this.activeCheckpoints.add(cp.id);
    cp.sprite.setTexture('shrine_on');
    this.addLight(cp.sprite.x, cp.sprite.y - 24, 52);
    this.fx.burst('ember', cp.sprite.x, cp.sprite.y - 24, 10);
    if (silent) return;
    audio.sfx('checkpoint');
    const p = this.player;
    p.hp = p.maxHp;
    p.energy = p.maxEnergy;
    this.showToast('CHECKPOINT - FLAME RESTORED');
    this.persist({ levelId: this.levelId, x: cp.sprite.x, y: cp.row * TILE - 12 });
  }

  persist(checkpoint) {
    saveManager.commit({
      checkpoint, coins: this.run.coins, fragments: this.run.fragments, maxHealth: this.run.maxHealth,
      abilities: { ...this.run.abilities }, collected: [...this.run.collected],
    });
  }

  nearestInteractable() {
    const p = this.player;
    let best = null;
    let bestD = 26;
    this.interactables.forEach((it) => {
      const d = Phaser.Math.Distance.Between(p.x, p.y, it.x, it.y);
      if (d < bestD) { best = it; bestD = d; }
    });
    return best;
  }

  interact(it) {
    if (it.type === 'tablet') {
      audio.sfx('tablet');
      this.hud.dialog = this.hud.dialog === it.text ? null : it.text;
      this.dialogSource = it;
    } else if (it.type === 'lever' && !this.leverUsed) {
      this.leverUsed = true;
      this.leverSprite.setTexture('lever_on');
      audio.sfx('lever');
      this.fx.burst('dust', it.x, it.y + 6, 6);
      this.gateOpen(false);
    }
  }

  gateOpen(instant) {
    this.leverUsed = true;
    this.leverSprite.setTexture('lever_on');
    this.gate.body.enable = false;
    if (instant) { this.gate.setAlpha(0); return; }
    audio.sfx('gate');
    this.cameras.main.shake(500, 0.003);
    this.tweens.add({ targets: this.gate, y: this.gate.y - 52, alpha: 0, duration: 1100, ease: 'Sine.easeInOut' });
    this.showToast('THE GATE GRINDS OPEN');
  }

  // Hidden stone only exists while light touches it.
  revealAt(x, y, radius, ms) {
    const until = this.time.now + ms;
    this.hiddenPlats.getChildren().forEach((plat) => {
      if (Phaser.Math.Distance.Between(plat.x, plat.y, x, y) <= radius) plat.revealUntil = Math.max(plat.revealUntil, until);
    });
  }

  isDark(x) { return this.level.darkZones.some(([a, b]) => x >= a * TILE && x <= b * TILE); }

  // ----------------------------------------------------------- boss arena ----

  startBossFight() {
    const a = this.level.arena;
    this.arenaActive = true;
    const doorX = (a.from - 1) * TILE + TILE / 2;
    this.arenaGate = this.physics.add.staticImage(doorX, 15 * TILE - 24 - 60, 'gate').setDepth(4);
    this.arenaGate.body.setSize(14, 48);
    this.physics.add.collider(this.player, this.arenaGate);
    this.tweens.add({
      targets: this.arenaGate, y: 15 * TILE - 24, duration: 450, ease: 'Bounce.easeOut',
      onComplete: () => { this.arenaGate.body.updateFromGameObject(); audio.sfx('slam'); this.cameras.main.shake(250, 0.01); },
    });
    const cam = this.cameras.main;
    cam.stopFollow();
    cam.setBounds(a.from * TILE - TILE, 0, (a.to - a.from + 2) * TILE, RENDER_H);
    cam.startFollow(this.player, true, 0.1, 0.1);
    this.physics.world.setBounds(a.from * TILE, 0, (a.to - a.from) * TILE, this.worldH + 240);
    audio.playMusic('boss');
    this.boss.awaken();
  }

  spawnOrb(x, y, angle, speed) {
    const orb = this.enemyShots.create(x, y, 'shadow_orb').setDepth(11);
    orb.isOrb = true;
    orb.body.setSize(8, 8).setOffset(1, 1);
    orb.body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
    this.time.delayedCall(3200, () => { if (orb.active) orb.destroy(); });
  }

  spawnWave(x, groundY, dir, speed) {
    const wave = this.enemyShots.create(x, groundY, 'wave').setOrigin(0.5, 1).setDepth(11).setFlipX(dir < 0);
    wave.isOrb = false;
    wave.body.setSize(14, 9).setOffset(2, 11);
    wave.body.setVelocityX(dir * speed);
    this.time.delayedCall(2600, () => { if (wave.active) wave.destroy(); });
  }

  onBossDefeated(boss) {
    this.bossDead = true;
    audio.playMusic('forest');
    this.showToast('THE WARDEN FALLS');
    this.hitStop(160);
    this.enemyShots.clear(true, true);
    this.time.delayedCall(1900, () => {
      this.addPickup('fragment', boss.x, boss.y - 30, 'fragment:boss');
      const a = this.level.arena;
      this.arenaGate?.destroy();
      this.physics.world.setBounds(0, 0, this.worldW, this.worldH + 240);
      const portal = this.physics.add.image(px(a.exitCol), 15 * TILE, 'portal').setOrigin(0.5, 1).setDepth(3).setAlpha(0.85);
      portal.body.setAllowGravity(false).setSize(14, 70);
      this.addLight(portal.x, portal.y - 35, 60);
      this.tweens.add({ targets: portal, alpha: 0.5, yoyo: true, repeat: -1, duration: 900 });
      this.physics.add.overlap(this.player, portal, () => this.completeLevel());
      this.showToast('THE LIGHT STIRS - REACH THE BEAM');
    });
  }

  completeLevel() {
    if (this.completing) return;
    this.completing = true;
    const p = this.run;
    const done = new Set(saveManager.progress.completedLevels);
    done.add(this.levelId);
    saveManager.commit({
      checkpoint: null, coins: p.coins, fragments: p.fragments, maxHealth: p.maxHealth, abilities: { ...p.abilities },
      collected: [...p.collected], completedLevels: [...done],
    });
    audio.sfx('unlock');
    const seconds = Math.round((this.time.now - p.startedAt) / 1000);
    this.cameras.main.fadeOut(900, 230, 250, 255);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('Victory', { levelName: this.level.name, coins: p.coins, fragments: p.fragments, seconds });
    });
  }

  // ------------------------------------------------------------ lifecycle ----

  openPause() {
    if (this.player.alive === false || this.completing) return;
    this.scene.launch('Pause');
    this.scene.pause();
  }

  showToast(text) { this.hud.toast = { text, until: this.time.now + 2400 }; }

  // Brief freeze on impact. Timestamp based so it can never leave physics paused.
  hitStop(ms) {
    this.hitStopUntil = Math.max(this.hitStopUntil || 0, this.time.now + ms);
  }

  onPlayerDied() {
    this.hud.boss = null;
    audio.stopMusic();
    this.time.delayedCall(1500, () => {
      this.cameras.main.fadeOut(600, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('GameOver', { levelId: this.levelId }));
    });
  }

  handleFall() {
    const p = this.player;
    if (!p.alive || p.y < this.worldH + 20) return;
    p.hp -= 2;
    this.cameras.main.shake(150, 0.006);
    if (p.hp <= 0) { p.die(); return; }
    audio.sfx('hurt');
    p.respawnAt(p.safeSpot, this.time.now);
  }

  // ---------------------------------------------------------------- loop ----

  update(time, delta) {
    const p = this.player;
    const cam = this.cameras.main;
    const frozen = time < this.hitStopUntil;
    if (frozen !== this.physics.world.isPaused) (frozen ? this.physics.world.pause() : this.physics.world.resume());
    p.update(time, delta);
    this.parallax.forEach(({ sprite, factor }) => { sprite.tilePositionX = cam.scrollX * factor; });
    this.fogBack.tilePositionX = cam.scrollX * 0.35 + time * 0.008;
    this.fogFront.tilePositionX = cam.scrollX * 1.1 + time * 0.02;

    p.inDark = this.isDark(p.x);
    if (p.revealing) this.revealAt(p.x, p.y, PLAYER.revealRadius, 450);
    this.updateHiddenPlatforms(time);

    if (p.alive) {
      this.level.checkpoints.forEach((c) => {
        if (!this.activeCheckpoints.has(c.id) && Math.abs(p.x - c.sprite.x) < 20 && Math.abs(p.y - c.sprite.y) < 40) this.lightCheckpoint(c);
      });
      if (!this.arenaActive && p.x > this.level.arena.triggerCol * TILE) this.startBossFight();
      this.updateInteraction();
      this.handleFall();
    }
    this.syncHud(time);
    this.drawDarkness(time);
  }

  updateHiddenPlatforms(time) {
    this.hiddenPlats.getChildren().forEach((plat) => {
      const on = time < plat.revealUntil;
      const blink = on && plat.revealUntil - time < 300 && Math.floor(time / 60) % 2 === 0;
      plat.setAlpha(Phaser.Math.Linear(plat.alpha, on && !blink ? 1 : blink ? 0.4 : 0, 0.25));
    });
  }

  updateInteraction() {
    const p = this.player;
    const it = this.nearestInteractable();
    if (this.hud.dialog && (!this.dialogSource || Phaser.Math.Distance.Between(p.x, p.y, this.dialogSource.x, this.dialogSource.y) > 44)) this.hud.dialog = null;
    const usable = it && !(it.type === 'lever' && this.leverUsed);
    this.prompt.setVisible(!!usable && !this.hud.dialog);
    if (usable) this.prompt.setPosition(it.x, it.y - 18 + Math.sin(this.time.now * 0.006) * 1.5);
    if (usable && Phaser.Input.Keyboard.JustDown(p.keys.E)) this.interact(it);
    else if (this.hud.dialog && Phaser.Input.Keyboard.JustDown(p.keys.E)) this.hud.dialog = null;
  }

  syncHud(time) {
    const p = this.player;
    const h = this.hud;
    h.hp = p.hp; h.maxHp = p.maxHp; h.energy = p.energy; h.maxEnergy = p.maxEnergy;
    h.coins = this.run.coins; h.fragments = this.run.fragments;
    h.shielded = p.shielded; h.revealing = p.revealing;
    h.dashReady = time >= p.dashReadyAt; h.pulseReady = time >= p.pulseReadyAt;
    if (h.toast && time > h.toast.until) h.toast = null;
  }

  drawDarkness(time) {
    const cam = this.cameras.main;
    const p = this.player;
    const rt = this.darkRT;
    let target = p.inDark ? 0.74 : 0.36;
    if (time < this.pulseFlashUntil) target = 0.12;
    this.darkAlpha = Phaser.Math.Linear(this.darkAlpha, target, 0.05);
    rt.clear();
    rt.fill(0x07050e, this.darkAlpha);

    const energyRatio = p.maxEnergy ? p.energy / p.maxEnergy : 1;
    let radius = (p.inDark ? 70 : 92) * (0.72 + 0.28 * Math.min(1, energyRatio * 2));
    if (p.revealing) radius = 120;
    radius += Math.sin(time * 0.008) * 1.5;
    this.stampLight(p.x - cam.scrollX, p.y - 2 - cam.scrollY, radius);

    const left = cam.scrollX - 80; const right = cam.scrollX + VIEW.width + 80;
    this.lights.forEach((l) => {
      const x = l.sprite ? l.sprite.x : l.x;
      const y = l.sprite ? l.sprite.y : l.y;
      if (x < left || x > right) return;
      this.stampLight(x - cam.scrollX, y - cam.scrollY, l.radius);
    });
    this.combat.bolts.getChildren().forEach((b) => this.stampLight(b.x - cam.scrollX, b.y - cam.scrollY, 26));
    if (this.boss && this.boss.active && this.arenaActive) {
      const stunned = this.boss.state === 'stun';
      this.stampLight(this.boss.x - cam.scrollX, this.boss.y - cam.scrollY, stunned ? 64 : 48);
    }
  }

  stampLight(x, y, radius) {
    this.lightStamp.setPosition(x, y).setScale((radius * 2) / 220);
    this.darkRT.erase(this.lightStamp);
  }
}
