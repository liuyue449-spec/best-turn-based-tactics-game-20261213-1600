// Enemy AI: score every reachable tile by what the unit could do from it —
// a killing blow first, then expected damage, then closing on the nearest
// keeper or the lighthouse, with a small bonus for ending in cover.

import { terrainAt, manhattan, LIGHTHOUSE } from './board.js';
import { reachableTiles } from './path.js';
import { forecast, forecastLighthouse } from './combat.js';

export function planEnemyMove(enemy, units, lighthouse) {
  const players = units.filter(u => u.side === 'player' && u.hp > 0);
  const reach = reachableTiles(enemy, units);
  let best = null;
  for (const node of reach.values()) {
    const ghost = { ...enemy, x: node.x, y: node.y };
    let score = terrainAt(node.x, node.y).cover * 0.04 - node.cost * 0.01;
    let target = null;
    for (const p of players) {
      const d = manhattan(ghost, p);
      if (d >= enemy.minRange && d <= enemy.maxRange) {
        const f = forecast(ghost, p, units);
        const value = f.damage * f.hit / 100 + (f.damage >= p.hp ? 30 : 0) - (f.counter ? f.counter.damage * 0.4 : 0);
        if (!target || value > target.value) target = { unit: p, value };
      }
    }
    const dl = manhattan(ghost, LIGHTHOUSE);
    if (lighthouse.hp > 0 && dl >= enemy.minRange && dl <= enemy.maxRange) {
      const value = forecastLighthouse(ghost).damage * 0.45;
      if (!target || value > target.value) target = { lighthouse: true, value };
    }
    if (target) score += 50 + target.value;
    else {
      const nearest = Math.min(...players.map(p => manhattan(ghost, p)), manhattan(ghost, LIGHTHOUSE) + 1);
      score -= nearest * 2;
    }
    if (!best || score > best.score) best = { x: node.x, y: node.y, score, target };
  }
  return best;
}
