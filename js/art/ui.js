// Pixel font (5x7 glyph table rendered to a Phaser RetroFont), HUD icons and the logo.

import { COL } from '../config/constants.js';
import { makeCanvas, rect, dot, ellipse, line, outline, register } from './draw.js';

const GLYPHS = {
  A: [0x0E, 0x11, 0x11, 0x1F, 0x11, 0x11, 0x11], B: [0x1E, 0x11, 0x11, 0x1E, 0x11, 0x11, 0x1E],
  C: [0x0E, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0E], D: [0x1E, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1E],
  E: [0x1F, 0x10, 0x10, 0x1E, 0x10, 0x10, 0x1F], F: [0x1F, 0x10, 0x10, 0x1E, 0x10, 0x10, 0x10],
  G: [0x0E, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0F], H: [0x11, 0x11, 0x11, 0x1F, 0x11, 0x11, 0x11],
  I: [0x0E, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0E], J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0C],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11], L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1F],
  M: [0x11, 0x1B, 0x15, 0x15, 0x11, 0x11, 0x11], N: [0x11, 0x11, 0x19, 0x15, 0x13, 0x11, 0x11],
  O: [0x0E, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0E], P: [0x1E, 0x11, 0x11, 0x1E, 0x10, 0x10, 0x10],
  Q: [0x0E, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0D], R: [0x1E, 0x11, 0x11, 0x1E, 0x14, 0x12, 0x11],
  S: [0x0F, 0x10, 0x10, 0x0E, 0x01, 0x01, 0x1E], T: [0x1F, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0E], V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0A, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x15, 0x0A], X: [0x11, 0x11, 0x0A, 0x04, 0x0A, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0A, 0x04, 0x04, 0x04, 0x04], Z: [0x1F, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1F],
  0: [0x0E, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0E], 1: [0x04, 0x0C, 0x04, 0x04, 0x04, 0x04, 0x0E],
  2: [0x0E, 0x11, 0x01, 0x02, 0x04, 0x08, 0x1F], 3: [0x1F, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0E],
  4: [0x02, 0x06, 0x0A, 0x12, 0x1F, 0x02, 0x02], 5: [0x1F, 0x10, 0x1E, 0x01, 0x01, 0x11, 0x0E],
  6: [0x06, 0x08, 0x10, 0x1E, 0x11, 0x11, 0x0E], 7: [0x1F, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  8: [0x0E, 0x11, 0x11, 0x0E, 0x11, 0x11, 0x0E], 9: [0x0E, 0x11, 0x11, 0x0F, 0x01, 0x02, 0x0C],
  '.': [0, 0, 0, 0, 0, 0x0C, 0x0C], ',': [0, 0, 0, 0, 0x0C, 0x04, 0x08], ':': [0, 0x0C, 0x0C, 0, 0x0C, 0x0C, 0],
  '!': [0x04, 0x04, 0x04, 0x04, 0x04, 0, 0x04], '?': [0x0E, 0x11, 0x01, 0x02, 0x04, 0, 0x04],
  '-': [0, 0, 0, 0x1F, 0, 0, 0], "'": [0x04, 0x04, 0x08, 0, 0, 0, 0], '/': [0x01, 0x02, 0x02, 0x04, 0x08, 0x08, 0x10],
  '(': [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02], ')': [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  '+': [0, 0x04, 0x04, 0x1F, 0x04, 0x04, 0], '%': [0x18, 0x19, 0x02, 0x04, 0x08, 0x13, 0x03],
  '<': [0x02, 0x04, 0x08, 0x10, 0x08, 0x04, 0x02], '>': [0x08, 0x04, 0x02, 0x01, 0x02, 0x04, 0x08],
  ' ': [0, 0, 0, 0, 0, 0, 0],
};

export const FONT_CHARS = Object.keys(GLYPHS).join('');

function drawGlyph(ctx, ch, x, y, s, color) {
  const rows = GLYPHS[ch] || GLYPHS['?'];
  ctx.fillStyle = color;
  rows.forEach((bits, r) => { for (let c = 0; c < 5; c++) if (bits & (1 << (4 - c))) ctx.fillRect(x + c * s, y + r * s, s, s); });
}

export function buildFont(scene) {
  const cols = 16; const rows = Math.ceil(FONT_CHARS.length / cols);
  const { canvas, ctx } = makeCanvas(cols * 6, rows * 8);
  [...FONT_CHARS].forEach((ch, i) => drawGlyph(ctx, ch, (i % cols) * 6, Math.floor(i / cols) * 8, 1, '#ffffff'));
  register(scene, 'pixelfont', canvas);
  const config = { image: 'pixelfont', width: 6, height: 8, chars: FONT_CHARS, charsPerRow: cols, spacing: { x: 0, y: 0 }, offset: { x: 0, y: 0 }, lineSpacing: 0 };
  scene.cache.bitmapFont.add('pixel', Phaser.GameObjects.RetroFont.Parse(scene, config));
}

export function buildHud(scene) {
  const heart = (key, fill) => {
    const { canvas, ctx } = makeCanvas(11, 10);
    const shape = [[1, 0, 3, 1], [6, 0, 3, 1], [0, 1, 5, 2], [5, 1, 5, 2], [0, 3, 10, 2], [1, 5, 8, 1], [2, 6, 6, 1], [3, 7, 4, 1], [4, 8, 2, 1]];
    shape.forEach(([x, y, w, h]) => rect(ctx, x, y, w, h, '#2a1c28'));
    if (fill) shape.forEach(([x, y, w, h]) => rect(ctx, x + (fill === 'half' && x >= 5 ? 99 : 0), y, w, h, COL.blood));
    if (fill) { dot(ctx, 1, 1, '#d47080'); dot(ctx, 2, 1, '#d47080'); }
    if (fill === 'half') { rect(ctx, 5, 0, 5, 9, '#2a1c28'); }
    outline(ctx, 11, 10);
    register(scene, key, canvas);
  };
  heart('heart_full', 'full'); heart('heart_half', 'half'); heart('heart_empty', null);

  const icon = (key, draw) => { const { canvas, ctx } = makeCanvas(13, 13); rect(ctx, 0, 0, 13, 13, '#0f0c18'); rect(ctx, 0, 0, 13, 1, '#3a3350'); rect(ctx, 0, 0, 1, 13, '#3a3350'); rect(ctx, 12, 0, 1, 13, '#1a1626'); rect(ctx, 0, 12, 13, 1, '#1a1626'); draw(ctx); register(scene, key, canvas); };
  icon('ico_sword', (c) => { line(c, 3, 9, 9, 3, '#aebfce'); rect(c, 3, 8, 3, 1, COL.gold); dot(c, 2, 10, COL.gold); });
  icon('ico_bolt', (c) => { ellipse(c, 6, 6, 3, 3, COL.cyan); dot(c, 5, 5, '#fff'); line(c, 1, 6, 3, 6, COL.cyanDim); });
  icon('ico_pulse', (c) => { ellipse(c, 6, 6, 5, 5, COL.cyanDim); ellipse(c, 6, 6, 4, 4, '#0f0c18'); ellipse(c, 6, 6, 1, 1, COL.cyan); });
  icon('ico_shield', (c) => { rect(c, 3, 2, 7, 5, COL.cyanDim); rect(c, 4, 7, 5, 2, COL.cyanDim); rect(c, 5, 9, 3, 1, COL.cyanDim); rect(c, 4, 3, 2, 3, COL.cyan); });
  icon('ico_reveal', (c) => { ellipse(c, 6, 6, 5, 3, COL.gold); ellipse(c, 6, 6, 3, 2, '#0f0c18'); rect(c, 5, 5, 2, 2, COL.goldLight); });
  icon('ico_dash', (c) => { line(c, 2, 6, 10, 6, COL.gold); line(c, 7, 3, 10, 6, COL.gold); line(c, 7, 9, 10, 6, COL.gold); line(c, 1, 3, 4, 3, COL.ember); line(c, 1, 9, 4, 9, COL.ember); });
  const { canvas: rc, ctx: rx } = makeCanvas(13, 13);
  [[6, 0, 1, 4], [6, 9, 1, 4], [0, 6, 4, 1], [9, 6, 4, 1]].forEach(([x, y, w, h]) => rect(rx, x, y, w, h, '#f6d98a'));
  dot(rx, 6, 6, '#ffffff');
  outline(rx, 13, 13);
  register(scene, 'reticle', rc);
  const small = (key, draw) => { const { canvas, ctx } = makeCanvas(9, 9); draw(ctx); outline(ctx, 9, 9); register(scene, key, canvas); };
  small('ico_coin', (c) => { ellipse(c, 4, 4, 3, 3, COL.gold); dot(c, 3, 3, COL.goldLight); });
  small('ico_shard', (c) => { line(c, 4, 0, 7, 4, COL.cyan); line(c, 7, 4, 4, 8, COL.cyan); line(c, 4, 8, 1, 4, COL.cyan); line(c, 1, 4, 4, 0, COL.cyan); rect(c, 3, 3, 3, 3, '#d9fbff'); });
}

// Logo: pixel lettering with a vertical gold-to-ember gradient, ink outline, and a black sun for the first O.
export function buildLogo(scene) {
  const text = 'SHADOWBOUND'; const s = 5; const gap = 2 * s; const cell = 5 * s + gap;
  const w = text.length * cell + 12; const h = 7 * s + 14;
  const { canvas, ctx } = makeCanvas(w, h);
  const grad = [COL.goldLight, COL.gold, '#c9873a', COL.ember, '#8d3f27', '#4a2230', '#2a1830'];
  [...text].forEach((ch, i) => {
    const x = 6 + i * cell; const y = 5;
    if (i === 4) {
      ellipse(ctx, x + 12, y + 17, 17, 17, '#6b4a2a');
      ellipse(ctx, x + 12, y + 17, 15, 15, COL.void);
      for (let a = 200; a < 340; a += 6) { const r = (a * Math.PI) / 180; dot(ctx, Math.round(x + 12 + Math.cos(r) * 17), Math.round(y + 17 + Math.sin(r) * 17), COL.goldLight); }
      return;
    }
    for (let r = 0; r < 7; r++) {
      const rows = GLYPHS[ch];
      ctx.fillStyle = grad[r];
      for (let c = 0; c < 5; c++) if (rows[r] & (1 << (4 - c))) ctx.fillRect(x + c * s, y + r * s, s, s);
    }
  });
  outline(ctx, w, h, COL.void);
  // The crack where the light still leaks through.
  line(ctx, 10, h - 3, w - 10, h - 3, COL.cyanDim);
  rect(ctx, w / 2 - 20, h - 3, 40, 1, COL.cyan);
  register(scene, 'logo', canvas);
}
