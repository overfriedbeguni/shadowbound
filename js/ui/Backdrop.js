// The slowly drifting forest panorama used behind menus, so every screen feels like the same world.

import { VIEW } from '../config/constants.js';

export class Backdrop {
  constructor(scene, { dim = 0 } = {}) {
    this.scene = scene;
    scene.add.image(0, 0, 'bg_sky').setOrigin(0).setDepth(-20);
    this.layers = [['bg_far', 6, -19], ['bg_mid', 14, -18], ['bg_near', 26, -16]].map(([key, speed, depth]) => ({
      speed, sprite: scene.add.tileSprite(0, 0, VIEW.width, VIEW.height, key).setOrigin(0).setDepth(depth),
    }));
    this.fog = scene.add.tileSprite(0, 150, VIEW.width, 100, 'fog').setOrigin(0).setDepth(-14);
    this.fogFront = scene.add.tileSprite(0, 190, VIEW.width, 100, 'fog').setOrigin(0).setDepth(30).setAlpha(0.6);
    if (dim > 0) scene.add.rectangle(0, 0, VIEW.width, VIEW.height, 0x05040a, dim).setOrigin(0).setDepth(31);
  }

  update(time) {
    this.layers.forEach(({ sprite, speed }) => { sprite.tilePositionX = (time / 1000) * speed; });
    this.fog.tilePositionX = time * 0.01;
    this.fogFront.tilePositionX = time * 0.025;
  }
}
