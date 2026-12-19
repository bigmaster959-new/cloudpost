// Cloudpost Courier tuning. Every balance number lives here so a sortie
// lasts about three minutes: fuel always drains faster than deliveries
// refill it, and only barrels buy real time.
export const VIEW = { w: 1280, h: 720 };

export const FUEL = {
  start: 100,
  cruiseDrain: 0.62,      // per second at cruise
  boostDrain: 0.95,       // extra per second while boosting
  deliveryRefill: 2,      // small thank-you from the island, never enough alone
  barrelRefill: 16,       // the real lifeline, and it sits off the safe line
  lowAt: 25,
};

export const FLIGHT = {
  cruiseSpeed: 46,        // knots-ish world speed at cruise
  boostBonus: 34,         // added world speed while Shift is held
  laneSpeed: 1.55,        // lanes per second sideways
  climbSpeed: 1.25,       // lanes per second up or down
  laneLimit: 1,
  ringDistance: 340,      // world units from spawn to the airship
  firstRingDistance: 460, // a generous first approach to learn the rings
  alignTolerance: 0.34,   // lane distance that still threads the ring
  firstAlignTolerance: 0.52,
  perfectTolerance: 0.13,
};

export const SCORE = {
  delivery: 100,
  perfectBonus: 60,
  swiftBonus: 80,         // delivered while boosting: the gale-post bonus
  stamp: 50,
  comboCap: 5,            // multiplier stops here, however hot the streak
  timeBonusPerSecond: 6,
};

export const PHASES = [
  { name: 'DUSK', until: 62 },
  { name: 'NIGHT', until: 132 },
  { name: 'DAWN', until: Infinity },
];

// Difficulty keeps climbing after dawn: every delivery raises the cruise
// floor and the obstacle pressure, with ceilings high enough to matter.
export function difficulty(deliveries) {
  return {
    speedFloor: Math.min(30, deliveries * 1.6),
    obstacleEvery: Math.max(2.6, 6.4 - deliveries * 0.22),
    windmillShare: Math.min(0.62, 0.34 + deliveries * 0.016),
  };
}

// A deadline derived from the expected arrival at cruise in the current
// wind, tightened a little: dawdling into a headwind really can run late,
// and boosting or riding a tailwind really can beat the clock.
export function deliveryDeadline(distance, wind, first) {
  const expected = distance / Math.max(18, FLIGHT.cruiseSpeed + wind);
  return first ? expected * 1.7 : expected * 0.94;
}
