// Hand-authored level data. Positions are in tile columns/rows (16px tiles); a row is the
// tile row whose TOP edge the entity stands on, so {row: 15} means "standing on the ground".

const arc = (col, row, count, lift = 2) =>
  Array.from({ length: count }, (_, i) => [col + i, row - Math.round(Math.sin((i / Math.max(1, count - 1)) * Math.PI) * lift)]);

export const WORLDS = [
  { id: 1, name: 'FORGOTTEN FOREST', levels: ['1-1'], ready: true },
  { id: 2, name: 'THE BURNING DEPTHS', levels: [], ready: false },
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
};
