// The race simulation: eight karts, three laps, drift-boosts, item boxes and a
// finish you can cross first. Pure logic with no DOM, so Node can play-test a whole
// race headlessly and the browser renders the same state the tests drive.

import { KART, RACERS, STEP, TOTAL_LAPS, clamp, makeRng } from './config.js';
import { buildTrack, curveAt, segmentAt } from './track.js';
import { rollItem, stepItems, useItem } from './items.js';

export const PHASE_COUNTDOWN = 'countdown';
export const PHASE_RACING = 'racing';
export const PHASE_FINISHED = 'finished';

/** A fresh race on the grid: two-wide rows, you start 6th with work to do. */
export function createRace(seed = 7) {
  const track = buildTrack(seed);
  const rng = makeRng(seed * 31 + 101);
  const gridOrder = [1, 2, 3, 4, 5, 0, 6, 7]; // racer ids front to back; player 6th
  const karts = RACERS.map((racer, id) => {
    const slot = gridOrder.indexOf(id);
    const row = Math.floor(slot / 2);
    return {
      id,
      name: racer.name,
      kartColor: racer.kart,
      helmetColor: racer.helmet,
      skill: racer.skill,
      isPlayer: !!racer.player,
      dist: -row * 1500 - 400,               // world units from the start line
      x: slot % 2 === 0 ? -0.42 : 0.42,      // lateral position, -1..1 is asphalt
      speed: 0,
      lap: 1,
      position: slot + 1,
      item: null,
      itemRoulette: 0,                        // seconds of item-slot spinning left
      boostTimer: 0,
      spinTimer: 0,
      drifting: false,
      driftDir: 0,
      driftCharge: 0,
      driftTier: 0,
      steerVisual: 0,
      finished: false,
      finishTime: null,
      wobble: rng() * Math.PI * 2,            // AI lateral wander phase
      aggression: 0.7 + rng() * 0.6,
      dodgesBananas: rng() < 0.55,
    };
  });
  const state = {
    track,
    rng,
    karts,
    player: karts[0],
    rockets: [],
    bananas: [],
    bursts: [],
    events: [],
    phase: PHASE_COUNTDOWN,
    countdown: 3.6,
    countdownBeep: 4,
    time: 0,
    lapStart: 0,
    lastLap: null,
    bestLap: null,
    message: null,
    seed,
  };
  updatePositions(state);
  return state;
}

/** Live standings, best first (finished karts keep their finish order). */
export function standings(state) {
  return [...state.karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.dist - a.dist;
  });
}

function updatePositions(state) {
  standings(state).forEach((kart, i) => { kart.position = i + 1; });
}

/** Lap (1-based) a kart is on, from its total distance. */
export function lapOf(state, kart) {
  return clamp(Math.floor(kart.dist / state.track.length) + 1, 1, TOTAL_LAPS);
}

/**
 * Advance the race by dt seconds. `input` drives the player:
 * { steer: -1..1, throttle, brake, drift, useItem }.
 */
export function stepRace(state, input, dt) {
  state.events.length = 0;
  if (state.message) {
    state.message.timer -= dt;
    if (state.message.timer <= 0) state.message = null;
  }
  if (state.phase === PHASE_COUNTDOWN) {
    state.countdown -= dt;
    const beep = Math.ceil(state.countdown - 0.6);
    if (beep < state.countdownBeep && beep >= 0) {
      state.countdownBeep = beep;
      state.events.push({ type: beep === 0 ? 'go' : 'beep' });
    }
    if (state.countdown <= 0.6) {
      state.phase = PHASE_RACING;
      state.message = { text: 'GO!', timer: 1.1 };
    }
    return state;
  }
  if (state.phase === PHASE_FINISHED) {
    // Rivals keep cruising past the line so the podium scene stays alive.
    for (const kart of state.karts) if (!kart.isPlayer) stepAiKart(state, kart, dt);
    stepItems(state, dt);
    return state;
  }

  state.time += dt;
  stepPlayerKart(state, input, dt);
  for (const kart of state.karts) if (!kart.isPlayer) stepAiKart(state, kart, dt);
  bumpKarts(state);
  collectItemBoxes(state);
  stepItems(state, dt);
  updatePositions(state);
  checkLapAndFinish(state);
  return state;
}

function stepPlayerKart(state, input, dt) {
  const kart = state.player;
  const curve = curveAt(state.track, kart.dist);
  const speedPct = kart.speed / KART.maxSpeed;
  kart.steerVisual += ((input.steer || 0) - kart.steerVisual) * Math.min(1, dt * 10);

  if (kart.spinTimer > 0) {
    kart.spinTimer -= dt;
    kart.speed = Math.max(0, kart.speed - 7000 * dt);
    kart.drifting = false;
    kart.dist += kart.speed * dt;
    return;
  }

  // Drift: hold Shift/Space while steering at speed. The kart slides, sparks fly,
  // and releasing the drift fires a boost sized by how long you held it.
  const wantDrift = input.drift && Math.abs(input.steer) > 0.1 && kart.speed > KART.maxSpeed * KART.driftMinSpeed;
  if (wantDrift && !kart.drifting) {
    kart.drifting = true;
    kart.driftDir = Math.sign(input.steer);
    kart.driftCharge = 0;
  }
  if (kart.drifting) {
    if (!input.drift || kart.speed < KART.maxSpeed * 0.3) {
      kart.drifting = false;
      if (kart.driftCharge > 0.4) {
        kart.boostTimer = Math.max(kart.boostTimer, kart.driftCharge > 1.2 ? 1.5 : 0.85);
        state.events.push({ type: 'driftBoost', tier: kart.driftTier });
        state.message = { text: kart.driftTier >= 2 ? 'DRIFT BOOST MAKS!' : 'DRIFT BOOST!', timer: 0.9 };
      }
      kart.driftCharge = 0;
      kart.driftTier = 0;
    } else {
      kart.driftCharge += dt * (0.95 + Math.abs(curve) * 0.2);
      kart.driftTier = kart.driftCharge > 1.5 ? 2 : kart.driftCharge > 0.4 ? 1 : 0;
    }
  }

  const boosting = kart.boostTimer > 0;
  if (boosting) kart.boostTimer -= dt;
  const topSpeed = boosting ? KART.boostSpeed : KART.maxSpeed;
  if (input.throttle) kart.speed += KART.accel * dt * (boosting ? 1.5 : 1);
  else kart.speed -= KART.coastDecel * dt;
  if (input.brake) kart.speed -= KART.brake * dt;
  if (Math.abs(kart.x) > 1 && kart.speed > KART.offRoadLimit) {
    kart.speed -= KART.offRoadDecel * dt; // sand and grass drag
  }
  kart.speed = clamp(kart.speed, 0, topSpeed);
  if (!boosting && kart.speed > KART.maxSpeed) {
    kart.speed = Math.max(KART.maxSpeed, kart.speed - 2600 * dt);
  }

  // Steering bites harder at speed; drifting adds slide; curves throw you outward.
  const steerPower = KART.steerRate * (0.35 + 0.65 * speedPct) * (kart.drifting ? 1.45 : 1);
  kart.x += (input.steer || 0) * steerPower * dt;
  if (kart.drifting) kart.x += kart.driftDir * 0.55 * dt;
  kart.x -= curve * KART.centrifugal * speedPct * dt * (kart.drifting ? 0.45 : 1);
  kart.x = clamp(kart.x, -2.3, 2.3);
  kart.dist += kart.speed * dt;

  if (input.useItem) {
    const fired = useItem(state, kart);
    if (fired) state.events.push({ type: fired, kart: kart.id });
  }
  if (kart.itemRoulette > 0) kart.itemRoulette -= dt;
}

function stepAiKart(state, kart, dt) {
  if (kart.finished) { kart.dist += kart.speed * dt; return; }
  const curve = curveAt(state.track, kart.dist + 2600); // look into the corner
  if (kart.spinTimer > 0) {
    kart.spinTimer -= dt;
    kart.speed = Math.max(0, kart.speed - 7000 * dt);
    kart.dist += kart.speed * dt;
    return;
  }
  // Rubber-banding keeps the pack honest: far behind the player they find pace,
  // far ahead they ease off a touch. Corners cost speed, sharper ones cost more.
  const gap = kart.dist - state.player.dist;
  const rubber = clamp(-gap / 42000, -0.02, 0.095);
  const cornerLimit = 1 - Math.min(0.26, Math.abs(curve) * 0.048);
  let target = KART.maxSpeed * (kart.skill + rubber) * cornerLimit;
  if (kart.boostTimer > 0) { kart.boostTimer -= dt; target = KART.boostSpeed * 0.96; }
  const rate = kart.speed < target ? 2500 : 5200;
  kart.speed += clamp(target - kart.speed, -rate * dt, rate * dt);

  // Racing line: hug the inside of the bend ahead, wobble a little, dodge bananas.
  kart.wobble += dt * 0.7;
  let line = clamp(curve * 0.22, -0.72, 0.72) + Math.sin(kart.wobble) * 0.16;
  for (const banana of state.bananas) {
    const ahead = banana.dist - kart.dist;
    if (kart.dodgesBananas && ahead > 0 && ahead < 3200 && Math.abs(banana.x - kart.x) < 0.5) {
      line = banana.x + (kart.x >= banana.x ? 0.85 : -0.85);
    }
  }
  kart.x += clamp(line - kart.x, -1.5 * dt, 1.5 * dt);
  kart.steerVisual = clamp((line - kart.x) * 2, -1, 1);
  kart.dist += kart.speed * dt;

  // Rivals use items too: boosts on straights, rockets when someone is in range,
  // bananas when a kart is close behind.
  if (kart.item && state.phase === PHASE_RACING) {
    const ahead = state.karts.some((o) => o.id !== kart.id && o.dist - kart.dist > 1500 && o.dist - kart.dist < 16000);
    const behind = state.karts.some((o) => o.id !== kart.id && kart.dist - o.dist > 800 && kart.dist - o.dist < 9000);
    const wantsUse =
      (kart.item === 'cabai' && Math.abs(curve) < 1.2) ||
      (kart.item === 'roket' && ahead) ||
      (kart.item === 'pisang' && behind);
    if (wantsUse && state.rng() < dt * 0.45 * kart.aggression) {
      const fired = useItem(state, kart);
      if (fired) state.events.push({ type: fired, kart: kart.id });
    }
  }
  if (kart.itemRoulette > 0) kart.itemRoulette -= dt;
}

/** Soft kart-to-kart contact: nudge apart laterally, scrub a little speed. */
function bumpKarts(state) {
  for (let i = 0; i < state.karts.length; i++) {
    for (let j = i + 1; j < state.karts.length; j++) {
      const a = state.karts[i];
      const b = state.karts[j];
      if (Math.abs(a.dist - b.dist) < 620 && Math.abs(a.x - b.x) < 0.34) {
        const push = (a.x <= b.x ? -1 : 1) * 0.012;
        a.x = clamp(a.x + push, -2.3, 2.3);
        b.x = clamp(b.x - push, -2.3, 2.3);
        const slower = a.speed < b.speed ? a : b;
        const faster = slower === a ? b : a;
        if (faster.speed - slower.speed > 2600) faster.speed -= 900 * STEP;
      }
    }
  }
}

/** Driving through a glowing box grants an item (slot must be empty). */
function collectItemBoxes(state) {
  for (const kart of state.karts) {
    if (kart.item || kart.finished) continue;
    const seg = segmentAt(state.track, kart.dist);
    for (const box of seg.boxes) {
      if (box.taken > 0) continue;
      if (Math.abs(kart.x - box.x) < 0.38) {
        box.taken = 6; // seconds before the box reappears
        kart.item = rollItem(state.rng, kart.position);
        kart.itemRoulette = kart.isPlayer ? 0.8 : 0.3;
        state.events.push({ type: 'pickup', kart: kart.id, item: kart.item });
        if (kart.isPlayer) state.message = { text: 'DAPAT ITEM!', timer: 0.8 };
        break;
      }
    }
  }
  for (const seg of state.track.segments) {
    for (const box of seg.boxes) if (box.taken > 0) box.taken -= STEP;
  }
}

function checkLapAndFinish(state) {
  const player = state.player;
  const lap = lapOf(state, player);
  if (lap !== player.lap) {
    player.lap = lap;
    const lapTime = state.time - state.lapStart;
    state.lapStart = state.time;
    state.lastLap = lapTime;
    if (!state.bestLap || lapTime < state.bestLap) state.bestLap = lapTime;
    state.events.push({ type: 'lap', lap });
    state.message = {
      text: lap === TOTAL_LAPS ? 'LAP TERAKHIR!' : `LAP ${lap}/${TOTAL_LAPS}`,
      timer: 1.6,
    };
  }
  for (const kart of state.karts) {
    if (!kart.finished && kart.dist >= state.track.length * TOTAL_LAPS) {
      kart.finished = true;
      kart.finishTime = state.time;
      state.events.push({ type: 'kartFinished', kart: kart.id });
    }
  }
  if (player.finished && state.phase === PHASE_RACING) {
    state.phase = PHASE_FINISHED;
    updatePositions(state);
    state.events.push({ type: 'finish', position: player.position });
  }
}

/**
 * A competent autopilot for play-tests and screenshot scenes: aims for the racing
 * line, drifts the sharp bends, fires items when they make sense.
 */
export function autopilotInput(state) {
  const kart = state.player;
  const curveAhead = curveAt(state.track, kart.dist + 3400);
  const curveNow = curveAt(state.track, kart.dist + 600);
  let line = clamp(curveAhead * 0.24, -0.75, 0.75);
  // Chase the nearest item box when the slot is empty.
  if (!kart.item) {
    const segIdx = Math.floor(kart.dist / 200);
    for (let ahead = 0; ahead < 90; ahead++) {
      const seg = state.track.segments[((segIdx + ahead) % state.track.total + state.track.total) % state.track.total];
      const box = seg.boxes.find((b) => b.taken <= 0);
      if (box) { line = box.x; break; }
    }
  }
  for (const banana of state.bananas) {
    const ahead = banana.dist - kart.dist;
    if (ahead > 0 && ahead < 3600 && Math.abs(banana.x - kart.x) < 0.55) {
      line = banana.x + (kart.x >= banana.x ? 0.9 : -0.9);
    }
  }
  const steer = clamp((line - kart.x) * 2.6 + curveNow * 0.1, -1, 1);
  const sharpBend = Math.abs(curveAhead) > 2.1 && kart.speed > KART.maxSpeed * 0.55;
  const drift = sharpBend && Math.sign(steer) === Math.sign(curveAhead);
  let useItemNow = false;
  if (kart.item === 'cabai' && Math.abs(curveNow) < 1.4) useItemNow = true;
  if (kart.item === 'roket') {
    useItemNow = state.karts.some((o) => !o.isPlayer && o.dist - kart.dist > 2000 && o.dist - kart.dist < 20000);
  }
  if (kart.item === 'pisang') {
    useItemNow = state.karts.some((o) => !o.isPlayer && kart.dist - o.dist > 1000 && kart.dist - o.dist < 11000);
  }
  return { steer, throttle: true, brake: false, drift, useItem: useItemNow };
}
