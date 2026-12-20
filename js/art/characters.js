// Procedural sprite sheets for the hero, enemies and boss.
// Every character is drawn facing right with the same recipe: shaded masses,
// a lit upper-left rim, a one pixel ink outline, then emissive details on top.

import { COL } from '../config/constants.js';
import { makeCanvas, rect, dot, line, ellipse, shadedBlob, outline, flash, dissolve, register } from './draw.js';

const FRAME_W = 32;
const FRAME_H = 24;

// ---------------------------------------------------------------- hero ----

function drawHero(ctx, p = {}) {
  const { bob = 0, legA = 0, legB = 0, sway = 0, sword = 'back', cast = 0, crouch = 0, lean = 0 } = p;
  ctx.save();
  ctx.translate(4 + lean, crouch);

  // Cloak: flares from the shoulders, hem is deliberately ragged.
  for (let r = 0; r < 11; r++) {
    const y = 10 + bob + r;
    const xl = 8 - Math.floor(r / 3) - (r > 6 ? sway : 0);
    const xr = 15 + Math.floor(r / 5);
    rect(ctx, xl, y, xr - xl + 1, 1, '#2a2048');
    dot(ctx, xl, y, '#4a3d73');
    if (r > 2) dot(ctx, xr, y, '#1a1432');
  }
  for (let x = 4; x < 18; x += 2) dot(ctx, x - (sway > 0 ? 1 : 0), 21 + bob, COL.plum);

  // Boots.
  rect(ctx, 10 - legA, 20 - Math.max(0, legA > 0 ? 1 : 0), 2, 3 + crouch * 0, COL.night);
  rect(ctx, 13 + legB, 20 - Math.max(0, legB < 0 ? 1 : 0), 2, 3, COL.night);
  dot(ctx, 10 - legA, 22, COL.stoneDark);
  dot(ctx, 13 + legB, 22, COL.stoneDark);

  // Hood with a drooping tip behind the head.
  const hoodRows = [[10, 14], [9, 15], [8, 16], [8, 16], [8, 16], [8, 15]];
  hoodRows.forEach(([a, b], i) => rect(ctx, a, 4 + bob + i, b - a + 1, 1, '#2a2048'));
  dot(ctx, 7, 6 + bob, COL.plum); dot(ctx, 6, 7 + bob, COL.plum); dot(ctx, 5, 8 + bob, COL.plum);
  dot(ctx, 10, 4 + bob, COL.plumLight); dot(ctx, 9, 5 + bob, COL.plumLight); dot(ctx, 8, 6 + bob, COL.plumLight);
  rect(ctx, 11, 6 + bob, 6, 3, '#030208');

  // Sword, stowed or in motion. The blade has a cyan edge so it reads against the dark cloak.
  const hand = [17, 13 + bob];
  const blade = (x1, y1) => { line(ctx, hand[0], hand[1], x1, y1, '#aebfce'); line(ctx, hand[0], hand[1] - 1, x1, y1 - 1, COL.cyan); };
  if (sword === 'back') {
    line(ctx, 9, 11 + bob, 4, 4 + bob, '#aebfce');
    dot(ctx, 9, 11 + bob, COL.gold); dot(ctx, 10, 11 + bob, COL.gold);
  } else if (sword === 'raise') {
    blade(11, 1);
    rect(ctx, 16, 13 + bob, 3, 1, COL.gold);
  } else if (sword === 'swing') {
    blade(27, 13);
    rect(ctx, 16, 12 + bob, 1, 3, COL.gold);
  } else if (sword === 'follow') {
    blade(25, 20);
    rect(ctx, 16, 13 + bob, 2, 1, COL.gold);
  }

  // Arm and lantern (the small light the hero carries).
  if (cast > 0) {
    line(ctx, 15, 12 + bob, 19, 8 + bob, COL.night);
    line(ctx, 15, 13 + bob, 19, 9 + bob, COL.plum);
    const r = cast === 2 ? 2 : 1;
    ellipse(ctx, 21, 7 + bob, r, r, COL.cyan);
    dot(ctx, 21, 7 + bob, '#ffffff');
  } else if (sword === 'back') {
    rect(ctx, 15, 12 + bob, 3, 2, COL.night);
    dot(ctx, 19, 13 + bob, COL.stone);
    dot(ctx, 19, 14 + bob, COL.stone);
    rect(ctx, 18, 15 + bob, 3, 3, COL.gold);
    dot(ctx, 19, 16 + bob, '#fff2c0');
  } else {
    rect(ctx, 15, 12 + bob, 3, 2, COL.night);
  }
  ctx.restore();
}

function heroFrame(scene, key, pose, opts = {}) {
  const { canvas, ctx } = makeCanvas(FRAME_W, FRAME_H);
  if (opts.rotate) {
    const tmp = makeCanvas(FRAME_W, FRAME_H);
    drawHero(tmp.ctx, pose);
    ctx.save();
    ctx.translate(16, 23);
    ctx.rotate(opts.rotate);
    ctx.drawImage(tmp.canvas, -16, -23);
    ctx.restore();
  } else {
    drawHero(ctx, pose);
  }
  outline(ctx, FRAME_W, FRAME_H);
  // Emissive details go on after the outline so they stay bright.
  if (!opts.noEyes) {
    const dx = 4 + (pose.lean || 0);
    const dy = (pose.crouch || 0) + (pose.bob || 0);
    if (!opts.rotate) { dot(ctx, 13 + dx, 7 + dy, COL.cyan); dot(ctx, 15 + dx, 7 + dy, COL.cyan); }
  }
  if (opts.hurt) flash(ctx, FRAME_W, FRAME_H, '#ffffff', 0.75);
  register(scene, key, canvas);
}

function buildHero(scene) {
  [0, 0, 1, 1].forEach((bob, i) => heroFrame(scene, `hero_idle_${i}`, { bob, sway: i % 2 }));
  const runPhases = [
    { legA: 2, legB: -1, bob: 1, lean: 1 }, { legA: 1, legB: 0, bob: 0, lean: 1 }, { legA: -1, legB: 1, bob: 0, lean: 1 },
    { legA: -2, legB: 2, bob: 1, lean: 1 }, { legA: -1, legB: 1, bob: 0, lean: 1 }, { legA: 1, legB: 0, bob: 0, lean: 1 },
  ];
  runPhases.forEach((ph, i) => heroFrame(scene, `hero_run_${i}`, { ...ph, sway: 1 }));
  heroFrame(scene, 'hero_jump', { legA: 2, legB: 1, bob: -1, sway: 1 });
  heroFrame(scene, 'hero_fall', { legA: -1, legB: -1, bob: 0, sway: -1 });
  heroFrame(scene, 'hero_land', { crouch: 3, bob: 0, sway: 0 });
  heroFrame(scene, 'hero_attack_0', { sword: 'raise', bob: 0, lean: -1 });
  heroFrame(scene, 'hero_attack_1', { sword: 'swing', bob: 0, lean: 1 });
  heroFrame(scene, 'hero_attack_2', { sword: 'follow', bob: 1, lean: 1 });
  heroFrame(scene, 'hero_cast_0', { cast: 1, lean: -1 });
  heroFrame(scene, 'hero_cast_1', { cast: 2, lean: 1 });
  heroFrame(scene, 'hero_hurt', { bob: 1, lean: -2, sway: 2 }, { hurt: true });
  heroFrame(scene, 'hero_dash', { lean: 3, legA: 2, legB: -2, bob: 1, sway: 2, sword: 'back' });
  heroFrame(scene, 'hero_death_0', { bob: 1, lean: -2, crouch: 2 }, { hurt: true });
  heroFrame(scene, 'hero_death_1', { crouch: 5, bob: 1, lean: -1 });
  heroFrame(scene, 'hero_death_2', { crouch: 2 }, { rotate: 0.9, noEyes: true });
  heroFrame(scene, 'hero_death_3', { crouch: 1 }, { rotate: 1.5, noEyes: true });
}

// -------------------------------------------------------- shadow walker ----

function drawWalker(ctx, p = {}) {
  const { step = 0, arm = 'down', hunch = 0 } = p;
  // Legs
  rect(ctx, 7 + (step > 1 ? 1 : 0), 15, 3, 5, '#100c18');
  rect(ctx, 14 - (step === 1 || step === 2 ? 1 : 0), 15, 3, 5, '#100c18');
  // Back arm sits behind the torso
  line(ctx, 10, 9, arm === 'back' ? 4 : 5, arm === 'back' ? 2 : 15, '#1b1527');
  shadedBlob(ctx, 11 + hunch, 10, 8, 6, '#2a2142', '#4f4274', '#150f20');
  // Head pushed forward, with two short horns
  shadedBlob(ctx, 18 + hunch, 7, 4, 3, '#2a2142', '#4f4274', '#150f20');
  dot(ctx, 16 + hunch, 3, '#352a4d'); dot(ctx, 16 + hunch, 2, '#352a4d');
  dot(ctx, 20 + hunch, 3, '#352a4d'); dot(ctx, 21 + hunch, 2, '#352a4d');
  // Front arm and claws
  if (arm === 'fwd') { line(ctx, 14, 10, 24, 12, '#2a2140'); rect(ctx, 24, 11, 3, 1, COL.bone); rect(ctx, 24, 13, 3, 1, COL.bone); }
  else if (arm === 'back') { line(ctx, 14, 9, 8, 1, '#2a2140'); rect(ctx, 6, 0, 3, 1, COL.bone); }
  else { line(ctx, 14, 10, 19, 17, '#2a2140'); dot(ctx, 19, 18, COL.bone); dot(ctx, 20, 18, COL.bone); }
}

function walkerFrame(scene, key, pose, opts = {}) {
  const w = 28; const h = 22;
  const { canvas, ctx } = makeCanvas(w, h);
  drawWalker(ctx, pose);
  outline(ctx, w, h);
  if (!opts.noEyes) {
    const eye = opts.eye || COL.gold;
    const ex = 19 + (pose.hunch || 0);
    dot(ctx, ex, 6, eye); dot(ctx, ex + 2, 6, eye);
  }
  if (opts.hurt) flash(ctx, w, h, '#ffffff', 0.8);
  if (opts.dissolve) dissolve(ctx, w, h, opts.dissolve, 11 + Math.round(opts.dissolve * 100));
  register(scene, key, canvas);
}

function buildWalker(scene) {
  [0, 1, 2, 3].forEach((s) => walkerFrame(scene, `walker_walk_${s}`, { step: s, hunch: s % 2 }));
  walkerFrame(scene, 'walker_windup', { arm: 'back', hunch: -1 });
  walkerFrame(scene, 'walker_strike', { arm: 'fwd', hunch: 2 });
  walkerFrame(scene, 'walker_hurt', { hunch: -1 }, { hurt: true });
  [0.35, 0.65, 0.9].forEach((a, i) => walkerFrame(scene, `walker_die_${i}`, { hunch: -1 }, { dissolve: a, noEyes: i > 0 }));
}

// -------------------------------------------------------- flying wraith ----

function drawWraith(ctx, p = {}) {
  const { sway = 0, spread = 0, tilt = 0 } = p;
  // Ragged tail that trails behind and below
  for (let i = 0; i < 12; i++) {
    const w = Math.max(1, 7 - Math.floor(i / 2));
    const x = 12 - Math.round(Math.sin((i + sway) * 0.7) * 2) - tilt * Math.floor(i / 3);
    rect(ctx, x - Math.floor(w / 2), 12 + i, w, 1, i % 2 ? '#161b2c' : '#1d2438');
  }
  shadedBlob(ctx, 12, 10, 7, 7, '#26304a', '#46587f', '#111729');
  // Spread arms for the telegraph pose
  if (spread) { line(ctx, 6, 10, 0, 6, '#1d2438'); line(ctx, 18, 10, 24, 6, '#1d2438'); dot(ctx, 0, 5, COL.bone); dot(ctx, 24, 5, COL.bone); }
  // Bone mask
  ellipse(ctx, 13, 8, 4, 4, COL.bone);
  rect(ctx, 10, 6, 2, 3, '#0b0812'); rect(ctx, 14, 6, 2, 3, '#0b0812');
  dot(ctx, 13, 10, '#0b0812'); dot(ctx, 12, 11, '#0b0812'); dot(ctx, 14, 11, '#0b0812');
}

function wraithFrame(scene, key, pose, opts = {}) {
  const w = 26; const h = 26;
  const { canvas, ctx } = makeCanvas(w, h);
  drawWraith(ctx, pose);
  outline(ctx, w, h);
  if (!opts.noEyes) {
    const eye = opts.eye || COL.gold;
    dot(ctx, 10, 7, eye); dot(ctx, 14, 7, eye);
    if (opts.bright) { dot(ctx, 10, 8, eye); dot(ctx, 14, 8, eye); }
  }
  if (opts.hurt) flash(ctx, w, h, '#ffffff', 0.8);
  if (opts.dissolve) dissolve(ctx, w, h, opts.dissolve, 31 + Math.round(opts.dissolve * 100));
  register(scene, key, canvas);
}

function buildWraith(scene) {
  wraithFrame(scene, 'wraith_float_0', { sway: 0 });
  wraithFrame(scene, 'wraith_float_1', { sway: 2 });
  wraithFrame(scene, 'wraith_tele', { spread: 1, sway: 1 }, { bright: true, eye: '#ffd27a' });
  wraithFrame(scene, 'wraith_dive', { tilt: 1, sway: 3 }, { bright: true });
  wraithFrame(scene, 'wraith_hurt', {}, { hurt: true });
  [0.35, 0.65, 0.92].forEach((a, i) => wraithFrame(scene, `wraith_die_${i}`, {}, { dissolve: a, noEyes: i > 0 }));
}

// ----------------------------------------------------------- the boss ----

const BOSS_W = 72;
const BOSS_H = 60;

function drawWarden(ctx, p = {}) {
  const { rear = 0, squash = 0, stretch = 0, headDown = 0, step = 0 } = p;
  const base = 52 + squash;
  // Legs: four thick stumps
  [[18, 0], [28, 1], [46, 0], [56, 1]].forEach(([x, f]) => rect(ctx, x - stretch * 3 + (step && f ? 2 : 0), base - 14 + rear * -4, 7, 14 - rear * 2, '#0e0a15'));
  // Body
  shadedBlob(ctx, 34 - stretch * 4, base - 24 - rear * 5, 24, 14 - squash, '#2a1f3d', '#54447a', '#120d1c');
  // Neck + skull head
  shadedBlob(ctx, 55 - stretch * 2, base - 30 - rear * 6 + headDown * 6, 7, 7, '#2a1f3d', '#54447a', '#120d1c');
  const hx = 60 - stretch * 2; const hy = base - 31 - rear * 6 + headDown * 7;
  ellipse(ctx, hx, hy, 6, 5, COL.bone);
  rect(ctx, hx + 2, hy + 3, 7, 3, '#b3ad9c');   // snout
  rect(ctx, hx - 2, hy - 2, 3, 3, '#0b0812'); rect(ctx, hx + 3, hy - 2, 3, 3, '#0b0812');
  // Antlers: a main beam with three tines each
  const ax = hx - 2; const ay = hy - 5;
  line(ctx, ax, ay, ax - 8, ay - 14, COL.bone);
  line(ctx, ax - 3, ay - 6, ax + 3, ay - 12, COL.bone);
  line(ctx, ax - 6, ay - 10, ax - 13, ay - 13, COL.bone);
  line(ctx, ax - 8, ay - 14, ax - 5, ay - 20, COL.bone);
  line(ctx, hx + 4, hy - 5, hx + 9, ay - 13, '#b3ad9c');
  line(ctx, hx + 7, hy - 9, hx + 13, hy - 11, '#b3ad9c');
  // Back spines
  for (let i = 0; i < 5; i++) line(ctx, 20 + i * 7 - stretch * 4, base - 36 - rear * 5, 17 + i * 7 - stretch * 4, base - 43 - rear * 5 + (i % 2) * 2, '#2b2040');
}

function wardenFrame(scene, key, pose, opts = {}) {
  const { canvas, ctx } = makeCanvas(BOSS_W, BOSS_H);
  drawWarden(ctx, pose);
  outline(ctx, BOSS_W, BOSS_H);
  const base = 52 + (pose.squash || 0);
  const hx = 60 - (pose.stretch || 0) * 2;
  const hy = base - 31 - (pose.rear || 0) * 6 + (pose.headDown || 0) * 7;
  const eye = opts.dim ? '#5a3b1c' : '#ffb347';
  rect(ctx, hx - 1, hy - 1, 2, 2, eye); rect(ctx, hx + 4, hy - 1, 2, 2, eye);
  // The stolen light: a cracked core in the chest, exposed (bright) while stunned.
  const coreX = 38 - (pose.stretch || 0) * 4; const coreY = base - 25 - (pose.rear || 0) * 5;
  const coreCol = opts.exposed ? '#d9fbff' : '#2c7f8a';
  rect(ctx, coreX - 2, coreY - 2, 5, 5, coreCol);
  if (opts.exposed) { dot(ctx, coreX, coreY - 3, COL.cyan); dot(ctx, coreX, coreY + 3, COL.cyan); dot(ctx, coreX - 3, coreY, COL.cyan); dot(ctx, coreX + 3, coreY, COL.cyan); }
  if (opts.hurt) flash(ctx, BOSS_W, BOSS_H, '#ffffff', 0.7);
  if (opts.dissolve) dissolve(ctx, BOSS_W, BOSS_H, opts.dissolve, 77 + Math.round(opts.dissolve * 100));
  register(scene, key, canvas);
}

function buildWarden(scene) {
  wardenFrame(scene, 'warden_idle_0', { step: 0 });
  wardenFrame(scene, 'warden_idle_1', { step: 1, squash: 1 });
  wardenFrame(scene, 'warden_windup', { rear: 1, squash: 2 }, { });
  wardenFrame(scene, 'warden_slam', { squash: 3, headDown: 1 });
  wardenFrame(scene, 'warden_charge', { stretch: 1, headDown: 1, step: 1 });
  wardenFrame(scene, 'warden_stun', { headDown: 1, squash: 2 }, { exposed: true, dim: true });
  wardenFrame(scene, 'warden_hurt', { headDown: 1, squash: 2 }, { exposed: true, dim: true, hurt: true });
  [0.25, 0.5, 0.75, 0.93].forEach((a, i) => wardenFrame(scene, `warden_die_${i}`, { headDown: 1, squash: 2 }, { dissolve: a, dim: true, exposed: i < 2 }));
}

export function buildCharacters(scene) {
  buildHero(scene);
  buildWalker(scene);
  buildWraith(scene);
  buildWarden(scene);
}

export const SPRITE_SIZES = { hero: [FRAME_W, FRAME_H], walker: [28, 22], wraith: [26, 26], warden: [BOSS_W, BOSS_H] };
