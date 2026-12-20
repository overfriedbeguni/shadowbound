// Tileset, parallax backgrounds, props, pickups and projectiles for Forgotten Forest.

import { COL, VIEW } from '../config/constants.js';
import { makeCanvas, rect, dot, line, ellipse, outline, seeded, mix, register, hexToRgb } from './draw.js';

// ---------------------------------------------------------------- tiles ----
// 0 moss-topped earth, 1 earth, 2 ruin brick, 3 plank (one-way), 4 dark brick, 5 mossy ruin brick

function drawEarth(ctx, ox, rnd, top) {
  rect(ctx, ox, 0, 16, 16, COL.stoneDark);
  for (let i = 0; i < 26; i++) dot(ctx, ox + Math.floor(rnd() * 16), Math.floor(rnd() * 16), rnd() < 0.5 ? '#2e2b38' : '#1c1a24');
  // a root-like crack
  let cx = ox + 3 + Math.floor(rnd() * 8); let cy = 4;
  for (let i = 0; i < 6; i++) { dot(ctx, cx, cy, '#14111b'); cy += 2; cx += rnd() < 0.5 ? -1 : 1; }
  if (top) {
    rect(ctx, ox, 0, 16, 4, COL.mossDark);
    rect(ctx, ox, 0, 16, 2, COL.moss);
    for (let x = 0; x < 16; x++) {
      if (rnd() < 0.5) dot(ctx, ox + x, 0, COL.mossLight);
      if (rnd() < 0.35) dot(ctx, ox + x, -1 + 4 + Math.floor(rnd() * 3), COL.moss);
    }
  }
}

function drawBrick(ctx, ox, rnd, mossy, dark) {
  const base = dark ? '#1b1925' : COL.stone;
  const hi = dark ? '#26233a' : COL.stoneLight;
  const lo = dark ? '#100e18' : COL.stoneDark;
  rect(ctx, ox, 0, 16, 16, lo);
  [[0, 0, 8], [8, 0, 8], [-4, 8, 8], [4, 8, 8], [12, 8, 8]].forEach(([x, y, w]) => {
    const x0 = Math.max(0, x); const x1 = Math.min(16, x + w);
    rect(ctx, ox + x0, y, x1 - x0 - 1, 7, base);
    rect(ctx, ox + x0, y, x1 - x0 - 1, 1, hi);
    if (rnd() < 0.5) dot(ctx, ox + x0 + 2 + Math.floor(rnd() * 3), y + 3 + Math.floor(rnd() * 3), lo);
  });
  if (mossy) for (let x = 0; x < 16; x++) { if (rnd() < 0.55) rect(ctx, ox + x, 0, 1, 1 + Math.floor(rnd() * 3), rnd() < 0.5 ? COL.moss : COL.mossDark); }
}

function drawPlank(ctx, ox, rnd) {
  rect(ctx, ox, 0, 16, 5, '#4a3636');
  rect(ctx, ox, 0, 16, 1, '#6b4f48');
  rect(ctx, ox, 4, 16, 1, '#241a20');
  for (let x = 3; x < 16; x += 5) rect(ctx, ox + x, 0, 1, 5, '#241a20');
  for (let i = 0; i < 6; i++) dot(ctx, ox + Math.floor(rnd() * 16), 1 + Math.floor(rnd() * 3), '#33262a');
  dot(ctx, ox + 1, 2, COL.gold);
  dot(ctx, ox + 14, 2, '#5a4a3a');
  // frayed rope hanging underneath
  line(ctx, ox + 2, 5, ox + 2, 9, '#5a4a3a');
  line(ctx, ox + 13, 5, ox + 12, 8, '#5a4a3a');
}

export function buildTiles(scene) {
  const { canvas, ctx } = makeCanvas(16 * 6, 16);
  const rnd = seeded(404);
  drawEarth(ctx, 0, rnd, true);
  drawEarth(ctx, 16, rnd, false);
  drawBrick(ctx, 32, rnd, false, false);
  drawPlank(ctx, 48, rnd);
  drawBrick(ctx, 64, rnd, false, true);
  drawBrick(ctx, 80, rnd, true, false);
  register(scene, 'tiles', canvas);
}

// ---------------------------------------------------------- backgrounds ----

// Banded vertical gradient with ordered dithering between bands (keeps it pixel-art, not smooth CSS).
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

function buildSky(scene) {
  const { w, h } = { w: VIEW.width, h: VIEW.height };
  const { canvas, ctx } = makeCanvas(w, h);
  const stops = [[0, '#07060f'], [0.45, '#110e25'], [0.72, '#1b1735'], [1, '#2a2447']];
  const img = ctx.createImageData(w, h);
  const bands = 7;
  for (let y = 0; y < h; y++) {
    const t = y / (h - 1);
    let k = 0;
    while (k < stops.length - 2 && t > stops[k + 1][0]) k++;
    const u = (t - stops[k][0]) / (stops[k + 1][0] - stops[k][0]);
    const a = hexToRgb(stops[k][1]); const b = hexToRgb(stops[k + 1][1]);
    for (let x = 0; x < w; x++) {
      const q = u * bands;
      const lvl = Math.floor(q) + ((q - Math.floor(q)) * 16 > BAYER[y & 3][x & 3] ? 1 : 0);
      const f = Math.min(1, lvl / bands);
      const i = (y * w + x) * 4;
      img.data[i] = a[0] + (b[0] - a[0]) * f; img.data[i + 1] = a[1] + (b[1] - a[1]) * f; img.data[i + 2] = a[2] + (b[2] - a[2]) * f; img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const rnd = seeded(9);
  for (let i = 0; i < 46; i++) dot(ctx, Math.floor(rnd() * w), Math.floor(rnd() * 120), rnd() < 0.2 ? '#6c6a8c' : '#2c2a47');
  // The black sun: a dead disc ringed with a thin, failing corona.
  const cx = 352; const cy = 74;
  ellipse(ctx, cx, cy, 33, 33, '#1a1428');
  ellipse(ctx, cx, cy, 31, 31, '#0d0916');
  ellipse(ctx, cx, cy, 25, 25, '#03020a');
  for (let a = 0; a < 360; a += 3) {
    const rad = (a * Math.PI) / 180;
    const r = 27 + (Math.sin(a * 0.35) > 0.6 ? 1 : 0);
    const col = a > 200 && a < 330 ? COL.gold : (a % 9 === 0 ? COL.ember : '#6b4a2a');
    if (a > 120 || a < 40) dot(ctx, Math.round(cx + Math.cos(rad) * r), Math.round(cy + Math.sin(rad) * r), col);
  }
  register(scene, 'bg_sky', canvas);
}

function ridge(ctx, w, y0, amp, seedPhase, color, rim, h) {
  for (let x = 0; x < w; x++) {
    // Integer wave counts keep the layer seamless when it tiles horizontally.
    const y = y0 + Math.sin((x / w) * Math.PI * 2 * 2 + seedPhase) * amp + Math.sin((x / w) * Math.PI * 2 * 5 + seedPhase * 2) * amp * 0.35;
    rect(ctx, x, Math.round(y), 1, h, color);
    dot(ctx, x, Math.round(y), rim);
  }
}

function buildFar(scene) {
  const { canvas, ctx } = makeCanvas(VIEW.width, VIEW.height);
  ridge(ctx, VIEW.width, 150, 22, 0.6, '#14112a', '#272047', VIEW.height);
  ridge(ctx, VIEW.width, 182, 14, 2.1, '#100e22', '#1f1a3a', VIEW.height);
  register(scene, 'bg_far', canvas);
}

function ruinSilhouette(ctx, x, base, w, h, color, broken) {
  rect(ctx, x, base - h, w, h, color);
  for (let i = 0; i < w; i += 4) if ((i / 4 + broken) % 2 === 0) rect(ctx, x + i, base - h - 3, 3, 3, color);
  rect(ctx, x + Math.floor(w / 2) - 1, base - h + 6, 2, 6, '#1a1632'); // a faint window
}

function buildMid(scene) {
  const { canvas, ctx } = makeCanvas(VIEW.width, VIEW.height);
  const col = '#0d0b1b'; const lit = '#1b1733';
  const base = 214;
  ruinSilhouette(ctx, 36, base, 26, 78, col, 0);
  rect(ctx, 36, base - 78, 1, 78, lit);
  ruinSilhouette(ctx, 66, base, 14, 44, col, 1);
  // broken aqueduct: two piers and a half arch
  rect(ctx, 180, base - 60, 10, 60, col); rect(ctx, 230, base - 60, 10, 60, col);
  rect(ctx, 180, base - 66, 60, 6, col);
  ellipse(ctx, 210, base - 60, 20, 14, col);
  ellipse(ctx, 210, base - 58, 14, 12, '#110e24');
  rect(ctx, 180, base - 66, 60, 1, lit);
  ruinSilhouette(ctx, 330, base, 34, 96, col, 0);
  rect(ctx, 336, base - 96, 1, 96, lit);
  ruinSilhouette(ctx, 400, base, 18, 52, col, 1);
  rect(ctx, 0, base, VIEW.width, VIEW.height - base, col);
  register(scene, 'bg_mid', canvas);
}

function branch(ctx, x, y, angle, len, depth, rnd, color) {
  if (depth <= 0 || len < 3) return;
  const x2 = x + Math.cos(angle) * len; const y2 = y + Math.sin(angle) * len;
  line(ctx, x, y, x2, y2, color);
  if (depth > 3) line(ctx, x + 1, y, x2 + 1, y2, color);
  branch(ctx, x2, y2, angle - 0.5 - rnd() * 0.4, len * 0.72, depth - 1, rnd, color);
  if (rnd() < 0.8) branch(ctx, x2, y2, angle + 0.45 + rnd() * 0.5, len * 0.68, depth - 1, rnd, color);
}

function buildNear(scene) {
  const { canvas, ctx } = makeCanvas(VIEW.width, VIEW.height);
  const rnd = seeded(33);
  const color = '#080611';
  [[44, 1], [150, 0.8], [262, 1.1], [372, 0.9]].forEach(([x, s]) => {
    [-VIEW.width, 0, VIEW.width].forEach((o) => {
      const tx = x + o;
      for (let k = 0; k < 4; k++) rect(ctx, tx - 3 + k, 270 - 118 * s, 6 - k * 1, 130 * s, color);
      rect(ctx, tx - 4, 262, 9, 10, color);
      branch(ctx, tx, 270 - 116 * s, -Math.PI / 2 - 0.1, 34 * s, 6, rnd, color);
      dot(ctx, tx - 2, 270 - 90 * s, '#14202a');
    });
  });
  register(scene, 'bg_near', canvas);
}

function buildFog(scene) {
  const w = VIEW.width; const h = 100;
  const { canvas, ctx } = makeCanvas(w, h);
  const rnd = seeded(5);
  for (let i = 0; i < 14; i++) {
    const cx = (i / 14) * w + rnd() * 20; const cy = 50 + rnd() * 30; const rx = 30 + rnd() * 36; const ry = 7 + rnd() * 8;
    [-w, 0, w].forEach((o) => {
      ctx.globalAlpha = 0.05; ellipse(ctx, cx + o, cy, rx, ry, COL.fog);
      ctx.globalAlpha = 0.05; ellipse(ctx, cx + o, cy, rx * 0.7, ry * 0.65, COL.fog);
    });
  }
  ctx.globalAlpha = 1;
  register(scene, 'fog', canvas);
}

export function buildBackgrounds(scene) {
  buildSky(scene); buildFar(scene); buildMid(scene); buildNear(scene); buildFog(scene);
}

// ---------------------------------------------------------------- props ----

function sprite(scene, key, w, h, draw, ol = true) {
  const { canvas, ctx } = makeCanvas(w, h);
  draw(ctx);
  if (ol) outline(ctx, w, h);
  register(scene, key, canvas);
  return ctx;
}

export function buildProps(scene) {
  sprite(scene, 'pillar_tall', 18, 80, (c) => {
    rect(c, 2, 4, 14, 76, COL.stone); rect(c, 2, 4, 3, 76, COL.stoneLight); rect(c, 13, 4, 3, 76, COL.stoneDark);
    for (let y = 8; y < 78; y += 11) rect(c, 2, y, 14, 1, COL.stoneDark);
    rect(c, 0, 74, 18, 6, COL.stoneDark); rect(c, 0, 74, 18, 1, COL.stoneLight);
    // sheared top
    rect(c, 2, 0, 6, 6, COL.stone); rect(c, 2, 0, 3, 2, COL.stoneLight);
    for (let y = 10; y < 40; y += 2) dot(c, 3 + (y % 5), y, COL.moss);
  });
  sprite(scene, 'pillar_short', 18, 44, (c) => {
    rect(c, 2, 8, 14, 36, COL.stone); rect(c, 2, 8, 3, 36, COL.stoneLight); rect(c, 13, 8, 3, 36, COL.stoneDark);
    rect(c, 0, 38, 18, 6, COL.stoneDark); rect(c, 0, 38, 18, 1, COL.stoneLight);
    for (let x = 2; x < 16; x += 2) dot(c, x, 8 + (x % 3), COL.mossDark);
    rect(c, 8, 4, 8, 4, COL.stone);
  });
  sprite(scene, 'tablet', 14, 22, (c) => {
    rect(c, 1, 2, 12, 20, COL.stone); rect(c, 1, 2, 2, 20, COL.stoneLight);
    rect(c, 3, 0, 8, 2, COL.stone);
    for (let y = 6; y < 18; y += 3) { rect(c, 4, y, 6, 1, COL.cyanDim); dot(c, 4 + (y % 4), y + 1, COL.cyanDim); }
  });
  sprite(scene, 'mushroom', 9, 9, (c) => {
    rect(c, 4, 5, 1, 4, '#5b5a6c');
    ellipse(c, 4, 4, 4, 3, '#1c6d77'); rect(c, 0, 5, 9, 1, '#1c6d77');
    dot(c, 2, 3, COL.cyan); dot(c, 5, 2, COL.cyan); dot(c, 6, 4, '#9bf6ff');
  }, false);
  ['off', 'on'].forEach((state) => sprite(scene, `shrine_${state}`, 20, 34, (c) => {
    rect(c, 3, 26, 14, 8, COL.stone); rect(c, 3, 26, 14, 1, COL.stoneLight);
    rect(c, 6, 14, 8, 12, COL.stoneDark); rect(c, 6, 14, 2, 12, COL.stone);
    rect(c, 4, 11, 12, 3, COL.stone); rect(c, 4, 11, 12, 1, COL.stoneLight);
    rect(c, 7, 7, 6, 4, '#17141f');
    if (state === 'on') {
      ellipse(c, 10, 5, 3, 4, COL.cyanDim); ellipse(c, 10, 5, 2, 3, COL.cyan); rect(c, 10, 3, 1, 3, '#ffffff');
    } else { dot(c, 9, 8, '#2a2740'); dot(c, 11, 9, '#2a2740'); }
  }));
  ['off', 'on'].forEach((state) => sprite(scene, `lever_${state}`, 14, 16, (c) => {
    rect(c, 1, 12, 12, 4, COL.stoneDark); rect(c, 1, 12, 12, 1, COL.stone);
    if (state === 'off') { line(c, 7, 12, 3, 3, '#7b6a58'); rect(c, 1, 1, 4, 3, COL.ember); }
    else { line(c, 7, 12, 11, 3, '#7b6a58'); rect(c, 9, 1, 4, 3, COL.cyan); }
  }));
  sprite(scene, 'gate', 14, 48, (c) => {
    rect(c, 0, 0, 14, 3, '#2a2229'); rect(c, 0, 45, 14, 3, '#2a2229');
    for (let x = 1; x < 14; x += 4) { rect(c, x, 3, 2, 42, '#3d3238'); rect(c, x, 3, 1, 42, '#5a4a4c'); dot(c, x, 44, COL.bone); }
    rect(c, 0, 22, 14, 2, '#2a2229');
    dot(c, 6, 23, COL.ember);
  });
  sprite(scene, 'spikes', 16, 9, (c) => {
    for (let i = 0; i < 4; i++) { const x = i * 4; line(c, x, 8, x + 2, 1 + (i % 2), '#cfc9b6'); line(c, x + 4, 8, x + 2, 1 + (i % 2), '#a79f8a'); rect(c, x + 1, 5, 2, 4, '#7d7766'); }
    rect(c, 0, 8, 16, 1, '#17131c');
  }, false);
  sprite(scene, 'hidden_plat', 16, 8, (c) => {
    rect(c, 0, 0, 16, 3, '#1e5f6a'); rect(c, 0, 0, 16, 1, COL.cyan);
    for (let x = 2; x < 15; x += 4) { dot(c, x, 1, '#ffffff'); rect(c, x, 3, 1, 3, '#164a54'); }
  }, false);
  sprite(scene, 'portal', 24, 70, (c) => {
    for (let x = 0; x < 24; x++) {
      const d = Math.abs(x - 12) / 12;
      c.globalAlpha = (1 - d) * 0.8; rect(c, x, 0, 1, 70, d < 0.4 ? '#e8fdff' : COL.cyan);
    }
    c.globalAlpha = 1;
  }, false);
  sprite(scene, 'lightmask', 220, 220, (c) => {
    for (let r = 108; r > 0; r -= 3) {
      c.globalAlpha = Math.min(1, (1 - r / 108) * 1.6);
      ellipse(c, 110, 110, r, r, '#ffffff');
    }
    c.globalAlpha = 1;
  }, false);
  sprite(scene, 'px', 2, 2, (c) => rect(c, 0, 0, 2, 2, '#ffffff'), false);
  sprite(scene, 'fg_grass', 16, 12, (c) => {
    for (let x = 0; x < 16; x += 2) line(c, x, 11, x + (x % 4 ? 1 : -1), 4 + (x % 5), x % 3 ? '#0c1a16' : '#122520');
  }, false);
}

// ------------------------------------------------------ pickups & shots ----

export function buildPickups(scene) {
  [8, 6, 2, 6].forEach((w, i) => sprite(scene, `coin_${i}`, 8, 8, (c) => {
    ellipse(c, 4, 4, Math.max(1, Math.floor(w / 2) - (w > 6 ? 0 : 0) ), 3, '#8a5a1e');
    ellipse(c, 4, 4, Math.max(1, Math.floor(w / 2) - 1), 2, COL.gold);
    if (w > 4) { rect(c, 2, 2, 2, 1, COL.goldLight); dot(c, 4, 5, COL.ember); }
  }));
  [0, 1].forEach((i) => sprite(scene, `fragment_${i}`, 14, 16, (c) => {
    const pts = [[7, 0], [12, 7], [7, 15], [2, 7]];
    c.fillStyle = i ? '#c9fbff' : COL.cyan;
    c.beginPath(); pts.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill();
    c.fillStyle = '#ffffff'; c.fillRect(6, 3, 2, 5);
    c.fillStyle = COL.cyanDim; c.fillRect(8, 8, 3, 4);
  }));
  sprite(scene, 'pickup_heart', 11, 10, (c) => {
    [[1, 1, 3, 3], [6, 1, 3, 3], [0, 2, 10, 3], [1, 5, 8, 2], [2, 7, 6, 1], [3, 8, 4, 1], [4, 9, 2, 1]].forEach(([x, y, w, h]) => rect(c, x, y, w, h, COL.blood));
    dot(c, 2, 2, '#e07a8a'); dot(c, 3, 2, '#e07a8a');
  });
  sprite(scene, 'pickup_energy', 10, 10, (c) => {
    ellipse(c, 5, 5, 4, 4, COL.cyanDim); ellipse(c, 5, 5, 3, 3, COL.cyan); dot(c, 4, 4, '#ffffff'); dot(c, 5, 4, '#ffffff');
  }, false);
  sprite(scene, 'sigil_dash', 16, 16, (c) => {
    ellipse(c, 8, 8, 7, 7, '#5a3f16'); ellipse(c, 8, 8, 6, 6, COL.gold); ellipse(c, 8, 8, 4, 4, '#2a1c0a');
    rect(c, 5, 7, 6, 2, COL.goldLight); dot(c, 11, 6, COL.goldLight); dot(c, 11, 9, COL.goldLight); dot(c, 4, 5, '#5a3f16');
  });
  sprite(scene, 'bolt', 12, 7, (c) => {
    rect(c, 0, 3, 5, 1, COL.cyanDim); rect(c, 2, 2, 5, 3, COL.cyan); rect(c, 6, 1, 4, 5, '#d9fbff'); dot(c, 10, 3, '#ffffff');
  }, false);
  sprite(scene, 'slash', 30, 30, (c) => {
    for (let a = -1.2; a < 1.2; a += 0.04) {
      const r = 22; const x = 4 + Math.cos(a) * r; const y = 15 + Math.sin(a) * r;
      const t = (a + 1.2) / 2.4;
      rect(c, x, y, 3, 3, t > 0.5 ? '#e9fbff' : COL.cyan);
      if (t > 0.3) dot(c, x - 2, y + 1, COL.cyanDim);
    }
  }, false);
  sprite(scene, 'shadow_orb', 10, 10, (c) => {
    ellipse(c, 5, 5, 4, 4, '#2a2140'); ellipse(c, 5, 5, 3, 3, '#120d1c'); dot(c, 3, 4, COL.gold); dot(c, 6, 4, COL.gold);
  });
  sprite(scene, 'wave', 18, 20, (c) => {
    for (let x = 0; x < 18; x += 3) rect(c, x, 20 - (6 + ((x * 7) % 12)), 3, 6 + ((x * 7) % 12), x % 6 ? '#201733' : '#34264f');
    rect(c, 0, 18, 18, 2, '#120d1c');
  }, false);
}
