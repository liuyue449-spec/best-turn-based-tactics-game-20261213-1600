// Tideglass Tactics — entry point, second pass. The first pass had the core
// loop (select, move, attack, raider phase, win/lose); this revision adds
// hover damage previews, Sol's mend, Pip's second move, keyboard play,
// floating combat text, a step-by-step animated raider phase, a seeded RNG
// for repeatable tests, and the ?shot= setups used for the screenshots.

import { ROSTER, LIGHTHOUSE, key } from './board.js';
import { reachableTiles, threatTiles, inRange, pathTo } from './path.js';
import { forecast, resolveAttack } from './combat.js';
import { planEnemyMove } from './ai.js';
import { draw, TILE, OX, OY } from './render.js';
import { blip } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);

// Deterministic RNG when ?seed= is present (tests, screenshots); otherwise
// every battle rolls fresh dice.
function makeRng() {
  if (!params.has('seed')) return Math.random;
  let a = Number(params.get('seed')) >>> 0 || 1;
  return () => {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
let rng = makeRng();
const sleep = ms => new Promise(r => setTimeout(r, ms));

function freshState() {
  return {
    units: ROSTER.map(u => ({ ...u, maxHp: u.hp, acted: false, moved: false, swiftUsed: false })),
    lighthouse: { ...LIGHTHOUSE },
    round: 1, phase: 'player', mode: 'start',
    selected: null, reachable: null, threat: null, forecastInfo: null,
    cursor: { x: 4, y: 6 }, effects: [], loseReason: '', busy: false,
    log: ['Storm raiders are landing in the north!', 'Hold the bridge and keep the light burning.'],
  };
}
let state = freshState();

function say(msg) { statusEl.textContent = msg; }
function log(msg) { state.log.push(msg); say(msg); }
function unitAt(x, y) { return state.units.find(u => u.hp > 0 && u.x === x && u.y === y); }
function byId(id) { return state.units.find(u => u.id === id); }
function effect(x, y, label, colour) { state.effects.push({ x, y, label, colour, age: 0 }); }

function select(unit) {
  state.selected = unit;
  state.reachable = unit && !unit.moved ? reachableTiles(unit, state.units) : null;
  state.threat = unit ? threatTiles(unit, state.units) : null;
  state.forecastInfo = null;
  if (unit) { state.cursor = { x: unit.x, y: unit.y }; blip('select'); }
}
function deselect() {
  state.selected = null; state.reachable = null; state.threat = null; state.forecastInfo = null;
}

function checkEnd() {
  if (state.units.every(u => u.side === 'enemy' || u.hp <= 0)) {
    state.mode = 'won'; state.phase = 'over'; blip('win'); log('Victory — the light holds!'); return true;
  }
  if (state.lighthouse.hp <= 0) {
    state.mode = 'lost'; state.phase = 'over'; state.loseReason = 'The lighthouse was smashed dark.';
    blip('lose'); return true;
  }
  if (state.units.every(u => u.side === 'player' || u.hp <= 0)) {
    state.mode = 'lost'; state.phase = 'over'; state.loseReason = 'All four keepers have fallen.';
    blip('lose'); return true;
  }
  return false;
}

function finishUnit(unit) {
  unit.acted = true; unit.moved = true; deselect();
  if (!checkEnd() && state.units.filter(u => u.side === 'player' && u.hp > 0).every(u => u.acted)) endPhase();
}

function attack(attacker, defender) {
  for (const ev of resolveAttack(attacker, defender, state.units, rng)) {
    if (ev.kind === 'hit') {
      log(attacker.name + ' hits ' + defender.name + ' for ' + ev.damage + (ev.killed ? ' — down!' : '.'));
      effect(defender.x, defender.y, '-' + ev.damage, '#ff9a9a'); blip('hit');
    }
    if (ev.kind === 'miss') {
      log(attacker.name + ' misses ' + defender.name + ' (' + ev.why + ').');
      effect(defender.x, defender.y, 'MISS', '#ffffff'); blip('miss');
    }
    if (ev.kind === 'counter') {
      log(defender.name + ' counters ' + attacker.name + ' for ' + ev.damage + '.');
      effect(attacker.x, attacker.y, '-' + ev.damage, '#ffb27a');
    }
    if (ev.kind === 'counter-miss') log(defender.name + "'s counterattack misses.");
  }
}

function canMend(sol, ally) {
  return sol.role === 'Tidecaller' && ally.side === 'player' && ally.id !== sol.id &&
    ally.hp > 0 && ally.hp < ally.maxHp && inRange(sol, ally);
}

function clickTile(x, y) {
  if (state.mode !== 'play' || state.phase !== 'player' || state.busy) return;
  const clicked = unitAt(x, y);
  const sel = state.selected;
  if (sel && clicked && clicked.side === 'enemy' && inRange(sel, clicked)) {
    attack(sel, clicked);
    // Pip's swift feet: one extra move after attacking, once per round.
    if (sel.role === 'Scout' && sel.hp > 0 && !sel.swiftUsed && !checkEnd()) {
      sel.swiftUsed = true; sel.moved = false;
      log('Pip darts away — move Pip once more, or Wait.');
      select(sel); return;
    }
    finishUnit(sel); return;
  }
  if (sel && clicked && canMend(sel, clicked)) {
    const healed = Math.min(8, clicked.maxHp - clicked.hp);
    clicked.hp += healed;
    log('Sol mends ' + clicked.name + ' for ' + healed + ' HP.');
    effect(clicked.x, clicked.y, '+' + healed, '#aef2b8'); blip('heal');
    finishUnit(sel); return;
  }
  if (clicked && clicked.side === 'player' && !clicked.acted) { select(clicked); return; }
  if (sel && state.reachable && state.reachable.has(key(x, y)) && !(x === sel.x && y === sel.y)) {
    sel.x = x; sel.y = y; sel.moved = true; blip('move');
    log(sel.name + ' moves to ' + (x + 1) + ',' + (y + 1) + '. Now strike, mend, or Wait.');
    state.reachable = null; state.threat = threatTiles(sel, state.units);
    return;
  }
  if (sel && clicked === sel) finishUnit(sel);
}

function hoverTile(x, y) {
  if (state.mode !== 'play' || state.phase !== 'player' || !state.selected) return;
  const sel = state.selected, hovered = unitAt(x, y);
  if (hovered && hovered.side === 'enemy' && inRange(sel, hovered)) {
    state.forecastInfo = { attacker: sel, defender: hovered, f: forecast(sel, hovered, state.units) };
  } else if (hovered && canMend(sel, hovered)) {
    state.forecastInfo = { attacker: sel, defender: hovered, heal: Math.min(8, hovered.maxHp - hovered.hp) };
  } else state.forecastInfo = null;
}

function endPhase() {
  if (state.phase !== 'player' || state.mode !== 'play' || state.busy) return;
  deselect(); state.phase = 'enemy'; blip('turn');
  log('Raider phase — round ' + state.round + '.');
  enemyPhase();
}

async function enemyPhase() {
  state.busy = true;
  await sleep(500);
  for (const enemy of state.units.filter(u => u.side === 'enemy' && u.hp > 0)) {
    if (checkEnd()) { state.busy = false; return; }
    const plan = planEnemyMove(enemy, state.units, state.lighthouse);
    const path = pathTo(reachableTiles(enemy, state.units), plan.x, plan.y) || [];
    for (const step of path.slice(1)) { enemy.x = step.x; enemy.y = step.y; await sleep(150); }
    if (plan.target && plan.target.unit && plan.target.unit.hp > 0) {
      attack(enemy, plan.target.unit); await sleep(420);
    } else if (plan.target && plan.target.lighthouse) {
      const dmg = Math.max(1, enemy.atk - 4);
      state.lighthouse.hp = Math.max(0, state.lighthouse.hp - dmg);
      log(enemy.name + ' batters the lighthouse for ' + dmg + '!');
      effect(LIGHTHOUSE.x, LIGHTHOUSE.y, '-' + dmg, '#ffd95e'); blip('hit'); await sleep(420);
    }
  }
  if (checkEnd()) { state.busy = false; return; }
  // The lighthouse beam singes the nearest raider each round.
  const foes = state.units.filter(u => u.side === 'enemy' && u.hp > 0)
    .sort((a, b) => (Math.abs(a.x - LIGHTHOUSE.x) + Math.abs(a.y - LIGHTHOUSE.y)) - (Math.abs(b.x - LIGHTHOUSE.x) + Math.abs(b.y - LIGHTHOUSE.y)));
  if (foes[0]) {
    foes[0].hp = Math.max(0, foes[0].hp - 3);
    log('The lighthouse beam singes ' + foes[0].name + ' for 3.');
    effect(foes[0].x, foes[0].y, '-3 beam', '#ffd95e');
    await sleep(420);
  }
  if (checkEnd()) { state.busy = false; return; }
  state.round++;
  state.phase = 'player'; state.busy = false;
  for (const u of state.units) { u.acted = false; u.moved = false; u.swiftUsed = false; }
  log('Round ' + state.round + ' — your phase. Click a keeper.');
  blip('turn');
}

function restart(toStart) {
  rng = makeRng();
  state = freshState();
  state.mode = toStart ? 'start' : 'play';
  if (!toStart) log('Round 1 — your phase. Click a keeper (blue).');
  window.__game = api;
}

// Screenshot setups: real mid-battle positions, rendered by the same code
// path as play. The cover shows move tiles, strike rings and the preview.
function shotSetup(name) {
  restart(false);
  const put = (id, x, y, hp) => { const u = byId(id); u.x = x; u.y = y; if (hp != null) u.hp = hp; return u; };
  if (name === 'start') { state.mode = 'start'; return; }
  if (name === 'cover' || name === 'preview') {
    state.round = 3;
    put('mara', 4, 4, 19); put('finn', 7, 5, 16); put('sol', 5, 6, 12); put('pip', 2, 5, 14);
    put('brute1', 4, 3, 15); put('sting1', 7, 3, 11); put('hex1', 6, 2, 14);
    put('brute2', 8, 3, 22); put('sting2', 1, 4, 9); put('hex2', 3, 1, 8);
    state.lighthouse.hp = 29;
    state.log = ['Round 3 — raiders are at the bridge!', 'Mara holds the crossing; Finn covers the east bank.'];
    if (name === 'cover') { select(byId('finn')); hoverTile(7, 3); }
    else { select(byId('mara')); hoverTile(4, 3); }
    return;
  }
  if (name === 'victory') {
    state.round = 6;
    put('mara', 5, 4, 11); put('finn', 7, 5, 9); put('sol', 3, 5, 13); put('pip', 1, 4, 7);
    for (const u of state.units) if (u.side === 'enemy') u.hp = 0;
    state.lighthouse.hp = 22;
    state.log = ['Pip fells the last raider at the bridge!', 'Victory — the light holds!'];
    state.mode = 'won'; state.phase = 'over';
  }
}

function canvasPoint(ev) {
  const r = canvas.getBoundingClientRect();
  return { px: (ev.clientX - r.left) * 1280 / r.width, py: (ev.clientY - r.top) * 720 / r.height };
}
function tileAt(ev) {
  const { px, py } = canvasPoint(ev);
  const x = Math.floor((px - OX) / TILE), y = Math.floor((py - OY) / TILE);
  return x >= 0 && x < 11 && y >= 0 && y < 8 ? { x, y, px, py } : { px, py };
}

canvas.addEventListener('click', (ev) => {
  const t = tileAt(ev);
  if (state.mode !== 'play') {
    if (t.px > 490 && t.px < 790 && t.py > 492 && t.py < 548) {
      if (state.mode === 'help') state.mode = 'play';
      else restart(false);
    }
    return;
  }
  if (t.x != null) { state.cursor = { x: t.x, y: t.y }; clickTile(t.x, t.y); }
});
canvas.addEventListener('mousemove', (ev) => {
  const t = tileAt(ev);
  if (t.x != null) { state.cursor = { x: t.x, y: t.y }; hoverTile(t.x, t.y); }
});

document.getElementById('endTurn').addEventListener('click', endPhase);
document.getElementById('restartBtn').addEventListener('click', () => restart(false));
document.getElementById('waitBtn').addEventListener('click', () => { if (state.selected) finishUnit(state.selected); });
document.getElementById('helpBtn').addEventListener('click', () => { if (state.mode === 'play') state.mode = 'help'; });

window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (state.mode === 'start' && (k === 'enter' || k === ' ')) { restart(false); return; }
  if ((state.mode === 'won' || state.mode === 'lost') && k === 'r') { restart(false); return; }
  if (state.mode === 'help' && (k === 'h' || k === 'escape' || k === 'enter')) { state.mode = 'play'; return; }
  if (state.mode !== 'play') return;
  const cur = state.cursor;
  if (k === 'arrowleft') cur.x = Math.max(0, cur.x - 1);
  else if (k === 'arrowright') cur.x = Math.min(10, cur.x + 1);
  else if (k === 'arrowup') cur.y = Math.max(0, cur.y - 1);
  else if (k === 'arrowdown') cur.y = Math.min(7, cur.y + 1);
  else if (k === 'enter' || k === ' ') { clickTile(cur.x, cur.y); ev.preventDefault(); }
  else if (k === 'e') endPhase();
  else if (k === 'w') { if (state.selected) finishUnit(state.selected); }
  else if (k === 'r') restart(false);
  else if (k === 'h') state.mode = 'help';
  else if (k === 'escape') deselect();
  hoverTile(cur.x, cur.y);
});

const api = { get state() { return state; }, clickTile, hoverTile, endPhase, restart, select, byId };
window.__game = api;

if (params.has('shot')) shotSetup(params.get('shot'));

const endBtn = document.getElementById('endTurn');
const waitBtn = document.getElementById('waitBtn');
function frame() {
  for (const fx of state.effects) fx.age += 0.016;
  state.effects = state.effects.filter(fx => fx.age < 1.1);
  endBtn.disabled = !(state.mode === 'play' && state.phase === 'player' && !state.busy);
  waitBtn.disabled = !state.selected;
  draw(ctx, state);
  requestAnimationFrame(frame);
}
frame();
