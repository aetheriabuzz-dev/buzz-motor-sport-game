// The career save: the cars in the shop, the parts bolted to them, the cash and
// the chapters Big Mike has run.
//
// Everything lives in one plain object so it can go straight to localStorage and
// come back, and the numbers that make a car fast are worked out from the levels
// rather than stored, so a rebalance reaches a save that already exists.

const SAVE_KEY = 'buzz-motor-sport.save.v1';

export const MAX_LEVEL = 5;

export const UPGRADES = [
  { key: 'engine', name: 'Engine', detail: 'Top speed', baseCost: 900 },
  { key: 'turbo', name: 'Turbo', detail: 'Launch', baseCost: 1100 },
  { key: 'tires', name: 'Tires', detail: 'Grip', baseCost: 1000 },
  { key: 'brakes', name: 'Brakes', detail: 'Stopping', baseCost: 700 },
  { key: 'nitro', name: 'Nitrous', detail: 'Boost tank', baseCost: 1200 },
  { key: 'super', name: 'Supercharger', detail: 'Pull, less top end', baseCost: 2600 },
  { key: 'slicks', name: 'Slicks', detail: 'Dry grip only', baseCost: 2400 },
  // A short gearbox trades the top end for the launch, so a strip car is not a
  // highway car.
  { key: 'gears', name: 'Short gearbox', detail: 'Off the line, less top end', baseCost: 1600 },
  { key: 'tank', name: 'Long range tank', detail: 'Bigger tank', baseCost: 1400 },
  // A wheelie bar holds the nose down off the line, so the front wheels come up
  // lower and the car keeps its drive rather than hanging on its bumper.
  { key: 'bar', name: 'Wheelie bar', detail: 'Nose down off the line', baseCost: 1500 },
  // A roll cage ties the car down harder: it turns and launches better, and it
  // comes out heavier on the scales before a run.
  { key: 'cage', name: 'Roll cage', detail: 'Ties the car down, heavier', baseCost: 2200 }
];

// The paint bay: a body colour, a stripe colour and an underglow, each one a
// job the shop charges for. A colour the car already wears is free to pick
// again, so nothing is bought twice by accident.
export const PAINT_COLORS = [
  { name: 'Midnight Purple', color: 0x53257d, price: 0 },
  { name: 'Compton Gold', color: 0xc9962a, price: 900 },
  { name: 'Blood Red', color: 0x8b1f2f, price: 900 },
  { name: 'Ice White', color: 0xe8e6ef, price: 1200 },
  { name: 'Electric Orange', color: 0xff5a1f, price: 1500 },
  { name: 'Midnight Black', color: 0x14161f, price: 1500 },
  { name: 'Teal Candy', color: 0x0f7b6c, price: 1800 },
  { name: 'Neon Lime', color: 0x9fd83a, price: 2000 }
];

export const ACCENT_COLORS = [
  { name: 'Gold Stripe', color: 0xffc23d, price: 0 },
  { name: 'Chrome', color: 0xc8ccd6, price: 600 },
  { name: 'Black', color: 0x14121b, price: 600 },
  { name: 'Ivory', color: 0xe6dcbe, price: 800 },
  { name: 'Ice Blue', color: 0x58e0ff, price: 1000 },
  { name: 'Candy Magenta', color: 0xff3fa4, price: 1200 }
];

export const GLOWS = [
  { name: 'No glow', color: null, price: 0 },
  { name: 'Amber', color: 0xffa53d, price: 1500 },
  { name: 'Ice Blue', color: 0x58e0ff, price: 2200 },
  { name: 'Candy Purple', color: 0xb45cff, price: 2600 },
  { name: 'Blood Red', color: 0xff2a3a, price: 3000 }
];

export const CARS = [
  {
    id: 'coupe',
    name: 'Compton Coupe',
    tag: 'Street',
    style: 'coupe',
    color: 0x53257d,
    accent: 0xffc23d,
    price: 0,
    // What the trade would give for it, which is more than nothing even
    // though the shop gave it away.
    value: 6000,
    stats: { topSpeed: 47, accel: 11.5, grip: 9.5, brake: 26, handling: 1 }
  },
  {
    id: 'lowrider',
    name: 'Candy Lowrider',
    tag: 'Cruiser',
    style: 'lowrider',
    color: 0x0f7b6c,
    accent: 0xe6dcbe,
    price: 14000,
    stats: { topSpeed: 51, accel: 12.5, grip: 8.4, brake: 25, handling: 0.97 }
  },
  {
    id: 'gt',
    name: 'Buzz GT',
    tag: 'Supercar',
    style: 'gt',
    color: 0xff5a1f,
    accent: 0x14121a,
    price: 42000,
    stats: { topSpeed: 61, accel: 16, grip: 11, brake: 33, handling: 1.1 }
  },
  {
    id: 'phantom',
    name: 'Midnight Phantom',
    tag: 'Hyper',
    style: 'gt',
    color: 0x151822,
    accent: 0x39d4ff,
    price: 98000,
    stats: { topSpeed: 71, accel: 18.5, grip: 12.6, brake: 37, handling: 1.16 }
  },
  {
    id: 'big-block',
    name: 'Big Block',
    tag: 'Muscle',
    style: 'muscle',
    color: 0x8f1d1d,
    accent: 0x14121a,
    price: 118000,
    // A blower and a top end that has to be fought for: nothing in the city
    // runs with it at the top, and nothing in the city holds it in a corner.
    stats: { topSpeed: 78, accel: 20, grip: 10.2, brake: 34, handling: 0.92 }
  },
  {
    id: 'import',
    name: 'Little Tokyo',
    tag: 'Import',
    style: 'jdm',
    color: 0xe8e8ee,
    accent: 0xd11c2a,
    price: 132000,
    // Light, and it turns and grips better than anything else in the city.
    stats: { topSpeed: 62, accel: 17, grip: 14.6, brake: 36, handling: 1.32 }
  },
  {
    id: 'comet',
    name: 'Night Comet',
    tag: 'Hyper',
    style: 'hyper',
    color: 0x1b2b6b,
    accent: 0xffc23d,
    price: 240000,
    // The top end nothing else can live with.
    stats: { topSpeed: 92, accel: 22, grip: 13.2, brake: 40, handling: 1.2 }
  }
];

export const CHAPTERS = [
  {
    id: 'block-party',
    title: 'Block Party',
    place: 'Rosecrans & Alondra',
    story: [
      'Compton, California. Thursday night, and the whole block is out on the sidewalk.',
      "I'm Big Mike. Grew up on these corners, learned to drive in a '74 Cutlass with no brakes and a whole lot of faith.",
      'Tray been running his mouth all week about owning Alondra. Somebody has to take it back.'
    ],
    winLine: 'Tray handed over the keys to the block. Word about the purple coupe started moving before the smoke cleared.',
    loseLine: 'Tray got there first. He will not let you forget it either. Run it again.',
    race: {
      route: 'blocks',
      laps: 2,
      rival: 'Tray',
      reward: 3500,
      rivalStyle: 'coupe',
      rivalColor: 0x8b1f2f,
      rivalAccent: 0xffd166,
      rivalStats: { topSpeed: 45, accel: 10.5, grip: 8.5, brake: 24, handling: 0.95 }
    }
  },
  {
    id: 'crenshaw-run',
    title: 'Crenshaw Run',
    place: 'Crenshaw & Slauson',
    story: [
      'By Saturday everybody in the city knows the coupe with the gold stripes.',
      "Slim runs Crenshaw in a teal lowrider, and he don't lose on his own street.",
      'Fine. Let him bring the whole crew.'
    ],
    winLine: 'Slim pulled over on Slauson and just nodded. That is respect, in this city.',
    loseLine: 'The lowrider walked away from you on the straight. There is money to be made and parts to bolt on.',
    race: {
      route: 'crenshaw',
      laps: 2,
      rival: 'Slim',
      reward: 6000,
      rivalStyle: 'lowrider',
      rivalColor: 0x0f5f8a,
      rivalAccent: 0xd9e2ea,
      rivalStats: { topSpeed: 50, accel: 12.2, grip: 9.4, brake: 27, handling: 1 }
    }
  },
  {
    id: 'harbor-lights',
    title: 'Harbor Lights',
    place: 'Harbor Gateway',
    story: [
      'The harbor loop pays real money. Dock crews taking bets in the dark.',
      'Rico shipped a supercar in from overseas. He came to buy the city, not to race for it.',
      "That's fine. Money never learned how to take a corner."
    ],
    winLine: 'Rico sat on the hood of a car he will never drive the same way again, and asked where the shop was.',
    loseLine: 'Rico bought himself a win. He will be back, and so will you.',
    race: {
      route: 'harbor',
      laps: 3,
      rival: 'Rico',
      reward: 9000,
      rivalStyle: 'gt',
      rivalColor: 0x2b3f8a,
      rivalAccent: 0xffd166,
      rivalStats: { topSpeed: 55, accel: 13.6, grip: 10.4, brake: 30, handling: 1.05 }
    }
  },
  {
    id: 'buzz-invitational',
    title: 'The Buzz Invitational',
    place: 'The Strip',
    story: [
      'Somebody put your name on a flyer. BUZZ MOTOR SPORT INVITATIONAL, in letters two feet tall.',
      'Ash been on the circuit five years and she drives clean. No shortcuts, no excuses.',
      'Win tonight and the shop doors open for keeps.'
    ],
    winLine: 'Ash shook your hand in front of everybody and said the city finally has a real driver.',
    loseLine: 'Ash ran a perfect line and you left the door open. Run it back.',
    race: {
      route: 'strip',
      laps: 3,
      rival: 'Ash',
      reward: 15000,
      rivalStyle: 'gt',
      rivalColor: 0xd8d8e0,
      rivalAccent: 0xff5a1f,
      rivalStats: { topSpeed: 60, accel: 15.4, grip: 11.4, brake: 33, handling: 1.1 }
    }
  },
  {
    id: 'king-of-the-city',
    title: 'King of the City',
    place: 'Every block at once',
    story: [
      'Kadeem held this city for six years. Nobody outran him on Crenshaw, they say.',
      'He called you himself. No crew, no crowd, two cars on the perimeter at midnight.',
      'Everything you ever wanted is one lap away. Let it run.'
    ],
    winLine: 'Kadeem stepped out at the finish and put both hands on the roof of the coupe. The city is yours.',
    loseLine: 'Kadeem is still the king. For now.',
    race: {
      route: 'crenshaw',
      laps: 4,
      rival: 'Kadeem',
      reward: 26000,
      rivalStyle: 'gt',
      rivalColor: 0x16121c,
      rivalAccent: 0xffc23d,
      rivalStats: { topSpeed: 65, accel: 17, grip: 12.4, brake: 36, handling: 1.15 }
    }
  }
];

const emptyLevels = () => ({
  engine: 0, turbo: 0, tires: 0, brakes: 0, nitro: 0,
  super: 0, slicks: 0, gears: 0, tank: 0, bar: 0, cage: 0
});

export function freshProgress() {
  return {
    cash: 3200,
    active: 'coupe',
    cars: { coupe: emptyLevels() },
    paint: {},
    damage: {},
    impound: {},
    impoundDays: {},
    engines: {},
    kits: {},
    trims: {},
    decals: {},
    miles: {},
    beaten: {},
    series: null,
    spares: {},
    pressures: {},
    ballasts: {},
    corners: {},
    setupAt: 0,
    oneSetWeek: -1,
    oneSetDone: true,
    oneSetRuns: 0,
    sealedWeek: -1,
    sealedDone: true,
    driftBest: 0,
    burnoutBest: 0,
    jumpBest: 0,
    slalomBest: 0,
    sixtyBest: 0,
    week: 0,
    weekDone: CALENDAR.map(() => false),
    daybook: {},
    ladder: 0,
    ledger: {},
    chapter: 0,
    wins: 0,
    races: 0,
    worstWreck: 0,
    started: false
  };
}

function merge(saved) {
  const base = freshProgress();
  const state = { ...base, ...saved };
  state.cars = { ...base.cars, ...(saved && saved.cars ? saved.cars : {}) };
  for (const car of CARS) {
    if (state.cars[car.id]) state.cars[car.id] = { ...emptyLevels(), ...state.cars[car.id] };
  }
  state.paint = state.paint && typeof state.paint === 'object' ? { ...state.paint } : {};
  state.damage = state.damage && typeof state.damage === 'object' ? { ...state.damage } : {};
  state.impound = state.impound && typeof state.impound === 'object' ? { ...state.impound } : {};
  state.engines = state.engines && typeof state.engines === 'object' ? { ...state.engines } : {};
  for (const key of Object.keys(state.engines)) {
    if (!state.cars[key] || !state.cars[state.engines[key]]) delete state.engines[key];
  }
  state.kits = state.kits && typeof state.kits === 'object' ? { ...state.kits } : {};
  for (const key of Object.keys(state.kits)) {
    if (!state.cars[key] || typeof state.kits[key] !== 'object') delete state.kits[key];
  }
  state.trims = state.trims && typeof state.trims === 'object' && !Array.isArray(state.trims)
    ? { ...state.trims } : {};
  for (const key of Object.keys(state.trims)) {
    state.trims[key] = Math.max(0, Math.min(TRIM_MAX, Math.round(Number(state.trims[key]) || 0)));
  }
  state.decals = state.decals && typeof state.decals === 'object' ? { ...state.decals } : {};
  for (const key of Object.keys(state.decals)) {
    if (!state.cars[key] || typeof state.decals[key] !== 'object') delete state.decals[key];
  }
  for (const key of Object.keys(state.impound)) {
    if (!state.cars[key]) delete state.impound[key];
  }
  state.impoundDays = state.impoundDays && typeof state.impoundDays === 'object'
    ? { ...state.impoundDays } : {};
  for (const key of Object.keys(state.impoundDays)) {
    if (!state.impound[key]) delete state.impoundDays[key];
  }
  if (state.impound[state.active]) {
    const free = Object.keys(state.cars).find((key) => !state.impound[key]);
    if (free) state.active = free;
  }
  if (!state.cars[state.active]) state.active = 'coupe';
  state.chapter = Math.max(0, Math.min(CHAPTERS.length, Number(state.chapter) || 0));
  state.races = Math.max(0, Number(state.races) || 0);
  state.worstWreck = Math.max(0, Math.min(1, Number(state.worstWreck) || 0));
  state.beaten = state.beaten && typeof state.beaten === 'object' ? { ...state.beaten } : {};
  state.spares = state.spares && typeof state.spares === 'object' ? { ...state.spares } : {};
  state.pressures = state.pressures && typeof state.pressures === 'object'
    && !Array.isArray(state.pressures) ? { ...state.pressures } : {};
  for (const key of Object.keys(state.pressures)) {
    if (!TYRE_PRESSURES.some((option) => option.key === state.pressures[key])) {
      delete state.pressures[key];
    }
  }
  state.setupAt = Number(state.setupAt) || 0;
  state.ballasts = state.ballasts && typeof state.ballasts === 'object'
    && !Array.isArray(state.ballasts) ? { ...state.ballasts } : {};
  for (const key of Object.keys(state.ballasts)) {
    state.ballasts[key] = Math.max(0, Math.min(BALLAST_MAX,
      Math.round(Number(state.ballasts[key]) || 0)));
  }
  state.corners = state.corners && typeof state.corners === 'object'
    && !Array.isArray(state.corners) ? { ...state.corners } : {};
  for (const key of Object.keys(state.corners)) {
    state.corners[key] = Math.max(0, Math.min(CORNER_MAX,
      Math.round(Number(state.corners[key]) || 0)));
  }
  state.oneSetWeek = Number(state.oneSetWeek) || -1;
  state.oneSetDone = !!state.oneSetDone;
  state.oneSetRuns = Math.max(0, Number(state.oneSetRuns) || 0);
  state.sealedWeek = Number(state.sealedWeek) || -1;
  state.sealedDone = !!state.sealedDone;
  state.driftBest = Number(state.driftBest) || 0;
  state.burnoutBest = Number(state.burnoutBest) || 0;
  state.jumpBest = Number(state.jumpBest) || 0;
  state.slalomBest = Number(state.slalomBest) || 0;
  state.sixtyBest = Number(state.sixtyBest) || 0;
  state.week = Number(state.week) || 0;
  if (!Array.isArray(state.weekDone) || state.weekDone.length !== CALENDAR.length) {
    state.weekDone = CALENDAR.map(() => false);
  }
  state.daybook = state.daybook && typeof state.daybook === 'object'
    && !Array.isArray(state.daybook) ? { ...state.daybook } : {};
  state.ladder = Math.max(0, Math.min(LADDER.length, Number(state.ladder) || 0));
  state.custom = cleanCustom(state.custom);
  state.customLast = state.customLast ? cleanCustom(state.customLast) : null;
  state.miles = state.miles && typeof state.miles === 'object' ? { ...state.miles } : {};
  for (const key of Object.keys(state.miles)) {
    if (!state.cars[key]) {
      delete state.miles[key];
      continue;
    }
    state.miles[key] = cleanMiles(state.miles[key]);
  }
  state.view = CAMERA_VIEWS.includes(state.view) ? state.view : 'chase';
  state.ledger = state.ledger && typeof state.ledger === 'object'
    && !Array.isArray(state.ledger) ? { ...state.ledger } : {};
  // A save from before the board existed still knows who has been beaten: it
  // is everybody the career has already moved past.
  for (let i = 0; i < state.chapter; i += 1) state.beaten[CHAPTERS[i].id] = true;
  state.cash = Math.max(0, Number(state.cash) || 0);
  return state;
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return merge(JSON.parse(raw));
  } catch (error) {
    // A save that will not parse is a save that starts over, never a crash.
  }
  return freshProgress();
}

export function saveProgress(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (error) {
    // Private browsing refuses storage; the run still plays, it just forgets.
  }
}

let cached = null;

export function currentProgress() {
  if (!cached) cached = loadProgress();
  return cached;
}

export function resetProgress() {
  cached = freshProgress();
  saveProgress(cached);
  clearLaps();
  return cached;
}

export function chapterAt(index) {
  return CHAPTERS[index] ?? null;
}

const SLIP = 'slip-';

/// The car a rival races in. It is theirs until it is won off them on a pink
/// slip, and then it is painted and tuned the way they had it.
export function slipCar(id) {
  if (typeof id !== 'string' || !id.startsWith(SLIP)) return null;

  const chapter = CHAPTERS.find((entry) => entry.id === id.slice(SLIP.length));
  if (!chapter) return null;

  return {
    id,
    name: `${chapter.race.rival}'s car`,
    tag: 'Pink slip',
    style: chapter.race.rivalStyle ?? 'coupe',
    color: chapter.race.rivalColor ?? 0x8b1f2f,
    accent: chapter.race.rivalAccent ?? 0xffd166,
    price: 0,
    // A car won on a pink slip is worth about what the story paid for the run.
    value: Math.round(chapter.race.reward * 2.6),
    stats: chapter.race.rivalStats
  };
}

export function pinkSlipId(chapter) {
  return `${SLIP}${chapter.id}`;
}

/// A beaten rival still has their car on the line until somebody takes it.
export function pinkSlipOnOffer(state, chapter) {
  return !state.cars[pinkSlipId(chapter)];
}

export function winPinkSlip(state, chapterId) {
  const id = `${SLIP}${chapterId}`;
  if (state.cars[id]) return false;

  state.cars[id] = emptyLevels();
  saveProgress(state);
  return true;
}

/// Everything in the garage: the cars in the shop, and every car won off a
/// rival once it has been won.
export function garageCars(state) {
  const cars = CARS.slice();

  for (const chapter of CHAPTERS) {
    const id = pinkSlipId(chapter);
    if (state.cars[id]) cars.push(slipCar(id));
  }

  return cars;
}

export function getCar(id) {
  return CARS.find((car) => car.id === id) ?? slipCar(id) ?? CARS[0];
}

export function activeCar(state) {
  return getCar(state.active);
}

export function levelsFor(state, id) {
  return state.cars[id] ?? emptyLevels();
}

/// The motor in a car: null for its own, or the car another one came out of.
export function engineFor(state, id) {
  const donor = state.engines ? state.engines[id] : null;
  if (!donor || donor === id || !state.cars[donor]) return null;
  return donor;
}

/// What it costs to drop a motor in. Fitting a car's own motor back is a
/// refit and costs a little; a motor out of another car costs what it is worth.
export function swapCost(state, id, motorId) {
  if (motorId === id) return 800;

  const motor = getCar(motorId);
  return Math.round((motor.stats.topSpeed * 260 + motor.stats.accel * 220) / 50) * 50;
}

export function swapEngine(state, id, motorId) {
  if (!state.cars[id]) return false;
  if (motorId !== id && !state.cars[motorId]) return false;

  // A motor is a part of the car: it waits until the engines are not sealed.
  if (partsSealed(state)) return false;

  const cost = swapCost(state, id, motorId);
  if (state.cash < cost) return false;

  state.cash -= cost;
  recordMoney(state, 'parts', cost);
  if (!state.engines) state.engines = {};

  if (motorId === id) delete state.engines[id];
  else state.engines[id] = motorId;

  saveProgress(state);
  return true;
}

// ---- the tyre pressures --------------------------------------------------
//
// The rear set is set soft, stock or hard in the garage and kept with the car: a
// soft set hooks the car up off the line but rolls slower down the strip, and a
// hard one does the opposite. What it is set at is read on the tyre readout in
// the gauge beside the pyrometer.

export const TYRE_PRESSURES = [
  { key: 'soft', name: 'Soft', detail: 'Hooks up off the line, rolls slower' },
  { key: 'stock', name: 'Stock', detail: 'As it came out of the shop' },
  { key: 'hard', name: 'Hard', detail: 'Rolls quicker, spins off the line' }
];

/// What the rear set is set at: soft, stock or hard.
export function pressureFor(state, id) {
  const saved = state.pressures ? state.pressures[id] : null;
  return TYRE_PRESSURES.some((option) => option.key === saved) ? saved : 'stock';
}

/// The rear set is set soft, stock or hard in the garage, and kept with the car
/// in the save.
export function setPressure(state, id, key) {
  if (!TYRE_PRESSURES.some((option) => option.key === key)) return false;
  if (!state.cars[id]) return false;
  if (pressureFor(state, id) === key) return false;

  if (!state.pressures) state.pressures = {};
  if (key === 'stock') delete state.pressures[id];
  else state.pressures[id] = key;

  touchSetup(state);
  saveProgress(state);
  return true;
}

// ---- the set-up card in the garage ---------------------------------------
//
// What the car is set up with on one card: what it comes to on the scales, how
// far it has been stripped out, the cage it carries, the pressures its rear set is
// set at and the parts fitted. It is written again as the car is worked.

/// The card is written again whenever the car is worked in the garage: a part
/// bought, weight taken out or ballasted, or the pressures set.
function touchSetup(state) {
  state.setupAt = Date.now();
}

/// Everything the set-up card reads off the car being driven, and when it was last
/// written.
export function setupSheet(state) {
  const car = activeCar(state);
  const id = car.id;
  const levels = levelsFor(state, id);
  const weight = carWeight(state, id);
  const trim = trimFor(state, id);

  return {
    car,
    plate: decalsFor(state, id).plate,
    weight,
    // What the class allows on the scales at the strip, how far the car comes to
    // over it or under it, and what a strip-out would take off a step at a time
    // and what is still to come out of it.
    class: {
      limit: CLASS_WEIGHT,
      over: weight - CLASS_WEIGHT,
      step: TRIM_STEP,
      left: (TRIM_MAX - trim) * TRIM_STEP
    },
    corners: { level: cornersFor(state, id), max: CORNER_MAX },
    trim: { level: trim, max: TRIM_MAX },
    cage: { level: levels.cage ?? 0, max: MAX_LEVEL },
    pressure: pressureFor(state, id),
    parts: UPGRADES.map((upgrade) => ({
      name: upgrade.name,
      detail: upgrade.detail,
      level: levels[upgrade.key] ?? 0,
      max: MAX_LEVEL
    })),
    written: Number(state.setupAt) || 0
  };
}

/// The numbers the car actually drives with: the base figures scaled by every
/// part bolted on, and by the dents still in the panels. The top end and the
/// pull come from the motor in it, which may have come out of another car,
/// and the grip and the brakes stay the car's own.
export function carStats(state, id) {
  const car = getCar(id);
  const levels = levelsFor(state, id);
  const damage = damageFor(state, id);

  const motorId = engineFor(state, id) ?? id;
  const motor = getCar(motorId);
  const motorLevels = levelsFor(state, motorId);

  const engine = motorLevels.engine ?? 0;
  const turbo = motorLevels.turbo ?? 0;
  const blower = motorLevels.super ?? 0;

  const tyres = levels.tires ?? 0;
  const brakes = levels.brakes ?? 0;
  const nitro = levels.nitro ?? 0;
  const slicks = levels.slicks ?? 0;
  const tank = levels.tank ?? 0;

  // The wheelie bar on the back: it holds the nose down off the line, so the
  // front wheels come up lower and the car does not come down on its bumper.
  const bar = levels.bar ?? 0;

  // The gearbox in it: the car's own, short gears that put the pull down on
  // the line and take the top end away for it.
  const gears = levels.gears ?? 0;

  // The roll cage in it: the bars tie the car down harder, so it turns and
  // launches better and comes out heavier on the scales for them.
  const cage = levels.cage ?? 0;

  // The body kit on it: the lip and the skirts hold the car down, and the
  // wing and the rims give it a little more top end.
  const kit = kitNumbers(state, id);

  // The tyre pressures on the rear set: a soft set hooks up off the line and a
  // hard one rolls quicker down the strip, so the top end and the pull trade.
  const pressure = pressureFor(state, id);
  const soft = pressure === 'soft' ? 1 : 0;
  const hard = pressure === 'hard' ? 1 : 0;

  return {
    topSpeed: motor.stats.topSpeed
      * (1 + 0.055 * engine)
      * (1 - 0.02 * blower)
      * (1 - 0.035 * gears)
      * (1 - damage * 0.18)
      * (1 + kit.topSpeed)
      * (1 + 0.015 * hard - 0.02 * soft),
    accel: motor.stats.accel
      * (1 + 0.085 * turbo)
      * (1 + 0.11 * blower)
      * (1 + 0.1 * gears)
      * (1 + 0.05 * soft - 0.03 * hard),
    grip: car.stats.grip * (1 + 0.075 * tyres) * (1 + 0.02 * cage)
      * (1 - damage * 0.22) * (1 + kit.grip),
    // Slicks are grip the road only gives back while it is dry: the car takes
    // this off the total once the rain is on it.
    slickGrip: car.stats.grip * 0.13 * slicks * (1 + kit.grip),
    brake: car.stats.brake * (1 + 0.09 * brakes),
    handling: car.stats.handling * (1 + 0.03 * tyres) * (1 + 0.025 * cage),
    nitroTime: 2 + 0.5 * nitro,
    // The tank the car takes: a longer range on the same fill, and a gauge
    // that empties more slowly for it.
    tank: 1 + 0.18 * tank,
    // The wheelie bar on the back, a level at a time: each one holds the nose
    // down harder off the line.
    wheelieBar: bar
  };
}

// ---- the scales at the strip ----------------------------------------------
//
// The car and the driver are weighed on the scales beside the start line before a
// run, and what they come to is what the pass is set up on: a lighter car is
// quicker off the line, and a heavier one puts its drive down better. The garage
// strips weight out of a car a little at a time, and what comes out of it is paid
// for there.

// The shell and running gear of a car, the driver in the seat, and the weight a
// step of the strip-out takes out of it, or a level of the roll cage puts back.
const SHELL_WEIGHT = 780;
const DRIVER_WEIGHT = 78;
const CAGE_WEIGHT = 34;
export const TRIM_STEP = 50;
export const TRIM_MAX = 3;
const TRIM_COST = 700;
const TRIM_RISE = 250;

// The ballast box in the boot: a step of weight bolted back into a car, and what
// one of them costs. A heavier car puts its drive down better off the line and
// comes away slower for it.
export const BALLAST_MAX = 3;
export const BALLAST_STEP = 40;
const BALLAST_COST = 450;
const BALLAST_RISE = 150;

// The corner weights in the garage: the car is set square on its pads a step at
// a time, so it leaves the line straight rather than pulling to one side, and
// the scales beside the strip read what is on each of the four corners. What is
// still on the diagonals of a car that has not been squared at all is set here
// in kg, and it comes off a step at a time.
export const CORNER_MAX = 3;
const CORNER_COST = 800;
const CORNER_RISE = 350;
const CORNER_OFF = 44;

// What the class allows a car to come to on the scales at the strip: a car over
// it is not let on the strip on a race night until it has been stripped out.
export const CLASS_WEIGHT = 1900;

/// How far a car has been stripped out: no weight taken out of it, or a step at
/// a time up to the top.
export function trimFor(state, id) {
  const trim = state.trims ? Number(state.trims[id]) : 0;
  if (!Number.isFinite(trim)) return 0;
  return Math.max(0, Math.min(TRIM_MAX, Math.round(trim)));
}

/// What the car and the driver come to on the scales, with whatever has been
/// taken out of the car in the garage, the cage that has been bolted in and the
/// weight the ballast box has put back in.
export function carWeight(state, id) {
  const car = getCar(id);
  const cage = levelsFor(state, id).cage ?? 0;
  const build = SHELL_WEIGHT
    + car.stats.topSpeed * 7
    + car.stats.grip * 12
    + DRIVER_WEIGHT
    + cage * CAGE_WEIGHT
    + ballastFor(state, id) * BALLAST_STEP;

  return Math.round(build - trimFor(state, id) * TRIM_STEP);
}

/// What the next step of the strip-out comes to: a little money for the weight
/// it takes out, and nothing once there is nothing left to take out.
export function trimCost(state, id) {
  const trim = trimFor(state, id);
  if (trim >= TRIM_MAX) return 0;

  return TRIM_COST + trim * TRIM_RISE;
}

/// A step of the strip-out is done in the garage, and the car goes back on the
/// scales lighter for it. Returns whether there was anything left to take out.
export function stripOut(state, id) {
  const trim = trimFor(state, id);
  if (trim >= TRIM_MAX) return false;
  if (!state.cars[id]) return false;

  const cost = trimCost(state, id);
  if (state.cash < cost) return false;

  state.cash -= cost;
  recordMoney(state, 'parts', cost);

  if (!state.trims) state.trims = {};
  state.trims[id] = trim + 1;

  // The set-up card is written again with the weight out of the car.
  touchSetup(state);
  saveProgress(state);
  return true;
}

/// How much weight has been bolted back into a car: none, or a step at a time up
/// to the top.
export function ballastFor(state, id) {
  const level = state.ballasts ? Number(state.ballasts[id]) : 0;
  if (!Number.isFinite(level)) return 0;
  return Math.max(0, Math.min(BALLAST_MAX, Math.round(level)));
}

/// What the next step of the ballast comes to: a little money for the weight it
/// puts back into the car, and 0 once there is nothing left to bolt in.
export function ballastCost(state, id) {
  const level = ballastFor(state, id);
  if (level >= BALLAST_MAX) return 0;

  return BALLAST_COST + level * BALLAST_RISE;
}

/// A step of the ballast is bolted into the car in the garage, and it comes out
/// heavier on the scales for it: the opposite of a strip-out, so a car can be set
/// up heavy or light. Returns whether there was anything left to put back in.
export function addBallast(state, id) {
  const level = ballastFor(state, id);
  if (level >= BALLAST_MAX) return false;
  if (!state.cars[id]) return false;

  const cost = ballastCost(state, id);
  if (state.cash < cost) return false;

  state.cash -= cost;
  recordMoney(state, 'parts', cost);

  if (!state.ballasts) state.ballasts = {};
  state.ballasts[id] = level + 1;

  touchSetup(state);
  saveProgress(state);
  return true;
}

// ---- the corner weights in the garage --------------------------------------
//
// A car that has never been on the corner scales sits out of square: it leaves
// the line pulling to one side instead of straight, and the plates under its four
// pads read heavy on one diagonal. A step at a time sets it square on the pads,
// and the scales beside the strip read what is on each corner of it.

/// How far a car has been set square on its pads: not at all, or a step at a
/// time up to the top.
export function cornersFor(state, id) {
  const level = state.corners ? Number(state.corners[id]) : 0;
  if (!Number.isFinite(level)) return 0;
  return Math.max(0, Math.min(CORNER_MAX, Math.round(level)));
}

/// What the next step of the corner weights comes to: a little money for setting
/// the car square, and nothing once it is square on its pads.
export function cornerCost(state, id) {
  const level = cornersFor(state, id);
  if (level >= CORNER_MAX) return 0;

  return CORNER_COST + level * CORNER_RISE;
}

/// How far a car is still out of square, in kg across the diagonals: what the
/// corner weights have not taken out of it yet, and nothing once they are set.
export function cornerPull(state, id) {
  const left = CORNER_MAX - cornersFor(state, id);
  return Math.round((CORNER_OFF * left) / CORNER_MAX);
}

/// What is on each corner of the car on the scales: the weight of the shell and
/// the driver split across the four pads, with the front right and the rear left
/// sitting heavy for however far the car is still out of square.
export function cornerWeights(state, id) {
  const total = carWeight(state, id);
  const off = cornerPull(state, id);
  const base = total / 4;

  return {
    total,
    off,
    fl: Math.round(base - off / 2),
    fr: Math.round(base + off / 2),
    rl: Math.round(base + off / 2),
    rr: Math.round(base - off / 2)
  };
}

/// A step of the corner weights is done in the garage, and the car is a little
/// squarer on its pads for it. Returns whether there was anything left to set.
export function setCorners(state, id) {
  const level = cornersFor(state, id);
  if (level >= CORNER_MAX) return false;
  if (!state.cars[id]) return false;

  const cost = cornerCost(state, id);
  if (state.cash < cost) return false;

  state.cash -= cost;
  recordMoney(state, 'parts', cost);

  if (!state.corners) state.corners = {};
  state.corners[id] = level + 1;

  // The set-up card is written again with the car squarer on its pads.
  touchSetup(state);
  saveProgress(state);
  return true;
}

export function upgradeCost(car, key, level) {
  const info = UPGRADES.find((upgrade) => upgrade.key === key);
  if (!info) return 0;
  const tier = 1 + car.price / 40000;
  return Math.round((info.baseCost * (level + 1) * tier) / 50) * 50;
}

export function buyUpgrade(state, key) {
  // Nothing is fitted to a car on the night the engines are sealed: a part
  // bought then waits until the next one.
  if (partsSealed(state)) return false;

  const car = activeCar(state);
  if (!state.cars[car.id]) state.cars[car.id] = emptyLevels();
  const levels = state.cars[car.id];
  const level = levels[key] ?? 0;
  if (level >= MAX_LEVEL) return false;
  const cost = upgradeCost(car, key, level);
  if (state.cash < cost) return false;
  state.cash -= cost;
  recordMoney(state, 'parts', cost);
  levels[key] = level + 1;

  // The set-up card is written again with the part fitted to the car.
  touchSetup(state);
  saveProgress(state);
  return true;
}

export function buyCar(state, id) {
  const car = getCar(id);
  if (!car || state.cars[id] || state.cash < car.price) return false;
  state.cash -= car.price;
  state.cars[id] = emptyLevels();
  state.active = id;
  saveProgress(state);
  return true;
}

export function selectCar(state, id) {
  if (!state.cars[id]) return false;
  // A car in the yard cannot be driven until it has been paid out.
  if (isImpounded(state, id)) return false;
  state.active = id;
  saveProgress(state);
  return true;
}

/// What the car wears now: whatever the paint bay last put on it, and the
/// colour it came out of the factory with if nothing has been changed.
export function paintFor(state, id) {
  const car = getCar(id);
  const saved = (state.paint && state.paint[id]) || {};
  return {
    color: typeof saved.color === 'number' ? saved.color : car.color,
    accent: typeof saved.accent === 'number' ? saved.accent : car.accent,
    glow: typeof saved.glow === 'number' ? saved.glow : null
  };
}

/// A paint job is charged when the colour changes; picking the one the car
/// already wears is free.
export function setPaint(state, key, value, price = 0) {
  const car = activeCar(state);
  const current = paintFor(state, state.active);
  if (current[key] === value) return true;
  if (state.cash < price) return false;

  state.cash -= price;
  recordMoney(state, 'paint', price);
  if (!state.paint) state.paint = {};
  state.paint[car.id] = { ...current, [key]: value };
  saveProgress(state);
  return true;
}

// ---- the body kit --------------------------------------------------------
//
// Panels bolted onto a car once and kept with it: a lip under the nose, a
// skirt down each door, a wing over the back and a set of wide rims in the
// arches. The lip and the skirts hold the car down and the wing and the rims
// give it a little top end, so a kitted car writes a taller curve on the dyno
// and shows for it on the road.

export const KITS = [
  { key: 'lip', name: 'Front lip', detail: 'A lower nose', price: 2200, grip: 0.03, topSpeed: 0 },
  { key: 'skirts', name: 'Side skirts', detail: 'Down the doors', price: 1800, grip: 0.03, topSpeed: 0 },
  { key: 'wing', name: 'Rear wing', detail: 'Over the back', price: 3200, grip: 0.02, topSpeed: 0.02 },
  { key: 'rims', name: 'Wide rims', detail: 'In the arches', price: 2800, grip: 0.02, topSpeed: 0.01 }
];

/// Which parts of the kit are on a car.
export function kitFor(state, id) {
  const saved = state.kits ? state.kits[id] : null;
  const kit = {};

  for (const part of KITS) kit[part.key] = !!(saved && saved[part.key]);
  return kit;
}

/// What the kit is worth on the dyno and on the road.
function kitNumbers(state, id) {
  const kit = kitFor(state, id);
  let grip = 0;
  let topSpeed = 0;

  for (const part of KITS) {
    if (!kit[part.key]) continue;
    grip += part.grip;
    topSpeed += part.topSpeed;
  }

  return { grip, topSpeed };
}

/// A part of the kit is fitted to the car being driven. It is bought once and
/// stays on that car.
export function buyKit(state, key) {
  const part = KITS.find((entry) => entry.key === key);
  if (!part) return false;

  // A part waits until the next night while the engines are sealed.
  if (partsSealed(state)) return false;

  const car = activeCar(state);
  const kit = kitFor(state, car.id);
  if (kit[key]) return false;
  if (state.cash < part.price) return false;

  state.cash -= part.price;
  recordMoney(state, 'parts', part.price);

  if (!state.kits) state.kits = {};
  state.kits[car.id] = { ...kit, [key]: true };
  saveProgress(state);
  return true;
}

// ---- the decal bay -------------------------------------------------------
//
// The plate on the back of the car, the line written across the bottom of the
// windscreen, and the colour they are painted in. Each is charged once for a
// car and kept with it, so the plate is on the car out in the city.

export const PLATE_LENGTH = 7;
export const LINE_LENGTH = 16;

export const DECAL_PLATE_PRICE = 800;
export const DECAL_LINE_PRICE = 600;

export const DECAL_COLORS = [
  { name: 'Ivory', color: 0xf2eee6, price: 0 },
  { name: 'Gold', color: 0xffc23d, price: 400 },
  { name: 'Ice Blue', color: 0x58e0ff, price: 600 },
  { name: 'Blood Red', color: 0xd11c2a, price: 600 },
  { name: 'Candy Magenta', color: 0xff3fa4, price: 800 }
];

/// Plates that are ready to go on, for the ones who do not want to spell one.
export const PLATE_PRESETS = ['COMPTON', 'BUZZ 77', 'SLAB 1', 'KADEEM', 'CRENSHW'];

const plateText = (value) => String(value ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, PLATE_LENGTH);

/// What the car carries now: the plate on the back, the line across the
/// windscreen and the colour they are painted in.
export function decalsFor(state, id) {
  const car = getCar(id);
  const saved = state.decals ? state.decals[id] : null;
  const factory = plateText(car.name) || 'BUZZ';

  return {
    plate: saved && typeof saved.plate === 'string' ? plateText(saved.plate) : factory,
    line: saved && typeof saved.line === 'string' ? saved.line.slice(0, LINE_LENGTH) : '',
    color: saved && typeof saved.color === 'number' ? saved.color : DECAL_COLORS[0].color
  };
}

/// What changing them would cost: the plate and the line are charged once
/// each, and the colour at what the swatch is worth. Picking what the car
/// already carries is free.
export function decalCost(state, id, next) {
  const now = decalsFor(state, id);
  let cost = 0;

  if (plateText(next.plate) !== now.plate) cost += DECAL_PLATE_PRICE;
  if (String(next.line ?? '').slice(0, LINE_LENGTH) !== now.line) cost += DECAL_LINE_PRICE;

  if (typeof next.color === 'number' && next.color !== now.color) {
    const swatch = DECAL_COLORS.find((entry) => entry.color === next.color);
    cost += swatch ? swatch.price : 0;
  }

  return cost;
}

/// The decals are painted on the car. Returns whether the money was there.
export function buyDecals(state, id, next) {
  const cost = decalCost(state, id, next);
  if (state.cash < cost) return false;

  if (cost > 0) {
    state.cash -= cost;
    recordMoney(state, 'paint', cost);
  }

  const now = decalsFor(state, id);

  if (!state.decals) state.decals = {};
  state.decals[id] = {
    plate: plateText(next.plate),
    line: String(next.line ?? '').slice(0, LINE_LENGTH),
    color: typeof next.color === 'number' ? next.color : now.color
  };

  saveProgress(state);
  return true;
}


// The best lap on every route is kept in its own save, apart from the career:
// one lap is a few hundred samples, and writing that out every time a drift
// pays would cost the frame it happens on.
const LAPS_KEY = 'buzz-motor-sport.laps.v1';

let lapCache = null;

function laps() {
  if (lapCache) return lapCache;

  try {
    const raw = localStorage.getItem(LAPS_KEY);
    lapCache = raw ? JSON.parse(raw) : {};
  } catch (error) {
    lapCache = {};
  }

  if (!lapCache || typeof lapCache !== 'object') lapCache = {};
  return lapCache;
}

/// The best lap on a route: { time, path }, or null when it has never been
/// run. The path is a flat list of [time, x, z, heading] samples.
export function bestLap(routeId) {
  const entry = laps()[routeId];
  if (!entry || typeof entry.time !== 'number' || !Array.isArray(entry.path)) return null;
  return entry;
}

/// True when this lap is the new best on the route.
export function recordLap(routeId, time, path) {
  const all = laps();
  const current = all[routeId];
  if (current && current.time <= time) return false;

  all[routeId] = { time, path };

  try {
    localStorage.setItem(LAPS_KEY, JSON.stringify(all));
  } catch (error) {
    // A record that will not fit is a record nobody keeps, not a crash.
  }

  return true;
}

export function clearLaps() {
  lapCache = {};
  try {
    localStorage.removeItem(LAPS_KEY);
  } catch (error) {
    // Nothing stored is already the state that was wanted.
  }
}


/// A rival goes on the board the night they are beaten.
export function markBeaten(state, chapterId) {
  if (!state.beaten) state.beaten = {};
  state.beaten[chapterId] = true;
}

/// Every rival the player has put away, in the order the story met them.
export function beatenRivals(state) {
  return CHAPTERS.filter((chapter) => state.beaten && state.beaten[chapter.id]);
}

/// The three stakes a rematch can be run for. The smallest already pays more
/// than the story race did, which is what makes a tuned car worth the money.
export function stakesFor(chapter) {
  const reward = chapter.race.reward;
  return [1.5, 3, 5].map((multiplier) => ({
    value: Math.round((reward * multiplier) / 250) * 250
  }));
}


// ---- panel damage ---------------------------------------------------------

/// How bent a car is, from 0 (straight) to 1 (wrecked).
export function damageFor(state, id) {
  const value = state.damage ? state.damage[id] : 0;
  if (typeof value !== 'number') return 0;
  return Math.max(0, Math.min(1, value));
}

/// A hit goes into the panels. Returns what the car is left at.
export function addDamage(state, id, amount) {
  const next = Math.min(1, damageFor(state, id) + amount);
  if (!state.damage) state.damage = {};
  state.damage[id] = next;

  // The driver card remembers the worst wreck walked away from.
  state.worstWreck = Math.max(Number(state.worstWreck) || 0, next);

  saveProgress(state);
  return next;
}

/// A few scuffs are cheap to hammer out and a wrecked car is not, and a
/// supercar costs more to put right than a coupe.
export function repairCost(state, id) {
  const damage = damageFor(state, id);
  if (damage <= 0) return 0;

  const car = getCar(id);
  const tier = 1 + car.price / 40000;
  return Math.round(((400 + damage * 7600) * tier) / 50) * 50;
}

export function repairCar(state, id) {
  const cost = repairCost(state, id);
  if (cost <= 0 || state.cash < cost) return false;

  state.cash -= cost;
  recordMoney(state, 'repairs', cost);
  if (!state.damage) state.damage = {};
  state.damage[id] = 0;
  saveProgress(state);
  return true;
}


// ---- the strip championship ----------------------------------------------

/// Five rounds over the four routes, two rivals on the line in each one.
export const SERIES_ROUNDS = [
  { route: 'blocks', laps: 2, rivals: ['Tray', 'Slim'] },
  { route: 'crenshaw', laps: 2, rivals: ['Slim', 'Rico'] },
  { route: 'harbor', laps: 2, rivals: ['Rico', 'Ash'] },
  { route: 'strip', laps: 2, rivals: ['Ash', 'Kadeem'] },
  { route: 'crenshaw', laps: 3, rivals: ['Kadeem', 'Tray'] }
];

export const SERIES_POINTS = [10, 6, 3];
export const SERIES_PURSE = 75000;

const PLAYER = 'Big Mike';

/// Who is on the grid and what they have: the player and every rival, in the
/// order they stand, best first.
export function seriesStandings(state) {
  const points = (state.series && state.series.points) || {};
  const names = [PLAYER, ...CHAPTERS.map((chapter) => chapter.race.rival)];

  return names
    .map((name) => ({
      name,
      points: typeof points[name] === 'number' ? points[name] : 0,
      isPlayer: name === PLAYER
    }))
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (a.isPlayer) return -1;
      if (b.isPlayer) return 1;
      return a.name.localeCompare(b.name);
    });
}

export function enterSeries(state) {
  const points = { [PLAYER]: 0 };
  for (const chapter of CHAPTERS) points[chapter.race.rival] = 0;

  state.series = { active: true, round: 0, points, finished: false, won: false };
  saveProgress(state);
}

/// The round to run now, with the rivals it brings to the line.
export function seriesRound(state) {
  const series = state.series;
  if (!series || !series.active) return null;

  const round = SERIES_ROUNDS[series.round];
  if (!round) return null;

  const rivals = round.rivals
    .map((name) => {
      const chapter = CHAPTERS.find((entry) => entry.race.rival === name);
      return chapter ? chapter.race : null;
    })
    .filter(Boolean);

  return { index: series.round, route: round.route, laps: round.laps, rivals };
}

/// Points for the round, and the purse when this was the last one.
export function recordSeriesRound(state, place, rivalsInOrder) {
  const series = state.series;
  if (!series || !series.active) {
    return { place, points: 0, finished: false, won: false, purse: 0 };
  }

  const points = series.points || {};
  const awarded = SERIES_POINTS[place - 1] ?? 0;
  points[PLAYER] = (points[PLAYER] ?? 0) + awarded;

  // The two rivals take the places the player did not.
  const otherPlaces = [1, 2, 3].filter((value) => value !== place);
  rivalsInOrder.forEach((name, index) => {
    const rivalPlace = otherPlaces[index] ?? 3;
    points[name] = (points[name] ?? 0) + (SERIES_POINTS[rivalPlace - 1] ?? 0);
  });

  series.points = points;
  series.round = Math.min(SERIES_ROUNDS.length, series.round + 1);

  let purse = 0;
  if (series.round >= SERIES_ROUNDS.length) {
    series.active = false;
    series.finished = true;

    const mine = points[PLAYER] ?? 0;
    const theirs = CHAPTERS.map((chapter) => points[chapter.race.rival] ?? 0);
    series.won = mine > 0 && theirs.every((value) => value <= mine);

    if (series.won) {
      purse = SERIES_PURSE;
      state.cash += purse;
    }
  }

  saveProgress(state);
  return { place, points: awarded, finished: series.finished, won: series.won, purse };
}


// ---- the drift lot -------------------------------------------------------

/// The best run ever scored on the drift lot.
export function driftBest(state) {
  return typeof state.driftBest === 'number' ? state.driftBest : 0;
}

export function setDriftBest(state, value) {
  state.driftBest = Math.max(driftBest(state), Math.round(value));
  saveProgress(state);
}

/// The best burnout ever made in the box on the drift lot.
export function burnoutBest(state) {
  return typeof state.burnoutBest === 'number' ? state.burnoutBest : 0;
}

export function setBurnoutBest(state, value) {
  state.burnoutBest = Math.max(burnoutBest(state), Math.round(value));
  saveProgress(state);
}


// ---- the impound ---------------------------------------------------------
//
// A car taken off the player sits in the yard until the release fee is paid,
// and a race run is a day. A car left past its release date goes up on the
// block: it comes down a little every day nobody buys it, and then it is gone
// for good.

// Days in the yard before the car goes up on the block, and days on the block
// before whoever wants it has left it too late.
export const BLOCK_AFTER = 3;
export const BLOCK_DAYS = 3;

// What the block opens at, per day of it, and the floor it will not go under.
const AUCTION_OPEN = 0.75;
const AUCTION_DROP = 0.2;
const AUCTION_FLOOR = 0.25;

export function impoundFee(state, id) {
  const held = state.impound ? state.impound[id] : undefined;
  return typeof held === 'number' ? held : 0;
}

export function isImpounded(state, id) {
  return impoundFee(state, id) > 0;
}

/// How many days the car has been sitting in the yard.
export function impoundDays(state, id) {
  const days = state.impoundDays ? state.impoundDays[id] : undefined;
  return typeof days === 'number' ? days : 0;
}

/// How many days it has been on the block.
export function blockDays(state, id) {
  return Math.max(0, impoundDays(state, id) - BLOCK_AFTER);
}

/// True once the car is past its release date and up on the block.
export function onBlock(state, id) {
  return isImpounded(state, id) && impoundDays(state, id) >= BLOCK_AFTER;
}

/// What the car is down to on the block: it opens under the release fee and
/// comes down a fifth of it a day, to the floor.
export function auctionPrice(state, id) {
  if (!onBlock(state, id)) return 0;

  const fee = impoundFee(state, id);
  const share = Math.max(AUCTION_FLOOR, AUCTION_OPEN - AUCTION_DROP * blockDays(state, id));
  return Math.max(100, Math.round((fee * share) / 100) * 100);
}

/// The police take the car off the player. Returns the release fee, or 0 when
/// there is nothing else in the garage to drive, because with only one car the
/// player would be left on foot with no way to earn the fee.
export function impoundCar(state, id) {
  const others = Object.keys(state.cars).filter(
    (key) => key !== id && !(state.impound && state.impound[key])
  );
  if (others.length === 0) return 0;

  const car = getCar(id);
  const fee = Math.round(
    ((car.price * 0.06 + 2000) * (1 + damageFor(state, id))) / 100
  ) * 100;

  if (!state.impound) state.impound = {};
  if (!state.impoundDays || typeof state.impoundDays !== 'object') state.impoundDays = {};
  state.impound[id] = fee;
  state.impoundDays[id] = 0;

  // Something else out of the shop is what gets driven.
  state.active = others[0];
  saveProgress(state);

  return fee;
}

export function releaseCar(state, id) {
  const fee = impoundFee(state, id);
  if (fee <= 0 || state.cash < fee) return false;

  state.cash -= fee;
  recordMoney(state, 'auction', fee);
  delete state.impound[id];
  if (state.impoundDays) delete state.impoundDays[id];
  saveProgress(state);
  return true;
}

/// Every car sitting in the yard, painted the way it went in.
export function impoundedCars(state) {
  if (!state.impound) return [];

  return Object.keys(state.impound).map((id) => {
    const car = getCar(id);
    const paint = paintFor(state, id);
    return {
      id,
      name: car.name,
      style: car.style,
      color: paint.color,
      accent: paint.accent
    };
  });
}

/// What is on the block at the yard, with what each car is down to and how many
/// days it has left before it goes.
export function auctionCars(state) {
  return impoundedCars(state)
    .filter((car) => onBlock(state, car.id))
    .map((car) => ({
      ...car,
      price: auctionPrice(state, car.id),
      days: Math.max(1, BLOCK_DAYS - blockDays(state, car.id))
    }));
}

/// The car comes home off the block at what it is down to, rather than the
/// release fee. Returns whether the money was there.
export function buyAuctionCar(state, id) {
  if (!onBlock(state, id)) return false;

  const price = auctionPrice(state, id);
  if (state.cash < price) return false;

  state.cash -= price;
  recordMoney(state, 'auctionBuys', price);
  delete state.impound[id];
  if (state.impoundDays) delete state.impoundDays[id];
  saveProgress(state);
  return true;
}

/// A day goes by in the yard: every car in it ages one, the ones past their
/// release date come down on the block, and a car nobody bought is gone for
/// good. Returns the cars that went.
export function ageImpound(state) {
  if (!state.impound) return [];
  if (!state.impoundDays || typeof state.impoundDays !== 'object') state.impoundDays = {};

  const gone = [];

  for (const id of Object.keys(state.impound)) {
    const days = impoundDays(state, id) + 1;
    state.impoundDays[id] = days;

    if (days - BLOCK_AFTER < BLOCK_DAYS) continue;
    // The last car in the garage is never sold off: with nothing to drive the
    // player could not earn it back.
    if (Object.keys(state.cars).length <= 1) continue;

    delete state.impound[id];
    delete state.impoundDays[id];
    delete state.cars[id];
    if (state.engines) delete state.engines[id];
    if (state.paint) delete state.paint[id];
    if (state.damage) delete state.damage[id];
    gone.push(id);
  }

  saveProgress(state);
  return gone;
}


// ---- selling -------------------------------------------------------------

/// What the trade would give for a car now: a share of what it is worth, more
/// for the parts and the paint on it, and less for every dent.
export function sellValue(state, id) {
  const car = getCar(id);
  const levels = levelsFor(state, id);

  let value = (car.value ?? car.price) * 0.55;

  for (const upgrade of UPGRADES) {
    const level = levels[upgrade.key] ?? 0;
    for (let i = 0; i < level; i += 1) {
      value += upgradeCost(car, upgrade.key, i) * 0.45;
    }
  }

  const paint = paintFor(state, id);
  const colour = PAINT_COLORS.find((entry) => entry.color === paint.color);
  const accent = ACCENT_COLORS.find((entry) => entry.color === paint.accent);
  const glow = GLOWS.find((entry) => entry.color === paint.glow);

  value += ((colour?.price ?? 0) + (accent?.price ?? 0) + (glow?.price ?? 0)) * 0.4;
  value -= repairCost(state, id) * 0.8;

  return Math.max(0, Math.round(value / 50) * 50);
}

/// The car goes and the money comes in. Returns what was paid, or 0 when the
/// car stays: the last car in the garage cannot go, and a car in the yard has
/// to be paid out first.
export function sellCar(state, id) {
  if (!state.cars[id]) return 0;
  if (Object.keys(state.cars).length <= 1) return 0;
  if (isImpounded(state, id)) return 0;

  const value = sellValue(state, id);
  state.cash += value;

  delete state.cars[id];
  if (state.paint) delete state.paint[id];
  if (state.damage) delete state.damage[id];
  if (state.impound) delete state.impound[id];

  // A motor that came out of this car goes out of whatever it was dropped in.
  if (state.engines) {
    delete state.engines[id];
    for (const key of Object.keys(state.engines)) {
      if (state.engines[key] === id) delete state.engines[key];
    }
  }

  if (state.active === id) state.active = Object.keys(state.cars)[0];

  saveProgress(state);
  return value;
}


// ---- the week's races ----------------------------------------------------

/// Seven nights, each with its own route, rival, reward and condition.
export const CALENDAR = [
  { day: 'Mon', route: 'blocks', laps: 2, rival: 'Tray', reward: 2500, note: 'Dry streets' },
  { day: 'Tue', route: 'harbor', laps: 2, rival: 'Rico', reward: 3000, note: 'Wet tarmac', wet: true },
  { day: 'Wed', route: 'strip', laps: 2, rival: 'Ash', reward: 3500, note: 'Midnight', night: true },
  { day: 'Thu', route: 'crenshaw', laps: 3, rival: 'Slim', reward: 4500, note: 'Three laps' },
  { day: 'Fri', route: 'blocks', laps: 3, rival: 'Kadeem', reward: 6000, note: 'Night run', night: true },
  { day: 'Sat', route: 'harbor', laps: 3, rival: 'Ash', reward: 7000, note: 'Rain, three laps', wet: true },
  { day: 'Sun', route: 'crenshaw', laps: 3, rival: 'Kadeem', reward: 9000, note: 'The big one', night: true }
];

/// Which nights of this week have been run. A week with all seven done has
/// come round again, so a fresh one starts.
export function calendarWeek(state) {
  if (!Array.isArray(state.weekDone) || state.weekDone.length !== CALENDAR.length) {
    state.weekDone = CALENDAR.map(() => false);
  }

  if (state.weekDone.every(Boolean)) {
    state.weekDone = CALENDAR.map(() => false);
    state.week = (Number(state.week) || 0) + 1;
    saveProgress(state);
  }

  return state.weekDone;
}

export function completeCalendarNight(state, index) {
  if (!Array.isArray(state.weekDone) || state.weekDone.length !== CALENDAR.length) {
    state.weekDone = CALENDAR.map(() => false);
  }

  if (index < 0 || index >= state.weekDone.length) return;
  state.weekDone[index] = true;
  saveProgress(state);
}


// ---- the shop daybook ----------------------------------------------------
//
// Cars brought in needing work. A job names the work, what the parts cost and
// what the customer pays for it: the parts come out of the player's own pocket
// when the job is taken, and the fee comes in when the work is fitted in the
// garage. A race run is a day, so a car left in the bay can run out of days and
// go home with the customer.

export const DAYBOOK = [
  {
    id: 'dario-tires',
    customer: 'Dario',
    car: 'Candy Lowrider',
    work: 'A set of tyres',
    parts: 1100,
    fee: 2300,
    days: 3
  },
  {
    id: 'nia-blower',
    customer: 'Nia',
    car: 'Big Block',
    work: 'A blower',
    parts: 2600,
    fee: 4600,
    days: 4
  },
  {
    id: 'von-respray',
    customer: 'Von',
    car: 'Buzz GT',
    work: 'A respray',
    parts: 1800,
    fee: 3300,
    days: 3
  },
  {
    id: 'tee-slicks',
    customer: 'Tee',
    car: 'Little Tokyo',
    work: 'A set of slicks',
    parts: 2400,
    fee: 4200,
    days: 2
  }
];

/// The book as it stands, an entry per customer job. A book with every job seen
/// to comes round again, so the shop always has work on it.
function daybookBook(state) {
  if (!state.daybook || typeof state.daybook !== 'object' || Array.isArray(state.daybook)) {
    state.daybook = {};
  }

  for (const job of DAYBOOK) {
    const saved = state.daybook[job.id];
    if (!saved || typeof saved !== 'object' || typeof saved.status !== 'string') {
      state.daybook[job.id] = { status: 'open', days: job.days };
      continue;
    }
    if (typeof saved.days !== 'number') saved.days = job.days;
  }

  const book = state.daybook;
  const seen = DAYBOOK.every((job) => {
    const saved = book[job.id];
    return saved.status === 'done' || saved.status === 'lost';
  });

  if (seen) {
    for (const job of DAYBOOK) book[job.id] = { status: 'open', days: job.days };
    saveProgress(state);
  }

  return book;
}

/// Every job on the book, as it stands now.
export function daybookJobs(state) {
  const book = daybookBook(state);

  return DAYBOOK.map((job) => ({
    ...job,
    status: book[job.id].status,
    days: book[job.id].days
  }));
}

/// A job is taken on: the parts are paid for out of the player's own pocket,
/// and the car stands in the bay until the work is fitted.
export function takeDaybookJob(state, id) {
  const job = DAYBOOK.find((entry) => entry.id === id);
  if (!job) return false;

  const book = daybookBook(state);
  if (book[id].status !== 'open' || state.cash < job.parts) return false;

  state.cash -= job.parts;
  recordMoney(state, 'parts', job.parts);
  book[id] = { status: 'taken', days: job.days };
  saveProgress(state);
  return true;
}

/// The work is fitted in the garage: the customer pays, and the fee over the
/// parts is the profit. Returns what was paid, or 0 for a car not in the bay.
export function fitDaybookJob(state, id) {
  const job = DAYBOOK.find((entry) => entry.id === id);
  if (!job) return 0;

  const book = daybookBook(state);
  if (book[id].status !== 'taken') return 0;

  book[id] = { status: 'done', days: book[id].days };
  state.cash += job.fee;
  recordMoney(state, 'daybook', job.fee);
  saveProgress(state);
  return job.fee;
}

/// A day goes by: every car still in the bay loses one off its deadline, and a
/// job with no days left walks. Returns how many customers walked.
export function advanceDaybook(state) {
  const book = daybookBook(state);
  let walked = 0;
  let changed = false;

  for (const job of DAYBOOK) {
    const saved = book[job.id];
    if (saved.status !== 'taken') continue;

    saved.days = Math.max(0, saved.days - 1);
    changed = true;
    if (saved.days > 0) continue;

    saved.status = 'lost';
    walked += 1;
  }

  if (changed) saveProgress(state);
  return walked;
}



// ---- the night drag ladder ------------------------------------------------
//
// Five quarter mile runs down the strip, a rung at a time. Each driver down the
// ladder leaves the green a little slower than the one above him and runs a
// little less car, so the kid at the bottom is a lap of the shoulder and
// Kadeem at the top is gone the moment the light drops.

export const LADDER = [
  {
    name: 'Lil Ray',
    style: 'coupe',
    color: 0x2f6f8a,
    accent: 0xffd166,
    launch: 0.7,
    pace: 0.84,
    purse: 2000
  },
  {
    name: 'Deuce',
    style: 'muscle',
    color: 0x8f1d1d,
    accent: 0x14121a,
    launch: 0.55,
    pace: 0.89,
    purse: 3500
  },
  {
    name: 'Tiny',
    style: 'lowrider',
    color: 0x0f7b6c,
    accent: 0xe6dcbe,
    launch: 0.45,
    pace: 0.93,
    purse: 5500
  },
  {
    name: 'Ash',
    style: 'jdm',
    color: 0xe8e8ee,
    accent: 0xd11c2a,
    launch: 0.32,
    pace: 0.97,
    purse: 9000
  },
  {
    name: 'Kadeem',
    style: 'hyper',
    color: 0x1b2b6b,
    accent: 0xffc23d,
    launch: 0.2,
    pace: 1,
    purse: 25000
  }
];

// How much harder the ladder comes back once the champion is beaten: a step
// quicker off the line, a little stronger up the strip on every rung, and a
// bigger purse on each of them.
const ROUND_PACE = 0.03;
const ROUND_LAUNCH = 0.05;
const ROUND_PURSE = 0.35;

/// A rung of the ladder in the round it is run in: every round after the
/// champion is beaten brings its rival off the line a step quicker, up the strip
/// a little stronger, and its purse up with it.
function ladderRung(index, round = 0) {
  const rung = LADDER[index];
  if (!rung) return null;

  return {
    ...rung,
    index,
    pace: rung.pace * (1 + ROUND_PACE * round),
    launch: Math.max(0.08, rung.launch * (1 - ROUND_LAUNCH * round)),
    purse: Math.round((rung.purse * (1 + ROUND_PURSE * round)) / 50) * 50
  };
}

/// The ladder as it stands: how many rungs are taken, the round of it now on,
/// the rung to run — null once the top of it has been beaten — and what the top
/// of this round pays. A round after the champion is beaten comes back a step
/// harder on every rung, and pays more for the top of it.
export function ladderInfo(state) {
  const total = LADDER.length;
  const round = Math.max(0, Number(state.ladderRound) || 0);
  const taken = Math.max(0, Math.min(total, Number(state.ladder) || 0));

  return {
    total,
    round,
    taken,
    rung: taken < total ? ladderRung(taken, round) : null,
    top: ladderRung(total - 1, round).purse
  };
}

/// A rung is taken, so the one above it is on. The rung under it is the one
/// that pulls up again after a loss. The clock the run stopped at is kept with
/// the career, so the trophy case can read it off.
export function winLadder(state, seconds = null) {
  const total = LADDER.length;
  const taken = Math.max(0, Math.min(total, Number(state.ladder) || 0));
  if (taken >= total) return false;

  state.ladder = taken + 1;

  const times = Array.isArray(state.ladderTimes) ? state.ladderTimes.slice() : [];
  const time = Math.max(0, Number(seconds) || 0);
  times[taken] = time > 0 ? time : null;
  state.ladderTimes = times;

  saveProgress(state);
  return true;
}

/// A rung run is lost: the rung is still there to be taken on again, and the
/// loss is counted with the career.
export function loseLadder(state) {
  if (!ladderInfo(state).rung) return false;

  state.ladderLost = Math.max(0, Number(state.ladderLost) || 0) + 1;
  saveProgress(state);
  return true;
}



// ---- the champion at the top of the night ladder ---------------------------
//
// With every rung taken there is one car left to run at the strip: the champion's
// own, the quickest tune in the city and a car the shop cannot sell. He takes the
// line for one run a night and pays a purse of his own, and a win keeps a
// champion's trophy with the career; lose and he is there to be run again.

const CHAMPION = {
  name: 'Deacon',
  style: 'hyper',
  color: 0x120f18,
  accent: 0xffc23d,
  launch: 0.14,
  pace: 1.24,
  purse: 18000
};

/// The champion as he stands: whether he is the one to run at the top of the
/// ladder cleared under him, whether a trophy of his is already kept, the car he
/// brings and what the run pays. Every round of the ladder puts him back on the
/// line, and the trophy of a round already won stays with the career.
export function championInfo(state) {
  const cleared = !ladderInfo(state).rung;
  const trophies = Math.max(0, Number(state.championTrophies) || 0)
    || (state.championBeaten ? 1 : 0);

  return {
    on: cleared,
    beaten: trophies > 0,
    name: CHAMPION.name,
    style: CHAMPION.style,
    color: CHAMPION.color,
    accent: CHAMPION.accent,
    launch: CHAMPION.launch,
    pace: CHAMPION.pace,
    purse: CHAMPION.purse,
    trophies
  };
}

/// The champion is beaten: his trophy is kept with the career, and the ladder
/// starts again a round harder with every rung of it back on and the champion
/// back at the top of it. Returns true when the run was his.
export function winChampion(state) {
  if (!championInfo(state).on) return false;

  state.championTrophies = Math.max(0, Number(state.championTrophies) || 0) + 1;
  state.championBeaten = true;
  state.ladderRound = Math.max(0, Number(state.ladderRound) || 0) + 1;
  state.ladder = 0;
  state.ladderTimes = [];
  saveProgress(state);
  return true;
}



// ---- the trophy case in the garage ----------------------------------------
//
// What the night ladder came to, read off the career: the champion's trophy on
// the shelf and what his run paid, a rung for every rival taken off the line
// with the clock it was taken in, how many rungs were lost and the strip's two
// records. Until the champion is beaten the shelf holds a medal instead.

/// The trophy case as it stands: the champion on the shelf, every rung of the
/// ladder, the runs lost and the strip's records.
export function trophyCase(state) {
  const ladder = ladderInfo(state);
  const champ = championInfo(state);
  const best = stripBest(state);
  const times = Array.isArray(state.ladderTimes) ? state.ladderTimes : [];

  return {
    champion: {
      name: champ.name,
      purse: champ.purse,
      beaten: champ.beaten
    },
    rungs: LADDER.map((rung, index) => {
      const taken = index < ladder.taken;
      const time = taken && typeof times[index] === 'number' && times[index] > 0
        ? times[index]
        : null;

      return {
        name: rung.name,
        car: rung.style,
        taken,
        time
      };
    }),
    lost: Math.max(0, Number(state.ladderLost) || 0),
    quarter: best ? { time: best.time, car: best.car } : null,
    trap: {
      speed: trapBest(state),
      car: trapCar(state)
    }
  };
}



// ---- the practice tree in the garage -------------------------------------
//
// A launch practised off a little tree between races, with no car on the line at
// the strip: the reaction off the green of every drop is kept with the career,
// the quickest of the last ten of them beside it. A drop that went under the
// green early reads with a minus, as a red light.

// How many of the drops off the tree are kept with the career.
const PRACTICE_DROPS = 10;

/// The drops off the practice tree, newest first: how many of the ten are kept,
/// the last of them, and the quickest of the ten that went off the green.
export function practiceTree(state) {
  const runs = Array.isArray(state.practiceRuns)
    ? state.practiceRuns.filter((run) => typeof run === 'number').slice(0, PRACTICE_DROPS)
    : [];

  const clean = runs.filter((run) => run >= 0);

  return {
    runs,
    kept: runs.length,
    total: PRACTICE_DROPS,
    last: runs.length > 0 ? runs[0] : null,
    best: clean.length > 0 ? Math.min(...clean) : null
  };
}

/// A drop off the practice tree is read and kept with the career, newest first:
/// the eleventh drops the oldest of them. A drop before the green is kept with a
/// minus, as it went under it.
export function addPracticeDrop(state, seconds) {
  const reaction = Math.round((Number(seconds) || 0) * 100) / 100;

  state.practiceRuns = [reaction, ...practiceTree(state).runs].slice(0, PRACTICE_DROPS);
  saveProgress(state);
  return reaction;
}



// ---- the match race at the strip -----------------------------------------
//
// Two runs back to back from the line against a rival already beaten down the
// strip, with a small stake the player picks from three, and the quicker of the
// two taking it. A match lost leaves it there to be taken on again.

// The three small stakes a match is run for.
const MATCH_STAKES = [500, 1000, 2000];

/// The rival last beaten down the strip, the one a match is run against, or
/// null when nobody has been taken off the line yet.
function matchRival(state) {
  const ladder = ladderInfo(state);
  if (ladder.taken <= 0) return null;

  const rung = LADDER[ladder.taken - 1];

  return {
    name: rung.name,
    style: rung.style,
    color: rung.color,
    accent: rung.accent,
    launch: rung.launch,
    pace: rung.pace
  };
}

/// The match race as it stands: the stake the player has picked (0 for off of
/// the light), and the rival already beaten down the strip it is run against.
export function matchInfo(state) {
  const chosen = Math.max(0, Math.min(3, Math.round(Number(state.match) || 0)));
  const rival = matchRival(state);

  return {
    rival,
    on: chosen > 0 && !!rival,
    chosen,
    stake: chosen > 0 ? MATCH_STAKES[chosen - 1] : 0
  };
}

/// The next of the three small stakes is named on the light, and it goes off
/// again after the last of them. Returns the stake now named.
export function cycleMatch(state) {
  const chosen = Math.max(0, Math.min(3, Math.round(Number(state.match) || 0)));

  state.match = (chosen + 1) % 4;
  saveProgress(state);
  return state.match;
}



// ---- the bracket at the strip ---------------------------------------------
//
// Eight cars run over the quarter mile, one rival at a time from the first round
// to the final. Three runs win it, and the final pays more than the top of the
// ladder does; a round lost leaves the bracket done until it is entered again
// from the line.

// What the final of the bracket pays: more than the top of the ladder.
const BRACKET_PURSE = 32000;

const BRACKET = [
  { name: 'The first round', style: 'muscle', color: 0x2b3f8a, accent: 0xffd166, launch: 0.24, pace: 1.04 },
  { name: 'The semi', style: 'gt', color: 0x8b1f2f, accent: 0xf2f2f6, launch: 0.2, pace: 1.12 },
  { name: 'The final', style: 'hyper', color: 0x16121c, accent: 0xffc23d, launch: 0.16, pace: 1.2 }
];

/// The bracket as it stands: whether it has been entered, how many of its runs
/// are won, the round to run now — null once the final is won — and what the
/// final pays.
export function bracketInfo(state) {
  const on = !!state.bracketOn;
  const taken = Math.max(0, Math.min(BRACKET.length, Number(state.bracket) || 0));

  return {
    on,
    total: BRACKET.length,
    taken,
    round: on && taken < BRACKET.length ? { ...BRACKET[taken], index: taken } : null,
    purse: BRACKET_PURSE
  };
}

/// The bracket is entered from the line, so its first round is on.
export function enterBracket(state) {
  state.bracketOn = true;
  state.bracket = 0;
  saveProgress(state);
  return true;
}

/// A round is won, so the one above it is on.
export function winBracket(state) {
  const info = bracketInfo(state);
  if (!info.on || !info.round) return false;

  state.bracket = info.taken + 1;
  saveProgress(state);
  return true;
}

/// A round is lost, and the bracket is done until it is entered again.
export function loseBracket(state) {
  if (!state.bracketOn) return false;

  state.bracketOn = false;
  state.bracket = 0;
  saveProgress(state);
  return true;
}



// ---- the speed trap at the finish line ------------------------------------
//
// How fast a car went through the line at the strip, and the quickest pass ever
// through it, kept with the career.

/// The quickest pass ever through the speed trap, in km/h, or 0 for one that has
/// never been through it.
export function trapBest(state) {
  return Math.max(0, Number(state.trapBest) || 0);
}

/// A pass quicker than any before it is kept with the career, with the car that
/// made it. Returns true when it was the quickest ever.
export function setTrapBest(state, kmh, car = null) {
  const speed = Math.max(0, Math.round(Number(kmh) || 0));
  if (speed <= trapBest(state)) return false;

  state.trapBest = speed;
  state.trapCar = car ? String(car) : null;
  saveProgress(state);
  return true;
}

/// The car that made the quickest pass through the trap, or null.
export function trapCar(state) {
  return state.trapCar ? String(state.trapCar) : null;
}



// ---- the dial-in class at the strip ---------------------------------------
//
// A handicap class: each lane names the time it will run and is not allowed to
// beat it, and the lane that gets closest to its own number without going under
// it takes the money. A lane quicker than its number has broken out and is out
// of the run.

// What a run of the class is worth: the money the strip puts on the line.
const DIAL_STAKE = 2000;

// What a quarter mile is taken to run in until one has been run.
const DIAL_BASE = 13;

/// The three dial-ins that can be named, from a little slower than the quickest
/// quarter mile to a lot slower: the class is always a run the car can reach.
export function dialInOptions(state) {
  const best = stripBest(state);
  const base = best ? best.time : DIAL_BASE;
  const round = (value) => Math.round(value * 100) / 100;

  return [round(base + 0.5), round(base + 1.5), round(base + 3)];
}

/// The dial-in the player has named: 0 for none, or 1 to 3 for the three of
/// them.
export function dialInChosen(state) {
  return Math.max(0, Math.min(3, Math.round(Number(state.dialIn) || 0)));
}

/// The dial-in the class is run to, or 0 when it is not on.
export function dialInTime(state) {
  const chosen = dialInChosen(state);
  if (chosen <= 0) return 0;

  return dialInOptions(state)[chosen - 1];
}

/// The next of the three dial-ins on the light, and off again after the last of
/// them. Returns the number now named.
export function cycleDialIn(state) {
  state.dialIn = (dialInChosen(state) + 1) % 4;
  saveProgress(state);
  return state.dialIn;
}

/// The rival's own dial-in for a car of the given pace: a number a little
/// quicker than the quarter mile that car should run, so a car running to form
/// gets close to it without going under it.
export function rivalDialIn(state, pace = 1) {
  const best = stripBest(state);
  const base = best ? best.time : DIAL_BASE;
  const run = base / Math.max(0.5, Math.sqrt(pace));

  return Math.round((run - 0.25) * 100) / 100;
}

/// The class as it stands: whether it is on, the number the player has named,
/// the three that can be named, the rival's own number and what it is worth.
export function dialInInfo(state) {
  const chosen = dialInChosen(state);

  return {
    chosen,
    on: chosen > 0,
    time: dialInTime(state),
    options: dialInOptions(state),
    rival: rivalDialIn(state, 0.95),
    stake: DIAL_STAKE
  };
}



// ---- the test and tune night at the strip ----------------------------------
//
// Once in every week of the calendar the strip is given over to testing: no rival
// pulls up in the other lane, nothing is staked, and the run is only there to
// read the clock off before the car is taken down the ladder or into the bracket.

// The night of the week the strip is open to test and tune, counting from
// Monday as 0: the fourth night, which is on once three of them are run.
const TEST_NIGHT = 3;

/// True on the test and tune night, when the strip is run against the clock
/// alone.
export function isTestNight(state) {
  const done = Array.isArray(state.weekDone) ? state.weekDone : [];
  return done.filter(Boolean).length === TEST_NIGHT;
}

/// The test and tune night as it stands: whether it is open, and which night of
/// the week it is.
export function testNightInfo(state) {
  return {
    on: isTestNight(state),
    night: TEST_NIGHT + 1
  };
}



// ---- the time slips from the tower -----------------------------------------
//
// Every run down the strip is written on a slip by the tower: the clock it
// stopped at, the speed through the trap, the reaction off the green and the gap
// to the car in the other lane, with the car that ran it. The slips are kept
// with the career, the newest twenty of them, and the garage reads them back so a
// run can be looked at long after it was made.

const SLIPS_MAX = 20;

/// The time slips kept with the career, newest first.
export function timeSlips(state) {
  const kept = Array.isArray(state.timeSlips) ? state.timeSlips : [];
  return kept.filter((slip) => slip && typeof slip.time === 'number').slice(0, SLIPS_MAX);
}

/// A run at the strip is printed as a slip and kept with the career, newest
/// first: the twenty-first drops the oldest of them off the bottom. Returns the
/// slip written, or null for a run that never stopped a clock.
export function addTimeSlip(state, run) {
  const time = Math.max(0, Number(run && run.time) || 0);
  if (time <= 0) return null;

  const slip = {
    time,
    trap: Math.max(0, Math.round(Number(run.trap) || 0)),
    reaction: typeof run.reaction === 'number' && run.reaction > 0 ? run.reaction : null,
    gap: typeof run.gap === 'number' ? run.gap : null,
    car: run.car ? String(run.car) : '',
    // What the car and the driver came to on the scales before the run.
    weight: Math.max(0, Math.round(Number(run.weight) || 0)),
    // The split at sixty feet off the line, read with the clock on the slip.
    sixty: Math.max(0, Math.round((Number(run.sixty) || 0) * 100) / 100),
    // A run made on the night the engines were sealed is read with the note.
    sealed: !!run.sealed,
    at: Date.now()
  };

  state.timeSlips = [slip, ...timeSlips(state)].slice(0, SLIPS_MAX);
  saveProgress(state);
  return slip;
}



// ---- the finish line at the strip -----------------------------------------
//
// The quarter mile is run against the clock, and what is kept is the quickest
// run of it ever made, with the car that made it. The board past the finish
// line reads it, and a quicker one flashes the board.

// ---- the sixty foot split -------------------------------------------------
//
// The first sixty feet off the line are timed on every pass at the strip, and the
// quickest of them is kept with the career: a launch that spins off the green is
// read off the split as well as off the quarter mile.

/// The quickest sixty feet ever run off the line at the strip, or 0 when they
/// have never been timed.
export function stripSixty(state) {
  return Number(state.sixtyBest) || 0;
}

/// A split at sixty feet quicker than any before it is kept with the career.
/// Returns true when it was the quickest ever run.
export function setSixtyBest(state, seconds) {
  const time = Number(seconds);
  if (!Number.isFinite(time) || time <= 0) return false;

  const best = stripSixty(state);
  if (best > 0 && time >= best) return false;

  state.sixtyBest = Math.round(time * 100) / 100;
  saveProgress(state);
  return true;
}

/// The quickest quarter mile ever run at the strip — { time, car } — or null
/// when it has never been run.
export function stripBest(state) {
  const best = state.stripBest;
  if (!best || typeof best.time !== 'number') return null;

  return { time: best.time, car: best.car ?? null };
}

/// A quarter mile quicker than any before it is kept, with the car that ran it
/// and the line it was run on, so the run can be replayed as a ghost. Returns
/// true when it was the quickest ever.
export function setStripBest(state, seconds, car = null, path = null) {
  const time = Math.max(0, Number(seconds) || 0);
  if (time <= 0) return false;

  const best = stripBest(state);
  if (best && time >= best.time) return false;

  state.stripBest = {
    time,
    car: car ?? null,
    path: Array.isArray(path) ? path.slice() : []
  };
  saveProgress(state);
  return true;
}

/// The line the quickest quarter mile was run on — { time, path } — or null
/// when no line was kept for it. The path is a flat list of [time, x, z,
/// heading] samples taken ten times a second down the strip, from the line to
/// the shut-down road past the finish.
export function stripLine(state) {
  const best = state.stripBest;
  if (!best || !Array.isArray(best.path) || best.path.length < 8) return null;

  return {
    time: typeof best.time === 'number' ? best.time : 0,
    path: best.path
  };
}



// ---- the mile down Harbor Gateway -----------------------------------------
//
// The clock is taken from the line at the strip and stopped back at it after a
// lap of the harbor. The best mile is kept with the career, and the board past
// the finish line at the strip reads it.

/// The best mile ever run down Harbor Gateway, in seconds, or 0 for one never
/// run.
export function mileBest(state) {
  const best = state.mileBest;

  if (typeof best === 'number') return Math.max(0, best);
  if (best && typeof best.time === 'number') return Math.max(0, best.time);

  return 0;
}

/// The line the best mile was driven on — { time, path, corners } — or null
/// when it has never been run. The path is a flat list of [time, x, z, heading]
/// samples taken ten times a second, and the corners are the clock at each
/// corner of the lap.
export function mileLine(state) {
  const best = state.mileBest;
  if (!best || !Array.isArray(best.path) || best.path.length < 8) return null;

  return {
    time: mileBest(state),
    path: best.path,
    corners: Array.isArray(best.corners) ? best.corners : []
  };
}

/// A mile quicker than any before it is kept with the career, with the line it
/// was driven on so the run can be replayed. Returns true when it was the
/// quickest ever.
export function setMileBest(state, seconds, line = null) {
  const time = Math.max(0, Number(seconds) || 0);
  if (time <= 0) return false;

  const best = mileBest(state);
  if (best > 0 && time >= best) return false;

  state.mileBest = {
    time,
    path: line && Array.isArray(line.path) ? line.path.slice() : [],
    corners: line && Array.isArray(line.corners) ? line.corners.slice() : []
  };
  saveProgress(state);
  return true;
}



// ---- the album ------------------------------------------------------------
//
// The shots kept out of photo mode, in a save of their own so the career stays
// small. Newest first, and only the last handful are kept, because a phone
// will not hold a hundred of them.

const ALBUM_KEY = 'buzz-motor-sport.album.v1';
const ALBUM_MAX = 12;

let albumCache = null;

function loadAlbum() {
  try {
    const raw = localStorage.getItem(ALBUM_KEY);
    if (raw) {
      const shots = JSON.parse(raw);
      if (Array.isArray(shots)) {
        return shots.filter((shot) => shot && typeof shot.image === 'string');
      }
    }
  } catch (error) {
    // Nothing kept, or nothing this browser can read back.
  }

  return [];
}

function saveAlbum(shots) {
  try {
    localStorage.setItem(ALBUM_KEY, JSON.stringify(shots));
  } catch (error) {
    // A full save keeps the shots for this run only.
  }
}

/// Every shot in the album, newest first.
export function albumShots() {
  if (!albumCache) albumCache = loadAlbum();
  return albumCache;
}

/// A shot is kept on top of the album.
export function addShot(shot) {
  const shots = albumShots().slice();
  shots.unshift({ ...shot, id: `${Date.now()}-${shots.length}` });

  albumCache = shots.slice(0, ALBUM_MAX);
  saveAlbum(albumCache);
  return albumCache;
}

/// A shot is taken out of the album for good.
export function removeShot(id) {
  albumCache = albumShots().filter((shot) => shot.id !== id);
  saveAlbum(albumCache);
  return albumCache;
}


// ---- the view the player drives from --------------------------------------
//
// Over the shoulder as it has always been, off the hood over the nose, or down
// at the bumper. The view is kept with the career, so the player comes back to
// the one they were driving from.

export const CAMERA_VIEWS = ['chase', 'hood', 'bumper'];

export function cameraView(state) {
  return CAMERA_VIEWS.includes(state.view) ? state.view : 'chase';
}

/// The next view round. Returns the one now chosen.
export function cycleCameraView(state) {
  const index = CAMERA_VIEWS.indexOf(cameraView(state));
  const view = CAMERA_VIEWS[(index + 1) % CAMERA_VIEWS.length];

  state.view = view;
  saveProgress(state);
  return view;
}


// ---- the ledger of the week ----------------------------------------------
//
// What the week took in and what it paid out, a line at a time. The page is
// started again when the calendar turns the week over, so every week is written
// on its own sheet.

export const LEDGER_LINES = [
  { key: 'races', name: 'Races', detail: 'Purses and wagers', flow: 'in' },
  { key: 'daybook', name: 'Daybook', detail: 'Jobs fitted', flow: 'in' },
  { key: 'parts', name: 'Parts', detail: 'Bolted on', flow: 'out' },
  { key: 'paint', name: 'Paint', detail: 'The paint bay', flow: 'out' },
  { key: 'repairs', name: 'Repairs', detail: 'Bodywork', flow: 'out' },
  { key: 'fuel', name: 'Fuel', detail: 'The gas station', flow: 'out' },
  { key: 'fines', name: 'Fines', detail: 'The police', flow: 'out' },
  { key: 'auction', name: 'Auction', detail: 'Taken at the yard', flow: 'out' },
  { key: 'auctionBuys', name: 'Auction buys', detail: 'Off the block', flow: 'out' },
  { key: 'trailer', name: 'Snack trailer', detail: 'Between runs', flow: 'in' }
];

/// The sheet this week is written on, started fresh when the week turns over.
function ledgerPage(state) {
  if (!state.ledger || typeof state.ledger !== 'object' || Array.isArray(state.ledger)) {
    state.ledger = {};
  }

  const page = state.ledger;
  const week = Number(state.week) || 0;

  if (Number(page.week) !== week) {
    for (const line of LEDGER_LINES) page[line.key] = 0;
    page.week = week;
    return page;
  }

  for (const line of LEDGER_LINES) {
    if (typeof page[line.key] !== 'number') page[line.key] = 0;
  }

  return page;
}

/// Money goes onto the week's page, always as what it came to: the caller has
/// already paid it or been paid.
export function recordMoney(state, key, amount) {
  const value = Math.round(Number(amount) || 0);
  if (value <= 0) return;
  if (!LEDGER_LINES.some((line) => line.key === key)) return;

  const page = ledgerPage(state);
  page[key] += value;
}

/// Every line of the week with what it came to, what came in, what went out,
/// and the total under them.
export function ledgerLines(state) {
  const page = ledgerPage(state);

  const lines = LEDGER_LINES.map((line) => ({
    key: line.key,
    name: line.name,
    detail: line.detail,
    flow: line.flow,
    amount: page[line.key] || 0
  }));

  const inTotal = lines
    .filter((line) => line.flow === 'in')
    .reduce((sum, line) => sum + line.amount, 0);

  const outTotal = lines
    .filter((line) => line.flow === 'out')
    .reduce((sum, line) => sum + line.amount, 0);

  return {
    week: Number(page.week) || 0,
    lines,
    inTotal,
    outTotal,
    total: inTotal - outTotal
  };
}



// ---- the night market ----------------------------------------------------
//
// A row of stalls on Crenshaw on one night of the week, with parts going under
// the shop's price: one or two of each and no more. The stock is kept in its
// own save, so the market is there from one night to the next, and it is filled
// again when the week turns over.

const MARKET_KEY = 'buzz-motor-sport.market.v1';

// The night of the week the market is on, counting Monday as the first.
export const MARKET_NIGHT = 0;
export const MARKET_DISCOUNT = 0.6;

export const MARKET_STALLS = [
  { key: 'tires', name: 'Tyres', stock: 2 },
  { key: 'turbo', name: 'Turbo', stock: 1 },
  { key: 'brakes', name: 'Brakes', stock: 2 },
  { key: 'super', name: 'Blower', stock: 1 },
  { key: 'slicks', name: 'Slicks', stock: 1 }
];

function loadMarket() {
  try {
    const raw = localStorage.getItem(MARKET_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved && typeof saved === 'object') return saved;
    }
  } catch (error) {
    // Nothing kept, or nothing this browser can read back.
  }

  return { week: -1, stock: {} };
}

function saveMarket(market) {
  try {
    localStorage.setItem(MARKET_KEY, JSON.stringify(market));
  } catch (error) {
    // A full save keeps the stock for this run only.
  }
}

/// The market is on for one night of the week: while the calendar's own night
/// for it has not been run.
export function marketOpen(state) {
  return calendarWeek(state)[MARKET_NIGHT] !== true;
}

/// The stalls as they stand this week, filled again when the week turns over.
export function marketStalls(state) {
  const market = loadMarket();
  const week = Number(state.week) || 0;

  if (market.week !== week) {
    const stock = {};
    for (const stall of MARKET_STALLS) stock[stall.key] = stall.stock;

    const filled = { week, stock };
    saveMarket(filled);
    return filled;
  }

  const stock = {};
  for (const stall of MARKET_STALLS) {
    const saved = market.stock ? market.stock[stall.key] : undefined;
    stock[stall.key] = typeof saved === 'number' ? saved : stall.stock;
  }

  return { week, stock };
}

/// What the shop wants for the next level of a part, which is what the market
/// is measured against.
export function shopPartPrice(state, key) {
  const car = activeCar(state);
  const level = levelsFor(state, car.id)[key] ?? 0;
  if (level >= MAX_LEVEL) return 0;

  return upgradeCost(car, key, level);
}

/// What the stall wants: the shop's price at the market's cut of it. It is 0
/// when the car is already at the top of that part.
export function marketPrice(state, key) {
  const shop = shopPartPrice(state, key);
  if (shop <= 0) return 0;

  return Math.max(50, Math.round((shop * MARKET_DISCOUNT) / 50) * 50);
}

/// A part is bought off a stall and bolted straight onto the car being driven.
/// Returns whether the money and the stock were there.
export function buyMarketPart(state, key) {
  const stall = MARKET_STALLS.find((entry) => entry.key === key);
  if (!stall) return false;
  if (!marketOpen(state)) return false;

  // A part off a stall waits until the next night while the engines are sealed.
  if (partsSealed(state)) return false;

  const market = marketStalls(state);
  if ((market.stock[key] ?? 0) <= 0) return false;

  const price = marketPrice(state, key);
  if (price <= 0 || state.cash < price) return false;

  const car = activeCar(state);
  if (!state.cars[car.id]) state.cars[car.id] = emptyLevels();

  const levels = state.cars[car.id];
  const level = levels[key] ?? 0;
  if (level >= MAX_LEVEL) return false;

  state.cash -= price;
  recordMoney(state, 'parts', price);
  levels[key] = level + 1;

  market.stock[key] = (market.stock[key] ?? 0) - 1;
  saveMarket(market);

  saveProgress(state);
  return true;
}



// ---- the race builder ----------------------------------------------------
//
// A race built in the garage: the route, the laps, the field that lines up and
// the weather it runs in. The purse and the entry fee follow what is picked,
// and the last race built is kept with the career to be run again in one tap.

export const CUSTOM_ROUTES = ['blocks', 'crenshaw', 'harbor', 'strip'];
export const CUSTOM_LAPS = [1, 2, 3];
export const CUSTOM_RIVALS = [1, 2, 3];

const CUSTOM_NAMES = ['Tray', 'Slim', 'Rico', 'Ash', 'Kadeem'];
const CUSTOM_DEFAULTS = { route: 'blocks', laps: 2, rivals: 1, wet: false, night: false };

function cleanCustom(value) {
  const pick = value && typeof value === 'object' ? value : {};

  return {
    route: CUSTOM_ROUTES.includes(pick.route) ? pick.route : CUSTOM_DEFAULTS.route,
    laps: CUSTOM_LAPS.includes(pick.laps) ? pick.laps : CUSTOM_DEFAULTS.laps,
    rivals: CUSTOM_RIVALS.includes(pick.rivals) ? pick.rivals : CUSTOM_DEFAULTS.rivals,
    wet: !!pick.wet,
    night: !!pick.night
  };
}

/// The race being built: what the builder has picked now.
export function customRace(state) {
  return cleanCustom(state.custom);
}

export function setCustomRace(state, patch) {
  state.custom = cleanCustom({ ...customRace(state), ...patch });
  saveProgress(state);
  return state.custom;
}

/// The last race built, or null while none has been run.
export function customLast(state) {
  return state.customLast ? cleanCustom(state.customLast) : null;
}

/// The picks are kept as the race that was last built, so it can be run again
/// in one tap.
export function keepCustomRace(state) {
  state.customLast = { ...customRace(state) };
  saveProgress(state);
  return state.customLast;
}

/// What a built race pays: more for the laps, for the field that lines up and
/// for running in the rain or at midnight.
export function customPurse(custom) {
  const race = cleanCustom(custom);
  const purse = 1200 * race.laps * (1 + race.rivals * 0.6)
    * (race.wet ? 1.35 : 1)
    * (race.night ? 1.2 : 1);

  return Math.round(purse / 50) * 50;
}

/// What it costs to enter: a fifth of what it pays.
export function customFee(custom) {
  return Math.round((customPurse(custom) * 0.2) / 50) * 50;
}

/// The field a built race puts on the line, tuned to the route it runs: quick
/// through the corners on Crenshaw and The Blocks, quicker down the strip.
export function customRivals(state, custom) {
  const race = cleanCustom(custom);
  const stats = carStats(state, state.active);
  const corners = race.route === 'crenshaw' || race.route === 'blocks';

  const field = [];

  for (let i = 0; i < race.rivals; i += 1) {
    field.push({
      name: CUSTOM_NAMES[i % CUSTOM_NAMES.length],
      style: i % 2 === 0 ? 'gt' : 'muscle',
      color: i % 2 === 0 ? 0x1b2b6b : 0x8f1d1d,
      accent: 0xffc23d,
      stats: {
        topSpeed: stats.topSpeed * (corners ? 0.97 : 1.02),
        accel: stats.accel * (corners ? 1 : 1.03),
        grip: stats.grip * (corners ? 1.12 : 0.98),
        brake: stats.brake * (corners ? 1.05 : 1),
        handling: corners ? 1.12 : 0.98,
        nitroTime: 2
      }
    });
  }

  return field;
}



// ---- the odometer and the trip -------------------------------------------
//
// Every car in the garage keeps the miles it has done since the shop sold it,
// and the miles since the trip was last reset. Both are counted as it is driven
// and kept with the car in the career save.

const METRES_PER_MILE = 1609.34;

function cleanMiles(value) {
  const saved = value && typeof value === 'object' ? value : {};
  const total = Number(saved.total);
  const trip = Number(saved.trip);

  return {
    total: Number.isFinite(total) ? Math.max(0, total) : 0,
    trip: Number.isFinite(trip) ? Math.max(0, trip) : 0
  };
}

/// The miles on a car: what it has done, and what the trip has done.
export function milesFor(state, id) {
  if (!state.miles || typeof state.miles !== 'object') state.miles = {};
  if (!state.miles[id]) state.miles[id] = cleanMiles(null);

  return state.miles[id];
}

/// The metres a car has been driven go on its odometer and on its trip. The
/// caller saves the career; this only counts.
export function addMetres(state, id, metres) {
  if (!(metres > 0)) return 0;

  const miles = metres / METRES_PER_MILE;
  const car = milesFor(state, id);

  car.total += miles;
  car.trip += miles;

  return miles;
}

/// The trip goes back to nothing, and the odometer stays where it is.
export function resetTrip(state, id) {
  const car = milesFor(state, id);
  car.trip = 0;
  saveProgress(state);
  return car;
}



// ---- the driver card -----------------------------------------------------
//
// The career at a glance, read off the save and the album: the races run and
// won, the miles driven, the cash in hand and the best lap on every route.

const DRIVER_TITLES = [
  'The Kid', 'A Regular', 'A Regular', 'A Contender', 'A Contender', 'King of the City'
];

/// Everything the card carries, read off the career as it stands now.
export function driverCard(state) {
  const chapter = Math.max(0, Math.min(CHAPTERS.length, Number(state.chapter) || 0));

  let miles = 0;
  let most = null;

  for (const car of garageCars(state)) {
    if (!state.cars[car.id]) continue;

    const done = milesFor(state, car.id).total;
    miles += done;

    if (!most || done > most.miles) most = { name: car.name, miles: done };
  }

  const laps = ['blocks', 'crenshaw', 'harbor', 'strip'].map((id) => {
    const best = bestLap(id);
    return { id, time: best ? best.time : null };
  });

  return {
    name: PLAYER,
    title: DRIVER_TITLES[Math.min(DRIVER_TITLES.length - 1, chapter)],
    plate: decalsFor(state, state.active).plate,
    car: activeCar(state).name,
    races: Number(state.races) || 0,
    wins: Number(state.wins) || 0,
    miles,
    cash: Number(state.cash) || 0,
    laps,
    most: most ? most.name : null,
    mostMiles: most ? most.miles : 0,
    worst: Number(state.worstWreck) || 0,
    champion: Math.max(0, Number(state.championTrophies) || 0),
    week: Number(state.week) || 0
  };
}



// ---- the mechanic in his van ---------------------------------------------
//
// A car wrecked past three quarters is not driven to the shop: the mechanic is
// called out to it, and hammers the panels straight where it stands for a fee
// that is well over what the shop charges to do the same.

/// What the mechanic wants for coming out: the shop's price for the same panels
/// at a good deal more than it.
export function vanFee(state, id) {
  const cost = repairCost(state, id);
  if (cost <= 0) return 0;

  return Math.round((cost * 1.6) / 50) * 50;
}

/// The mechanic straightens the panels where the car stands. Returns the fee, or
/// 0 when there is nothing to fix or nothing to pay it with.
export function vanRepair(state, id) {
  const fee = vanFee(state, id);
  if (fee <= 0 || state.cash < fee) return 0;

  state.cash -= fee;
  recordMoney(state, 'repairs', fee);

  if (!state.damage) state.damage = {};
  state.damage[id] = 0;

  saveProgress(state);
  return fee;
}



// ---- the jump over the harbor docks ---------------------------------------
//
// The ramp is measured the way a stunt is measured: how far the car went before
// it came back down, and never mind what it cost to get down.

/// The longest jump ever landed off the harbor ramp, in metres.
export function jumpBest(state) {
  return Math.max(0, Number(state.jumpBest) || 0);
}

/// A jump that went further than any before it goes on the board beside the
/// ramp. Returns true when it was the longest ever.
export function setJumpBest(state, metres) {
  const distance = Math.max(0, Number(metres) || 0);
  if (distance <= jumpBest(state)) return false;

  state.jumpBest = distance;
  saveProgress(state);
  return true;
}



// ---- the slalom down Crenshaw --------------------------------------------
//
// The cones are run against the clock, and what is kept is the quickest run of
// them ever made: a second is on the run for every cone that goes down.

/// The quickest slalom run ever made, in seconds, or 0 for one never run.
export function slalomBest(state) {
  return Math.max(0, Number(state.slalomBest) || 0);
}

/// A run quicker than any before it is kept with the career. Returns true when
/// it was the quickest ever.
export function setSlalomBest(state, seconds) {
  const time = Math.max(0, Number(seconds) || 0);
  if (time <= 0) return false;

  const best = slalomBest(state);
  if (best > 0 && time >= best) return false;

  state.slalomBest = time;
  saveProgress(state);
  return true;
}



// ---- the gas station on the strip ----------------------------------------
//
// The pumps sell two things: a fill of the tank and a fresh set of tyres. Both
// are charged at the pumps and both go on the week's page, and the rain puts the
// price of both of them up.

// What a tank of fuel is worth and what a set of tyres is worth, dry.
const FILL_COST = 240;
const TYRE_COST = 600;

// How much the rain puts on the price of both.
const WET_RISE = 0.25;

/// What it comes to for what the tank is missing: a fill is charged for what it
/// takes, and the rain makes it dearer. Nothing to pay when the tank is full.
export function fillPrice(fuel, wet = 0) {
  const missing = Math.max(0, 1 - Math.min(1, Number(fuel) || 0));
  if (missing <= 0.02) return 0;

  return Math.round((missing * FILL_COST * (1 + Math.min(1, wet) * WET_RISE)) / 10) * 10;
}

/// What a fresh set of tyres costs, dearer in the rain.
export function tyrePrice(wet = 0) {
  return Math.round((TYRE_COST * (1 + Math.min(1, wet) * WET_RISE)) / 10) * 10;
}

/// The tank is filled at the pumps. Returns what it came to, or 0 when the tank
/// is already full or there is nothing to pay it with.
export function buyFill(state, fuel, wet = 0) {
  const price = fillPrice(fuel, wet);
  if (price <= 0 || state.cash < price) return 0;

  state.cash -= price;
  recordMoney(state, 'fuel', price);

  saveProgress(state);
  return price;
}

/// A fresh set of tyres is fitted at the pumps. Returns what it came to, or 0
/// when there is nothing to pay it with.
export function buyTyres(state, wet = 0) {
  const price = tyrePrice(wet);
  if (price <= 0 || state.cash < price) return 0;

  state.cash -= price;
  recordMoney(state, 'fuel', price);

  saveProgress(state);
  return price;
}



// ---- race fuel at the pumps ----------------------------------------------
//
// The pumps also sell a tank of 100 octane, dearer than a fill of the tank and
// burnt faster down the stretch: it pulls the car harder off the line and gives it
// a little more top end for one pass. Nothing is written on the week's page until
// it is in the tank.

const RACE_FUEL_COST = 420;
export const RACE_OCTANE = 100;

/// What a tank of race fuel comes to at the pumps, dearer in the rain.
export function raceFuelPrice(wet = 0) {
  return Math.round((RACE_FUEL_COST * (1 + Math.min(1, wet) * WET_RISE)) / 10) * 10;
}

/// A tank of race fuel is filled at the pumps, and it is only written on the
/// week's page once it is in the tank. Returns what it came to, or 0 when there
/// is nothing to pay it with.
export function buyRaceFuel(state, wet = 0) {
  const price = raceFuelPrice(wet);
  if (state.cash < price) return 0;

  state.cash -= price;
  recordMoney(state, 'fuel', price);

  saveProgress(state);
  return price;
}

// What a can of fuel for the boot costs at the pumps.
const CAN_COST = 90;

/// What a jerry can comes to at the pumps: a little, not a tank.
export function canPrice() {
  return CAN_COST;
}

// What a spare set in the boot comes to: a little more than the tyres it stands
// in for when one of them lets go on a pass.
const SPARE_COST = 520;

export function sparePrice(wet = 0) {
  return Math.round((SPARE_COST * (1 + Math.min(1, wet) * WET_RISE)) / 10) * 10;
}

/// A spare set is bought for the boot. Returns what it came to, or 0 when there
/// is nothing to pay it with.
export function buySpare(state, wet = 0) {
  const price = sparePrice(wet);
  if (state.cash < price) return 0;

  state.cash -= price;
  recordMoney(state, 'fuel', price);
  saveProgress(state);
  return price;
}

/// Whether a spare set is carried in the boot of a car.
export function hasSpare(state, id) {
  return !!(state.spares && state.spares[id]);
}

/// The spare set is put in the boot of a car, or taken out of it once it has been
/// fitted to a tyre that let go.
export function setSpare(state, id, on) {
  if (!state.spares) state.spares = {};

  if (on) state.spares[id] = true;
  else delete state.spares[id];

  saveProgress(state);
}

// ---- the one-set night ----------------------------------------------------
//
// Once a week the strip runs a night on one set of tyres: nothing fresh is fitted
// at the trailer, the runs are scored on what is left of the set, and a set that
// lets go ends the night for a purse on the runs it made before it went.

const ONE_SET_RUN = 700;
const ONE_SET_WEAR = 0.16;

/// The one-set night as it stands: whether it is on, whether it has already been
/// run this week, how many runs it has made and what it pays so far.
export function oneSetNight(state) {
  const week = Number(state.week) || 0;
  const thisWeek = Number(state.oneSetWeek) === week;
  const runs = thisWeek ? Math.max(0, Number(state.oneSetRuns) || 0) : 0;

  return {
    open: thisWeek && !state.oneSetDone,
    done: thisWeek && !!state.oneSetDone,
    runs,
    purse: runs * ONE_SET_RUN,
    wear: ONE_SET_WEAR
  };
}

/// A night is started, once a week: one set of tyres for all of it.
export function startOneSet(state) {
  const night = oneSetNight(state);
  if (night.open || night.done) return false;

  state.oneSetWeek = Number(state.week) || 0;
  state.oneSetDone = false;
  state.oneSetRuns = 0;
  saveProgress(state);
  return true;
}

/// Another run is made on the set, and the night's purse goes up with it.
export function scoreOneSet(state) {
  const night = oneSetNight(state);
  if (!night.open) return 0;

  state.oneSetRuns = night.runs + 1;
  saveProgress(state);
  return state.oneSetRuns;
}

/// The night is over, and it pays the purse on the runs it made.
export function endOneSet(state) {
  const night = oneSetNight(state);
  if (!night.open) return 0;

  state.oneSetDone = true;
  saveProgress(state);
  return night.purse;
}

/// A can is bought at the pumps. Returns what it came to, or 0 when there is
/// nothing to pay it with.
export function buyCan(state) {
  const price = canPrice();
  if (state.cash < price) return 0;

  state.cash -= price;
  recordMoney(state, 'fuel', price);

  saveProgress(state);
  return price;
}



// ---- the sealed engine night at the strip ----------------------------------
//
// Once a week the strip is given over to sealed engines: nothing is fitted to the
// car for the runs, so the dyno numbers stand as the shop last left them, and the
// pass is settled on the driving and the tune alone. A part bought that night
// waits until the next one, so a night of driving is a night with nothing bought.

/// The sealed engine night as it stands: whether it is on, whether it has already
/// been run this week, and which week of the calendar it is in.
export function sealedNight(state) {
  const week = Number(state.week) || 0;
  const thisWeek = Number(state.sealedWeek) === week;

  return {
    on: thisWeek && !state.sealedDone,
    done: thisWeek && !!state.sealedDone,
    week: week + 1
  };
}

/// Nothing is fitted to a car while the engines are sealed, so a part bought on
/// that night waits until the next one.
export function partsSealed(state) {
  return sealedNight(state).on;
}

/// The night is started, once a week: the engines are sealed for all of it, and
/// the dyno numbers stand where the shop last left them.
export function startSealed(state) {
  const night = sealedNight(state);
  if (night.on || night.done) return false;

  state.sealedWeek = Number(state.week) || 0;
  state.sealedDone = false;
  saveProgress(state);
  return true;
}

/// The night is over, and a part can be fitted to the car again.
export function endSealed(state) {
  const night = sealedNight(state);
  if (!night.on) return false;

  state.sealedDone = true;
  saveProgress(state);
  return true;
}



// ---- the tow truck --------------------------------------------------------
//
// A tank run dry in the city is not walked back to the pumps: a tow truck is
// called out to the car and drags it onto the forecourt, for a fee that is well
// over what a fill of the tank comes to.

// How much more than a fill the tow wants for coming out.
const TOW_RISE = 1.6;

/// What the tow comes to for a tank that has run dry: well over a fill of it,
/// and up with the pumps in the rain. Nothing when the tank is not dry.
export function towFee(wet = 0) {
  const fill = fillPrice(0, wet);
  if (fill <= 0) return 0;

  return Math.round((fill * TOW_RISE) / 50) * 50;
}

/// The car is stood on the forecourt at the pumps: the tow comes out of the
/// cash, and nothing is taken until it is there. Returns what it came to, or 0
/// when there was nothing to pay it with.
export function towDeliver(state, wet = 0) {
  const fee = towFee(wet);
  const paid = Math.min(Math.max(0, Number(state.cash) || 0), fee);
  if (paid <= 0) return 0;

  state.cash -= paid;
  recordMoney(state, 'repairs', paid);

  saveProgress(state);
  return paid;
}



// ---- the speed camera on the strip ----------------------------------------
//
// What a pass through its beam comes to: a fine that goes on the week's page
// under the police, and a little more for every ten over the limit.

/// What a pass through the camera comes to. Nothing under the limit.
export function cameraFine(kmh, limit = 70) {
  const over = Math.max(0, Math.round(Number(kmh) || 0) - Math.max(0, limit));
  if (over <= 0) return 0;

  return 100 + Math.round(over / 10) * 30;
}



// ---- the fleet ------------------------------------------------------------
//
// Every car in the garage on one board, with what is in it and what it needs —
// the tank and the grime are only known for the car that is out, so they read
// as a dash for the ones standing in the shop.

/// Every car in the garage: its tank, its tyres, the grime on it and the dents
/// in it, what it comes to on the scales, the cage it carries, the weight bolted
/// back into it and the pressures its rear set is pumped to, and the one thing it
/// needs, if anything at all.
export function fleetCars(state, live = null) {
  return Object.keys(state.cars).map((id) => {
    const car = getCar(id);
    const levels = levelsFor(state, id);
    const held = isImpounded(state, id);

    const out = live !== null && live !== undefined && live.id === id;
    const fuel = out ? Math.max(0, Math.min(1, Number(live.fuel) || 0)) : null;
    const grime = out ? Math.max(0, Math.min(1, Number(live.grime) || 0)) : null;

    const ballast = ballastFor(state, id);
    const pressure = pressureFor(state, id);

    // What it needs, the pumps first: a tank under a quarter, a stock set of
    // tyres or the wash for the grime on it; then the weight bolted into it,
    // which a strip-out takes out, and the pressures it is set at, which a set of
    // stock ones puts back.
    let need = null;
    if (!held) {
      if (fuel !== null && fuel < 0.25) need = 'pumps';
      else if ((levels.tires ?? 0) <= 0) need = 'tyres';
      else if (grime !== null && grime > 0.5) need = 'wash';
      else if (ballast > 0) need = 'strip';
      else if (pressure !== 'stock') need = 'pressures';
    }

    return {
      id,
      name: car.name,
      plate: decalsFor(state, id).plate,
      fuel,
      tyres: (levels.tires ?? 0) / MAX_LEVEL,
      grime,
      damage: damageFor(state, id),
      // What it comes to on the scales, the cage it carries and what has gone
      // back into it, and the pressures the rear set is set at.
      weight: carWeight(state, id),
      cage: levels.cage ?? 0,
      ballast,
      trim: trimFor(state, id),
      pressure,
      active: state.active === id,
      held,
      need
    };
  });
}
