import { audio } from '../systems/AudioManager.js';

// A visible back arrow in the top-left corner of menu screens.
export function addBackButton(scene, onClick) {
  const box = scene.add.rectangle(6, 6, 54, 18, 0x07050e, 0.75).setOrigin(0).setStrokeStyle(1, 0x57536a).setDepth(150);
  const label = scene.add.bitmapText(33, 15, 'pixel', '< BACK').setOrigin(0.5).setTint(0xd9d3e6).setDepth(151);
  box.setInteractive({ useHandCursor: true });
  box.on('pointerdown', () => { audio.sfx('select'); onClick(); });
  box.on('pointerover', () => label.setTint(0xf6d98a));
  box.on('pointerout', () => label.setTint(0xd9d3e6));
  return { box, label };
}
