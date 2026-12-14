// Two-route comparison settlement for courtyard 1 ("One Block, Two People").
// Winning the rescue does not show stars: it shows the decision itself —
// the same cropped board twice, PUSH vs HOLD, each route solved live from
// the real rules (reachable / shoveOutcome / planEnemy), never hand-drawn.
// PUSH = fastest win with exactly one shove; HOLD = fastest win with none.
// Both routes are drawn as one fat cyan line; red marks only the damage.
'use strict';

// ---- solver -------------------------------------------------------------
// A* over turn-boundary states. Each turn both defenders move (real BFS
// reach, exit tiles escape) and may shove (real shoveOutcome) in either
// order; then the sentry acts via the real planEnemy. Cost is
// (win turn, damage taken, steps, earlier escapes), so the first win
// popped is the fastest, then cheapest, then shortest honest route.

let compareCache = null;
const compareOptCache = new Map();
const compareEnemyCache = new Map();

function rescueSpecs() {
  const m = MAPS[0];
  const spec = name => {
    const [type, , x, y, o] = m.players.find(p => p[1] === name);
    const t = TYPES[type];
    return { type, name, x, y, hp: (o && o.hp) || t.hp, move: (o && o.move) || t.move,
             range: t.range, dmg: t.dmg };
  };
  const [sType, sName, sx, sy] = m.enemies[0];
  const st = TYPES[sType];
  return {
    mara: spec('Mara'), pip: spec('Pip'),
    sentry: { type: sType, name: sName, x: sx, y: sy, hp: st.hp, move: st.move,
              range: st.range, dmg: st.dmg },
    block: { x: m.blocks[0][0], y: m.blocks[0][1] },
  };
}

function compareUnits(s, sp) {
  const mk = (id, spec, u, side) => ({
    id, type: spec.type, name: spec.name, side, x: u.x, y: u.y,
    hp: u.hp, maxhp: spec.hp, move: spec.move, range: spec.range, dmg: spec.dmg,
    alive: !u.esc, escaped: !!u.esc, pinned: false, swift: 0,
  });
  return [mk(1, sp.mara, s.mara, 'player'), mk(2, sp.pip, s.pip, 'player'),
          mk(3, sp.sentry, { x: sp.sentry.x, y: sp.sentry.y, hp: sp.sentry.hp, esc: false }, 'enemy')];
}

// Every outcome of one defender's turn (move + optional shove, either
// order), deduped by (position, escaped, block, shoved), shortest kept.
function compareUnitOptions(s, who, sp) {
  const me = s[who], other = s[who === 'mara' ? 'pip' : 'mara'];
  const ck = [who, me.x, me.y, me.esc ? 1 : 0, other.x, other.y,
              other.esc ? 1 : 0, s.block.x, s.block.y].join(',');
  if (compareOptCache.has(ck)) return compareOptCache.get(ck);
  let result;
  if (me.esc) {
    result = [{ pos: { x: me.x, y: me.y }, esc: true, block: { ...s.block },
                shoved: false, pts: [], steps: 0, shoveEv: null }];
  } else {
    const isExit = (x, y) => G.exits.some(e => e.x === x && e.y === y);
    const out = new Map();
    const consider = (pos, esc, block, shoved, pts, shoveEv) => {
      const k = [pos.x, pos.y, esc ? 1 : 0, block.x, block.y, shoved ? 1 : 0].join(',');
      const cand = { pos, esc, block, shoved, pts, steps: pts.length, shoveEv };
      const old = out.get(k);
      if (!old || cand.steps < old.steps) out.set(k, cand);
    };
    const stateAt = (pos, block) => {
      const st = { mara: { ...s.mara }, pip: { ...s.pip }, block };
      st[who] = { ...me, x: pos.x, y: pos.y };
      return st;
    };
    const tryShove = (pos, block) => {
      if (Math.abs(pos.x - block.x) + Math.abs(pos.y - block.y) !== 1) return null;
      const units = compareUnits(stateAt(pos, block), sp);
      const res = shoveOutcome(units, [{ ...block }],
        units[who === 'mara' ? 0 : 1], { ...block });
      if (!res.legal || res.crush) return null; // sentry is out of crush reach here
      return { block: { x: res.end.x, y: res.end.y },
               ev: { who, x: pos.x, y: pos.y, from: { ...block }, to: { ...res.end } } };
    };
    const movesFrom = (pos, block) => {
      const units = compareUnits(stateAt(pos, block), sp);
      const reach = reachable(units, [{ ...block }],
        units[who === 'mara' ? 0 : 1], sp[who].move);
      return [...reach.values()].map(t => ({ x: t.x, y: t.y, path: pathTo(reach, t.x, t.y) }));
    };
    for (const mv of movesFrom(me, s.block)) { // move, then shove or wait
      const pts = mv.path.slice(1).map(p => ({ x: p.x, y: p.y }));
      const esc = isExit(mv.x, mv.y);
      consider({ x: mv.x, y: mv.y }, esc, { ...s.block }, false, pts, null);
      if (!esc) {
        const sh = tryShove(mv, s.block);
        if (sh) consider({ x: mv.x, y: mv.y }, false, sh.block, true, pts, sh.ev);
      }
    }
    const sh0 = tryShove(me, s.block); // shove, then move
    if (sh0) for (const mv of movesFrom(me, sh0.block)) {
      const pts = mv.path.slice(1).map(p => ({ x: p.x, y: p.y }));
      consider({ x: mv.x, y: mv.y }, isExit(mv.x, mv.y), sh0.block, true, pts, sh0.ev);
    }
    result = [...out.values()];
  }
  compareOptCache.set(ck, result);
  return result;
}

function compareEnemyHit(s, sp) { // the sentry's real plan: {who, dmg} | null
  const ck = [s.mara.x, s.mara.y, s.mara.hp, s.mara.esc ? 1 : 0,
              s.pip.x, s.pip.y, s.pip.hp, s.pip.esc ? 1 : 0,
              s.block.x, s.block.y].join(',');
  if (compareEnemyCache.has(ck)) return compareEnemyCache.get(ck);
  const units = compareUnits(s, sp);
  const plan = planEnemy(units, [{ ...s.block }], units[2]);
  const r = plan.kind === 'hit'
    ? { who: plan.targetId === 1 ? 'mara' : 'pip', dmg: plan.dmg } : null;
  compareEnemyCache.set(ck, r);
  return r;
}

function solveRescueRoute(mode, sp) { // 'push': exactly one shove · 'hold': none
  // Terrain-only distance to the gate: an admissible A* heuristic.
  const exitD = new Map(), queue = [];
  for (const e of G.exits) { exitD.set(key(e.x, e.y), 0); queue.push(e); }
  while (queue.length) {
    const cur = queue.shift(), cd = exitD.get(key(cur.x, cur.y));
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy, k = key(x, y);
      if (!inGrid(x, y) || exitD.has(k) || G.walls.has(k) || G.water.has(k)) continue;
      exitD.set(k, cd + 1); queue.push({ x, y });
    }
  }
  const start = {
    mara: { x: sp.mara.x, y: sp.mara.y, hp: sp.mara.hp, esc: false },
    pip: { x: sp.pip.x, y: sp.pip.y, hp: sp.pip.hp, esc: false },
    block: { ...sp.block }, turn: 1, shoves: 0, steps: 0,
    maraPath: [{ x: sp.mara.x, y: sp.mara.y }], pipPath: [{ x: sp.pip.x, y: sp.pip.y }],
    hits: [], shoveEvs: [], escTurn: { mara: 0, pip: 0 },
  };
  const dmg = s => (sp.mara.hp - s.mara.hp) + (sp.pip.hp - s.pip.hp);
  const escSum = s => (s.escTurn.mara || 9) + (s.escTurn.pip || 9);
  const heur = s => {
    let h = 0;
    for (const u of [s.mara, s.pip]) {
      if (!u.esc) h = Math.max(h, Math.ceil((exitD.get(key(u.x, u.y)) ?? 99) / 3));
    }
    return h;
  };
  const prio = s => [s.turn + Math.max(0, heur(s) - 1), dmg(s), s.steps, escSum(s)];
  const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3];
  const heap = [];
  const push = item => {
    heap.push(item);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (cmp(heap[i].p, heap[p].p) >= 0) break;
      [heap[i], heap[p]] = [heap[p], heap[i]]; i = p;
    }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < heap.length && cmp(heap[l].p, heap[m].p) < 0) m = l;
        if (r < heap.length && cmp(heap[r].p, heap[m].p) < 0) m = r;
        if (m === i) break;
        [heap[i], heap[m]] = [heap[m], heap[i]]; i = m;
      }
    }
    return top;
  };
  const stateKey = s => [s.mara.x, s.mara.y, s.mara.hp, s.mara.esc ? 1 : 0,
    s.pip.x, s.pip.y, s.pip.hp, s.pip.esc ? 1 : 0,
    s.block.x, s.block.y, s.shoves > 0 ? 1 : 0].join(',');
  push({ s: start, win: false, p: prio(start) });
  const seen = new Map();
  while (heap.length) {
    const { s, win } = pop();
    if (win) return s;
    const c = [s.turn, dmg(s), s.steps, escSum(s)];
    if (seen.has(stateKey(s)) && cmp(seen.get(stateKey(s)), c) <= 0) continue;
    seen.set(stateKey(s), c);
    if (s.turn > 6) continue;
    const cand = new Map(); // dedup this turn's children, cheapest kept
    const offer = nxt => {
      const k = stateKey(nxt) + (nxt.mara.esc && nxt.pip.esc ? ',W' : '');
      const old = cand.get(k);
      if (!old || nxt.steps < old.steps ||
          (nxt.steps === old.steps && escSum(nxt) < escSum(old))) cand.set(k, nxt);
    };
    const shoveOk = n => mode === 'hold' ? n === 0 : n <= 1;
    for (const order of [['mara', 'pip'], ['pip', 'mara']]) {
      for (const o1 of compareUnitOptions(s, order[0], sp)) {
        if (!shoveOk(s.shoves + (o1.shoved ? 1 : 0))) continue;
        const mid = { ...s, block: { ...o1.block },
          shoves: s.shoves + (o1.shoved ? 1 : 0), steps: s.steps + o1.steps,
          shoveEvs: o1.shoveEv ? [...s.shoveEvs, { ...o1.shoveEv, turn: s.turn }] : s.shoveEvs,
          escTurn: { ...s.escTurn } };
        mid[order[0]] = { ...s[order[0]], x: o1.pos.x, y: o1.pos.y, esc: o1.esc };
        mid[order[1]] = { ...s[order[1]] };
        mid[order[0] + 'Path'] = s[order[0] + 'Path'].concat(o1.pts);
        if (o1.esc && !mid.escTurn[order[0]]) mid.escTurn[order[0]] = s.turn;
        for (const o2 of compareUnitOptions(mid, order[1], sp)) {
          if (!shoveOk(mid.shoves + (o2.shoved ? 1 : 0))) continue;
          const nxt = { ...mid, block: { ...o2.block },
            shoves: mid.shoves + (o2.shoved ? 1 : 0), steps: mid.steps + o2.steps,
            shoveEvs: o2.shoveEv ? [...mid.shoveEvs, { ...o2.shoveEv, turn: s.turn }] : mid.shoveEvs,
            escTurn: { ...mid.escTurn } };
          nxt[order[1]] = { ...mid[order[1]], x: o2.pos.x, y: o2.pos.y, esc: o2.esc };
          nxt[order[1] + 'Path'] = mid[order[1] + 'Path'].concat(o2.pts);
          if (o2.esc && !nxt.escTurn[order[1]]) nxt.escTurn[order[1]] = s.turn;
          if (nxt.mara.esc && nxt.pip.esc) {
            if (mode === 'push' && nxt.shoves === 0) continue;
            offer(nxt);
            continue;
          }
          const hit = compareEnemyHit(nxt, sp);
          if (hit) {
            nxt[hit.who] = { ...nxt[hit.who], hp: nxt[hit.who].hp - hit.dmg };
            if (nxt[hit.who].hp <= 0) continue; // anybody down loses
            nxt.hits = [...s.hits, { who: hit.who, x: nxt[hit.who].x,
                                     y: nxt[hit.who].y, dmg: hit.dmg, turn: s.turn }];
          }
          nxt.turn = s.turn + 1;
          offer(nxt);
        }
      }
    }
    for (const nxt of cand.values()) {
      const isWin = nxt.mara.esc && nxt.pip.esc;
      push({ s: nxt, win: isWin,
             p: isWin ? [nxt.turn, dmg(nxt), nxt.steps, escSum(nxt)] : prio(nxt) });
    }
  }
  return null;
}

function rescueRoutes() {
  if (!compareCache) {
    const sp = rescueSpecs();
    compareCache = { sp, push: solveRescueRoute('push', sp),
                     hold: solveRescueRoute('hold', sp) };
  }
  return compareCache;
}

// ---- drawing ------------------------------------------------------------
// One shared crop for both panels: the block, Pip, Mara and the gold gate,
// tight enough that the two route shapes survive thumbnail size.
const COMPARE_CROP = { x0: 2, y0: 2, cols: 8, rows: 5 };

function drawCompareBoard(c, ox, oy, tile, route, sp) {
  const { x0, y0, cols, rows } = COMPARE_CROP;
  const cx = x => ox + (x - x0) * tile + tile / 2;
  const cy = y => oy + (y - y0) * tile + tile / 2;
  // zones for this panel's final block position, from the real rules
  const zones = dangerZones(
    compareUnits({ mara: route.mara, pip: route.pip, block: route.block }, sp),
    [{ ...route.block }]);
  c.save();
  rr(c, ox - 6, oy - 6, cols * tile + 12, rows * tile + 12, 12);
  c.fillStyle = '#e8d5ae'; c.fill();
  c.strokeStyle = '#b99a63'; c.lineWidth = 2; c.stroke();
  c.beginPath(); c.rect(ox, oy, cols * tile, rows * tile); c.clip();
  for (let y = y0; y < y0 + rows; y++) for (let x = x0; x < x0 + cols; x++) {
    const px = ox + (x - x0) * tile, py = oy + (y - y0) * tile, h = hash2(x, y);
    if (G.water.has(key(x, y))) {
      c.fillStyle = h > 0.5 ? '#1b8a7d' : '#17806f';
      c.fillRect(px, py, tile, tile);
      c.strokeStyle = 'rgba(230,250,244,0.75)'; c.lineWidth = 2.2;
      for (let i = 0; i < 2; i++) {
        const wy = py + tile * (0.32 + i * 0.36);
        c.beginPath();
        for (const fx of [0.25, 0.52, 0.79]) c.arc(px + tile * fx, wy, tile * 0.12, Math.PI * 1.05, Math.PI * 1.95);
        c.stroke();
      }
    } else {
      c.fillStyle = (x + y) % 2 === 0 ? '#f3e5c3' : '#ecd9b2';
      c.fillRect(px, py, tile, tile);
      c.strokeStyle = 'rgba(160,120,70,0.3)'; c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(px + tile / 2, py + tile * 0.2); c.lineTo(px + tile * 0.8, py + tile / 2);
      c.lineTo(px + tile / 2, py + tile * 0.8); c.lineTo(px + tile * 0.2, py + tile / 2);
      c.closePath(); c.stroke();
    }
    const k = key(x, y);
    if (zones.shadow.has(k)) {
      c.fillStyle = 'rgba(23,150,120,0.38)';
      c.fillRect(px + 1, py + 1, tile - 2, tile - 2);
      c.strokeStyle = 'rgba(15,110,90,0.7)'; c.lineWidth = 2.4;
      rr(c, px + 4, py + 4, tile - 8, tile - 8, 8); c.stroke();
    } else if (zones.danger.has(k)) {
      c.fillStyle = 'rgba(196,48,32,0.15)'; // bolt lane, muted: red is for damage
      c.fillRect(px + 1, py + 1, tile - 2, tile - 2);
    }
    c.strokeStyle = 'rgba(140,105,60,0.45)'; c.lineWidth = 1.3;
    c.strokeRect(px + 0.7, py + 0.7, tile - 1.4, tile - 1.4);
  }
  // gold gate
  for (const e of G.exits) {
    const px = ox + (e.x - x0) * tile, py = oy + (e.y - y0) * tile;
    c.fillStyle = '#e8b93c'; c.fillRect(px + 1, py + 1, tile - 2, tile - 2);
    c.strokeStyle = '#8a6410'; c.lineWidth = 3.2;
    rr(c, px + 3, py + 3, tile - 6, tile - 6, 8); c.stroke();
    c.strokeStyle = '#fff3d6'; c.lineWidth = 5; c.lineCap = 'round';
    for (const off of [-13, 3]) {
      c.beginPath();
      c.moveTo(px + tile / 2 + off - 6, py + tile * 0.26);
      c.lineTo(px + tile / 2 + off + 7, py + tile / 2);
      c.lineTo(px + tile / 2 + off - 6, py + tile * 0.74);
      c.stroke();
    }
  }
  // the block, where this route leaves it
  {
    const bx = cx(route.block.x), by = cy(route.block.y), s = tile * 0.78;
    c.fillStyle = 'rgba(90,60,30,0.35)';
    c.beginPath(); c.ellipse(bx, by + s * 0.46, s * 0.52, s * 0.16, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#b3a284';
    rr(c, bx - s / 2, by - s / 2 + 10, s, s - 10, 6); c.fill();
    c.strokeStyle = '#6f6046'; c.lineWidth = 2.4; c.stroke();
    c.fillStyle = '#d9c9a3';
    c.beginPath();
    c.moveTo(bx - s / 2, by - s / 2 + 10); c.lineTo(bx - s / 2 + 9, by - s / 2);
    c.lineTo(bx + s / 2 + 2, by - s / 2); c.lineTo(bx + s / 2, by - s / 2 + 10);
    c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(111,96,70,0.9)'; c.lineWidth = 4; c.lineCap = 'round';
    for (const off of [-12, 2]) {
      c.beginPath();
      c.moveTo(bx + off - 4, by - 3); c.lineTo(bx + off + 7, by + 7);
      c.lineTo(bx + off - 4, by + 17); c.stroke();
    }
  }
  // both routes, one fat cyan line each (they share the corridor they share)
  const trace = path => {
    c.beginPath();
    path.forEach((p, i) => {
      if (i === 0) c.moveTo(cx(p.x), cy(p.y) + tile * 0.18);
      else c.lineTo(cx(p.x), cy(p.y) + tile * 0.18);
    });
    c.stroke();
  };
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const path of [route.pipPath, route.maraPath]) {
    c.strokeStyle = 'rgba(5,58,64,0.92)'; c.lineWidth = 15; trace(path);
  }
  for (const path of [route.pipPath, route.maraPath]) {
    c.strokeStyle = '#0fb9cf'; c.lineWidth = 9.5; trace(path);
  }
  // arrowhead into the gate + start rings
  for (const path of [route.pipPath, route.maraPath]) {
    const end = path[path.length - 1], prev = path[path.length - 2];
    const ex = cx(end.x), ey = cy(end.y) + tile * 0.18;
    const ang = Math.atan2(ey - (cy(prev.y) + tile * 0.18), ex - cx(prev.x));
    c.fillStyle = '#0fb9cf'; c.strokeStyle = 'rgba(5,58,64,0.92)'; c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(ex + 16 * Math.cos(ang), ey + 16 * Math.sin(ang));
    c.lineTo(ex - 11 * Math.cos(ang - 0.55), ey - 11 * Math.sin(ang - 0.55));
    c.lineTo(ex - 11 * Math.cos(ang + 0.55), ey - 11 * Math.sin(ang + 0.55));
    c.closePath(); c.fill(); c.stroke();
    const s0 = path[0];
    c.strokeStyle = '#0fb9cf'; c.lineWidth = 4;
    c.beginPath();
    c.ellipse(cx(s0.x), cy(s0.y) + tile * 0.18, 19, 7, 0, 0, Math.PI * 2);
    c.stroke();
  }
  // damage: the only red that shouts
  for (const hit of route.hits) {
    const hx = cx(hit.x), hy = cy(hit.y) - tile * 0.3;
    c.fillStyle = RUST; c.strokeStyle = '#fff3d6'; c.lineWidth = 2.6;
    c.beginPath(); c.arc(hx, hy, 21, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#fff3d6'; c.font = '900 19px Verdana, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('−' + hit.dmg, hx, hy + 1);
  }
  // both of them, out the gate: figures on the two gold tiles
  const fake = spec => ({ type: spec.type, side: 'player', acted: false, flash: 0 });
  drawFigure(c, fake(sp.pip), cx(G.exits[0].x) - 4, cy(G.exits[0].y) - 8, 56);
  drawFigure(c, fake(sp.mara), cx(G.exits[1].x) - 4, cy(G.exits[1].y) - 8, 56);
  // start name tags
  pill(c, cx(sp.pip.x), cy(sp.pip.y) - tile * 0.34, 'PIP', '#8a6410', '#fff8ea', 13);
  pill(c, cx(sp.mara.x) - tile * 0.1, cy(sp.mara.y) + tile * 0.42, 'MARA', '#7a3d14', '#fff8ea', 13);
  c.restore();
}

function drawComparePanel(c, x, y, w, title, costText, costColor, caption, route, sp, took, medal) {
  c.fillStyle = '#f8efdb'; rr(c, x, y, w, 512, 18); c.fill();
  c.strokeStyle = took ? MUSTARD : '#b99a63'; c.lineWidth = took ? 4.5 : 2.4; c.stroke();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = INK; c.font = '900 46px Verdana, sans-serif';
  c.fillText(title, x + w / 2, y + 42);
  c.fillStyle = costColor; c.font = '900 38px Verdana, sans-serif';
  c.fillText(costText, x + w / 2, y + 92);
  const tile = 68;
  drawCompareBoard(c, x + (w - COMPARE_CROP.cols * tile) / 2, y + 124, tile, route, sp);
  c.fillStyle = '#5d4a2e'; c.font = '700 19px Verdana, sans-serif';
  c.fillText(caption, x + w / 2, y + 124 + COMPARE_CROP.rows * tile + 26);
  if (took) pill(c, x + w / 2, y + 1, 'YOU TOOK THIS', MUSTARD, '#2e2418', 13);
  if (medal) pill(c, x + 118, y + 1, medal, '#8a6410', '#fff8ea', 13);
}

// Returns true if the comparison was drawn (rescue win on courtyard 1).
function drawCompareResult(c) {
  const { sp, push, hold } = rescueRoutes();
  if (!push || !hold) return false;
  c.fillStyle = 'rgba(46,36,24,0.45)';
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#efe0c0'; rr(c, 14, 10, W - 28, H - 20, 20); c.fill();
  c.strokeStyle = TEAL; c.lineWidth = 4; c.stroke();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = TEAL; c.font = '900 56px Georgia, serif';
  c.fillText('BOTH OUT ✓', W / 2, 52);
  const esc = G.units.filter(u => u.escaped);
  const tookPush = G.stats.shoves > 0;
  c.fillStyle = '#6b5636'; c.font = 'italic 700 19px Georgia, serif';
  c.fillText('One block, two people — two honest ways out. You took ' +
    (tookPush ? 'PUSH' : 'HOLD') + ': out in ' + G.result.turns + ' turns · ' +
    esc.map(u => u.name + ' ' + u.hp + '/' + u.maxhp + ' HP').join(' · ') +
    ' · ' + (G.result.turns <= 3 ? 'Speed Medal earned' : 'Speed Medal missed') +
    ' · ' + (esc.every(u => u.hp === u.maxhp)
      ? 'Perfect Rescue earned.' : 'Perfect Rescue missed.'),
    W / 2, 94);
  const costOf = route => {
    const total = (sp.mara.hp - route.mara.hp) + (sp.pip.hp - route.pip.hp);
    if (!total) return { text: 'NO DAMAGE', color: '#0f7a5c' };
    const hurt = route.hits[0];
    return { text: (hurt.who === 'mara' ? 'MARA' : 'PIP') + ' −' +
      route.hits.reduce((s2, h) => s2 + h.dmg, 0) + ' HP', color: RUST };
  };
  const pc = costOf(push), hc = costOf(hold);
  drawComparePanel(c, 30, 118, 596, 'PUSH · ' + push.turn + ' TURNS',
    pc.text, pc.color,
    'The shadow moves to Pip. He crosses straight through it.',
    push, sp, tookPush, push.turn <= 3 ? 'SPEED MEDAL ✓' : null);
  drawComparePanel(c, 654, 118, 596, 'HOLD · ' + hold.turn + ' TURNS',
    hc.text, hc.color,
    'Nobody pushes. Both hop the shadow, down the south side.',
    hold, sp, !tookPush,
    (sp.mara.hp - hold.mara.hp) + (sp.pip.hp - hold.pip.hp) === 0
      ? 'PERFECT RESCUE ✓' : null);
  button(c, 'result-next', W / 2 - 316, 648, 300, 50, 'NEXT ▸',
    { bg: TEAL, hot: '#1f9a8c', size: 18 });
  button(c, 'result-again', W / 2 + 16, 648, 300, 50, 'PLAY AGAIN',
    { bg: '#6e6455', hot: '#857a68', size: 17 });
  return true;
}
