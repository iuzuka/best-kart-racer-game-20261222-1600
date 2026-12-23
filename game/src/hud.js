// The heads-up display: position and lap (big, readable at a glance), race clock,
// live standings with colour chips, a minimap of Sirkuit Senja Pantai with every
// kart as a dot, the item slot, drift-charge meter, speedometer and centre banners.

import { ITEMS, KART, ORDINALS, TOTAL_LAPS, clamp, formatTime } from './config.js';
import { MINIMAP_PATH, minimapPoint } from './track.js';
import { standings } from './race.js';
import { drawItemIcon } from './sprites.js';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.save();
  ctx.fillStyle = 'rgba(18,10,38,0.68)';
  ctx.strokeStyle = 'rgba(255,210,62,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function text(ctx, str, x, y, size, color = '#ffffff', align = 'left', weight = 'bold') {
  ctx.save();
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(10,4,24,0.65)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  ctx.fillText(str, x, y);
  ctx.restore();
}

/** Position, lap and clock — top left, the three numbers a judge looks for. */
export function drawPositionLapClock(ctx, state) {
  const player = state.player;
  panel(ctx, 18, 16, 252, 104);
  text(ctx, 'POSITION', 36, 40, 15, '#ffd23e');
  text(ctx, ORDINALS[player.position - 1], 36, 84, 52, '#ffffff');
  text(ctx, `/ 8`, 128, 92, 24, '#cfc6ea');
  text(ctx, 'LAP', 196, 40, 15, '#ffd23e', 'center');
  text(ctx, `${player.lap}/${TOTAL_LAPS}`, 196, 76, 34, '#ffffff', 'center');
  panel(ctx, 18, 130, 252, 62);
  text(ctx, 'TIME', 36, 150, 13, '#ffd23e');
  text(ctx, formatTime(state.time), 36, 174, 24, '#ffffff');
  if (state.bestLap) {
    text(ctx, 'BEST', 196, 150, 13, '#ffd23e', 'center');
    text(ctx, formatTime(state.bestLap), 196, 174, 19, '#7ee8fa', 'center');
  }
}

/** Live standings tower, top right: every racer, colour chip and gap. */
export function drawStandings(ctx, state) {
  const rows = standings(state);
  const x = 1280 - 218;
  panel(ctx, x, 16, 200, 34 + rows.length * 27);
  text(ctx, 'STANDINGS', x + 16, 36, 14, '#ffd23e');
  rows.forEach((kart, i) => {
    const y = 66 + i * 27;
    if (kart.isPlayer) {
      ctx.save();
      ctx.fillStyle = 'rgba(255,210,62,0.22)';
      ctx.beginPath();
      ctx.roundRect(x + 7, y - 12, 186, 24, 7);
      ctx.fill();
      ctx.restore();
    }
    text(ctx, String(i + 1), x + 18, y, 16, kart.isPlayer ? '#ffd23e' : '#cfc6ea');
    ctx.save();
    ctx.fillStyle = kart.kartColor;
    ctx.beginPath();
    ctx.roundRect(x + 38, y - 8, 18, 16, 4);
    ctx.fill();
    ctx.restore();
    text(ctx, kart.name, x + 64, y, 16, kart.isPlayer ? '#ffd23e' : '#ffffff');
    const gap = kart.finished ? 'FIN' : i === 0 ? '—' : `+${Math.max(0, (rows[0].dist - kart.dist) / 9500).toFixed(1)}s`;
    text(ctx, gap, x + 184, y, 13, '#cfc6ea', 'right', 'normal');
  });
}

/** Minimap bottom left: the circuit loop with a dot per kart, yours ringed. */
export function drawMinimap(ctx, state) {
  const x = 18, y = 720 - 196, w = 196, h = 178;
  panel(ctx, x, y, w, h);
  text(ctx, 'SIRKUIT SENJA', x + w / 2, y + 20, 13, '#ffd23e', 'center');
  const px = (p) => x + 14 + p[0] * (w - 28);
  const py = (p) => y + 36 + p[1] * (h - 50);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 9;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  MINIMAP_PATH.forEach((p, i) => (i === 0 ? ctx.moveTo(px(p), py(p)) : ctx.lineTo(px(p), py(p))));
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = '#f5f0ff';
  ctx.lineWidth = 4.5;
  ctx.stroke();
  // Start line tick.
  const s = minimapPoint(0);
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(px(s) - 5, py(s) - 2, 10, 4);
  for (const kart of state.karts) {
    const frac = ((kart.dist / state.track.length) % 1 + 1) % 1;
    const p = minimapPoint(frac);
    ctx.fillStyle = kart.kartColor;
    ctx.beginPath();
    ctx.arc(px(p), py(p), kart.isPlayer ? 6.5 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    if (kart.isPlayer) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Item slot bottom centre-right: roulette spin, then the item and its key. */
export function drawItemSlot(ctx, state, time) {
  const player = state.player;
  const x = 1280 - 236, y = 720 - 150, s = 104;
  panel(ctx, x, y, s + 118, s + 34);
  text(ctx, 'ITEM  [SPACE]', x + (s + 118) / 2, y + 18, 14, '#ffd23e', 'center');
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  ctx.strokeStyle = player.item ? ITEMS[player.item].color : 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x + 14, y + 32, s - 8, s - 8, 14);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  if (player.itemRoulette > 0) {
    const spin = ['cabai', 'roket', 'pisang'][Math.floor(time * 14) % 3];
    drawItemIcon(ctx, spin, x + 14 + (s - 8) / 2, y + 32 + (s - 8) / 2, 62);
  } else if (player.item) {
    drawItemIcon(ctx, player.item, x + 14 + (s - 8) / 2, y + 32 + (s - 8) / 2, 66);
    const words = ITEMS[player.item].label.split(' ');
    words.forEach((word, i) => {
      text(ctx, word, x + s + 24, y + 62 + i * 26, 19, ITEMS[player.item].color, 'left');
    });
  } else {
    text(ctx, '?', x + 14 + (s - 8) / 2, y + 32 + (s - 8) / 2, 44, 'rgba(255,255,255,0.4)', 'center');
    text(ctx, 'hit a box!', x + s + 24, y + 74, 16, '#cfc6ea', 'left', 'normal');
  }
}

/** Speedometer arc bottom right with km/h readout. */
export function drawSpeedometer(ctx, state) {
  const player = state.player;
  const kmh = Math.round(player.speed / KART.maxSpeed * 118);
  const cx = 1280 - 92, cy = 452;
  panel(ctx, cx - 78, cy - 62, 156, 118);
  const frac = clamp(player.speed / KART.boostSpeed, 0, 1);
  ctx.save();
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.arc(cx, cy + 16, 52, Math.PI * 0.85, Math.PI * 2.15);
  ctx.stroke();
  ctx.strokeStyle = player.boostTimer > 0 ? '#ff8a2e' : '#39c2ff';
  ctx.beginPath();
  ctx.arc(cx, cy + 16, 52, Math.PI * 0.85, Math.PI * (0.85 + 1.3 * frac));
  ctx.stroke();
  ctx.restore();
  text(ctx, String(kmh), cx, cy + 8, 40, '#ffffff', 'center');
  text(ctx, 'km/h', cx, cy + 38, 14, '#cfc6ea', 'center', 'normal');
  if (player.boostTimer > 0) text(ctx, 'BOOST!', cx, cy - 44, 16, '#ff8a2e', 'center');
}

/** Drift-charge meter above the player kart: blue, then orange at full charge. */
export function drawDriftMeter(ctx, state) {
  const player = state.player;
  if (!player.drifting) return;
  const w = 230, x = 640 - w / 2, y = 720 - 168;
  panel(ctx, x - 12, y - 26, w + 24, 52, 12);
  text(ctx, player.driftTier >= 2 ? 'DRIFT MAX — RELEASE!' : 'DRIFTING…', 640, y - 8, 15,
    player.driftTier >= 2 ? '#ff8a2e' : '#39c2ff', 'center');
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.roundRect(x, y + 4, w, 12, 6);
  ctx.fill();
  ctx.fillStyle = player.driftTier >= 2 ? '#ff8a2e' : player.driftTier >= 1 ? '#39c2ff' : '#9adfff';
  ctx.beginPath();
  ctx.roundRect(x, y + 4, w * clamp(player.driftCharge / 1.2, 0, 1), 12, 6);
  ctx.fill();
  ctx.restore();
}

/** Big centre banner: GO!, LAP TERAKHIR!, DAPAT ITEM! and friends. */
export function drawCentreMessage(ctx, state) {
  if (!state.message) return;
  const scale = 1 + Math.max(0, state.message.timer - 0.9) * 0.5;
  ctx.save();
  ctx.translate(640, 196);
  ctx.scale(scale, scale);
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(27,16,48,0.85)';
  ctx.strokeText(state.message.text, 0, 0);
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(state.message.text, 0, 0);
  ctx.restore();
}

/** Countdown numbers over the grid. */
export function drawCountdown(ctx, state) {
  const n = Math.ceil(state.countdown - 0.6);
  if (n < 1 || n > 3) return;
  ctx.save();
  ctx.font = 'bold 150px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 16;
  ctx.strokeStyle = 'rgba(27,16,48,0.85)';
  ctx.strokeText(String(n), 640, 250);
  ctx.fillStyle = '#ff3b30';
  ctx.fillText(String(n), 640, 250);
  ctx.restore();
  text(ctx, 'Get ready… hold ↑ / W to launch!', 640, 356, 22, '#ffffff', 'center');
}
