// Boot: main loop, animation easing (positions lerp toward logical tiles),
// and a small debug handle used by headless playtests/screenshots.
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
attachInput(canvas);
loadSave();
loadMap(0);

let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  G.time += dt;
  const ease = Math.min(1, dt * 9);
  for (const u of G.units) {
    u.px += (u.x - u.px) * ease;
    u.py += (u.y - u.py) * ease;
    if (Math.abs(u.x - u.px) < 0.01) u.px = u.x;
    if (Math.abs(u.y - u.py) < 0.01) u.py = u.y;
    u.flash = Math.max(0, u.flash - dt * 2.6);
    u.lunge = Math.max(0, u.lunge - dt * 3.2);
  }
  for (const b of G.blocks) {
    b.px += (b.x - b.px) * Math.min(1, dt * 7);
    b.py += (b.y - b.py) * Math.min(1, dt * 7);
    if (Math.abs(b.x - b.px) < 0.01) b.px = b.x;
    if (Math.abs(b.y - b.py) < 0.01) b.py = b.y;
  }
  if (G.banner) {
    G.banner.t += dt;
    if (G.banner.t >= G.banner.dur) G.banner = null;
  }
  drawScene(ctx, dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Headless verification / screenshot posing handle. Same code paths as input.
window.__game = {
  G, TYPES, MAPS,
  clickTile, selectUnit, loadMap, runEnemyPhase, currentPreview, rescueRoutes,
  hoverTile(x, y) { G.hover = { x, y }; G.cursor = { x, y }; },
  summary() {
    return {
      map: G.mapIdx, turn: G.turn, phase: G.phase, busy: G.busy,
      selected: (byId(G.units, G.selectedId) || {}).name || null,
      units: G.units.map(u => ({
        name: u.name, type: u.type, side: u.side, x: u.x, y: u.y,
        hp: u.hp, alive: u.alive, escaped: u.escaped, acted: u.acted, moved: u.moved, pinned: u.pinned,
      })),
      blocks: G.blocks.map(b => ({ x: b.x, y: b.y })),
      intents: Object.fromEntries(Object.entries(G.intents).map(([id, p]) => {
        const e = byId(G.units, Number(id));
        return [e ? TYPES[e.type].label + '@' + e.x + ',' + e.y : id,
          p.kind === 'hit'
            ? 'hit ' + (byId(G.units, p.targetId) || {}).name + ' -' + p.dmg
            : p.kind];
      })),
      result: G.result, stats: G.stats, log: [...G.log], strike: G.strike,
    };
  },
};
