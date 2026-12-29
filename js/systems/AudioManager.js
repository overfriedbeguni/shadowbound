// All audio is synthesised with the Web Audio context Phaser already owns, so the
// project ships with no audio files and no licensing questions. Sounds are short
// oscillator/noise recipes; music is a small generative scheduler per track.

import { saveManager } from './SaveManager.js';

const SCALES = {
  forest: { root: 73.42, steps: [0, 3, 5, 7, 10, 12, 15, 17], bpm: 66 },   // D minor pentatonic-ish, sparse
  menu: { root: 65.41, steps: [0, 3, 7, 10, 12, 15], bpm: 52 },
  boss: { root: 55, steps: [0, 1, 5, 7, 8, 12], bpm: 138 },
  depths: { root: 49, steps: [0, 1, 3, 5, 7, 8, 10, 12], bpm: 56 },
  furnace: { root: 46.25, steps: [0, 1, 5, 6, 8, 12], bpm: 150 },
};

const midiRatio = (semi) => 2 ** (semi / 12);

class AudioManager {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.track = null;
    this.timers = [];
    this.ambient = null;
  }

  init(soundManager) {
    if (this.ctx) return;
    const ctx = soundManager.context;
    if (!ctx) {
      console.warn('[AudioManager] Web Audio unavailable; the game will run silently.');
      return;
    }
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.musicGain = ctx.createGain();
    this.sfxGain = ctx.createGain();
    this.musicGain.connect(this.master);
    this.sfxGain.connect(this.master);
    this.master.connect(ctx.destination);

    // A single feedback delay gives the bells their sense of space.
    this.delay = ctx.createDelay(1);
    this.delay.delayTime.value = 0.42;
    const fb = ctx.createGain();
    fb.gain.value = 0.38;
    const wet = ctx.createGain();
    wet.gain.value = 0.5;
    this.delay.connect(fb).connect(this.delay);
    this.delay.connect(wet).connect(this.musicGain);

    const len = ctx.sampleRate;
    this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    this.enabled = true;
    this.applySettings();
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch((e) => console.warn('[AudioManager] resume failed', e));
  }

  applySettings() {
    if (!this.enabled) return;
    const s = saveManager.settings;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(s.muted ? 0 : s.master, t, 0.02);
    this.musicGain.gain.setTargetAtTime(s.music * 0.55, t, 0.02);
    this.sfxGain.gain.setTargetAtTime(s.sfx * 0.7, t, 0.02);
  }

  // ---- primitives -------------------------------------------------------

  tone({ type = 'sine', f0, f1 = f0, dur = 0.15, gain = 0.2, delay = 0, attack = 0.004, dest = null, send = false }) {
    if (!this.enabled) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(dest || this.sfxGain);
    if (send) g.connect(this.delay);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise({ dur = 0.12, type = 'bandpass', f0 = 1200, f1 = f0, q = 1, gain = 0.2, delay = 0 }) {
    if (!this.enabled) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) filter.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(this.sfxGain);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  // ---- sound effects ----------------------------------------------------

  sfx(name) {
    if (!this.enabled) return;
    const fx = this.recipes[name];
    if (fx) fx.call(this);
  }

  get recipes() {
    return {
      jump() { this.tone({ type: 'square', f0: 220, f1: 420, dur: 0.12, gain: 0.07 }); },
      land() { this.noise({ type: 'lowpass', f0: 500, f1: 120, dur: 0.1, gain: 0.25 }); },
      sword() { this.noise({ f0: 900, f1: 3200, q: 2, dur: 0.14, gain: 0.22 }); this.tone({ type: 'sawtooth', f0: 300, f1: 150, dur: 0.1, gain: 0.04 }); },
      hit() { this.noise({ type: 'lowpass', f0: 900, f1: 200, dur: 0.12, gain: 0.35 }); this.tone({ f0: 150, f1: 55, dur: 0.14, gain: 0.3 }); },
      clink() { this.tone({ type: 'triangle', f0: 1700, f1: 1500, dur: 0.12, gain: 0.12 }); this.tone({ type: 'triangle', f0: 2400, dur: 0.08, gain: 0.07 }); },
      enemyDie() { this.noise({ type: 'lowpass', f0: 1200, f1: 80, dur: 0.45, gain: 0.3 }); this.tone({ type: 'sawtooth', f0: 180, f1: 40, dur: 0.4, gain: 0.12 }); },
      hurt() { this.tone({ type: 'sawtooth', f0: 330, f1: 90, dur: 0.28, gain: 0.16 }); this.noise({ type: 'lowpass', f0: 800, dur: 0.15, gain: 0.2 }); },
      dash() { this.noise({ type: 'highpass', f0: 800, f1: 3500, dur: 0.16, gain: 0.18 }); },
      coin() { this.tone({ type: 'square', f0: 988, dur: 0.06, gain: 0.06 }); this.tone({ type: 'square', f0: 1319, dur: 0.12, gain: 0.06, delay: 0.06 }); },
      heart() { [523, 659, 784].forEach((f, i) => this.tone({ f0: f, dur: 0.25, gain: 0.1, delay: i * 0.07 })); },
      fragment() { [392, 494, 587, 784, 988].forEach((f, i) => this.tone({ type: 'triangle', f0: f, dur: 0.6, gain: 0.12, delay: i * 0.09 })); },
      energy() { this.tone({ f0: 440, f1: 880, dur: 0.25, gain: 0.1 }); },
      unlock() { [294, 370, 440, 587, 740, 880].forEach((f, i) => this.tone({ type: 'triangle', f0: f, dur: 0.9, gain: 0.1, delay: i * 0.11 })); },
      pulse() { this.tone({ f0: 900, f1: 90, dur: 0.5, gain: 0.25 }); this.noise({ type: 'lowpass', f0: 2000, f1: 200, dur: 0.4, gain: 0.15 }); },
      bolt() { this.tone({ type: 'sawtooth', f0: 1100, f1: 500, dur: 0.16, gain: 0.07 }); this.tone({ f0: 1650, f1: 820, dur: 0.14, gain: 0.06 }); },
      shield() { this.tone({ f0: 330, f1: 440, dur: 0.4, gain: 0.14 }); this.tone({ f0: 495, f1: 660, dur: 0.4, gain: 0.08 }); },
      reveal() { this.tone({ type: 'triangle', f0: 600, f1: 1200, dur: 0.18, gain: 0.07 }); },
      deny() { this.tone({ type: 'square', f0: 140, f1: 110, dur: 0.12, gain: 0.07 }); },
      checkpoint() { [262, 330, 392, 523].forEach((f, i) => this.tone({ type: 'triangle', f0: f, dur: 1.1, gain: 0.1, delay: i * 0.06 })); },
      lever() { this.noise({ type: 'lowpass', f0: 400, dur: 0.2, gain: 0.3 }); this.tone({ type: 'square', f0: 90, f1: 70, dur: 0.15, gain: 0.1 }); },
      gate() { this.noise({ type: 'lowpass', f0: 300, f1: 150, dur: 1.1, gain: 0.25 }); this.tone({ type: 'sawtooth', f0: 50, f1: 40, dur: 1.1, gain: 0.12 }); },
      warn() { this.tone({ type: 'sawtooth', f0: 110, f1: 220, dur: 0.6, gain: 0.1 }); },
      roar() { this.tone({ type: 'sawtooth', f0: 90, f1: 38, dur: 0.9, gain: 0.25 }); this.noise({ type: 'lowpass', f0: 700, f1: 100, dur: 0.9, gain: 0.25 }); },
      slam() { this.noise({ type: 'lowpass', f0: 600, f1: 60, dur: 0.5, gain: 0.5 }); this.tone({ f0: 90, f1: 30, dur: 0.5, gain: 0.5 }); },
      death() { this.tone({ type: 'sawtooth', f0: 260, f1: 30, dur: 1.2, gain: 0.18 }); },
      move() { this.tone({ type: 'square', f0: 330, dur: 0.04, gain: 0.04 }); },
      select() { this.tone({ type: 'square', f0: 440, dur: 0.05, gain: 0.05 }); this.tone({ type: 'square', f0: 660, dur: 0.1, gain: 0.05, delay: 0.05 }); },
      lava() { this.noise({ type: 'highpass', f0: 1500, f1: 5000, dur: 0.45, gain: 0.3 }); this.tone({ type: 'sawtooth', f0: 200, f1: 50, dur: 0.4, gain: 0.15 }); },
      vent() { this.noise({ type: 'bandpass', f0: 600, f1: 2400, q: 0.6, dur: 0.7, gain: 0.3 }); this.tone({ type: 'sawtooth', f0: 70, f1: 110, dur: 0.6, gain: 0.1 }); },
      crumble() { this.noise({ type: 'lowpass', f0: 700, f1: 120, dur: 0.5, gain: 0.35 }); },
      tablet() { this.tone({ type: 'triangle', f0: 196, dur: 0.8, gain: 0.1, send: true }); },
    };
  }

  // ---- music ------------------------------------------------------------

  playMusic(name) {
    if (!this.enabled || this.track === name) return;
    this.stopMusic();
    const def = SCALES[name];
    if (!def) return;
    this.track = name;
    const ctx = this.ctx;
    const bus = ctx.createGain();
    bus.gain.value = 0.0001;
    bus.gain.setTargetAtTime(1, ctx.currentTime, 0.6);
    bus.connect(this.musicGain);

    // Drone pad: two detuned saws through a slowly breathing low-pass.
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = (name === 'boss' || name === 'furnace') ? 420 : name === 'depths' ? 200 : 260;
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.07;
    lfoGain.gain.value = 110;
    lfo.connect(lfoGain).connect(filter.frequency);
    const padGain = ctx.createGain();
    padGain.gain.value = (name === 'boss' || name === 'furnace') ? 0.16 : 0.12;
    const oscs = [0, 7].map((semi, i) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = def.root * midiRatio(semi);
      o.detune.value = i === 0 ? -6 : 7;
      o.connect(filter);
      o.start();
      return o;
    });
    filter.connect(padGain).connect(bus);
    lfo.start();

    const state = { bus, nodes: [...oscs, lfo], step: 0, next: ctx.currentTime + 0.1, def, name };
    this.music = state;
    const interval = window.setInterval(() => this.scheduleMusic(state), 100);
    this.timers.push(interval);
    state.interval = interval;
  }

  scheduleMusic(state) {
    const { def, name } = state;
    const stepDur = 60 / def.bpm / 2;
    while (state.next < this.ctx.currentTime + 0.35) {
      const t = state.next - this.ctx.currentTime;
      const s = state.step;
      if (name === 'boss' || name === 'furnace') {
        if (s % 4 === 0) this.tone({ f0: 110, f1: 38, dur: 0.22, gain: 0.5, delay: t, dest: state.bus });
        if (s % 2 === 1) this.noise({ type: 'highpass', f0: 6000, dur: 0.04, gain: 0.05, delay: t });
        const bassSemi = [0, 0, 1, 0, 5, 0, 7, 8][s % 8];
        this.tone({ type: 'sawtooth', f0: def.root * midiRatio(bassSemi), dur: stepDur * 0.9, gain: 0.07, delay: t, dest: state.bus });
        if (s % 8 === 6) this.tone({ type: 'triangle', f0: def.root * 8 * midiRatio(def.steps[(s / 2) % def.steps.length | 0]), dur: 0.5, gain: 0.07, delay: t, dest: state.bus, send: true });
      } else if (Math.random() < (name === 'menu' ? 0.28 : 0.2)) {
        const semi = def.steps[Math.floor(Math.random() * def.steps.length)];
        this.tone({ type: 'triangle', f0: def.root * 4 * midiRatio(semi), dur: 2.4, gain: 0.07, delay: t, dest: state.bus, send: true, attack: 0.01 });
      }
      state.step += 1;
      state.next += stepDur;
    }
  }

  stopMusic() {
    if (!this.music) return;
    const { bus, nodes, interval } = this.music;
    window.clearInterval(interval);
    this.timers = this.timers.filter((t) => t !== interval);
    const t = this.ctx.currentTime;
    bus.gain.setTargetAtTime(0.0001, t, 0.3);
    nodes.forEach((n) => { try { n.stop(t + 1.5); } catch (e) { /* node already stopped */ } });
    this.music = null;
    this.track = null;
  }

  // ---- ambience ---------------------------------------------------------

  startAmbient(kind = 'forest') {
    if (!this.enabled || this.ambient) return;
    const deep = kind === 'depths';
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = deep ? 'lowpass' : 'bandpass';
    filter.frequency.value = deep ? 150 : 380;
    filter.Q.value = 0.8;
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.11;
    lfoGain.gain.value = 0.035;
    const g = ctx.createGain();
    g.gain.value = deep ? 0.1 : 0.05;
    lfo.connect(lfoGain).connect(g.gain);
    src.connect(filter).connect(g).connect(this.musicGain);
    src.start();
    lfo.start();
    // Forest: occasional drips. Depths: crackling embers and the odd deep groan of rock.
    const drip = window.setInterval(() => {
      if (deep) {
        if (Math.random() < 0.7) this.noise({ type: 'highpass', f0: 3000, dur: 0.03, gain: 0.05 });
        if (Math.random() < 0.06) this.tone({ f0: 62, f1: 38, dur: 1.4, gain: 0.07, dest: this.musicGain });
      } else if (Math.random() < 0.35) this.tone({ f0: 1800 + Math.random() * 900, f1: 1100, dur: 0.12, gain: 0.04, dest: this.musicGain, send: true });
    }, deep ? 500 : 2600);
    this.ambient = { src, lfo, g, drip };
  }

  stopAmbient() {
    if (!this.ambient) return;
    const { src, lfo, drip } = this.ambient;
    window.clearInterval(drip);
    try { src.stop(); lfo.stop(); } catch (e) { /* already stopped */ }
    this.ambient = null;
  }
}

export const audio = new AudioManager();
