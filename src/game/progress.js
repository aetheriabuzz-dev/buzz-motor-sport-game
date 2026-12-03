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
  { key: 'cage', name: 'Roll cage', detail: 'Ties the car down, heavier', baseCost: 2200 },
  // A transbrake holds the car on the green harder, so it leaves the line
  // harder, at a cost of a little of the top end and more wear on the rear set.
  { key: 'transbrake', name: 'Transbrake', detail: 'Harder launch, less top end', baseCost: 2900 },
  // A delay box holds the car on the green a set moment, so a dial-in run is held
  // closer to its number at a cost of a slower reaction off the tree.
  { key: 'delay', name: 'Delay box', detail: 'Held off the green, slower reaction', baseCost: 3100 },
  // A scattershield holds the clutch in: a hard launch off the line is less
  // likely to let go and the car takes it harder, at a cost of weight on the
  // scales.
  { key: 'shield', name: 'Scattershield', detail: 'Holds the clutch in, heavier', baseCost: 3400 },
  // A line lock holds the front brakes on in the water box, so a burnout spins
  // the rear set alone and warms it quicker off the line, at a cost of weight on
  // the scales and a little of the rubber on every pass.
  { key: 'lock', name: 'Line lock', detail: 'Holds the fronts in the box, heavier', baseCost: 2100 },
  // A rev limiter holds the chip at the two-step, so a hard launch does not
  // boil the rear set and the car comes off the green cleaner, at a cost of a
  // little of the top end.
  { key: 'limiter', name: 'Rev limiter', detail: 'Holds the chip, less top end', baseCost: 2300 }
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
  super: 0, slicks: 0, gears: 0, tank: 0, bar: 0, cage: 0, transbrake: 0,
  delay: 0, shield: 0, lock: 0, limiter: 0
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
    // What came out of the lock-up at the yard, and the nights it is still
    // shut for after a car came out of it.
    barns: [],
    lockShut: 0,
    engines: {},
    kits: {},
    trims: {},
    decals: {},
    sponsors: {},
    miles: {},
    beaten: {},
    // The club of the strip's regulars, and the cruises run with them.
    club: { cruises: 0, laps: 0, rows: {} },
    series: null,
    spares: {},
    pressures: {},
    ballasts: {},
    corners: {},
    setupAt: 0,
    // The shift light beside the speed, on unless it has been put off, and the
    // rev counter under it, on unless it has been put off too.
    shiftLight: true,
    revCounter: true,
    oneSetWeek: -1,
    oneSetDone: true,
    oneSetRuns: 0,
    sealedWeek: -1,
    sealedDone: true,
    // The week the drive-in ran its late showing: one a week, and the screen goes
    // dark for good once the second feature is over.
    lateWeek: -1,
    // The night the diner's counter shut after an order was spilled on the road.
    plateNight: -1,
    driftBest: 0,
    burnoutBest: 0,
    jumpBest: 0,
    slalomBest: 0,
    sixtyBest: 0,
    sixtyCar: null,
    sixtyAt: 0,
    nightKey: -1,
    nightRuns: 0,
    nightBest: null,
    // The night the crew were last called up on each channel of the CB radio, or
    // where they have never been called up on it.
    radioNights: [null, null, null],
    // Every call made on the CB radio, newest first, with the channel, the car
    // that answered and what was said on it.
    callLog: [],
    week: 0,
    weekDone: CALENDAR.map(() => false),
    daybook: {},
    ladder: 0,
    // The grudge ladder: every rung taken off it, written in the record book,
    // and the night the whole of it was cleared.
    grudgeLog: [],
    grudgeCleared: 0,
    grudgeClearedWeek: 0,
    ledger: {},
    chapter: 0,
    wins: 0,
    races: 0,
    lastWin: null,
    worstWreck: 0,
    started: false
  };
}

/// The win up on the board over Crenshaw, cleaned down to what it reads: the
/// race it was, the clock it ran and the car that ran it. A win with no clock
/// on it is no win at all, so it is left empty rather than written blank.
function cleanWin(value) {
  if (!value || typeof value !== 'object') return null;

  const time = Math.max(0, Number(value.time) || 0);
  if (time <= 0) return null;

  return {
    track: typeof value.track === 'string' && value.track ? value.track : 'The city',
    time,
    car: typeof value.car === 'string' ? value.car : ''
  };
}

function merge(saved) {
  const base = freshProgress();
  const state = { ...base, ...saved };
  state.cars = { ...base.cars, ...(saved && saved.cars ? saved.cars : {}) };
  for (const car of [...CARS, ...BARNS, ...SWAP_CARS]) {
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
  state.sponsors = state.sponsors && typeof state.sponsors === 'object'
    && !Array.isArray(state.sponsors) ? { ...state.sponsors } : {};
  for (const key of Object.keys(state.sponsors)) {
    if (!state.cars[key] || !SPONSORS.some((firm) => firm.key === state.sponsors[key])) {
      delete state.sponsors[key];
    }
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
  // What came out of the lock-up is kept with the career, and a car the shop
  // does not have in it is not one that came out.
  state.barns = Array.isArray(state.barns)
    ? state.barns.filter((id, index, all) => state.cars[id] && barnCar(id)
      && all.indexOf(id) === index)
    : [];
  state.lockShut = Math.max(0, Math.round(Number(state.lockShut) || 0));
  state.chapter = Math.max(0, Math.min(CHAPTERS.length, Number(state.chapter) || 0));
  state.races = Math.max(0, Number(state.races) || 0);
  state.worstWreck = Math.max(0, Math.min(1, Number(state.worstWreck) || 0));
  state.beaten = state.beaten && typeof state.beaten === 'object' ? { ...state.beaten } : {};
  state.lastWin = cleanWin(state.lastWin);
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
  state.lateWeek = Number(state.lateWeek) || -1;
  state.plateNight = Number(state.plateNight) || -1;
  state.driftBest = Number(state.driftBest) || 0;
  state.burnoutBest = Number(state.burnoutBest) || 0;
  state.jumpBest = Number(state.jumpBest) || 0;
  state.slalomBest = Number(state.slalomBest) || 0;
  state.sixtyBest = Number(state.sixtyBest) || 0;
  state.sixtyAt = Number(state.sixtyAt) || 0;
  state.nightKey = Number(state.nightKey) || -1;
  state.nightRuns = Math.max(0, Number(state.nightRuns) || 0);
  state.radioNights = radioNights(state);
  state.callLog = callLog(state).calls;
  state.week = Number(state.week) || 0;
  if (!Array.isArray(state.weekDone) || state.weekDone.length !== CALENDAR.length) {
    state.weekDone = CALENDAR.map(() => false);
  }
  state.daybook = state.daybook && typeof state.daybook === 'object'
    && !Array.isArray(state.daybook) ? { ...state.daybook } : {};
  state.ladder = Math.max(0, Math.min(LADDER.length, Number(state.ladder) || 0));
  state.grudgeRung = Math.max(0, Math.round(Number(state.grudgeRung) || 0));
  state.grudgeCleared = Math.max(0, Math.round(Number(state.grudgeCleared) || 0));
  state.grudgeClearedWeek = Math.max(0, Math.round(Number(state.grudgeClearedWeek) || 0));
  if (!Array.isArray(state.grudgeLog)) state.grudgeLog = [];
  if (!Array.isArray(state.crewLog)) state.crewLog = [];
  state.crewRides = state.crewRides && typeof state.crewRides === 'object'
    && !Array.isArray(state.crewRides) ? { ...state.crewRides } : {};
  state.club = cleanClub(state.club);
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

// ---- the shift light ------------------------------------------------------
//
// A small amber light beside the speed on the HUD: it comes on at the revs the
// car should be let off at, and it can be put off and is kept with the career,
// so a player who does not want it is not shown it the next time they drive.

/// Whether the shift light on the HUD is on, unless it has been put off.
export function shiftLightOn(state) {
  return state.shiftLight !== false;
}

/// The shift light is put on or off, and the choice is kept with the career.
export function setShiftLight(state, on) {
  state.shiftLight = !!on;
  saveProgress(state);
  return state.shiftLight;
}

/// Whether the rev counter beside the speed is on, unless it has been put off.
export function revCounterOn(state) {
  return state.revCounter !== false;
}

/// The rev counter is put on or off, and the choice is kept with the career.
export function setRevCounter(state, on) {
  state.revCounter = !!on;
  saveProgress(state);
  return state.revCounter;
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

  // An old car out of the lock-up is only in the shop once it has come out.
  for (const barn of BARNS) {
    if (state.cars[barn.id]) cars.push(barn);
  }

  // A car bought off the rows at the swap meet is likewise only in the garage
  // once its owner has been paid for it.
  for (const car of SWAP_CARS) {
    if (state.cars[car.id]) cars.push(car);
  }

  return cars;
}

export function getCar(id) {
  return CARS.find((car) => car.id === id) ?? barnCar(id) ?? slipCar(id)
    ?? swapCar(id) ?? CARS[0];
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

  // The transbrake in it: each level holds the car on the green harder, so it
  // leaves the line harder at a cost of a little of the top end and a little
  // more wear on the rear set off every pass.
  const transbrake = levels.transbrake ?? 0;

  // The delay box in it: each level holds the car on the green a set moment, so
  // a run in the dial-in class is held closer to its number at a cost of a slower
  // reaction off the tree.
  const delayBox = levels.delay ?? 0;

  // The scattershield round the clutch: each level holds it in harder, so a hard
  // launch off the line takes harder and is less likely to let go.
  const shield = levels.shield ?? 0;

  // The line lock in it: each level holds the front brakes on in the water box,
  // so the burnout spins the rear set alone and the rubber goes off a little
  // faster on every pass for it.
  const lock = levels.lock ?? 0;

  // The rev limiter in it: each level holds the chip at the two-step, so a hard
  // launch does not boil the rear set, and it takes a little of the top end away.
  const limiter = levels.limiter ?? 0;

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
      * (1 - 0.012 * transbrake)
      * (1 - 0.012 * limiter)
      * (1 - damage * 0.18)
      * (1 + kit.topSpeed)
      * (1 + 0.015 * hard - 0.02 * soft),
    accel: motor.stats.accel
      * (1 + 0.085 * turbo)
      * (1 + 0.11 * blower)
      * (1 + 0.1 * gears)
      * (1 + 0.08 * transbrake)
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
    wheelieBar: bar,
    // What the rear set goes off by on every pass: a transbrake holding the car
    // on the green wears the rubber a little more, a level at a time, and a line
    // lock holding the fronts in the box does the same.
    tyreWear: 1 + 0.08 * transbrake + 0.05 * lock,
    // The moment the delay box holds the car on the green: it is taken off the
    // clock of the run and put onto the reaction off the tree.
    delay: 0.05 * delayBox,
    // The scattershield round the clutch, a level at a time: a hard launch off
    // the line takes harder with the clutch held in, and the share of a chance
    // it lets go that is left for it.
    shield,
    clutch: Math.max(0.12, 1 - 0.18 * shield),
    // The line lock on the front brakes, a level at a time: it holds the car in
    // the water box, so the rear set is spun on its own there.
    lock,
    // The rev limiter, a level at a time: it holds the chip at the two-step, so
    // the rear set is not boiled off the line.
    limiter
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
// The plate round the clutch that a level of the scattershield puts on a car, and
// the valve and lines a level of the line lock puts on it.
const SHIELD_WEIGHT = 24;
const LOCK_WEIGHT = 8;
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

/// What a car built to these figures comes to on the scales with nothing taken
/// out of it, no cage bolted in and nothing in the ballast box: the shell, the
/// driver in the seat and the figures it is built with. A car on the street is
/// weighed with them as it stands.
export function weighStats(stats) {
  return SHELL_WEIGHT
    + stats.topSpeed * 7
    + stats.grip * 12
    + DRIVER_WEIGHT;
}

/// What the car and the driver come to on the scales, with whatever has been
/// taken out of the car in the garage, the cage that has been bolted in, the
/// scattershield round the clutch, the line lock on the front brakes and the
/// weight the ballast box has put back in.
export function carWeight(state, id) {
  const car = getCar(id);
  const levels = levelsFor(state, id);
  const build = weighStats(car.stats)
    + (levels.cage ?? 0) * CAGE_WEIGHT
    + (levels.shield ?? 0) * SHIELD_WEIGHT
    + (levels.lock ?? 0) * LOCK_WEIGHT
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

// ---- the cars the crew ride in --------------------------------------------
//
// Each of the two cars that ride with the player can be put in any car in the
// shop: out on the road it wears that body, that stripe and that underglow, so the
// crew are called out in the car they were given. The choice is kept with the
// career, so it is still there the next time the game is opened.

/// The car of the shop one of the crew rides in, or null while it has been given
/// none and wears the paint of the car the player is driving instead. A car that
/// has gone to the impound yard is not one it can ride in.
export function crewRide(state, index) {
  const ride = state.crewRides ? state.crewRides[index] : undefined;
  if (typeof ride !== 'string') return null;
  if (!garageCars(state).some((car) => car.id === ride)) return null;
  if (isImpounded(state, ride)) return null;

  return ride;
}

/// One of the crew is put in a car of the shop, or taken back out of one when
/// the id is null: out on the road it wears that car rather than the player's.
/// A car sitting in the impound yard cannot be picked. Returns whether it was
/// kept.
export function setCrewRide(state, index, id) {
  if (index !== 0 && index !== 1) return false;

  if (!state.crewRides || typeof state.crewRides !== 'object'
      || Array.isArray(state.crewRides)) {
    state.crewRides = {};
  }

  if (id === null || id === undefined) {
    delete state.crewRides[index];
    saveProgress(state);
    return true;
  }

  if (!garageCars(state).some((car) => car.id === id)) return false;
  if (isImpounded(state, id)) return false;

  state.crewRides[index] = id;
  saveProgress(state);
  return true;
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


// ---- the livery -----------------------------------------------------------
//
// How a car is painted across its body: a second colour over the roof and the
// shoulders or down over the sills, a stripe along the doors, and a racing
// number on them. Each pick is kept with the car and charged once, so the
// livery is on the car out in the city and on it in a race.

export const LIVERY_SPLITS = [
  { key: 'stock', name: 'Stock', detail: 'One colour all over', price: 0 },
  { key: 'high', name: 'High', detail: 'The roof and the shoulders', price: 1500 },
  { key: 'low', name: 'Low', detail: 'The sills and the doors', price: 1500 }
];

export const LIVERY_STRIPES = [
  { key: 'none', name: 'None', detail: 'Bare doors', price: 0 },
  { key: 'thin', name: 'Thin', detail: 'One line down the doors', price: 700 },
  { key: 'thick', name: 'Thick', detail: 'A band down the doors', price: 1100 },
  { key: 'scalloped', name: 'Scalloped', detail: 'A run of chevrons', price: 1600 }
];

export const LIVERY_NUMBERS = [
  { number: '', name: 'None', price: 0 },
  { number: '07', name: '07', price: 350 },
  { number: '13', name: '13', price: 400 },
  { number: '24', name: '24', price: 450 },
  { number: '45', name: '45', price: 500 },
  { number: '77', name: '77', price: 600 }
];

/// What the car wears now: the split across the body, the stripe down the
/// doors and the number on them.
export function liveryFor(state, id) {
  const saved = (state.livery && state.livery[id]) || {};

  return {
    split: LIVERY_SPLITS.some((split) => split.key === saved.split) ? saved.split : 'stock',
    stripe: LIVERY_STRIPES.some((stripe) => stripe.key === saved.stripe)
      ? saved.stripe
      : 'none',
    number: LIVERY_NUMBERS.some((entry) => entry.number === saved.number)
      ? saved.number
      : ''
  };
}

/// What a draft livery would cost: every pick that is not already on the car
/// is charged at what it asks, and picking again what is already worn is free.
export function liveryCost(state, id, next) {
  const now = liveryFor(state, id);
  let cost = 0;

  if (next.split !== undefined && next.split !== now.split) {
    const split = LIVERY_SPLITS.find((entry) => entry.key === next.split);
    cost += split ? split.price : 0;
  }

  if (next.stripe !== undefined && next.stripe !== now.stripe) {
    const stripe = LIVERY_STRIPES.find((entry) => entry.key === next.stripe);
    cost += stripe ? stripe.price : 0;
  }

  if (next.number !== undefined && next.number !== now.number) {
    const number = LIVERY_NUMBERS.find((entry) => entry.number === next.number);
    cost += number ? number.price : 0;
  }

  return cost;
}

/// The livery is painted on the car. Returns whether the money was there.
export function buyLivery(state, id, next) {
  const cost = liveryCost(state, id, next);
  if (state.cash < cost) return false;

  if (cost > 0) {
    state.cash -= cost;
    recordMoney(state, 'livery', cost);
  }

  if (!state.livery) state.livery = {};
  state.livery[id] = liveryFor(state, id);

  const pick = state.livery[id];
  if (next.split !== undefined) {
    pick.split = LIVERY_SPLITS.some((entry) => entry.key === next.split) ? next.split : 'stock';
  }
  if (next.stripe !== undefined) {
    pick.stripe = LIVERY_STRIPES.some((entry) => entry.key === next.stripe)
      ? next.stripe
      : 'none';
  }
  if (next.number !== undefined) {
    pick.number = LIVERY_NUMBERS.some((entry) => entry.number === next.number)
      ? next.number
      : '';
  }

  saveProgress(state);
  return true;
}


// ---- the sponsor on the doors ---------------------------------------------
//
// Three firms put their sticker on the doors of a car for a price, each paying a
// small purse every race won and a bigger one for a strip win. The firm is kept
// with the car, so the sticker is seen on it in the city and in a race.

export const SPONSORS = [
  {
    key: 'fuel',
    name: 'Roughneck Fuel',
    price: 2200,
    race: 150,
    strip: 600,
    color: 0xffc23d
  },
  {
    key: 'tyre',
    name: 'Crenshaw Tyre',
    price: 3000,
    race: 220,
    strip: 800,
    color: 0x58e0ff
  },
  {
    key: 'detail',
    name: 'Slauson Detail',
    price: 3800,
    race: 300,
    strip: 1000,
    color: 0xff8a3d
  }
];

/// The firm whose sticker is on the doors of a car, or null when there is none.
export function sponsorFor(state, id) {
  const key = state.sponsors ? state.sponsors[id] : null;
  return SPONSORS.find((firm) => firm.key === key) ?? null;
}

/// What a firm's sticker comes to on the doors: the one the car already wears
/// is free, and any other is charged at what the firm asks.
export function sponsorCost(state, id, key) {
  const now = sponsorFor(state, id);
  if (now && now.key === key) return 0;

  const firm = SPONSORS.find((entry) => entry.key === key);
  return firm ? firm.price : 0;
}

/// The firm's sticker goes on the doors of the car. Returns whether the money
/// was there for it.
export function buySponsor(state, id, key) {
  const firm = SPONSORS.find((entry) => entry.key === key);
  if (!firm || !state.cars[id]) return false;

  const cost = sponsorCost(state, id, key);
  if (state.cash < cost) return false;

  if (cost > 0) {
    state.cash -= cost;
    recordMoney(state, 'parts', cost);
  }

  if (!state.sponsors) state.sponsors = {};
  state.sponsors[id] = firm.key;
  saveProgress(state);
  return true;
}

// ---- a paint job onto another car -----------------------------------------
//
// The paint bay can take the lot off the car in it — the body colour, the livery,
// the decals and the sponsor — and put it on another car the player owns, for a
// price. The car it goes on wears it in the city and in a race, because every
// one of them is read off that car in the save.

export const COPY_PRICE = 1200;

/// The other cars a paint job can be put on: everything in the shop but the car
/// in the bay, and none of them sitting in the yard.
export function copyCars(state) {
  return garageCars(state).filter((car) => car.id !== state.active
    && !isImpounded(state, car.id));
}

/// What putting the paint job of the car in the bay onto another one comes to:
/// the one price for the lot, and nothing on a car that is not in the shop.
export function copyPrice(state, id) {
  if (id === state.active) return 0;
  if (!state.cars[id]) return 0;
  if (isImpounded(state, id)) return 0;

  return COPY_PRICE;
}

/// The body colour, the livery, the decals and the sponsor of the car in the
/// bay are put on another car, and the price of the lot comes out of the cash.
/// Returns whether the money was there for it.
export function copyPaint(state, id) {
  const from = state.active;
  if (id === from) return false;
  if (!state.cars[id]) return false;
  if (isImpounded(state, id)) return false;

  const price = copyPrice(state, id);
  if (state.cash < price) return false;

  state.cash -= price;
  recordMoney(state, 'paint', price);

  // The body colour and the underglow, as the paint bay last left them.
  if (!state.paint) state.paint = {};
  const paint = paintFor(state, from);
  state.paint[id] = { color: paint.color, accent: paint.accent, glow: paint.glow };

  // The livery across the body, the stripe down the doors and the number on them.
  if (!state.livery) state.livery = {};
  state.livery[id] = { ...liveryFor(state, from) };

  // The plate on the back, the writing on the windscreen and its colour.
  if (!state.decals) state.decals = {};
  state.decals[id] = { ...decalsFor(state, from) };

  // The firm on the doors, or the doors cleaned off where there is no firm.
  const sponsor = sponsorFor(state, from);
  if (!state.sponsors) state.sponsors = {};
  if (sponsor) state.sponsors[id] = sponsor.key;
  else delete state.sponsors[id];

  saveProgress(state);
  return true;
}

/// What the firm on the doors pays for a race won, or the bigger purse it pays
/// for a win down the strip.
export function sponsorPurse(state, id, strip = false) {
  const firm = sponsorFor(state, id);
  if (!firm) return 0;

  return strip ? firm.strip : firm.race;
}

/// A race is won: the firm on the doors pays its purse into the cash, and it is
/// written on the week's page. Returns what it paid, or 0 for a car with no firm.
export function paySponsor(state, id, strip = false) {
  const purse = sponsorPurse(state, id, strip);
  if (purse <= 0) return 0;

  state.cash += purse;
  recordMoney(state, 'sponsor', purse);
  saveProgress(state);
  return purse;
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


// ---- the billboard over Crenshaw -------------------------------------------
//
// The shop's last win goes up on the board over Crenshaw: the race it was, the
// clock it ran and the car that ran it. It changes with every win, so the street
// reads the last one on the way through.

/// The win on the board over Crenshaw, or null when there has not been one.
export function lastWin(state) {
  return cleanWin(state.lastWin);
}

/// A win goes up on the board in place of the one before it. Returns true when
/// there was a win to put up.
export function recordWin(state, win) {
  const next = cleanWin(win);
  if (!next) return false;

  state.lastWin = next;
  saveProgress(state);
  return true;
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

  // A day in the yard brings the lock-up there closer to coming open again.
  state.lockShut = Math.max(0, Math.round(Number(state.lockShut) || 0) - 1);

  saveProgress(state);
  return gone;
}


// ---- the lock-up at the yard ----------------------------------------------
//
// A lock-up at the yard that comes open now and then with an old car under a
// sheet inside it. Nothing of the car is read from the street, so what is in it is
// paid for blind: it comes out into the garage with the panels dented, the paint
// tired and the motor the old one it was found with, and the parts and the paint
// bay bring it up like any other car. What came out of the lock-up is kept with
// the career, and the unit stands shut for a few nights after one of them goes.

export const LOCK_UP_PRICE = 1200;

// The nights the lock-up is shut after a car comes out of it, and how bent the
// panels are when one does.
const LOCK_UP_SHUT = 3;
const LOCK_UP_DENTS = 0.62;

// The old cars in the lock-up, in the order they come out of it. None of them is
// new: the paint is the tired colour it was last done in, and the figures are the
// old motor's, so the parts in the garage are all work it still needs.
export const BARNS = [
  {
    id: 'barn-coupe',
    name: 'Lock-Up Coupe',
    tag: 'Old',
    style: 'coupe',
    color: 0x4c443c,
    accent: 0x8a7a58,
    price: 0,
    value: 9000,
    stats: { topSpeed: 38, accel: 8.6, grip: 7.9, brake: 21, handling: 0.9 }
  },
  {
    id: 'barn-lowrider',
    name: 'Lock-Up Lowrider',
    tag: 'Old',
    style: 'lowrider',
    color: 0x3d5a51,
    accent: 0xb0a184,
    price: 0,
    value: 12000,
    stats: { topSpeed: 42, accel: 9.4, grip: 7.2, brake: 20, handling: 0.88 }
  },
  {
    id: 'barn-muscle',
    name: 'Lock-Up Muscle',
    tag: 'Old',
    style: 'muscle',
    color: 0x6a3a2e,
    accent: 0x9a8a6a,
    price: 0,
    value: 16000,
    stats: { topSpeed: 55, accel: 12.8, grip: 7.7, brake: 26, handling: 0.92 }
  }
];

/// The old car that came out of the lock-up, by the id it carries from then on.
export function barnCar(id) {
  return BARNS.find((car) => car.id === id) ?? null;
}

/// The cars that have come out of the lock-up, oldest first.
export function barnFinds(state) {
  if (!Array.isArray(state.barns)) return [];
  return state.barns.map((id) => barnCar(id)).filter(Boolean);
}

/// The nights the lock-up is still shut for.
function lockUpShut(state) {
  return Math.max(0, Math.round(Number(state.lockShut) || 0));
}

/// What the lock-up holds as it stands: whether it is open, what it costs to take
/// blind and how many old cars are still inside it. Nothing of them is read here,
/// because the sheet is over the car until it has been paid for.
export function lockUpInfo(state) {
  const left = Math.max(0, BARNS.length - barnFinds(state).length);

  return {
    open: left > 0 && lockUpShut(state) <= 0,
    shut: lockUpShut(state),
    price: LOCK_UP_PRICE,
    left
  };
}

/// The lock-up is paid for blind: the next old car comes out of it into the
/// garage, and the unit shuts for a few nights. Returns the id of the car that
/// came out, or null when there was nothing in it to take.
export function openLockUp(state) {
  const info = lockUpInfo(state);
  if (!info.open || state.cash < info.price) return null;

  const barn = BARNS[BARNS.length - info.left];
  if (!barn) return null;

  state.cash -= info.price;
  recordMoney(state, 'lockup', info.price);

  // It is an old car, not a new one: the panels stay bent in it and the parts
  // in the garage are what bring it up from there.
  state.cars[barn.id] = emptyLevels();
  if (!state.damage) state.damage = {};
  state.damage[barn.id] = LOCK_UP_DENTS;

  state.barns = [...barnFinds(state).map((car) => car.id), barn.id];
  state.lockShut = LOCK_UP_SHUT;
  saveProgress(state);

  return barn.id;
}


// ---- the motel off the strip ----------------------------------------------
//
// A room at the motel is let by the night for a small fee: the car is left in the
// lot while it rests, and goes back out with the motor and the rear set cold.

export const MOTEL_PRICE = 240;

/// What a room comes to on the night it is: a small fee for a car left in the
/// lot at the motel until it has rested.
export function motelPrice() {
  return MOTEL_PRICE;
}

/// The room is taken for the night: the fee comes out of the cash and onto the
/// week's page. Returns what was paid, or 0 when the cash does not reach it.
export function payMotel(state) {
  if (state.cash < MOTEL_PRICE) return 0;

  state.cash -= MOTEL_PRICE;
  recordMoney(state, 'motel', MOTEL_PRICE);
  saveProgress(state);
  return MOTEL_PRICE;
}


// ---- the diner on Crenshaw ------------------------------------------------
//
// A coffee at the counter is a few dollars: the heat the city has on the player
// comes down a little, the car is rested where it stands, and the money goes onto
// the week's page.

export const DINER_PRICE = 6;

/// What a coffee at the counter comes to, on the night it is.
export function dinerPrice() {
  return DINER_PRICE;
}

/// The coffee is bought: the money comes out of the cash and onto the week's
/// page. Returns what was paid, or 0 when the cash does not reach it.
export function payCoffee(state) {
  if (state.cash < DINER_PRICE) return 0;

  state.cash -= DINER_PRICE;
  recordMoney(state, 'diner', DINER_PRICE);
  saveProgress(state);
  return DINER_PRICE;
}


// ---- the payphone on Crenshaw ---------------------------------------------
//
// A call from the corner costs a few dollars: the rival on the other end comes
// out to the line at the strip for one run, with nothing staked on it.

export const PHONE_PRICE = 5;

/// What a call from the payphone comes to.
export function phonePrice() {
  return PHONE_PRICE;
}

/// The call is made: the money comes out of the cash. Returns what was paid, or
/// 0 when the cash does not reach it.
export function payPhone(state) {
  if (state.cash < PHONE_PRICE) return 0;

  state.cash -= PHONE_PRICE;
  saveProgress(state);
  return PHONE_PRICE;
}


// ---- the car-hop at the drive-in -----------------------------------------
//
// A plate brought to the car in the rows is a few dollars: the money comes out of
// the cash and onto the week's page.

export const CAR_HOP_PRICE = 8;

/// What a plate off the tray comes to.
export function carHopPrice() {
  return CAR_HOP_PRICE;
}

/// The plate is ordered: the money comes out of the cash and onto the week's page.
/// Returns what was paid, or 0 when the cash does not reach it.
export function payCarHop(state) {
  if (state.cash < CAR_HOP_PRICE) return 0;

  state.cash -= CAR_HOP_PRICE;
  recordMoney(state, 'carhop', CAR_HOP_PRICE);
  saveProgress(state);
  return CAR_HOP_PRICE;
}


// ---- a private showing at the drive-in ------------------------------------
//
// A few dollars at the board beside the way in puts the picture on for the player
// alone: the rows are left empty for it, and the money goes onto the week's page.

export const BOOKING_PRICE = 12;

/// What a private showing comes to.
export function bookingPrice() {
  return BOOKING_PRICE;
}

/// The showing is booked: the money comes out of the cash and onto the week's page.
/// Returns what was paid, or 0 when the cash does not reach it.
export function payBooking(state) {
  if (state.cash < BOOKING_PRICE) return 0;

  state.cash -= BOOKING_PRICE;
  recordMoney(state, 'drivein', BOOKING_PRICE);
  saveProgress(state);
  return BOOKING_PRICE;
}


// ---- plates out to the drive-in ------------------------------------------
//
// A takeaway order taken at the diner counter and run out to the rows before the food
// goes cold: the deposit comes out of the cash, the crowd pays for the tray when it
// arrives — more the hotter it is — and an order spilled on the road shuts the
// counter for the rest of the night.

export const PLATE_DEPOSIT = 8;

// How long a tray stays hot, what the crowd pays for one that arrives straight off
// the counter, and how much of that a tray arriving at the end of the clock is worth.
export const PLATE_HOT = 45;
const PLATE_PAY = 34;
const PLATE_FLOOR = 0.45;

// What a car still waiting at the counter adds to what a tray fetches: the crowd
// queued up at the diner after the picture pays over the odds for it.
export const PLATE_QUEUE_PAY = 4;
const PLATE_QUEUE_MOST = 8;

/// What the diner wants down for an order, and how long the tray stays hot.
export function platePrice() {
  return PLATE_DEPOSIT;
}

export function plateClock() {
  return PLATE_HOT;
}

/// Whether the counter is taking orders tonight: an order spilled on the road shuts
/// it until the next night comes round.
export function plateOpen(state) {
  return Number(state.plateNight) !== nightOfNow();
}

/// The order is taken: the deposit comes out of the cash. Returns what was paid, or
/// 0 when the cash does not reach it.
export function takePlateOrder(state) {
  if (state.cash < PLATE_DEPOSIT) return 0;

  state.cash -= PLATE_DEPOSIT;
  saveProgress(state);
  return PLATE_DEPOSIT;
}

/// What the crowd pays for a tray that took `elapsed` seconds to get to the rows:
/// the money for it off the counter, less a little for every second it spent on the
/// road.
export function platePays(elapsed) {
  const gone = Math.max(0, Math.min(1, (Number(elapsed) || 0) / PLATE_HOT));

  return Math.round(PLATE_PAY * (1 - (1 - PLATE_FLOOR) * gone));
}

/// The tray is in the rows: the crowd pays for it, and the money goes on the week's
/// page. A crowd queueing at the diner's counter pays a little over the odds for every
/// car still waiting there. Returns what was paid.
export function deliverPlates(state, elapsed, waiting = 0) {
  const queue = Math.max(0, Math.min(PLATE_QUEUE_MOST, Math.round(Number(waiting) || 0)));
  const paid = platePays(elapsed) + queue * PLATE_QUEUE_PAY;

  if (paid <= 0) return 0;

  state.cash += paid;
  recordMoney(state, 'plates', paid);
  saveProgress(state);
  return paid;
}

/// The order is spilled on the road — cold by the time it got there, or over the car
/// when the panels were bent. The deposit is gone and the counter shuts for the night.
export function spillPlates(state) {
  state.plateNight = nightOfNow();
  saveProgress(state);
}


// ---- the late showing at the drive-in ------------------------------------
//
// Once a week the picture at the drive-in is followed by a short second feature,
// run after the lot has cleared: only a car still stood in the rows gets to see it,
// and the screen goes dark for good when it is over.

/// Whether there is a late showing left in this week of the calendar.
export function lateShowOpen(state) {
  return Number(state.lateWeek) !== (Number(state.week) || 0);
}

/// The late showing has been run: it does not come back until the week turns over.
export function takeLateShow(state) {
  state.lateWeek = Number(state.week) || 0;
  saveProgress(state);
}


// ---- the car club in the garage -------------------------------------------
//
// The strip's regulars, and the nights out with them: a lap of Crenshaw run right
// round is written against the man leading the cruise, with the night it was made,
// so the club reads off the career as the cruises are run.

/// The club's page of the career, cleaned down to what it keeps: a row for every
/// regular with the laps cruised with him and the night of the last of them, and
/// how many cruises and laps the club has behind it.
function cleanClub(value) {
  const club = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const rows = club.rows && typeof club.rows === 'object' && !Array.isArray(club.rows)
    ? club.rows
    : {};

  const clean = {};

  for (const key of Object.keys(rows)) {
    const row = rows[key] && typeof rows[key] === 'object' ? rows[key] : {};

    clean[key] = {
      laps: Math.max(0, Math.round(Number(row.laps) || 0)),
      week: Math.max(0, Math.round(Number(row.week) || 0))
    };
  }

  return {
    cruises: Math.max(0, Math.round(Number(club.cruises) || 0)),
    laps: Math.max(0, Math.round(Number(club.laps) || 0)),
    rows: clean
  };
}

/// The club as it stands: the rows of the regulars, the one most cruised with,
/// and what the club comes to.
export function carClub(state) {
  const club = cleanClub(state.club);
  const rows = club.rows;

  let best = null;

  for (const key of Object.keys(rows)) {
    if (rows[key].laps <= 0) continue;
    if (best === null || rows[key].laps > rows[best].laps) best = key;
  }

  return {
    cruises: club.cruises,
    laps: club.laps,
    rows,
    best
  };
}

/// The regulars are out for another cruise: the club has run one more of them.
export function cruiseRun(state) {
  const club = cleanClub(state.club);
  club.cruises += 1;
  state.club = club;
  saveProgress(state);
  return club.cruises;
}

/// A lap of Crenshaw is run with the regulars: it goes against the man leading it,
/// with the night it was made.
export function cruiseLap(state, id) {
  if (!id) return 0;

  const club = cleanClub(state.club);
  const row = club.rows[id] ?? { laps: 0, week: 0 };

  row.laps += 1;
  row.week = Math.max(0, Math.round(Number(state.week) || 0));
  club.rows[id] = row;
  club.laps += 1;

  state.club = club;
  saveProgress(state);
  return row.laps;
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

    // The shop buys the shot of the week the calendar has just ended.
    payShotOfWeek(state);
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

/// The night of the week it is now, as the calendar counts them: which of the seven
/// it is, the day as the calendar names it, and how many of them have been run.
export function tonight(state) {
  const done = calendarWeek(state).filter(Boolean).length;
  const index = Math.max(0, Math.min(CALENDAR.length - 1, done));

  return {
    index,
    day: CALENDAR[index].day,
    run: done,
    total: CALENDAR.length
  };
}

/// What the strip is running tonight, as the week's nights come round: the test and
/// tune night, the grudge night, or the ladder on any other.
export function stripTonight(state) {
  if (isTestNight(state)) {
    return { name: 'Test and tune', when: 'The line open, nothing staked' };
  }

  if (isGrudgeNight(state)) {
    return { name: 'Grudge night', when: 'The ladder, a rung at a time' };
  }

  return { name: 'The night ladder', when: 'Until the last run of the night' };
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


// ---- the grudge ladder at the strip ----------------------------------------
//
// Once a week the strip runs its grudge night as a ladder: the rivals already
// beaten are called out one after another, a rung at a time, with the stake on
// each rung a little bigger than the one under it. The stake comes in on a rung
// won and goes out of the pocket on one lost, and a rung lost leaves the ladder
// done until it is run again from the bottom. The board beside the tree reads
// which rung is on and what it pays.

// The night of the week the grudge ladder is on, counting Monday as 0: the fifth
// of them, once a week.
const GRUDGE_NIGHT = 4;

// What the bottom rung is run for, and what each rung above it adds to it.
const GRUDGE_STAKE = 300;
const GRUDGE_RISE = 150;

// How the rival who was beaten down the strip lines up again: a little slower off
// the green and a little softer up the strip than the car in the other lane.
const GRUDGE_LAUNCH = 0.4;
const GRUDGE_PACE = 0.98;

/// True on the grudge night, once a week, when the strip runs its ladder.
export function isGrudgeNight(state) {
  const done = Array.isArray(state.weekDone) ? state.weekDone : [];
  return done.filter(Boolean).length === GRUDGE_NIGHT;
}

/// The rivals the ladder runs against: every one already beaten down the strip, in
/// the order the rematch board lists them.
export function grudgeRivals(state) {
  return beatenRivals(state).map((chapter) => ({
    id: chapter.id,
    name: chapter.race.rival,
    style: chapter.race.rivalStyle,
    color: chapter.race.rivalColor,
    accent: chapter.race.rivalAccent,
    launch: GRUDGE_LAUNCH,
    pace: GRUDGE_PACE
  }));
}

/// The ladder as it stands: whether the night is on, how many rungs it has and how
/// many of them are taken, the rung on now — the rival called out for it and what
/// is on the line — or null once every rung has been taken, and what the top pays.
export function grudgeInfo(state) {
  const rivals = grudgeRivals(state);
  const total = rivals.length;
  const taken = Math.max(0, Math.min(total, Math.round(Number(state.grudgeRung) || 0)));
  const night = isGrudgeNight(state);
  const live = taken < total ? rivals[taken] : null;

  return {
    night,
    rivals,
    // Every rung of the ladder, from the bottom up: the rival called out for it
    // and the stake on the line with it, a little bigger on each rung above.
    stakes: rivals.map((entry, index) => ({
      ...entry,
      index,
      stake: GRUDGE_STAKE + GRUDGE_RISE * index,
      taken: index < taken
    })),
    total,
    taken,
    // The rung on now: the rival and the stake, a rise bigger on every rung above.
    rung: live
      ? { ...live, index: taken, stake: GRUDGE_STAKE + GRUDGE_RISE * taken }
      : null,
    // What the top of the ladder pays for the run on it.
    pays: total > 0 ? GRUDGE_STAKE + GRUDGE_RISE * (total - 1) : 0,
    // The ladder is run once a week, and only while there is a rung to run.
    on: night && !!live
  };
}

/// A rung is won off the line: the next rival is called out on the one above it.
/// Returns true while there is a rung left above the one that was taken.
export function winGrudgeRung(state, run = null) {
  const info = grudgeInfo(state);
  if (!info.on) return false;

  // The rung that was taken is written in the record book: the rival it was
  // taken off, the stake on the line and the clock it was run in.
  const time = Math.max(0, Number(run && run.time) || 0);
  if (time > 0) {
    const entry = {
      name: String((run && run.name) || info.rung.name),
      stake: Math.max(0, Math.round(Number(run && run.stake) || info.rung.stake) || 0),
      time,
      at: Date.now()
    };

    state.grudgeLog = [entry, ...grudgeBook(state).entries].slice(0, GRUDGE_KEPT);
  }

  state.grudgeRung = info.taken + 1;

  // The whole ladder is cleared: the night it was cleared is written across the
  // top of the record book.
  if (state.grudgeRung >= info.total) {
    state.grudgeCleared = Math.max(0, Math.round(Number(state.grudgeCleared) || 0)) + 1;
    state.grudgeClearedWeek = Math.max(0, Math.round(Number(state.week) || 0));
  }

  saveProgress(state);
  return state.grudgeRung < info.total;
}

/// A rung is lost, and the ladder is done until it is run again from the bottom.
export function loseGrudgeRung(state) {
  state.grudgeRung = 0;
  saveProgress(state);
  return true;
}


// ---- the grudge record book in the garage -----------------------------------
//
// Every rung of the grudge ladder the shop has taken, written down: the rival it
// was taken off, the stake on the line and the clock it was run in, the newest
// at the top. A night the whole ladder was cleared is written in gold across the
// top of the book.

// How many rungs are kept in the book: the newest of them.
const GRUDGE_KEPT = 40;

/// The record book as it stands: every rung taken off the ladder newest first,
/// the rung that is on now, and the night the whole ladder was cleared.
export function grudgeBook(state) {
  const info = grudgeInfo(state);
  const kept = Array.isArray(state.grudgeLog) ? state.grudgeLog : [];

  const entries = kept
    .filter((entry) => entry && typeof entry.name === 'string'
      && typeof entry.time === 'number' && entry.time > 0)
    .slice(0, GRUDGE_KEPT)
    .map((entry) => ({
      name: entry.name,
      stake: Math.max(0, Math.round(Number(entry.stake) || 0)),
      time: entry.time,
      at: Number(entry.at) || 0
    }));

  return {
    entries,
    taken: info.taken,
    total: info.total,
    rung: info.rung,
    cleared: Math.max(0, Math.round(Number(state.grudgeCleared) || 0)),
    clearedWeek: Math.max(0, Math.round(Number(state.grudgeClearedWeek) || 0))
  };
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
  state.trapAt = Date.now();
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
export function setSixtyBest(state, seconds, car = null) {
  const time = Number(seconds);
  if (!Number.isFinite(time) || time <= 0) return false;

  const best = stripSixty(state);
  if (best > 0 && time >= best) return false;

  state.sixtyBest = Math.round(time * 100) / 100;
  state.sixtyCar = car ? String(car) : null;
  state.sixtyAt = Date.now();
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
    path: Array.isArray(path) ? path.slice() : [],
    at: Date.now()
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



// ---- the night at the strip -----------------------------------------------
//
// Every pass made at the strip is counted against the night it was made on, and
// the most runs ever made in one night are kept with the career, with the car
// that ran the last of them.

// How long a night at the strip runs for: every pass made within the same few
// hours counts against the same night.
const NIGHT_MS = 4 * 60 * 60 * 1000;

/// Which night it is, counting from the first one there ever was.
function nightOfNow() {
  return Math.floor(Date.now() / NIGHT_MS);
}

/// The most runs ever made in one night — { runs, car, at } — or a night with
/// none made on it.
export function nightBest(state) {
  const best = state.nightBest;
  if (!best || typeof best.runs !== 'number') return { runs: 0, car: null, at: 0 };

  return {
    runs: Math.max(0, best.runs),
    car: best.car ? String(best.car) : null,
    at: Number(best.at) || 0
  };
}

/// A pass has been made at the strip: it is counted against the night it was
/// made on, and the most runs in a night is kept with the career when it is the
/// most ever made. Returns the number of runs made tonight.
export function countNightRun(state, car = null) {
  const night = nightOfNow();
  if (Number(state.nightKey) !== night) {
    state.nightKey = night;
    state.nightRuns = 0;
  }

  state.nightRuns = Math.max(0, Number(state.nightRuns) || 0) + 1;

  if (state.nightRuns > nightBest(state).runs) {
    state.nightBest = {
      runs: state.nightRuns,
      car: car ? String(car) : null,
      at: Date.now()
    };
  }

  saveProgress(state);
  return state.nightRuns;
}

// A night at the strip takes a set number of passes: when the last of them has
// come through the line the strip is closed by it until the night turns over.
export const NIGHT_LIMIT = 12;

/// The night at the strip as it stands: how many passes have been made on it,
/// how many it takes, and whether its last run has been made.
export function nightInfo(state) {
  const night = nightOfNow();
  const made = Number(state.nightKey) === night
    ? Math.max(0, Number(state.nightRuns) || 0)
    : 0;

  return {
    runs: made,
    limit: NIGHT_LIMIT,
    closed: made >= NIGHT_LIMIT
  };
}



// ---- the hall of fame in the shop -----------------------------------------
//
// What the strip has come to, kept with the career: the quickest quarter mile,
// the quickest pass through the trap, the quickest sixty feet off the line and
// the most runs made in a night, each with the car that ran it and when it was
// set. The hall reads them newest first, so what was set last stands at the top.

/// The car that ran the quickest sixty feet off the line, or null.
export function sixtyCar(state) {
  return state.sixtyCar ? String(state.sixtyCar) : null;
}

/// The hall of fame as it stands: the strip's records newest first with the car
/// that ran each of them, how many are kept and how many of them the player
/// holds.
export function hallOfFame(state) {
  const quarter = stripBest(state);
  const quickest = quarter && quarter.time > 0 ? quarter.time : 0;
  const trap = trapBest(state);
  const sixty = stripSixty(state);
  const night = nightBest(state);

  const records = [
    {
      name: 'Quickest quarter mile',
      held: quickest > 0,
      value: quickest > 0 ? `${quickest.toFixed(2)}s` : '—',
      car: quickest > 0 ? quarter.car || null : null,
      at: quickest > 0 ? Number(state.stripBest.at) || 0 : 0
    },
    {
      name: 'Quickest through the trap',
      held: trap > 0,
      value: trap > 0 ? `${trap} km/h` : '—',
      car: trap > 0 ? trapCar(state) : null,
      at: trap > 0 ? Number(state.trapAt) || 0 : 0
    },
    {
      name: 'Quickest sixty feet',
      held: sixty > 0,
      value: sixty > 0 ? `${sixty.toFixed(2)}s` : '—',
      car: sixty > 0 ? sixtyCar(state) : null,
      at: sixty > 0 ? Number(state.sixtyAt) || 0 : 0
    },
    {
      name: 'Most runs in a night',
      held: night.runs > 0,
      value: night.runs > 0 ? `${night.runs} run${night.runs === 1 ? '' : 's'}` : '—',
      car: night.runs > 0 ? night.car : null,
      at: night.runs > 0 ? night.at : 0
    }
  ];

  // Newest first: a record nobody has set goes to the bottom of the hall.
  records.sort((a, b) => b.at - a.at);

  return {
    records,
    kept: records.length,
    yours: records.filter((record) => record.held).length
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

/// A shot is kept on top of the album. Only the last handful are held, so the
/// oldest go — but never the shot pinned to the wall of the shop, which is kept
/// until another is pinned in its place or it is thrown away.
export function addShot(shot) {
  const shots = albumShots().slice();
  shots.unshift({ ...shot, id: `${Date.now()}-${shots.length}` });

  const kept = shots.slice(0, ALBUM_MAX);
  const pinned = shots.find((entry) => entry.pinned && !kept.includes(entry));
  if (pinned) kept[ALBUM_MAX - 1] = pinned;

  albumCache = kept;
  saveAlbum(albumCache);
  return albumCache;
}

/// A shot is taken out of the album for good.
export function removeShot(id) {
  albumCache = albumShots().filter((shot) => shot.id !== id);
  saveAlbum(albumCache);
  return albumCache;
}

/// The shot pinned to the wall of the shop, or null when none is: the wall
/// hangs that one instead of the newest shot in the album.
export function albumPin() {
  return albumShots().find((shot) => shot.pinned) ?? null;
}

/// A shot is pinned to the wall of the shop, and every other one unpinned, so
/// the wall keeps it there until another is pinned. It is kept with the album
/// save, so the wall comes back to it the next time the game is opened.
export function pinShot(id) {
  const shots = albumShots();
  if (!shots.some((shot) => shot.id === id)) return albumCache;

  albumCache = shots.map((shot) => {
    const pinned = shot.id === id;
    if (!!shot.pinned === pinned) return shot;
    return { ...shot, pinned };
  });
  saveAlbum(albumCache);
  return albumCache;
}

// What a shot in the album is worth to a buyer and scores in its week: a little
// for any shot, more for the car it was of, and more again for a place the city
// watches. A shot taken off a pass at the strip is worth the most to a buyer, and
// one taken off a record is the shot the shop looks at all week. A shot taken
// with the crew out on the road is worth a little more to a buyer, and the
// magazine pays its share of that, so the crew are worth having in the picture.
const SHOT_BASE = 50;
const SHOT_SCORE_BASE = 40;
const SHOT_RUN = 120;
const SHOT_RECORD = 300;
const SHOT_PLACE = 80;
const SHOT_CREW = 60;
const SHOT_PLACES = {
  'The shop': 30,
  'The drift lot': 90,
  'The police yard': 70,
  'Harbor Gateway': 120
};

// What the shop pays for the shot of the week when the week turns over.
const SHOT_OF_WEEK = 400;

/// The week of the calendar the career is in: a shot taken since the last turn
/// of the week is judged in it, and the shots before it are greyed out.
export function albumWeek(state) {
  return Number(state.week) || 0;
}

// The channels on the CB radio: the shop, the strip and the harbour, each called
// up on its own so the board reads when every one of them was last used.
export const RADIO_CHANNELS = 3;

/// The night the crew were last called up on each channel of the CB radio, or
/// null where they have never been called up on it. A night of a week that has
/// gone by is still read as the night it was, so the board never forgets a call.
export function radioNights(state) {
  const nights = state && Array.isArray(state.radioNights) ? state.radioNights : [];
  const kept = [];

  for (let index = 0; index < RADIO_CHANNELS; index += 1) {
    const night = nights[index];
    kept.push(night === null || night === undefined
      ? null
      : Math.max(0, Math.round(Number(night) || 0)));
  }

  return kept;
}

/// The crew have been called up on a channel: the night of the week is written
/// with it, so the board reads the night each one was last used on.
export function radioCalled(state, index) {
  if (!state || index < 0 || index >= RADIO_CHANNELS) return;

  const nights = radioNights(state);
  nights[index] = albumWeek(state);
  state.radioNights = nights;
}

// ---- the call log in the garage --------------------------------------------
//
// Every call made on the CB radio is written down: the channel it was made on, the
// car of the crew that answered, what they said on it, and the night and the hour
// of it. The rows are kept with the career, newest first, so a night on the radio
// is read back long after it was made.

// How many calls the log keeps: the newest of them, so a night long past is dropped
// off the bottom of the log rather than kept for ever.
const CALL_LOG_KEPT = 100;

/// The call log as it stands: every call made on the radio, newest first, on the
/// channel it was made on and with the car that answered, what they said and the
/// night and the hour. Also what the log has come to: how many calls this week has
/// come to across the channels, and which of them was used most.
export function callLog(state) {
  const kept = state && Array.isArray(state.callLog) ? state.callLog : [];
  const week = albumWeek(state);

  const calls = kept
    .filter((row) => row && Number(row.channel) >= 0
      && Number(row.channel) < RADIO_CHANNELS)
    .map((row) => ({
      channel: Math.round(Number(row.channel) || 0),
      car: String(row.car ?? '').trim() || 'The crew',
      said: String(row.said ?? '').trim(),
      night: Math.max(0, Math.round(Number(row.night) || 0)),
      hour: Math.max(0, Math.min(23, Math.round(Number(row.hour) || 0)))
    }));

  // What this week has come to: the calls made since the week turned, and which
  // channel of the three they went out on most.
  const before = calls.filter((row) => row.night === week);
  const counts = [];

  for (let index = 0; index < RADIO_CHANNELS; index += 1) {
    counts.push(before.filter((row) => row.channel === index).length);
  }

  let most = 0;
  for (let index = 1; index < counts.length; index += 1) {
    if (counts[index] > counts[most]) most = index;
  }

  return {
    calls,
    weekCalls: before.length,
    most: counts[most] > 0 ? most : null
  };
}

/// A call is made on the radio: the channel it was made on, the car that answered
/// and what it said, written on the top of the log with the night the career is in
/// and the hour of the night. Returns the log as it stands.
export function loggedCall(state, entry) {
  if (!state || !entry) return null;

  const row = {
    channel: Math.max(0, Math.min(RADIO_CHANNELS - 1, Math.round(Number(entry.channel) || 0))),
    car: String(entry.car ?? '').trim() || 'The crew',
    said: String(entry.said ?? '').trim(),
    night: albumWeek(state),
    hour: Math.max(0, Math.min(23, Math.round(Number(entry.hour) || 0))),
    at: Date.now()
  };

  state.callLog = [row, ...callLog(state).calls].slice(0, CALL_LOG_KEPT);

  return callLog(state);
}

/// The place a shot was taken scores on its own: the strip and the drift lot are
/// the places the city watches, and the shop's own forecourt is not.
function shotPlaceScore(shot) {
  return SHOT_PLACES[String(shot.place ?? '').split(' · ')[0]] ?? SHOT_PLACE;
}

/// What the car in a shot is worth to a buyer or in the week: a share of what
/// the trade would give for it, so a car with money in it is worth more.
function shotCarScore(state, shot) {
  const car = garageCars(state).find((entry) => entry.name === shot.car);
  return car ? Math.round(sellValue(state, car.id) * 0.01) : 0;
}

/// What a buyer will give for a shot in the album, by the car in it, the place
/// it was taken, whether it came off a race or a pass at the strip, and whether
/// the crew were out on the road in it. The magazine pays its share of this, so
/// a shot with the crew in it goes for a little more to both.
export function shotWorth(state, shot) {
  if (!shot) return 0;

  let worth = SHOT_BASE + shotPlaceScore(shot) + shotCarScore(state, shot);
  if (shot.run) worth += SHOT_RUN;
  if (shot.crew) worth += SHOT_CREW;

  return Math.round(worth / 10) * 10;
}

/// What a shot scores in the week it was taken in, by the car in it, the place
/// it was taken and whether it came off a record.
export function shotScore(state, shot) {
  if (!shot) return 0;

  let score = SHOT_SCORE_BASE + shotPlaceScore(shot) + shotCarScore(state, shot);
  if (shot.record) score += SHOT_RECORD;

  return Math.round(score / 10) * 10;
}

/// The shots in the album as the shop judges them this week: the shot of the
/// week first, the rest of the week's shots under it by score, and the shots of
/// the weeks before them greyed out and newest first under those.
export function albumJudged(state) {
  const week = albumWeek(state);

  const scored = albumShots().map((shot) => ({
    shot,
    week: Number(shot.week) || 0,
    score: shotScore(state, shot),
    worth: shotWorth(state, shot)
  }));

  const fresh = scored.filter((entry) => entry.week === week);
  const older = scored.filter((entry) => entry.week !== week);

  fresh.sort((a, b) => b.score - a.score);
  older.sort((a, b) => (Number(b.shot.at) || 0) - (Number(a.shot.at) || 0));

  return {
    week,
    shots: [
      ...fresh.map((entry, index) => ({ ...entry, best: index === 0, old: false })),
      ...older.map((entry) => ({ ...entry, best: false, old: true }))
    ]
  };
}

/// The week has turned over: the shop buys the shot of the week taken in the
/// week that has just ended, paying its purse into the cash and onto the page.
/// Returns what it paid, or 0 for a week with no shots in it.
export function payShotOfWeek(state) {
  const week = (Number(state.week) || 0) - 1;

  const best = albumShots()
    .filter((shot) => (Number(shot.week) || 0) === week)
    .map((shot) => ({ shot, score: shotScore(state, shot) }))
    .sort((a, b) => b.score - a.score)[0];

  if (!best) return 0;

  state.cash += SHOT_OF_WEEK;
  recordMoney(state, 'shotweek', SHOT_OF_WEEK);
  saveProgress(state);

  return SHOT_OF_WEEK;
}

/// A shot in the album is sold to a buyer: what it is worth comes into the
/// cash and onto the week's page, and the shot is taken out of the album for
/// good. Returns what it went for, or 0 when there was no shot to sell.
export function sellShot(state, id) {
  const shots = albumShots();
  const shot = shots.find((entry) => entry.id === id);
  if (!shot) return 0;

  const price = shotWorth(state, shot);

  state.cash += price;
  recordMoney(state, 'shots', price);
  saveProgress(state);

  albumCache = shots.filter((entry) => entry.id !== id);
  saveAlbum(albumCache);

  return price;
}

// What the magazine pays for a shot in the album, against the shop's own buyer:
// more than it, so a good week's best picture is worth selling on.
const MAGAZINE_SHARE = 1.6;

/// What the magazine pays for a shot in the album: more than the shop's own
/// buyer gives for it.
export function magazinePrice(state, shot) {
  if (!shot) return 0;

  return Math.round(shotWorth(state, shot) * MAGAZINE_SHARE / 10) * 10;
}

/// The shot of the week in the album is sold to the magazine: what it pays
/// comes into the cash and onto the week's page, and the shot stays in the
/// album with the magazine's buyer taken off it, so the shop's own offer is the
/// only one left on it. Returns what it paid, or 0 for a shot the magazine
/// has already taken.
export function sellShotToMagazine(state, id) {
  const shots = albumShots();
  const shot = shots.find((entry) => entry.id === id);
  if (!shot || shot.magazine) return 0;

  const price = magazinePrice(state, shot);

  state.cash += price;
  recordMoney(state, 'magazine', price);
  saveProgress(state);

  albumCache = shots.map((entry) => (
    entry.id === id ? { ...entry, magazine: true } : entry
  ));
  saveAlbum(albumCache);

  return price;
}


// ---- the crew's logbook in the garage --------------------------------------
//
// Every thing the crew did out on the road is written down: the fill they take
// at the pumps and what it came to, the cruiser they pull over for at the kerb,
// the flash of their lamps, the lap of the city ridden with them and the shots
// taken with them in the album. The rows are kept with the career, newest first,
// so the logbook reads the night back as it was lived.

/// How every thing the crew do is written on its row: the small symbol beside
/// what it was, and what it was.
export const CREW_LOG_KINDS = {
  fill: { mark: 'F', name: 'Fill at the pumps' },
  kerb: { mark: 'P', name: 'Pulled over for a cruiser' },
  flash: { mark: 'L', name: 'Flashed their lamps' },
  lap: { mark: 'C', name: 'A lap of the city' },
  shot: { mark: 'S', name: 'A shot with them in it' },
  lift: { mark: 'D', name: 'Drove you home from the yard' },
  coffee: { mark: 'K', name: 'A coffee at the counter' },
  picture: { mark: 'R', name: 'Went to the picture at the drive-in' }
};

// How many rows the logbook keeps: the newest of them, so a night long past is
// dropped off the bottom of the book rather than kept for ever.
const CREW_LOG_KEPT = 60;

/// The logbook as it stands: every row written in it, newest first.
export function crewLog(state) {
  const kept = Array.isArray(state.crewLog) ? state.crewLog : [];

  return kept
    .filter((row) => row && CREW_LOG_KINDS[row.kind])
    .map((row) => ({
      kind: row.kind,
      mark: CREW_LOG_KINDS[row.kind].mark,
      what: CREW_LOG_KINDS[row.kind].name,
      cost: Math.max(0, Math.round(Number(row.cost) || 0)),
      place: String(row.place ?? '').trim() || 'Compton',
      night: Math.max(0, Math.round(Number(row.night) || 0)),
      hour: Math.max(0, Math.min(23, Math.round(Number(row.hour) || 0)))
    }));
}

/// A thing the crew did out on the road is written in the logbook: what it was,
/// what it came to where that is money, the place it happened in and the hour.
/// The night is the week the career is in, so the rows keep to their night.
/// Returns the book as it stands, or null for a thing it does not keep.
export function logCrew(state, entry) {
  if (!entry || !CREW_LOG_KINDS[entry.kind]) return null;

  const row = {
    kind: entry.kind,
    cost: Math.max(0, Math.round(Number(entry.cost) || 0)),
    place: String(entry.place ?? '').trim() || 'Compton',
    night: Math.max(0, Math.round(Number(state.week) || 0)),
    hour: Math.max(0, Math.min(23, Math.round(Number(entry.hour) || 0))),
    at: Date.now()
  };

  state.crewLog = [row, ...crewLog(state)].slice(0, CREW_LOG_KEPT);
  saveProgress(state);

  return crewLog(state);
}

/// The logbook as the garage reads it: the rows of one night kept together
/// under that night's heading, newest first; and what this week has come to
/// across the fills, the cruisers they pulled over for and the laps ridden.
export function logBook(state) {
  const rows = crewLog(state);
  const week = Number(state.week) || 0;

  const nights = [];
  for (const row of rows) {
    let night = nights.find((entry) => entry.night === row.night);
    if (!night) {
      night = { night: row.night, rows: [] };
      nights.push(night);
    }
    night.rows.push(row);
  }

  const thisWeek = rows.filter((row) => row.night === week);

  return {
    entries: rows,
    nights,
    week,
    fills: thisWeek.filter((row) => row.kind === 'fill').length,
    pullOvers: thisWeek.filter((row) => row.kind === 'kerb').length,
    laps: thisWeek.filter((row) => row.kind === 'lap').length
  };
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
  { key: 'livery', name: 'The livery', detail: 'A split and a number', flow: 'out' },
  { key: 'repairs', name: 'Repairs', detail: 'Bodywork', flow: 'out' },
  { key: 'fuel', name: 'Fuel', detail: 'The gas station', flow: 'out' },
  { key: 'fines', name: 'Fines', detail: 'The police', flow: 'out' },
  { key: 'auction', name: 'Auction', detail: 'Taken at the yard', flow: 'out' },
  { key: 'auctionBuys', name: 'Auction buys', detail: 'Off the block', flow: 'out' },
  { key: 'lockup', name: 'The lock-up', detail: 'Taken blind', flow: 'out' },
  { key: 'swapmeet', name: 'The swap meet', detail: 'A car out of the rows', flow: 'out' },
  { key: 'snackbar', name: 'The snack bar', detail: 'A bag of popcorn', flow: 'in' },
  { key: 'motel', name: 'The motel', detail: 'A room for the night', flow: 'out' },
  { key: 'diner', name: 'The diner', detail: 'A coffee at the counter', flow: 'out' },
  { key: 'carhop', name: 'The car-hop', detail: 'A plate in the rows', flow: 'out' },
  { key: 'drivein', name: 'The drive-in', detail: 'A private showing', flow: 'out' },
  { key: 'plates', name: 'Plates run', detail: 'Out to the drive-in', flow: 'in' },
  { key: 'sponsor', name: 'The sponsor', detail: 'Purses paid', flow: 'in' },
  { key: 'trailer', name: 'Snack trailer', detail: 'Between runs', flow: 'in' },
  { key: 'gate', name: 'The gate', detail: 'Slips sold', flow: 'in' },
  { key: 'crew', name: 'Crew', detail: 'A quick change', flow: 'in' },
  { key: 'shots', name: 'Shots', detail: 'Sold out of the album', flow: 'in' },
  { key: 'magazine', name: 'The magazine', detail: 'A week at its best', flow: 'in' },
  { key: 'shotweek', name: 'Shot of the week', detail: 'Bought by the shop', flow: 'in' }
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

// ---- the race day programme at the strip ------------------------------------
//
// The programme for a night at the strip: every car that could come down it, with
// the rival in it, the car it brings, what it comes to on the scales, the cage it
// carries and the set its rear wheels are pumped to, and the class it runs in. The
// player's own car is at the top of it. A car over what the class allows is read
// with what it has to lose, and the bottom carries the class limit and what the
// night pays.

/// The car a rival of that style brings: one out of the shop, as the programme
/// names it.
function rivalCar(style) {
  const car = CARS.find((entry) => entry.style === style);
  return car ? car.name : 'A car off the street';
}

/// What a car of those figures comes to on the scales at the strip, run by a
/// rival whose tune is `pace` of the player's: a slower car is heavier for it.
function rivalWeight(stats, pace) {
  return Math.round(weighStats({
    topSpeed: stats.topSpeed * (Number(pace) || 1),
    grip: stats.grip
  }));
}

/// Tonight's entries at the strip, on the night that is on: the player's own car
/// at the top of it, every rival already beaten, the rung of the ladder on, and
/// the champion when the ladder is cleared under him. Every entry is weighed
/// against the car being driven, so the programme reads the class on the car out.
export function programmeSheet(state) {
  const car = activeCar(state);
  const id = car.id;
  const levels = levelsFor(state, id);
  const stats = carStats(state, id);

  const entries = [{
    name: PLAYER,
    car: car.name,
    weight: carWeight(state, id),
    cage: levels.cage ?? 0,
    pressure: pressureFor(state, id),
    you: true
  }];

  for (const chapter of beatenRivals(state)) {
    const race = chapter.race;
    if (!race || !race.rivalStats) continue;

    entries.push({
      name: race.rival,
      car: rivalCar(race.rivalStyle),
      weight: rivalWeight(race.rivalStats, 1),
      cage: 0,
      pressure: 'stock',
      you: false
    });
  }

  const ladder = ladderInfo(state);
  if (ladder.rung) {
    entries.push({
      name: ladder.rung.name,
      car: rivalCar(ladder.rung.style),
      weight: rivalWeight(stats, ladder.rung.pace),
      cage: 0,
      pressure: 'stock',
      you: false
    });
  }

  const champion = championInfo(state);
  if (champion.on) {
    entries.push({
      name: champion.name,
      car: rivalCar(champion.style),
      weight: rivalWeight(stats, champion.pace),
      cage: 0,
      pressure: 'stock',
      you: false
    });
  }

  return {
    entries,
    limit: CLASS_WEIGHT,
    // What the night pays: the purse of the rung on the ladder, or the
    // champion's when the ladder is cleared under him.
    pays: ladder.rung ? ladder.rung.purse : champion.purse,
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




// ---- the swap meet in the car park -----------------------------------------
//
// Once a week the car park beside the strip holds a swap meet: a lamp over each
// row of cars for sale, with the car, what its owner wants for it and the parts
// left on it. The rows are kept in a save of their own, so a car nobody buys is
// there with its owner the next week, and they fill again with fresh cars when the
// week turns over.

const SWAP_KEY = 'buzz-motor-sport.swapmeet.v1';

// The night of the week the meet is on, counting Monday as the first.
export const SWAP_NIGHT = 5;

// How bent the panels are in a car bought off the rows: none of them is straight.
const SWAP_DENTS = 0.54;

// The parts left on the cars in the rows, in the order they come up. Every car in
// the rows has been through something, and what it has been through is still on it.
const SWAP_PARTS = [
  { key: 'super', name: 'Blower' },
  { key: 'slicks', name: 'Slicks' },
  { key: 'tires', name: 'Tyres' },
  { key: 'cage', name: 'Cage' },
  { key: 'turbo', name: 'Turbo' },
  { key: 'brakes', name: 'Brakes' }
];

// The cars stood in the rows, in the order they are there. None of them is new:
// every one is a car out of the city with the paint tired on it, and its owner
// wants what the trade would give for it less the wear on it.
export const SWAP_CARS = [
  {
    id: 'swap-coupe',
    name: 'Rows Coupe',
    tag: 'Rows',
    style: 'coupe',
    color: 0x4c443c,
    accent: 0x9a8a62,
    price: 0,
    value: 4600,
    want: 4200,
    stats: { topSpeed: 45, accel: 10.6, grip: 8.6, brake: 24, handling: 0.93 }
  },
  {
    id: 'swap-lowrider',
    name: 'Rows Lowrider',
    tag: 'Rows',
    style: 'lowrider',
    color: 0x35544c,
    accent: 0xb0a184,
    price: 0,
    value: 6200,
    want: 5600,
    stats: { topSpeed: 49, accel: 11.8, grip: 8.2, brake: 24, handling: 0.95 }
  },
  {
    id: 'swap-muscle',
    name: 'Rows Muscle',
    tag: 'Rows',
    style: 'muscle',
    color: 0x6e2b26,
    accent: 0x9a8a6a,
    price: 0,
    value: 7400,
    want: 6800,
    stats: { topSpeed: 56, accel: 13.2, grip: 8.4, brake: 27, handling: 0.94 }
  },
  {
    id: 'swap-import',
    name: 'Rows Import',
    tag: 'Rows',
    style: 'jdm',
    color: 0xb9b7ae,
    accent: 0x9a3a38,
    price: 0,
    value: 8600,
    want: 7600,
    stats: { topSpeed: 55, accel: 13.6, grip: 10.2, brake: 29, handling: 1.06 }
  },
  {
    id: 'swap-gt',
    name: 'Rows GT',
    tag: 'Rows',
    style: 'gt',
    color: 0xa85a34,
    accent: 0x2a2530,
    price: 0,
    value: 10400,
    want: 9200,
    stats: { topSpeed: 60, accel: 14.8, grip: 9.6, brake: 30, handling: 1 }
  },
  {
    id: 'swap-muscle-two',
    name: 'Rows Big Block',
    tag: 'Rows',
    style: 'muscle',
    color: 0x2a2530,
    accent: 0x8a7a58,
    price: 0,
    value: 11600,
    want: 10400,
    stats: { topSpeed: 62, accel: 14.2, grip: 8.8, brake: 28, handling: 0.9 }
  }
];

/// The car stood in the rows for sale, by the id it keeps once it is bought.
export function swapCar(id) {
  return SWAP_CARS.find((car) => car.id === id) ?? null;
}

function loadSwap() {
  try {
    const raw = localStorage.getItem(SWAP_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved && typeof saved === 'object') return saved;
    }
  } catch (error) {
    // Nothing kept, or nothing this browser can read back.
  }

  return { week: -1, sold: {} };
}

function saveSwap(meet) {
  try {
    localStorage.setItem(SWAP_KEY, JSON.stringify(meet));
  } catch (error) {
    // A full save keeps the meet for this run only.
  }
}

/// The week's rows as they stand under the lamps, and which of them have been
/// sold. A car bought in a week is greyed out in the rows until the week turns.
function swapWeek(state) {
  const meet = loadSwap();
  const week = Number(state.week) || 0;

  if (meet.week === week && meet.sold && typeof meet.sold === 'object') {
    return { week, sold: meet.sold };
  }

  const fresh = { week, sold: {} };
  saveSwap(fresh);
  return fresh;
}

/// The meet is on for one night of the week: while the calendar's own night for
/// it has not been run.
export function swapOpen(state) {
  return calendarWeek(state)[SWAP_NIGHT] !== true;
}

/// The rows at the meet this week: the car, what its owner wants for it and the
/// part left on it — one of the parts, a little further on as the week turns
/// over — and whether it has already been sold.
export function swapRows(state) {
  const week = swapWeek(state);

  return SWAP_CARS.map((car, index) => {
    const part = SWAP_PARTS[(index + week.week) % SWAP_PARTS.length];
    const level = 1 + ((index + week.week) % MAX_LEVEL);
    const want = Math.round(
      (car.want * (1 + ((index * 3 + week.week) % 4) * 0.06)) / 50
    ) * 50;

    return {
      car,
      part,
      level,
      want,
      sold: !!week.sold[car.id]
    };
  });
}

/// What is left in the rows: how many cars are still there and what the cheapest
/// of them is, for the night the meet is on.
export function swapLeft(state) {
  const rows = swapRows(state).filter((row) => !row.sold);

  return {
    left: rows.length,
    cheapest: rows.length > 0 ? Math.min(...rows.map((row) => row.want)) : 0
  };
}

/// A car is paid for at the swap meet: the money comes out of the cash and onto
/// the week's page, and the car joins the garage as the player's car, with the
/// dents in it, the paint tired on it and the part left on it bolted on. Returns
/// the car that came out, or null when the row was sold or the money was not
/// there for it.
export function buySwapCar(state, id) {
  const row = swapRows(state).find((entry) => entry.car.id === id);
  if (!row || row.sold) return null;
  if (state.cash < row.want) return null;

  state.cash -= row.want;
  recordMoney(state, 'swapmeet', row.want);

  state.cars[id] = emptyLevels();
  state.cars[id][row.part.key] = row.level;
  state.active = id;

  // It is a car off the rows, not a new one: the panels stay bent in it.
  if (!state.damage) state.damage = {};
  state.damage[id] = SWAP_DENTS;

  const week = swapWeek(state);
  week.sold[id] = true;
  saveSwap(week);

  saveProgress(state);
  return row.car;
}




// ---- the gate at the drive-in ----------------------------------------------
//
// A slip to the night's picture at the gate comes to a few dollars: the booth takes
// it from the car at the head of the queue a moment at a time, and the takings go
// into the cash and onto the week's page.

export const GATE_SLIP = 8;

/// What a slip to the picture at the gate comes to.
export function gateSlipPrice() {
  return GATE_SLIP;
}

/// The booth takes the money for a slip: the takings come into the cash and onto the
/// week's page. Returns what was taken.
export function sellGateSlip(state) {
  state.cash += GATE_SLIP;
  recordMoney(state, 'gate', GATE_SLIP);
  saveProgress(state);
  return GATE_SLIP;
}




// ---- the snack bar at the drive-in ----------------------------------------
//
// A bag of popcorn at the lit window beside the rows comes to a few dollars, and
// the takings go into the cash and onto the week's page.

export const POPCORN_PRICE = 4;

/// What a bag of popcorn at the window comes to.
export function popcornPrice() {
  return POPCORN_PRICE;
}

/// The popcorn is bought: the money comes out of the cash and onto the week's page.
/// Returns what was paid, or 0 when the cash does not reach it.
export function payPopcorn(state) {
  if (state.cash < POPCORN_PRICE) return 0;

  state.cash -= POPCORN_PRICE;
  recordMoney(state, 'snackbar', POPCORN_PRICE);
  saveProgress(state);
  return POPCORN_PRICE;
}
