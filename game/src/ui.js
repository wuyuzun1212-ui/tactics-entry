// UI: title bar, turn-order rail, selected-unit card, forecast box, buttons,
// log strip, banners and the settlement panel. Buttons register themselves
// in BUTTONS each frame so input.js can hit-test the last drawn frame.
'use strict';

let BUTTONS = [];
function button(c, id, x, y, w, h, label, opts) {
  opts = opts || {};
  const enabled = opts.enabled !== false;
  BUTTONS.push({ id, x, y, w, h, enabled });
  const hot = G.hoverBtn === id && enabled;
  c.fillStyle = !enabled ? '#c9b995' : (opts.bg || TERRA);
  c.fillStyle = !enabled ? '#c9b995' : (hot ? (opts.hot || '#d96f47') : (opts.bg || TERRA));
  rr(c, x, y, w, h, 10); c.fill();
  c.strokeStyle = 'rgba(46,36,24,0.6)'; c.lineWidth = 2; c.stroke();
  c.fillStyle = enabled ? (opts.fg || '#fff6e2') : '#8a7a5c';
  c.font = '800 ' + (opts.size || 16) + 'px Verdana, sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(label, x + w / 2, y + h / 2 + 1);
}
function wrapText(c, text, x, y, maxW, lineH, maxLines) {
  const words = String(text).split(' ');
  let line = '', lines = 0;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (c.measureText(test).width > maxW && line) {
      c.fillText(line, x, y + lines * lineH);
      lines++; line = w;
      if (maxLines && lines >= maxLines) return lines;
    } else line = test;
  }
  if (line) { c.fillText(line, x, y + lines * lineH); lines++; }
  return lines;
}

function drawTopBar(c) {
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.fillStyle = INK;
  c.font = '900 44px Georgia, "Times New Roman", serif';
  c.fillText('SHOVE THE SHELTER', 30, 52);
  c.fillStyle = TEAL; c.fillRect(32, 62, 428, 5);
  c.fillStyle = '#6b5636';
  c.font = 'italic 600 17px Georgia, serif';
  c.fillText('Is one turn worth 4 HP?', 32, 92);
  // map + turn + objective, right of title
  const m = MAPS[G.mapIdx];
  const enemiesLeft = G.units.filter(u => u.alive && u.side === 'enemy').length;
  c.textAlign = 'right';
  c.fillStyle = INK; c.font = '800 19px Verdana, sans-serif';
  c.fillText('COURTYARD ' + (G.mapIdx + 1) + '/' + MAPS.length + ' · ' + m.name, 1246, 40);
  c.font = '700 16px Verdana, sans-serif'; c.fillStyle = '#6b5636';
  const phaseText = G.phase === 'player' ? 'YOUR MOVE' :
    G.phase === 'enemy' ? 'RAIDERS ACT' : 'SETTLED';
  const escaped = G.units.filter(u => u.escaped).length;
  c.fillText('TURN ' + G.turn + '  ·  ' + phaseText + '  ·  ' +
    (m.exits && m.exits.length ? 'out ' + escaped + ' of ' + G.playerTotal : 'raiders left ' + enemiesLeft), 1246, 66);
  pill(c, 1132, 90, 'OBJECTIVE: ' + (m.objective || 'CLEAR THE COURTYARD'), TEAL, '#eafff8', 12);
  if (G.mapIdx === 0) {
    pill(c, 742, 90, 'SPEED MEDAL ≤3 TURNS · PERFECT RESCUE = NO DAMAGE',
      '#8a6410', '#fff8ea', 12);
  }
}

function drawPanel(c) {
  BUTTONS = BUTTONS.filter(b => b.id.startsWith('result'));
  const x = PANEL_X, w = PANEL_W;
  c.fillStyle = 'rgba(90,60,30,0.22)';
  rr(c, x + 4, BY - 6, w, ROWS * TILE + 20, 14); c.fill();
  c.fillStyle = '#f8efdb';
  rr(c, x, BY - 12, w, ROWS * TILE + 24, 14); c.fill();
  c.strokeStyle = '#b99a63'; c.lineWidth = 2; c.stroke();
  const ix = x + 20, iw = w - 40;
  let y = BY + 8;

  // --- turn order rail ---
  c.fillStyle = INK; c.font = '800 13px Verdana, sans-serif';
  c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText('TURN ORDER — YOU, THEN THE RAIDERS', ix, y);
  y += 16;
  const order = G.units.filter(u => u.alive);
  const slot = Math.min(52, iw / Math.max(1, order.length));
  order.forEach((u, i) => {
    const cx = ix + slot * i + slot / 2, cy = y + 26;
    const acted = u.side === 'player' ? u.acted : G.phase !== 'player';
    c.save();
    c.beginPath(); c.arc(cx, cy, 23, 0, Math.PI * 2); c.clip();
    c.fillStyle = u.side === 'player' ? '#dcefe9' : '#f3ddd2';
    c.fillRect(cx - 23, cy - 23, 46, 46);
    if (acted) c.globalAlpha = 0.45;
    drawFigure(c, u, cx, cy + 12, 44);
    c.restore();
    c.strokeStyle = u.id === G.selectedId ? MUSTARD :
      (u.side === 'player' ? TEAL : RUST);
    c.lineWidth = u.id === G.selectedId ? 4 : 2.4;
    c.beginPath(); c.arc(cx, cy, 23, 0, Math.PI * 2); c.stroke();
    c.font = '800 10px Verdana, sans-serif'; c.textAlign = 'center';
    c.fillStyle = INK;
    const short = { crossbow: 'Xbow', raider: 'Raider', skirmisher: 'Skirm', brute: 'Brute', sentry: 'Sentry' };
    c.fillText(u.side === 'player' ? u.name : short[u.type], cx, cy + 34);
    c.fillStyle = u.side === 'player' ? TEAL : RUST;
    c.fillText(u.hp + ' HP', cx, cy + 46);
  });
  y += 78;

  // --- selected unit card ---
  const sel = byId(G.units, G.selectedId);
  c.fillStyle = '#efe0c0'; rr(c, ix, y, iw, 92, 10); c.fill();
  c.strokeStyle = '#c9ae7c'; c.lineWidth = 1.6; c.stroke();
  if (sel && sel.alive) {
    const t = TYPES[sel.type];
    c.save();
    c.beginPath(); c.arc(ix + 42, y + 46, 36, 0, Math.PI * 2); c.clip();
    c.fillStyle = '#dcefe9'; c.fillRect(ix + 6, y + 10, 72, 72);
    drawFigure(c, sel, ix + 42, y + 62, 72);
    c.restore();
    c.strokeStyle = TEAL; c.lineWidth = 2.6;
    c.beginPath(); c.arc(ix + 42, y + 46, 36, 0, Math.PI * 2); c.stroke();
    c.textAlign = 'left'; c.fillStyle = INK;
    c.font = '900 21px Georgia, serif';
    c.fillText(sel.name + ' the ' + t.label, ix + 90, y + 24);
    c.font = '700 13.5px Verdana, sans-serif'; c.fillStyle = '#5d4a2e';
    c.fillText('HP ' + sel.hp + '/' + sel.maxhp + ' · MOVE ' + sel.move +
      ' · RNG ' + sel.range + ' · DMG ' + sel.dmg +
      ' · SHOVE ' + t.shove, ix + 90, y + 46);
    c.font = '600 13px Verdana, sans-serif';
    wrapText(c, sel.ability || t.ability, ix + 90, y + 66, iw - 100, 16, 2);
  }
  y += 104;

  // --- forecast box: the tradeoff, in words ---
  c.fillStyle = '#2e2418'; rr(c, ix, y, iw, 108, 10); c.fill();
  c.strokeStyle = MUSTARD; c.lineWidth = 2; c.stroke();
  c.fillStyle = MUSTARD; c.font = '800 13px Verdana, sans-serif';
  c.textAlign = 'left';
  c.fillText(G.phase === 'enemy' && G.strike
    ? 'SETTLEMENT — AS PROMISED' : 'FORECAST — READ THE TRADEOFF', ix + 14, y + 20);
  drawForecast(c, ix + 14, y + 42, iw - 28);
  y += 118;

  // --- actions ---
  const canEnd = G.phase === 'player' && !G.busy;
  button(c, 'end', ix, y, iw, 46,
    G.phase === 'enemy' ? 'RAIDERS ACTING…' : 'END TURN  ▸  raiders act as shown',
    { enabled: canEnd, size: 17 });
  y += 54;
  button(c, 'undo', ix, y, iw / 2 - 6, 34, 'UNDO MOVE (U)',
    { enabled: !!G.undo && G.phase === 'player' && !G.busy, bg: '#37547e', hot: '#47699c', size: 14 });
  button(c, 'restart', ix + iw / 2 + 6, y, iw / 2 - 6, 34, 'RESTART (R)',
    { bg: '#6e6455', hot: '#857a68', size: 14 });
  y += 42;
  // courtyard tabs: 1–3, then the mirrored Remix 4–6
  for (let i = 0; i < MAPS.length; i++) {
    const bw = (iw - 16) / 3;
    const locked = i + 1 > G.unlocked;
    const stars = G.stars[i] ? ' ' + '★'.repeat(G.stars[i]) : '';
    button(c, 'map' + i, ix + (i % 3) * (bw + 8), y + Math.floor(i / 3) * 40, bw, 32,
      locked ? (i + 1) + ' · LOCKED'
        : (i + 1) + (i >= 3 ? ' REMIX' : '') + stars,
      { enabled: !locked, size: 13,
        bg: i === G.mapIdx ? TEAL : '#8a7a5c', hot: '#1f9a8c' });
  }
  y += 80;
  // content strip: the systems in the game, counted honestly, big enough
  // to read on the contact sheet (this replaced a line of small print).
  c.fillStyle = '#2e2418'; rr(c, ix, y, iw, 30, 8); c.fill();
  c.strokeStyle = MUSTARD; c.lineWidth = 1.6; c.stroke();
  c.fillStyle = '#ffd76a'; c.font = '800 13px Verdana, sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('4 DEFENDERS · 5 RAIDER KINDS · CRUSH & PIN · 2 MEDALS',
    x + w / 2, y + 16);
}

// Forecast, halved: the board carries the numbers (intent pills, crush
// pill, exposed pill); this box only names the trade in at most 3 lines.
function drawForecast(c, x, y, maxW) {
  const preview = typeof currentPreview === 'function' ? currentPreview() : null;
  const sel = byId(G.units, G.selectedId);
  c.textAlign = 'left'; c.textBaseline = 'middle';
  let ly = y;
  const line = (text, color, size, bold) => {
    c.font = (bold ? '800 ' : '600 ') + (size || 15) + 'px Verdana, sans-serif';
    c.fillStyle = color;
    ly += wrapText(c, text, x, ly, maxW, (size || 15) + 5, 2) * ((size || 15) + 5);
  };
  if (G.phase === 'enemy') {
    const s = G.strike;
    if (s) {
      line(s.sourceLabel + ' hits ' + s.targetName + ': ' +
        s.before + ' → ' + s.after + ' HP (−' + s.dmg + ').', '#ff9a7a', 16, true);
      const safe = G.units.find(u => u.alive && u.side === 'player' &&
        u.id !== s.targetId && G.shadow && G.shadow.has(key(u.x, u.y)));
      line(safe ? safe.name + ' stands in the new shadow — safe.'
        : 'Exactly as the arrows promised.', '#7fe3f2', 14, true);
    } else {
      line('The raiders act exactly as their arrows promised.', '#f6ead2', 15, true);
    }
    return;
  }
  if (preview && preview.kind === 'shove' && sel) {
    const { out, exposed } = preview.forecast;
    if (out.crush) {
      const v = byId(G.units, out.crush.targetId);
      line(sel.name + ' shoves: CRUSH ' + TYPES[v.type].label + ' −' +
        out.crush.dmg + (out.crush.pin ? ' · PINNED.' : ' — too big to pin.'),
        '#ffd76a', 15.5, true);
      // the chain is the point: a pinned raider is Sela's +2 prey
      const sela = G.units.find(u => u.alive && u.side === 'player' &&
        u.type === 'thrower' && !u.acted && u.id !== sel.id);
      // only promise the chain if Sela can actually reach a firing tile
      // on the post-shove board this turn (move + range + clear lane)
      const chain = sela && v.hp - out.crush.dmg > 0 && (() => {
        const cb = G.blocks.map(bl => bl === preview.block
          ? { x: out.end.x, y: out.end.y } : bl);
        const reach = reachable(G.units, cb, sela, moveBudget(sela));
        return [...reach.values()].some(t2 =>
          canAttackFrom(G.units, cb, sela, t2.x, t2.y, v));
      })();
      if (chain) {
        line('Then Sela: pinned prey +2 — her tile hits −5.', '#7fe3f2', 14, true);
      }
    } else {
      line(sel.name + ' SHOVES the block ' + out.path.length +
        (out.path.length === 1 ? ' tile' : ' tiles') +
        (G.exits && G.exits.length ? ' — the shadow moves.' : '.'), '#f6ead2', 15.5, true);
    }
    const route = preview.forecast.safeRoute;
    if (exposed) {
      const t = byId(G.units, exposed.targetId);
      line('⚠ ' + t.name + ' exposed: −' + exposed.dmg + ' at end of turn' +
        (exposed.kill ? ' — DOWN.' : '.'), '#ff9a7a', 15, true);
    } else if (preview.forecast.afterHits && preview.forecast.afterHits.length) {
      const hit = preview.forecast.afterHits[0];
      const t = byId(G.units, hit.targetId);
      line('Price: ' + t.name + ' −' + hit.dmg + ' at end of turn' +
        (hit.kill ? ' — DOWN.' : '.'), '#ff9a7a', 15, true);
    } else if (!out.crush) {
      line('The lane stays covered — no new shot opens.', '#8fd8c8', 14);
    }
    if (route) {
      line('Cyan route: ' + route.name + ' safe in ' + route.steps +
        (route.steps === 1 ? ' tile.' : ' tiles.'), '#7fe3f2', 14, true);
    } else if (MAPS[G.mapIdx].decision) {
      line('PUSH: SPEED MEDAL · HOLD: PERFECT RESCUE', '#ffd76a', 14.5, true);
    }
    return;
  }
  if (preview && preview.kind === 'attack' && sel) {
    const e = preview.target;
    if (sel.type === 'thrower' && e.pinned) {
      line('CHAIN: pinned prey +2 — Sela hits −' + preview.dmg +
        ' (' + e.hp + ' → ' + Math.max(0, e.hp - preview.dmg) + ')' +
        (preview.kill ? ' KILL.' : '.'), '#ffd76a', 15.5, true);
    } else {
      line(sel.name + ' hits ' + TYPES[e.type].label + ' −' + preview.dmg +
        ' (' + e.hp + ' → ' + Math.max(0, e.hp - preview.dmg) + ')' +
        (preview.kill ? ' KILL.' : '.'), '#f6ead2', 15.5, true);
    }
    line('Click to strike — that ends ' + sel.name + '’s action.', '#c9b995', 13);
    return;
  }
  if (preview && preview.kind === 'move' && sel) {
    const dest = preview.path[preview.path.length - 1];
    const toGate = G.exits && G.exits.some(e => e.x === dest.x && e.y === dest.y);
    line(toGate ? sel.name + ' through the gold gate — safe for good.'
      : 'Move ' + sel.name + ' ' + (preview.path.length - 1) +
        ' tiles. Attack or shove after; undo is free.', '#f6ead2', 14.5, true);
    return;
  }
  const mapDef = MAPS[G.mapIdx];
  if (mapDef.decision && G.turn === 1 && !G.stats.shoves) {
    mapDef.decision.slice(0, 2).forEach((s, i) =>
      line(s, i === 0 ? '#ffd76a' : '#8fd8c8', 13.5, true));
    return;
  }
  // default: worst promise only — every arrow on the board is exact
  const foes = G.units.filter(u => u.alive && u.side === 'enemy');
  const hits = foes.map(e => ({ e, plan: G.intents[e.id] }))
    .filter(o => o.plan && o.plan.kind === 'hit')
    .sort((a, b) => b.plan.dmg - a.plan.dmg);
  if (hits.length) {
    const { e, plan } = hits[0];
    const t = byId(G.units, plan.targetId);
    line('Worst: ' + TYPES[e.type].label + ' → ' + t.name + ' −' + plan.dmg +
      (plan.kill ? ' KILL' : '') + ' if you end turn.', '#ff9a7a', 14.5, true);
    line(hits.length + (hits.length === 1 ? ' raider threatens' : ' raiders threaten') +
      ' — arrows on the board are exact.', '#c9b995', 13);
  } else if (foes.some(e => G.intents[e.id] && G.intents[e.id].kind === 'blocked')) {
    line('Cover blocks every shot. Shove it, and that changes.', '#8fd8c8', 14.5, true);
  } else {
    line('No raider can hit this turn. They advance as shown.', '#c9b995', 14);
  }
}

function drawBottomBar(c) {
  const x = 22, y = BY + ROWS * TILE + 22, w = COLS * TILE + 24;
  c.fillStyle = '#f8efdb'; rr(c, x, y, w, 52, 10); c.fill();
  c.strokeStyle = '#b99a63'; c.lineWidth = 1.8; c.stroke();
  c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillStyle = INK; c.font = '700 14.5px Verdana, sans-serif';
  const last = G.log[G.log.length - 1] || '';
  wrapText(c, last, x + 16, y + 16, w - 32, 18, 1);
  c.fillStyle = '#6b5636'; c.font = '600 12.5px Verdana, sans-serif';
  c.fillText('Click / arrows+Enter · Tab next defender · E end turn · U undo · R restart · 1–6 courtyard',
    x + 16, y + 38);
}

function drawBanner(c) {
  const b = G.banner;
  const a = Math.min(1, b.t * 4, (b.dur - b.t) * 3);
  c.save(); c.globalAlpha = Math.max(0, a);
  // top-of-board banner: one big label that never covers the action
  c.fillStyle = 'rgba(46,36,24,0.9)';
  rr(c, 270, 128, 500, 56, 14); c.fill();
  c.strokeStyle = MUSTARD; c.lineWidth = 2.4; c.stroke();
  c.fillStyle = '#fff3d6'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '900 32px Georgia, serif';
  c.fillText(b.text, 520, 157);
  c.restore();
}

function drawResult(c) {
  const r = G.result;
  if (!r) return;
  // Courtyard 1 win: the settlement is the decision itself — PUSH vs HOLD
  // on the same cropped board (compare.js), not a star rating.
  if (r.rescue && r.win && G.mapIdx === 0 &&
      typeof drawCompareResult === 'function' && drawCompareResult(c)) return;
  c.fillStyle = 'rgba(46,36,24,0.32)';
  c.fillRect(0, 0, W, H);
  const x = 786, y = 150, w = 464, h = 420; // over the side panel: board stays visible
  c.fillStyle = '#f8efdb'; rr(c, x, y, w, h, 18); c.fill();
  c.strokeStyle = r.win ? TEAL : RUST; c.lineWidth = 4; c.stroke();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = r.win ? TEAL : RUST;
  c.font = '900 46px Georgia, serif';
  c.fillText(r.rescue
    ? (r.win ? 'BOTH OUT ✓' : (r.downName || 'Someone') + ' IS DOWN')
    : (r.win ? 'COURTYARD CLEARED' : 'THE COURTYARD FALLS'), x + w / 2, y + 62);
  if (r.win) {
    c.font = '54px Verdana, sans-serif'; c.fillStyle = MUSTARD;
    c.fillText('★★★'.slice(0, r.stars) + '☆☆☆'.slice(0, 3 - r.stars), x + w / 2, y + 132);
  }
  c.fillStyle = INK; c.font = '700 19px Verdana, sans-serif';
  const esc = G.units.filter(u => u.escaped);
  const lines = r.rescue ? (r.win ? [
    'Both through the gold gate in ' + r.turns + ' turns (par ' + MAPS[G.mapIdx].par + ')',
    esc.map(u => u.name + ' ' + u.hp + '/' + u.maxhp + ' HP').join(' · ') +
      ' · ' + G.stats.shoves + (G.stats.shoves === 1 ? ' shove' : ' shoves'),
    'Push or hold — both routes were priced on the board.',
    'The other way out: both out in 4, no damage.',
  ] : [
    (r.downName || 'Someone') + ' went down on turn ' + r.turns + '. The promise was both.',
    'Red tiles are bolt lanes. Green tiles are where the block’s shadow falls.',
    'Push the cover to whoever has to cross.',
  ]) : r.win ? [
    MAPS[G.mapIdx].name + ' settled in ' + r.turns + ' turns (par ' + MAPS[G.mapIdx].par + ')',
    r.standing + ' of 4 defenders standing · ' + r.hpLeft + ' HP left in the squad',
    G.stats.shoves + (G.stats.shoves === 1 ? ' block' : ' blocks') + ' shoved · ' +
      G.stats.crushes + (G.stats.crushes === 1 ? ' crush' : ' crushes') + ' · ' +
      G.stats.pins + (G.stats.pins === 1 ? ' pin' : ' pins'),
    r.stars === 3 ? 'Perfect shelter, perfectly shoved.' :
      r.stars === 2 ? 'The tiles remember. One more push for perfection.' :
      'Cleared — but the cover paid for it.',
  ] : [
    'Every defender is down on turn ' + r.turns + '.',
    'The arrows never lied. Shelter first, shove second.',
    G.stats.shoves + (G.stats.shoves === 1 ? ' block' : ' blocks') + ' shoved · ' +
      G.stats.crushes + (G.stats.crushes === 1 ? ' crush' : ' crushes'),
  ];
  lines.forEach((s, i) => {
    let size = 19;
    c.font = '700 ' + size + 'px Verdana, sans-serif';
    while (c.measureText(s).width > w - 36 && size > 13) {
      size -= 1; c.font = '700 ' + size + 'px Verdana, sans-serif';
    }
    c.fillText(s, x + w / 2, y + 188 + i * 34);
  });
  const by = y + h - 84;
  if (r.win && G.mapIdx < MAPS.length - 1) {
    button(c, 'result-next', x + 24, by, 202, 54, 'NEXT ▸',
      { bg: TEAL, hot: '#1f9a8c', size: 17 });
    button(c, 'result-again', x + w - 226, by, 202, 54, 'PLAY AGAIN',
      { bg: '#6e6455', hot: '#857a68', size: 16 });
  } else {
    button(c, 'result-again', x + w / 2 - 150, by, 300, 54,
      r.win ? 'PLAY AGAIN' : 'TRY AGAIN', { size: 18 });
  }
}
