// Thin wrapper over localStorage. All reads are validated so a damaged save
// falls back to a fresh profile instead of crashing the game.

import { DEFAULT_SETTINGS, DEFAULT_BINDINGS, PLAYER } from '../config/constants.js';

const STORAGE_KEY = 'shadowbound.save.v1';
const SAVE_VERSION = 1;

function freshProgress() {
  return {
    maxHealth: PLAYER.maxHealth,
    coins: 0,
    fragments: 0,
    abilities: { doubleJump: false, dash: false },
    completedLevels: [],
    unlockedWorld: 1,
    collected: [],            // ids of one-off pickups already taken
    checkpoint: null,         // { levelId, x, y }
  };
}

const cloneBindings = (b) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, [...v]]));

function freshSave() {
  return { version: SAVE_VERSION, hasProgress: false, progress: freshProgress(), settings: { ...DEFAULT_SETTINGS, bindings: cloneBindings(DEFAULT_BINDINGS) } };
}

// Keep only bindings that look like real key or mouse codes; anything missing falls back to the default.
function sanitizeBindings(raw) {
  const out = cloneBindings(DEFAULT_BINDINGS);
  if (!raw || typeof raw !== 'object') return out;
  Object.keys(out).forEach((action) => {
    const slots = raw[action];
    if (!Array.isArray(slots)) return;
    out[action] = [0, 1].map((i) => (typeof slots[i] === 'string' && /^[A-Za-z0-9]{1,20}$/.test(slots[i]) ? slots[i] : null));
  });
  return out;
}

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

function sanitize(raw) {
  const base = freshSave();
  if (!raw || raw.version !== SAVE_VERSION || typeof raw.progress !== 'object' || !raw.progress) return base;
  const p = raw.progress;
  const out = base.progress;
  if (isNum(p.maxHealth)) out.maxHealth = Math.min(PLAYER.maxHealthCap, Math.max(PLAYER.maxHealth, p.maxHealth));
  if (isNum(p.coins)) out.coins = Math.max(0, Math.floor(p.coins));
  if (isNum(p.fragments)) out.fragments = Math.max(0, Math.floor(p.fragments));
  if (p.abilities) {
    out.abilities.doubleJump = p.abilities.doubleJump === true;
    out.abilities.dash = p.abilities.dash === true;
  }
  if (Array.isArray(p.completedLevels)) out.completedLevels = p.completedLevels.filter((s) => typeof s === 'string');
  if (isNum(p.unlockedWorld)) out.unlockedWorld = Math.min(4, Math.max(1, Math.floor(p.unlockedWorld)));
  if (Array.isArray(p.collected)) out.collected = p.collected.filter((s) => typeof s === 'string');
  const c = p.checkpoint;
  if (c && typeof c.levelId === 'string' && isNum(c.x) && isNum(c.y)) out.checkpoint = { levelId: c.levelId, x: c.x, y: c.y };
  base.hasProgress = raw.hasProgress === true;
  const s = raw.settings || {};
  ['master', 'music', 'sfx'].forEach((k) => { if (isNum(s[k])) base.settings[k] = Math.min(1, Math.max(0, s[k])); });
  base.settings.muted = s.muted === true;
  base.settings.bindings = sanitizeBindings(s.bindings);
  return base;
}

class SaveManager {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      const text = window.localStorage.getItem(STORAGE_KEY);
      if (!text) return freshSave();
      return sanitize(JSON.parse(text));
    } catch (err) {
      console.warn('[SaveManager] Save data unreadable, starting fresh:', err);
      return freshSave();
    }
  }

  persist() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      return true;
    } catch (err) {
      console.warn('[SaveManager] Could not write save (storage blocked or full):', err);
      return false;
    }
  }

  get progress() { return this.data.progress; }
  get settings() { return this.data.settings; }
  get hasProgress() { return this.data.hasProgress; }

  startNewGame() {
    const settings = this.data.settings; // settings survive a new adventure
    this.data = freshSave();
    this.data.settings = settings;
    this.data.hasProgress = true;
    this.persist();
  }

  commit(progressPatch) {
    Object.assign(this.data.progress, progressPatch);
    this.data.hasProgress = true;
    this.persist();
  }

  saveSettings() { this.persist(); }
}

export const saveManager = new SaveManager();
