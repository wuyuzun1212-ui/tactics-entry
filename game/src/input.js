// Player input: mouse + keyboard, selection, move / attack / shove / wait,
// undo-before-acting, and the hover preview that prices every tradeoff.
'use strict';

function moveBudget(u) {
  if (!u || !u.alive || u.side !== 'player') return 0;
  if (!u.moved) return u.move;
  if (u.type === 'courier' && u.acted && !u.swiftUsed) return u.swift || 0; // swift step
  return 0;
}
function effectiveHover() {
  return inGrid(G.hover.x, G.hover.y) ? G.hover : G.cursor;
}

// What would clicking the hovered tile do? Render + forecast both read this.
function currentPreview() {
  if (G.phase !== 'player' || G.busy) return null;
  const sel = byId(G.units, G.selectedId);
  if (!sel || !sel.alive) return null;
  const h = effectiveHover();
  if (!inGrid(h.x, h.y)) return null;
  const block = blockAt(G.blocks, h.x, h.y);
  if (block && !sel.acted && dist(sel, block) === 1) {
    const forecast = shoveForecast(sel, block);
    if (forecast.out.legal) return { kind: 'shove', block, forecast };
    return null;
  }
  const target = unitAt(G.units, h.x, h.y);
  if (target && target.side === 'enemy' && !sel.acted &&
      canAttackFrom(G.units, G.blocks, sel, sel.x, sel.y, target)) {
    const dmg = calcDamage(G.units, sel, target);
    return { kind: 'attack', target, dmg, kill: dmg >= target.hp };
  }
  const budget = moveBudget(sel);
  if (budget > 0 && !target && !block) {
    const reach = reachable(G.units, G.blocks, sel, budget);
    const node = reach.get(key(h.x, h.y));
    if (node && node.d > 0) return { kind: 'move', path: pathTo(reach, h.x, h.y) };
  }
  return null;
}

function selectUnit(id, silent) {
  const u = byId(G.units, id);
  if (!u || !u.alive || u.side !== 'player') return;
  G.selectedId = id;
  G.cursor = { x: u.x, y: u.y };
  if (!silent) SFX.select();
}
function selectNext() {
  const ready = G.units.filter(u => u.alive && u.side === 'player' && !u.acted);
  if (ready.length) selectUnit(ready[0].id, true);
}
function afterAction(sel) {
  sel.acted = true;
  G.undo = null;
  refreshIntents();
  if (checkEnd()) return;
  if (sel.type === 'courier' && !sel.swiftUsed && moveBudget(sel) > 0) {
    pushLog(sel.name + ' the Courier may still move ' + moveBudget(sel) + ' — swift step.');
    return; // stay selected
  }
  selectNext();
}

function doMove(sel, x, y) {
  const swift = sel.moved; // second move only happens for the Courier
  if (!swift) G.undo = { unitId: sel.id, x: sel.x, y: sel.y };
  sel.x = x; sel.y = y;
  if (swift) sel.swiftUsed = true; else sel.moved = true;
  G.cursor = { x, y };
  SFX.move();
  // Stepping onto the gold gate is leaving: safe, final, counted.
  if (G.exits && G.exits.some(e => e.x === x && e.y === y)) {
    sel.escaped = true; sel.alive = false; sel.acted = true;
    G.undo = null;
    addFloat(x, y, 'OUT!', '#a86e0e', true);
    burst(x, y, '#d9a521', 20);
    pushLog(sel.name + ' is through the gate — safe.');
    refreshIntents();
    if (!checkEnd()) selectNext();
    return;
  }
  pushLog(sel.name + ' moves' + (swift ? ' again (swift step).' : '. Undo is free until acting.'));
  refreshIntents();
}
function doAttack(sel, target) {
  const dmg = calcDamage(G.units, sel, target);
  sel.lx = Math.sign(target.x - sel.x); sel.ly = Math.sign(target.y - sel.y);
  sel.lunge = 1;
  if (sel.range > 1) SFX.shoot(); else SFX.hit();
  applyDamage(target, dmg, sel.name + ' struck', sel);
  pushLog(sel.name + ' hits ' + TYPES[target.type].label + ' for ' + dmg +
    (sel.type === 'thrower' && target.pinned ? ' (pinned prey +2).' : '.'));
  afterAction(sel);
}
function doShove(sel, block) {
  const out = shoveOutcome(G.units, G.blocks, sel, block);
  if (!out.legal) return;
  block.x = out.end.x; block.y = out.end.y;
  G.stats.shoves++;
  G.shake = 0.55;
  SFX.shove();
  burst(block.x, block.y, '#c9b995', 16);
  if (out.crush) {
    const v = byId(G.units, out.crush.targetId);
    G.stats.crushes++;
    setTimeout(() => SFX.crush(), 160);
    applyDamage(v, out.crush.dmg, 'crushed by a shoved block');
    if (v.alive && out.crush.pin) {
      v.pinned = true; G.stats.pins++;
    }
    G.banner = { text: 'CRUSH −' + out.crush.dmg +
      (out.crush.pin && v.alive ? ' · PINNED' : ''), t: 0, dur: 1.25 };
    pushLog(sel.name + ' shoves the block — CRUSH ' + TYPES[v.type].label +
      ' −' + out.crush.dmg + (out.crush.pin && v.alive ? ', pinned.' : '.'));
  } else {
    pushLog(sel.name + ' shoves the cover ' + out.path.length +
      (out.path.length === 1 ? ' tile.' : ' tiles.'));
  }
  afterAction(sel);
}
function doWait(sel) {
  pushLog(sel.name + ' holds position behind cover.');
  afterAction(sel);
}
function doUndo() {
  if (!G.undo || G.phase !== 'player' || G.busy) return;
  const u = byId(G.units, G.undo.unitId);
  if (!u || u.acted) return;
  u.x = G.undo.x; u.y = G.undo.y; u.moved = false;
  G.undo = null;
  selectUnit(u.id, true);
  pushLog(u.name + ' steps back. Move undone.');
  refreshIntents();
}

function handleButton(id) {
  audioInit();
  if (id === 'end') { runEnemyPhase(); return; }
  if (id === 'undo') { doUndo(); return; }
  if (id === 'restart' || id === 'result-again') { loadMap(G.mapIdx); return; }
  if (id === 'result-next') { loadMap(Math.min(MAPS.length - 1, G.mapIdx + 1)); return; }
  if (id.startsWith('map')) {
    const i = Number(id.slice(3));
    if (i + 1 <= G.unlocked) loadMap(i);
  }
}

function clickTile(x, y) {
  if (G.phase !== 'player' || G.busy || !inGrid(x, y)) return;
  G.cursor = { x, y };
  G.hover = { x, y };
  const sel = byId(G.units, G.selectedId);
  const clicked = unitAt(G.units, x, y);
  if (clicked && clicked.side === 'player') {
    if (sel && clicked.id === sel.id && !sel.acted) doWait(sel);
    else selectUnit(clicked.id);
    return;
  }
  if (!sel || !sel.alive) return;
  const preview = currentPreview();
  if (preview && preview.kind === 'shove') { doShove(sel, preview.block); return; }
  if (preview && preview.kind === 'attack') { doAttack(sel, preview.target); return; }
  if (preview && preview.kind === 'move') { doMove(sel, x, y); return; }
  if (clicked && clicked.side === 'enemy') {
    // explain why not: out of range, or cover in the lane
    const d = dist(sel, clicked);
    if (sel.acted) pushLog(sel.name + ' has already acted.');
    else if (d > sel.range) pushLog(TYPES[clicked.type].label + ' is out of ' +
      sel.name + '’s range (' + sel.range + '). Move closer or shove cover.');
    else {
      const b = losBlocker(sel.x, sel.y, clicked.x, clicked.y, G.blocks);
      pushLog(b && !b.wall
        ? 'No shot — a stone block is in the lane. Shove it or step around.'
        : 'No clear shot from here.');
      SFX.blocked();
    }
  }
}

function canvasPos(ev, canvas) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - r.left) * (W / r.width),
    y: (ev.clientY - r.top) * (H / r.height),
  };
}
function tileFromPos(p) {
  return {
    x: Math.floor((p.x - BX) / TILE),
    y: Math.floor((p.y - BY) / TILE),
  };
}

function attachInput(canvas) {
  canvas.addEventListener('mousemove', ev => {
    const p = canvasPos(ev, canvas);
    const t = tileFromPos(p);
    G.hover = inGrid(t.x, t.y) ? t : { x: -1, y: -1 };
    const b = BUTTONS.find(b => p.x >= b.x && p.x <= b.x + b.w &&
      p.y >= b.y && p.y <= b.y + b.h);
    G.hoverBtn = b ? b.id : null;
    canvas.style.cursor = b && b.enabled ? 'pointer' : 'default';
  });
  canvas.addEventListener('click', ev => {
    audioInit();
    const p = canvasPos(ev, canvas);
    const b = BUTTONS.find(b => b.enabled && p.x >= b.x && p.x <= b.x + b.w &&
      p.y >= b.y && p.y <= b.y + b.h);
    if (b) { handleButton(b.id); return; }
    const t = tileFromPos(p);
    clickTile(t.x, t.y);
  });
  window.addEventListener('keydown', ev => {
    audioInit();
    const k = ev.key.toLowerCase();
    const dirs = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1],
                   arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
    if (dirs[k]) {
      ev.preventDefault();
      G.cursor = {
        x: Math.max(0, Math.min(COLS - 1, G.cursor.x + dirs[k][0])),
        y: Math.max(0, Math.min(ROWS - 1, G.cursor.y + dirs[k][1])),
      };
      G.hover = { ...G.cursor };
    } else if (k === 'enter') {
      clickTile(G.cursor.x, G.cursor.y);
    } else if (k === 'tab') {
      ev.preventDefault();
      const ready = G.units.filter(u => u.alive && u.side === 'player' && !u.acted);
      if (ready.length) {
        const idx = ready.findIndex(u => u.id === G.selectedId);
        selectUnit(ready[(idx + 1) % ready.length].id);
      }
    } else if (k === 'e') runEnemyPhase();
    else if (k === 'u') doUndo();
    else if (k === 'r') loadMap(G.mapIdx);
    else if (k === ' ') {
      ev.preventDefault();
      const sel = byId(G.units, G.selectedId);
      if (sel && !sel.acted && G.phase === 'player' && !G.busy) doWait(sel);
    } else if (['1', '2', '3', '4', '5', '6'].includes(k)) {
      const i = Number(k) - 1;
      if (i + 1 <= G.unlocked) loadMap(i);
    } else if (k === 'escape') {
      G.hover = { x: -1, y: -1 };
    }
  });
}
