// Low-level pixel drawing helpers shared by every procedural asset.
// Everything is drawn on integer pixel grids with smoothing off so sprites keep a
// single pixel resolution (1 art pixel = 1 canvas pixel; Phaser scales the whole view).

import { COL } from '../config/constants.js';

export function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

export function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

export function dot(ctx, x, y, color) {
  rect(ctx, x, y, 1, 1, color);
}

// Deterministic RNG so generated art is identical on every load.
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function line(ctx, x0, y0, x1, y1, color) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    dot(ctx, x0, y0, color);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

// Filled ellipse, scanline by scanline, so edges stay pixel-crisp.
export function ellipse(ctx, cx, cy, rx, ry, color) {
  ctx.fillStyle = color;
  for (let y = -ry; y <= ry; y++) {
    const half = Math.round(rx * Math.sqrt(1 - (y * y) / (ry * ry + 0.0001)));
    ctx.fillRect(Math.round(cx - half), Math.round(cy + y), half * 2 + 1, 1);
  }
}

// A blob with a lit upper-left rim and a shaded lower-right edge.
export function shadedBlob(ctx, cx, cy, rx, ry, base, light, dark) {
  ellipse(ctx, cx, cy, rx, ry, dark);
  ellipse(ctx, cx - 1, cy - 1, rx - 1, ry - 1, base);
  ellipse(ctx, cx - 2, cy - 2, Math.max(1, rx - 3), Math.max(1, ry - 3), light);
  ellipse(ctx, cx - 1, cy - 1, Math.max(1, rx - 3), Math.max(1, ry - 3), base);
}

// Adds a one pixel dark outline around everything already drawn.
export function outline(ctx, w, h, color = COL.ink) {
  const src = ctx.getImageData(0, 0, w, h);
  const out = ctx.createImageData(w, h);
  out.data.set(src.data);
  const [r, g, b] = hexToRgb(color);
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && src.data[(y * w + x) * 4 + 3] > 40;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (solid(x, y)) continue;
      if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) {
        const i = (y * w + x) * 4;
        out.data[i] = r; out.data[i + 1] = g; out.data[i + 2] = b; out.data[i + 3] = 255;
      }
    }
  }
  ctx.putImageData(out, 0, 0);
}

export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mix(a, b, t) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

// Overlay a flat colour on opaque pixels only (used for hit flashes).
export function flash(ctx, w, h, color, alpha) {
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

// Knocks random opaque pixels out of a sprite: the "dissolving into shadow" death frames.
export function dissolve(ctx, w, h, amount, seed) {
  const rnd = seeded(seed);
  const img = ctx.getImageData(0, 0, w, h);
  for (let i = 0; i < w * h; i++) {
    if (rnd() < amount) img.data[i * 4 + 3] = 0;
  }
  ctx.putImageData(img, 0, 0);
}

export function register(scene, key, canvas) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  scene.textures.addCanvas(key, canvas);
}
