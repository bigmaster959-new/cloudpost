// Cloudpost Courier: you are the sky-mail pilot. Thread the golden ring
// over each island before its clock runs out, ride the wind, spend boost
// wisely, and grab fuel barrels — deliveries alone never refill the tank.
import { VIEW, FUEL, FLIGHT, SCORE, difficulty, deliveryDeadline } from './config.js';
import { makeRng, makeScenery, skyAt, windAt, ISLAND_NAMES } from './world.js';
import { installInput, axis, boosting, drainPresses } from './input.js';
import { ensureAudio, setMuted, isMuted, sfx, engineSound } from './audio.js';
import { drawScene, project, playerPoint } from './render.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const rng = makeRng(seed * 7919 + 13);
const shot = params.get('shot');

const S = {
  mode: 'title', time: 0, elapsed: 0, distance: 0,
  laneX: 0, laneY: 0, tilt: 0, speed: FLIGHT.cruiseSpeed, speedRatio: 0.4,
  altitude: 2400, heading: 42, fuel: FUEL.start, hull: 3,
  score: 0, deliveries: 0, combo: 0, bestCombo: 0, perfects: 0,
  best: Number(localStorage.getItem('cloudpost-best') || 0),
  ring: null, obstacles: [], pickups: [], particles: [], floaters: [],
  stamp: null, flash: 0, invuln: 0, aligned: false, boosting: false,
  wind: { along: 0, across: 0 }, sky: skyAt(0), scenery: makeScenery(rng),
  muted: false, endTitle: '', endReason: '',
  obstacleTimer: 5, pickupTimer: 7, warnTimer: 0, nameIndex: 0,
};

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h);
  canvas.style.width = `${Math.floor(VIEW.w * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.h * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();
installInput(canvas, { x: 0.845, y: 0.70 });

function spawnRing(first) {
  const dist = first ? FLIGHT.firstRingDistance : FLIGHT.ringDistance;
  const deadline = deliveryDeadline(dist, S.wind.along, first);
  S.ring = {
    laneX: first ? 0.25 : (rng() * 2 - 1) * 0.82,
    laneY: first ? -0.1 : (rng() * 2 - 1) * 0.78,
    dist, deadline, timeLeft: deadline, late: false, first: !!first,
    name: ISLAND_NAMES[S.nameIndex++ % ISLAND_NAMES.length],
  };
}

function spawnObstacle() {
  const diff = difficulty(S.deliveries);
  const windmill = rng() < diff.windmillShare;
  // About a third of windmills guard the inner lanes, where the pilot
  // actually flies, so they are a real threat and not scenery.
  const inner = windmill && rng() < 0.34;
  S.obstacles.push({
    kind: windmill ? 'windmill' : 'storm',
    laneX: inner ? (rng() * 2 - 1) * 0.38 : (rng() * 2 - 1) * 0.95,
    laneY: (rng() * 2 - 1) * 0.8,
    dist: 430, seed: rng() * 100, hit: false,
  });
}

function spawnPickup() {
  const barrel = S.fuel < 55 ? rng() < 0.72 : rng() < 0.45;
  S.pickups.push({
    kind: barrel ? 'barrel' : 'stamp',
    laneX: (rng() * 2 - 1) * 0.9,
    laneY: (rng() * 2 - 1) * 0.82,
    dist: 430, seed: rng() * 100,
  });
}

function burst(x, y, color, count, power) {
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2, v = (0.4 + rng()) * (power || 130);
    S.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      r: 2 + rng() * 4, life: 0.9, maxLife: 0.9, color,
    });
  }
}
function floater(str, x, y, color, size) {
  S.floaters.push({ str, x, y, color, size: size || 26, life: 1.6 });
}
function showStamp(str, color) {
  S.stamp = { str, color, life: 1.5 };
  sfx.stamp();
}

function comboMultiplier() {
  return Math.min(SCORE.comboCap, 1 + S.combo * 0.5);
}

function resolveRing() {
  const ring = S.ring;
  const dx = Math.abs(S.laneX - ring.laneX);
  const dy = Math.abs(S.laneY - ring.laneY);
  const tol = ring.first ? FLIGHT.firstAlignTolerance : FLIGHT.alignTolerance;
  const p = playerPoint(S);
  if (dx <= tol && dy <= tol) {
    const perfect = dx <= FLIGHT.perfectTolerance && dy <= FLIGHT.perfectTolerance;
    const mult = comboMultiplier();
    let gained = Math.round(SCORE.delivery * mult);
    if (perfect) { gained += SCORE.perfectBonus; S.perfects++; }
    let note = '';
    if (!ring.late && ring.timeLeft > 0) {
      const timeBonus = Math.round(ring.timeLeft * SCORE.timeBonusPerSecond);
      gained += timeBonus;
      if (timeBonus >= 18) note = `  +${timeBonus} early`;
    }
    if (S.boosting) { gained += SCORE.swiftBonus; note += `  +${SCORE.swiftBonus} GALE POST`; }
    if (ring.late) gained = Math.round(gained / 2);
    S.score += gained;
    S.deliveries++;
    S.combo++;
    S.bestCombo = Math.max(S.bestCombo, S.combo);
    S.fuel = Math.min(FUEL.start, S.fuel + FUEL.deliveryRefill);
    burst(p.x, p.y, perfect ? '#a8ffc0' : '#ffd98a', perfect ? 46 : 30, 170);
    floater(`+${gained}${note}`, p.x, p.y - 130, perfect ? '#a8ffc0' : '#ffe9bb', 30);
    showStamp(perfect ? 'PERFECT DELIVERY' : ring.late ? 'DELIVERED LATE' : 'DELIVERED', perfect ? '#7dff9a' : '#ffc84d');
    sfx.delivered(perfect);
  } else {
    S.combo = 0;
    burst(p.x, p.y + 60, '#cfd6ff', 18, 90);
    floater('the letters flutter away…', p.x, p.y - 120, '#ffb199', 25);
    showStamp('MISSED THE RING', '#ff9a8a');
    sfx.missed();
  }
  spawnRing(false);
}

function crash(ob) {
  if (S.invuln > 0) return;
  S.hull--;
  S.combo = 0;
  S.invuln = 1.6;
  S.flash = 1;
  const p = playerPoint(S);
  burst(p.x, p.y, '#ff9a7a', 40, 190);
  floater(ob.kind === 'storm' ? 'storm strike! hull −1' : 'windmill clip! hull −1', p.x, p.y - 140, '#ffb199', 27);
  sfx.crash();
  if (S.hull <= 0) endGame('THE POST GOES DOWN', 'Three hard knocks were one too many for the old envelope.');
}

function endGame(title, reason) {
  if (S.mode === 'end') return;
  S.mode = 'end';
  S.endTitle = title;
  S.endReason = reason;
  if (S.score > S.best) {
    S.best = S.score;
    try { localStorage.setItem('cloudpost-best', String(S.best)); } catch (e) { /* private mode */ }
  }
  engineSound(0, false);
  sfx.gameOver();
}

function startGame() {
  ensureAudio();
  S.mode = 'play';
  S.elapsed = 0; S.distance = 0;
  S.laneX = 0; S.laneY = 0; S.fuel = FUEL.start; S.hull = 3;
  S.score = 0; S.deliveries = 0; S.combo = 0; S.bestCombo = 0; S.perfects = 0;
  S.obstacles = []; S.pickups = []; S.particles = []; S.floaters = [];
  S.stamp = null; S.flash = 0; S.invuln = 0; S.nameIndex = 0;
  S.obstacleTimer = 6; S.pickupTimer = 8;
  S.wind = windAt(0);
  spawnRing(true);
  sfx.click();
}

function update(dt) {
  S.time += dt;
  for (const code of drainPresses()) {
    if (code === 'KeyM') { ensureAudio(); S.muted = setMuted(!isMuted()); }
    if (S.mode === 'title' && (code === 'Enter' || code === 'Space' || code === 'PointerStart')) startGame();
    else if (S.mode === 'end' && (code === 'Enter' || code === 'PointerStart')) startGame();
    else if (code === 'KeyP' && (S.mode === 'play' || S.mode === 'paused')) {
      S.mode = S.mode === 'play' ? 'paused' : 'play';
      sfx.click();
    }
  }
  // Ambient drift keeps the title and end screens alive.
  S.distance += dt * (S.mode === 'play' ? S.speed : 16);
  for (const isle of S.scenery.islands) {
    isle.dist -= dt * (S.mode === 'play' ? S.speed : 16);
    if (isle.dist < 12) { isle.dist += 640; isle.lane = (rng() * 2 - 1) * 2.6; }
  }
  for (const cloud of S.scenery.clouds) {
    cloud.dist -= dt * (S.mode === 'play' ? S.speed * 0.8 : 12);
    if (cloud.dist < 10) { cloud.dist += 640; cloud.lane = (rng() * 2 - 1) * 3; }
  }
  S.sky = skyAt(S.mode === 'title' ? 20 : S.elapsed);
  for (const pt of S.particles) {
    pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 130 * dt;
  }
  S.particles = S.particles.filter((pt) => pt.life > 0);
  for (const fl of S.floaters) { fl.life -= dt; fl.y -= 42 * dt; }
  S.floaters = S.floaters.filter((fl) => fl.life > 0);
  if (S.stamp) S.stamp.life -= dt;
  if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 2.2);
  if (S.mode !== 'play') { engineSound(0, false); return; }

  S.elapsed += dt;
  S.wind = windAt(S.elapsed);
  const diff = difficulty(S.deliveries);
  S.boosting = boosting();
  const cruise = FLIGHT.cruiseSpeed + diff.speedFloor;
  S.speed = cruise + S.wind.along + (S.boosting ? FLIGHT.boostBonus : 0);
  S.speed = Math.max(16, S.speed);
  S.speedRatio = Math.max(0, Math.min(1, (S.speed - 20) / 105));

  const ax = axis();
  S.laneX += (ax.x * FLIGHT.laneSpeed + S.wind.across) * dt;
  S.laneY += ax.y * FLIGHT.climbSpeed * dt;
  S.laneX = Math.max(-FLIGHT.laneLimit, Math.min(FLIGHT.laneLimit, S.laneX));
  S.laneY = Math.max(-FLIGHT.laneLimit, Math.min(FLIGHT.laneLimit, S.laneY));
  S.tilt += ((ax.x * 0.16) - S.tilt) * Math.min(1, dt * 6);
  S.altitude = 2400 - S.laneY * 1150;
  S.heading = (42 + S.laneX * 26 + S.wind.across * 60 + 360) % 360;
  if (S.invuln > 0) S.invuln -= dt;

  // Fuel: net-negative by design, so every sortie has a natural end.
  S.fuel -= (FUEL.cruiseDrain + (S.boosting ? FUEL.boostDrain : 0)) * dt;
  if (S.fuel <= FUEL.lowAt && S.fuel > 0) {
    S.warnTimer -= dt;
    if (S.warnTimer <= 0) { sfx.warning(); S.warnTimer = 1.4; }
  }
  if (S.fuel <= 0) {
    S.fuel = 0;
    endGame('OUT OF FUEL', 'The tanks sigh empty and the Cloudpost glides down to the cloud sea.');
    return;
  }

  // The ring approaches at world speed; its clock runs in real time.
  const ring = S.ring;
  if (ring) {
    ring.dist -= S.speed * dt;
    ring.timeLeft -= dt;
    if (!ring.late && ring.timeLeft <= 0) {
      ring.late = true;
      S.combo = 0;
      showStamp('TOO LATE — HALF PAY', '#ff9a8a');
      sfx.late();
    }
    const tol = ring.first ? FLIGHT.firstAlignTolerance : FLIGHT.alignTolerance;
    S.aligned = Math.abs(S.laneX - ring.laneX) <= tol && Math.abs(S.laneY - ring.laneY) <= tol;
    if (ring.dist <= 0) resolveRing();
  }

  S.obstacleTimer -= dt;
  if (S.obstacleTimer <= 0) { spawnObstacle(); S.obstacleTimer = diff.obstacleEvery * (0.75 + rng() * 0.6); }
  S.pickupTimer -= dt;
  if (S.pickupTimer <= 0) { spawnPickup(); S.pickupTimer = 6.5 + rng() * 5; }

  for (const ob of S.obstacles) {
    ob.dist -= S.speed * dt;
    if (!ob.hit && ob.dist <= 6 && ob.dist > -30) {
      if (Math.abs(S.laneX - ob.laneX) < 0.34 && Math.abs(S.laneY - ob.laneY) < 0.36) {
        ob.hit = true;
        crash(ob);
      }
    }
  }
  S.obstacles = S.obstacles.filter((ob) => ob.dist > -40);
  for (const pk of S.pickups) {
    pk.dist -= S.speed * dt;
    if (pk.dist <= 6 && pk.dist > -30 && Math.abs(S.laneX - pk.laneX) < 0.36 && Math.abs(S.laneY - pk.laneY) < 0.38) {
      pk.dist = -999;
      const p = playerPoint(S);
      if (pk.kind === 'barrel') {
        S.fuel = Math.min(FUEL.start, S.fuel + FUEL.barrelRefill);
        floater(`+${FUEL.barrelRefill} fuel`, p.x, p.y - 120, '#ffd98a', 28);
        burst(p.x, p.y, '#ffc84d', 24, 130);
      } else {
        S.score += SCORE.stamp;
        floater(`+${SCORE.stamp} rare stamp`, p.x, p.y - 120, '#ffe9bb', 26);
        burst(p.x, p.y, '#fff6e0', 20, 110);
      }
      sfx.pickup();
    }
  }
  S.pickups = S.pickups.filter((pk) => pk.dist > -40);
  engineSound(S.speedRatio, true);
}

// Screenshot presets: honest mid-game states a real run reaches, used by
// shots.json so the cover shows the game as it actually plays.
function applyShot() {
  if (!shot) return;
  if (shot === 'title') { S.mode = 'title'; S.elapsed = 20; return; }
  startGame();
  if (shot === 'play') {
    S.elapsed = 38; S.deliveries = 5; S.combo = 4; S.bestCombo = 4; S.perfects = 1;
    S.score = 1180; S.fuel = 71; S.laneX = 0.18; S.laneY = -0.08;
    S.ring = { laneX: 0.42, laneY: -0.3, dist: 228, deadline: 7.4, timeLeft: 3.4, late: false, first: false, name: 'Little Lantern' };
    S.obstacles = [{ kind: 'windmill', laneX: -0.72, laneY: 0.3, dist: 240, seed: 5, hit: false }];
    S.pickups = [{ kind: 'barrel', laneX: -0.3, laneY: -0.5, dist: 300, seed: 3 }];
  } else if (shot === 'night') {
    S.elapsed = 96; S.deliveries = 11; S.combo = 6; S.bestCombo = 6; S.perfects = 3;
    S.score = 2940; S.fuel = 44; S.hull = 2; S.laneX = -0.24; S.laneY = 0.12;
    S.ring = { laneX: -0.02, laneY: -0.14, dist: 248, deadline: 7.0, timeLeft: 4.1, late: false, first: false, name: 'Mothlight' };
    S.obstacles = [
      { kind: 'storm', laneX: 0.55, laneY: -0.3, dist: 230, seed: 9, hit: false },
      { kind: 'windmill', laneX: 0.15, laneY: 0.55, dist: 330, seed: 2, hit: false },
    ];
    S.pickups = [{ kind: 'stamp', laneX: 0.42, laneY: 0.28, dist: 275, seed: 7 }];
  } else if (shot === 'end') {
    S.elapsed = 187; S.deliveries = 17; S.combo = 0; S.bestCombo = 8; S.perfects = 4;
    S.score = 4760; S.best = 4760; S.fuel = 0; S.hull = 1;
    S.ring = { laneX: 0.3, laneY: 0, dist: 210, deadline: 7, timeLeft: 4, late: false, first: false, name: 'Ember Quay' };
    S.mode = 'end';
    S.endTitle = 'OUT OF FUEL';
    S.endReason = 'The tanks sigh empty and the Cloudpost glides down to the cloud sea.';
  }
  S.sky = skyAt(S.elapsed);
  S.wind = windAt(S.elapsed);
  const tol = FLIGHT.alignTolerance;
  if (S.ring) S.aligned = Math.abs(S.laneX - S.ring.laneX) <= tol && Math.abs(S.laneY - S.ring.laneY) <= tol;
  S.speed = FLIGHT.cruiseSpeed + difficulty(S.deliveries).speedFloor + S.wind.along;
  S.altitude = 2400 - S.laneY * 1150;
  S.heading = (42 + S.laneX * 26 + 360) % 360;
}
applyShot();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  else { S.time += dt; }
  drawScene(ctx, S);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A tiny handle for local verification scripts; harmless in play.
window.__cloudpost = { state: S, startGame };
