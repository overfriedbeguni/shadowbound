// Shared particle emitters. Bursts are short and purposeful; ambient motes are sparse.

export class Effects {
  constructor(scene, motes = {}) {
    this.scene = scene;
    this.emitters = {};
    const make = (name, cfg) => {
      const e = scene.add.particles(0, 0, 'px', { emitting: false, ...cfg });
      e.setDepth(45);
      this.emitters[name] = e;
    };
    make('dust', { lifespan: { min: 200, max: 380 }, speed: { min: 10, max: 45 }, angle: { min: 200, max: 340 }, scale: { start: 1, end: 0 }, alpha: { start: 0.7, end: 0 }, tint: 0x8b8aa0, gravityY: -20 });
    make('spark', { lifespan: { min: 150, max: 360 }, speed: { min: 40, max: 140 }, angle: { min: 0, max: 360 }, scale: { start: 1.2, end: 0 }, tint: [0x6fe7f2, 0xd9fbff], gravityY: 140 });
    make('shade', { lifespan: { min: 350, max: 850 }, speed: { min: 20, max: 95 }, angle: { min: 0, max: 360 }, scale: { start: 1.7, end: 0 }, alpha: { start: 1, end: 0 }, tint: [0x2a2140, 0x1d1631, 0xe3b04b], gravityY: -35 });
    make('gold', { lifespan: { min: 250, max: 500 }, speed: { min: 30, max: 100 }, angle: { min: 200, max: 340 }, scale: { start: 1, end: 0 }, tint: [0xe3b04b, 0xf6d98a], gravityY: 220 });
    make('ember', { lifespan: { min: 500, max: 900 }, speed: { min: 10, max: 45 }, angle: { min: 240, max: 300 }, scale: { start: 1, end: 0 }, tint: [0xc4622d, 0xe3b04b], gravityY: -30 });

    // Drifting motes, pinned to the screen so the cost stays constant wherever the camera is.
    this.motes = scene.add.particles(0, 0, 'px', {
      x: { min: 0, max: 480 }, y: { min: 40, max: 270 }, lifespan: 7000, frequency: motes.frequency || 420,
      speedX: { min: -8, max: 6 }, speedY: motes.speedY || { min: -9, max: -2 }, scale: { start: motes.scale || 1, end: 0 },
      alpha: { start: 0.55, end: 0 }, tint: motes.tint || [0x6fe7f2, 0xe3b04b, 0x5d7f5c],
    });
    this.motes.setScrollFactor(0).setDepth(26);
  }

  burst(name, x, y, count = 8) {
    this.emitters[name].explode(count, x, y);
  }
}
