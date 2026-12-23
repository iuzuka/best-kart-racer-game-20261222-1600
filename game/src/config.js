// Senja Grand Prix — shared constants: track geometry, kart physics, the eight racers,
// and the three pickup items. Everything the simulation and the renderer agree on lives here.

export const VIEW = { width: 1280, height: 720 };
export const SEGMENT_LENGTH = 200;          // world units per road segment
export const RUMBLE_LENGTH = 3;             // segments per red/white kerb stripe
export const ROAD_WIDTH = 2100;             // half-width of the asphalt, world units
export const CAMERA_HEIGHT = 1180;
export const CAMERA_DEPTH = 0.84;           // 1 / tan(fieldOfView / 2)
export const DRAW_DISTANCE = 110;           // segments rendered ahead of the camera
export const FOG_DENSITY = 2.4;
export const TOTAL_LAPS = 3;
export const STEP = 1 / 60;                 // fixed simulation step, seconds

export const KART = {
  maxSpeed: 10800,                          // world units per second, flat out
  accel: 3400,
  brake: 8200,
  coastDecel: 1500,
  offRoadDecel: 5200,
  offRoadLimit: 3600,
  steerRate: 2.35,                          // lateral units per second at full speed
  centrifugal: 0.31,                        // how hard a curve throws the kart outward
  boostSpeed: 14200,
  driftMinSpeed: 0.42,                      // fraction of maxSpeed needed to start a drift
};

// The grid: you plus seven rivals, each with a kart colour, helmet colour and a skill
// factor (their cruising speed as a fraction of yours). Names are painted on the karts.
export const RACERS = [
  { name: 'Kamu',   kart: '#e23b3b', helmet: '#ffd23e', skill: 1.0,   player: true },
  { name: 'Bima',   kart: '#2e7fe8', helmet: '#ffffff', skill: 0.998 },
  { name: 'Sari',   kart: '#ff7ab6', helmet: '#7a1e4f', skill: 0.992 },
  { name: 'Raka',   kart: '#21b573', helmet: '#ffe9a8', skill: 0.986 },
  { name: 'Dewi',   kart: '#8b5cf6', helmet: '#ffd23e', skill: 0.980 },
  { name: 'Gilang', kart: '#f59e0b', helmet: '#123a6d', skill: 0.974 },
  { name: 'Nadia',  kart: '#06b6d4', helmet: '#ffffff', skill: 0.968 },
  { name: 'Fajar',  kart: '#64748b', helmet: '#f8fafc', skill: 0.962 },
];

// Pickup items, rolled when you drive through a glowing item box. The worse your
// position, the kinder the roll (see rollItem in items.js).
export const ITEMS = {
  cabai:  { label: 'CABAI BOOST', short: 'BOOST',  color: '#ff4d2e' },
  roket:  { label: 'ROKET KEMBANG', short: 'ROKET', color: '#ffd23e' },
  pisang: { label: 'KULIT PISANG', short: 'PISANG', color: '#ffe135' },
};

export const TRACK_NAME = 'Sirkuit Senja Pantai';
export const ORDINALS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];

/** Deterministic seeded RNG (mulberry32) so a seed always builds the same race. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Format seconds as m:ss.mmm for the race clock. */
export function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return '--:--.---';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
