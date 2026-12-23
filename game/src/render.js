// Rendering Senja Grand Prix: a pseudo-3D sunset road (segment projection with
// curves, hills, kerbs and fog), layered sky with volcano and sea, every kart and
// item placed in the world, then the HUD and the title / pause / podium screens.

import {
  CAMERA_DEPTH, CAMERA_HEIGHT, DRAW_DISTANCE, FOG_DENSITY, ORDINALS,
  ROAD_WIDTH, RUMBLE_LENGTH, SEGMENT_LENGTH, TRACK_NAME, TOTAL_LAPS,
  clamp, formatTime,
} from './config.js';
import { PHASE_COUNTDOWN, PHASE_FINISHED, standings } from './race.js';
import {
  drawBanana, drawBannerArch, drawBush, drawFlag, drawGantry, drawGrandstand,
  drawItemBox, drawKart, drawLamp, drawLighthouse, drawPalm, drawPine,
  drawRock, drawRocket, drawWarung,
} from './sprites.js';
import {
  drawCentreMessage, drawCountdown, drawDriftMeter, drawItemSlot,
  drawMinimap, drawPositionLapClock, drawSpeedometer, drawStandings,
} from './hud.js';

const W = 1280;
const H = 720;
const PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH; // camera sits this far behind you
const KART_WORLD_WIDTH = 560;
const SPRITE_HEIGHTS = {
  palm: 4700, pine: 5400, lamp: 3700, grandstand: 3600, warung: 2700,
  lighthouse: 9800, rock: 1500, bush: 950, flag: 3500,
};

/** Sunset sky: gradient, striped sun, clouds, volcano, hills and a glittering sea. */
export function drawSky(ctx, state, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  grad.addColorStop(0, '#2b1055');
  grad.addColorStop(0.38, '#7a2a6e');
  grad.addColorStop(0.68, '#d94f6a');
  grad.addColorStop(0.9, '#ff8a3d');
  grad.addColorStop(1, '#ffd23e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // The big senja sun, low over the sea, with retro bands.
  const sunX = 920 - (state.player.dist * 0.004 % 160);
  const sunY = 330;
  const sunR = 118;
  ctx.save();
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.clip();
  const sunGrad = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
  sunGrad.addColorStop(0, '#ffe9a8');
  sunGrad.addColorStop(0.6, '#ffb02e');
  sunGrad.addColorStop(1, '#ff5e3a');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(sunX - sunR, sunY - sunR, sunR * 2, sunR * 2);
  ctx.fillStyle = 'rgba(122,42,110,0.55)';
  for (let i = 0; i < 4; i++) ctx.fillRect(sunX - sunR, sunY + 26 + i * 24, sunR * 2, 5 + i * 2.4);
  ctx.restore();
  const halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.4, sunX, sunY, sunR * 2.6);
  halo.addColorStop(0, 'rgba(255,176,46,0.35)');
  halo.addColorStop(1, 'rgba(255,176,46,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - sunR * 2.6, sunY - sunR * 2.6, sunR * 5.2, sunR * 5.2);

  // Clouds: flat pink ellipses drifting slowly.
  ctx.fillStyle = 'rgba(255,154,178,0.5)';
  for (let i = 0; i < 9; i++) {
    const cx = ((i * 263 + time * (4 + i)) % (W + 320)) - 160;
    const cy = 46 + (i * 53) % 190;
    const cw = 90 + (i * 37) % 130;
    ctx.beginPath();
    ctx.ellipse(cx, cy, cw, cw * 0.16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + cw * 0.4, cy + 7, cw * 0.6, cw * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Birds heading home.
  ctx.strokeStyle = 'rgba(43,16,85,0.8)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 6; i++) {
    const bx = ((i * 211 + time * 26) % (W + 120)) - 60;
    const by = 92 + (i * 41) % 110 + Math.sin(time * 2 + i) * 5;
    const flap = Math.sin(time * 7 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 11, by + flap);
    ctx.stroke();
  }

  // Volcano and hill silhouettes, two parallax layers.
  const drift1 = (state.player.dist * 0.006) % W;
  ctx.fillStyle = '#4a2560';
  ctx.beginPath();
  ctx.moveTo(-40, 402);
  ctx.lineTo(150 - drift1 * 0.2, 402);
  ctx.lineTo(310 - drift1 * 0.2, 196); // volcano cone
  ctx.lineTo(356 - drift1 * 0.2, 214);
  ctx.lineTo(520 - drift1 * 0.2, 402);
  ctx.lineTo(W + 40, 402);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,233,168,0.85)';
  ctx.beginPath(); // glowing crater rim
  ctx.ellipse(333 - drift1 * 0.2, 206, 26, 7, 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#33194d';
  ctx.beginPath();
  ctx.moveTo(0, 420);
  for (let x = 0; x <= W; x += 80) {
    ctx.lineTo(x, 392 - Math.abs(Math.sin((x + drift1) * 0.006)) * 66 - Math.sin((x + drift1) * 0.017) * 16);
  }
  ctx.lineTo(W, 430);
  ctx.lineTo(0, 430);
  ctx.closePath();
  ctx.fill();
  // Sea glitter strip on the horizon.
  ctx.fillStyle = 'rgba(255,210,62,0.28)';
  for (let i = 0; i < 46; i++) {
    const sx = (i * 173 + Math.floor(time * 3) * 29) % W;
    ctx.fillRect(sx, 404 + (i * 13) % 22, 16 + (i % 4) * 9, 2.2);
  }
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

function project(worldX, worldY, dz, cameraX, cameraY) {
  const scale = CAMERA_DEPTH / dz;
  return {
    scale,
    x: W / 2 + scale * (worldX - cameraX) * (W / 2),
    y: H / 2 - scale * (worldY - cameraY) * (H / 2),
    w: scale * ROAD_WIDTH * (W / 2),
  };
}

/**
 * Project the road ahead of the player and paint it near-to-far with hill
 * clipping. Returns the projected segment list for placing sprites and karts.
 */
export function drawRoad(ctx, state) {
  const { track, player } = state;
  const cameraDist = player.dist - PLAYER_Z;
  const baseIndex = Math.floor(cameraDist / SEGMENT_LENGTH);
  const playerSeg = track.segments[((Math.floor(player.dist / SEGMENT_LENGTH) % track.total) + track.total) % track.total];
  const cameraY = CAMERA_HEIGHT + playerSeg.y;
  const cameraX = player.x * ROAD_WIDTH;
  const projected = [];
  ctx.fillStyle = '#278a4e';
  ctx.fillRect(0, H * 0.52, W, H * 0.48); // ground base under the nearest segment
  let x = 0;
  let dx = -(playerSeg.curve * ((player.dist % SEGMENT_LENGTH) / SEGMENT_LENGTH));
  let maxY = H;

  for (let n = 0; n < DRAW_DISTANCE; n++) {
    const idx = baseIndex + n;
    const seg = track.segments[((idx % track.total) + track.total) % track.total];
    const segNext = track.segments[(((idx + 1) % track.total) + track.total) % track.total];
    const z1 = idx * SEGMENT_LENGTH;
    const z2 = z1 + SEGMENT_LENGTH;
    const p1 = project(x, seg.y, z1 - cameraDist, cameraX, cameraY);
    const p2 = project(x + dx, segNext.y, z2 - cameraDist, cameraX, cameraY);
    x += dx;
    dx += seg.curve;
    const entry = { seg, p1, p2, dz: z1 - cameraDist, clipY: maxY, fog: fogAlpha(n) };
    projected.push(entry);
    if (p1.y >= maxY || p2.y >= p1.y) continue;
    drawSegment(ctx, entry, seg.index);
    maxY = p1.y;
    entry.clipY = maxY;
  }
  return { projected, cameraDist };
}

function fogAlpha(n) {
  const f = n / DRAW_DISTANCE;
  return clamp(1 - Math.exp(-FOG_DENSITY * f * f), 0, 0.92);
}

function drawSegment(ctx, { p1, p2, fog }, segIndex) {
  const stripe = Math.floor(segIndex / RUMBLE_LENGTH) % 2 === 0;
  const sandSection = Math.floor(segIndex / 60) % 2 === 1;
  const ground = stripe
    ? (sandSection ? '#e8c07a' : '#2e9e5b')
    : (sandSection ? '#dfb26a' : '#278a4e');
  const kerb = stripe ? '#e23b3b' : '#f8fafc';
  const asphalt = stripe ? '#4d465e' : '#463f55';
  ctx.fillStyle = ground;
  ctx.fillRect(0, p2.y, W, p1.y - p2.y);
  const kerbW1 = p1.w * 1.16;
  const kerbW2 = p2.w * 1.16;
  polygon(ctx, p1.x - kerbW1, p1.y, p1.x + kerbW1, p1.y, p2.x + kerbW2, p2.y, p2.x - kerbW2, p2.y, kerb);
  polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, asphalt);
  // Lane dashes.
  if (stripe) {
    for (const laneX of [-0.36, 0.36]) {
      const lw1 = Math.max(1, p1.w * 0.016);
      const lw2 = Math.max(1, p2.w * 0.016);
      polygon(ctx,
        p1.x + laneX * p1.w - lw1, p1.y, p1.x + laneX * p1.w + lw1, p1.y,
        p2.x + laneX * p2.w + lw2, p2.y, p2.x + laneX * p2.w - lw2, p2.y,
        'rgba(255,233,168,0.85)');
    }
  }
  // Start/finish checker line.
  if (segIndex === 0) {
    const cols = 10;
    for (let c = 0; c < cols; c++) {
      const fx1 = p1.x - p1.w + (2 * p1.w * c) / cols;
      const fx2 = p1.x - p1.w + (2 * p1.w * (c + 1)) / cols;
      const gx1 = p2.x - p2.w + (2 * p2.w * c) / cols;
      const gx2 = p2.x - p2.w + (2 * p2.w * (c + 1)) / cols;
      polygon(ctx, fx1, p1.y, fx2, p1.y, gx2, p2.y, gx1, p2.y, c % 2 ? '#111118' : '#f8fafc');
    }
  }
  if (fog > 0.02) {
    ctx.fillStyle = `rgba(255,150,90,${fog})`;
    ctx.fillRect(0, p2.y, W, p1.y - p2.y);
  }
}

/** Screen placement for a world entity at distance `dist`, lateral `x`. */
function placeEntity(projected, cameraDist, dist, x) {
  const dz = dist - cameraDist;
  if (dz < 160 || dz > DRAW_DISTANCE * SEGMENT_LENGTH) return null;
  const n = clamp(Math.floor(dz / SEGMENT_LENGTH), 0, projected.length - 1);
  const entry = projected[n];
  const scale = CAMERA_DEPTH / dz;
  return {
    dz,
    scale,
    x: entry.p1.x + scale * x * ROAD_WIDTH * (W / 2),
    y: entry.p1.y,
    clipY: entry.clipY,
    fog: entry.fog,
  };
}

/** Scenery, item boxes, bananas, rockets and rival karts, far to near. */
export function drawWorldEntities(ctx, state, projected, cameraDist, time) {
  const drawList = [];
  for (const entry of projected) {
    const { seg, p1 } = entry;
    for (const sprite of seg.sprites) {
      drawList.push({ dz: entry.dz, draw: () => drawScenery(ctx, state, entry, sprite, time) });
    }
    for (const box of seg.boxes) {
      if (box.taken > 0) continue;
      const placed = placeEntity(projected, cameraDist, entry.dz + cameraDist + SEGMENT_LENGTH * 0.5, box.x);
      if (!placed) continue;
      const size = clamp(placed.scale * 780 * (W / 2), 4, 150);
      drawList.push({
        dz: placed.dz,
        draw: () => drawItemBox(ctx, placed.x, placed.y - size * 0.72, size, time),
      });
    }
    void p1;
  }
  for (const banana of state.bananas) {
    const placed = placeEntity(projected, cameraDist, banana.dist, banana.x);
    if (!placed) continue;
    const size = clamp(placed.scale * 620 * (W / 2), 3, 130);
    drawList.push({ dz: placed.dz, draw: () => drawBanana(ctx, placed.x, placed.y, size) });
  }
  for (const rocket of state.rockets) {
    const placed = placeEntity(projected, cameraDist, rocket.dist, rocket.x);
    if (!placed) continue;
    const size = clamp(placed.scale * 700 * (W / 2), 4, 150);
    drawList.push({ dz: placed.dz, draw: () => drawRocket(ctx, placed.x, placed.y - size * 0.55, size, time) });
  }
  for (const burst of state.bursts) {
    const placed = placeEntity(projected, cameraDist, burst.dist, burst.x);
    if (!placed) continue;
    drawList.push({ dz: placed.dz, draw: () => drawFireworkBurst(ctx, placed.x, placed.y - 60, burst.timer, time) });
  }
  for (const kart of state.karts) {
    if (kart.isPlayer) continue;
    const placed = placeEntity(projected, cameraDist, kart.dist, kart.x);
    if (!placed) continue;
    const w = clamp(placed.scale * KART_WORLD_WIDTH * (W / 2), 2, 420);
    drawList.push({
      dz: placed.dz,
      draw: () => {
        if (placed.y - w * 0.8 > placed.clipY + 4) return; // hidden behind a hill crest
        drawKart(ctx, placed.x, placed.y, w, kart.kartColor, kart.helmetColor, {
          lean: kart.steerVisual,
          number: kart.id + 1,
          name: kart.name,
          flames: kart.boostTimer > 0,
          spinAngle: kart.spinTimer > 0 ? (1.7 - kart.spinTimer) * 9 : 0,
          time,
        });
        if (placed.fog > 0.05) {
          ctx.fillStyle = `rgba(255,150,90,${placed.fog * 0.8})`;
          ctx.fillRect(placed.x - w * 0.6, placed.y - w, w * 1.2, w);
        }
      },
    });
  }
  drawList.sort((a, b) => b.dz - a.dz);
  for (const item of drawList) item.draw();
}

function drawScenery(ctx, state, entry, sprite, time) {
  const { p1, fog } = entry;
  if (sprite.kind === 'banner' || sprite.kind === 'gantry') {
    if (entry.dz < 3200) return; // passing under it: do not fill the screen
    const half = Math.min(p1.w * 1.28, 560);
    const h = clamp(p1.scale * 3600 * (H / 2), 2, 250);
    if (h < 14) return;
    if (sprite.kind === 'gantry') {
      const lights = state.phase === PHASE_COUNTDOWN
        ? clamp(Math.ceil(state.countdown - 0.6), 0, 3)
        : null;
      drawGantry(ctx, p1.x - half, p1.x + half, p1.y, h, lights);
    } else {
      drawBannerArch(ctx, p1.x - half, p1.x + half, p1.y, h, 'SENJA GRAND PRIX');
    }
    return;
  }
  const worldH = (SPRITE_HEIGHTS[sprite.kind] || 3000) * (sprite.scale || 1);
  const h = clamp(p1.scale * worldH * (H / 2), 1, 560);
  if (h < 5) return;
  const cx = p1.x + p1.scale * sprite.offset * ROAD_WIDTH * (W / 2);
  if (cx < -h * 2 || cx > W + h * 2) return;
  switch (sprite.kind) {
    case 'palm': drawPalm(ctx, cx, p1.y, h, sprite.hue || 0); break;
    case 'pine': drawPine(ctx, cx, p1.y, h); break;
    case 'lamp': drawLamp(ctx, cx, p1.y, h); break;
    case 'grandstand': drawGrandstand(ctx, cx, p1.y, h); break;
    case 'warung': drawWarung(ctx, cx, p1.y, h); break;
    case 'lighthouse': drawLighthouse(ctx, cx, p1.y, h, time); break;
    case 'rock': drawRock(ctx, cx, p1.y, h); break;
    case 'bush': drawBush(ctx, cx, p1.y, h, sprite.hue || 0); break;
    case 'flag': drawFlag(ctx, cx, p1.y, h, sprite.hue || 0); break;
    default: break;
  }
  void fog;
}

function drawFireworkBurst(ctx, cx, cy, timer, time) {
  const age = 0.7 - timer;
  const colors = ['#ffd23e', '#ff7ab6', '#7ee8fa', '#ff8a2e'];
  ctx.save();
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + age;
    const r = age * 190;
    ctx.fillStyle = colors[i % 4];
    ctx.globalAlpha = clamp(timer / 0.7, 0, 1);
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r + age * age * 120, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  void time;
  ctx.restore();
}

/** Your kart, big at the bottom of the frame, leaning and sparking as you drive. */
export function drawPlayerKart(ctx, state, time) {
  const player = state.player;
  const bounce = Math.sin(time * 31) * clamp(player.speed / 10800, 0, 1.3) * 2.4;
  const offRoad = Math.abs(player.x) > 1 && player.speed > 1500;
  const shake = offRoad ? Math.sin(time * 67) * 3.2 : 0;
  drawKart(ctx, W / 2 - player.steerVisual * 26 + shake, H - 6 + bounce, 336,
    player.kartColor, player.helmetColor, {
      lean: player.steerVisual + (player.drifting ? player.driftDir * 0.7 : 0),
      number: 1,
      flames: player.boostTimer > 0,
      smoke: player.drifting || offRoad,
      sparks: player.drifting ? Math.max(1, player.driftTier) : 0,
      spinAngle: player.spinTimer > 0 ? (1.7 - player.spinTimer) * 9 : 0,
      time,
    });
  // Speed lines when boosting.
  if (player.boostTimer > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const y = 120 + (i * 97 + Math.floor(time * 900)) % 520;
      const x = W / 2 + side * (330 + (i * 53) % 260);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + side * 66, y + 12);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** Full frame: sky, road, world, player, HUD, then any overlay screen. */
export function renderGame(ctx, state, ui) {
  drawSky(ctx, state, ui.time);
  const { projected, cameraDist } = drawRoad(ctx, state);
  drawWorldEntities(ctx, state, projected, cameraDist, ui.time);
  drawPlayerKart(ctx, state, ui.time);
  if (ui.screen !== 'title') {
    drawPositionLapClock(ctx, state);
    drawStandings(ctx, state);
    drawMinimap(ctx, state);
    drawItemSlot(ctx, state, ui.time);
    drawSpeedometer(ctx, state);
    drawDriftMeter(ctx, state);
    drawCentreMessage(ctx, state);
    if (state.phase === PHASE_COUNTDOWN) drawCountdown(ctx, state);
  }
  if (ui.screen === 'title') drawTitleScreen(ctx, state, ui.time);
  if (ui.screen === 'pause') drawPauseScreen(ctx);
  if (state.phase === PHASE_FINISHED && ui.screen === 'race') drawFinishScreen(ctx, state, ui.time);
  if (ui.muted) {
    ctx.save();
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.textAlign = 'right';
    ctx.fillText('MUTED [M]', W - 18, H - 14);
    ctx.restore();
  }
}

function bigText(ctx, str, x, y, size, color, stroke = 'rgba(27,16,48,0.9)') {
  ctx.save();
  ctx.font = `bold ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(4, size / 9);
  ctx.strokeStyle = stroke;
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

/** Title over the live grid: logo, the pitch, controls, press-start prompt. */
export function drawTitleScreen(ctx, state, time) {
  ctx.fillStyle = 'rgba(20,8,38,0.34)';
  ctx.fillRect(0, 0, W, H);
  bigText(ctx, 'SENJA', 640, 118, 104, '#ffd23e');
  bigText(ctx, 'GRAND PRIX', 640, 206, 84, '#ffffff');
  bigText(ctx, `${TRACK_NAME} · ${TOTAL_LAPS} laps · 8 racers · items, drifts & boosts`, 640, 272, 23, '#ffe9a8');
  // The eight karts in a row under the logo.
  state.karts.forEach((kart, i) => {
    const cx = 640 + (i - 3.5) * 128;
    const bob = Math.sin(time * 3 + i * 0.9) * 3;
    drawKart(ctx, cx, 392 + bob, 112, kart.kartColor, kart.helmetColor, { number: kart.id + 1, name: kart.name, isPlayer: kart.isPlayer, time });
  });
  ctx.save();
  ctx.fillStyle = 'rgba(18,10,38,0.78)';
  ctx.strokeStyle = 'rgba(255,210,62,0.4)';
  ctx.beginPath();
  ctx.roundRect(290, 428, 700, 168, 18);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  const lines = [
    '↑ / W accelerate      ↓ / S brake      ← → / A D steer (or hold mouse sides)',
    'SHIFT drift — hold through the bend, release for a boost',
    'SPACE / click use item: Cabai Boost · Roket Kembang · Kulit Pisang',
    'P pause · R restart · M mute        Finish 1st of 8!',
  ];
  lines.forEach((line, i) => bigText(ctx, line, 640, 466 + i * 34, 20, '#f5f0ff', 'rgba(0,0,0,0)'));
  if (Math.sin(time * 3.4) > -0.25) {
    bigText(ctx, 'PRESS ENTER OR CLICK TO RACE', 640, 652, 30, '#7ee8fa');
  }
}

export function drawPauseScreen(ctx) {
  ctx.fillStyle = 'rgba(20,8,38,0.55)';
  ctx.fillRect(0, 0, W, H);
  bigText(ctx, 'PAUSED', 640, 300, 72, '#ffd23e');
  bigText(ctx, 'P / Esc resume · R restart race', 640, 372, 24, '#ffffff');
}

/** Podium and full results once you cross the line, confetti included. */
export function drawFinishScreen(ctx, state, time) {
  const rows = standings(state);
  const player = state.player;
  ctx.fillStyle = 'rgba(20,8,38,0.42)';
  ctx.fillRect(0, 0, W, H);
  // Confetti rain.
  const colors = ['#ffd23e', '#ff7ab6', '#7ee8fa', '#21e07a', '#ff8a2e'];
  for (let i = 0; i < 90; i++) {
    const cx = (i * 149) % W;
    const cy = ((i * 211 + time * (90 + (i % 5) * 26)) % (H + 40)) - 20;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(time * 2 + i);
    ctx.fillStyle = colors[i % 5];
    ctx.fillRect(-5, -3, 10, 6);
    ctx.restore();
  }
  bigText(ctx, player.position === 1 ? 'JUARA! YOU WIN!' : `FINISH — ${ORDINALS[player.position - 1]} OF 8`,
    640, 84, 58, player.position === 1 ? '#ffd23e' : '#ffffff');
  bigText(ctx, `Your time ${formatTime(player.finishTime)} · best lap ${formatTime(state.bestLap)}`, 640, 132, 23, '#ffe9a8');

  // Podium blocks with the top three karts.
  const podium = [
    { kart: rows[1], x: 430, h: 74, label: '2' },
    { kart: rows[0], x: 640, h: 118, label: '1' },
    { kart: rows[2], x: 850, h: 52, label: '3' },
  ];
  for (const step of podium) {
    const baseY = 470;
    ctx.fillStyle = step.label === '1' ? '#c9922e' : step.label === '2' ? '#9aa3b5' : '#b0722f';
    ctx.fillRect(step.x - 92, baseY - step.h, 184, step.h);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(step.x - 92, baseY - step.h, 184, 10);
    bigText(ctx, step.label, step.x, baseY - step.h / 2, 44, '#ffffff');
    if (step.kart) {
      drawKart(ctx, step.x, baseY - step.h - 4, 168, step.kart.kartColor, step.kart.helmetColor, {
        number: step.kart.id + 1, name: step.kart.name, isPlayer: step.kart.isPlayer, time,
      });
    }
  }
  // Full results table.
  ctx.save();
  ctx.fillStyle = 'rgba(18,10,38,0.82)';
  ctx.strokeStyle = 'rgba(255,210,62,0.4)';
  ctx.beginPath();
  ctx.roundRect(400, 492, 480, 168, 16);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  rows.forEach((kart, i) => {
    const col = i < 4 ? 0 : 1;
    const row = i % 4;
    const x = 432 + col * 238;
    const y = 526 + row * 34;
    ctx.fillStyle = kart.kartColor;
    ctx.beginPath();
    ctx.roundRect(x, y - 10, 20, 18, 4);
    ctx.fill();
    bigText(ctx, `${i + 1}. ${kart.name}`, x + 96, y, 19, kart.isPlayer ? '#ffd23e' : '#ffffff', 'rgba(0,0,0,0)');
  });
  if (Math.sin(time * 3.4) > -0.25) {
    bigText(ctx, 'PRESS R OR CLICK TO RACE AGAIN', 640, 692, 24, '#7ee8fa');
  }
}
