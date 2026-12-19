// Rendering: a chase view over a sea of cloud. The airship sits low in
// frame with its envelope centre marked by a crosshair; that crosshair is
// the exact point the delivery judgement uses, in lane coordinates.
import { VIEW, FUEL, SCORE } from './config.js';
import { rgb } from './world.js';

const W = VIEW.w, H = VIEW.h;

export function project(laneX, laneY, dist) {
  const k = 180 / (Math.max(0, dist) + 180);
  return {
    x: W / 2 + laneX * 300 * k,
    y: 400 + 70 * k + laneY * 140 * k,
    k,
  };
}
export function playerPoint(S) {
  return { x: W / 2 + S.laneX * 300, y: 470 + S.laneY * 140 };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function panel(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = `rgba(18,16,40,${alpha === undefined ? 0.62 : alpha})`;
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,150,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
}
function text(ctx, str, x, y, size, color, align, weight) {
  ctx.font = `${weight || 700} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function drawSky(ctx, S) {
  const sky = S.sky;
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, rgb(sky.top));
  grad.addColorStop(0.52, rgb(sky.mid));
  grad.addColorStop(0.78, rgb(sky.low));
  grad.addColorStop(1, rgb(sky.seaShade));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  if (sky.star > 0.03) {
    for (const star of S.scenery.stars) {
      const tw = 0.55 + 0.45 * Math.sin(S.time * 2 + star.tw);
      ctx.fillStyle = `rgba(255,246,220,${sky.star * tw})`;
      ctx.beginPath(); ctx.arc(star.x * W, star.y * H, star.r, 0, 6.29); ctx.fill();
    }
  }
  // Sun low on the horizon at dusk and dawn; a crescent moon at night.
  if (sky.sun > 0.05) {
    const sx = W * 0.72, sy = 430 - sky.sun * 60;
    const glow = ctx.createRadialGradient(sx, sy, 10, sx, sy, 240);
    glow.addColorStop(0, `rgba(255,214,140,${0.75 * sky.sun})`);
    glow.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = glow; ctx.fillRect(sx - 240, sy - 240, 480, 480);
    ctx.fillStyle = `rgba(255,232,180,${sky.sun})`;
    ctx.beginPath(); ctx.arc(sx, sy, 44, 0, 6.29); ctx.fill();
  }
  if (sky.star > 0.4) {
    ctx.fillStyle = `rgba(245,240,220,${sky.star})`;
    ctx.beginPath(); ctx.arc(W * 0.16, 108, 34, 0, 6.29); ctx.fill();
    ctx.fillStyle = rgb(sky.top, sky.star);
    ctx.beginPath(); ctx.arc(W * 0.16 + 16, 98, 30, 0, 6.29); ctx.fill();
  }
}

function drawIslands(ctx, S) {
  const sky = S.sky;
  const sorted = S.scenery.islands.slice().sort((a, b) => b.dist - a.dist);
  for (const isle of sorted) {
    const k = 180 / (isle.dist + 180);
    const x = W / 2 + isle.lane * 460 * k;
    const y = 428 + 178 * k;
    const wdt = 390 * isle.size * k;
    if (x < -wdt || x > W + wdt) continue;
    // Floating rock, tapering down into the cloud sea.
    ctx.fillStyle = rgb(sky.island);
    ctx.beginPath();
    ctx.moveTo(x - wdt / 2, y);
    ctx.lineTo(x + wdt / 2, y);
    ctx.lineTo(x + wdt * 0.16, y + wdt * 0.52);
    ctx.lineTo(x - wdt * 0.05, y + wdt * 0.66);
    ctx.lineTo(x - wdt * 0.3, y + wdt * 0.34);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = rgb(sky.islandTop);
    ctx.beginPath(); ctx.ellipse(x, y, wdt / 2, wdt * 0.11, 0, 0, 6.29); ctx.fill();
    // Lit houses: tiny warm windows, brighter at night.
    const rngStep = Math.sin(isle.seed) * 10000;
    for (let i = 0; i < isle.houses; i++) {
      const hx = x + ((Math.sin(rngStep + i * 37.7) * 0.5)) * wdt * 0.72;
      const hw = Math.max(3, wdt * 0.07), hh = hw * (0.8 + (i % 3) * 0.25);
      ctx.fillStyle = rgb(sky.island);
      ctx.fillRect(hx - hw / 2, y - hh, hw, hh);
      ctx.beginPath();
      ctx.moveTo(hx - hw * 0.65, y - hh); ctx.lineTo(hx, y - hh * 1.55); ctx.lineTo(hx + hw * 0.65, y - hh);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = `rgba(255,196,96,${0.45 + sky.star * 0.55})`;
      ctx.fillRect(hx - hw * 0.16, y - hh * 0.62, hw * 0.32, hh * 0.34);
    }
    if (isle.lighthouse && wdt > 40) {
      const lx = x + wdt * 0.34, lh = Math.min(64, wdt * 0.22);
      ctx.fillStyle = rgb(sky.island);
      ctx.fillRect(lx - Math.min(7, wdt * 0.018), y - lh, Math.min(14, wdt * 0.036), lh);
      const beam = 0.25 + sky.star * 0.75;
      const bg = ctx.createRadialGradient(lx, y - lh, 2, lx, y - lh, wdt * 0.5);
      bg.addColorStop(0, `rgba(255,226,150,${0.8 * beam})`);
      bg.addColorStop(1, 'rgba(255,226,150,0)');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(lx, y - lh, wdt * 0.5, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#ffe9b0';
      ctx.beginPath(); ctx.arc(lx, y - lh, Math.max(2, wdt * 0.03), 0, 6.29); ctx.fill();
    }
  }
}

function drawCloudSea(ctx, S) {
  const sky = S.sky;
  for (let layer = 0; layer < 3; layer++) {
    const baseY = 578 + layer * 54;
    const speed = 0.35 + layer * 0.45;
    ctx.fillStyle = rgb(layer === 2 ? sky.sea : sky.seaShade, 0.55 + layer * 0.2);
    for (let i = -2; i < 12; i++) {
      const drift = ((S.distance * speed + i * 173 + layer * 91) % 1560 + 1560) % 1560 - 140;
      const bob = Math.sin(S.time * 0.7 + i * 1.7 + layer) * 5;
      ctx.beginPath();
      ctx.ellipse(drift, baseY + bob, 150 - layer * 18, 34 - layer * 4, 0, 0, 6.29);
      ctx.ellipse(drift + 80, baseY - 16 + bob, 96, 28, 0, 0, 6.29);
      ctx.fill();
    }
  }
  // Drifting mid-air clouds.
  for (const cloud of S.scenery.clouds) {
    const k = 180 / (cloud.dist + 180);
    const x = W / 2 + cloud.lane * 520 * k;
    const y = 120 + cloud.height * 330 + 60 * k;
    const r = 90 * cloud.size * k;
    if (r < 6 || x < -r * 2 || x > W + r * 2) continue;
    ctx.fillStyle = rgb(sky.cloud, 0.34);
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.34, 0, 0, 6.29);
    ctx.ellipse(x - r * 0.45, y + r * 0.1, r * 0.6, r * 0.26, 0, 0, 6.29);
    ctx.ellipse(x + r * 0.45, y + r * 0.08, r * 0.66, r * 0.28, 0, 0, 6.29);
    ctx.fill();
  }
}

function drawRing(ctx, S) {
  const ring = S.ring;
  if (!ring) return;
  const p = project(ring.laneX, ring.laneY, ring.dist);
  const r = 30 + 118 * p.k;
  const aligned = S.aligned;
  const pulse = 1 + Math.sin(S.time * 4) * 0.03;
  // Faint guide from the judgement crosshair to the ring centre.
  const pp = playerPoint(S);
  ctx.strokeStyle = aligned ? 'rgba(140,255,170,0.5)' : 'rgba(255,230,170,0.28)';
  ctx.lineWidth = 2; ctx.setLineDash([6, 8]);
  ctx.beginPath(); ctx.moveTo(pp.x, pp.y); ctx.lineTo(p.x, p.y); ctx.stroke();
  ctx.setLineDash([]);
  // Island post platform under the ring.
  ctx.fillStyle = rgb(S.sky.island);
  ctx.beginPath(); ctx.ellipse(p.x, p.y + r * 1.06, r * 0.95, r * 0.2, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = rgb(S.sky.islandTop);
  ctx.beginPath(); ctx.ellipse(p.x, p.y + r * 1.0, r * 0.95, r * 0.16, 0, 0, 6.29); ctx.fill();
  // The golden ring itself, green the moment the lanes line up.
  ctx.lineWidth = Math.max(4, 13 * p.k);
  ctx.strokeStyle = aligned ? '#7dff9a' : '#ffc84d';
  ctx.shadowColor = aligned ? 'rgba(110,255,150,0.9)' : 'rgba(255,190,70,0.85)';
  ctx.shadowBlur = 22;
  ctx.beginPath(); ctx.arc(p.x, p.y, r * pulse, 0, 6.29); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.lineWidth = Math.max(2, 4 * p.k);
  ctx.strokeStyle = aligned ? '#d8ffe0' : '#fff0c0';
  ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.86 * pulse, 0, 6.29); ctx.stroke();
  // Letters orbiting the ring, waiting to be delivered.
  for (let i = 0; i < 3; i++) {
    const a = S.time * 1.6 + i * 2.09;
    const lx = p.x + Math.cos(a) * r, ly = p.y + Math.sin(a) * r;
    ctx.save(); ctx.translate(lx, ly); ctx.rotate(a + 1.57);
    ctx.fillStyle = '#fff6e0';
    ctx.fillRect(-11 * p.k - 3, -7 * p.k - 2, 22 * p.k + 6, 14 * p.k + 4);
    ctx.strokeStyle = '#c98a3d'; ctx.lineWidth = 1.5;
    ctx.strokeRect(-11 * p.k - 3, -7 * p.k - 2, 22 * p.k + 6, 14 * p.k + 4);
    ctx.restore();
  }
  // Name plate and the delivery clock.
  const label = `${ring.name}  ·  ${Math.max(0, ring.timeLeft).toFixed(1)}s`;
  ctx.font = '700 21px Georgia, serif';
  const tw = ctx.measureText(label).width + 30;
  panel(ctx, p.x - tw / 2, p.y - r - 52, tw, 36, 0.66);
  text(ctx, label, p.x, p.y - r - 33, 21, ring.late ? '#ff9a8a' : '#ffe9bb', 'center');
  const frac = Math.max(0, Math.min(1, ring.timeLeft / ring.deadline));
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, p.x - tw / 2 + 8, p.y - r - 20, tw - 16, 5, 3); ctx.fill();
  ctx.fillStyle = ring.late ? '#ff7a66' : '#ffc84d';
  if (frac > 0) { roundRect(ctx, p.x - tw / 2 + 8, p.y - r - 20, (tw - 16) * frac, 5, 3); ctx.fill(); }
  if (aligned) text(ctx, 'ON LINE — HOLD HER STEADY', p.x, p.y + r + 34, 19, '#a8ffc0', 'center');
}

function drawObstacle(ctx, S, ob) {
  const p = project(ob.laneX, ob.laneY, ob.dist);
  const s = 0.25 + p.k;
  if (ob.kind === 'storm') {
    const r = 86 * s;
    ctx.fillStyle = 'rgba(38,40,66,0.92)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, r, r * 0.52, 0, 0, 6.29);
    ctx.ellipse(p.x - r * 0.5, p.y + r * 0.16, r * 0.62, r * 0.4, 0, 0, 6.29);
    ctx.ellipse(p.x + r * 0.52, p.y + r * 0.14, r * 0.66, r * 0.42, 0, 0, 6.29);
    ctx.ellipse(p.x, p.y - r * 0.34, r * 0.58, r * 0.4, 0, 0, 6.29);
    ctx.fill();
    // A pale rim so storm clouds stay readable against the night sky.
    ctx.strokeStyle = `rgba(190,205,255,${0.35 + S.sky.star * 0.55})`;
    ctx.lineWidth = Math.max(2, 4 * s);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.52, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    if (Math.sin(S.time * 7 + ob.seed) > 0.72) {
      ctx.strokeStyle = '#ffe98a'; ctx.lineWidth = Math.max(2, 4 * s);
      ctx.beginPath();
      ctx.moveTo(p.x + r * 0.1, p.y + r * 0.3);
      ctx.lineTo(p.x - r * 0.12, p.y + r * 0.78);
      ctx.lineTo(p.x + r * 0.08, p.y + r * 0.78);
      ctx.lineTo(p.x - r * 0.18, p.y + r * 1.25);
      ctx.stroke();
    }
    text(ctx, 'STORM', p.x, p.y - r * 0.95, Math.max(12, 17 * s), '#cdd8ff', 'center');
  } else {
    // Windmill on a sky-island: blades sweep the lane it guards.
    const r = 78 * s;
    ctx.fillStyle = rgb(S.sky.island);
    ctx.beginPath(); ctx.ellipse(p.x, p.y + r * 1.15, r * 0.9, r * 0.2, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#7a5a44';
    ctx.beginPath();
    ctx.moveTo(p.x - r * 0.2, p.y + r * 1.1);
    ctx.lineTo(p.x - r * 0.09, p.y);
    ctx.lineTo(p.x + r * 0.09, p.y);
    ctx.lineTo(p.x + r * 0.2, p.y + r * 1.1);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a33f35';
    ctx.beginPath();
    ctx.moveTo(p.x - r * 0.24, p.y + r * 0.04);
    ctx.lineTo(p.x, p.y - r * 0.34);
    ctx.lineTo(p.x + r * 0.24, p.y + r * 0.04);
    ctx.closePath(); ctx.fill();
    const spin = S.time * 2.6 + ob.seed;
    for (let i = 0; i < 4; i++) {
      const a = spin + i * Math.PI / 2;
      ctx.save(); ctx.translate(p.x, p.y - r * 0.05); ctx.rotate(a);
      ctx.fillStyle = 'rgba(255,244,214,0.92)';
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(r * 0.92, -r * 0.13); ctx.lineTo(r * 0.98, r * 0.1); ctx.lineTo(0, r * 0.07);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(122,90,68,0.8)'; ctx.lineWidth = Math.max(1, 2 * s); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#5d4230';
    ctx.beginPath(); ctx.arc(p.x, p.y - r * 0.05, Math.max(3, r * 0.1), 0, 6.29); ctx.fill();
  }
}

function drawPickup(ctx, S, pk) {
  const p = project(pk.laneX, pk.laneY, pk.dist);
  const s = 0.3 + p.k;
  const bob = Math.sin(S.time * 3 + pk.seed) * 6 * s;
  ctx.save(); ctx.translate(p.x, p.y + bob);
  if (pk.kind === 'barrel') {
    const w = 44 * s, h = 56 * s;
    ctx.fillStyle = '#b06a2e';
    roundRect(ctx, -w / 2, -h / 2, w, h, 9 * s); ctx.fill();
    ctx.fillStyle = '#8a4f1f';
    ctx.fillRect(-w / 2, -h * 0.28, w, h * 0.13);
    ctx.fillRect(-w / 2, h * 0.16, w, h * 0.13);
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(0, 0, 11 * s, 0, 6.29); ctx.fill();
    text(ctx, 'FUEL', 0, h / 2 + 15 * s, Math.max(11, 16 * s), '#ffd98a', 'center');
  } else {
    const w = 46 * s, h = 56 * s;
    ctx.rotate(Math.sin(S.time * 2 + pk.seed) * 0.14);
    ctx.fillStyle = '#fff6e0';
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeStyle = '#c98a3d'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
    ctx.strokeRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8);
    ctx.setLineDash([]);
    ctx.fillStyle = '#c4453c';
    ctx.beginPath(); ctx.arc(0, -h * 0.08, 13 * s, 0, 6.29); ctx.fill();
    text(ctx, '✉', 0, -h * 0.08, Math.max(12, 19 * s), '#fff6e0', 'center');
    text(ctx, `+${SCORE.stamp}`, 0, h / 2 + 15 * s, Math.max(11, 16 * s), '#ffe9bb', 'center');
  }
  ctx.restore();
}

function drawAirship(ctx, S) {
  const p = playerPoint(S);
  const tilt = S.tilt || 0;
  const bob = Math.sin(S.time * 1.8) * 4;
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  ctx.rotate(tilt);
  ctx.scale(0.78, 0.78);
  if (S.invuln > 0 && Math.floor(S.time * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  // Envelope with painted mail stripes.
  const grad = ctx.createLinearGradient(0, -86, 0, 60);
  grad.addColorStop(0, '#f6c177'); grad.addColorStop(0.45, '#e08a4c'); grad.addColorStop(1, '#a34d2e');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.ellipse(0, -18, 168, 74, 0, 0, 6.29); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, -18, 168, 74, 0, 0, 6.29); ctx.clip();
  ctx.fillStyle = 'rgba(255,246,224,0.85)';
  ctx.fillRect(-168, -34, 336, 17);
  ctx.fillRect(-168, 6, 336, 12);
  ctx.fillStyle = 'rgba(163,63,53,0.9)';
  ctx.fillRect(-52, -92, 26, 148);
  ctx.fillRect(64, -92, 18, 148);
  ctx.restore();
  ctx.strokeStyle = 'rgba(90,44,24,0.65)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, -18, 168, 74, 0, 0, 6.29); ctx.stroke();
  text(ctx, 'CLOUDPOST', -6, -25, 27, '#6d3418', 'center');
  // Tail fins and nose cap.
  ctx.fillStyle = '#a33f35';
  ctx.beginPath(); ctx.moveTo(-150, -52); ctx.lineTo(-208, -104); ctx.lineTo(-196, -34); ctx.lineTo(-158, -18); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-150, 14); ctx.lineTo(-204, 62); ctx.lineTo(-192, 4); ctx.lineTo(-158, -2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.ellipse(164, -18, 16, 30, 0, 0, 6.29); ctx.fill();
  // Rigging and gondola with lit cabin windows.
  ctx.strokeStyle = 'rgba(70,42,26,0.8)'; ctx.lineWidth = 2.5;
  for (const rx of [-86, -30, 34, 92]) {
    ctx.beginPath(); ctx.moveTo(rx, 38); ctx.lineTo(rx * 0.62, 84); ctx.stroke();
  }
  const cabin = ctx.createLinearGradient(0, 78, 0, 132);
  cabin.addColorStop(0, '#8a5a36'); cabin.addColorStop(1, '#5d3a20');
  ctx.fillStyle = cabin;
  roundRect(ctx, -96, 80, 192, 52, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(50,30,16,0.7)'; ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const wx = -72 + i * 36;
    ctx.fillStyle = '#ffdf9e';
    roundRect(ctx, wx, 94, 24, 20, 5); ctx.fill();
    ctx.fillStyle = 'rgba(120,70,30,0.55)';
    ctx.fillRect(wx + 10, 94, 3, 20);
  }
  // Mail sacks slung beneath, and a swinging lantern.
  for (const sx of [-58, 0, 58]) {
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath(); ctx.ellipse(sx, 148, 24, 19, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#b09a6d'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, '✉', sx, 149, 17, '#a33f35', 'center');
  }
  const sway = Math.sin(S.time * 2.4) * 0.3;
  ctx.strokeStyle = 'rgba(70,42,26,0.9)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(112, 92); ctx.lineTo(112 + Math.sin(sway) * 26, 138); ctx.stroke();
  const lx = 112 + Math.sin(sway) * 26;
  const lampGlow = ctx.createRadialGradient(lx, 146, 2, lx, 146, 46);
  lampGlow.addColorStop(0, 'rgba(255,220,140,0.85)'); lampGlow.addColorStop(1, 'rgba(255,220,140,0)');
  ctx.fillStyle = lampGlow; ctx.beginPath(); ctx.arc(lx, 146, 46, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(lx, 146, 8, 0, 6.29); ctx.fill();
  // Propeller at the stern, blurred with speed.
  const spin = S.time * (14 + S.speedRatio * 30);
  ctx.save(); ctx.translate(-128, 106); ctx.rotate(spin);
  ctx.fillStyle = 'rgba(240,220,190,0.75)';
  ctx.beginPath(); ctx.ellipse(0, -34, 8, 36, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 34, 8, 36, 0, 0, 6.29); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#5d4230'; ctx.beginPath(); ctx.arc(-128, 106, 8, 0, 6.29); ctx.fill();
  ctx.restore();
  // The judgement crosshair at the envelope centre.
  ctx.strokeStyle = S.aligned ? '#7dff9a' : 'rgba(255,240,200,0.9)';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(p.x, p.y + bob, 17, 0, 6.29); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(p.x - 27, p.y + bob); ctx.lineTo(p.x - 10, p.y + bob);
  ctx.moveTo(p.x + 10, p.y + bob); ctx.lineTo(p.x + 27, p.y + bob);
  ctx.moveTo(p.x, p.y + bob - 27); ctx.lineTo(p.x, p.y + bob - 10);
  ctx.moveTo(p.x, p.y + bob + 10); ctx.lineTo(p.x, p.y + bob + 27);
  ctx.stroke();
  ctx.fillStyle = S.aligned ? '#7dff9a' : '#fff0c8';
  ctx.beginPath(); ctx.arc(p.x, p.y + bob, 3.5, 0, 6.29); ctx.fill();
  // Boost flames and speed streaks.
  if (S.boosting && S.mode === 'play') {
    ctx.strokeStyle = 'rgba(255,240,210,0.5)'; ctx.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      const yy = p.y - 90 + i * 36 + Math.sin(S.time * 22 + i * 9) * 8;
      const len = 70 + ((S.time * 700 + i * 131) % 130);
      ctx.beginPath(); ctx.moveTo(p.x - 210, yy); ctx.lineTo(p.x - 210 - len, yy); ctx.stroke();
    }
  }
}

function gauge(ctx, x, y, r, label, value, frac, color) {
  ctx.fillStyle = 'rgba(16,14,36,0.78)';
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,150,0.55)'; ctx.lineWidth = 2.5; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i * Math.PI * 1.5 / 10;
    ctx.strokeStyle = 'rgba(255,233,187,0.7)'; ctx.lineWidth = i % 5 === 0 ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 9), y + Math.sin(a) * (r - 9));
    ctx.lineTo(x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3));
    ctx.stroke();
  }
  const a = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = color; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * (r - 14), y + Math.sin(a) * (r - 14)); ctx.stroke();
  ctx.fillStyle = '#ffe9bb'; ctx.beginPath(); ctx.arc(x, y, 5, 0, 6.29); ctx.fill();
  text(ctx, value, x, y + r * 0.52, 19, '#fff3d6', 'center');
  text(ctx, label, x, y - r - 13, 14, '#ffd98a', 'center');
}

function drawHud(ctx, S) {
  // Score block, combo on its own line beneath it.
  panel(ctx, 22, 18, 292, 104);
  text(ctx, 'SCORE', 42, 42, 16, '#ffd98a');
  text(ctx, String(S.score), 42, 74, 36, '#fff6e0');
  const comboColor = S.combo > 1 ? '#7dff9a' : '#b9b3d9';
  text(ctx, S.combo > 0 ? `COMBO ×${Math.min(SCORE.comboCap, 1 + S.combo * 0.5).toFixed(1)}  ·  streak ${S.combo}` : 'COMBO —  deliver to start a streak', 42, 104, 17, comboColor);
  // Deliveries and phase.
  panel(ctx, W - 314, 18, 292, 104);
  text(ctx, 'DELIVERED', W - 294, 42, 16, '#ffd98a');
  text(ctx, `${S.deliveries} letters`, W - 294, 74, 32, '#fff6e0');
  text(ctx, `${S.sky.phase}  ·  ${S.elapsed.toFixed(0)}s aloft`, W - 294, 104, 17, '#cfd6ff');
  // Fuel and hull, centre top.
  panel(ctx, W / 2 - 190, 18, 380, 66);
  text(ctx, 'FUEL', W / 2 - 168, 40, 15, '#ffd98a');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, W / 2 - 168, 52, 236, 16, 8); ctx.fill();
  const fuelFrac = Math.max(0, S.fuel / FUEL.start);
  ctx.fillStyle = S.fuel <= FUEL.lowAt ? (Math.floor(S.time * 3) % 2 ? '#ff7a66' : '#ffb199') : '#ffc84d';
  if (fuelFrac > 0) { roundRect(ctx, W / 2 - 168, 52, 236 * fuelFrac, 16, 8); ctx.fill(); }
  text(ctx, `${Math.ceil(S.fuel)}`, W / 2 + 84, 60, 20, '#fff6e0');
  text(ctx, 'HULL', W / 2 + 118, 40, 15, '#ffd98a');
  for (let i = 0; i < 3; i++) {
    text(ctx, i < S.hull ? '♥' : '♡', W / 2 + 128 + i * 24, 62, 22, i < S.hull ? '#ff8a7a' : '#6d6890', 'center');
  }
  if (S.fuel <= FUEL.lowAt && S.mode === 'play') {
    const blink = Math.floor(S.time * 2.4) % 2 === 0;
    if (blink) {
      panel(ctx, W / 2 - 260, 96, 520, 42, 0.72);
      text(ctx, '⚠ LOW FUEL — grab a FUEL barrel!', W / 2, 117, 23, '#ffb199', 'center');
    }
  }
  // Instruments: altitude, speed, heading.
  gauge(ctx, 86, H - 92, 58, 'ALTITUDE', `${Math.round(S.altitude)} ft`, S.altitude / 4200, '#8fd0ff');
  gauge(ctx, 228, H - 92, 58, 'SPEED', `${Math.round(S.speed)} kt`, S.speed / 130, '#ffc84d');
  gauge(ctx, 370, H - 92, 58, 'HEADING', `${String(Math.round(S.heading)).padStart(3, '0')}°`, S.heading / 360, '#a8ffc0');
  // Wind readout beside the gauges.
  panel(ctx, 452, H - 112, 252, 72);
  const wind = S.wind;
  text(ctx, 'WIND', 472, H - 94, 15, '#ffd98a');
  const arrow = wind.along > 3 ? '→ tailwind' : wind.along < -3 ? '← headwind' : '· calm';
  text(ctx, `${arrow} ${Math.abs(Math.round(wind.along))} kt`, 472, H - 70, 20, wind.along < -3 ? '#ffb199' : '#a8ffc0');
  text(ctx, wind.across > 0.05 ? 'pushing right' : wind.across < -0.05 ? 'pushing left' : 'no side push', 610, H - 94, 15, '#cfd6ff');
  // Controls reminder and touch boost button.
  text(ctx, '←→↑↓ / WASD steer · SHIFT boost · P pause · M mute', W - 24, H - 24, 16, 'rgba(255,240,210,0.75)', 'right', 600);
  ctx.fillStyle = S.boosting ? 'rgba(255,200,77,0.85)' : 'rgba(18,16,40,0.55)';
  roundRect(ctx, W - 176, H - 196, 152, 92, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,150,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'BOOST', W - 100, H - 158, 24, S.boosting ? '#4a2c10' : '#ffe9bb', 'center');
  text(ctx, 'hold', W - 100, H - 130, 15, S.boosting ? '#4a2c10' : '#cfd6ff', 'center', 600);
  if (S.muted) text(ctx, 'MUTED (M)', W / 2, H - 24, 16, '#ffb199', 'center');
}

function drawEffects(ctx, S) {
  for (const pt of S.particles) {
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const fl of S.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, fl.life));
    text(ctx, fl.str, fl.x, fl.y, fl.size, fl.color, 'center');
  }
  ctx.globalAlpha = 1;
  if (S.stamp && S.stamp.life > 0) {
    ctx.save();
    ctx.translate(W / 2, 250);
    ctx.rotate(-0.13);
    const scale = 1 + Math.max(0, S.stamp.life - 0.75) * 1.6;
    ctx.scale(scale, scale);
    ctx.globalAlpha = Math.min(1, S.stamp.life * 1.6);
    ctx.strokeStyle = S.stamp.color; ctx.lineWidth = 5;
    roundRect(ctx, -190, -44, 380, 88, 14); ctx.stroke();
    ctx.lineWidth = 2;
    roundRect(ctx, -178, -33, 356, 66, 10); ctx.stroke();
    text(ctx, S.stamp.str, 0, 2, 40, S.stamp.color, 'center');
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  if (S.flash > 0) {
    ctx.fillStyle = `rgba(255,90,70,${S.flash * 0.28})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawTitle(ctx, S) {
  panel(ctx, W / 2 - 430, 54, 860, 196, 0.58);
  text(ctx, 'CLOUDPOST COURIER', W / 2, 118, 64, '#fff3d6', 'center');
  text(ctx, 'Fly the sky-mail through the golden rings — dusk to dawn', W / 2, 168, 25, '#ffd98a', 'center', 600);
  text(ctx, 'Thread each ring before its clock runs out. Barrels keep you aloft.', W / 2, 204, 21, '#e6e2ff', 'center', 600);
  panel(ctx, W / 2 - 430, 540, 860, 132, 0.86);
  text(ctx, '← → ↑ ↓  or  WASD   steer the airship', W / 2, 574, 23, '#fff6e0', 'center', 600);
  text(ctx, 'SHIFT boost (swift deliveries pay a gale bonus) · P pause · M mute · touch: drag + hold BOOST', W / 2, 606, 20, '#cfd6ff', 'center', 600);
  const blink = Math.floor(S.time * 1.6) % 2 === 0;
  text(ctx, blink ? '▶  Press ENTER or tap to take off' : 'Press ENTER or tap to take off', W / 2, 642, 26, '#7dff9a', 'center');
}

function drawEnd(ctx, S) {
  ctx.fillStyle = 'rgba(10,8,28,0.45)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 360, 128, 720, 430, 0.86);
  text(ctx, S.endTitle, W / 2, 182, 46, '#fff3d6', 'center');
  text(ctx, S.endReason, W / 2, 226, 22, '#ffd98a', 'center', 600);
  const rows = [
    ['Final score', String(S.score)],
    ['Letters delivered', String(S.deliveries)],
    ['Best streak', String(S.bestCombo)],
    ['Perfect threadings', String(S.perfects)],
    ['Time aloft', `${S.elapsed.toFixed(0)} seconds`],
    ['Best score', String(S.best)],
  ];
  rows.forEach((row, i) => {
    const y = 282 + i * 40;
    text(ctx, row[0], W / 2 - 260, y, 23, '#cfd6ff', 'left', 600);
    text(ctx, row[1], W / 2 + 260, y, 25, '#fff6e0', 'right');
  });
  const blink = Math.floor(S.time * 1.6) % 2 === 0;
  text(ctx, blink ? '▶  Press ENTER to fly again' : 'Press ENTER to fly again', W / 2, 528, 25, '#7dff9a', 'center');
}

export function drawScene(ctx, S) {
  ctx.clearRect(0, 0, W, H);
  drawSky(ctx, S);
  drawCloudSea(ctx, S);
  drawIslands(ctx, S);
  const entities = [];
  for (const ob of S.obstacles) entities.push({ dist: ob.dist, draw: () => drawObstacle(ctx, S, ob) });
  for (const pk of S.pickups) entities.push({ dist: pk.dist, draw: () => drawPickup(ctx, S, pk) });
  entities.sort((a, b) => b.dist - a.dist);
  for (const e of entities) e.draw();
  drawAirship(ctx, S);
  if (S.mode !== 'title') drawRing(ctx, S);
  drawEffects(ctx, S);
  if (S.mode === 'title') drawTitle(ctx, S);
  else drawHud(ctx, S);
  if (S.mode === 'paused') {
    ctx.fillStyle = 'rgba(10,8,28,0.5)'; ctx.fillRect(0, 0, W, H);
    panel(ctx, W / 2 - 240, H / 2 - 90, 480, 180, 0.88);
    text(ctx, 'PAUSED', W / 2, H / 2 - 34, 44, '#fff3d6', 'center');
    text(ctx, 'Press P to keep flying', W / 2, H / 2 + 24, 22, '#cfd6ff', 'center', 600);
  }
  if (S.mode === 'end') drawEnd(ctx, S);
}
