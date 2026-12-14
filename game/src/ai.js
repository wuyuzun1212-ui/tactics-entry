// Enemy phase execution + shared damage/settlement. Execution recomputes the
// same planEnemy() the intent arrows simulated, one raider at a time, so the
// telegraph is a promise: if you change nothing, exactly that happens.
'use strict';

const wait = ms => new Promise(r => setTimeout(r, window.__fast ? Math.min(ms, 40) : ms));

function applyDamage(target, dmg, label, source) {
  const before = target.hp;
  target.hp -= dmg;
  target.flash = 1;
  // A ranged hit settles in the open: the bolt's line stays drawn from the
  // shooter to the body it found, with the HP it took off written over the
  // target's head (12 → 8 / −4) — the forecast, redeemed. Melee and crush
  // keep the plain damage float; the lunge and the stone already tell it.
  if (source && source.range > 1 && source !== target) {
    G.strike = {
      x1: source.x, y1: source.y, x2: target.x, y2: target.y,
      targetId: target.id, targetName: target.name,
      sourceLabel: TYPES[source.type].label,
      before, after: Math.max(0, target.hp), dmg, t: 0,
    };
  } else {
    addFloat(target.x, target.y, '−' + dmg, target.side === 'player' ? RUST : '#a86e0e', dmg >= 4);
  }
  burst(target.x, target.y, target.side === 'player' ? '#d9573b' : '#d9a521', 12);
  if (target.hp <= 0 && target.alive) {
    target.alive = false;
    addFloat(target.x, target.y, 'DOWN', RUST, true);
    burst(target.x, target.y, '#8a7a5c', 22);
    pushLog((target.side === 'player' ? target.name : TYPES[target.type].label) +
      ' is down' + (label ? ' — ' + label : '') + '.');
  }
}

function checkEnd() {
  if (G.phase === 'over') return true;
  const enemies = G.units.filter(u => u.alive && u.side === 'enemy');
  const players = G.units.filter(u => u.alive && u.side === 'player');
  // Rescue courtyards: everybody out the gate wins; anybody down loses,
  // because the promise was both of them.
  if (G.exits && G.exits.length) {
    const escaped = G.units.filter(u => u.escaped);
    const down = G.units.filter(u => u.side === 'player' && !u.alive && !u.escaped);
    if (escaped.length >= G.playerTotal) {
      const hpLeft = escaped.reduce((s, u) => s + u.hp, 0);
      const pipSafe = escaped.every(u => u.hp === u.maxhp || u.name !== 'Pip');
      let stars = 1 + (G.turn <= MAPS[G.mapIdx].par ? 1 : 0) + (pipSafe ? 1 : 0);
      G.phase = 'over';
      G.result = { win: true, rescue: true, turns: G.turn, standing: escaped.length,
                   hpLeft, stars: Math.max(1, Math.min(3, stars)) };
      G.unlocked = Math.max(G.unlocked, Math.min(MAPS.length, G.mapIdx + 2));
      G.stars[G.mapIdx] = Math.max(G.stars[G.mapIdx] || 0, G.result.stars);
      writeSave(); SFX.win();
      pushLog('Both out in ' + G.turn + ' turns.');
      refreshIntents();
      return true;
    }
    if (down.length) {
      G.phase = 'over';
      G.result = { win: false, rescue: true, turns: G.turn, standing: escaped.length,
                   hpLeft: 0, stars: 0, downName: down[0].name };
      SFX.lose(); refreshIntents();
      return true;
    }
    return false;
  }
  if (enemies.length === 0) {
    const standing = players.length;
    const hpLeft = players.reduce((s, u) => s + u.hp, 0);
    let stars = 1 + (standing === 4 ? 1 : 0) + (G.turn <= MAPS[G.mapIdx].par ? 1 : 0);
    stars = Math.max(1, Math.min(3, stars));
    G.phase = 'over';
    G.result = { win: true, turns: G.turn, standing, hpLeft, stars };
    G.unlocked = Math.max(G.unlocked, Math.min(MAPS.length, G.mapIdx + 2));
    G.stars[G.mapIdx] = Math.max(G.stars[G.mapIdx] || 0, stars);
    writeSave();
    SFX.win();
    pushLog('Courtyard cleared in ' + G.turn + ' turns.');
    refreshIntents();
    return true;
  }
  if (players.length === 0) {
    G.phase = 'over';
    G.result = { win: false, turns: G.turn, standing: 0, hpLeft: 0, stars: 0 };
    SFX.lose();
    refreshIntents();
    return true;
  }
  return false;
}

async function runEnemyPhase() {
  if (G.phase !== 'player' || G.busy) return;
  G.phase = 'enemy'; G.busy = true; G.undo = null;
  G.banner = { text: 'RAIDERS ACT', t: 0, dur: 0.85 };
  await wait(650);
  for (const e of G.units.filter(u => u.side === 'enemy')) {
    if (!e.alive || G.phase === 'over') continue;
    const plan = planEnemy(G.units, G.blocks, e);
    const wasPinned = e.pinned;
    if (plan.moveTo.x !== e.x || plan.moveTo.y !== e.y) {
      e.x = plan.moveTo.x; e.y = plan.moveTo.y;
      SFX.move();
      await wait(420);
    }
    if (plan.kind === 'hit') {
      const t = byId(G.units, plan.targetId);
      if (t && t.alive) {
        e.lx = Math.sign(t.x - e.x); e.ly = Math.sign(t.y - e.y); e.lunge = 1;
        if (e.range > 1) SFX.shoot(); else SFX.hit();
        await wait(220);
        applyDamage(t, plan.dmg, TYPES[e.type].label + ' hit ' + t.name, e);
        SFX.hurt();
        pushLog(TYPES[e.type].label + ' hits ' + t.name + ' for ' + plan.dmg + '.');
        await wait(480);
      }
    } else if (plan.kind === 'blocked') {
      addFloat(e.x, e.y, 'NO SHOT — COVER', '#6e6455', false);
      SFX.blocked();
      pushLog(TYPES[e.type].label + ' has no shot: stone cover is in the lane.');
      await wait(460);
    } else {
      pushLog(TYPES[e.type].label + (wasPinned ? ' is pinned and cannot move.' : ' advances.'));
      await wait(300);
    }
    e.pinned = false;
    if (checkEnd()) { G.busy = false; return; }
  }
  G.turn++;
  for (const u of G.units) {
    if (u.side === 'player') { u.moved = false; u.acted = false; u.swiftUsed = false; }
  }
  G.phase = 'player'; G.busy = false;
  const first = G.units.find(u => u.alive && u.side === 'player');
  if (first) { G.selectedId = first.id; G.cursor = { x: first.x, y: first.y }; }
  G.banner = { text: 'TURN ' + G.turn + ' — YOUR MOVE', t: 0, dur: 1.1 };
  pushLog('Turn ' + G.turn + '. Intent updated — read the arrows.');
  refreshIntents();
}
