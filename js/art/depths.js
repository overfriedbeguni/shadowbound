// World 2 art: basalt tiles, flowing lava, cavern backgrounds, mine props and the ember enemies.
// Same rules as World 1: one pixel grid, ink outline, light from the upper left, restrained glow.

import { COL, VIEW } from '../config/constants.js';
import { makeCanvas, rect, dot, line, ellipse, shadedBlob, outline, flash, dissolve, seeded, register, hexToRgb } from './draw.js';

const D = {
  rockDark: '#1a1216', rock: '#2e2128', rockLight: '#4d3a44', basalt: '#241a21', ash: '#5a4a52',
  ember: '#c4622d', emberLight: '#f0894a', lavaDeep: '#8f2b1f', lava: '#e2562a', lavaHot: '#ffb04a', lavaWhite: '#ffe9a8',
  obsidian: '#1b1428', obsidianLight: '#3a2d58', timber: '#4a3030', timberLight: '#6e4a40',
};

// ---------------------------------------------------------------- tiles ----
// 0 basalt with ember crust, 1 basalt, 2 mine brick, 3 timber plank (one-way), 4 obsidian brick, 5 sooty brick top

function veins(ctx, ox, rnd, count) {
  for (let k = 0; k < count; k++) {
    let x = ox + 1 + Math.floor(rnd() * 14); let y = 3 + Math.floor(rnd() * 10);
    for (let i = 0; i < 4; i++) { dot(ctx, x, y, i % 2 ? D.lava : D.emberLight); x += rnd() < 0.5 ? -1 : 1; y += 1; }
  }
}

function basalt(ctx, ox, rnd, top) {
  rect(ctx, ox, 0, 16, 16, D.basalt);
  for (let i = 0; i < 30; i++) dot(ctx, ox + Math.floor(rnd() * 16), Math.floor(rnd() * 16), rnd() < 0.5 ? '#2c2029' : '#1b1319');
  veins(ctx, ox, rnd, 2);
  if (top) {
    rect(ctx, ox, 0, 16, 3, '#3a2a31'); rect(ctx, ox, 0, 16, 1, D.rockLight);
    for (let x = 0; x < 16; x++) { if (rnd() < 0.35) dot(ctx, ox + x, 1, D.ember); if (rnd() < 0.12) dot(ctx, ox + x, 0, D.lavaHot); }
  }
}

function mineBrick(ctx, ox, rnd, kind) {
  const [base, hi, lo] = kind === 'obsidian' ? [D.obsidian, D.obsidianLight, '#0e0a18'] : [D.rock, D.rockLight, D.rockDark];
  rect(ctx, ox, 0, 16, 16, lo);
  [[0, 0, 8], [8, 0, 8], [-4, 8, 8], [4, 8, 8], [12, 8, 8]].forEach(([x, y, w]) => {
    const x0 = Math.max(0, x); const x1 = Math.min(16, x + w);
    rect(ctx, ox + x0, y, x1 - x0 - 1, 7, base); rect(ctx, ox + x0, y, x1 - x0 - 1, 1, hi);
    if (kind === 'obsidian' && rnd() < 0.5) dot(ctx, ox + x0 + 2, y + 2, '#6a58a0');
  });
  if (kind === 'soot') {
    for (let x = 0; x < 16; x++) if (rnd() < 0.5) rect(ctx, ox + x, 0, 1, 1 + Math.floor(rnd() * 2), '#120c10');
    veins(ctx, ox, rnd, 1);
  }
}

function plank(ctx, ox, rnd) {
  rect(ctx, ox, 0, 16, 5, D.timber); rect(ctx, ox, 0, 16, 1, D.timberLight); rect(ctx, ox, 4, 16, 1, '#1d1214');
  for (let x = 5; x < 16; x += 6) rect(ctx, ox + x, 0, 1, 5, '#1d1214');
  dot(ctx, ox + 1, 2, '#9a8a7a'); dot(ctx, ox + 14, 2, '#9a8a7a');
  for (let i = 0; i < 5; i++) dot(ctx, ox + Math.floor(rnd() * 16), 1 + Math.floor(rnd() * 3), '#33201f');
  line(ctx, ox + 3, 5, ox + 3, 10, '#4a3a38'); line(ctx, ox + 12, 5, ox + 12, 8, '#4a3a38');   // iron chains
}

export function buildDepthsTiles(scene) {
  const { canvas, ctx } = makeCanvas(96, 16);
  const rnd = seeded(77);
  basalt(ctx, 0, rnd, true); basalt(ctx, 16, rnd, false); mineBrick(ctx, 32, rnd, 'plain'); plank(ctx, 48, rnd);
  mineBrick(ctx, 64, rnd, 'obsidian'); mineBrick(ctx, 80, rnd, 'soot');
  register(scene, 'tiles_d', canvas);
}

// ----------------------------------------------------------------- lava ----

export function buildLava(scene) {
  for (let f = 0; f < 4; f++) {
    const w = 32; const h = 32;
    const { canvas, ctx } = makeCanvas(w, h);
    rect(ctx, 0, 0, w, h, D.lava);
    const rnd = seeded(500 + f);
    // darker flow bands drifting with the frame index
    for (let y = 6; y < h; y += 5) {
      for (let x = 0; x < w; x++) {
        const wave = Math.sin(((x + f * 8) / w) * Math.PI * 2 + y * 0.7);
        if (wave > 0.35) dot(ctx, x, y + (wave > 0.8 ? 1 : 0), D.lavaDeep);
        else if (wave < -0.7) dot(ctx, x, y, D.lavaHot);
      }
    }
    for (let i = 0; i < 7; i++) { const x = Math.floor(rnd() * w); const y = 8 + Math.floor(rnd() * 22); rect(ctx, x, y, 2, 1, D.lavaHot); }
    // glowing surface with a wavy lip
    for (let x = 0; x < w; x++) {
      const lip = Math.round(Math.sin(((x + f * 8) / w) * Math.PI * 4) * 1.2);
      rect(ctx, x, 0, 1, 3 + lip, D.lavaWhite);
      rect(ctx, x, 3 + lip, 1, 2, D.lavaHot);
    }
    for (let y = 22; y < h; y++) for (let x = 0; x < w; x++) if ((x + y) % 3 === 0) dot(ctx, x, y, D.lavaDeep);
    register(scene, `lava_${f}`, canvas);
  }
  const { canvas, ctx } = makeCanvas(8, 40);
  for (let y = 0; y < 40; y++) { ctx.globalAlpha = Math.max(0, 0.5 - y / 80); rect(ctx, 0, y, 8, 1, D.ember); }
  register(scene, 'lava_glow', canvas);
}

// -------------------------------------------------------- backgrounds ----

const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

function buildSky(scene) {
  const w = VIEW.width; const h = VIEW.height;
  const { canvas, ctx } = makeCanvas(w, h);
  const stops = [[0, '#07040b'], [0.5, '#150b14'], [0.8, '#2a1216'], [1, '#4a1c18']];
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    const t = y / (h - 1);
    let k = 0; while (k < stops.length - 2 && t > stops[k + 1][0]) k++;
    const u = (t - stops[k][0]) / (stops[k + 1][0] - stops[k][0]);
    const a = hexToRgb(stops[k][1]); const b = hexToRgb(stops[k + 1][1]);
    for (let x = 0; x < w; x++) {
      const q = u * 6; const lvl = Math.floor(q) + ((q - Math.floor(q)) * 16 > BAYER[y & 3][x & 3] ? 1 : 0); const f = Math.min(1, lvl / 6);
      const i = (y * w + x) * 4;
      img.data[i] = a[0] + (b[0] - a[0]) * f; img.data[i + 1] = a[1] + (b[1] - a[1]) * f; img.data[i + 2] = a[2] + (b[2] - a[2]) * f; img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const rnd = seeded(12);
  // far glowing fissures in the cavern roof
  for (let i = 0; i < 26; i++) { const x = Math.floor(rnd() * w); const y = Math.floor(rnd() * 90); dot(ctx, x, y, rnd() < 0.3 ? '#8a3a22' : '#3a1a1c'); }
  // a vast, distant glow where the lava sea meets the horizon
  ctx.globalAlpha = 0.08;
  for (let r = 150; r > 20; r -= 16) ellipse(ctx, 330, 238, r * 1.6, r * 0.5, '#e2562a');
  ctx.globalAlpha = 1;
  register(scene, 'd_sky', canvas);
}

function stalactites(ctx, w, seed, color, rim, maxLen, count) {
  const rnd = seeded(seed);
  for (let i = 0; i < count; i++) {
    const x = Math.floor(((i + rnd() * 0.6) / count) * w); const len = 14 + Math.floor(rnd() * maxLen); const base = 4 + Math.floor(rnd() * 8);
    [-w, 0, w].forEach((o) => {
      for (let y = 0; y < len; y++) {
        const half = Math.max(0, Math.round(base * (1 - y / len)));
        rect(ctx, x + o - half, y, half * 2 + 1, 1, color);
        if (half) dot(ctx, x + o - half, y, rim);
      }
    });
  }
  rect(ctx, 0, 0, w, 8, color);
}

function buildFar(scene) {
  const { canvas, ctx } = makeCanvas(VIEW.width, VIEW.height);
  stalactites(ctx, VIEW.width, 3, '#140b12', '#2f1719', 70, 16);
  // layered cavern floor ridges, each lit from below by the lava
  [[170, 20, 0.6, '#150c12', '#3a1a18'], [200, 12, 2.0, '#100810', '#4a1f17']].forEach(([y0, amp, ph, c, rim]) => {
    for (let x = 0; x < VIEW.width; x++) {
      const y = y0 + Math.sin((x / VIEW.width) * Math.PI * 4 + ph) * amp + Math.sin((x / VIEW.width) * Math.PI * 10 + ph * 2) * amp * 0.3;
      rect(ctx, x, Math.round(y), 1, VIEW.height, c); dot(ctx, x, Math.round(y), rim);
    }
  });
  // a far lava river catching the light
  for (let x = 0; x < VIEW.width; x++) { const y = 214 + Math.round(Math.sin((x / VIEW.width) * Math.PI * 6) * 2); if (x % 3) dot(ctx, x, y, '#a84a24'); dot(ctx, x, y + 1, '#5a2418'); }
  register(scene, 'd_far', canvas);
}

function scaffold(ctx, x, base, w, h, color, lit) {
  rect(ctx, x, base - h, 3, h, color); rect(ctx, x + w - 3, base - h, 3, h, color);
  for (let y = base - h + 6; y < base - 4; y += 14) { rect(ctx, x, y, w, 2, color); line(ctx, x, y, x + w, y + 14, color); line(ctx, x + w, y, x, y + 14, color); }
  rect(ctx, x - 4, base - h, w + 8, 3, color);
  dot(ctx, x + 1, base - h + 2, lit);
}

function gear(ctx, cx, cy, r, color, rim) {
  ellipse(ctx, cx, cy, r, r, color); ellipse(ctx, cx, cy, r - 5, r - 5, '#0c070c'); ellipse(ctx, cx, cy, 4, 4, color);
  for (let a = 0; a < 16; a++) { const t = (a / 16) * Math.PI * 2; rect(ctx, cx + Math.cos(t) * (r + 2) - 2, cy + Math.sin(t) * (r + 2) - 2, 4, 4, color); }
  for (let a = 0; a < 6; a++) { const t = (a / 6) * Math.PI * 2; line(ctx, cx, cy, cx + Math.cos(t) * (r - 4), cy + Math.sin(t) * (r - 4), color); }
  for (let a = 200; a < 290; a += 4) dot(ctx, cx + Math.cos((a * Math.PI) / 180) * r, cy + Math.sin((a * Math.PI) / 180) * r, rim);
}

function buildMid(scene) {
  const { canvas, ctx } = makeCanvas(VIEW.width, VIEW.height);
  const c = '#0f090e'; const rim = '#3a1d1a'; const base = 218;
  scaffold(ctx, 30, base, 34, 110, c, '#e3b04b');
  scaffold(ctx, 300, base, 40, 140, c, '#e3b04b');
  gear(ctx, 180, 150, 36, c, rim);
  gear(ctx, 238, 118, 18, c, rim);
  // a rail trestle with a loaded cart
  rect(ctx, 360, base - 54, 100, 4, c); for (let x = 366; x < 456; x += 18) { rect(ctx, x, base - 50, 3, 50, c); line(ctx, x, base - 50, x + 18, base, c); }
  rect(ctx, 400, base - 70, 26, 14, c); rect(ctx, 398, base - 72, 30, 3, rim);
  for (let i = 0; i < 6; i++) dot(ctx, 404 + i * 3, base - 74 - (i % 2), '#5a2418');
  // ruined arch of the old mine gate
  rect(ctx, 100, base - 90, 12, 90, c); rect(ctx, 150, base - 90, 12, 90, c); ellipse(ctx, 131, base - 90, 31, 20, c); ellipse(ctx, 131, base - 88, 19, 15, '#140b12');
  rect(ctx, 0, base, VIEW.width, VIEW.height - base, c);
  // hanging lanterns that still burn
  [[78, 60], [270, 82], [440, 40]].forEach(([x, y]) => { line(ctx, x, 0, x, y, '#1a1015'); rect(ctx, x - 2, y, 5, 6, '#e3b04b'); dot(ctx, x, y + 2, '#fff2c0'); });
  register(scene, 'd_mid', canvas);
}

function buildNear(scene) {
  const { canvas, ctx } = makeCanvas(VIEW.width, VIEW.height);
  const rnd = seeded(61); const c = '#080508'; const rim = '#5a2418';
  [[48, 1], [190, 0.8], [318, 1.1], [430, 0.9]].forEach(([x, s]) => {
    [-VIEW.width, 0, VIEW.width].forEach((o) => {
      const h = 140 * s; const w = 16 * s;
      for (let y = 0; y < h; y++) { const half = Math.round(w * (0.55 + (y / h) * 0.45)); rect(ctx, x + o - half, 270 - y, half * 2, 1, c); if (y % 3 === 0) dot(ctx, x + o + half - 1, 270 - y, rim); }
      // dangling chain
      line(ctx, x + o + 24, 0, x + o + 24, 40 + Math.floor(rnd() * 30), '#150e12');
    });
  });
  stalactites(ctx, VIEW.width, 91, c, '#2a1210', 60, 10);
  register(scene, 'd_near', canvas);
}

function buildFog(scene) {
  const w = VIEW.width; const h = 100;
  const { canvas, ctx } = makeCanvas(w, h);
  const rnd = seeded(8);
  for (let i = 0; i < 14; i++) {
    const cx = (i / 14) * w + rnd() * 20; const cy = 50 + rnd() * 30; const rx = 30 + rnd() * 36; const ry = 7 + rnd() * 8;
    [-w, 0, w].forEach((o) => { ctx.globalAlpha = 0.05; ellipse(ctx, cx + o, cy, rx, ry, '#8a3a24'); ctx.globalAlpha = 0.05; ellipse(ctx, cx + o, cy, rx * 0.7, ry * 0.65, '#a85a30'); });
  }
  ctx.globalAlpha = 1;
  register(scene, 'd_fog', canvas);
}

export function buildDepthsBackgrounds(scene) { buildSky(scene); buildFar(scene); buildMid(scene); buildNear(scene); buildFog(scene); }

// ---------------------------------------------------------------- props ----

function sprite(scene, key, w, h, draw, ol = true) {
  const { canvas, ctx } = makeCanvas(w, h);
  draw(ctx);
  if (ol) outline(ctx, w, h);
  register(scene, key, canvas);
}

export function buildDepthsProps(scene) {
  sprite(scene, 'beam_post', 24, 80, (c) => {
    // A timber support with a stone capital and a footing: reads as a mine prop, not a cross.
    rect(c, 9, 8, 6, 72, D.timber); rect(c, 9, 8, 2, 72, D.timberLight);
    rect(c, 3, 0, 18, 8, D.rock); rect(c, 3, 0, 18, 2, D.rockLight); rect(c, 3, 6, 18, 2, D.rockDark);
    line(c, 9, 20, 4, 8, D.timber); line(c, 14, 20, 19, 8, D.timber);
    for (let y = 22; y < 74; y += 11) { dot(c, 12, y, '#9a8a7a'); rect(c, 8, y + 5, 8, 1, '#241719'); }
    rect(c, 4, 74, 16, 6, D.rock); rect(c, 4, 74, 16, 1, D.rockLight);
  });
  sprite(scene, 'stalag', 20, 36, (c) => {
    for (let y = 0; y < 36; y++) { const half = Math.round(9 * (y / 36)); rect(c, 10 - half, y, half * 2 + 1, 1, y % 5 ? D.rock : D.rockLight); }
    dot(c, 8, 20, D.ember); dot(c, 9, 22, D.lava);
  });
  sprite(scene, 'stalactite', 20, 44, (c) => {
    for (let y = 0; y < 44; y++) { const half = Math.round(9 * (1 - y / 44)); rect(c, 10 - half, y, half * 2 + 1, 1, y % 6 ? D.rockDark : D.rock); }
    dot(c, 9, 36, D.ember);
  });
  sprite(scene, 'minecart', 30, 20, (c) => {
    rect(c, 2, 4, 26, 11, '#3a2a2e'); rect(c, 2, 4, 26, 2, '#5a4448'); rect(c, 0, 3, 30, 2, '#4a3a3e');
    for (let x = 5; x < 26; x += 4) dot(c, x, 3, x % 8 ? D.lava : D.lavaHot);
    ellipse(c, 8, 17, 3, 3, '#1a1216'); ellipse(c, 22, 17, 3, 3, '#1a1216'); dot(c, 8, 17, '#7a6a6a'); dot(c, 22, 17, '#7a6a6a');
  });
  sprite(scene, 'rail', 16, 6, (c) => { rect(c, 0, 0, 16, 2, '#6a5a58'); rect(c, 1, 2, 2, 4, D.timber); rect(c, 9, 2, 2, 4, D.timber); }, false);
  [0, 1].forEach((f) => sprite(scene, `brazier_${f}`, 16, 28, (c) => {
    rect(c, 7, 12, 2, 14, '#3a3036'); rect(c, 3, 25, 10, 3, '#3a3036'); rect(c, 2, 8, 12, 5, '#4a3e44'); rect(c, 2, 8, 12, 1, '#7a6a6a');
    const h = 7 + f;
    ellipse(c, 8, 8 - h / 2, 4, h / 2 + 1, D.lava); ellipse(c, 8, 8 - h / 2 + 1, 2, h / 3, D.lavaHot); dot(c, 8, 7 - f, D.lavaWhite);
  }, false));
  sprite(scene, 'brazier_off', 16, 28, (c) => { rect(c, 7, 12, 2, 14, '#3a3036'); rect(c, 3, 25, 10, 3, '#3a3036'); rect(c, 2, 8, 12, 5, '#4a3e44'); dot(c, 6, 8, '#2a2226'); });
  sprite(scene, 'vent', 18, 8, (c) => { rect(c, 0, 2, 18, 6, '#3a3036'); rect(c, 0, 2, 18, 1, '#6a5a58'); for (let x = 3; x < 16; x += 4) rect(c, x, 3, 2, 4, '#0c070c'); });
  [0, 1, 2].forEach((f) => sprite(scene, `flame_${f}`, 18, 60, (c) => {
    for (let y = 0; y < 60; y++) {
      const t = y / 60; const sway = Math.round(Math.sin(y * 0.35 + f * 2.1) * 2);
      const half = Math.round(8 - Math.abs(0.5 - t) * 6 - (1 - t) * 3);
      rect(c, 9 + sway - half, y, half * 2, 1, t < 0.3 ? D.lavaWhite : t < 0.55 ? D.lavaHot : D.lava);
      if (half > 3) rect(c, 9 + sway - half + 3, y, Math.max(0, half * 2 - 6), 1, t < 0.5 ? '#fff6d0' : D.lavaHot);
    }
  }, false));
  [0, 1].forEach((f) => sprite(scene, `firepatch_${f}`, 16, 18, (c) => {
    for (let x = 1; x < 15; x += 3) { const h = 6 + ((x * 5 + f * 3) % 8); rect(c, x, 18 - h, 3, h, h > 9 ? D.lavaHot : D.lava); dot(c, x + 1, 18 - h, D.lavaWhite); }
  }, false));
  sprite(scene, 'mover', 48, 12, (c) => {
    rect(c, 0, 2, 48, 8, '#3a2f36'); rect(c, 0, 2, 48, 2, '#6a5a5e'); rect(c, 0, 8, 48, 2, '#241a1f');
    for (let x = 4; x < 46; x += 8) { dot(c, x, 5, '#a89a8a'); dot(c, x, 7, '#1a1216'); }
    rect(c, 18, 4, 12, 3, D.ember); rect(c, 20, 5, 8, 1, D.lavaHot);
    rect(c, 4, 10, 3, 2, '#150f13'); rect(c, 41, 10, 3, 2, '#150f13');
  });
  sprite(scene, 'crumble', 34, 12, (c) => {
    rect(c, 0, 1, 34, 9, D.rock); rect(c, 0, 1, 34, 2, D.rockLight); rect(c, 0, 8, 34, 2, D.rockDark);
    line(c, 8, 3, 12, 9, '#0c070c'); line(c, 22, 3, 18, 9, '#0c070c'); line(c, 26, 3, 29, 8, '#0c070c');
    dot(c, 11, 6, D.lava); dot(c, 19, 6, D.ember);
  });
  sprite(scene, 'bridge_plat', 16, 8, (c) => {
    rect(c, 0, 0, 16, 3, '#7a3a1c'); rect(c, 0, 0, 16, 1, D.lavaHot);
    for (let x = 2; x < 15; x += 4) { dot(c, x, 1, '#fff2c0'); rect(c, x, 3, 1, 3, '#5a2a18'); }
  }, false);
  sprite(scene, 'sigil_wing', 18, 18, (c) => {
    ellipse(c, 9, 9, 8, 8, '#2b8f9c'); ellipse(c, 9, 9, 7, 7, '#0f0c18');
    line(c, 4, 13, 9, 3, COL.cyan); line(c, 6, 13, 11, 3, '#d9fbff'); line(c, 8, 13, 13, 5, COL.cyan); line(c, 10, 13, 14, 8, '#d9fbff'); dot(c, 9, 14, '#ffffff');
  });
  sprite(scene, 'boulder', 14, 14, (c) => {
    shadedBlob(c, 7, 7, 6, 6, '#3a2a31', '#6a4a52', '#150f13'); dot(c, 4, 6, D.lava); dot(c, 8, 9, D.lavaHot); dot(c, 9, 4, D.lava); dot(c, 6, 10, D.ember);
  });
  sprite(scene, 'ember_orb', 10, 10, (c) => { ellipse(c, 5, 5, 4, 4, D.lava); ellipse(c, 5, 5, 3, 3, D.lavaHot); dot(c, 4, 4, D.lavaWhite); });
  sprite(scene, 'lava_wave', 18, 20, (c) => {
    for (let x = 0; x < 18; x += 3) { const h = 6 + ((x * 7) % 12); rect(c, x, 20 - h, 3, h, x % 6 ? D.lava : D.lavaHot); dot(c, x + 1, 20 - h, D.lavaWhite); }
    rect(c, 0, 18, 18, 2, D.lavaDeep);
  }, false);
  sprite(scene, 'tablet_d', 14, 22, (c) => {
    rect(c, 1, 2, 12, 20, D.rockLight); rect(c, 1, 2, 2, 20, D.ash); rect(c, 3, 0, 8, 2, D.rockLight);
    for (let y = 6; y < 18; y += 3) { rect(c, 4, y, 6, 1, D.ember); dot(c, 4 + (y % 4), y + 1, D.emberLight); }
  });
}

// -------------------------------------------------------------- enemies ----

function knightDraw(ctx, p = {}) {
  const { step = 0, guard = true, sword = 'low', lean = 0 } = p;
  const iron = '#2d2733'; const hi = '#5f5266'; const dk = '#17121c';
  // legs
  rect(ctx, 9 + (step ? 1 : 0), 24, 4, 10, dk); rect(ctx, 16 - (step ? 1 : 0), 24, 4, 10, dk);
  rect(ctx, 8 + (step ? 1 : 0), 32, 6, 3, iron); rect(ctx, 15 - (step ? 1 : 0), 32, 6, 3, iron);
  // tattered cape
  for (let y = 12; y < 32; y++) rect(ctx, 5 - Math.floor((y - 12) / 6), y, 6, 1, y % 4 ? '#3a1818' : '#4a2020');
  // torso and pauldrons
  shadedBlob(ctx, 14 + lean, 18, 8, 8, iron, hi, dk);
  rect(ctx, 6 + lean, 10, 6, 5, iron); rect(ctx, 6 + lean, 10, 6, 1, hi);
  // helm with an ember slit
  rect(ctx, 11 + lean, 2, 9, 10, iron); rect(ctx, 11 + lean, 2, 9, 1, hi); rect(ctx, 11 + lean, 2, 1, 10, hi);
  rect(ctx, 14 + lean, 0, 3, 3, D.ember);
  // sword
  if (sword === 'low') line(ctx, 8, 24, 3, 33, '#9aa0aa');
  else if (sword === 'high') { line(ctx, 10, 8, 4, -2, '#9aa0aa'); line(ctx, 11, 8, 5, -2, '#cfd6df'); }
  else if (sword === 'strike') { line(ctx, 18, 14, 34, 28, '#9aa0aa'); line(ctx, 18, 15, 34, 29, '#cfd6df'); }
  // tower shield held in front
  if (guard) {
    rect(ctx, 20 + lean, 8, 8, 22, '#3a3042'); rect(ctx, 20 + lean, 8, 8, 2, hi); rect(ctx, 20 + lean, 8, 1, 22, hi); rect(ctx, 27 + lean, 10, 1, 20, dk);
    rect(ctx, 22 + lean, 16, 4, 6, D.ember); dot(ctx, 23 + lean, 18, D.lavaHot); dot(ctx, 24 + lean, 17, D.lavaWhite);
  }
}

function knightFrame(scene, key, pose, opts = {}) {
  const w = 38; const h = 36;
  const { canvas, ctx } = makeCanvas(w, h);
  knightDraw(ctx, pose);
  outline(ctx, w, h);
  if (!opts.noEyes) { dot(ctx, 17 + (pose.lean || 0), 6, D.lavaHot); dot(ctx, 18 + (pose.lean || 0), 6, D.lavaWhite); }
  if (opts.hurt) flash(ctx, w, h, '#ffffff', 0.8);
  if (opts.dissolve) dissolve(ctx, w, h, opts.dissolve, 211 + Math.round(opts.dissolve * 100));
  register(scene, key, canvas);
}

function beastDraw(ctx, p = {}) {
  const { step = 0, rear = 0, slam = 0 } = p;
  const body = '#2a1d24'; const hi = '#56404a'; const dk = '#120b10';
  rect(ctx, 9 - slam, 30 - rear * 2, 8, 12 + rear * 2, dk); rect(ctx, 20 + step, 30 - rear * 2, 8, 12 + rear * 2, dk);
  rect(ctx, 33 - slam, 30, 8, 12, dk); rect(ctx, 6 + step, 30, 8, 12, dk);
  shadedBlob(ctx, 24, 24 - rear * 4, 18, 14, body, hi, dk);
  shadedBlob(ctx, 40, 18 - rear * 6 + slam * 4, 8, 8, body, hi, dk);
  // horns and back spikes
  line(ctx, 38, 10 - rear * 6 + slam * 4, 36, 0, '#8a7a72'); line(ctx, 43, 11 - rear * 6 + slam * 4, 46, 1, '#8a7a72');
  for (let i = 0; i < 5; i++) line(ctx, 10 + i * 7, 12 - rear * 3, 8 + i * 7, 4 - rear * 3, '#56404a');
  // lava veins running through the hide
  [[14, 20], [22, 26], [30, 18], [18, 30], [27, 31]].forEach(([x, y]) => { line(ctx, x, y - rear * 3, x + 3, y + 3 - rear * 3, D.lava); dot(ctx, x + 1, y - rear * 3, D.lavaHot); });
  // jaw
  rect(ctx, 41, 23 - rear * 6 + slam * 4, 8, 3, dk);
}

function beastFrame(scene, key, pose, opts = {}) {
  const w = 56; const h = 46;
  const { canvas, ctx } = makeCanvas(w, h);
  beastDraw(ctx, pose);
  outline(ctx, w, h);
  const ey = 17 - (pose.rear || 0) * 6 + (pose.slam || 0) * 4;
  if (!opts.noEyes) { rect(ctx, 40, ey, 2, 2, D.lavaHot); rect(ctx, 44, ey, 2, 2, D.lavaWhite); }
  if (opts.hurt) flash(ctx, w, h, '#ffffff', 0.8);
  if (opts.dissolve) dissolve(ctx, w, h, opts.dissolve, 311 + Math.round(opts.dissolve * 100));
  register(scene, key, canvas);
}

export function buildDepthsEnemies(scene) {
  knightFrame(scene, 'knight_walk_0', { step: 0 }); knightFrame(scene, 'knight_walk_1', { step: 1, lean: 1 });
  knightFrame(scene, 'knight_windup', { guard: false, sword: 'high', lean: -1 });
  knightFrame(scene, 'knight_strike', { guard: false, sword: 'strike', lean: 2 });
  knightFrame(scene, 'knight_open', { guard: false, sword: 'low' });
  knightFrame(scene, 'knight_hurt', { guard: false }, { hurt: true });
  [0.35, 0.65, 0.92].forEach((a, i) => knightFrame(scene, `knight_die_${i}`, { guard: false }, { dissolve: a, noEyes: i > 0 }));
  beastFrame(scene, 'beast_walk_0', { step: 0 }); beastFrame(scene, 'beast_walk_1', { step: 2 });
  beastFrame(scene, 'beast_windup', { rear: 1 }); beastFrame(scene, 'beast_stomp', { slam: 1 });
  beastFrame(scene, 'beast_hurt', {}, { hurt: true });
  [0.3, 0.6, 0.9].forEach((a, i) => beastFrame(scene, `beast_die_${i}`, {}, { dissolve: a, noEyes: i > 0 }));
}

// ----------------------------------------------------- the Furnace King ----

const KW = 104; const KH = 84;

function kingDraw(ctx, p = {}) {
  const { rear = 0, squash = 0, sweep = 0, kneel = 0 } = p;
  const rock = '#2b1f27'; const hi = '#5a424c'; const dk = '#120b10';
  const base = 80 + squash;
  // legs / pedestal feet
  rect(ctx, 26, base - 22 + kneel * 10, 16, 22 - kneel * 10, dk); rect(ctx, 58, base - 22 + kneel * 10, 16, 22 - kneel * 10, dk);
  rect(ctx, 22, base - 6, 24, 6, rock); rect(ctx, 54, base - 6, 24, 6, rock);
  // torso
  shadedBlob(ctx, 50, base - 42 + kneel * 10 - rear * 4, 28, 24, rock, hi, dk);
  // crown of spikes
  for (let i = 0; i < 6; i++) line(ctx, 36 + i * 6, base - 62 + kneel * 10 - rear * 4, 33 + i * 6, base - 76 + kneel * 10 - rear * 4 + (i % 2) * 4, '#7a5a62');
  // head
  shadedBlob(ctx, 52, base - 62 + kneel * 12 - rear * 4, 11, 10, rock, hi, dk);
  // arms
  if (sweep) {
    shadedBlob(ctx, 82, base - 40 - rear * 2, 14, 9, rock, hi, dk); rect(ctx, 90, base - 46, 14, 14, rock); rect(ctx, 90, base - 46, 14, 2, hi);
  } else if (rear) {
    shadedBlob(ctx, 76, base - 70, 9, 14, rock, hi, dk); shadedBlob(ctx, 28, base - 70, 9, 14, rock, hi, dk);
    rect(ctx, 70, base - 88 + 6, 12, 10, rock); rect(ctx, 22, base - 88 + 6, 12, 10, rock);
  } else {
    shadedBlob(ctx, 80, base - 36 + kneel * 10, 10, 18, rock, hi, dk); shadedBlob(ctx, 22, base - 36 + kneel * 10, 10, 18, rock, hi, dk);
    rect(ctx, 76, base - 20 + kneel * 10, 14, 12, rock); rect(ctx, 14, base - 20 + kneel * 10, 14, 12, rock);
  }
  // cracks full of lava
  [[34, -48], [44, -30], [58, -42], [66, -28], [50, -54]].forEach(([x, y]) => { line(ctx, x, base + y + kneel * 10, x + 4, base + y + 8 + kneel * 10, D.lava); dot(ctx, x + 2, base + y + 3 + kneel * 10, D.lavaHot); });
}

function kingFrame(scene, key, pose, opts = {}) {
  const { canvas, ctx } = makeCanvas(KW, KH);
  kingDraw(ctx, pose);
  outline(ctx, KW, KH);
  const base = 80 + (pose.squash || 0);
  const hy = base - 62 + (pose.kneel || 0) * 12 - (pose.rear || 0) * 4;
  if (!opts.dim) { rect(ctx, 46, hy - 2, 3, 3, D.lavaHot); rect(ctx, 55, hy - 2, 3, 3, D.lavaHot); dot(ctx, 47, hy - 1, D.lavaWhite); dot(ctx, 56, hy - 1, D.lavaWhite); }
  // the core: the furnace heart, blazing white when the King is staggered
  const cy = base - 40 + (pose.kneel || 0) * 10 - (pose.rear || 0) * 4;
  ellipse(ctx, 50, cy, opts.exposed ? 7 : 4, opts.exposed ? 7 : 4, opts.exposed ? D.lavaHot : D.lavaDeep);
  if (opts.exposed) { ellipse(ctx, 50, cy, 4, 4, D.lavaWhite); dot(ctx, 50, cy - 9, D.lava); dot(ctx, 50, cy + 9, D.lava); dot(ctx, 41, cy, D.lava); dot(ctx, 59, cy, D.lava); }
  if (opts.hurt) flash(ctx, KW, KH, '#ffffff', 0.7);
  if (opts.dissolve) {
    // cooling stone: fade the glow to grey as pieces fall away
    flash(ctx, KW, KH, '#3a3036', Math.min(0.8, opts.dissolve));
    dissolve(ctx, KW, KH, opts.dissolve, 777 + Math.round(opts.dissolve * 100));
  }
  register(scene, key, canvas);
}

export function buildKing(scene) {
  kingFrame(scene, 'king_idle_0', {}); kingFrame(scene, 'king_idle_1', { squash: 1 });
  kingFrame(scene, 'king_windup', { rear: 1 }); kingFrame(scene, 'king_slam', { squash: 3 });
  kingFrame(scene, 'king_sweep', { sweep: 1 });
  kingFrame(scene, 'king_stagger', { kneel: 1, squash: 2 }, { exposed: true, dim: true });
  kingFrame(scene, 'king_hurt', { kneel: 1, squash: 2 }, { exposed: true, dim: true, hurt: true });
  [0.25, 0.5, 0.75, 0.93].forEach((a, i) => kingFrame(scene, `king_die_${i}`, { kneel: 1, squash: 2 }, { dissolve: a, dim: true, exposed: i < 2 }));
}

export const DEPTHS_SIZES = { knight: [38, 36], beast: [56, 46], king: [KW, KH] };

export function buildDepthsArt(scene) {
  buildDepthsTiles(scene); buildLava(scene); buildDepthsBackgrounds(scene); buildDepthsProps(scene); buildDepthsEnemies(scene); buildKing(scene);
}
