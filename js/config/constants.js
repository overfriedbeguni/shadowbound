// Gameplay tuning lives here so balance changes never require hunting through entity code.

export const VIEW = { width: 480, height: 270 };
export const TILE = 16;
export const GRAVITY = 720;

// Colour palette shared by every generated asset. Light comes from the upper left.
export const COL = {
  void: '#05040a',
  ink: '#0b0812',
  night: '#120f22',
  plum: '#1d1631',
  plumLight: '#2d2347',
  indigo: '#1a2038',
  stoneDark: '#26242f',
  stone: '#3b3846',
  stoneLight: '#57536a',
  moss: '#3d5a45',
  mossLight: '#5d7f5c',
  mossDark: '#27392f',
  bark: '#2a2229',
  cyan: '#6fe7f2',
  cyanDim: '#2b8f9c',
  gold: '#e3b04b',
  goldLight: '#f6d98a',
  ember: '#c4622d',
  blood: '#8f2b3a',
  bone: '#c9c3b2',
  fog: '#4a5470',
};

export const PLAYER = {
  maxHealth: 10,            // health is counted in half hearts
  maxHealthCap: 14,
  runSpeed: 112,
  accel: 950,
  friction: 1250,
  turnBoost: 1.7,
  jumpVelocity: -262,
  jumpCut: 0.42,            // vertical velocity multiplier when jump is released early
  fallGravityBoost: 380,    // extra gravity while falling keeps jumps snappy
  maxFall: 420,
  coyoteMs: 90,
  jumpBufferMs: 110,
  dashSpeed: 270,
  dashMs: 150,
  dashCooldownMs: 520,
  dashCost: 8,
  swordWindupMs: 70,
  swordActiveMs: 110,
  swordRecoverMs: 150,
  swordDamage: 1,
  swordReach: 26,
  boltCooldownMs: 460,
  boltCost: 12,
  boltSpeed: 230,
  boltDamage: 1,
  pulseCost: 35,
  pulseRadius: 76,
  pulseDamage: 2,
  pulseCooldownMs: 900,
  shieldCost: 20,
  shieldMs: 2600,
  revealDrainPerSec: 13,
  revealRadius: 84,
  invulnerableMs: 950,
  hurtStunMs: 230,
  knockbackX: 150,
  knockbackY: -120,
  baseEnergy: 100,
  energyPerFragment: 15,
  energyRegenPerSec: 7,
  energyRegenDelayMs: 700,
  coinsPerHeart: 20,
};

export const ENEMY = {
  walker: { hp: 3, patrolSpeed: 28, chaseSpeed: 62, sight: 110, windupMs: 380, strikeMs: 140, recoverMs: 520, damage: 2, reach: 26 },
  wraith: { hp: 2, hoverSpeed: 38, diveSpeed: 190, telegraphMs: 520, diveMs: 520, recoverMs: 900, damage: 2, sight: 150 },
  empowerSpeedMul: 1.35,
  empowerDamageBonus: 1,
  empowerSuppressMs: 8000,
};

export const BOSS = {
  hp: 16,
  slamTelegraphMs: 800,
  chargeTelegraphMs: 750,
  chargeSpeed: 230,
  stunMs: 1700,
  recoverMs: 600,
  waveSpeed: 120,
  phase2At: 0.5,
  damage: 3,
};

export const DEFAULT_SETTINGS = { master: 0.8, music: 0.6, sfx: 0.8, muted: false };

// Every action can have two bindings. Values are KeyboardEvent.code strings, or "Mouse0/1/2" for the mouse buttons.
export const DEFAULT_BINDINGS = {
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  jump: ['Space', 'ArrowUp'],
  sword: ['KeyJ', 'Mouse0'],
  bolt: ['KeyK', 'Mouse2'],
  pulse: ['KeyQ', null],
  shield: ['KeyF', null],
  reveal: ['KeyR', null],
  dash: ['ShiftLeft', null],
  interact: ['KeyE', null],
  pause: ['Escape', null],
};

// World 2 enemies and boss.
export const EMBER = {
  knight: { hp: 7, patrolSpeed: 22, chaseSpeed: 38, sight: 130, windupMs: 620, strikeMs: 160, recoverMs: 950, damage: 3, reach: 34 },
  brute: { hp: 12, patrolSpeed: 16, chaseSpeed: 30, sight: 150, windupMs: 760, recoverMs: 1100, damage: 3, quakeRadius: 46, waveSpeed: 95 },
  lavaDamage: 3,
  ventDamage: 3,
  crumbleDelayMs: 450,
  crumbleRespawnMs: 3400,
};

export const KING = {
  hp: 28,
  eruptTelegraphMs: 1000,
  sweepTelegraphMs: 850,
  boulderTelegraphMs: 700,
  eruptRecoverMs: 1500,
  sweepRecoverMs: 1400,
  phase2At: 0.5,
  damage: 3,
};
