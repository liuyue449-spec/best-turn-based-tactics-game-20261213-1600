// Movement: Dijkstra over terrain costs. Occupied tiles block passage for
// everyone; a unit may end only on a free, passable tile.

import { COLS, ROWS, terrainAt, key } from './board.js';

export function occupiedMap(units, exceptId) {
  const map = new Map();
  for (const u of units) if (u.hp > 0 && u.id !== exceptId) map.set(key(u.x, u.y), u);
  return map;
}

// Returns Map key -> {x, y, cost, prev} for every tile reachable this turn.
export function reachableTiles(unit, units) {
  const blocked = occupiedMap(units, unit.id);
  const best = new Map();
  const start = { x: unit.x, y: unit.y, cost: 0, prev: null };
  best.set(key(unit.x, unit.y), start);
  const queue = [start];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
      const t = terrainAt(x, y);
      if (!t.passable || blocked.has(key(x, y))) continue;
      const cost = cur.cost + t.cost;
      if (cost > unit.move) continue;
      const old = best.get(key(x, y));
      if (!old || cost < old.cost) {
        const node = { x, y, cost, prev: cur };
        best.set(key(x, y), node);
        queue.push(node);
      }
    }
  }
  return best;
}

export function pathTo(reachable, x, y) {
  let node = reachable.get(key(x, y));
  if (!node) return null;
  const path = [];
  while (node) { path.unshift({ x: node.x, y: node.y }); node = node.prev; }
  return path;
}

// Tiles a unit could strike from any tile it can reach (for the red overlay),
// plus the tiles it can strike from where it stands.
export function threatTiles(unit, units) {
  const reach = reachableTiles(unit, units);
  const threat = new Set();
  for (const node of reach.values()) {
    for (let dx = -unit.maxRange; dx <= unit.maxRange; dx++) {
      for (let dy = -unit.maxRange; dy <= unit.maxRange; dy++) {
        const d = Math.abs(dx) + Math.abs(dy);
        if (d < unit.minRange || d > unit.maxRange) continue;
        const x = node.x + dx, y = node.y + dy;
        if (x >= 0 && y >= 0 && x < COLS && y < ROWS) threat.add(key(x, y));
      }
    }
  }
  return threat;
}

export function inRange(attacker, target) {
  const d = Math.abs(attacker.x - target.x) + Math.abs(attacker.y - target.y);
  return d >= attacker.minRange && d <= attacker.maxRange;
}
