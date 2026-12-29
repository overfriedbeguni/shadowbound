// Rebindable input. Reads raw DOM events so any key or mouse button can drive any action,
// and keeps its own edge/held state so Player code just asks held('jump') / pressed('sword').

import { DEFAULT_BINDINGS } from '../config/constants.js';
import { saveManager } from './SaveManager.js';

export const ACTIONS = [
  { id: 'left', label: 'MOVE LEFT' },
  { id: 'right', label: 'MOVE RIGHT' },
  { id: 'jump', label: 'JUMP' },
  { id: 'sword', label: 'SWORD' },
  { id: 'bolt', label: 'LIGHT BOLT' },
  { id: 'pulse', label: 'LIGHT PULSE' },
  { id: 'shield', label: 'LIGHT SHIELD' },
  { id: 'reveal', label: 'REVEAL (HOLD)' },
  { id: 'dash', label: 'LIGHT DASH' },
  { id: 'interact', label: 'INTERACT' },
  { id: 'pause', label: 'PAUSE' },
];

const BLOCKED_DEFAULTS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab']);
const EDGE_WINDOW_MS = 160;

const NAMES = {
  Space: 'SPACE', Enter: 'ENTER', Tab: 'TAB', Backspace: 'BACKSPACE', Escape: 'ESC', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT',
  ArrowUp: 'UP', ArrowDown: 'DOWN', ShiftLeft: 'L-SHIFT', ShiftRight: 'R-SHIFT', ControlLeft: 'L-CTRL', ControlRight: 'R-CTRL',
  AltLeft: 'L-ALT', AltRight: 'R-ALT', Mouse0: 'LEFT CLICK', Mouse1: 'MIDDLE CLICK', Mouse2: 'RIGHT CLICK', Mouse3: 'MOUSE 4', Mouse4: 'MOUSE 5',
  Semicolon: ';', Comma: ',', Period: '.', Slash: '/', Quote: "'", BracketLeft: '(', BracketRight: ')', Minus: '-', Equal: '+', Backquote: '`',
};

class InputManager {
  constructor() {
    this.down = new Set();
    this.edges = new Map();       // code -> time of the latest press
    this.source = {};             // action -> 'mouse' | 'key' (what triggered the latest press)
    this.captureCb = null;
    this.armedAt = 0;
    this.attached = false;
  }

  attach(game) {
    if (this.attached) return;
    this.attached = true;
    const canvas = game.canvas;
    window.addEventListener('keydown', (e) => this.onDown(e.code, e));
    window.addEventListener('keyup', (e) => this.onUp(e.code));
    canvas.addEventListener('mousedown', (e) => this.onDown(`Mouse${e.button}`, e));
    window.addEventListener('mouseup', (e) => this.onUp(`Mouse${e.button}`));
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('blur', () => this.down.clear());
  }

  get bindings() { return saveManager.settings.bindings; }

  onDown(code, event) {
    if (this.captureCb) {
      if (performance.now() - this.armedAt < 150) return;
      event.preventDefault();
      if (event.repeat) return;
      const cb = this.captureCb;
      this.captureCb = null;
      cb(code);
      return;
    }
    if (BLOCKED_DEFAULTS.has(code) && event.target && (event.target === document.body || event.target.tagName === 'CANVAS')) event.preventDefault();
    if (code.startsWith('Mouse')) event.preventDefault();
    if (!this.down.has(code)) this.edges.set(code, performance.now());
    this.down.add(code);
  }

  onUp(code) { this.down.delete(code); }

  held(action) {
    return this.bindings[action].some((c) => c && this.down.has(c));
  }

  // True once per physical press (within a short window so a frame hiccup never eats an input).
  pressed(action) {
    const now = performance.now();
    for (const code of this.bindings[action]) {
      if (!code) continue;
      const at = this.edges.get(code);
      if (at !== undefined) {
        this.edges.delete(code);
        if (now - at < EDGE_WINDOW_MS) {
          this.source[action] = code.startsWith('Mouse') ? 'mouse' : 'key';
          return true;
        }
      }
    }
    return false;
  }

  // Same as pressed() but for one raw code (used for the Escape fallback that always pauses).
  pressedCode(code) {
    const at = this.edges.get(code);
    if (at === undefined) return false;
    this.edges.delete(code);
    return performance.now() - at < EDGE_WINDOW_MS;
  }

  lastSource(action) { return this.source[action] || 'key'; }

  // Rebinding: the next key or mouse button pressed is passed to callback (Escape cancels with null).
  capture(callback) {
    this.armedAt = performance.now();
    this.captureCb = (code) => callback(code === 'Escape' ? null : code);
  }

  clearEdges() { this.edges.clear(); }

  cancelCapture() { this.captureCb = null; }

  // Returns the action that previously used this code (it loses the binding), or null.
  assign(action, slot, code) {
    let displaced = null;
    Object.entries(this.bindings).forEach(([id, slots]) => {
      slots.forEach((c, i) => {
        if (c === code && !(id === action && i === slot)) { slots[i] = null; displaced = id; }
      });
    });
    this.bindings[action][slot] = code;
    saveManager.saveSettings();
    return displaced;
  }

  clear(action, slot) {
    this.bindings[action][slot] = null;
    saveManager.saveSettings();
  }

  reset() {
    Object.entries(DEFAULT_BINDINGS).forEach(([id, slots]) => { this.bindings[id] = [...slots]; });
    saveManager.saveSettings();
  }

  nameOf(code) {
    if (!code) return '-';
    if (NAMES[code]) return NAMES[code];
    if (code.startsWith('Key')) return code.slice(3);
    if (code.startsWith('Digit')) return code.slice(5);
    if (code.startsWith('Numpad')) return `NUM ${code.slice(6).toUpperCase()}`;
    return code.toUpperCase();
  }

  // Short text for HUD hints: the first binding that exists.
  hint(action) {
    const code = this.bindings[action].find(Boolean);
    const name = this.nameOf(code);
    return name.replace('L-SHIFT', 'SH').replace('R-SHIFT', 'SH').replace('LEFT CLICK', 'LMB').replace('RIGHT CLICK', 'RMB').replace('MIDDLE CLICK', 'MMB');
  }
}

export const inputManager = new InputManager();
