// Sirkuit Senja Pantai — the sunset coastal circuit. The road is a loop of segments,
// each with a curve value and roadside scenery (palms, warung stalls, grandstands,
// banners, lamps). Item-box rows sit at fixed points on the lap. Pure data, no DOM.

import { SEGMENT_LENGTH, makeRng } from './config.js';

// [segments, curve] sections: start straight past the grandstand, a sweeping right
// along the beach, an S-bend through the palm grove, a hairpin by the lighthouse,
// then a fast left back to the line. Positive curve bends right.
const SECTIONS = [
  [46, 0], [30, 1.6], [26, 2.6], [22, 0.8], [24, -2.2], [24, -3.4],
  [20, -0.6], [26, 2.0], [20, 4.6], [26, 1.2], [30, -1.8], [24, -3.0],
  [22, 0], [28, 3.2], [24, 4.4], [26, 0.6], [30, -2.6], [34, -1.2],
];

// Scenery kinds the renderer knows how to draw, weighted for the roadside scatter.
const SCATTER = ['palm', 'palm', 'palm', 'pine', 'lamp', 'rock', 'bush', 'flag', 'warung'];

/** Build the full segment loop. Deterministic for a given seed. */
export function buildTrack(seed = 7) {
  const rng = makeRng(seed * 7919 + 13);
  const segments = [];
  const addSegment = (curve) => {
    const index = segments.length;
    segments.push({ index, curve, sprites: [], boxes: [], y: 0 });
  };
  // Ease the curve in and out of each section so bends feel like real corners.
  for (const [rawCount, curve] of SECTIONS) {
    const count = Math.round(rawCount * 1.7); // ~820 segments: a ~15 s lap
    const enter = Math.floor(count / 3);
    const leave = Math.floor(count / 3);
    for (let n = 0; n < enter; n++) addSegment(curve * (n / enter));
    for (let n = 0; n < count - enter - leave; n++) addSegment(curve);
    for (let n = 0; n < leave; n++) addSegment(curve * (1 - n / leave));
  }
  const total = segments.length;

  // Gentle hills: a sum of sines around the loop, flattened on the start straight.
  for (let i = 0; i < total; i++) {
    const t = i / total;
    const hill = Math.sin(t * Math.PI * 6) * 900 + Math.sin(t * Math.PI * 14 + 1.7) * 380;
    const flat = Math.min(1, Math.min(i, total - i) / 40);
    segments[i].y = hill * flat;
  }

  // Roadside scenery. The start straight gets grandstands, banners and the gantry;
  // everywhere else gets a seeded scatter of palms and friends, kept off the asphalt.
  for (let i = 0; i < total; i++) {
    const seg = segments[i];
    if (i % 9 === 4) seg.sprites.push({ kind: 'lamp', offset: -1.45 });
    if (i % 9 === 0) seg.sprites.push({ kind: 'lamp', offset: 1.45 });
    if (i < 44 && i % 8 === 2) {
      seg.sprites.push({ kind: 'grandstand', offset: i % 16 === 2 ? -4.3 : 4.3 });
    }
    if (i % 84 === 42) seg.sprites.push({ kind: 'banner', offset: 0 }); // arch over road
    if (i % 3 === 0 && rng() < 0.82) {
      const side = rng() < 0.5 ? -1 : 1;
      seg.sprites.push({
        kind: SCATTER[Math.floor(rng() * SCATTER.length)],
        offset: side * (1.7 + rng() * 2.6),
        scale: 0.8 + rng() * 0.7,
        hue: rng(),
      });
    }
    if (i % 5 === 2 && rng() < 0.5) {
      const side = rng() < 0.5 ? -1 : 1;
      seg.sprites.push({ kind: 'palm', offset: side * (2.4 + rng() * 3.4), scale: 1 + rng() * 0.8, hue: rng() });
    }
  }
  // The lighthouse watches over the hairpin (around segment 190).
  segments[333 % total].sprites.push({ kind: 'lighthouse', offset: -4.6, scale: 1.6 });
  segments[2].sprites.push({ kind: 'gantry', offset: 0 });

  // Item-box rows: three glowing boxes across the road, eight rows per lap.
  const boxRows = [];
  for (let r = 0; r < 8; r++) {
    const at = Math.floor((r + 0.55) * total / 8);
    segments[at].boxes = [-0.55, 0, 0.55].map((x) => ({ x, taken: 0 }));
    boxRows.push(at);
  }

  return { segments, total, length: total * SEGMENT_LENGTH, boxRows };
}

/** Segment at a world z (wraps around the loop). */
export function segmentAt(track, z) {
  const n = track.total;
  const idx = Math.floor(z / SEGMENT_LENGTH) % n;
  return track.segments[(idx + n) % n];
}

/** Curve value at a world z — used by physics and the AI racing line. */
export function curveAt(track, z) {
  return segmentAt(track, z).curve;
}

// A hand-drawn plan of the circuit for the minimap: a closed blob whose bends echo
// the section list above. Dots ride this path by lap progress.
export const MINIMAP_PATH = (() => {
  const pts = [];
  const shape = [
    [0.30, 0.86], [0.52, 0.90], [0.74, 0.82], [0.88, 0.64], [0.86, 0.42],
    [0.70, 0.34], [0.74, 0.16], [0.56, 0.08], [0.38, 0.16], [0.40, 0.34],
    [0.22, 0.38], [0.12, 0.56], [0.16, 0.76],
  ];
  for (let i = 0; i < shape.length; i++) {
    const [x0, y0] = shape[i];
    const [x1, y1] = shape[(i + 1) % shape.length];
    const [xm, ym] = shape[(i + shape.length - 1) % shape.length];
    const [xn, yn] = shape[(i + 2) % shape.length];
    for (let s = 0; s < 10; s++) {
      const t = s / 10, t2 = t * t, t3 = t2 * t;
      pts.push([
        0.5 * ((2 * x0) + (-xm + x1) * t + (2 * xm - 5 * x0 + 4 * x1 - xn) * t2 + (-xm + 3 * x0 - 3 * x1 + xn) * t3),
        0.5 * ((2 * y0) + (-ym + y1) * t + (2 * ym - 5 * y0 + 4 * y1 - yn) * t2 + (-ym + 3 * y0 - 3 * y1 + yn) * t3),
      ]);
    }
  }
  return pts;
})();

/** Minimap point for a lap-progress fraction in [0, 1). */
export function minimapPoint(fraction) {
  const pts = MINIMAP_PATH;
  const f = ((fraction % 1) + 1) % 1;
  const i = Math.floor(f * pts.length) % pts.length;
  return pts[i];
}
