// SHOVE THE SHELTER — unit tables and the three hand-designed courtyards.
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
    ability: 'GUARD: adjacent allies take −1 damage. Spear hits for 4.',
  },
  // ---- the four raider kinds ----
  raider: {
    side: 'enemy', label: 'Raider', hp: 6, move: 3, range: 1, dmg: 3,
    tunic: '#8e3b2f', trim: '#572016', hat: 'hood',
    ability: 'Melee. Runs at whoever it can reach.',
  },
  crossbow: {
    side: 'enemy', label: 'Crossbow', hp: 5, move: 2, range: 4, dmg: 4,
    tunic: '#5c4a72', trim: '#372a47', hat: 'hood',
    ability: 'Range 4, hits for 4 — but a stone block in the lane stops the bolt.',
  },
  skirmisher: {
    side: 'enemy', label: 'Skirmisher', hp: 5, move: 4, range: 2, dmg: 2,
    tunic: '#a05a2c', trim: '#63360f', hat: 'band',
    ability: 'Fast javelins at range 2. Cover blocks the throw.',
  },
  brute: {
    side: 'enemy', label: 'Brute', hp: 12, move: 2, range: 1, dmg: 5,
    tunic: '#6e2f35', trim: '#40181d', hat: 'horns',
    ability: 'Hits for 5. UNPINNABLE — crushed blocks only bruise him (half).',
  },
};

// Terrain chars: . ceramic floor   ~ teal water channel   # terracotta roof-wall
// Blocks and units are placed separately so the same courtyard can be read at a glance.
const MAPS = [
  {
    name: 'Courtyard of First Tiles', par: 4,
    brief: 'Mara the Mason stands behind her block. The crossbow cannot see her. Shove the block north and it crushes the raider — and opens the lane.',
    terrain: [
      '.......~~.',
      '.......#~.',
      '.~....~...',
      '..........',
      '....~~..#.',
      '.#....~~..',
      '...#......',
    ],
    blocks: [[3, 3], [6, 4], [7, 6], [5, 2]],
    players: [
      ['mason', 'Mara', 3, 4], ['thrower', 'Sela', 0, 4],
      ['courier', 'Pip', 0, 5], ['warden', 'Odo', 2, 6],
    ],
    enemies: [
      ['crossbow', 'Crossbow', 3, 0], ['raider', 'Raider', 3, 1],
      ['raider', 'Raider', 4, 5], ['skirmisher', 'Skirmisher', 9, 3],
    ],
  },
  {
    name: 'The Teal Channels', par: 5,
    brief: 'Water cuts the courtyard in two. Blocks are bridges of cover — shove one across a lane and the far bank goes blind.',
    terrain: [
      '..~~...#..',
      '..~~......',
      '.#~~..B...'.replace('B', '.'),
      '...~~.....',
      '....~~..#.',
      '.#..~~....',
      '....~~..#.',
    ],
    blocks: [[2, 3], [6, 2], [6, 5], [1, 1]],
    players: [
      ['mason', 'Mara', 1, 4], ['thrower', 'Sela', 0, 2],
      ['courier', 'Pip', 1, 6], ['warden', 'Odo', 2, 5],
    ],
    enemies: [
      ['crossbow', 'Crossbow', 8, 1], ['crossbow', 'Crossbow', 8, 5],
      ['brute', 'Brute', 6, 3], ['raider', 'Raider', 7, 3],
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
