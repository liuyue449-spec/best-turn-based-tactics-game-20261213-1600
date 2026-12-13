// Combat maths: one forecast function feeds the preview panel, the real
// resolution and the enemy AI, so what the player reads is what happens.

import { terrainAt, terrainChar, manhattan } from './board.js';
import { inRange } from './path.js';

export function shieldwallBonus(defender, units) {
  if (defender.side !== 'player' || defender.role === 'Warden') return 0;
  const mara = units.find(u => u.role === 'Warden' && u.hp > 0);
  return mara && manhattan(mara, defender) === 1 ? 2 : 0;
}

export function forecast(attacker, defender, units) {
  const ground = terrainAt(defender.x, defender.y);
  const highGround = terrainChar(attacker.x, attacker.y) === 'H' ? 1 : 0;
  const pierces = attacker.role === 'Archer';
  const cover = pierces ? 0 : ground.cover;
  const hit = Math.max(35, Math.min(100, 92 - cover));
  const damage = Math.max(1,
    attacker.atk + highGround - defender.def - ground.defence - shieldwallBonus(defender, units));
  let counter = null;
  if (defender.hp > damage && inRange(defender, attacker)) {
    const backGround = terrainAt(attacker.x, attacker.y);
    counter = {
      damage: Math.max(1, Math.floor((defender.atk - attacker.def - backGround.defence) / 2)),
      hit: Math.max(35, 92 - backGround.cover),
    };
  }
  return { hit, damage, counter, cover, highGround, pierces };
}

export function forecastLighthouse(attacker) {
  // Stone walls: battering the lighthouse is slow work (attack - 4).
  return { hit: 100, damage: Math.max(1, attacker.atk - 4), counter: null, cover: 0, highGround: 0 };
}

// rng is injected so tests and screenshot setups stay deterministic.
export function resolveAttack(attacker, defender, units, rng) {
  const f = forecast(attacker, defender, units);
  const events = [];
  if (rng() * 100 < f.hit) {
    defender.hp = Math.max(0, defender.hp - f.damage);
    events.push({ kind: 'hit', from: attacker, to: defender, damage: f.damage, killed: defender.hp === 0 });
  } else {
    events.push({ kind: 'miss', from: attacker, to: defender, why: f.cover ? 'pinewood cover' : 'a quick sidestep' });
  }
  if (defender.hp > 0 && f.counter) {
    if (rng() * 100 < f.counter.hit) {
      attacker.hp = Math.max(0, attacker.hp - f.counter.damage);
      events.push({ kind: 'counter', from: defender, to: attacker, damage: f.counter.damage, killed: attacker.hp === 0 });
    } else {
      events.push({ kind: 'counter-miss', from: defender, to: attacker });
    }
  }
  return events;
}
