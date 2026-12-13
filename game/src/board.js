// Tideglass Tactics — board, terrain and unit roster definitions.
// The map is a small island: a lighthouse in the north, a river and one
// bridge through the middle, woods and hills that change every plan.

export const COLS = 11;
export const ROWS = 8;

export const TERRAIN = {
  '.': { name: 'Meadow', cost: 1, cover: 0, defence: 0, passable: true, colour: '#7fae5a', dark: '#6f9c4e' },
  F: { name: 'Pinewood', cost: 2, cover: 20, defence: 1, passable: true, colour: '#4e7d46', dark: '#426c3b' },
  H: { name: 'Hill', cost: 2, cover: 10, defence: 1, passable: true, colour: '#b3a06b', dark: '#9d8b58' },
  '~': { name: 'River', cost: 99, cover: 0, defence: 0, passable: false, colour: '#3d7ea6', dark: '#336d90' },
  B: { name: 'Bridge', cost: 1, cover: 0, defence: 0, passable: true, colour: '#a97c50', dark: '#8f683f' },
  R: { name: 'Rock', cost: 99, cover: 0, defence: 0, passable: false, colour: '#8d9299', dark: '#767c83' },
  L: { name: 'Lighthouse', cost: 99, cover: 0, defence: 0, passable: false, colour: '#e8e2d0', dark: '#cfc6ab' },
};

export const MAP = [
  '~~.F..H.F.~',
  '~..F..R..H~',
  '..F..F...F.',
  '.H..FL.F..H',
  '..~~.B.~~..',
  '.F..~~~..F.',
  '..H.F...H..',
  '~...F.F...~',
];

export const LIGHTHOUSE = { x: 5, y: 3, hp: 36, maxHp: 36 };

// speed only orders the turn-order ribbon; each side still acts as a phase.
export const ROSTER = [
  { id: 'mara', side: 'player', name: 'Mara', role: 'Warden', x: 4, y: 6, hp: 24, move: 4, atk: 8, def: 3, minRange: 1, maxRange: 1, speed: 5, colour: '#2f6fb2', ability: 'Shieldwall: allies beside Mara take 2 less damage.' },
  { id: 'finn', side: 'player', name: 'Finn', role: 'Archer', x: 6, y: 7, hp: 16, move: 4, atk: 7, def: 1, minRange: 2, maxRange: 3, speed: 7, colour: '#3f9e63', ability: 'Piercing shot: ignores pinewood cover.' },
  { id: 'sol', side: 'player', name: 'Sol', role: 'Tidecaller', x: 5, y: 7, hp: 15, move: 3, atk: 6, def: 1, minRange: 1, maxRange: 2, speed: 6, colour: '#7a5fc0', ability: 'Mend: click a hurt ally in range to heal 8 instead of attacking.' },
  { id: 'pip', side: 'player', name: 'Pip', role: 'Scout', x: 3, y: 7, hp: 17, move: 6, atk: 5, def: 2, minRange: 1, maxRange: 1, speed: 9, colour: '#d98a2b', ability: 'Swift feet: Pip may move again after attacking.' },
  { id: 'brute1', side: 'enemy', name: 'Ghor', role: 'Brute', x: 2, y: 1, hp: 22, move: 3, atk: 8, def: 2, minRange: 1, maxRange: 1, speed: 4, colour: '#b23a3a', ability: 'Heavy club.' },
  { id: 'sting1', side: 'enemy', name: 'Vex', role: 'Stinger', x: 8, y: 1, hp: 14, move: 5, atk: 6, def: 1, minRange: 1, maxRange: 1, speed: 8, colour: '#c25a8a', ability: 'Fast wings.' },
  { id: 'hex1', side: 'enemy', name: 'Moth', role: 'Hexer', x: 7, y: 0, hp: 14, move: 3, atk: 7, def: 0, minRange: 2, maxRange: 2, speed: 6, colour: '#5a4a8a', ability: 'Hex bolt at range 2.' },
  { id: 'brute2', side: 'enemy', name: 'Brak', role: 'Brute', x: 8, y: 3, hp: 22, move: 3, atk: 8, def: 2, minRange: 1, maxRange: 1, speed: 3, colour: '#b23a3a', ability: 'Heavy club.' },
  { id: 'sting2', side: 'enemy', name: 'Nix', role: 'Stinger', x: 1, y: 3, hp: 14, move: 5, atk: 6, def: 1, minRange: 1, maxRange: 1, speed: 8, colour: '#c25a8a', ability: 'Fast wings.' },
  { id: 'hex2', side: 'enemy', name: 'Umbra', role: 'Hexer', x: 3, y: 0, hp: 14, move: 3, atk: 7, def: 0, minRange: 2, maxRange: 2, speed: 5, colour: '#5a4a8a', ability: 'Hex bolt at range 2.' },
];

export function terrainAt(x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return TERRAIN[MAP[y][x]];
}
export function terrainChar(x, y) { return MAP[y][x]; }
export function manhattan(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
export function key(x, y) { return x + ',' + y; }
