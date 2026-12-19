// The sky the post flies through: seeded scenery, the three light phases
// (dusk, night, dawn) and the wind that pushes every delivery around.
import { PHASES } from './config.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function phaseAt(elapsed) {
  for (const phase of PHASES) if (elapsed < phase.until) return phase.name;
  return 'DAWN';
}

// Sky palettes keyed by phase; render blends between neighbours so the
// light changes gradually instead of snapping.
export const SKIES = {
  DUSK: {
    top: [58, 44, 104], mid: [186, 92, 96], low: [247, 178, 106],
    sea: [232, 150, 110], seaShade: [176, 96, 104], island: [92, 70, 92],
    islandTop: [214, 138, 96], cloud: [255, 214, 178], star: 0.15, sun: 1,
  },
  NIGHT: {
    top: [8, 12, 38], mid: [24, 34, 74], low: [52, 66, 110],
    sea: [44, 58, 102], seaShade: [28, 38, 74], island: [26, 34, 58],
    islandTop: [58, 74, 104], cloud: [120, 140, 190], star: 1, sun: 0,
  },
  DAWN: {
    top: [74, 110, 168], mid: [240, 166, 130], low: [255, 220, 160],
    sea: [250, 206, 150], seaShade: [206, 150, 128], island: [96, 96, 110],
    islandTop: [240, 186, 124], cloud: [255, 236, 210], star: 0, sun: 0.85,
  },
};

function mix(a, b, t) { return a.map((v, i) => Math.round(v + (b[i] - v) * t)); }
export function rgb(c, alpha) {
  return alpha === undefined ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${alpha})`;
}

// Blend across a 14-second window centred on each phase boundary.
export function skyAt(elapsed) {
  const order = ['DUSK', 'NIGHT', 'DAWN'];
  const bounds = [PHASES[0].until, PHASES[1].until];
  let from = SKIES.DUSK, to = SKIES.DUSK, t = 0;
  if (elapsed < bounds[0] - 7) { from = to = SKIES.DUSK; }
  else if (elapsed < bounds[0] + 7) { from = SKIES.DUSK; to = SKIES.NIGHT; t = (elapsed - bounds[0] + 7) / 14; }
  else if (elapsed < bounds[1] - 7) { from = to = SKIES.NIGHT; }
  else if (elapsed < bounds[1] + 7) { from = SKIES.NIGHT; to = SKIES.DAWN; t = (elapsed - bounds[1] + 7) / 14; }
  else { from = to = SKIES.DAWN; }
  const out = {};
  for (const key of Object.keys(SKIES.DUSK)) {
    const a = from[key], b = to[key];
    out[key] = Array.isArray(a) ? mix(a, b, t) : a + (b - a) * t;
  }
  out.phase = phaseAt(elapsed);
  out.order = order;
  return out;
}

export function makeScenery(rng) {
  const islands = [];
  for (let i = 0; i < 26; i++) {
    islands.push({
      dist: 40 + rng() * 620,
      lane: (rng() * 2 - 1) * 2.6,
      size: 0.7 + rng() * 1.5,
      houses: 2 + Math.floor(rng() * 5),
      lighthouse: rng() < 0.3,
      seed: rng() * 1000,
    });
  }
  const clouds = [];
  for (let i = 0; i < 40; i++) {
    clouds.push({
      dist: 30 + rng() * 640,
      lane: (rng() * 2 - 1) * 3,
      height: rng(),
      size: 0.6 + rng() * 1.6,
      seed: rng() * 1000,
    });
  }
  const stars = [];
  for (let i = 0; i < 150; i++) stars.push({ x: rng(), y: rng() * 0.55, r: 0.6 + rng() * 1.6, tw: rng() * 6.28 });
  return { islands, clouds, stars };
}

// Wind wanders slowly between a helping tailwind and a stubborn headwind,
// with a sideways push the pilot has to correct for.
export function windAt(elapsed) {
  const along = Math.sin(elapsed * 0.07) * 13 + Math.sin(elapsed * 0.023 + 2) * 7;
  const across = Math.sin(elapsed * 0.11 + 1) * 0.16;
  return { along, across };
}

export const ISLAND_NAMES = [
  'Bramblewick', 'Port Saffron', 'Little Lantern', 'Gullrest', 'Tern Hollow',
  'Mothlight', 'Copperfin', 'Wrenfall', 'Saltmarsh Sky', 'Ember Quay',
  'Puffin Reach', 'Velvet Anchor', 'Heron Steps', 'Marigold Air',
];
