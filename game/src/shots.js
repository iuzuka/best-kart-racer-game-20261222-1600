// Screenshot scenes behind ?shot=cover|grid|drift|finish. Each scene plays the real
// simulation forward with the autopilot (the same code Node play-tests), so every
// frame is a genuine render of the game mid-race, and a seed always gives the
// same frame. No scene edits pixels; the race itself composes the picture.

import { KART, STEP } from './config.js';
import { curveAt } from './track.js';
import { PHASE_FINISHED, autopilotInput, createRace, stepRace } from './race.js';

/** Step the race with the autopilot for `seconds`, optionally tweaking input. */
function drive(state, seconds, tweak) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    const input = autopilotInput(state);
    if (tweak) tweak(input, i / steps, state);
    stepRace(state, input, STEP);
    if (state.phase === PHASE_FINISHED) break;
  }
  return state;
}

/**
 * Build one screenshot scene. Returns { state, screen } for the renderer.
 * - cover: mid-race pack action on lap 2, boost flames lit, rivals all around.
 * - grid:  the countdown grid under the gantry, all eight karts, lights red.
 * - drift: holding a drift through the hairpin, sparks flying, rocket in the slot.
 * - finish: the podium and results after a full autopilot race.
 */
export function buildShotScene(name, seed = 7) {
  const state = createRace(seed);
  if (name === 'grid') {
    drive(state, 1.7); // countdown ticking, grid still packed under the gantry
    return { state, screen: 'race' };
  }
  if (name === 'drift') {
    // Drive until a fast, sharp bend with rivals in reach, then hold the drift.
    for (let i = 0; i < 60 * 45; i++) {
      stepRace(state, autopilotInput(state), STEP);
      const curve = curveAt(state.track, state.player.dist + 2400);
      if (state.time > 9 && Math.abs(curve) > 3.1 && state.player.speed > KART.maxSpeed * 0.82
        && state.player.position <= 6 && Math.abs(state.player.x) < 0.7) break;
    }
    // Settle into a held drift for the final second so sparks and meter show,
    // and make sure the item slot is loaded for the picture.
    drive(state, 0.95, (input, t, st) => {
      // Hold the slide but counter-steer enough to stay on the asphalt.
      input.steer = Math.max(-1, Math.min(1, 0.95 - st.player.x * 1.1));
      input.drift = true;
      input.useItem = false;
    });
    if (!state.player.item) {
      state.player.item = 'roket';
      state.player.itemRoulette = 0;
    }
    return { state, screen: 'race' };
  }
  if (name === 'finish') {
    drive(state, 240);
    // Let rivals cruise a few seconds past the line so the scene stays alive.
    drive(state, 2.5);
    return { state, screen: 'race' };
  }
  // cover (default): deep into lap 2 with the pack around you; fire the boost
  // for the final moments so the exhaust flames are lit in the frame.
  drive(state, 23.5); // seed 33: lap 2, 5th, four rivals in frame ahead
  if (!state.player.item) {
    state.player.item = 'cabai';
    state.player.itemRoulette = 0;
  }
  drive(state, 0.55, (input, t) => {
    input.useItem = t === 0;
    input.drift = false;
  });
  return { state, screen: 'race' };
}
