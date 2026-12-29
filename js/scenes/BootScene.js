import { buildAllTextures } from '../systems/TextureFactory.js';
import { audio } from '../systems/AudioManager.js';
import { saveManager } from '../systems/SaveManager.js';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  create() {
    buildAllTextures(this);
    // Tile frames let menus place individual ground tiles from the same strip the tilemap uses.
    const tiles = this.textures.get('tiles');
    for (let i = 0; i < 6; i++) tiles.add(`t${i}`, 0, i * 16, 0, 16, 16);
    audio.init(this.sound);
    audio.applySettings();
    saveManager.load();
    this.scene.start('Menu');
  }
}
