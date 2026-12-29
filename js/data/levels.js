// Hand-authored level data. Positions are in tile columns/rows (16px tiles); a row is the
// tile row whose TOP edge the entity stands on, so {row: 15} means "standing on the ground".

const arc = (col, row, count, lift = 2) =>
  Array.from({ length: count }, (_, i) => [col + i, row - Math.round(Math.sin((i / Math.max(1, count - 1)) * Math.PI) * lift)]);

export const WORLDS = [
  { id: 1, name: 'FORGOTTEN FOREST', levels: ['1-1'], ready: true },
  { id: 2, name: 'THE BURNING DEPTHS', levels: ['2-1'], ready: true },
  { id: 3, name: 'THE HOLLOW CASTLE', levels: [], ready: false },
  { id: 4, name: 'THE END OF LIGHT', levels: [], ready: false },
];

export const LEVELS = {
  '1-1': {
    id: '1-1',
    world: 1,
    name: 'THE WITHERED PATH',
    music: 'forest',
    cols: 160,
    rows: 17,
    start: { col: 3, row: 15 },

    // Walkable ground. kind: 'earth' (mossy forest floor) or 'ruin' (old stonework).
    spans: [
      { from: 0, to: 31, top: 15, kind: 'earth' },
      { from: 35, to: 52, top: 15, kind: 'earth' },
      { from: 52, to: 56, top: 14, kind: 'ruin' },
      { from: 56, to: 66, top: 13, kind: 'ruin' },
      { from: 66, to: 70, top: 14, kind: 'ruin' },
      { from: 70, to: 72, top: 15, kind: 'earth' },
      { from: 88, to: 101, top: 15, kind: 'earth' },
      { from: 101, to: 111, top: 15, kind: 'ruin' },
      { from: 117, to: 128, top: 15, kind: 'ruin' },
      { from: 128, to: 160, top: 15, kind: 'ruin' },
    ],
    // Raised ledge for the lever, built from the same stone.
    blocks: [{ from: 92, to: 96, top: 12, bottom: 14, kind: 'ruin' }],
    // One-way plank platforms: [col, row, length]
    planks: [
      [46, 12, 3], [58, 11, 3], [62, 9, 3], [89, 13, 2],
      [135, 12, 4], [150, 12, 4], [32, 15, 1],
    ],
    // Solid columns used as ruined arches / arena walls: from row 0 down to `bottom`.
    walls: [
      { col: 100, bottom: 11, kind: 'dark' },
      { col: 128, bottom: 11, kind: 'dark' },
      { col: 159, bottom: 14, kind: 'dark' },
    ],
    // Platforms that exist only while the hero's light touches them: [col, row, length]
    hiddenPlatforms: [
      [10, 12, 2], [14, 10, 2], [18, 8, 2],
      [75, 14, 3], [80, 13, 3], [85, 14, 3],
    ],
    darkZones: [[72, 100]],
    spikes: [[26, 2], [38, 3], [66, 2], [96, 0]].filter(([, n]) => n > 0),

    tablets: [
      { col: 6, row: 15, text: 'THE SUN FELL SILENT AND THE ROAD FORGOT ITS WALKERS. A AND D MOVE. SPACE JUMPS. J STRIKES.' },
      { col: 15, row: 15, text: 'THE LIGHT REMEMBERS WHAT THE DARK HIDES. HOLD R NEAR A GLIMMER AND THE OLD STONE ANSWERS.' },
      { col: 49, row: 15, text: 'SOME SHADES FEAR NO BLADE. K HURLS LIGHT. Q BURSTS IT. F RAISES A WARD. EACH COSTS YOUR FLAME.' },
      { col: 123, row: 15, text: 'THE WARDEN KEPT THE LAST EMBER. WHEN THE SUN FELL, IT SWALLOWED THE LIGHT AND FORGOT ITS OATH.' },
    ],
    checkpoints: [
      { id: 'cp1', col: 40, row: 15 },
      { id: 'cp2', col: 89, row: 15 },
      { id: 'cp3', col: 121, row: 15 },
    ],
    lever: { col: 94, row: 12 },
    gate: { col: 100, row: 15 },          // bottom of the gate sits on this row
    dashSigil: { col: 107, row: 15 },

    coins: [
      ...arc(8, 14, 5, 1), ...arc(33, 12, 3, 1), ...arc(40, 14, 5, 2), [46, 11], [47, 11], [48, 11],
      ...arc(58, 12, 3, 0), [63, 8], [65, 8], ...arc(102, 14, 4, 1), ...arc(124, 14, 3, 1),
      [19, 7], [20, 7], [21, 7], [22, 7], [23, 7], [78, 11], [83, 11], [90, 12],
    ],
    fragments: [{ col: 63, row: 8 }, { col: 81, row: 10 }],
    hearts: [{ col: 56, row: 12 }, { col: 22, row: 6 }, { col: 119, row: 14 }],
    energyOrbs: [{ col: 73, row: 14 }, { col: 90, row: 14 }, { col: 99, row: 14 }, { col: 118, row: 14 }],

    walkers: [
      { col: 22, row: 15, range: 5 }, { col: 44, row: 15, range: 5 }, { col: 60, row: 13, range: 3 },
      { col: 94, row: 15, range: 4 }, { col: 105, row: 15, range: 3 }, { col: 123, row: 15, range: 3 },
    ],
    wraiths: [{ col: 55, row: 9 }, { col: 79, row: 8 }, { col: 97, row: 8 }, { col: 121, row: 8 }],

    mushrooms: [[20, 15], [21, 15], [30, 15], [53, 14], [72, 15], [73, 15], [74, 15], [88, 15], [89, 15], [112, 15], [117, 15], [118, 15]],
    pillars: [
      { col: 25, kind: 'tall', row: 15 }, { col: 43, kind: 'short', row: 15 }, { col: 54, kind: 'tall', row: 14 },
      { col: 68, kind: 'short', row: 14 }, { col: 91, kind: 'tall', row: 15 }, { col: 109, kind: 'short', row: 15 },
      { col: 119, kind: 'tall', row: 15 }, { col: 131, kind: 'tall', row: 15 }, { col: 157, kind: 'tall', row: 15 },
    ],

    arena: { from: 129, to: 159, triggerCol: 135, bossCol: 150, bossRow: 15, exitCol: 156 },
  },
  '2-1': {
    id: '2-1',
    world: 2,
    name: 'THE EMBER MINES',
    theme: 'depths',
    music: 'depths',
    boss: 'king',
    bossDefeated: 'THE FURNACE KING CRUMBLES',
    cols: 240,
    rows: 17,
    start: { col: 3, row: 15 },

    spans: [
      { from: 0, to: 29, top: 15, kind: 'earth' },
      { from: 54, to: 74, top: 15, kind: 'earth' },
      { from: 74, to: 80, top: 13, kind: 'ruin' },
      { from: 80, to: 86, top: 15, kind: 'earth' },
      { from: 95, to: 99, top: 15, kind: 'ruin' },
      { from: 107, to: 122, top: 15, kind: 'ruin' },
      { from: 137, to: 155, top: 15, kind: 'ruin' },
      { from: 166, to: 206, top: 15, kind: 'earth' },
      { from: 206, to: 240, top: 15, kind: 'ruin' },
    ],
    lava: [
      { from: 29, to: 54, top: 15 }, { from: 86, to: 95, top: 15 }, { from: 99, to: 107, top: 15 },
      { from: 122, to: 137, top: 15 }, { from: 155, to: 166, top: 15 },
    ],
    planks: [
      [31, 14, 3], [36, 13, 2], [51, 13, 3], [75, 11, 2], [79, 9, 2],
      [146, 12, 2], [150, 9, 2], [154, 6, 2], [158, 3, 3], [162, 6, 2], [165, 9, 2],
      [214, 12, 4], [230, 12, 4],
    ],
    walls: [{ col: 206, bottom: 11, kind: 'dark' }, { col: 239, bottom: 14, kind: 'dark' }],
    movers: [{ col: 42, row: 14, len: 3, axis: 'x', range: 8, speed: 0.8, phase: 0 }],
    crumbles: [{ col: 87, row: 14 }, { col: 91, row: 14 }, { col: 100, row: 13 }, { col: 104, row: 14 }],
    vents: [
      { col: 97, row: 15, offset: 0 }, { col: 110, row: 15, offset: 900 }, { col: 116, row: 15, offset: 1800 },
      { col: 146, row: 15, offset: 500 }, { col: 170, row: 15, offset: 0 }, { col: 181, row: 15, offset: 1200 },
    ],
    rush: { col: 119, row: 15, group: 'rush1', ms: 7000 },
    hiddenPlatforms: [
      { col: 123, row: 14, len: 3, group: 'rush1' }, { col: 128, row: 14, len: 3, group: 'rush1' }, { col: 133, row: 14, len: 3, group: 'rush1' },
      [185, 12, 2], [188, 10, 2], [191, 8, 2],
    ],
    darkZones: [[176, 205]],

    tablets: [
      { col: 6, row: 15, text: 'BENEATH THE FOREST THE MINERS DUG FOR FIRE, AND FOUND A KING WHO WOULD NOT SLEEP. LAVA TAKES THE CARELESS.' },
      { col: 59, row: 15, text: 'THE KNIGHTS KEPT THEIR OATH AFTER DEATH. THEIR SHIELDS TURN BLADE AND BOLT. PIERCE THEM WITH A PULSE, OR STRIKE FROM BEHIND WHEN THEY SWING.' },
      { col: 118, row: 15, text: 'PULL THE LEVER AND THE OLD BRIDGE WAKES FOR ONE BREATH. THEN IT SLEEPS AGAIN. RUN.' },
      { col: 141, row: 15, text: 'THE MINERS FOUND A WING OF LIGHT IN THE DEEP. TAKE IT, AND THE AIR ITSELF WILL HOLD YOU ONCE MORE.' },
      { col: 210, row: 15, text: 'THE KING WAS FORGED TO KEEP THE LIGHT CONTAINED. NOW ITS HEART BURNS WITH THE STOLEN SUN. LET IT TIRE, THEN STRIKE.' },
    ],
    checkpoints: [
      { id: 'cp1', col: 56, row: 15 }, { id: 'cp2', col: 108, row: 15 }, { id: 'cp3', col: 139, row: 15 }, { id: 'cp4', col: 174, row: 15 },
    ],
    dashSigil: { col: 8, row: 15 },
    wing: { col: 143, row: 15 },

    coins: [
      ...arc(5, 14, 6, 1), ...arc(20, 14, 5, 1), [32, 13], [33, 13], [37, 12], [38, 12], [44, 12], [46, 12], [52, 12], [53, 12],
      ...arc(58, 14, 6, 2), ...arc(66, 14, 5, 1), [88, 13], [92, 13], [96, 13], [101, 12], [105, 13], ...arc(110, 14, 5, 1),
      [124, 13], [129, 13], [134, 13], [147, 11], [151, 8], [155, 5], [163, 5], [166, 8], ...arc(168, 14, 5, 1),
      [186, 11], [189, 9], ...arc(212, 14, 4, 1), ...arc(220, 14, 4, 1),
    ],
    fragments: [{ col: 80, row: 8 }, { col: 159, row: 2 }, { col: 191, row: 7 }],
    hearts: [{ col: 75, row: 10 }, { col: 160, row: 2 }, { col: 186, row: 9 }],
    energyOrbs: [{ col: 28, row: 14 }, { col: 85, row: 14 }, { col: 108, row: 14 }, { col: 121, row: 14 }, { col: 153, row: 14 }, { col: 172, row: 14 }, { col: 204, row: 14 }],

    walkers: [
      { col: 18, row: 15, range: 5 }, { col: 62, row: 15, range: 3 }, { col: 82, row: 15, range: 2 }, { col: 146, row: 15, range: 3 },
      { col: 170, row: 15, range: 3 }, { col: 183, row: 15, range: 3 }, { col: 198, row: 15, range: 4 },
    ],
    knights: [{ col: 66, row: 15, range: 4 }, { col: 113, row: 15, range: 3 }, { col: 152, row: 15, range: 2 }, { col: 192, row: 15, range: 4 }],
    beasts: [{ col: 188, row: 15, range: 5 }],
    wraiths: [{ col: 44, row: 9 }, { col: 99, row: 8 }, { col: 129, row: 9 }, { col: 160, row: 7 }, { col: 187, row: 6 }, { col: 199, row: 8 }],

    decor: [
      ...[12, 24, 57, 72, 84, 110, 117, 140, 173, 184, 200, 212, 224].map((col) => ({ type: 'beam', col, row: 15 })),
      ...[15, 47, 70, 131, 150, 195, 216].map((col) => ({ type: 'stalag', col, row: 15 })),
      ...[8, 22, 36, 50, 64, 78, 92, 106, 120, 134, 148, 162, 176, 190, 204, 218, 232].map((col) => ({ type: 'hang', col })),
      ...[10, 22, 55, 108, 138, 174, 209, 219, 231].map((col) => ({ type: 'brazier', col, row: 15 })),
      { type: 'minecart', col: 64, row: 15 }, { type: 'minecart', col: 144, row: 15 },
      { type: 'rail', col: 58, row: 15, len: 12 }, { type: 'rail', col: 140, row: 15, len: 6 },
    ],

    arena: { from: 207, to: 239, triggerCol: 211, bossCol: 226, bossRow: 15, exitCol: 236 },
  },
};
