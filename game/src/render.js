// Rendering: sun-bleached ceramic courtyard, teal water channels, terracotta
// roofs. Everything Canvas-drawn; no images, no fonts beyond system serif/sans.
'use strict';

const W = 1280, H = 720;
const TILE = 74, BX = 34, BY = 118;
const PANEL_X = 792, PANEL_W = 454;
const INK = '#2e2418', CREAM = '#f6ead2', TEAL = '#177e74', RUST = '#b23a2a',
      MUSTARD = '#d9a521', TERRA = '#c65b39';

const tileCX = x => BX + x * TILE + TILE / 2;
const tileCY = y => BY + y * TILE + TILE / 2;
function hash2(x, y) {
  let h = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function pill(c, cx, cy, text, bg, fg, size) {
  c.font = '700 ' + (size || 13) + 'px Verdana, sans-serif';
  const w = c.measureText(text).width + 18;
  const h = Math.max(22, (size || 13) + 13);
  c.fillStyle = bg; rr(c, cx - w / 2, cy - h / 2, w, h, h / 2); c.fill();
  c.strokeStyle = 'rgba(46,36,24,0.55)'; c.lineWidth = 1.2; c.stroke();
  c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, cx, cy + 0.5);
  return w;
}
// Board labels (intent / crush / exposed) share one registry per frame so
// stacked raiders never print their pills on top of each other: a label
// that would collide steps up one row until it is clear.
let PILL_RECTS = [];
function pillAvoid(c, cx, cy, text, bg, fg, size) {
  c.font = '700 ' + (size || 13) + 'px Verdana, sans-serif';
  const w = c.measureText(text).width + 18;
  const h = Math.max(22, (size || 13) + 13);
  cx = Math.max(16 + w / 2, Math.min(776 - w / 2, cx));
  let y = cy, guard = 0;
  while (guard++ < 6 && PILL_RECTS.some(r =>
      Math.abs(r.cx - cx) < (r.w + w) / 2 + 4 && Math.abs(r.cy - y) < (r.h + h) / 2 + 3)) {
    y -= h + 5;
  }
  PILL_RECTS.push({ cx, cy: y, w, h });
  return pill(c, cx, y, text, bg, fg, size);
}

function drawBoard(c) {
  // courtyard slab + shadow
  c.fillStyle = 'rgba(90,60,30,0.25)';
  rr(c, BX - 10, BY - 6, COLS * TILE + 20, ROWS * TILE + 22, 14); c.fill();
  c.fillStyle = '#e8d5ae';
  rr(c, BX - 12, BY - 12, COLS * TILE + 24, ROWS * TILE + 24, 14); c.fill();
  c.strokeStyle = '#b99a63'; c.lineWidth = 2; c.stroke();

  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const px = BX + x * TILE, py = BY + y * TILE;
    const h = hash2(x, y);
    if (G.water.has(key(x, y))) {
      c.fillStyle = h > 0.5 ? '#0e9484' : '#0a7f73';
      c.fillRect(px, py, TILE, TILE);
      c.strokeStyle = 'rgba(235,245,240,0.5)'; c.lineWidth = 2.4;
      for (let i = 0; i < 2; i++) {
        const wy = py + 22 + i * 28 + (h * 8 - 4);
        c.beginPath();
        c.arc(px + 18, wy, 9, Math.PI * 1.05, Math.PI * 1.95);
        c.arc(px + 38, wy, 9, Math.PI * 1.05, Math.PI * 1.95);
        c.arc(px + 58, wy, 9, Math.PI * 1.05, Math.PI * 1.95);
        c.stroke();
      }
    } else {
      c.fillStyle = (x + y) % 2 === 0 ? '#f3e5c3' : '#ecd9b2';
      if (h > 0.86) c.fillStyle = '#e4d3ac';
      c.fillRect(px, py, TILE, TILE);
      // ceramic diamond motif
      c.strokeStyle = h > 0.7 ? 'rgba(23,126,116,0.4)' : 'rgba(160,120,70,0.3)';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(px + TILE / 2, py + 14); c.lineTo(px + TILE - 14, py + TILE / 2);
      c.lineTo(px + TILE / 2, py + TILE - 14); c.lineTo(px + 14, py + TILE / 2);
      c.closePath(); c.stroke();
      if (h > 0.93) { // a chipped corner
        c.fillStyle = 'rgba(150,110,60,0.35)';
        c.beginPath(); c.moveTo(px, py); c.lineTo(px + 13, py); c.lineTo(px, py + 11);
        c.closePath(); c.fill();
      }
    }
    c.strokeStyle = 'rgba(140,105,60,0.45)'; c.lineWidth = 1.4;
    c.strokeRect(px + 0.7, py + 0.7, TILE - 1.4, TILE - 1.4);
  }
  // terracotta roof-walls
  for (const k of G.walls) {
    const [x, y] = k.split(',').map(Number);
    const px = BX + x * TILE, py = BY + y * TILE;
    c.fillStyle = 'rgba(90,50,25,0.3)';
    rr(c, px + 5, py + 10, TILE - 6, TILE - 8, 8); c.fill();
    c.fillStyle = TERRA; rr(c, px + 3, py + 3, TILE - 6, TILE - 10, 8); c.fill();
    c.strokeStyle = '#8f3c20'; c.lineWidth = 2; c.stroke();
    c.strokeStyle = 'rgba(255,220,190,0.65)'; c.lineWidth = 2.4;
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.arc(px + 16 + i * 21, py + 22 + r * 17, 10, Math.PI, 0);
      c.stroke();
    }
    c.fillStyle = '#a34a2b'; rr(c, px + 3, py + 3, TILE - 6, 9, 5); c.fill();
  }
}

function drawBlock(c, b, ghost, hot, dir) {
  const cx = tileCX(b.px !== undefined ? b.px : b.x);
  const groundY = tileCY(b.py !== undefined ? b.py : b.y);
  const cy = groundY - (hot ? 9 : 0); // a shovable block lifts off its shadow
  const s = 62;
  c.save();
  if (ghost) c.globalAlpha = 0.5;
  // ground shadow: darker and offset while the block is lifted
  c.fillStyle = hot ? 'rgba(60,40,18,0.5)' : 'rgba(90,60,30,0.38)';
  c.beginPath();
  c.ellipse(cx + (hot ? 5 : 0), groundY + 28, hot ? 37 : 32, 10, 0, 0, Math.PI * 2);
  c.fill();
  // front face — gold rim outside ink: the pushable stone is the loudest
  // object on the board at thumbnail size, before any label is read.
  c.fillStyle = hot ? '#ecd9ac' : '#c9b78f';
  rr(c, cx - s / 2 - 3, cy - s / 2 + 9, s + 6, s - 6, 8);
  c.strokeStyle = '#e8b93c'; c.lineWidth = 5; c.stroke();
  rr(c, cx - s / 2, cy - s / 2 + 12, s, s - 12, 6); c.fill();
  c.strokeStyle = INK; c.lineWidth = hot ? 5.5 : 4.6; c.stroke();
  // stone grain: deterministic speckles + one crack, seeded by tile so the
  // block does not shimmer between frames.
  {
    const bx0 = b.x || 0, by0 = b.y || 0;
    c.fillStyle = 'rgba(110,86,52,0.55)';
    for (let i = 0; i < 9; i++) {
      const hx = hash2(bx0 * 7 + i, by0 * 13 + i * 3);
      const hy = hash2(bx0 * 11 + i * 5, by0 * 7 + i);
      c.beginPath();
      c.arc(cx - s / 2 + 7 + hx * (s - 14), cy - s / 2 + 18 + hy * (s - 26),
        1.4 + hx * 1.8, 0, Math.PI * 2);
      c.fill();
    }
    c.strokeStyle = 'rgba(90,66,38,0.6)'; c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(cx - s / 2 + 8, cy + s / 2 - 6);
    c.lineTo(cx - s / 2 + 20, cy + 8); c.lineTo(cx - s / 2 + 15, cy - 4);
    c.stroke();
  }
  // top face
  c.fillStyle = hot ? '#fff3d0' : '#e2d0a4';
  c.beginPath();
  c.moveTo(cx - s / 2, cy - s / 2 + 12); c.lineTo(cx - s / 2 + 10, cy - s / 2);
  c.lineTo(cx + s / 2 + 2, cy - s / 2); c.lineTo(cx + s / 2, cy - s / 2 + 12);
  c.closePath(); c.fill();
  c.strokeStyle = '#e8b93c'; c.lineWidth = 3.4; c.stroke();
  c.strokeStyle = INK; c.lineWidth = 2.2; c.stroke();
  // Big filled push chevrons, ink on pale stone: the loudest mark on the
  // board. When a shove is previewed they point the way the block will go.
  const ang = dir ? Math.atan2(dir.y, dir.x) : 0;
  c.save();
  c.translate(cx, cy + 9); c.rotate(ang);
  for (const off of [-15, 5]) {
    c.beginPath();
    c.moveTo(off - 7, -17); c.lineTo(off + 11, 0); c.lineTo(off - 7, 17);
    c.lineTo(off - 7, 6); c.lineTo(off + 1, 0); c.lineTo(off - 7, -6);
    c.closePath();
    c.fillStyle = INK; c.fill();
    c.strokeStyle = 'rgba(255,248,234,0.9)'; c.lineWidth = 1.8; c.stroke();
  }
  c.restore();
  if (hot) {
    // cream + ink frame (never the exit's gold: that colour means "out")
    c.strokeStyle = '#fff8ea'; c.lineWidth = 8;
    rr(c, cx - s / 2 - 5, cy - s / 2 - 5, s + 12, s + 10, 10); c.stroke();
    c.strokeStyle = INK; c.lineWidth = 2.6;
    rr(c, cx - s / 2 - 9, cy - s / 2 - 9, s + 20, s + 18, 12); c.stroke();
  }
  c.restore();
}
function drawFigure(c, u, cx, cy, s) {
  // s = overall height scale (~64 on board). Big readable figures with faces.
  const t = TYPES[u.type];
  const done = u.side === 'player' && u.acted &&
    !(u.type === 'courier' && !u.swiftUsed && (u.swift || 0) > 0);
  c.save();
  c.translate(cx, cy);
  if (done) c.globalAlpha = 0.55;
  if (u.flash > 0) { c.shadowColor = '#fff'; c.shadowBlur = 18 * u.flash; }
  // cast shadow + base ring: figures stand on the tiles, not in them
  c.fillStyle = 'rgba(62,38,16,0.42)';
  c.beginPath(); c.ellipse(s * 0.1, s * 0.46, s * 0.42, s * 0.13, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(90,60,30,0.3)';
  c.beginPath(); c.ellipse(0, s * 0.42, s * 0.34, s * 0.11, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = u.side === 'player' ? TEAL : RUST;
  c.lineWidth = 3.4;
  c.beginPath(); c.ellipse(0, s * 0.42, s * 0.34, s * 0.11, 0, 0, Math.PI * 2); c.stroke();
  // legs
  c.strokeStyle = '#4a3826'; c.lineWidth = s * 0.09; c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-s * 0.1, s * 0.18); c.lineTo(-s * 0.14, s * 0.4);
  c.moveTo(s * 0.1, s * 0.18); c.lineTo(s * 0.15, s * 0.4);
  c.stroke();
  // tunic body
  c.fillStyle = t.tunic;
  c.beginPath();
  c.moveTo(-s * 0.2, -s * 0.12); c.lineTo(s * 0.2, -s * 0.12);
  c.lineTo(s * 0.27, s * 0.24); c.lineTo(-s * 0.27, s * 0.24);
  c.closePath(); c.fill();
  c.strokeStyle = t.trim; c.lineWidth = 2.2; c.stroke();
  c.fillStyle = t.trim; c.fillRect(-s * 0.23, s * 0.08, s * 0.46, s * 0.07); // belt
  // arms
  c.strokeStyle = t.tunic; c.lineWidth = s * 0.1;
  c.beginPath();
  c.moveTo(-s * 0.18, -s * 0.08); c.lineTo(-s * 0.32, s * 0.12);
  c.moveTo(s * 0.18, -s * 0.08); c.lineTo(s * 0.33, s * 0.02);
  c.stroke();
  // head + face
  const hy = -s * 0.3, hr = s * 0.19;
  c.fillStyle = u.side === 'player' ? '#f2c894' : '#e0aa7e';
  c.beginPath(); c.arc(0, hy, hr, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(90,55,25,0.7)'; c.lineWidth = 1.8; c.stroke();
  c.fillStyle = INK;
  c.beginPath();
  c.arc(-hr * 0.36, hy - hr * 0.08, s * 0.028, 0, Math.PI * 2);
  c.arc(hr * 0.36, hy - hr * 0.08, s * 0.028, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = INK; c.lineWidth = 2;
  if (u.side === 'enemy') { // angry brows + grim mouth
    c.beginPath();
    c.moveTo(-hr * 0.62, hy - hr * 0.42); c.lineTo(-hr * 0.14, hy - hr * 0.24);
    c.moveTo(hr * 0.62, hy - hr * 0.42); c.lineTo(hr * 0.14, hy - hr * 0.24);
    c.moveTo(-hr * 0.3, hy + hr * 0.48); c.lineTo(hr * 0.3, hy + hr * 0.4);
    c.stroke();
  } else {
    c.beginPath(); c.arc(0, hy + hr * 0.22, hr * 0.42, 0.25, Math.PI - 0.25); c.stroke();
  }
  // hats
  c.fillStyle = t.trim;
  if (t.hat === 'cap') {
    c.beginPath(); c.arc(0, hy - hr * 0.25, hr * 1.02, Math.PI, 0); c.fill();
    c.fillRect(hr * 0.3, hy - hr * 0.42, hr * 1.1, hr * 0.3);
  } else if (t.hat === 'hood') {
    c.strokeStyle = t.trim; c.lineWidth = s * 0.09;
    c.beginPath(); c.arc(0, hy - hr * 0.1, hr * 1.12, Math.PI * 0.95, Math.PI * 2.05); c.stroke();
    c.beginPath(); c.moveTo(0, hy - hr * 1.35); c.lineTo(hr * 0.5, hy - hr * 0.95);
    c.lineTo(-hr * 0.1, hy - hr * 0.9); c.closePath();
    c.fillStyle = t.trim; c.fill();
  } else if (t.hat === 'band') {
    c.fillRect(-hr, hy - hr * 0.78, hr * 2, hr * 0.42);
    c.beginPath(); c.moveTo(hr, hy - hr * 0.6); c.lineTo(hr * 1.55, hy - hr * 0.1);
    c.lineTo(hr * 0.95, hy - hr * 0.15); c.closePath(); c.fill();
  } else if (t.hat === 'helm') {
    c.beginPath(); c.arc(0, hy - hr * 0.18, hr * 1.08, Math.PI, 0); c.fill();
    c.fillStyle = MUSTARD; c.fillRect(-hr * 0.14, hy - hr * 1.5, hr * 0.28, hr * 0.62);
  } else if (t.hat === 'horns') {
    c.strokeStyle = '#e8dcc0'; c.lineWidth = s * 0.07;
    c.beginPath();
    c.moveTo(-hr * 0.8, hy - hr * 0.6); c.quadraticCurveTo(-hr * 1.7, hy - hr * 1.1, -hr * 1.5, hy - hr * 1.8);
    c.moveTo(hr * 0.8, hy - hr * 0.6); c.quadraticCurveTo(hr * 1.7, hy - hr * 1.1, hr * 1.5, hy - hr * 1.8);
    c.stroke();
    c.fillStyle = t.trim;
    c.beginPath(); c.arc(0, hy - hr * 0.2, hr * 1.05, Math.PI, 0); c.fill();
  }
  // weapons / kit, right hand
  c.strokeStyle = '#5a4028'; c.lineWidth = 3.4; c.lineCap = 'round';
  const hx = s * 0.34, hyy = s * 0.02;
  if (u.type === 'mason') {
    c.beginPath(); c.moveTo(hx, hyy + 6); c.lineTo(hx + 8, hyy - 16); c.stroke();
    c.fillStyle = '#7d7466'; rr(c, hx - 2, hyy - 26, 22, 12, 3); c.fill();
    c.strokeStyle = '#4c463c'; c.lineWidth = 1.8; c.stroke();
  } else if (u.type === 'thrower') {
    c.fillStyle = TERRA; rr(c, hx - 4, hyy - 14, 15, 15, 3); c.fill();
    c.strokeStyle = '#8f3c20'; c.lineWidth = 1.8; c.stroke();
    c.beginPath(); c.moveTo(hx + 3, hyy - 14); c.lineTo(hx + 3, hyy + 1);
    c.moveTo(hx - 4, hyy - 6); c.lineTo(hx + 11, hyy - 6); c.stroke();
  } else if (u.type === 'courier') {
    c.fillStyle = '#8a5a2b'; rr(c, -s * 0.42, s * 0.02, s * 0.24, s * 0.26, 4); c.fill();
    c.strokeStyle = '#5f3c17'; c.lineWidth = 1.8; c.stroke();
    c.fillStyle = CREAM; c.fillRect(-s * 0.38, s * 0.06, s * 0.16, s * 0.1);
  } else if (u.type === 'warden') {
    c.fillStyle = '#37547e';
    c.beginPath();
    c.moveTo(-s * 0.46, -s * 0.14); c.lineTo(-s * 0.2, -s * 0.14);
    c.lineTo(-s * 0.2, s * 0.16); c.quadraticCurveTo(-s * 0.33, s * 0.34, -s * 0.46, s * 0.16);
    c.closePath(); c.fill();
    c.strokeStyle = MUSTARD; c.lineWidth = 2.6; c.stroke();
    c.strokeStyle = '#5a4028'; c.lineWidth = 3.2;
    c.beginPath(); c.moveTo(hx, s * 0.3); c.lineTo(hx + 4, -s * 0.42); c.stroke();
    c.fillStyle = '#c9ced6';
    c.beginPath(); c.moveTo(hx + 4, -s * 0.56); c.lineTo(hx + 10, -s * 0.4);
    c.lineTo(hx - 2, -s * 0.4); c.closePath(); c.fill();
  } else if (u.type === 'raider') {
    c.beginPath(); c.moveTo(hx, hyy + 8); c.lineTo(hx + 10, hyy - 14); c.stroke();
    c.fillStyle = '#c9ced6';
    c.beginPath(); c.arc(hx + 12, hyy - 14, 10, -1.2, 1.4); c.lineTo(hx + 8, hyy - 12);
    c.closePath(); c.fill();
  } else if (u.type === 'crossbow' || u.type === 'sentry') {
    c.strokeStyle = '#4c3421'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(hx - 12, hyy - 8); c.quadraticCurveTo(hx + 16, hyy - 2, hx - 12, hyy + 10); c.stroke();
    c.lineWidth = 3; c.beginPath(); c.moveTo(hx - 8, hyy + 1); c.lineTo(hx + 18, hyy + 1); c.stroke();
    c.strokeStyle = 'rgba(240,230,210,0.9)'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(hx - 12, hyy - 8); c.lineTo(hx + 4, hyy + 1); c.lineTo(hx - 12, hyy + 10); c.stroke();
  } else if (u.type === 'skirmisher') {
    c.beginPath(); c.moveTo(hx - 8, hyy + 12); c.lineTo(hx + 16, hyy - 20); c.stroke();
    c.fillStyle = '#c9ced6';
    c.beginPath(); c.moveTo(hx + 20, hyy - 26); c.lineTo(hx + 18, hyy - 14);
    c.lineTo(hx + 10, hyy - 18); c.closePath(); c.fill();
  } else if (u.type === 'brute') {
    c.strokeStyle = '#4c3421'; c.lineWidth = 7;
    c.beginPath(); c.moveTo(hx, hyy + 6); c.lineTo(hx + 14, hyy - 20); c.stroke();
    c.fillStyle = '#6b4a2a';
    c.beginPath(); c.ellipse(hx + 16, hyy - 24, 9, 13, 0.5, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

function drawUnit(c, u) {
  const cx = tileCX(u.px) + (u.lunge ? u.lx * u.lunge * 14 : 0);
  const cy = tileCY(u.py) + (u.lunge ? u.ly * u.lunge * 14 : 0) - 2;
  const big = u.type === 'brute' ? 104 : 91; // 1.3x: faces read at 350px
  drawFigure(c, u, cx, cy, big);
  // HP bar + number
  const bw = 52, bx = cx - bw / 2, by = cy + 40;
  c.fillStyle = 'rgba(46,36,24,0.75)'; rr(c, bx - 2, by - 2, bw + 4, 11, 5); c.fill();
  c.fillStyle = u.side === 'player' ? '#2fae8f' : '#d9573b';
  const frac = Math.max(0, u.hp / u.maxhp);
  if (frac > 0) { rr(c, bx, by, bw * frac, 7, 3.5); c.fill(); }
  c.font = '800 11px Verdana, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = '#fff8ea';
  c.fillText(u.hp + '', cx, by + 3.5);
  if (u.pinned && !G.banner) pill(c, cx, cy - 70, 'PINNED', '#5c4a72', '#fff3d6', 12);
  if (u.side === 'player') {
    c.font = '700 12px Verdana, sans-serif';
    c.fillStyle = 'rgba(246,234,210,0.9)';
    const w = c.measureText(u.name).width + 10;
    const ny = u.y >= ROWS - 1 ? cy - 88 : cy + 54; // keep bottom row on the board
    rr(c, cx - w / 2, ny, w, 16, 8); c.fill();
    c.fillStyle = INK; c.fillText(u.name, cx, ny + 8.5);
  }
}

function dashedArrow(c, x0, y0, x1, y1, color, width) {
  const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 34;
  c.strokeStyle = color; c.lineWidth = width || 3;
  c.setLineDash([8, 6]); c.lineCap = 'round';
  c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.stroke();
  c.setLineDash([]);
  const ang = Math.atan2(y1 - my, x1 - mx);
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x1 - 13 * Math.cos(ang - 0.45), y1 - 13 * Math.sin(ang - 0.45));
  c.lineTo(x1 - 13 * Math.cos(ang + 0.45), y1 - 13 * Math.sin(ang + 0.45));
  c.closePath(); c.fill();
  return { x: mx, y: (y0 + 2 * my + y1) / 4 };
}

// Red bolt lanes + green cover shadow + gold gate. Painted under figures,
// over tiles: the decision is a colour change, readable at thumbnail size.
function drawZones(c) {
  const preview = typeof currentPreview === 'function' ? currentPreview() : null;
  const flipping = preview && preview.kind === 'shove' ? preview.forecast : null;
  const pulse = 0.5 + 0.5 * Math.sin(G.time * 5);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const k = key(x, y), px = BX + x * TILE, py = BY + y * TILE;
    const inDanger = G.danger && G.danger.has(k);
    const inShadow = G.shadow && G.shadow.has(k);
    if (inDanger) {
      c.fillStyle = 'rgba(224,32,16,0.30)';
      c.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
      c.strokeStyle = 'rgba(180,16,8,0.75)'; c.lineWidth = 3;
      c.beginPath();
      c.moveTo(px + 8, py + TILE - 8); c.lineTo(px + TILE - 8, py + 8);
      c.stroke();
    } else if (inShadow) {
      c.fillStyle = 'rgba(0,196,106,0.42)';
      c.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
      c.strokeStyle = 'rgba(0,128,66,0.9)'; c.lineWidth = 3.2;
      rr(c, px + 4, py + 4, TILE - 8, TILE - 8, 8); c.stroke();
    }
    if (flipping) {
      // preview: tiles about to flip get a hard pulsing frame in the new colour
      const willDanger = flipping.dangerAfter.has(k);
      const willShadow = flipping.shadowAfter.has(k);
      if (willShadow && !inShadow) {
        // New shadow stays a whisper in the preview: the cyan safe route
        // drawn over it is the sentence, the green is only punctuation.
        c.fillStyle = 'rgba(0,210,120,' + (0.34 + 0.14 * pulse) + ')';
        c.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
        c.strokeStyle = 'rgba(15,122,92,0.75)'; c.lineWidth = 2.6;
        rr(c, px + 3, py + 3, TILE - 6, TILE - 6, 8); c.stroke();
      } else if (willDanger && !inDanger) {
        c.fillStyle = 'rgba(230,30,14,' + (0.5 + 0.22 * pulse) + ')';
        c.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
        c.strokeStyle = '#9c3a28'; c.lineWidth = 4;
        rr(c, px + 3, py + 3, TILE - 6, TILE - 6, 8); c.stroke();
      }
    }
  }
  // gold gate
  for (const e of (G.exits || [])) {
    const px = BX + e.x * TILE, py = BY + e.y * TILE;
    c.fillStyle = '#e8b93c';
    c.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
    c.strokeStyle = '#8a6410'; c.lineWidth = 3.4;
    rr(c, px + 3, py + 3, TILE - 6, TILE - 6, 8); c.stroke();
    c.strokeStyle = '#fff3d6'; c.lineWidth = 5; c.lineCap = 'round';
    for (const off of [-14, 2]) {
      c.beginPath();
      c.moveTo(px + TILE / 2 + off - 6, py + 20);
      c.lineTo(px + TILE / 2 + off + 7, py + TILE / 2);
      c.lineTo(px + TILE / 2 + off - 6, py + TILE - 20);
      c.stroke();
    }
  }
}

function drawExitPill(c) {
  if (!G.exits || !G.exits.length) return;
  const e = G.exits[0];
  pill(c, tileCX(e.x) - 30, tileCY(e.y) - TILE - 2, 'EXIT — BOTH OUT', '#a86e0e', '#fff8ea', 13);
}

// Short result labels pinned to the tiles they describe (rescue map + shove
// preview): "SAFE IN SHADOW" / "PIP CAN CROSS ✓" / "MARA EXPOSED −4".
function drawDecisionLabels(c) {
  // While the raiders act, keep only the safe-in-shadow labels: who the
  // cover is holding is half the settlement, and the strike line (below)
  // already names who it is not.
  if (G.phase === 'enemy') {
    if (!G.exits || !G.exits.length) return;
    for (const u of G.units.filter(u => u.alive && u.side === 'player')) {
      if (G.shadow && G.shadow.has(key(u.x, u.y))) {
        pill(c, tileCX(u.x), tileCY(u.y) + 66, u.name.toUpperCase() + ' SAFE IN SHADOW',
          '#0b7f96', '#eaffff', 15);
      }
    }
    return;
  }
  if (G.phase !== 'player') return;
  const preview = typeof currentPreview === 'function' ? currentPreview() : null;
  if (preview && preview.kind === 'shove') {
    const f = preview.forecast;
    // The label sits at the end of the cyan route: same tile, same story.
    if (f.safeRoute) {
      pillAvoid(c, tileCX(f.safeRoute.dest.x), tileCY(f.safeRoute.dest.y) + 54,
        f.safeRoute.name.toUpperCase() + ' SAFE ✓', '#0b7f96', '#eaffff', 16);
    }
    const worst = {};
    for (const hit of (f.afterHits || [])) {
      if (!worst[hit.targetId] || hit.dmg > worst[hit.targetId].dmg) {
        worst[hit.targetId] = hit;
      }
    }
    for (const hit of Object.values(worst)) {
      const t = byId(G.units, hit.targetId);
      // keep the pill off the block overhead: that block is the story
      const pxOff = blockAt(G.blocks, t.x, t.y - 1) ? -104 : 0;
      if (t) pillAvoid(c, tileCX(t.x) + pxOff, tileCY(t.y) - 58,
        t.name.toUpperCase() + ' −' + hit.dmg + ' HP' + (hit.kill ? ' · DOWN' : ''),
        RUST, '#fff3d6', 17);
    }
    return;
  }
  if (!G.exits || !G.exits.length) return;
  for (const u of G.units.filter(u => u.alive && u.side === 'player')) {
    const k = key(u.x, u.y);
    if (G.shadow && G.shadow.has(k)) {
      pill(c, tileCX(u.x), tileCY(u.y) + 66, u.name.toUpperCase() + ' SAFE IN SHADOW',
        '#0f7a5c', '#eafff8', 13);
    } else if (G.danger && G.danger.has(k)) {
      const lethal = u.hp <= 4;
      pill(c, tileCX(u.x), tileCY(u.y) - 58,
        u.name.toUpperCase() + (lethal ? ' — ONE BOLT = DOWN' : ' IN DANGER'),
        RUST, '#fff3d6', 13);
    } else if (u.hp <= 4) {
      pill(c, tileCX(u.x), tileCY(u.y) - 58, u.name.toUpperCase() + ' · 4 HP — ONE BOLT = DOWN',
        '#6e6455', '#fff3d6', 12);
    }
  }
}

// Shove preview over the figures: fat arrow, ghost block, crush/exposure.
function drawShovePreview(c) {
  const preview = typeof currentPreview === 'function' ? currentPreview() : null;
  const sel = byId(G.units, G.selectedId);
  if (!preview || preview.kind !== 'shove' || !sel) return;
  const { out, exposed } = preview.forecast;
  // Protection visibly changes hands: tiles losing cover shadow turn red
  // with a broken shield, tiles gaining it turn cyan with a whole shield.
  {
    const before = G.shadow || new Set();
    const after = preview.forecast.shadowAfter || new Set();
    const shield = (cx, cy, fill, broken) => {
      c.save();
      c.beginPath();
      c.moveTo(cx, cy - 13); c.lineTo(cx + 11, cy - 8); c.lineTo(cx + 11, cy + 2);
      c.quadraticCurveTo(cx + 11, cy + 11, cx, cy + 15);
      c.quadraticCurveTo(cx - 11, cy + 11, cx - 11, cy + 2);
      c.lineTo(cx - 11, cy - 8); c.closePath();
      c.fillStyle = fill; c.fill();
      c.strokeStyle = 'rgba(46,36,24,0.75)'; c.lineWidth = 2; c.stroke();
      c.strokeStyle = '#fff8ea'; c.lineWidth = 2.6; c.lineCap = 'round';
      c.beginPath();
      if (broken) { // crack down the middle
        c.moveTo(cx - 2, cy - 9); c.lineTo(cx + 3, cy - 2);
        c.lineTo(cx - 3, cy + 3); c.lineTo(cx + 2, cy + 10);
      } else { // check mark
        c.moveTo(cx - 5, cy + 1); c.lineTo(cx - 1, cy + 6); c.lineTo(cx + 6, cy - 5);
      }
      c.stroke(); c.restore();
    };
    for (const k of before) {
      if (after.has(k)) continue;
      const [x, y] = k.split(',').map(Number);
      c.fillStyle = 'rgba(224,32,16,0.48)';
      c.fillRect(BX + x * TILE + 2, BY + y * TILE + 2, TILE - 4, TILE - 4);
      shield(tileCX(x), tileCY(y), 'rgba(178,58,42,0.92)', true);
    }
    for (const k of after) {
      if (before.has(k)) continue;
      const [x, y] = k.split(',').map(Number);
      c.fillStyle = 'rgba(0,196,106,0.46)';
      c.fillRect(BX + x * TILE + 2, BY + y * TILE + 2, TILE - 4, TILE - 4);
      shield(tileCX(x), tileCY(y), 'rgba(11,127,150,0.94)', false);
    }
  }
  // one fat gold arrow: where the shelter goes. No squinting.
  {
    const cx0 = tileCX(preview.block.x), cy0 = tileCY(preview.block.y) - 6;
    const cx1 = tileCX(out.end.x), cy1 = tileCY(out.end.y) - 6;
    const ang = Math.atan2(cy1 - cy0, cx1 - cx0);
    const x0 = cx0 + 36 * Math.cos(ang), y0 = cy0 + 36 * Math.sin(ang);
    const x1 = cx1 - 34 * Math.cos(ang), y1 = cy1 - 34 * Math.sin(ang);
    c.strokeStyle = INK; c.lineWidth = 17; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    c.strokeStyle = '#e8b93c'; c.lineWidth = 11;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    c.fillStyle = '#e8b93c'; c.strokeStyle = INK; c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(x1 + 20 * Math.cos(ang), y1 + 20 * Math.sin(ang));
    c.lineTo(x1 - 12 * Math.cos(ang - 0.55), y1 - 12 * Math.sin(ang - 0.55));
    c.lineTo(x1 - 12 * Math.cos(ang + 0.55), y1 - 12 * Math.sin(ang + 0.55));
    c.closePath(); c.fill(); c.stroke();
  }
  drawBlock(c, { x: out.end.x, y: out.end.y, px: out.end.x, py: out.end.y }, true, false,
    { x: preview.block.x - sel.x, y: preview.block.y - sel.y });
  c.strokeStyle = INK; c.lineWidth = 3.4; c.setLineDash([7, 5]);
  rr(c, BX + out.end.x * TILE + 3, BY + out.end.y * TILE + 3, TILE - 6, TILE - 6, 9);
  c.stroke(); c.setLineDash([]);
  if (out.crush) {
    const v = byId(G.units, out.crush.targetId);
    if (v) pillAvoid(c, tileCX(v.x), tileCY(v.y) - 72,
      'CRUSH −' + out.crush.dmg + (out.crush.pin ? ' · PINNED' : ''),
      INK, '#fff3d0', 19);
  }
  if (exposed) {
    const t = byId(G.units, exposed.targetId);
    const from = exposed.moveTo || exposed.enemy;
    if (t) dashedArrow(c, tileCX(from.x), tileCY(from.y) - 18,
      tileCX(t.x), tileCY(t.y) - 26, 'rgba(178,58,42,0.95)', 4);
  }
  // The payoff, drawn on the board itself: a fat cyan dashed route from
  // the rescued teammate's feet to the first newly-shadowed tile they can
  // actually reach this turn. Dark casing under the dashes keeps it
  // continuous over red lanes, green shadow and figures at thumbnail size.
  const route = preview.forecast.safeRoute;
  if (route && route.path.length > 1) {
    const pts = route.path.map(p => ({ x: tileCX(p.x), y: tileCY(p.y) + 22 }));
    const trace = () => {
      c.beginPath();
      pts.forEach((p, i) => { if (i === 0) c.moveTo(p.x, p.y); else c.lineTo(p.x, p.y); });
      c.stroke();
    };
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = 'rgba(5,58,64,0.92)'; c.lineWidth = 12; c.setLineDash([]);
    trace();
    c.strokeStyle = '#0fb9cf'; c.lineWidth = 7; c.setLineDash([15, 9]);
    trace();
    c.setLineDash([]);
    // waypoint studs so the eye can follow every tile of the dash
    for (const p of pts.slice(1, -1)) {
      c.fillStyle = '#eaffff'; c.strokeStyle = 'rgba(5,58,64,0.9)'; c.lineWidth = 2;
      c.beginPath(); c.arc(p.x, p.y, 4.6, 0, Math.PI * 2); c.fill(); c.stroke();
    }
    // start ring + anchor dot at the teammate's feet
    const s0 = pts[0];
    c.strokeStyle = '#0fb9cf'; c.lineWidth = 4;
    c.beginPath(); c.ellipse(s0.x, s0.y, 21, 7.5, 0, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#0fb9cf'; c.strokeStyle = 'rgba(5,58,64,0.92)'; c.lineWidth = 2.2;
    c.beginPath(); c.arc(s0.x, s0.y, 6, 0, Math.PI * 2); c.fill(); c.stroke();
    // landing ring + arrowhead on the first safe tile
    const end = pts[pts.length - 1], prevPt = pts[pts.length - 2];
    c.fillStyle = 'rgba(15,185,207,0.28)';
    c.beginPath(); c.ellipse(end.x, end.y, 27, 10.5, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#0fb9cf'; c.lineWidth = 5;
    c.beginPath(); c.ellipse(end.x, end.y, 27, 10.5, 0, 0, Math.PI * 2); c.stroke();
    const ang = Math.atan2(end.y - prevPt.y, end.x - prevPt.x);
    c.fillStyle = '#0fb9cf'; c.strokeStyle = 'rgba(5,58,64,0.92)'; c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(end.x + 17 * Math.cos(ang), end.y + 17 * Math.sin(ang));
    c.lineTo(end.x - 11 * Math.cos(ang - 0.55), end.y - 11 * Math.sin(ang - 0.55));
    c.lineTo(end.x - 11 * Math.cos(ang + 0.55), end.y - 11 * Math.sin(ang + 0.55));
    c.closePath(); c.fill(); c.stroke();
  }
}

function drawIntents(c) {
  if (G.phase !== 'player') return;
  // During a shove preview the arrows show the forecast, not the current
  // intent: who the bolt finds after the cover (and the cyan dash) moves.
  const preview = typeof currentPreview === 'function' ? currentPreview() : null;
  const forecastPlans = preview && preview.kind === 'shove'
    ? preview.forecast.afterPlans : null;
  for (const e of G.units.filter(u => u.alive && u.side === 'enemy')) {
    let plan = G.intents[e.id];
    if (forecastPlans && forecastPlans[e.id]) plan = forecastPlans[e.id];
    if (!plan) continue;
    const ex = tileCX(e.px), ey = tileCY(e.py) - 34;
    if (plan.kind === 'hit') {
      const t = byId(G.units, plan.targetId);
      if (!t || !t.alive) continue;
      let ax = ex, ay = ey + 6;
      if (plan.moveTo && (plan.moveTo.x !== e.x || plan.moveTo.y !== e.y)) {
        // show the step first, then the shot from the firing tile
        ax = tileCX(plan.moveTo.x); ay = tileCY(plan.moveTo.y) - 18;
        c.strokeStyle = 'rgba(178,58,42,0.55)'; c.lineWidth = 2.4;
        c.setLineDash([2, 6]); c.lineCap = 'round';
        c.beginPath(); c.moveTo(tileCX(e.px), tileCY(e.py) + 24);
        c.lineTo(ax, ay + 42); c.stroke(); c.setLineDash([]);
        c.strokeStyle = 'rgba(178,58,42,0.8)'; c.lineWidth = 2.6;
        c.beginPath(); c.ellipse(ax, ay + 44, 24, 8, 0, 0, Math.PI * 2); c.stroke();
      }
      const mid = dashedArrow(c, ax, ay, tileCX(t.px), tileCY(t.py) - 26,
        'rgba(178,58,42,0.9)', 3.2);
      if (!forecastPlans) pillAvoid(c, ex, ey - 22, '→ ' + t.name + ' −' + plan.dmg + (plan.kill ? '  KILL' : ''),
        RUST, '#fff3d6', 14.5);
      c.strokeStyle = 'rgba(178,58,42,0.85)'; c.lineWidth = 3;
      c.beginPath();
      c.ellipse(tileCX(t.px), tileCY(t.py) + 26, 30, 10, 0, 0, Math.PI * 2);
      c.stroke();
      void mid;
    } else if (plan.kind === 'blocked') {
      const b = plan.blockedBy;
      if (b) dashedArrow(c, ex, ey + 6, tileCX(b.x), tileCY(b.y) - 20,
        'rgba(110,100,85,0.85)', 2.6);
      if (!forecastPlans) pillAvoid(c, ex, ey - 16, 'COVER BLOCKS SHOT', '#6e6455', '#fff3d6', 12);
    } else {
      // advancing/pinned need no pill: the forecast box says it once,
      // and duplicate labels only compete with the numbers that matter
    }
  }
}

function drawHighlights(c) {
  const sel = byId(G.units, G.selectedId);
  const preview = typeof currentPreview === 'function' ? currentPreview() : null;
  if (G.phase === 'player' && sel && sel.alive && !G.busy) {
    const budget = moveBudget(sel);
    if (budget > 0) {
      const reach = reachable(G.units, G.blocks, sel, budget);
      for (const t of reach.values()) {
        if (t.d === 0) continue;
        const px = BX + t.x * TILE, py = BY + t.y * TILE;
        c.fillStyle = 'rgba(255,214,90,0.20)';
        rr(c, px + 5, py + 5, TILE - 10, TILE - 10, 10); c.fill();
        c.strokeStyle = 'rgba(168,110,14,0.55)'; c.lineWidth = 1.8; c.stroke();
        c.fillStyle = 'rgba(122,78,8,0.85)';
        c.beginPath(); c.arc(px + TILE / 2, py + TILE / 2, 4.5, 0, Math.PI * 2); c.fill();
      }
      if (preview && preview.kind === 'move') {
        c.strokeStyle = '#0f5a52'; c.lineWidth = 3.4; c.setLineDash([2, 7]);
        c.lineCap = 'round';
        c.beginPath();
        preview.path.forEach((p, i) => {
          const cx = tileCX(p.x), cy = tileCY(p.y);
          if (i === 0) c.moveTo(cx, cy); else c.lineTo(cx, cy);
        });
        c.stroke(); c.setLineDash([]);
      }
    }
    // attackable enemies: red brackets
    if (!sel.acted) {
      for (const e of G.units.filter(u => u.alive && u.side === 'enemy')) {
        if (!canAttackFrom(G.units, G.blocks, sel, sel.x, sel.y, e)) continue;
        const px = BX + e.x * TILE, py = BY + e.y * TILE, L = 17;
        c.strokeStyle = RUST; c.lineWidth = 4; c.lineCap = 'round';
        for (const [cx, cy, sx, sy] of [[px + 4, py + 4, 1, 1], [px + TILE - 4, py + 4, -1, 1],
                                        [px + 4, py + TILE - 4, 1, -1], [px + TILE - 4, py + TILE - 4, -1, -1]]) {
          c.beginPath();
          c.moveTo(cx + sx * L, cy); c.lineTo(cx, cy); c.lineTo(cx, cy + sy * L);
          c.stroke();
        }
      }
      // shovable blocks glow
      for (const b of G.blocks) {
        if (dist(sel, b) !== 1) continue;
        if (shoveOutcome(G.units, G.blocks, sel, b).legal) drawBlock(c, b, false, true, { x: b.x - sel.x, y: b.y - sel.y });
      }
    }
    // selected ring + chevron
    const cx = tileCX(sel.px), cy = tileCY(sel.py);
    c.strokeStyle = MUSTARD; c.lineWidth = 4;
    c.beginPath(); c.ellipse(cx, cy + 28, 34, 12, 0, 0, Math.PI * 2); c.stroke();
    const bob = Math.sin(G.time * 4) * 3;
    c.fillStyle = MUSTARD;
    c.beginPath();
    c.moveTo(cx - 11, cy - 104 + bob); c.lineTo(cx + 11, cy - 104 + bob);
    c.lineTo(cx, cy - 90 + bob); c.closePath(); c.fill();
    c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke();
  }
  // shove preview: path, ghost block, crush callout, exposure arrow
  if (preview && preview.kind === 'shove' && sel) {
    const { out, exposed } = preview.forecast;
    for (const p of out.path) {
      const px = BX + p.x * TILE, py = BY + p.y * TILE;
      c.fillStyle = 'rgba(217,165,33,0.42)';
      rr(c, px + 4, py + 4, TILE - 8, TILE - 8, 10); c.fill();
    }
  }
  if (preview && preview.kind === 'attack' && sel) {
    const e = preview.target;
    dashedArrow(c, tileCX(sel.x), tileCY(sel.y) - 30,
      tileCX(e.x), tileCY(e.y) - 26, TEAL, 3.6);
    pillAvoid(c, tileCX(e.x), tileCY(e.y) - 72,
      'HIT −' + preview.dmg + (preview.kill ? ' · KILL' : ''), TEAL, '#eafff8', 16);
  }
  // hover / keyboard cursor
  const hov = inGrid(G.hover.x, G.hover.y) ? G.hover : G.cursor;
  if (inGrid(hov.x, hov.y) && G.phase === 'player') {
    c.strokeStyle = 'rgba(46,36,24,0.75)'; c.lineWidth = 2.6;
    rr(c, BX + hov.x * TILE + 2, BY + hov.y * TILE + 2, TILE - 4, TILE - 4, 9);
    c.stroke();
  }
}

// The settlement instant: one solid red line from the shooter to the body
// the bolt found, impact ring where it lands, and the HP arithmetic over
// the target's head. Set by applyDamage from the real hit — never posed.
function drawStrike(c, dt) {
  const s = G.strike;
  if (!s) return;
  s.t += dt;
  if (s.t > 1.5) { G.strike = null; return; }
  const alpha = s.t < 0.95 ? 1 : Math.max(0, 1 - (s.t - 0.95) / 0.55);
  const x1 = tileCX(s.x1), y1 = tileCY(s.y1) - 16;
  const x2 = tileCX(s.x2), y2 = tileCY(s.y2) - 14;
  c.save();
  c.globalAlpha = alpha;
  c.lineCap = 'round';
  c.strokeStyle = 'rgba(217,43,28,0.32)'; c.lineWidth = 10;
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  c.strokeStyle = '#d92b1c'; c.lineWidth = 4.2;
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  // impact ring + ticks where the bolt lands
  const r = 13 + Math.min(1, s.t * 5) * 7;
  c.strokeStyle = '#d92b1c'; c.lineWidth = 3.4;
  c.beginPath(); c.arc(x2, y2, r, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + 0.4;
    c.beginPath();
    c.moveTo(x2 + Math.cos(a) * (r + 3), y2 + Math.sin(a) * (r + 3));
    c.lineTo(x2 + Math.cos(a) * (r + 11), y2 + Math.sin(a) * (r + 11));
    c.stroke();
  }
  pill(c, x2, tileCY(s.y2) - 62,
    s.before + ' → ' + s.after + ' / −' + s.dmg, RUST, '#fff3d6', 23);
  c.restore();
}

function drawFloats(c, dt) {
  for (const f of G.floats) {
    f.t += dt;
    const cx = tileCX(f.x), cy = tileCY(f.y) - 44 - f.t * 42;
    c.save();
    c.globalAlpha = Math.max(0, 1 - f.t / 1.25);
    c.font = '900 ' + (f.big ? 30 : 21) + 'px Verdana, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 5; c.strokeStyle = 'rgba(246,234,210,0.95)';
    c.strokeText(f.text, cx, cy);
    c.fillStyle = f.color; c.fillText(f.text, cx, cy);
    c.restore();
  }
  G.floats = G.floats.filter(f => f.t < 1.25);
  for (const p of G.particles) {
    p.t += dt; p.x += p.vx * dt * 2.2; p.y += p.vy * dt * 2.2; p.vy += dt * 5;
    c.save();
    c.globalAlpha = Math.max(0, 1 - p.t / p.life);
    c.fillStyle = p.color;
    c.beginPath();
    c.arc(tileCX(p.x), tileCY(p.y), p.r, 0, Math.PI * 2);
    c.fill(); c.restore();
  }
  G.particles = G.particles.filter(p => p.t < p.life);
}

function drawScene(c, dt) {
  c.fillStyle = '#efe0c0';
  c.fillRect(0, 0, W, H);
  // sun-bleached wall texture: faint horizontal bands + corner sun disc
  c.fillStyle = 'rgba(198,91,57,0.10)';
  for (let y = 0; y < H; y += 46) c.fillRect(0, y, W, 20);

  c.save();
  if (G.shake > 0) {
    c.translate((Math.random() - 0.5) * G.shake * 14, (Math.random() - 0.5) * G.shake * 10);
    G.shake = Math.max(0, G.shake - dt * 2.4);
  }
  PILL_RECTS = [];
  drawTopBar(c);
  drawBoard(c);
  drawZones(c);
  drawHighlights(c);
  {
    const pv = typeof currentPreview === 'function' ? currentPreview() : null;
    const selU = byId(G.units, G.selectedId);
    for (const b of G.blocks) {
      const hot = !!(pv && pv.kind === 'shove' && pv.block === b && selU);
      drawBlock(c, b, false, hot,
        hot ? { x: b.x - selU.x, y: b.y - selU.y } : null);
    }
  }
  const sorted = [...G.units].filter(u => u.alive).sort((a, b) => a.py - b.py);
  for (const u of sorted) drawUnit(c, u);
  drawIntents(c); // arrows + pills over figures so stacked raiders stay readable
  drawShovePreview(c);
  drawDecisionLabels(c);
  drawExitPill(c);
  drawStrike(c, dt);
  drawFloats(c, dt);
  c.restore();
  drawPanel(c);
  drawBottomBar(c);
  if (G.banner) drawBanner(c);
  if (G.phase === 'over') drawResult(c);
}
