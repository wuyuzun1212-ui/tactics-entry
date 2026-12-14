// SHOVE THE SHELTER — unit tables, three hand-designed courtyards, and
// their three mirrored Remix courtyards (six in all).
// Cover you can push — but pushing it away leaves you exposed.
'use strict';

const COLS = 10, ROWS = 7;

const TYPES = {
  // ---- your four defenders ----
  mason: {
    side: 'player', label: 'Mason', hp: 12, move: 3, range: 1, dmg: 3,
    shove: 3, crush: 4, tunic: '#c96f2e', trim: '#7a3d14', hat: 'cap',
    ability: 'SHOVE 3 · crush 4 + pin. The block is her weapon.',
  },
  thrower: {
    side: 'player', label: 'Tilethrower', hp: 9, move: 3, range: 3, dmg: 3,
    shove: 1, crush: 2, tunic: '#1f7a72', trim: '#0f4a44', hat: 'hood',
    ability: 'Range 3. +2 dmg vs PINNED enemies. Cover blocks her tiles.',
  },
  courier: {
    side: 'player', label: 'Courier', hp: 10, move: 5, range: 1, dmg: 2,
    shove: 1, crush: 2, tunic: '#d9a521', trim: '#8a6410', hat: 'band',
    ability: 'Move 5, and may move 2 more AFTER acting. Never stands still.',
  },
  warden: {
    side: 'player', label: 'Warden', hp: 14, move: 2, range: 1, dmg: 4,
    shove: 1, crush: 3, tunic: '#37547e', trim: '#1d3050', hat: 'helm',
    ability: 'GUARD: adjacent allies take −1 damage.',
  },
  // ---- the four raider kinds ----
  raider: {
    side: 'enemy', label: 'Raider', hp: 6, move: 3, range: 1, dmg: 3,
    tunic: '#8e3b2f', trim: '#572016', hat: 'hood',
    ability: 'Melee. Runs at whoever it can reach.',
  },
  crossbow: {
    side: 'enemy', label: 'Crossbow', hp: 5, move: 2, range: 4, dmg: 3,
    tunic: '#5c4a72', trim: '#372a47', hat: 'hood',
    ability: 'Range 4, hits for 3 — but a stone block in the lane stops the bolt.',
  },
  skirmisher: {
    side: 'enemy', label: 'Skirmisher', hp: 5, move: 4, range: 2, dmg: 2,
    tunic: '#a05a2c', trim: '#63360f', hat: 'band',
    ability: 'Fast javelins at range 2. Cover blocks the throw.',
  },
  brute: {
    side: 'enemy', label: 'Brute', hp: 9, move: 2, range: 1, dmg: 5,
    tunic: '#6e2f35', trim: '#40181d', hat: 'horns',
    ability: 'Hits for 5. UNPINNABLE — crushed blocks only bruise him (half).',
  },
  sentry: {
    side: 'enemy', label: 'Bolt-Sentry', hp: 5, move: 0, range: 7, dmg: 4,
    tunic: '#4a2e5c', trim: '#2c1a3a', hat: 'hood',
    ability: 'Never moves. Range 7, hits for 4 — red tiles are its bolt lanes, green tiles are cover shadow.',
  },
};

// Terrain chars: . ceramic floor   ~ teal water channel   # terracotta roof-wall
// Blocks and units are placed separately so the same courtyard can be read at a glance.
const MAPS = [
  {
    // The first courtyard is one question, not a skirmish: one block, two
    // people, one bolt-sentry. The block's green shadow covers Mara; Pip
    // (4 HP, hurt ankle: move 3, no swift step here — one bolt downs him)
    // must cross to the gold gate. Shove the block east — the water channel
    // at (7,3) stops it at (6,3) — and the shadow moves to Pip's crossing:
    // both out in 3, Mara takes the bolt. Hold, and the pair hop shadow to
    // shadow down the south side: both out in 4, nobody hit. The water at
    // (5,2) keeps the block from being shoved north into a bigger shadow,
    // and with no roof-wall east, the far bank is a bolt lane, not shelter.
    name: 'One Block, Two People', par: 3,
    objective: 'GET BOTH TO THE GOLD GATE',
    brief: 'One block. Two people. Push the cover to Pip — and the bolt finds you.',
    decision: [
      'PUSH east: Pip crosses in shadow, both out in 3 — Mara takes −4.',
      'HOLD: Mara safe now, Pip detours south — both out in 4.',
      'Red = bolt lane · green = cover shadow · gold = gate. Sentry is out of reach.',
    ],
    terrain: [
      '....#.#...',
      '....~~~...',
      '.....~....',
      '.......~..',
      '..........',
      '.....~....',
      '.....~....',
    ],
    blocks: [[5, 3]],
    exits: [[9, 4], [9, 5]],
    players: [
      ['mason', 'Mara', 5, 4],
      ['courier', 'Pip', 3, 4, { hp: 4, move: 3, swift: 0,
        ability: 'Hurt ankle: move 3, no swift step here. One bolt downs him.' }],
    ],
    enemies: [
      ['sentry', 'Bolt-Sentry', 5, 0],
    ],
  },
  {
    name: 'The Teal Channels', par: 5,
    brief: 'Water cuts the courtyard in two. Blocks are bridges of cover — shove one across a lane and the far bank goes blind.',
    terrain: [
      '..~~...#..',
      '..~~......',
      '.#~~......',
      '..........',
      '....~~..#.',
      '.#..~~....',
      '..........',
    ],
    blocks: [[2, 3], [6, 2], [6, 5], [1, 1]],
    players: [
      ['mason', 'Mara', 1, 4], ['thrower', 'Sela', 0, 2],
      ['courier', 'Pip', 1, 6], ['warden', 'Odo', 2, 5],
    ],
    enemies: [
      ['crossbow', 'Crossbow', 8, 1], ['crossbow', 'Crossbow', 8, 5],
      ['raider', 'Raider', 6, 3], ['brute', 'Brute', 7, 3],
      ['skirmisher', 'Skirmisher', 9, 3],
    ],
  },
  {
    name: 'Kiln Roof', par: 6,
    brief: 'Two crossbows, one brute, and every block is load-bearing. Push the wrong stone and the whole roof of cover comes down on you.',
    terrain: [
      '.#....~~#.',
      '....#..~~.',
      '..~~......',
      '.#..~~..#.',
      '....~~....',
      '..#...~~#.',
      '....#.....',
    ],
    blocks: [[4, 2], [6, 4], [1, 5], [7, 2], [6, 6]],
    players: [
      ['mason', 'Mara', 2, 3], ['thrower', 'Sela', 0, 4],
      ['courier', 'Pip', 1, 6], ['warden', 'Odo', 3, 5],
    ],
    enemies: [
      ['crossbow', 'Crossbow', 9, 0], ['crossbow', 'Crossbow', 9, 6],
      ['brute', 'Brute', 6, 3], ['raider', 'Raider', 7, 4],
      ['skirmisher', 'Skirmisher', 8, 2], ['raider', 'Raider', 5, 1],
    ],
  },
];

// ---- Remix courtyards 4–6: exact horizontal mirrors of 1–3 ----
// Mirroring preserves every rule (movement, LOS, shove, intent), so a
// mirrored courtyard is exactly as winnable as its original — but the
// shelter now changes hands the other way, and memorised routes fail.
function mirrorMap(m, name, brief, decision) {
  const mx = x => COLS - 1 - x;
  return {
    name, par: m.par, objective: m.objective, brief, decision,
    terrain: m.terrain.map(row => [...row].reverse().join('')),
    blocks: m.blocks.map(([x, y]) => [mx(x), y]),
    exits: m.exits ? m.exits.map(([x, y]) => [mx(x), y]) : undefined,
    players: m.players.map(([t, n, x, y, o]) => [t, n, mx(x), y, o]),
    enemies: m.enemies.map(([t, n, x, y, o]) => [t, n, mx(x), y, o]),
  };
}
MAPS.push(
  mirrorMap(MAPS[0], 'One Block, Two People — Remix',
    'Remix: the same question, mirrored. Push the cover west to Pip — and the bolt finds you.',
    [
      'PUSH west: Pip crosses in shadow, both out in 3 — Mara takes −4.',
      'HOLD: Mara safe now, Pip detours south — both out in 4.',
    ]),
  mirrorMap(MAPS[1], 'The Teal Channels — Remix',
    'Remix: the channels run the other way. Blocks are still bridges of cover — shove one across a lane and the far bank goes blind.'),
  mirrorMap(MAPS[2], 'Kiln Roof — Remix',
    'Remix: the kiln roof, mirrored. Two crossbows, one brute, and every block is still load-bearing.'),
);
