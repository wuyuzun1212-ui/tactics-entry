// Game state: one plain object, rebuilt per courtyard. No hidden globals elsewhere.
'use strict';

const G = {
  mapIdx: 0, turn: 1, phase: 'player', // player | enemy | over
  units: [], blocks: [], walls: new Set(), water: new Set(),
  selectedId: null, hover: { x: -1, y: -1 }, cursor: { x: 3, y: 4 },
  intents: {}, log: [], floats: [], particles: [], banner: null, strike: null,
  undo: null, busy: false, result: null, unlocked: 1, stars: {},
  shake: 0, time: 0, hoverBtn: null,
};

const key = (x, y) => x + ',' + y;
const inGrid = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
const unitAt = (units, x, y) => units.find(u => u.alive && u.x === x && u.y === y) || null;
const blockAt = (blocks, x, y) => blocks.find(b => b.x === x && b.y === y) || null;
const byId = (units, id) => units.find(u => u.id === id) || null;
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

let nextId = 1;
function makeUnit(type, name, x, y, opts) {
  const t = TYPES[type];
  const o = opts || {};
  const hp = o.hp !== undefined ? o.hp : t.hp;
  return {
    id: nextId++, type, name, side: t.side, x, y,
    hp, maxhp: hp,
    move: o.move !== undefined ? o.move : t.move,
    swift: o.swift !== undefined ? o.swift : (type === 'courier' ? 2 : 0),
    ability: o.ability || null,
    range: o.range !== undefined ? o.range : t.range,
    dmg: o.dmg !== undefined ? o.dmg : t.dmg,
    alive: true, escaped: false, moved: false, acted: false, swiftUsed: false,
    pinned: false, px: x, py: y, flash: 0, lunge: 0, lx: 0, ly: 0,
  };
}

function loadMap(idx) {
  const m = MAPS[idx];
  G.mapIdx = idx; G.turn = 1; G.phase = 'player'; G.result = null;
  G.walls = new Set(); G.water = new Set();
  m.terrain.forEach((row, y) => {
    [...row].forEach((c, x) => {
      if (c === '#') G.walls.add(key(x, y));
      if (c === '~') G.water.add(key(x, y));
    });
  });
  G.blocks = m.blocks.map(([x, y]) => ({ x, y, px: x, py: y }));
  G.exits = (m.exits || []).map(([x, y]) => ({ x, y }));
  G.playerTotal = m.players.length;
  nextId = 1;
  G.units = [
    ...m.players.map(([t, n, x, y, o]) => makeUnit(t, n, x, y, o)),
    ...m.enemies.map(([t, n, x, y, o]) => makeUnit(t, n, x, y, o)),
  ];
  G.selectedId = G.units[0].id;
  G.cursor = { x: G.units[0].x, y: G.units[0].y };
  G.undo = null; G.floats = []; G.particles = []; G.busy = false; G.strike = null;
  G.stats = { shoves: 0, crushes: 0, pins: 0 };
  G.log = [m.brief || (m.name + ' — clear the courtyard. Enemy intent is always shown.')];
  refreshIntents();
}

function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem('shove-the-shelter') || '{}');
    G.unlocked = Math.min(MAPS.length, Math.max(1, s.unlocked || 1));
    G.stars = s.stars || {};
  } catch (e) { /* private mode: play without persistence */ }
}
function writeSave() {
  try {
    localStorage.setItem('shove-the-shelter',
      JSON.stringify({ unlocked: G.unlocked, stars: G.stars }));
  } catch (e) { /* ignore */ }
}

function pushLog(line) {
  G.log.push(line);
  if (G.log.length > 4) G.log.shift();
}
function addFloat(x, y, text, color, big) {
  G.floats.push({ x, y, text, color, big: !!big, t: 0 });
}
function burst(x, y, color, n) {
  for (let i = 0; i < (n || 14); i++) {
    const a = Math.random() * Math.PI * 2, s = 0.6 + Math.random() * 2.2;
    G.particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.2,
      t: 0, life: 0.45 + Math.random() * 0.4, color,
      r: 2 + Math.random() * 3.5,
    });
  }
}
