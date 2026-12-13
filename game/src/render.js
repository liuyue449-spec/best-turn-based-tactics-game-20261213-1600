// Canvas renderer: the island board on the left, and on the right the turn
// order, the selected keeper's card, the damage preview and the battle log.
// Everything is drawn in code — no image files, nothing fetched.

import { COLS, ROWS, TERRAIN, MAP, LIGHTHOUSE, terrainAt, key } from './board.js';

export const TILE = 68, OX = 24, OY = 92, PANEL_X = 796;
export const tileCentre = (x, y) => ({ px: OX + x * TILE + TILE / 2, py: OY + y * TILE + TILE / 2 });

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function text(c, s, x, y, size, colour, weight, align) {
  c.fillStyle = colour; c.font = (weight || 600) + ' ' + size + 'px system-ui, sans-serif';
  c.textAlign = align || 'left'; c.textBaseline = 'alphabetic'; c.fillText(s, x, y);
}

function drawTerrain(c, x, y) {
  const ch = MAP[y][x], t = TERRAIN[ch];
  const px = OX + x * TILE, py = OY + y * TILE;
  c.fillStyle = (x + y) % 2 ? t.colour : t.dark;
  c.fillRect(px, py, TILE, TILE);
  c.strokeStyle = 'rgba(20,40,30,0.25)'; c.lineWidth = 1; c.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
  const cx = px + TILE / 2, cy = py + TILE / 2;
  if (ch === 'F') {
    for (const [ox, oy, s] of [[-14, 6, 15], [12, 10, 18], [0, -8, 20]]) {
      c.fillStyle = '#2e5c33'; c.beginPath();
      c.moveTo(cx + ox, cy + oy - s); c.lineTo(cx + ox - s * 0.62, cy + oy + s * 0.7); c.lineTo(cx + ox + s * 0.62, cy + oy + s * 0.7);
      c.closePath(); c.fill();
      c.fillStyle = '#5d4126'; c.fillRect(cx + ox - 2, cy + oy + s * 0.7, 4, 6);
    }
  } else if (ch === 'H') {
    c.strokeStyle = 'rgba(90,72,35,0.75)'; c.lineWidth = 3;
    for (const r of [10, 18, 26]) { c.beginPath(); c.arc(cx, cy + 16, r, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); }
    text(c, '▲', cx, py + 20, 13, '#6d5a2c', 800, 'center');
  } else if (ch === '~') {
    c.strokeStyle = 'rgba(220,245,255,0.65)'; c.lineWidth = 2.5;
    for (const oy of [-14, 2, 18]) {
      c.beginPath();
      for (let i = 0; i <= 4; i++) c.lineTo(px + 8 + i * 13, cy + oy + (i % 2 ? -4 : 4));
      c.stroke();
    }
  } else if (ch === 'B') {
    c.fillStyle = '#8f683f'; c.fillRect(px + 6, py, TILE - 12, TILE);
    c.strokeStyle = '#6d4e2b'; c.lineWidth = 2;
    for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(px + 6, py + i * TILE / 5); c.lineTo(px + TILE - 6, py + i * TILE / 5); c.stroke(); }
    c.fillStyle = '#5d4126'; c.fillRect(px + 4, py, 5, TILE); c.fillRect(px + TILE - 9, py, 5, TILE);
  } else if (ch === 'R') {
    c.fillStyle = '#6d737b'; c.beginPath();
    c.moveTo(cx - 22, cy + 18); c.lineTo(cx - 10, cy - 16); c.lineTo(cx + 8, cy - 22); c.lineTo(cx + 24, cy + 18);
    c.closePath(); c.fill();
    c.fillStyle = '#9aa1a9'; c.beginPath();
    c.moveTo(cx - 10, cy - 16); c.lineTo(cx + 8, cy - 22); c.lineTo(cx + 6, cy + 4); c.lineTo(cx - 8, cy + 6);
    c.closePath(); c.fill();
  } else if (ch === 'L') {
    const beam = c.createLinearGradient(cx, cy - 18, cx + 150, cy - 44);
    beam.addColorStop(0, 'rgba(255,240,170,0.5)'); beam.addColorStop(1, 'rgba(255,240,170,0)');
    c.fillStyle = beam; c.beginPath();
    c.moveTo(cx, cy - 20); c.lineTo(cx + 150, cy - 58); c.lineTo(cx + 150, cy + 8); c.closePath(); c.fill();
    c.fillStyle = '#f2ecdc'; c.beginPath();
    c.moveTo(cx - 13, cy + 24); c.lineTo(cx - 9, cy - 14); c.lineTo(cx + 9, cy - 14); c.lineTo(cx + 13, cy + 24);
    c.closePath(); c.fill();
    c.fillStyle = '#c94f4f'; c.fillRect(cx - 11, cy - 2, 22, 9); c.fillRect(cx - 12, cy + 14, 24, 8);
    c.fillStyle = '#ffd95e'; c.beginPath(); c.arc(cx, cy - 20, 8, 0, 7); c.fill();
    c.strokeStyle = '#54492e'; c.lineWidth = 2; c.stroke();
  }
}

function drawUnit(c, u, state) {
  const { px, py } = tileCentre(u.x, u.y);
  const acted = u.side === 'player' && u.acted && state.phase === 'player';
  c.save();
  if (acted) c.globalAlpha = 0.45;
  c.fillStyle = 'rgba(0,0,0,0.28)'; c.beginPath(); c.ellipse(px, py + 22, 19, 6, 0, 0, 7); c.fill();
  c.fillStyle = u.colour; c.strokeStyle = u.side === 'player' ? '#eaf6ff' : '#ffd9d9'; c.lineWidth = 2.5;
  const body = () => { c.beginPath(); c.arc(px, py - 2, 17, 0, 7); c.fill(); c.stroke(); };
  if (u.role === 'Warden') { // shield silhouette
    c.beginPath(); c.moveTo(px, py - 24); c.lineTo(px + 17, py - 16); c.lineTo(px + 15, py + 8);
    c.quadraticCurveTo(px + 8, py + 22, px, py + 26); c.quadraticCurveTo(px - 8, py + 22, px - 15, py + 8);
    c.lineTo(px - 17, py - 16); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(px, py - 18); c.lineTo(px, py + 18);
    c.moveTo(px - 10, py - 6); c.lineTo(px + 10, py - 6); c.stroke();
  } else if (u.role === 'Archer') { // bow arc
    body();
    c.strokeStyle = '#f4e3b2'; c.lineWidth = 3.5; c.beginPath(); c.arc(px + 8, py - 2, 17, -1.25, 1.25); c.stroke();
    c.lineWidth = 1.6; c.beginPath();
    c.moveTo(px + 8 + 17 * Math.cos(-1.25), py - 2 + 17 * Math.sin(-1.25));
    c.lineTo(px + 8 + 17 * Math.cos(1.25), py - 2 + 17 * Math.sin(1.25)); c.stroke();
  } else if (u.role === 'Tidecaller') { // orb and wave
    body();
    c.fillStyle = '#bfe9ff'; c.beginPath(); c.arc(px + 13, py - 16, 7, 0, 7); c.fill();
    c.strokeStyle = '#dff6ff'; c.lineWidth = 3; c.beginPath();
    c.moveTo(px - 12, py + 8); c.quadraticCurveTo(px - 4, py, px + 3, py + 8); c.quadraticCurveTo(px + 9, py + 15, px + 14, py + 8); c.stroke();
  } else if (u.role === 'Scout') { // hood and dagger
    c.beginPath(); c.moveTo(px, py - 25); c.quadraticCurveTo(px + 18, py - 8, px + 13, py + 20);
    c.lineTo(px - 13, py + 20); c.quadraticCurveTo(px - 18, py - 8, px, py - 25); c.fill(); c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(px + 8, py + 14); c.lineTo(px + 19, py - 4); c.stroke();
  } else if (u.role === 'Brute') { // horns
    body();
    c.strokeStyle = '#f0e2c8'; c.lineWidth = 4.5;
    c.beginPath(); c.moveTo(px - 12, py - 14); c.quadraticCurveTo(px - 24, py - 24, px - 20, py - 32); c.stroke();
    c.beginPath(); c.moveTo(px + 12, py - 14); c.quadraticCurveTo(px + 24, py - 24, px + 20, py - 32); c.stroke();
  } else if (u.role === 'Stinger') { // wings
    c.fillStyle = 'rgba(255,220,240,0.85)';
    for (const s of [-1, 1]) { c.beginPath(); c.ellipse(px + s * 19, py - 12, 13, 6, s * -0.6, 0, 7); c.fill(); }
    body();
    c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(px, py + 14); c.lineTo(px, py + 27); c.stroke();
  } else { // Hexer hat
    body();
    c.fillStyle = '#3d2f66'; c.beginPath();
    c.moveTo(px - 4, py - 34); c.lineTo(px + 13, py - 13); c.lineTo(px - 16, py - 13); c.closePath(); c.fill();
    c.fillRect(px - 19, py - 15, 38, 5);
  }
  // face
  c.fillStyle = '#fff';
  c.beginPath(); c.arc(px - 5, py - 5, 2.4, 0, 7); c.arc(px + 5, py - 5, 2.4, 0, 7); c.fill();
  c.restore();
  // name + hp bar
  c.font = '800 12.5px system-ui, sans-serif'; c.textAlign = 'center'; c.lineWidth = 3.5; c.strokeStyle = 'rgba(10,25,35,0.85)'; c.strokeText(u.name, px, py - 30); text(c, u.name, px, py - 30, 12.5, '#ffffff', 800, 'center');
  c.fillStyle = 'rgba(0,0,0,0.55)'; roundRect(c, px - 21, py + 25, 42, 8, 4); c.fill();
  const frac = Math.max(0, u.hp / u.maxHp);
  c.fillStyle = frac > 0.5 ? '#58c96b' : frac > 0.25 ? '#e8b13c' : '#e05252';
  if (frac > 0) { roundRect(c, px - 20, py + 26, 40 * frac, 6, 3); c.fill(); }
  text(c, u.hp + '', px, py + 32.5, 9.5, '#fff', 800, 'center');
  if (acted) text(c, '✓', px + 20, py - 18, 16, '#cfe8ff', 900, 'center');
}

function drawPanel(c, state) {
  const x = PANEL_X, w = 460;
  c.fillStyle = 'rgba(16,28,38,0.92)'; roundRect(c, x, OY, w, ROWS * TILE, 14); c.fill();
  c.strokeStyle = 'rgba(160,210,235,0.35)'; c.lineWidth = 1.5; c.stroke();
  let y = OY + 30;
  text(c, 'Objective: rout the storm raiders', x + 18, y, 17, '#ffe9a8', 800); y += 22;
  text(c, 'Keep the lighthouse standing (' + state.lighthouse.hp + '/' + state.lighthouse.maxHp + ' HP). Its beam singes', x + 18, y, 13.5, '#cfe3ef', 600); y += 18;
  text(c, 'the nearest raider for 3 each round.', x + 18, y, 13.5, '#cfe3ef', 600); y += 26;

  text(c, 'TURN ORDER  ·  Round ' + state.round + '  ·  ' + (state.phase === 'player' ? 'Your phase' : state.phase === 'enemy' ? 'Raider phase' : 'Battle over'), x + 18, y, 14, '#8fd0f2', 800); y += 8;
  const order = [...state.units].filter(u => u.hp > 0).sort((a, b) => b.speed - a.speed);
  order.forEach((u, i) => {
    const cx = x + 18 + (i % 5) * 88, cy = y + 14 + Math.floor(i / 5) * 34;
    c.fillStyle = u.side === 'player' ? 'rgba(47,111,178,0.55)' : 'rgba(178,58,58,0.5)';
    if (u.acted && u.side === 'player') c.fillStyle = 'rgba(90,100,110,0.5)';
    roundRect(c, cx, cy, 82, 28, 8); c.fill();
    if (state.selected && state.selected.id === u.id) { c.strokeStyle = '#ffd95e'; c.lineWidth = 2.5; c.stroke(); }
    text(c, u.name + ' ' + u.hp, cx + 41, cy + 19, 13, '#fff', 800, 'center');
  });
  y += 14 + Math.ceil(order.length / 5) * 34 + 16;

  const sel = state.selected;
  if (sel) {
    text(c, sel.name + ' the ' + sel.role + '  ·  HP ' + sel.hp + '/' + sel.maxHp, x + 18, y, 18, '#fff', 800); y += 22;
    text(c, 'Move ' + sel.move + '   Attack ' + sel.atk + '   Defence ' + sel.def + '   Range ' + (sel.minRange === sel.maxRange ? sel.minRange : sel.minRange + '–' + sel.maxRange), x + 18, y, 14.5, '#cfe3ef', 700); y += 20;
    text(c, sel.ability, x + 18, y, 13, '#a8c8dc', 600); y += 24;
    text(c, 'Blue tiles: move.  Red ring: can strike. Click a foe to attack,', x + 18, y, 13, '#8fd0f2', 600); y += 18;
    text(c, 'click ' + sel.name + ' again or press Wait to end this keeper.', x + 18, y, 13, '#8fd0f2', 600); y += 26;
  } else {
    text(c, state.phase === 'player' ? 'Click a keeper (blue) to give orders.' : 'The raiders are moving…', x + 18, y, 16, '#fff', 700); y += 26;
  }

  const f = state.forecastInfo;
  if (f) {
    c.fillStyle = 'rgba(255,217,94,0.14)'; roundRect(c, x + 14, y - 18, w - 28, 74, 10); c.fill();
    c.strokeStyle = '#ffd95e'; c.lineWidth = 1.5; c.stroke();
    if (f.heal) {
      text(c, 'Mend ' + f.defender.name + ': +' + f.heal + ' HP', x + 28, y + 6, 17, '#aef2b8', 800);
      text(c, 'Click to heal. No counterattack.', x + 28, y + 30, 14, '#e6f4e8', 600);
    } else {
      text(c, f.attacker.name + ' → ' + f.defender.name + ':  ' + f.f.damage + ' damage · ' + f.f.hit + '% to hit', x + 28, y + 6, 17, '#ffe9a8', 800);
      const bits = [];
      if (f.f.cover) bits.push('pinewood cover −' + f.f.cover + '%');
      if (f.f.pierces) bits.push('piercing: cover ignored');
      if (f.f.highGround) bits.push('high ground +1');
      text(c, bits.length ? bits.join(' · ') : 'Clear shot.', x + 28, y + 28, 13.5, '#f2e8c8', 600);
      text(c, f.f.counter ? 'Counterattack: ' + f.f.counter.damage + ' damage · ' + f.f.counter.hit + '% — click to strike.' : 'No counterattack — click to strike.', x + 28, y + 48, 13.5, '#f2e8c8', 600);
    }
    y += 70;
  }

  text(c, 'BATTLE LOG', x + 18, y, 13, '#8fd0f2', 800); y += 20;
  for (const line of state.log.slice(-5)) { text(c, line, x + 18, y, 13.5, '#d7e7f0', 600); y += 19; }
}

export function draw(c, state) {
  const grad = c.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, '#17384a'); grad.addColorStop(1, '#0e2432');
  c.fillStyle = grad; c.fillRect(0, 0, 1280, 720);
  text(c, 'TIDEGLASS TACTICS', 24, 42, 34, '#ffe9a8', 900);
  text(c, 'Four lighthouse keepers hold the island against the storm raiders.', 24, 68, 16, '#cfe3ef', 600);
  const phaseLabel = state.mode === 'start' ? 'Click Start battle' : state.phase === 'player' ? '● YOUR PHASE — Round ' + state.round : state.phase === 'enemy' ? '● RAIDER PHASE — Round ' + state.round : '● BATTLE OVER';
  c.fillStyle = state.phase === 'player' ? '#2f7d4f' : '#8a3b3b';
  roundRect(c, 980, 18, 276, 40, 20); c.fill();
  text(c, phaseLabel, 1118, 44, 16.5, '#fff', 800, 'center');

  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTerrain(c, x, y);
  // lighthouse hp
  const lh = tileCentre(LIGHTHOUSE.x, LIGHTHOUSE.y);
  c.fillStyle = 'rgba(0,0,0,0.55)'; roundRect(c, lh.px - 24, lh.py + 25, 48, 9, 4); c.fill();
  c.fillStyle = '#ffd95e'; roundRect(c, lh.px - 23, lh.py + 26, 46 * Math.max(0, state.lighthouse.hp / state.lighthouse.maxHp), 7, 3); c.fill();

  if (state.selected && state.reachable) {
    for (const node of state.reachable.values()) {
      if (node.x === state.selected.x && node.y === state.selected.y) continue;
      c.fillStyle = 'rgba(80,170,255,0.38)';
      c.fillRect(OX + node.x * TILE + 2, OY + node.y * TILE + 2, TILE - 4, TILE - 4);
      c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath();
      c.arc(OX + node.x * TILE + TILE / 2, OY + node.y * TILE + TILE / 2, 4, 0, 7); c.fill();
    }
  }
  if (state.selected && state.threat) {
    c.strokeStyle = 'rgba(255,80,80,0.9)'; c.lineWidth = 3;
    for (const k of state.threat) {
      const [x, y] = k.split(',').map(Number);
      const foe = state.units.find(u => u.hp > 0 && u.side === 'enemy' && u.x === x && u.y === y);
      if (foe) { c.beginPath(); c.arc(OX + x * TILE + TILE / 2, OY + y * TILE + TILE / 2, 27, 0, 7); c.stroke(); }
    }
  }
  if (state.cursor) {
    c.strokeStyle = '#ffffff'; c.lineWidth = 2.5;
    c.strokeRect(OX + state.cursor.x * TILE + 3, OY + state.cursor.y * TILE + 3, TILE - 6, TILE - 6);
  }
  if (state.selected) {
    c.strokeStyle = '#ffd95e'; c.lineWidth = 4;
    c.strokeRect(OX + state.selected.x * TILE + 2, OY + state.selected.y * TILE + 2, TILE - 4, TILE - 4);
  }
  for (const u of state.units) if (u.hp > 0) drawUnit(c, u, state);
  for (const fx of state.effects || []) {
    const { px, py } = tileCentre(fx.x, fx.y);
    text(c, fx.label, px, py - 38 - fx.age * 22, 20, fx.colour, 900, 'center');
  }

  drawPanel(c, state);
  text(c, 'Mouse: keeper → blue tile → red-ringed foe.  Keys: arrows+Enter, E end, W wait, R restart, H help.', 24, 676, 14.5, '#a8c8dc', 600);
  text(c, 'Pinewood: cover · Hill: +1 damage · River/rock block · Bridge crosses.', 24, 700, 14.5, '#7fa3b8', 600);

  if (state.mode === 'start' || state.mode === 'won' || state.mode === 'lost' || state.mode === 'help') {
    c.fillStyle = 'rgba(8,20,28,0.72)'; c.fillRect(0, 0, 1280, 720);
    c.fillStyle = '#16303f'; roundRect(c, 290, 150, 700, 420, 20); c.fill();
    c.strokeStyle = '#ffd95e'; c.lineWidth = 2.5; c.stroke();
    const title = state.mode === 'start' ? 'TIDEGLASS TACTICS' : state.mode === 'won' ? '🏆 THE LIGHT HOLDS!' : state.mode === 'lost' ? '🌑 THE LIGHT GOES OUT' : 'HOW TO PLAY';
    text(c, title, 640, 225, 40, '#ffe9a8', 900, 'center');
    const lines = state.mode === 'won'
      ? ['Every storm raider is routed and the lighthouse still burns.', 'Rounds taken: ' + state.round + ' · Keepers standing: ' + state.units.filter(u => u.side === 'player' && u.hp > 0).length + '/4', 'Click Restart (or press R) to defend the island again.']
      : state.mode === 'lost'
        ? [state.loseReason || 'The keepers have fallen.', 'You held for ' + state.round + ' round(s). Use pinewood cover, the hill,', 'and the bridge chokepoint — then try again with Restart (R).']
        : ['Move each keeper once per round: click a keeper, click a blue tile,', 'then click a red-ringed raider to attack (hover first for the', 'damage preview), or Wait. End Phase hands over to the raiders.', '', 'Mara shields neighbours · Finn pierces cover at range 2–3 ·', 'Sol mends allies · Pip moves again after attacking.', 'Pinewood hides you, hills hit harder, the river funnels raiders', 'over the bridge. Protect the lighthouse (36 HP)!'];
    lines.forEach((s, i) => text(c, s, 640, 272 + i * 29, 19, '#e6f2f8', 600, 'center'));
    c.fillStyle = '#2f7d4f'; roundRect(c, 490, 492, 300, 56, 28); c.fill();
    text(c, state.mode === 'start' ? '▶  Start battle' : state.mode === 'help' ? 'Back to battle' : '↻  Play again', 640, 529, 22, '#fff', 800, 'center');
  }
}
