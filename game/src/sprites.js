// Procedural sprite art, drawn with canvas paths at any scale: the karts (rear view,
// big rear tyres, helmeted driver, name plate), roadside scenery (palms, warung
// stalls, grandstands, banners, the lighthouse), item boxes, rockets and bananas.
// No image files — every pixel is code, tinted by the sunset palette.

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  return `rgb(${r},${g},${b})`;
}

/**
 * Draw a kart from behind, centred on (cx, groundY), `w` pixels wide.
 * opts: { lean, spinAngle, flames, smoke, sparks, name, isPlayer, time }
 */
export function drawKart(ctx, cx, groundY, w, kartColor, helmetColor, opts = {}) {
  const u = w / 100; // design units: kart is 100 wide, ~78 tall
  ctx.save();
  ctx.translate(cx, groundY);
  if (opts.spinAngle) ctx.rotate(Math.sin(opts.spinAngle) * 0.5);
  ctx.rotate((opts.lean || 0) * 0.06);
  // Ground shadow.
  ctx.fillStyle = 'rgba(20,8,30,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, -2 * u, 52 * u, 9 * u, 0, 0, Math.PI * 2);
  ctx.fill();
  // Boost flames from the twin exhausts.
  if (opts.flames) {
    for (const ex of [-17, 17]) {
      const flick = 0.8 + 0.35 * Math.sin((opts.time || 0) * 47 + ex);
      const grad = ctx.createLinearGradient(0, -16 * u, 0, -16 * u + 46 * u * flick);
      grad.addColorStop(0, '#fff3b0');
      grad.addColorStop(0.35, '#ffb02e');
      grad.addColorStop(1, 'rgba(255,77,46,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo((ex - 7) * u, -15 * u);
      ctx.lineTo((ex + 7) * u, -15 * u);
      ctx.lineTo(ex * u, (-15 + 48 * flick) * u);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Drift smoke at the rear tyres.
  if (opts.smoke) {
    ctx.fillStyle = 'rgba(240,235,255,0.5)';
    for (const tx of [-40, 40]) {
      for (let i = 0; i < 3; i++) {
        const r = (7 + i * 5) * u;
        ctx.beginPath();
        ctx.arc((tx + (opts.lean || 0) * -14 * (i + 1) * 0.4) * u, (-6 - i * 4) * u, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // Rear tyres (big) and front tyres (small, peeking out).
  const tyre = (x, y, tw, th) => {
    ctx.fillStyle = '#191922';
    roundRect(ctx, (x - tw / 2) * u, (y - th) * u, tw * u, th * u, 5 * u);
    ctx.fill();
    ctx.fillStyle = '#2c2c38';
    roundRect(ctx, (x - tw / 2 + 3) * u, (y - th + 3) * u, (tw - 6) * u, (th - 8) * u, 4 * u);
    ctx.fill();
    ctx.fillStyle = '#c8ccd8';
    ctx.beginPath();
    ctx.arc(x * u, (y - th / 2) * u, tw * 0.2 * u, 0, Math.PI * 2);
    ctx.fill();
  };
  tyre(-47, -2, 15, 20);
  tyre(47, -2, 15, 20);
  tyre(-40, -4, 19, 30);
  tyre(40, -4, 19, 30);
  // Chassis and side pods.
  ctx.fillStyle = shade(kartColor, 0.72);
  roundRect(ctx, -44 * u, -34 * u, 88 * u, 24 * u, 9 * u);
  ctx.fill();
  ctx.fillStyle = kartColor;
  roundRect(ctx, -40 * u, -42 * u, 80 * u, 26 * u, 10 * u);
  ctx.fill();
  ctx.fillStyle = shade(kartColor, 1.25);
  roundRect(ctx, -40 * u, -42 * u, 80 * u, 9 * u, 5 * u);
  ctx.fill();
  // White racing stripe and number plate.
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, -7 * u, -42 * u, 14 * u, 26 * u, 4 * u);
  ctx.fill();
  ctx.fillStyle = '#1b1030';
  roundRect(ctx, -13 * u, -30 * u, 26 * u, 15 * u, 3 * u);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.font = `bold ${12 * u}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(opts.number || ''), 0, -22 * u);
  // Exhaust pipes.
  ctx.fillStyle = '#9aa3b5';
  for (const ex of [-17, 17]) {
    ctx.beginPath();
    ctx.arc(ex * u, -15 * u, 5.5 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a3f4d';
    ctx.beginPath();
    ctx.arc(ex * u, -15 * u, 3.2 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9aa3b5';
  }
  // Seat back and driver torso.
  ctx.fillStyle = '#23232e';
  roundRect(ctx, -19 * u, -62 * u, 38 * u, 30 * u, 8 * u);
  ctx.fill();
  ctx.fillStyle = shade(kartColor, 0.9);
  roundRect(ctx, -15 * u, -60 * u, 30 * u, 24 * u, 8 * u);
  ctx.fill();
  // Arms to the wheel.
  ctx.strokeStyle = shade(kartColor, 0.8);
  ctx.lineWidth = 8 * u;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14 * u, -54 * u); ctx.lineTo(-24 * u, -42 * u);
  ctx.moveTo(14 * u, -54 * u); ctx.lineTo(24 * u, -42 * u);
  ctx.stroke();
  // Helmet with stripe and visor shadow.
  ctx.fillStyle = helmetColor;
  ctx.beginPath();
  ctx.arc(0, -68 * u, 15 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = kartColor;
  ctx.beginPath();
  ctx.arc(0, -68 * u, 15 * u, Math.PI * 1.15, Math.PI * 1.85);
  ctx.lineTo(0, -68 * u);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(-6 * u, -76 * u, 5 * u, 3.4 * u, -0.6, 0, Math.PI * 2);
  ctx.fill();
  // Spoiler on struts.
  ctx.fillStyle = '#23232e';
  ctx.fillRect(-26 * u, -52 * u, 5 * u, 14 * u);
  ctx.fillRect(21 * u, -52 * u, 5 * u, 14 * u);
  ctx.fillStyle = shade(kartColor, 0.62);
  roundRect(ctx, -38 * u, -58 * u, 76 * u, 8 * u, 3 * u);
  ctx.fill();
  ctx.fillStyle = shade(kartColor, 1.1);
  roundRect(ctx, -38 * u, -58 * u, 76 * u, 3.5 * u, 2 * u);
  ctx.fill();
  ctx.restore();

  // Name plate floating above rival karts (and a marker over yours in shots).
  if (opts.name && w > 46) {
    ctx.save();
    const fs = Math.max(11, Math.min(19, w * 0.11));
    ctx.font = `bold ${fs}px system-ui, sans-serif`;
    const tw = ctx.measureText(opts.name).width + 16;
    const nx = cx - tw / 2;
    const ny = groundY - w * 0.86 - fs - 8;
    ctx.fillStyle = opts.isPlayer ? 'rgba(255,210,62,0.92)' : 'rgba(20,12,40,0.72)';
    roundRect(ctx, nx, ny, tw, fs + 9, 7);
    ctx.fill();
    ctx.fillStyle = opts.isPlayer ? '#1b1030' : '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(opts.name, cx, ny + (fs + 9) / 2 + 1);
    ctx.restore();
  }
  // Drift sparks under the tyres, coloured by charge tier.
  if (opts.sparks) {
    ctx.save();
    ctx.fillStyle = opts.sparks >= 2 ? '#ff8a2e' : '#39c2ff';
    for (let i = 0; i < 10; i++) {
      const sx = cx + (i % 2 === 0 ? -1 : 1) * w * (0.34 + (i * 37 % 10) / 60);
      const sy = groundY - ((i * 53) % 14);
      ctx.fillRect(sx, sy, 3.4, 3.4);
    }
    ctx.restore();
  }
}

/** A glowing, slowly spinning item box with a question mark. */
export function drawItemBox(ctx, cx, cy, size, time) {
  const bob = Math.sin(time * 3 + cx * 0.01) * size * 0.08;
  const squash = 0.72 + 0.28 * Math.abs(Math.cos(time * 2.2 + cx * 0.005));
  ctx.save();
  ctx.translate(cx, cy + bob);
  const glow = ctx.createRadialGradient(0, 0, size * 0.1, 0, 0, size * 0.95);
  glow.addColorStop(0, 'rgba(255,220,90,0.55)');
  glow.addColorStop(1, 'rgba(255,220,90,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.95, 0, Math.PI * 2);
  ctx.fill();
  ctx.scale(squash, 1);
  const grad = ctx.createLinearGradient(-size / 2, -size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#7ee8fa');
  grad.addColorStop(0.5, '#38b6ff');
  grad.addColorStop(1, '#7a5cff');
  ctx.fillStyle = grad;
  roundRect(ctx, -size / 2, -size / 2, size, size, size * 0.16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = Math.max(1.5, size * 0.045);
  roundRect(ctx, -size / 2, -size / 2, size, size, size * 0.16);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${size * 0.66}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, size * 0.04);
  ctx.restore();
}

/** The firework rocket, nose away from the camera, trailing sparks. */
export function drawRocket(ctx, cx, cy, size, time) {
  ctx.save();
  ctx.translate(cx, cy);
  const flick = 0.85 + 0.3 * Math.sin(time * 55);
  const grad = ctx.createLinearGradient(0, 0, 0, size * 1.5 * flick);
  grad.addColorStop(0, '#fff3b0');
  grad.addColorStop(1, 'rgba(255,77,46,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-size * 0.16, size * 0.3);
  ctx.lineTo(size * 0.16, size * 0.3);
  ctx.lineTo(0, size * 1.5 * flick);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e23b3b';
  roundRect(ctx, -size * 0.2, -size * 0.55, size * 0.4, size * 0.95, size * 0.18);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.moveTo(-size * 0.2, -size * 0.4);
  ctx.lineTo(0, -size * 0.85);
  ctx.lineTo(size * 0.2, -size * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2e7fe8';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * size * 0.18, size * 0.05);
    ctx.lineTo(s * size * 0.48, size * 0.45);
    ctx.lineTo(s * size * 0.18, size * 0.45);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** A banana skin waiting on the asphalt. */
export function drawBanana(ctx, cx, groundY, size) {
  ctx.save();
  ctx.translate(cx, groundY);
  ctx.fillStyle = 'rgba(20,8,30,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.5, size * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffe135';
  ctx.lineWidth = size * 0.17;
  ctx.lineCap = 'round';
  for (const a of [-0.9, -0.3, 0.35, 0.95]) {
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.08);
    ctx.quadraticCurveTo(Math.sin(a) * size * 0.34, -size * 0.66, Math.sin(a) * size * 0.58, -size * 0.3);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a6d1f';
  ctx.beginPath();
  ctx.arc(0, -size * 0.1, size * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Item icons for the HUD slot: cabai chilli, rocket, banana. */
export function drawItemIcon(ctx, item, cx, cy, size) {
  if (item === 'roket') { drawRocket(ctx, cx, cy, size * 0.9, 0.4); return; }
  if (item === 'pisang') { drawBanana(ctx, cx, cy + size * 0.34, size * 1.15); return; }
  // Cabai: a curved red chilli with a green stem and speed lines.
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = size * 0.06;
  ctx.lineCap = 'round';
  for (const dy of [-0.22, 0, 0.22]) {
    ctx.beginPath();
    ctx.moveTo(-size * 0.52, dy * size);
    ctx.lineTo(-size * 0.28, dy * size);
    ctx.stroke();
  }
  ctx.fillStyle = '#ff4d2e';
  ctx.beginPath();
  ctx.moveTo(-size * 0.05, -size * 0.34);
  ctx.quadraticCurveTo(size * 0.5, -size * 0.28, size * 0.42, size * 0.18);
  ctx.quadraticCurveTo(size * 0.36, size * 0.48, size * 0.02, size * 0.5);
  ctx.quadraticCurveTo(size * 0.24, size * 0.16, size * 0.05, -size * 0.02);
  ctx.quadraticCurveTo(-size * 0.14, -size * 0.18, -size * 0.05, -size * 0.34);
  ctx.fill();
  ctx.fillStyle = '#21b573';
  ctx.beginPath();
  ctx.ellipse(-size * 0.06, -size * 0.36, size * 0.17, size * 0.09, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#157347';
  ctx.lineWidth = size * 0.07;
  ctx.beginPath();
  ctx.moveTo(-size * 0.1, -size * 0.4);
  ctx.quadraticCurveTo(-size * 0.3, -size * 0.56, -size * 0.16, -size * 0.62);
  ctx.stroke();
  ctx.restore();
}

// ---- Roadside scenery. Each draws with its base at (cx, groundY), height h. ----

export function drawPalm(ctx, cx, groundY, h, hue = 0) {
  const lean = (hue - 0.5) * h * 0.22;
  ctx.save();
  ctx.strokeStyle = '#6d4c2f';
  ctx.lineWidth = Math.max(2, h * 0.045);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, groundY);
  ctx.quadraticCurveTo(cx + lean * 0.4, groundY - h * 0.6, cx + lean, groundY - h);
  ctx.stroke();
  const tx = cx + lean;
  const ty = groundY - h;
  ctx.strokeStyle = hue > 0.5 ? '#1e8a5a' : '#27a567';
  ctx.lineWidth = Math.max(2, h * 0.035);
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.05 + i * 0.15);
    const fx = tx + Math.cos(a) * h * 0.42 * (i < 3.5 ? 1 : -1) * (0.6 + (i % 3) * 0.22);
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx + (fx - tx) * 0.6, ty - h * 0.2, fx, ty + h * 0.1);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a6d1f';
  for (const dx of [-0.05, 0.05]) {
    ctx.beginPath();
    ctx.arc(tx + dx * h, ty + h * 0.04, h * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawPine(ctx, cx, groundY, h) {
  ctx.save();
  ctx.fillStyle = '#5d4030';
  ctx.fillRect(cx - h * 0.03, groundY - h * 0.22, h * 0.06, h * 0.22);
  const tiers = [[0.34, 0.12], [0.27, 0.38], [0.19, 0.62], [0.11, 0.84]];
  for (const [halfW, base] of tiers) {
    ctx.fillStyle = '#14663f';
    ctx.beginPath();
    ctx.moveTo(cx - halfW * h, groundY - base * h);
    ctx.lineTo(cx, groundY - (base + 0.34) * h);
    ctx.lineTo(cx + halfW * h, groundY - base * h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawLamp(ctx, cx, groundY, h) {
  ctx.save();
  ctx.strokeStyle = '#3a3f4d';
  ctx.lineWidth = Math.max(1.6, h * 0.03);
  ctx.beginPath();
  ctx.moveTo(cx, groundY);
  ctx.lineTo(cx, groundY - h);
  ctx.stroke();
  const glow = ctx.createRadialGradient(cx, groundY - h, 1, cx, groundY - h, h * 0.34);
  glow.addColorStop(0, 'rgba(255,214,120,0.85)');
  glow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, groundY - h, h * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(cx, groundY - h, Math.max(2, h * 0.055), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawGrandstand(ctx, cx, groundY, h) {
  const w = h * 2.5;
  ctx.save();
  ctx.translate(cx, groundY);
  // Tiered benches full of sunset-lit crowd dots.
  for (let row = 0; row < 5; row++) {
    const y = -h * (0.16 + row * 0.13);
    ctx.fillStyle = row % 2 ? '#4a3a6b' : '#57457c';
    ctx.fillRect(-w / 2 + row * w * 0.03, y - h * 0.13, w - row * w * 0.06, h * 0.13);
    for (let i = 0; i < 26; i++) {
      const px = -w / 2 + row * w * 0.03 + ((i * 37 + row * 13) % 100) / 100 * (w - row * w * 0.06);
      ctx.fillStyle = ['#ffd23e', '#ff7ab6', '#7ee8fa', '#ffffff', '#ffb02e'][(i + row * 2) % 5];
      ctx.beginPath();
      ctx.arc(px, y - h * 0.07, Math.max(1.2, h * 0.028), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Roof on poles with a SENJA GP sign.
  ctx.strokeStyle = '#2c2145';
  ctx.lineWidth = Math.max(2, h * 0.035);
  for (const px of [-w * 0.44, w * 0.44]) {
    ctx.beginPath();
    ctx.moveTo(px, -h * 0.7);
    ctx.lineTo(px, -h * 1.02);
    ctx.stroke();
  }
  ctx.fillStyle = '#e23b3b';
  ctx.beginPath();
  ctx.moveTo(-w * 0.56, -h * 0.98);
  ctx.lineTo(w * 0.56, -h * 0.98);
  ctx.lineTo(w * 0.48, -h * 1.14);
  ctx.lineTo(-w * 0.48, -h * 1.14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${h * 0.13}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SENJA GP', 0, -h * 1.06);
  ctx.restore();
}

export function drawWarung(ctx, cx, groundY, h) {
  const w = h * 1.5;
  ctx.save();
  ctx.translate(cx, groundY);
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(-w / 2, -h * 0.52, w, h * 0.52);
  ctx.fillStyle = '#5d4030';
  ctx.fillRect(-w / 2, -h * 0.2, w, h * 0.06);
  // Striped awning.
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#ffffff' : '#e23b3b';
    ctx.beginPath();
    const x0 = -w * 0.58 + i * w * 0.193;
    ctx.moveTo(x0, -h * 0.52);
    ctx.lineTo(x0 + w * 0.193, -h * 0.52);
    ctx.lineTo(x0 + w * 0.16, -h * 0.72);
    ctx.lineTo(x0 + w * 0.03, -h * 0.72);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#ffd23e';
  ctx.font = `bold ${h * 0.15}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('WARUNG', 0, -h * 0.34);
  // Lanterns.
  for (const lx of [-0.4, 0, 0.4]) {
    ctx.fillStyle = '#ffb02e';
    ctx.beginPath();
    ctx.arc(lx * w, -h * 0.46, h * 0.05, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawLighthouse(ctx, cx, groundY, h, time) {
  ctx.save();
  ctx.translate(cx, groundY);
  const w = h * 0.3;
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#e23b3b' : '#f8fafc';
    const y0 = -h * (i * 0.17);
    const taper = 1 - i * 0.09;
    ctx.beginPath();
    ctx.moveTo(-w / 2 * taper, y0);
    ctx.lineTo(w / 2 * taper, y0);
    ctx.lineTo(w / 2 * (taper - 0.09), y0 - h * 0.17);
    ctx.lineTo(-w / 2 * (taper - 0.09), y0 - h * 0.17);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#23232e';
  ctx.fillRect(-w * 0.34, -h * 0.95, w * 0.68, h * 0.12);
  ctx.beginPath();
  ctx.moveTo(-w * 0.44, -h * 0.95);
  ctx.lineTo(0, -h * 1.12);
  ctx.lineTo(w * 0.44, -h * 0.95);
  ctx.closePath();
  ctx.fill();
  // Rotating beam.
  const beamA = Math.sin(time * 0.7) * 0.5;
  const grad = ctx.createLinearGradient(0, -h * 0.89, Math.cos(beamA) * h * 1.5, -h * 0.89 + Math.sin(beamA) * h * 0.4);
  grad.addColorStop(0, 'rgba(255,240,170,0.5)');
  grad.addColorStop(1, 'rgba(255,240,170,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -h * 0.89);
  ctx.lineTo(Math.cos(beamA - 0.09) * h * 1.6, -h * 0.89 + Math.sin(beamA - 0.09) * h * 0.7);
  ctx.lineTo(Math.cos(beamA + 0.09) * h * 1.6, -h * 0.89 + Math.sin(beamA + 0.09) * h * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(0, -h * 0.89, h * 0.045, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawRock(ctx, cx, groundY, h) {
  ctx.save();
  ctx.fillStyle = '#6b6478';
  ctx.beginPath();
  ctx.moveTo(cx - h * 0.55, groundY);
  ctx.lineTo(cx - h * 0.3, groundY - h * 0.62);
  ctx.lineTo(cx + h * 0.08, groundY - h);
  ctx.lineTo(cx + h * 0.48, groundY - h * 0.5);
  ctx.lineTo(cx + h * 0.58, groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#857d96';
  ctx.beginPath();
  ctx.moveTo(cx - h * 0.3, groundY - h * 0.62);
  ctx.lineTo(cx + h * 0.08, groundY - h);
  ctx.lineTo(cx + h * 0.1, groundY - h * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawBush(ctx, cx, groundY, h, hue = 0) {
  ctx.save();
  ctx.fillStyle = hue > 0.5 ? '#1e7a4a' : '#23935a';
  for (const [dx, dy, r] of [[-0.3, 0.3, 0.34], [0, 0.48, 0.42], [0.32, 0.3, 0.33]]) {
    ctx.beginPath();
    ctx.arc(cx + dx * h, groundY - dy * h, r * h, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ff7ab6';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(cx + ((i * 41) % 70 - 35) / 100 * h, groundY - (0.35 + (i * 29 % 30) / 100) * h, h * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawFlag(ctx, cx, groundY, h, hue = 0) {
  const colors = ['#e23b3b', '#ffd23e', '#2e7fe8', '#21b573'];
  ctx.save();
  ctx.strokeStyle = '#e8e4f5';
  ctx.lineWidth = Math.max(1.6, h * 0.03);
  ctx.beginPath();
  ctx.moveTo(cx, groundY);
  ctx.lineTo(cx, groundY - h);
  ctx.stroke();
  ctx.fillStyle = colors[Math.floor(hue * 4) % 4];
  ctx.beginPath();
  ctx.moveTo(cx, groundY - h);
  ctx.quadraticCurveTo(cx + h * 0.3, groundY - h * 0.94, cx + h * 0.52, groundY - h * 0.86);
  ctx.quadraticCurveTo(cx + h * 0.3, groundY - h * 0.78, cx, groundY - h * 0.72);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Arch banner spanning the road: two poles and a SENJA GRAND PRIX board. */
export function drawBannerArch(ctx, leftX, rightX, groundY, h, text, color = '#7a1e4f') {
  ctx.save();
  ctx.strokeStyle = '#2c2145';
  ctx.lineWidth = Math.max(2, h * 0.035);
  for (const px of [leftX, rightX]) {
    ctx.beginPath();
    ctx.moveTo(px, groundY);
    ctx.lineTo(px, groundY - h);
    ctx.stroke();
  }
  const bw = rightX - leftX;
  const bh = h * 0.24;
  ctx.fillStyle = color;
  roundRect(ctx, leftX - bw * 0.02, groundY - h, bw * 1.04, bh, bh * 0.22);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = Math.max(1.5, bh * 0.07);
  roundRect(ctx, leftX - bw * 0.02, groundY - h, bw * 1.04, bh, bh * 0.22);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${Math.min(bh * 0.62, bw / (text.length * 0.62))}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, (leftX + rightX) / 2, groundY - h + bh / 2 + 1);
  ctx.restore();
}

/** Checkered start gantry with the countdown lights. */
export function drawGantry(ctx, leftX, rightX, groundY, h, lightsLit) {
  drawBannerArch(ctx, leftX, rightX, groundY, h, 'SENJA GRAND PRIX', '#1b1030');
  // Checker strip under the board.
  const bw = rightX - leftX;
  const sq = bw / 24;
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = i % 2 ? '#111118' : '#f8fafc';
    ctx.fillRect(leftX + i * sq, groundY - h * 0.72, sq, sq * 0.8);
  }
  if (lightsLit !== null && lightsLit !== undefined) {
    const cy = groundY - h * 0.58;
    const r = Math.max(4, h * 0.055);
    for (let i = 0; i < 3; i++) {
      const cx = (leftX + rightX) / 2 + (i - 1) * r * 2.7;
      ctx.fillStyle = '#14101f';
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = lightsLit === 0 ? '#21e07a' : i < lightsLit ? '#ff3b30' : '#4a4358';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
