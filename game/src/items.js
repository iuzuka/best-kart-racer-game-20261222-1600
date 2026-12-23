// Pickup items: the roll when a kart breaks an item box, and what each item does
// when fired. Cabai Boost = a burst of speed, Roket Kembang = a firework rocket
// that hunts the kart ahead, Kulit Pisang = a banana skin dropped behind you.

import { clamp } from './config.js';

/**
 * Roll an item for a racer in `position` (1..8) of 8. Leaders mostly get bananas
 * to defend with; the back of the pack gets rockets and boosts to fight back.
 */
export function rollItem(rng, position) {
  const behind = clamp((position - 1) / 7, 0, 1); // 0 leading, 1 last
  const rocketChance = 0.12 + behind * 0.42;
  const boostChance = 0.30 + behind * 0.25;
  const roll = rng();
  if (roll < rocketChance) return 'roket';
  if (roll < rocketChance + boostChance) return 'cabai';
  return 'pisang';
}

/** Fire `kart`'s held item into the race state. Returns an event name for audio/HUD. */
export function useItem(state, kart) {
  const item = kart.item;
  if (!item || kart.spinTimer > 0) return null;
  kart.item = null;
  if (item === 'cabai') {
    kart.boostTimer = Math.max(kart.boostTimer, 1.7);
    return 'boost';
  }
  if (item === 'roket') {
    state.rockets.push({
      owner: kart.id,
      dist: kart.dist + 900,
      x: kart.x,
      speed: 16500,
      life: 4.5,
    });
    return 'rocket';
  }
  // pisang: drop a skin just behind the kart; it arms after a short moment so the
  // owner does not spin on their own peel.
  state.bananas.push({ dist: kart.dist - 700, x: kart.x, armTimer: 1.2, life: 30 });
  return 'banana';
}

/** Advance rockets and bananas; spin any kart they catch. Pushes audio events. */
export function stepItems(state, dt) {
  const { track } = state;
  for (const rocket of state.rockets) {
    rocket.dist += rocket.speed * dt;
    rocket.life -= dt;
    // Steer toward the nearest kart ahead of the rocket.
    let target = null;
    for (const kart of state.karts) {
      if (kart.id === rocket.owner || kart.finished) continue;
      const gap = kart.dist - rocket.dist;
      if (gap > -400 && gap < 9000 && (!target || gap < target.dist - rocket.dist)) target = kart;
    }
    if (target) rocket.x += clamp(target.x - rocket.x, -1.8 * dt, 1.8 * dt);
    if (target && Math.abs(target.dist - rocket.dist) < 650 && Math.abs(target.x - rocket.x) < 0.55) {
      spinKart(state, target, 'rocketHit');
      rocket.life = 0;
      state.bursts.push({ dist: target.dist, x: target.x, timer: 0.7, kind: 'firework' });
    }
    if (rocket.dist - state.player.dist > track.length * 0.6) rocket.life = 0;
  }
  state.rockets = state.rockets.filter((r) => r.life > 0);

  for (const banana of state.bananas) {
    banana.armTimer -= dt;
    banana.life -= dt;
    if (banana.armTimer > 0) continue;
    for (const kart of state.karts) {
      if (kart.spinTimer > 0 || kart.finished) continue;
      if (Math.abs(kart.dist - banana.dist) < 520 && Math.abs(kart.x - banana.x) < 0.42) {
        spinKart(state, kart, 'bananaHit');
        banana.life = 0;
        break;
      }
    }
  }
  state.bananas = state.bananas.filter((b) => b.life > 0);
  for (const burst of state.bursts) burst.timer -= dt;
  state.bursts = state.bursts.filter((b) => b.timer > 0);
}

/** Send a kart spinning: speed bleeds off, control returns after the spin. */
export function spinKart(state, kart, event) {
  if (kart.spinTimer > 0) return;
  kart.spinTimer = 1.7;
  kart.boostTimer = 0;
  kart.drifting = false;
  kart.driftCharge = 0;
  state.events.push({ type: event, kart: kart.id });
  if (kart.isPlayer) state.message = { text: 'ADUH! KENA!', timer: 1.4 };
}
