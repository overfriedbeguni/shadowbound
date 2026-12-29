// Per-world look: textures, darkness tint, ambient particles and audio.

export const THEMES = {
  forest: {
    tiles: 'tiles',
    bg: { sky: 'bg_sky', far: 'bg_far', mid: 'bg_mid', near: 'bg_near', fog: 'fog' },
    darkColor: 0x07050e, darkBase: 0.36, darkZone: 0.74,
    music: 'forest', bossMusic: 'boss', ambient: 'forest',
    motes: { tint: [0x6fe7f2, 0xe3b04b, 0x5d7f5c], speedY: { min: -9, max: -2 }, frequency: 420 },
  },
  depths: {
    tiles: 'tiles_d',
    tablet: 'tablet_d',
    bg: { sky: 'd_sky', far: 'd_far', mid: 'd_mid', near: 'd_near', fog: 'd_fog' },
    darkColor: 0x0c0407, darkBase: 0.4, darkZone: 0.78,
    music: 'depths', bossMusic: 'furnace', ambient: 'depths',
    motes: { tint: [0xe2562a, 0xffb04a, 0xc4622d], speedY: { min: -26, max: -8 }, frequency: 150, scale: 0.7 },
  },
};
