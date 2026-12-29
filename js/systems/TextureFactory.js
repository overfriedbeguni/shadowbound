// Builds every texture and animation once at boot. Nothing here touches the network.

import { buildCharacters } from '../art/characters.js';
import { buildTiles, buildBackgrounds, buildProps, buildPickups } from '../art/world.js';
import { buildFont, buildHud, buildLogo } from '../art/ui.js';
import { buildDepthsArt } from '../art/depths.js';

const seq = (prefix, n) => Array.from({ length: n }, (_, i) => ({ key: `${prefix}_${i}` }));

export function buildAllTextures(scene) {
  buildFont(scene);
  buildHud(scene);
  buildLogo(scene);
  buildCharacters(scene);
  buildTiles(scene);
  buildBackgrounds(scene);
  buildProps(scene);
  buildPickups(scene);
  buildDepthsArt(scene);
  buildAnimations(scene);
}

function buildAnimations(scene) {
  const a = scene.anims;
  const def = (key, frames, frameRate, repeat = -1) => { if (!a.exists(key)) a.create({ key, frames, frameRate, repeat }); };

  def('hero-idle', seq('hero_idle', 4), 4);
  def('hero-run', seq('hero_run', 6), 12);
  def('hero-jump', [{ key: 'hero_jump' }], 1);
  def('hero-fall', [{ key: 'hero_fall' }], 1);
  def('hero-land', [{ key: 'hero_land' }], 1, 0);
  // Per-frame durations give the swing anticipation, impact and follow-through.
  def('hero-attack', [{ key: 'hero_attack_0', duration: 80 }, { key: 'hero_attack_1', duration: 90 }, { key: 'hero_attack_2', duration: 160 }], 10, 0);
  def('hero-cast', [{ key: 'hero_cast_0', duration: 90 }, { key: 'hero_cast_1', duration: 170 }], 10, 0);
  def('hero-hurt', [{ key: 'hero_hurt' }], 1, 0);
  def('hero-dash', [{ key: 'hero_dash' }], 1);
  def('hero-death', [{ key: 'hero_death_0', duration: 140 }, { key: 'hero_death_1', duration: 200 }, { key: 'hero_death_2', duration: 160 }, { key: 'hero_death_3', duration: 400 }], 6, 0);

  def('walker-walk', seq('walker_walk', 4), 6);
  def('walker-die', seq('walker_die', 3), 8, 0);
  def('wraith-float', seq('wraith_float', 2), 4);
  def('wraith-die', seq('wraith_die', 3), 8, 0);
  def('warden-idle', seq('warden_idle', 2), 2);
  def('warden-die', seq('warden_die', 4), 3, 0);

  def('knight-walk', seq('knight_walk', 2), 4);
  def('knight-die', seq('knight_die', 3), 8, 0);
  def('beast-walk', seq('beast_walk', 2), 3);
  def('beast-die', seq('beast_die', 3), 6, 0);
  def('king-idle', seq('king_idle', 2), 2);
  def('king-die', seq('king_die', 4), 2.5, 0);
  def('flame', seq('flame', 3), 12);
  def('firepatch', seq('firepatch', 2), 8);
  def('brazier', seq('brazier', 2), 6);

  def('coin-spin', seq('coin', 4), 8);
  def('fragment-glow', seq('fragment', 2), 2);
}
