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
  c.fillText('One block, two people — push the cover to him, and the bolt finds you.', 32, 92);
  // map + turn + objective, right of title
  const m = MAPS[G.mapIdx];
  const enemiesLeft = G.units.filter(u => u.alive && u.side === 'enemy').length;
  c.textAlign = 'right';
  c.fillStyle = INK; c.font = '800 19px Verdana, sans-serif';
  c.fillText('Courtyard ' + (G.mapIdx + 1) + ' · ' + m.name, 1246, 40);
  c.font = '700 16px Verdana, sans-serif'; c.fillStyle = '#6b5636';
  const phaseText = G.phase === 'player' ? 'YOUR MOVE' :
    G.phase === 'enemy' ? 'RAIDERS ACT' : 'SETTLED';
  const escaped = G.units.filter(u => u.escaped).length;
  c.fillText('TURN ' + G.turn + '  ·  ' + phaseText + '  ·  ' +
    (m.exits ? 'out ' + escaped + ' of ' + G.playerTotal : 'raiders left ' + enemiesLeft), 1246, 66);
  pill(c, 1132, 90, 'OBJECTIVE: ' + (m.objective || 'CLEAR THE COURTYARD'), TEAL, '#eafff8', 12);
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
  c.fillStyle = '#2e2418'; rr(c, ix, y, iw, 160, 10); c.fill();
  c.strokeStyle = MUSTARD; c.lineWidth = 2; c.stroke();
  c.fillStyle = MUSTARD; c.font = '800 13px Verdana, sans-serif';
  c.textAlign = 'left';
  c.fillText(G.phase === 'enemy' && G.strike
    ? 'SETTLEMENT — AS PROMISED' : 'FORECAST — READ THE TRADEOFF', ix + 14, y + 20);
  drawForecast(c, ix + 14, y + 42, iw - 28);
  y += 170;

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
  // courtyard tabs
  for (let i = 0; i < 3; i++) {
    const bw = (iw - 16) / 3;
    const locked = i + 1 > G.unlocked;
    const stars = G.stars[i] ? ' ' + '★'.repeat(G.stars[i]) : '';
    button(c, 'map' + i, ix + i * (bw + 8), y, bw, 32,
      locked ? (i + 1) + ' · LOCKED' : 'COURTYARD ' + (i + 1) + stars,
      { enabled: !locked, size: 13,
        bg: i === G.mapIdx ? TEAL : '#8a7a5c', hot: '#1f9a8c' });
  }
  y += 40;
  c.fillStyle = '#6b5636'; c.font = '600 12.5px Verdana, sans-serif';
  c.textAlign = 'center';
  c.fillText('3 courtyards · rescue, then hold · red lanes, green shadow, pushable cover', x + w / 2, y + 4);
}

function drawForecast(c, x, y, maxW) {
  const preview = typeof currentPreview === 'function' ? currentPreview() : null;
  const sel = byId(G.units, G.selectedId);
  c.textAlign = 'left'; c.textBaseline = 'middle';
  let ly = y;
  const line = (text, color, size, bold) => {
    c.font = (bold ? '800 ' : '600 ') + (size || 15) + 'px Verdana, sans-serif';
    c.fillStyle = color;
    ly += wrapText(c, text, x, ly, maxW, (size || 15) + 5, 3) * ((size || 15) + 5);
  };
  if (G.phase === 'enemy') {
    const s = G.strike;
    if (s) {
      line(s.sourceLabel + ' hits ' + s.targetName + ': ' +
        s.before + ' → ' + s.after + ' HP (−' + s.dmg + ').', '#ff9a7a', 16, true);
      const safe = G.units.find(u => u.alive && u.side === 'player' &&
        u.id !== s.targetId && G.shadow && G.shadow.has(key(u.x, u.y)));
      if (safe) {
        line(safe.name + ' stands in the new shadow — safe.', '#7fe3f2', 14, true);
      }
      line('Exactly as the arrows promised. The price is paid.', '#c9b995', 13);
    } else {
      line('The raiders act exactly as their arrows promised.', '#f6ead2', 15);
      line('Cover blocks bolts. Pinned raiders cannot move.', '#c9b995', 13);
    }
    return;
  }
  if (preview && preview.kind === 'shove' && sel) {
    const { out, exposed } = preview.forecast;
    line(out.path.length === 0 && out.crush
      ? sel.name + ' SHOVES the block into the ' +
        TYPES[byId(G.units, out.crush.targetId).type].label + '.'
      : sel.name + ' SHOVES the block ' + out.path.length +
        (out.path.length === 1 ? ' tile' : ' tiles') + '.', '#f6ead2', 16, true);
    if (out.crush) {
      const v = byId(G.units, out.crush.targetId);
      line('CRUSH: ' + TYPES[v.type].label + ' −' + out.crush.dmg + ' HP' +
        (out.crush.pin ? ' and PINNED (no move next turn).' : ' — too big to pin.'),
        '#ffd76a', 15, true);
    } else if (out.stoppedBy === 'stone') {
      line(G.exits && G.exits.length
        ? 'It stops at the channel — Pip’s shadow.'
        : 'It thuds to a stop against stone.', '#c9b995', 14);
    }
    if (exposed) {
      const t = byId(G.units, exposed.targetId);
      line('⚠ EXPOSED: ' + TYPES[exposed.enemy.type].label + ' hits ' + t.name +
        ' for ' + exposed.dmg + (exposed.kill ? ' — KILL.' : ' at end of turn.'),
        '#ff9a7a', 15, true);
    } else if (preview.forecast.afterHits && preview.forecast.afterHits.length) {
      const hit = preview.forecast.afterHits[0];
      const t = byId(G.units, hit.targetId);
      line('PRICE: ' + TYPES[hit.enemy.type].label + ' hits ' + t.name +
        ' for ' + hit.dmg + ' at end of turn' +
        (hit.kill ? ' — ' + t.name + ' goes DOWN.' : '.'), '#ff9a7a', 15, true);
    } else {
      line('The lane stays covered — no new shot opens up.', '#8fd8c8', 14);
    }
    const route = preview.forecast.safeRoute;
    if (route) {
      line('Cyan route: ' + route.name + ' reaches new shadow in ' + route.steps +
        (route.steps === 1 ? ' tile.' : ' tiles.'), '#7fe3f2', 14, true);
    } else {
      line('Click the block to shove. Shelter, or strike?', '#c9b995', 13);
    }
    // The whole decision on one line, rescue courtyard only: pay a bolt
    // for a turn, or hop the south shadow and keep everybody whole.
    if (MAPS[G.mapIdx].decision) {
      line('PUSH OUT 3 · MARA −4 / HOLD OUT 4 · SAFE', '#ffd76a', 15.5, true);
    }
    return;
  }
  if (preview && preview.kind === 'attack' && sel) {
    const e = preview.target;
    line(sel.name + ' hits ' + TYPES[e.type].label + ' for ' + preview.dmg +
      '  (' + e.hp + ' → ' + Math.max(0, e.hp - preview.dmg) + ' HP)' +
      (preview.kill ? ' — KILL.' : '.'), '#f6ead2', 16, true);
    if (sel.type === 'thrower' && e.pinned) {
      line('Pinned prey: +2 damage already included.', '#ffd76a', 14);
    }
    line('Click to strike. That ends ' + sel.name + '’s action.', '#c9b995', 13);
    return;
  }
  if (preview && preview.kind === 'move' && sel) {
    const dest = preview.path[preview.path.length - 1];
    const toGate = G.exits && G.exits.some(e => e.x === dest.x && e.y === dest.y);
    if (toGate) {
      line(sel.name + ' through the gold gate — safe for good.', '#ffd76a', 16, true);
      const other = G.units.find(u => u.alive && u.side === 'player' && u.id !== sel.id);
      if (other) {
        line(other.name + ' still has to cross. Green shadow or red lane — ' +
          'the block decides.', '#f6ead2', 14);
      }
      line('Both out wins. Anybody down loses.', '#c9b995', 13);
    } else {
      line('Move ' + sel.name + ' here (' + (preview.path.length - 1) +
        ' tiles). Still able to attack or shove after.', '#f6ead2', 15);
      line('Undo is free until ' + sel.name + ' acts.', '#c9b995', 13);
    }
    return;
  }
  // rescue courtyard, nothing hovered: price both honest solutions
  const mapDef = MAPS[G.mapIdx];
  if (mapDef.decision && G.turn === 1 && !G.stats.shoves) {
    mapDef.decision.forEach((s, i) =>
      line(s, i === 0 ? '#ffd76a' : i === 1 ? '#8fd8c8' : '#c9b995', 14, i < 2));
    return;
  }
  // default: every raider's promised move, one line each
  const foes = G.units.filter(u => u.alive && u.side === 'enemy');
  for (const e of foes) {
    const plan = G.intents[e.id];
    if (!plan) continue;
    if (plan.kind === 'hit') {
      const t = byId(G.units, plan.targetId);
      line(TYPES[e.type].label + ' → ' + t.name + ' −' + plan.dmg +
        (plan.kill ? '  KILL' : '') + '   (end turn and it happens)',
        '#ff9a7a', 14, true);
    } else if (plan.kind === 'blocked') {
      line(TYPES[e.type].label + ' — COVER BLOCKS SHOT. Shove it away and that changes.',
        '#8fd8c8', 14);
    } else {
      line(TYPES[e.type].label + (e.pinned ? ' — PINNED, cannot move.' : ' — advancing.'),
        '#c9b995', 14);
    }
  }
  if (foes.length <= 4) {
    line('Gold dots = move · red tiles = bolt lanes · green = cover shadow.',
      '#8a7a5c', 12.5);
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
  c.fillText('Click / arrows+Enter · Tab next defender · E end turn · U undo · R restart · 1–3 courtyard',
    x + 16, y + 38);
}

function drawBanner(c) {
  const b = G.banner;
  const a = Math.min(1, b.t * 4, (b.dur - b.t) * 3);
  c.save(); c.globalAlpha = Math.max(0, a);
  c.fillStyle = 'rgba(46,36,24,0.88)';
  rr(c, 240, 300, 560, 76, 14); c.fill();
  c.strokeStyle = MUSTARD; c.lineWidth = 2.4; c.stroke();
  c.fillStyle = '#fff3d6'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '900 34px Georgia, serif';
  c.fillText(b.text, 520, 338);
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
    'The shadow moved. Mara paid for Pip’s crossing.',
    'Hold instead: both out in 4.',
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
  if (r.win && G.mapIdx < 2) {
    button(c, 'result-next', x + 24, by, 202, 54, 'NEXT ▸',
      { bg: TEAL, hot: '#1f9a8c', size: 17 });
    button(c, 'result-again', x + w - 226, by, 202, 54, 'PLAY AGAIN',
      { bg: '#6e6455', hot: '#857a68', size: 16 });
  } else {
    button(c, 'result-again', x + w / 2 - 150, by, 300, 54,
      r.win ? 'PLAY AGAIN' : 'TRY AGAIN', { size: 18 });
  }
}
