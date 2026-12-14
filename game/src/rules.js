// Rules: movement, line-of-sight (cover blocks stop bolts), shoving,
// damage, and the enemy-intent simulation that makes every tradeoff visible.
'use strict';

function passable(units, blocks, x, y, self) {
  if (!inGrid(x, y)) return false;
  if (G.walls.has(key(x, y)) || G.water.has(key(x, y))) return false;
  if (blockAt(blocks, x, y)) return false;
  const u = unitAt(units, x, y);
  return !u || u === self;
}

// Breadth-first reachable tiles with parents, for range display + path dots.
function reachable(units, blocks, unit, budget) {
  const seen = new Map();
  seen.set(key(unit.x, unit.y), { x: unit.x, y: unit.y, d: 0, parent: null });
  let frontier = [{ x: unit.x, y: unit.y, d: 0 }];
  while (frontier.length) {
    const next = [];
    for (const c of frontier) {
      if (c.d >= budget) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = c.x + dx, y = c.y + dy, k = key(x, y);
        if (seen.has(k) || !passable(units, blocks, x, y, unit)) continue;
        seen.set(k, { x, y, d: c.d + 1, parent: key(c.x, c.y) });
        next.push({ x, y, d: c.d + 1 });
      }
    }
    frontier = next;
  }
  return seen;
}
function pathTo(reach, x, y) {
  const path = [];
  let node = reach.get(key(x, y));
  while (node) { path.unshift({ x: node.x, y: node.y }); node = node.parent ? reach.get(node.parent) : null; }
  return path;
}

// Grid traversal: every tile whose interior the centre-to-centre line crosses.
// A stone block (or roof-wall) on any of those tiles stops a ranged shot.
function losBlocker(x0, y0, x1, y1, blocks) {
  let x = x0, y = y0;
  const dx = x1 - x0, dy = y1 - y0;
  const stepX = Math.sign(dx), stepY = Math.sign(dy);
  const tDeltaX = dx === 0 ? Infinity : Math.abs(1 / dx);
  const tDeltaY = dy === 0 ? Infinity : Math.abs(1 / dy);
  let tMaxX = dx === 0 ? Infinity : tDeltaX * 0.5;
  let tMaxY = dy === 0 ? Infinity : tDeltaY * 0.5;
  const check = (cx, cy) => {
    if ((cx === x0 && cy === y0) || (cx === x1 && cy === y1)) return null;
    if (G.walls.has(key(cx, cy))) return { x: cx, y: cy, wall: true };
    if (blockAt(blocks, cx, cy)) return { x: cx, y: cy, wall: false };
    return null;
  };
  let guard = 0;
  while ((x !== x1 || y !== y1) && guard++ < 64) {
    if (Math.abs(tMaxX - tMaxY) < 1e-9) {
      // exact corner graze: the bolt slips past the stone's corner.
      x += stepX; y += stepY; tMaxX += tDeltaX; tMaxY += tDeltaY;
    } else if (tMaxX < tMaxY) {
      x += stepX; tMaxX += tDeltaX;
    } else {
      y += stepY; tMaxY += tDeltaY;
    }
    const hit = check(x, y);
    if (hit) return hit;
  }
  return null;
}
const losClear = (x0, y0, x1, y1, blocks) => !losBlocker(x0, y0, x1, y1, blocks);

function calcDamage(units, attacker, target) {
  let dmg = attacker.dmg;
  if (attacker.type === 'thrower' && target.pinned) dmg += 2; // pinned prey
  if (target.side === 'player' && attacker.side === 'enemy') {
    const guarded = units.some(u => u.alive && u.type === 'warden' &&
      u.id !== target.id && dist(u, target) === 1);
    if (guarded) dmg = Math.max(1, dmg - 1); // Warden's guard aura
  }
  return dmg;
}

function canAttackFrom(units, blocks, attacker, fx, fy, target) {
  const d = Math.abs(fx - target.x) + Math.abs(fy - target.y);
  if (d === 0 || d > attacker.range) return false;
  if (attacker.range === 1) return d === 1;
  return losClear(fx, fy, target.x, target.y, blocks);
}

// What happens if `unit` shoves the adjacent `block` directly away from itself?
// Pure simulation — used for the hover preview AND for applying the shove.
function shoveOutcome(units, blocks, unit, block) {
  const dx = Math.sign(block.x - unit.x), dy = Math.sign(block.y - unit.y);
  const spec = TYPES[unit.type];
  let cx = block.x, cy = block.y;
  const path = [];
  let crush = null, stoppedBy = null;
  for (let step = 0; step < (spec.shove || 1); step++) {
    const nx = cx + dx, ny = cy + dy;
    if (!inGrid(nx, ny) || G.walls.has(key(nx, ny)) || G.water.has(key(nx, ny)) ||
        blockAt(blocks, nx, ny)) { stoppedBy = 'stone'; break; }
    const victim = unitAt(units, nx, ny);
    if (victim) {
      if (victim.side !== unit.side) {
        const brute = victim.type === 'brute';
        crush = {
          targetId: victim.id,
          dmg: brute ? Math.ceil(spec.crush / 2) : spec.crush,
          pin: !brute,
        };
      }
      stoppedBy = victim.side === unit.side ? 'ally' : 'enemy';
      break;
    }
    cx = nx; cy = ny; path.push({ x: cx, y: cy });
  }
  return {
    dx, dy, path, end: { x: cx, y: cy }, crush, stoppedBy,
    moved: path.length > 0,
    legal: path.length > 0 || !!crush,
  };
}

// One enemy's deterministic plan from the current board.
function planEnemy(units, blocks, e) {
  const budget = e.pinned ? 0 : e.move;
  const reach = reachable(units, blocks, e, budget);
  const players = units.filter(u => u.alive && u.side === 'player');
  let best = null;
  for (const tile of reach.values()) {
    for (const p of players) {
      if (!canAttackFrom(units, blocks, e, tile.x, tile.y, p)) continue;
      const dmg = calcDamage(units, e, p);
      const score = dmg * 10 + (dmg >= p.hp ? 100 : 0) - tile.d * 2 - p.hp * 0.1;
      if (!best || score > best.score) {
        best = { kind: 'hit', moveTo: { x: tile.x, y: tile.y }, targetId: p.id,
                 dmg, kill: dmg >= p.hp, score };
      }
    }
  }
  if (best) return best;
  // No shot: is cover the reason? (a target in range from somewhere reachable,
  // but every lane is blocked by a stone block)
  let blockedBy = null;
  if (e.range > 1) {
    for (const tile of reach.values()) {
      for (const p of players) {
        const d = Math.abs(tile.x - p.x) + Math.abs(tile.y - p.y);
        if (d > 0 && d <= e.range) {
          const b = losBlocker(tile.x, tile.y, p.x, p.y, blocks);
          if (b && !b.wall) blockedBy = { x: b.x, y: b.y, targetId: p.id };
        }
      }
    }
  }
  // Advance toward the nearest defender, preferring a tile with a future lane.
  let adv = null;
  for (const tile of reach.values()) {
    let nearest = 99, lane = 0;
    for (const p of players) {
      const d = Math.abs(tile.x - p.x) + Math.abs(tile.y - p.y);
      nearest = Math.min(nearest, d);
      if (e.range > 1 && d <= e.range + 2 && losClear(tile.x, tile.y, p.x, p.y, blocks)) lane = 1;
    }
    const score = -nearest * 10 + lane * 3 - tile.d;
    if (!adv || score > adv.score) adv = { moveTo: { x: tile.x, y: tile.y }, score };
  }
  return {
    kind: blockedBy ? 'blocked' : 'advance',
    moveTo: adv ? adv.moveTo : { x: e.x, y: e.y },
    blockedBy,
  };
}

// Simulate the whole enemy phase on clones, in turn order. This is exactly
// what the intent arrows show — and exactly what execution recomputes.
function simulateIntents(units, blocks) {
  const cu = units.map(u => ({ ...u }));
  const cb = blocks.map(b => ({ ...b }));
  const intents = {};
  for (const e of cu.filter(u => u.side === 'enemy')) {
    if (!e.alive) continue;
    const plan = planEnemy(cu, cb, e);
    intents[e.id] = plan;
    e.x = plan.moveTo.x; e.y = plan.moveTo.y;
    if (plan.kind === 'hit') {
      const t = byId(cu, plan.targetId);
      if (t) { t.hp -= plan.dmg; if (t.hp <= 0) t.alive = false; }
    }
  }
  return intents;
}
function refreshIntents() {
  G.intents = G.phase === 'over' ? {} : simulateIntents(G.units, G.blocks);
  const dz = dangerZones(G.units, G.blocks);
  G.danger = dz.danger; G.shadow = dz.shadow;
}

// Bolt lanes, painted on the board: red = a ranged raider can hit this tile
// next turn (from any tile it can reach); green = in range, but a stone
// block's shadow covers it. Shoving the block moves the green — that is
// the whole game, so the board says it without words.
function dangerZones(units, blocks) {
  const danger = new Set(), shadow = new Set();
  for (const e of units.filter(u => u.alive && u.side === 'enemy' && u.range > 1)) {
    const reach = reachable(units, blocks, e, e.pinned ? 0 : e.move);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (G.walls.has(key(x, y)) || G.water.has(key(x, y))) continue;
      if (blockAt(blocks, x, y)) continue;
      let hit = false;
      for (const t of reach.values()) {
        const d = Math.abs(t.x - x) + Math.abs(t.y - y);
        if (d > 0 && d <= e.range && losClear(t.x, t.y, x, y, blocks)) { hit = true; break; }
      }
      if (hit) { danger.add(key(x, y)); continue; }
      const d0 = Math.abs(e.x - x) + Math.abs(e.y - y);
      if (d0 > 0 && d0 <= e.range) {
        const b = losBlocker(e.x, e.y, x, y, blocks);
        if (b && !b.wall) shadow.add(key(x, y));
      }
    }
  }
  return { danger, shadow };
}

// Forecast for a hypothetical shove: crush result + who gets exposed.
function shoveForecast(unit, block) {
  const out = shoveOutcome(G.units, G.blocks, unit, block);
  if (!out.legal) return { out, exposed: null };
  const cu = G.units.map(u => ({ ...u }));
  const cb = G.blocks.map(b => (b === block ? { x: out.end.x, y: out.end.y } : { ...b }));
  if (out.crush) {
    const v = byId(cu, out.crush.targetId);
    if (v) {
      v.hp -= out.crush.dmg;
      if (v.hp <= 0) v.alive = false;
      else if (out.crush.pin) v.pinned = true;
    }
  }
  const after = simulateIntents(cu, cb);
  let afterPlans = after;
  let exposed = null;
  const afterHits = [];
  for (const e of cu.filter(u => u.side === 'enemy' && u.alive)) {
    const plan = after[e.id];
    if (plan && plan.kind === 'hit') {
      afterHits.push({ enemy: e, targetId: plan.targetId, dmg: plan.dmg, kill: plan.kill, moveTo: plan.moveTo });
      const before = G.intents[e.id];
      const wasHitting = before && before.kind === 'hit' && before.targetId === plan.targetId;
      if (!wasHitting && !exposed) {
        exposed = { enemy: e, targetId: plan.targetId, dmg: plan.dmg, kill: plan.kill, moveTo: plan.moveTo };
      }
    }
  }
  // Where the red/green goes if this shove happens — the preview paints
  // the flip, so "danger moves from her to him" is visible, not just told.
  const dz = dangerZones(cu, cb);
  // The teammate this shove rescues, and the exact dash they can make:
  // a teammate (never the shover) who can reach, within their remaining
  // move budget on the post-shove board, a tile that only just became
  // cover shadow and is not in any bolt lane. The route is the real BFS
  // path to the first such landing tile — shortest dash wins, a teammate
  // currently standing in a lane outranks one who is merely crossing, and
  // the frailest teammate breaks ties. No reachable new shadow, no route:
  // the preview never invents a rescue that the rules do not allow.
  const shadowBefore = G.shadow || new Set();
  const dangerBefore = G.danger || new Set();
  let safeRoute = null;
  for (const u of cu.filter(u => u.alive && u.side === 'player' && u.id !== unit.id)) {
    const budget = typeof moveBudget === 'function' ? moveBudget(u) : (u.moved ? 0 : u.move);
    if (!budget) continue;
    const reach = reachable(cu, cb, u, budget);
    for (const t of reach.values()) {
      const k = key(t.x, t.y);
      if (t.d === 0 || !dz.shadow.has(k) || shadowBefore.has(k) || dz.danger.has(k)) continue;
      const gate = (G.exits && G.exits[0]) || null;
      const cand = {
        unitId: u.id, name: u.name, steps: t.d,
        dest: { x: t.x, y: t.y }, path: pathTo(reach, t.x, t.y),
        rank: [dangerBefore.has(key(u.x, u.y)) ? 0 : 1, t.d, u.hp,
               gate ? Math.abs(t.x - gate.x) + Math.abs(t.y - gate.y) : 0],
      };
      const better = !safeRoute || cand.rank.some((v, i) =>
        v !== safeRoute.rank[i] && cand.rank.slice(0, i).every((w, j) => w === safeRoute.rank[j]) &&
        v < safeRoute.rank[i]);
      if (better) safeRoute = cand;
    }
  }
  if (safeRoute) {
    delete safeRoute.rank;
    // Price the shove as it will actually be played: the rescued teammate
    // takes the cyan dash into the new shadow before the enemy phase, so
    // the bolt lands on whoever the moved cover abandoned — not on the
    // teammate still standing in the lane in the preview snapshot.
    const ru = byId(cu, safeRoute.unitId);
    if (ru) {
      ru.x = safeRoute.dest.x; ru.y = safeRoute.dest.y;
      if (G.exits && G.exits.some(e => e.x === ru.x && e.y === ru.y)) ru.alive = false;
    }
    const afterRoute = simulateIntents(cu, cb);
    afterPlans = afterRoute;
    exposed = null;
    afterHits.length = 0;
    for (const e of cu.filter(u => u.side === 'enemy' && u.alive)) {
      const plan = afterRoute[e.id];
      if (plan && plan.kind === 'hit') {
        afterHits.push({ enemy: e, targetId: plan.targetId, dmg: plan.dmg, kill: plan.kill, moveTo: plan.moveTo });
        const before = G.intents[e.id];
        const wasHitting = before && before.kind === 'hit' && before.targetId === plan.targetId;
        if (!wasHitting && !exposed) {
          exposed = { enemy: e, targetId: plan.targetId, dmg: plan.dmg, kill: plan.kill, moveTo: plan.moveTo };
        }
      }
    }
  }
  return { out, exposed, afterHits, afterPlans, dangerAfter: dz.danger, shadowAfter: dz.shadow, safeRoute };
}
