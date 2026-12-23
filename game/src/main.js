// Senja Grand Prix entry point: canvas, keyboard + mouse input, the fixed-step
// game loop, screen flow (title → countdown → race → podium), and audio events.
// ?shot=cover|grid|drift|finish renders one deterministic scene for screenshots.

import { STEP, VIEW } from './config.js';
import { PHASE_FINISHED, createRace, stepRace } from './race.js';
import { renderGame } from './render.js';
import { buildShotScene } from './shots.js';
import { KartAudio } from './audio.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const audio = new KartAudio();
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);

let screen = 'title'; // title | race | pause
let state = createRace(seed);
let raceSeed = seed;
let uiTime = 0;

const keys = new Set();
const mouse = { down: false, x: VIEW.width / 2, clicked: false };

function currentInput() {
  const left = keys.has('ArrowLeft') || keys.has('KeyA');
  const right = keys.has('ArrowRight') || keys.has('KeyD');
  let steer = (right ? 1 : 0) - (left ? 1 : 0);
  if (mouse.down && screen === 'race') {
    // Holding the mouse left/right of centre steers that way.
    const dx = (mouse.x - VIEW.width / 2) / (VIEW.width / 2);
    if (Math.abs(dx) > 0.08) steer = Math.max(-1, Math.min(1, dx * 1.6));
  }
  return {
    steer,
    throttle: keys.has('ArrowUp') || keys.has('KeyW') || (mouse.down && screen === 'race'),
    brake: keys.has('ArrowDown') || keys.has('KeyS'),
    drift: keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyJ'),
    useItem: keys.has('Space') || keys.has('KeyE') || keys.has('KeyK') || mouse.clicked,
  };
}

function startRace() {
  raceSeed = raceSeed + 1;
  state = createRace(raceSeed);
  screen = 'race';
  statusEl.textContent = 'Race started. Three laps, eight racers. Good luck!';
}

addEventListener('keydown', (event) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
    event.preventDefault();
  }
  audio.unlock();
  if (event.repeat) return;
  keys.add(event.code);
  if (event.code === 'KeyM') audio.toggleMute();
  if (screen === 'title' && (event.code === 'Enter' || event.code === 'Space')) startRace();
  else if (event.code === 'KeyP' || event.code === 'Escape') {
    if (screen === 'race' && state.phase !== PHASE_FINISHED) screen = 'pause';
    else if (screen === 'pause') screen = 'race';
  } else if (event.code === 'KeyR' && screen !== 'title') startRace();
});
addEventListener('keyup', (event) => keys.delete(event.code));
canvas.addEventListener('pointerdown', (event) => {
  audio.unlock();
  const rect = canvas.getBoundingClientRect();
  mouse.x = (event.clientX - rect.left) / rect.width * VIEW.width;
  mouse.down = true;
  mouse.clicked = true;
  if (screen === 'title') startRace();
  else if (state.phase === PHASE_FINISHED) startRace();
});
addEventListener('pointerup', () => { mouse.down = false; });
canvas.addEventListener('pointermove', (event) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = (event.clientX - rect.left) / rect.width * VIEW.width;
});

// Screenshot mode: build the scene, render one frame, signal readiness.
const shot = params.get('shot');
if (shot) {
  const scene = buildShotScene(shot, seed);
  state = scene.state;
  screen = scene.screen;
  renderGame(ctx, state, { screen, time: 12.34, muted: false });
  window.__shotReady = true;
  window.__game = { state, screen };
} else {
  let last = performance.now();
  let accumulator = 0;
  const frame = (now) => {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    uiTime += elapsed;
    if (screen === 'race') {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        stepRace(state, currentInput(), STEP);
        mouse.clicked = false;
        for (const event of state.events) audio.playEvent(event);
        accumulator -= STEP;
      }
      const player = state.player;
      audio.engine(player.speed / 10800, player.boostTimer > 0, state.phase !== PHASE_FINISHED);
      if (state.phase === PHASE_FINISHED) {
        statusEl.textContent = `Finished ${player.position} of 8. Press R to race again.`;
      }
    } else {
      mouse.clicked = false;
      audio.engine(0, false, false);
    }
    renderGame(ctx, state, { screen, time: uiTime, muted: audio.muted });
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  window.__game = { get state() { return state; }, get screen() { return screen; } };
}
