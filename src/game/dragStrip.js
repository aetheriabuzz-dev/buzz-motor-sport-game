// The quarter mile down Harbor Gateway.
//
// Two painted lines across the road, a starting tree on a pole beside them and
// a crowd of headlights along the shoulders. Stop on the line in free roam and
// somebody pulls up in the other lane: the tree runs, and the run is settled
// over the quarter mile, with the launch and the throttle deciding it. The clock
// is stopped on the line by each lane in turn, and the board past the finish
// reads both of them and the best quarter mile ever run.

import * as THREE from 'three';
import { Car, tyreTemp, TYRE_BOIL } from './car.js';
import { CLASS_WEIGHT } from './progress.js';
import { Ghost } from './ghost.js';
import { buildCar } from './carModel.js';
import { disposeSceneGraph } from '../scene.js';

/// The line at the strip, which the mile down Harbor Gateway is taken from.
export const START = { x: -160, z: -60 };
export const FINISH = { x: 160, z: -60 };

// The timing board past the finish line: over the strip on two legs and turned
// back down the road, so the clock is read as the cars come through it.
const TIMING = { x: FINISH.x + 6, y: 7.8, width: 14, height: 7.88 };
const LEG = TIMING.y - TIMING.height / 2;

const STAKE = 2000;
const LINE_UP = 7;
const RE_ARM = 25;

// How long the money rival waits on the green. A rung of the ladder brings
// its own, and the one at the top of it leaves sooner than this.
const RIVAL_LAUNCH = 0.25;

// The two-step on the line: how fast the revs come up on the brake and fall
// back off it, how much of a kick a launch off the chip puts into the car, and
// how long the brake held past the green bogs it for.
const TWO_STEP_RISE = 1.6;
const TWO_STEP_FALL = 2.6;
const LAUNCH_KICK = 2.4;
const BOG_HOLD = 0.35;
const BOG_TIME = 0.45;

// The pro tree: all three ambers drop together and the green comes a moment
// later, so there is no countdown to follow and the launch is read off the green.
const PRO_GREEN = 0.4;

// How long the photographer's flash goes for at the finish line.
const FLASH = 0.35;

// How fast a pass has to be through the line to light the speed trap, and how
// long the trap's light goes for.
const TRAP_LIMIT = 200;
const TRAP_FLASH = 0.6;

// The split at sixty feet off the line: the first mark of a pass, timed from the
// green and read on the board and the slip beside the quarter mile.
const SIXTY_FEET = 18.288;

// The water box before the line: where it is on the road and how big, how fast
// standing in it drags the rubber warm, how much rolling through it does, and how
// fast a burnout on the line past it warms the tyres. A cloud comes off the
// burning tyres this often, for the wind to carry down the street.
const BOX_X = START.x - 12;
const BOX_LONG = 11;
const BOX_WIDE = 13;
const BOX_HEAT = 0.62;
const BOX_ROLL = 0.16;
const LINE_HEAT = 0.34;
const BURNOUT_SMOKE = 0.08;

// The revs the crew chief calls the two-step to be let off at, as a part of the
// chip, and how far off that call a launch is still on the number of it.
const CHIEF_REVS = 0.85;
const CHIEF_BAND = 0.08;

// How long the car is stood on the line before the crew chief reads its set-up
// out on the radio: what it comes to on the scales, the cage it carries and what
// its rear set is pumped to, called a moment before the tree drops so the weight
// and the set are known before the run.
const CHIEF_SETUP = 0.45;

function checkerTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const across = 2;
  const rows = 16;
  const cellW = canvas.width / across;
  const cellH = canvas.height / rows;

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < across; x += 1) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#f2eee6' : '#181420';
      ctx.fillRect(x * cellW, y * cellH, cellW, cellH);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/// The rival's whole brain on the strip: keep it straight and keep it down.
function launchControl(car) {
  const dx = FINISH.x - car.position.x;
  const dz = FINISH.z - car.position.z;

  let difference = Math.atan2(dx, dz) - car.heading;
  difference = Math.atan2(Math.sin(difference), Math.cos(difference));

  return {
    throttle: 1,
    brake: 0,
    steer: Math.max(-1, Math.min(1, difference * 2.4)),
    boost: false,
    handbrake: false
  };
}

// The return road past the finish line: how wide it is, and how far apart the
// arrows down it stand.
const RETURN_WIDTH = 9;
const ARROW_EVERY = 24;

// The timing tower beside the finish line: where it stands, how tall its legs
// are, and where the clock on its face sits and how big it is.
const TOWER = {
  x: FINISH.x + 9,
  legY: 11.6,
  y: 14,
  width: 7.2,
  height: 4.5
};

// The grandstand on the shoulder past the start line: where it stands, how wide
// it is and how far back it goes, how many rows of seats it has and how many sit
// in each of them, and how long the crowd roars as a run is won.
const STAND = {
  x: START.x + 45,
  z: START.z - 18,
  width: 30,
  depth: 9,
  rows: 4,
  seats: 12
};
const ROAR = 1.8;

// The wave round the grandstand between runs: how fast it goes round the seats
// a row at a time while the band plays, how wide the stretch of it the crowd is
// standing in is, and how long the bank is left before it goes round again.
const STAND_WAVE = { speed: 0.55, crest: 0.12, again: 4 };

// The timing beams across the line: how high they stand over the road, how far
// out their posts sit either side of it, and how long their glow goes for as a
// car comes through them.
const BEAM = { height: 2.7, reach: 6.5, flash: 0.6 };

// The sand trap past the finish line: where its bed runs between the timing
// tower and the shoulder, and how far out either side of the road.
const SAND = { from: FINISH.x + 14, to: FINISH.x + 26, reach: 6.5 };

// The board of the last five runs under the timing tower: where it stands beside
// the tower, how big its face is, and how many runs it carries.
const RUNS = {
  x: TOWER.x + 0.7,
  z: START.z - 8.6,
  y: 5.4,
  width: 6.6,
  height: 4.6
};
const RUNS_KEPT = 5;

// The marshal on the line at the strip: where he stands on the shoulder beside
// the start line, how long he waves a car off for, and how much of the panels
// have to be bent before a car is not fit to make a run.
const MARSHAL = { x: START.x + 10, z: START.z + 10 };
const WAVE = 1.8;
const WAVE_DAMAGE = 0.5;

// The bandstand on the shoulder at the strip: where its stage stands beside the
// grandstand, and where the crowd out of the grandstand dances in front of it.
const STAGE = {
  x: STAND.x + 28,
  z: START.z - 19,
  width: 14,
  depth: 5,
  height: 1.2
};
const DANCE = {
  x: STAND.x + 28,
  z: START.z - 11.5,
  width: 12,
  depth: 2.4,
  rows: 2,
  seats: 7
};

// The ghost of the best quarter mile: how often the line a run is taken on is
// written down, and how often the boards are read off against the ghost.
const LINE_SAMPLE = 0.1;
const GHOST_TICK = 0.25;

// The hay bales laid across the end of the shut-down road, past the sand trap:
// how wide the row lies across the road, the gap left open where the return road
// is taken off, how deep and how high a bale stands, and how long the row goes
// before a car is pulled up in it again.
const BALES = {
  x: FINISH.x + 30,
  width: 13,
  gap: 5.2,
  depth: 1.8,
  height: 1.35
};
const BALE_COOL = 1.5;

// The fireworks put up over the strip when a rung of the ladder is taken or the
// championship is won: how long the show runs, how many shells go up in it, how
// high and how wide they break, and the colours they break in.
const SHOW_TIME = 5;
const SHELLS = 4;
const SHELL_EVERY = 0.6;
const SHELL_RISE = 1.1;
const SHELL_SPARKS = 16;
const BURST_RADIUS = 11;
const BURST_TIME = 1.5;
const FIREWORK_COLOURS = [0xffd479, 0x9a5cff];

// The snack trailer on the shoulder beside the grandstand: where it stands, how
// long it is, what a meal comes to and what it comes to once the night is in.
const TRAILER = {
  x: STAND.x + 20,
  z: START.z - 27,
  width: 6,
  depth: 3.2,
  height: 2.8,
  price: 6,
  nightPrice: 4
};

// The queue out of the seats, running from the front of the grandstand round to
// the trailer, and how many stand in it.
const SNACK_QUEUE = {
  from: { x: STAND.x + 2, z: START.z - 23.4 },
  to: { x: STAND.x + 15, z: START.z - 25 },
  seats: 14
};

// How often a customer at the head of the queue is served a meal.
const SNACK_SERVE = 2.6;

// The track truck that drags the strip between runs: how fast it goes down the
// quarter mile, how much of the coat a pass wears off it, and how long the strip
// is left after a pass before it comes out again.
const TRUCK = { speed: 24 };
const RUBBER = { wear: 0.34, rest: 2.5 };

// The rain on the strip: how many seconds of a soaking wash the coat off the
// quarter mile, and how wet the road has to be for the rain to be on it at all.
const WET = { wash: 3.2, soak: 0.3 };

// The bottle on the strip: how hard a shot of nitrous pulls off the line, the
// grip the tyres lose while they spin under the hit, how much of the bottle it
// empties down the quarter mile, and how dry it has to be for the shot to end.
const BOTTLE = { kick: 3.2, grip: 0.6, drain: 0.18, dry: 0.02 };

// A roll race: how fast the car has to be rolling across the line for the run to
// be made from it, how fast it can be rolling, and how far off the line it can
// be and still be taken as coming across it.
const ROLL = { speed: 14, limit: 30, across: 4 };

// The car park off the access road beside the strip: where it sits, how many bays
// it holds, how wide a bay is and how deep the lot is. The crowd's cars stand in
// it nose in, and it fills as the grandstand does.
const PARK = { x: START.x + 14, z: START.z - 18, bays: 6, bay: 4.6, depth: 8 };

// What the crowd came in, bay by bay.
const PARK_STYLES = ['coupe', 'lowrider', 'muscle', 'jdm', 'gt', 'coupe'];
const PARK_COLOURS = [0x2f6f8a, 0x8a4a2f, 0x5a5a66, 0x0f7b6c, 0x8a2f4a, 0x6b4a8a];

// The rear tyres on the strip: how hot a set has to be and how fast the pass has
// to be going for one of them to let go, how hard it then pulls the car to one
// side and takes off it, what the run loses for it, and how worn a set has to be
// before another pass can be made on it.
const BLOW = { speed: 30, heat: 0.75, pull: 2.4, slow: 0.72, hold: 0.7, fresh: 0.3 };

// The pyrometer read off the rear set with the car up on the line: how much of
// the launch a cooked set spins up for, and what the pass it is taken out on is
// marked down by. A set is cooked by a long burnout, and it is marked down before
// the launch off the green is tried.
const BOIL = { spin: 0.6, mark: 0.35 };

// The scales on the shoulder beside the start line: where they stand, how far off
// them a car is weighed, how long it is stood on the pad for, and what a car and
// its driver come to that the launch is set up on — a light one is quicker off
// the line, and a heavy one puts its drive down better.
const SCALES = {
  x: START.x - 26,
  z: START.z - 14,
  pad: 4.6,
  reach: 7,
  hold: 0.8,
  reference: 1450
};

// The tyre trailer on the shoulder at the strip: where it stands, what a fresh set
// of them costs, and how long a car is stood beside it to have them fitted.
const TYRES = { x: START.x + 70, z: START.z + 16, price: 900, hold: 1 };

// The part-worn sets the trailer sells beside the fresh ones: what it wants for
// one of them against a fresh set, and the tread still left on it. A part-worn
// set is already scrubbed, so it comes to less and it lets go sooner than a set
// straight out of the shop, and the passes in it are fewer for it.
export const PART_WORN = { price: 520, tread: 0.65 };

// The pressure board beside the tyre trailer: where it stands on the shoulder,
// how far off it a car is stood for the pressures of its rear set to be read
// there, and how long one is stood beside it for the board to be written again.
// The board is in the world, so what the car is pumped to is read from the line
// before it goes up on it.
const PRESSURE_BOARD = { x: TYRES.x + 3.4, z: TYRES.z - 2.8, reach: 8, hold: 0.5 };

// What each set on the rear wheels of a car is pumped to, as it reads on the
// board: the soft set the least, and the hard one the most.
const PRESSURE_PSI = { soft: 22, stock: 26, hard: 30 };

// The tech inspection at the line on race nights: where the card stands on the
// shoulder beside the tree, how far off it the car on the line is read there,
// how long one is stood there for the card to be written again, and what the
// class allows a car to come to on the scales. A car over it is sent back to the
// shop to be stripped out before it runs, and nothing is staked on it until it
// is under what the class allows.
const TECH = { x: START.x + 5.6, z: START.z - 12.6, reach: 9, hold: 0.5, limit: CLASS_WEIGHT };

// The spare set in the boot: how long the car has to be stood where it is before
// the spare is put on the tyre that let go.
const SPARE = { hold: 1.2 };

// The blankets on the rear set: where the cart with them stands, how long the car
// has to be stood beside it for them to go on or to be pulled off again, how hot a
// set is before it can boil under them, and how long a hot one can be left there.
const BLANKET = {
  x: START.x + 46,
  z: START.z + 12,
  hold: 1,
  hot: 0.9,
  boil: 6
};

// The way back: out past the finish line and the photographer, round the back of
// the strip along the shoulders and in again onto the start line.
const RETURN_ROAD = [
  { x: FINISH.x + 32, z: START.z },
  { x: FINISH.x + 56, z: START.z - 8 },
  { x: FINISH.x + 58, z: START.z - 24 },
  { x: FINISH.x + 30, z: START.z - 32 },
  { x: 40, z: START.z - 34 },
  { x: START.x - 30, z: START.z - 34 },
  { x: START.x - 48, z: START.z - 26 },
  { x: START.x - 48, z: START.z - 12 },
  { x: START.x - 28, z: START.z - 4 },
  { x: START.x - 8, z: START.z }
];

// The victory lane off the shut-down road past the finish line: where the painted
// box sits beside it, how long a won run leaves it open, and how long the car
// sits in it before it is driven away.
const LANE = { x: FINISH.x + 36, z: START.z + 7, width: 7, depth: 7 };
const LANE_WINDOW = 25;
const LANE_HOLD = 4.2;

/// The box a won run is taken into, painted out on the ground with the name of
/// it on it, marked round with a checkered edge.
function laneTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#171320';
  ctx.fillRect(0, 0, 256, 256);

  // The checkered edge round it, two squares deep.
  for (let gx = 0; gx < 8; gx += 1) {
    for (let gy = 0; gy < 8; gy += 1) {
      if (gx > 1 && gx < 6 && gy > 1 && gy < 6) continue;

      ctx.fillStyle = (gx + gy) % 2 === 0 ? '#f2eeff' : '#241f2c';
      ctx.fillRect(gx * 32, gy * 32, 32, 32);
    }
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd479';
  ctx.font = 'bold 30px -apple-system, system-ui, sans-serif';
  ctx.fillText('VICTORY', 128, 118);

  ctx.font = 'bold 26px -apple-system, system-ui, sans-serif';
  ctx.fillText('LANE', 128, 150);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/// The checkered banner over the victory lane, read off the shut-down road.
function laneBannerTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#120c1c';
  ctx.fillRect(0, 0, 256, 64);

  // The checkered band along the top and the bottom of it.
  for (let gx = 0; gx < 16; gx += 1) {
    const x = gx * 16;

    ctx.fillStyle = gx % 2 === 0 ? '#f2eeff' : '#241f2c';
    ctx.fillRect(x, 0, 16, 14);

    ctx.fillStyle = gx % 2 === 0 ? '#241f2c' : '#f2eeff';
    ctx.fillRect(x, 50, 16, 14);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd479';
  ctx.font = 'bold 22px -apple-system, system-ui, sans-serif';
  ctx.fillText('VICTORY LANE', 128, 41);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/// The car park off the access road: a swept lot with its bays painted out and a
/// kerb along the back of it, where the noses of the crowd's cars are stood.
function parkTexture(bays) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1b1622';
  ctx.fillRect(0, 0, 512, 192);

  // The kerb along the back of it.
  ctx.fillStyle = '#2a2434';
  ctx.fillRect(0, 0, 512, 18);

  // A bay for each of them, painted from the kerb down to the road.
  ctx.strokeStyle = 'rgba(240, 230, 200, 0.32)';
  ctx.lineWidth = 4;

  for (let index = 0; index <= bays; index += 1) {
    const x = 20 + (index * (512 - 40)) / bays;

    ctx.beginPath();
    ctx.moveTo(x, 18);
    ctx.lineTo(x, 176);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/// The road as a flat ribbon of tarmac: a curve taken round the back of the
/// strip, sampled into a strip of road of its own.
function roadRibbon(points, width, colour) {
  const curve = new THREE.CatmullRomCurve3(
    points.map((point) => new THREE.Vector3(point.x, 0, point.z))
  );

  const steps = 200;
  const half = width / 2;
  const positions = [];
  const indices = [];

  for (let i = 0; i < steps; i += 1) {
    const point = curve.getPointAt(i / (steps - 1));
    const tangent = curve.getTangentAt(i / (steps - 1));

    const nx = -tangent.z * half;
    const nz = tangent.x * half;

    positions.push(point.x + nx, 0, point.z + nz);
    positions.push(point.x - nx, 0, point.z - nz);

    if (i > 0) {
      const at = (i - 1) * 2;
      indices.push(at, at + 2, at + 1, at + 1, at + 2, at + 3);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const road = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
      color: colour, roughness: 0.92, metalness: 0.05, side: THREE.DoubleSide
    })
  );

  return { road, curve };
}

/// The small chevrons along the return road, lit at night: two arrows up the
/// canvas, pointing the way back to the start line.
function returnArrowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.strokeStyle = '#ffd479';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const y of [32, 52]) {
    ctx.beginPath();
    ctx.moveTo(14, y);
    ctx.lineTo(32, y - 18);
    ctx.lineTo(50, y);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class DragStrip {
  constructor({ scene, colliders, limit, surface, getPlayer, getStats, getControl, getLadder, getWind, getBest, getMile, getMileGaps, getBracket, getTrap, getDialIn, getTestNight, getSealed, getWeight, getCorners, getPressure, getCage, getProTree, getSixty, getChampion, getDark, getMatch, getCarName, getQueue, getLine, getBeaten, emitSmoke, onCall, onWave, onTech, onChiefSetup, onBet, onBales, onLane, onBlow, onTyres, onSpare, onBlankets, onBoil, onCook, onResult }) {
    this.scene = scene;
    this.colliders = colliders;
    this.limit = limit;
    this.surface = surface;
    this.getPlayer = getPlayer;
    this.getStats = getStats;
    this.getControl = getControl;
    this.getLadder = getLadder;
    this.getWind = getWind;
    this.getBest = getBest;
    this.getMile = getMile;
    this.getMileGaps = getMileGaps;
    this.getBracket = getBracket;
    this.getTrap = getTrap;
    this.getDialIn = getDialIn;
    this.getTestNight = getTestNight;
    this.getSealed = getSealed;
    this.getWeight = getWeight;
    this.getCorners = getCorners;
    this.getPressure = getPressure;
    this.getCage = getCage;
    this.getProTree = getProTree;
    this.getSixty = getSixty;
    this.getChampion = getChampion;
    this.getDark = getDark;
    this.getMatch = getMatch;
    this.getCarName = getCarName;
    this.getQueue = getQueue;
    this.getLine = getLine;
    this.getBeaten = getBeaten;
    this.emitSmoke = emitSmoke;
    this.onCall = onCall;
    this.onWave = onWave;
    this.onTech = onTech;
    this.onChiefSetup = onChiefSetup;
    this.onBet = onBet;
    this.onBales = onBales;
    this.onLane = onLane;
    this.onBlow = onBlow;
    this.onTyres = onTyres;
    this.onSpare = onSpare;
    this.onBlankets = onBlankets;
    this.onBoil = onBoil;
    this.onCook = onCook;
    this.onResult = onResult;

    this.state = 'idle';
    this.armed = true;
    this.cooldown = 0;
    this.timer = 0;
    this.stage = 0;

    // The tree the run is made on: the sportsman tree, or the pro tree the
    // player switches it to on the line.
    this.proTree = false;
    this.stake = STAKE;
    this.launch = RIVAL_LAUNCH;
    this.rung = null;
    this.rival = null;
    this.rivalDelay = 0;

    // The clock over the quarter mile, run from the green: the time each lane
    // ran, and how long the lane that is through has been over the line.
    this.runTime = 0;
    this.playerTime = null;
    this.rivalTime = null;
    this.over = 0;

    // The split at sixty feet off the line on the pass that is on.
    this.sixtyTime = null;

    // The run last settled, the rung it was run for, and what the board past
    // the finish is flashing for: a new best quarter mile.
    this.lastRun = null;
    this.rungNumber = null;
    this.rivalLabel = 'The rival';
    this.glint = 0;

    // The last five quarter miles run at the strip, the newest at the top of the
    // board under the tower, and how long it is flashing for a new best.
    this.runs = [];
    this.runsFlash = 0;

    // The marshal on the line: whether he has already waved this car off, and
    // how long that wave is going for. The ride with the ghost of the best
    // quarter mile, and the clock it has been going for.
    this.waved = false;
    this.wave = 0;
    this.riding = false;
    this.rideClock = 0;

    // The ghost of the best quarter mile: the line it was run on, the car that
    // replays it down the other lane, the line the run just gone was taken on,
    // how far ahead or behind it the car is, and how long until the boards are
    // read again.
    this.bestLine = null;
    this.ghost = null;
    this.runPath = [];
    this.sampleTimer = 0;
    this.ghostGap = null;
    this.gapTick = 0;

    // The two-step on the line: how far the revs are up to the chip, the revs
    // they were let off at, how long the brake has been held past the green,
    // and whether that bogged the car.
    this.twoStep = 0;
    this.launchRev = 0;
    this.lateHold = 0;
    this.bogged = false;
    this.bog = 0;

    // The photographer's flash, going as a good run comes through the line.
    this.flashTime = 0;

    // The rear tyres spinning up in the water box, and how long it has been
    // since the last cloud came off them.
    this.burning = false;
    this.smokeTimer = 0;

    // The bulb of the tree the launch came off early on — a jump start or a red
    // light — and what the crew chief made of the launch.
    this.fouled = null;

    // Whether the crew chief has already read the car's set-up out on the radio
    // for the run that is on the line.
    this.setupCalled = false;

    // The speed each lane went through the trap at, and how long the trap's own
    // light is going for a pass over the limit.
    this.playerSpeed = null;
    this.rivalSpeed = null;
    this.trapTime = 0;

    // The reaction off the green, read as the car first moves off the line.
    this.reaction = null;

    // The round of the bracket on the line, or null for the ladder and money.
    this.bracketRound = null;

    // The dial-in class on the line, and the run of it last settled.
    this.dial = null;
    this.dialRun = null;

    // The test and tune night on the line, when nothing is staked.
    this.testRun = false;

    // The champion at the top of the ladder on the line.
    this.championRun = false;

    // The match race: two runs back to back against a rival already beaten.
    this.match = null;

    // The return road past the finish line, the line a car that has just run is
    // taken round to the start on, and the small arrows down it.
    this.returnLine = [];
    this.arrowMaterial = null;

    // The grandstand on the shoulder past the start line, and the crowd in it:
    // how far it has filled, how far the crowd has stood up, how long it has
    // been roaring, and whether a rung or the champion is on the line.
    this.standFill = 0;
    this.standStand = 0;
    this.standRoar = 0;
    this.standTime = 0;
    this.standOnTree = false;
    this.standFilled = false;
    this.standMatrix = new THREE.Matrix4();

    // The wave going round the seats between runs, how far round it has got, and
    // how long the bank is left before it comes round again.
    this.standWave = -1;
    this.waveWait = 0;

    // The crowd dancing in front of the bandstand, and how far the band is
    // through the pattern it plays between runs.
    this.danceSpots = [];
    this.danceMatrix = new THREE.Matrix4();
    this.danceTime = 0;
    this.danceOn = false;

    // The hay bales at the end of the shut-down road, and how long the row has
    // gone since a car was last pulled up in it.
    this.baleCool = 0;

    // The show over the strip: how long it has left to run, when the next shell
    // goes up, which of them is next, and the shells themselves.
    this.show = 0;
    this.shellTimer = 0;
    this.shellNext = 0;
    this.shells = [];

    // The snack trailer beside the grandstand: the queue out of the seats, how
    // far it has grown, and when the next meal is served.
    this.snackQueueSpots = [];
    this.snackFill = 0.25;
    this.serveTimer = 0;
    this.snackMatrix = new THREE.Matrix4();
    this.snackCanvas = null;
    this.snackTexture = null;
    this.snackPriceShown = 0;

    // The track truck between runs, how far down the strip it has been, how much
    // rubber is on the road and how long the strip is left before it comes out.
    this.truck = null;
    this.rubberBand = null;
    this.laying = false;
    this.lay = 0;
    this.rubber = 0;
    this.rest = 0;

    // How wet the quarter mile is, so the rain on it is read as well.
    this.wet = 0;

    // The victory lane past the finish line: how long a won run leaves it open,
    // how long the car is stood in it, and how long the crowd stands at the rope.
    this.laneArmed = 0;
    this.laneTime = 0;
    this.laneCheer = 0;

    // The bottle on the run: whether a shot of it is on down the quarter mile,
    // and whether this pass was made with one, so it is left empty after it.
    this.bottleOn = false;
    this.bottleUsed = false;

    // The rear tyres: whether one has let go on this pass, how long the car has
    // been stood at the tyre trailer for a fresh set to be fitted, and how long it
    // has been stood where it is for the spare in the boot to go on.
    this.blown = false;
    this.tyreHold = 0;
    this.spareHold = 0;

    // The pressure board beside the trailer: what the last car stood beside it had
    // its rear set pumped to, and how long one has been stood there for it to be
    // read and the board written again.
    this.pressureHold = 0;
    this.pressureShown = null;

    // The tech inspector's card beside the tree: what the last car on the line
    // came to, whether he has already sent a car over the class away, and how long
    // one is stood on the line for the card to be written again.
    this.techHold = 0;
    this.techShown = null;
    this.techRefused = false;

    // The scales beside the start line: what the last car on them came to, what
    // was on each of its four corners, and how long one has been stood on the pad
    // for to be weighed.
    this.weighed = 0;
    this.corners = null;
    this.scalesHold = 0;

    // What the car and the driver come to on the scales for the run that is on,
    // and how far the car is still out of square on its pads.
    this.runWeight = 0;
    this.runPull = 0;

    // The blankets on the rear set: whether they are on, the heat they hold in
    // the tyres, how long the car has been stood at the cart, how long a hot set
    // has been left under them, and whether they can be put on there again.
    this.blanketOn = false;
    this.blanketHeat = 0;
    this.blanketHold = 0;
    this.blanketBoil = 0;
    this.blanketArmed = true;

    // The timing beams across the line, and where the car was the frame before,
    // so a beam is lit only as it actually comes through one.
    this.beams = [];
    this.beamLast = null;

    this.build();
    this.setTree(0);
    this.drawLadder();
    this.drawBoard();
  }

  /// True while a run is being lined up or driven, so nothing else takes the
  /// player's attention on the line.
  get busy() {
    return this.state !== 'idle';
  }

  /// True while the car is on the line and the tree is running.
  get onLine() {
    return this.state === 'staging' || this.state === 'tree';
  }

  /// The revs the engine is heard at on the line: the two-step sitting on its
  /// limit bounces there, so the chip is heard before the green.
  get engineRevs() {
    if (!this.onLine) return 0;
    if (this.twoStep >= 0.995) return 0.82 + 0.05 * Math.sin(this.timer * 42);

    return this.twoStep * 0.78;
  }

  /// True while the car is stood on the line at the strip, so the bracket can be
  /// entered from it.
  get atLine() {
    const player = this.getPlayer();
    if (Math.abs(player.speed) > 1.5) return false;

    return Math.hypot(player.position.x - START.x, player.position.z - START.z) < 8;
  }

  /// A car is not fit to make a run while it is smoking off a wrecked panel or
  /// its engine is missing: the marshal waves it off the line.
  get unfit() {
    const player = this.getPlayer();
    return (player.damage ?? 0) > WAVE_DAMAGE;
  }

  /// The clock the last quarter mile was run in, or 0 when none has been
  /// settled at the strip: the clock one of the regulars calls a side bet on the
  /// next pass against.
  get lastClock() {
    const run = this.lastRun;
    return run && typeof run.time === 'number' ? run.time : 0;
  }

  /// The band on the stage plays between runs on a strip night: the moment the
  /// tree drops it goes quiet, and it picks up again once the run is settled.
  get bandPlaying() {
    return this.state === 'idle';
  }

  /// Where the bandstand on the shoulder at the strip stands, so the band is
  /// heard out over the engine from the line.
  get bandstand() {
    return { x: STAGE.x, z: STAGE.z };
  }

  /// The revs the crew chief calls the two-step to be let off at, as a part of
  /// the chip, so the launch is made on the number.
  get chiefRevs() {
    return CHIEF_REVS;
  }

  /// True while the two-step sits on the number the crew chief called in from
  /// the line, so the launch is a hard one off the green.
  get onChiefNumber() {
    return Math.abs(this.twoStep - CHIEF_REVS) <= CHIEF_BAND;
  }

  // ---- what is painted on the road ---------------------------------------

  build() {
    const texture = checkerTexture();

    for (const x of [START.x, FINISH.x]) {
      const line = new THREE.Mesh(
        new THREE.PlaneGeometry(2.4, 18),
        new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: 0.92 })
      );
      line.rotation.x = -Math.PI / 2;
      line.position.set(x, 0.05, START.z);
      this.scene.add(line);
    }

    // The water box before the line: the road is left wet across both lanes,
    // with the two strips of it the rear tyres are spun up in.
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(BOX_LONG, BOX_WIDE),
      new THREE.MeshBasicMaterial({ color: 0x171f2c, transparent: true, opacity: 0.7 })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(BOX_X, 0.045, START.z);
    this.scene.add(water);

    for (const side of [-4.4, 4.4]) {
      const strip = new THREE.Mesh(
        new THREE.PlaneGeometry(BOX_LONG - 2, 2.2),
        new THREE.MeshBasicMaterial({ color: 0x2b3d55, transparent: true, opacity: 0.65 })
      );
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(BOX_X, 0.052, START.z + side);
      this.scene.add(strip);
    }

    // The return road past the finish line: the shut-down road turns back along
    // the shoulders and joins the start line again, so a night at the strip does
    // not mean driving back up the quarter mile. Small arrows down it are lit at
    // night, so the way back is found from the line.
    const back = roadRibbon(RETURN_ROAD, RETURN_WIDTH, 0x2a2434);
    back.road.position.y = 0.03;
    this.scene.add(back.road);

    for (let i = 0; i <= 30; i += 1) {
      const point = back.curve.getPointAt(i / 30);
      this.returnLine.push([point.x, point.z]);
    }

    const chevron = new THREE.PlaneGeometry(4.4, 4.4);
    this.arrowMaterial = new THREE.MeshBasicMaterial({
      map: returnArrowTexture(), transparent: true, opacity: 0.4, depthWrite: false
    });

    const arrows = Math.max(2, Math.round(back.curve.getLength() / ARROW_EVERY));

    for (let i = 1; i < arrows; i += 1) {
      const t = i / arrows;
      const point = back.curve.getPointAt(t);
      const tangent = back.curve.getTangentAt(t);

      const roll = new THREE.Mesh(chevron, this.arrowMaterial);
      roll.rotation.x = -Math.PI / 2;

      const group = new THREE.Group();
      group.position.set(point.x, 0.06, point.z);
      // The chevron points up the road towards the start line.
      group.rotation.y = Math.atan2(-tangent.x, -tangent.z);
      group.add(roll);
      this.scene.add(group);
    }

    // The tree on its pole, on the shoulder beside the start line.
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.22, 6, 8),
      new THREE.MeshStandardMaterial({ color: 0x241f2c, roughness: 0.85 })
    );
    pole.position.set(START.x, 3, START.z - 11);
    this.scene.add(pole);

    this.lights = [];
    const colours = [0xffb03d, 0xffb03d, 0x45ff86];

    colours.forEach((colour, index) => {
      const light = new THREE.Mesh(
        new THREE.SphereGeometry(0.46, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0x241c2a })
      );
      light.userData.on = colour;
      light.position.set(START.x, 5.3 - index * 1.15, START.z - 11);
      this.scene.add(light);
      this.lights.push(light);
    });

    // The crowd: headlights along both shoulders, turned in at the strip.
    const cube = new THREE.BoxGeometry(1, 1, 1);
    const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0x1b1622, roughness: 0.85 });
    const lampMaterial = new THREE.MeshBasicMaterial({ color: 0xfff0c8 });

    for (let i = 0; i < 8; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      const along = -120 + Math.floor(i / 2) * 80;

      const group = new THREE.Group();
      group.position.set(START.x + along, 0, START.z + side * 9.6);
      group.rotation.y = side < 0 ? 0 : Math.PI;

      const body = new THREE.Mesh(cube, bodyMaterial);
      body.scale.set(1.8, 0.6, 4);
      body.position.y = 0.6;
      group.add(body);

      for (const x of [-0.55, 0.55]) {
        const lamp = new THREE.Mesh(cube, lampMaterial);
        lamp.scale.set(0.35, 0.16, 0.1);
        lamp.position.set(x, 0.7, 2.05);
        group.add(lamp);
      }

      this.scene.add(group);
    }

    // The ladder board beside the tree: which rung the player is on, who is
    // next up it and what the top of it pays. It is a canvas rather than a
    // readout, so it stands in the world where the tree is.
    this.ladderCanvas = document.createElement('canvas');
    this.ladderCanvas.width = 512;
    this.ladderCanvas.height = 288;

    this.ladderTexture = new THREE.CanvasTexture(this.ladderCanvas);
    this.ladderTexture.colorSpace = THREE.SRGBColorSpace;

    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 3.2),
      new THREE.MeshBasicMaterial({ map: this.ladderTexture })
    );
    board.position.set(START.x + 9, 3.6, START.z - 11.2);
    // Turned back down the road, at the car waiting on the line.
    board.rotation.y = -Math.PI / 2;
    this.scene.add(board);

    const postMaterial = new THREE.MeshStandardMaterial({ color: 0x241f2c, roughness: 0.85 });
    const postGeometry = new THREE.CylinderGeometry(0.14, 0.16, 3.6, 8);

    for (const offset of [-1.2, 1.2]) {
      const post = new THREE.Mesh(postGeometry, postMaterial);
      post.position.set(START.x + 9.1, 1.8, START.z - 11.2 + offset);
      this.scene.add(post);
    }

    // The timing board past the finish line: over the strip on two legs, lit,
    // and turned back down the road so it is read as the cars come through.
    this.boardCanvas = document.createElement('canvas');
    this.boardCanvas.width = 640;
    this.boardCanvas.height = 360;

    this.boardTexture = new THREE.CanvasTexture(this.boardCanvas);
    this.boardTexture.colorSpace = THREE.SRGBColorSpace;

    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, TIMING.height + 0.2, TIMING.width + 0.2),
      new THREE.MeshStandardMaterial({ color: 0x1a1424, roughness: 0.8 })
    );
    backing.position.set(TIMING.x + 0.22, TIMING.y, START.z);
    this.scene.add(backing);

    const timing = new THREE.Mesh(
      new THREE.PlaneGeometry(TIMING.width, TIMING.height),
      new THREE.MeshBasicMaterial({ map: this.boardTexture })
    );
    timing.position.set(TIMING.x, TIMING.y, START.z);
    timing.rotation.y = -Math.PI / 2;
    this.scene.add(timing);

    // The glint over it when a new best quarter mile is kept.
    this.glintMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(TIMING.width, TIMING.height),
      new THREE.MeshBasicMaterial({ color: 0xffc23d, transparent: true, opacity: 0 })
    );
    this.glintMesh.position.set(TIMING.x - 0.03, TIMING.y, START.z);
    this.glintMesh.rotation.y = -Math.PI / 2;
    this.scene.add(this.glintMesh);

    const legMaterial = new THREE.MeshStandardMaterial({ color: 0x241f2c, roughness: 0.85 });
    const legGeometry = new THREE.CylinderGeometry(0.22, 0.28, LEG, 8);

    for (const offset of [-6.8, 6.8]) {
      const leg = new THREE.Mesh(legGeometry, legMaterial);
      leg.position.set(TIMING.x, LEG / 2, START.z + offset);
      this.scene.add(leg);
    }

    // The flag on the strip, on the shoulder across from the tree: the sock
    // turns with the wind and stands out with how hard it is blowing, so the
    // wind is read off it at the line.
    const flag = new THREE.Group();
    flag.position.set(START.x, 0, START.z + 11.5);
    this.scene.add(flag);

    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.18, 7, 8),
      new THREE.MeshStandardMaterial({ color: 0x241f2c, roughness: 0.85 })
    );
    mast.position.y = 3.5;
    flag.add(mast);

    // The sock hung off the top of the mast: a cloth cone, turned down the
    // wind and left on one that has nothing in it.
    this.sockTurn = new THREE.Group();
    this.sockTurn.position.y = 7;
    flag.add(this.sockTurn);

    this.sockDrop = new THREE.Group();
    this.sockTurn.add(this.sockDrop);

    const cone = new THREE.CylinderGeometry(0.26, 0.52, 2.6, 10, 1, true);
    cone.rotateX(Math.PI / 2);

    const sock = new THREE.Mesh(
      cone,
      new THREE.MeshStandardMaterial({ color: 0xffc23d, roughness: 0.75, side: THREE.DoubleSide })
    );
    sock.position.z = 1.35;
    this.sockDrop.add(sock);

    // The photographer at the finish line, his camera on a tripod and turned
    // back up the strip: the good runs are shot, and the flash goes as the
    // board reads the run.
    const photographer = new THREE.Group();
    photographer.position.set(FINISH.x + 3, 0, START.z + 11.5);
    photographer.rotation.y = -Math.PI / 2;
    this.scene.add(photographer);

    const coat = new THREE.MeshStandardMaterial({ color: 0x33294a, roughness: 0.9 });
    const skin = new THREE.MeshStandardMaterial({ color: 0x8a5a42, roughness: 0.8 });
    const metal = new THREE.MeshStandardMaterial({ color: 0x1d1826, roughness: 0.75 });

    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.95, 0.32), coat);
    legs.position.set(-0.55, 0.48, 0);
    photographer.add(legs);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.72, 0.38), coat);
    body.position.set(-0.55, 1.3, 0);
    photographer.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), skin);
    head.position.set(-0.55, 1.82, 0);
    photographer.add(head);

    // Three legs under the camera, stood a little back from the man.
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 6), metal);
      leg.position.set(0.4 + side * 0.16, 0.8, 0.16);
      leg.rotation.z = side * 0.28;
      photographer.add(leg);
    }

    const backLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 6), metal);
    backLeg.position.set(0.4, 0.8, -0.34);
    backLeg.rotation.x = 0.3;
    photographer.add(backLeg);

    const camera = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.5), metal);
    camera.position.set(0.4, 1.62, 0.06);
    photographer.add(camera);

    // The flash on top of the camera, and the light it throws down the road.
    this.flashLamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.2, 0.1),
      new THREE.MeshBasicMaterial({ color: 0x2a2434 })
    );
    this.flashLamp.position.set(0.4, 1.86, 0.12);
    photographer.add(this.flashLamp);

    this.flashGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(3, 3),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 })
    );
    this.flashGlow.position.set(0.4, 1.95, 0.2);
    photographer.add(this.flashGlow);

    // The speed trap at the finish line: a light on a post beside it, turned
    // back up the strip, which goes for a moment as a car comes through over
    // the limit.
    const trapPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.2, 3.4, 8),
      new THREE.MeshStandardMaterial({ color: 0x241f2c, roughness: 0.85 })
    );
    trapPost.position.set(FINISH.x, 1.7, START.z - 11);
    this.scene.add(trapPost);

    const trapBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.5, 0.5),
      new THREE.MeshStandardMaterial({ color: 0x1a1424, roughness: 0.8 })
    );
    trapBox.position.set(FINISH.x, 3.6, START.z - 11);
    this.scene.add(trapBox);

    this.trapLamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.3, 0.1),
      new THREE.MeshBasicMaterial({ color: 0x2a2434 })
    );
    this.trapLamp.position.set(FINISH.x - 0.36, 3.6, START.z - 11);
    this.scene.add(this.trapLamp);

    this.trapGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 2.4),
      new THREE.MeshBasicMaterial({ color: 0xffd479, transparent: true, opacity: 0 })
    );
    this.trapGlow.position.set(FINISH.x - 0.42, 3.6, START.z - 11);
    this.trapGlow.rotation.y = -Math.PI / 2;
    this.scene.add(this.trapGlow);

    this.buildSand();
    this.buildBales();
    this.buildFireworks();
    this.buildSnackTrailer();
    this.buildRubber();
    this.buildTrackTruck();
    this.buildLane();
    this.buildPark();
    this.buildTyres();
    this.buildPressureBoard();
    this.buildTechCard();
    this.buildBlankets();
    this.buildBeams();
    this.buildScales();
    this.buildTower();
    this.buildRuns();
    this.buildMarshal();
    this.buildStand();
    this.buildStage();
  }

  /// The sand trap past the finish line: a bed of sand dug into the ground
  /// between the timing tower and the shoulder, seen from the shut-down road.
  buildSand() {
    const sand = new THREE.Mesh(
      new THREE.PlaneGeometry(SAND.to - SAND.from, SAND.reach * 2),
      new THREE.MeshStandardMaterial({ color: 0xc9a86a, roughness: 1 })
    );
    sand.rotation.x = -Math.PI / 2;
    sand.position.set((SAND.from + SAND.to) / 2, 0.025, START.z);
    this.scene.add(sand);

    // The banks of it either side, so the bed reads as dug into the road.
    const bankMaterial = new THREE.MeshStandardMaterial({ color: 0xb0925a, roughness: 1 });

    for (const side of [-1, 1]) {
      const bank = new THREE.Mesh(
        new THREE.BoxGeometry(SAND.to - SAND.from, 0.3, 0.6),
        bankMaterial
      );
      bank.position.set(
        (SAND.from + SAND.to) / 2, 0.15, START.z + side * (SAND.reach - 0.3)
      );
      this.scene.add(bank);
    }
  }

  /// A car through the line too fast, or with its chute never opened, is pulled
  /// up short in the sand rather than running into the fence past it.
  sandTrap(dt, player) {
    const inside = player.position.x > SAND.from && player.position.x < SAND.to
      && Math.abs(player.position.z - START.z) < SAND.reach;

    if (!inside) return;

    if (Math.hypot(player.vx, player.vz) < 1.2) {
      player.vx = 0;
      player.vz = 0;
      return;
    }

    // The sand drags the car down hard, so it comes up short in the bed.
    const drag = Math.max(0, 1 - dt * 9);
    player.vx *= drag;
    player.vz *= drag;
  }

  /// The hay bales laid across the end of the shut-down road, past the sand
  /// trap: the last thing between a car that comes through too fast and the
  /// fence run on past it, and what is read from the shut-down road.
  buildBales() {
    const hay = new THREE.MeshStandardMaterial({ color: 0xc9a86a, roughness: 1 });
    const twine = new THREE.MeshStandardMaterial({ color: 0x8a6a33, roughness: 0.95 });

    const bale = new THREE.BoxGeometry(BALES.depth, BALES.height, 1.5);
    const strap = new THREE.BoxGeometry(BALES.depth + 0.04, BALES.height + 0.04, 0.18);

    // The row is laid either side of the gap the return road is taken off
    // through, so a car coming back off the strip is not stopped by it.
    const span = (BALES.width - BALES.gap) / 2;
    const count = Math.max(1, Math.round(span / 1.5));

    for (const side of [-1, 1]) {
      for (let index = 0; index < count; index += 1) {
        const offset = BALES.gap / 2 + 0.75
          + index * ((span - 1.5) / Math.max(1, count - 1));
        const z = START.z + side * offset;

        const baleMesh = new THREE.Mesh(bale, hay);
        baleMesh.position.set(BALES.x, BALES.height / 2, z);
        // Each bale is dropped a little out of true, the way a row of them is.
        baleMesh.rotation.x = ((index % 3) - 1) * 0.04;
        baleMesh.rotation.y = ((index % 2) - 0.5) * 0.06;
        this.scene.add(baleMesh);

        for (const band of [-0.4, 0.4]) {
          const twineMesh = new THREE.Mesh(strap, twine);
          twineMesh.position.z = band;
          baleMesh.add(twineMesh);
        }
      }
    }
  }

  /// The hay bales at the end of the shut-down road: a car that comes through
  /// too fast, or whose chute never opened and clears the sand, is stopped by
  /// the bales rather than running on into the fence, and the panels take a
  /// knock. It is pulled up in them, and has to be dragged back out onto the
  /// return road around them.
  bales(dt, player) {
    if (this.baleCool > 0) this.baleCool = Math.max(0, this.baleCool - dt);

    const across = Math.abs(player.position.z - START.z);
    if (across > BALES.width / 2) return;

    // The gap in the row is where the return road is taken off through it, so a
    // car coming back down the strip goes between the bales.
    if (across < BALES.gap / 2) return;

    const front = BALES.x - BALES.depth / 2;
    if (player.position.x < front - 1.6) return;
    if (player.position.x > BALES.x + BALES.depth / 2 + 1.6) return;

    // Reversing out is dragging the car back onto the return road, and driving
    // on through the row is nothing doing.
    if (player.vx <= 0) return;

    const into = player.vx;

    player.position.x = front - 1.6;
    player.vx = 0;
    player.vz *= 0.25;

    if (this.baleCool > 0) return;
    this.baleCool = BALE_COOL;

    if (this.onBales) this.onBales(into);
  }

  /// The shells for the show over the strip: a streak that goes up from behind
  /// the shut-down road and the burst of sparks it breaks into, gold and purple.
  buildFireworks() {
    const sparkGeometry = new THREE.BoxGeometry(0.34, 0.34, 0.34);

    for (let index = 0; index < SHELLS; index += 1) {
      const material = new THREE.MeshBasicMaterial({
        color: FIREWORK_COLOURS[index % FIREWORK_COLOURS.length],
        transparent: true,
        opacity: 0
      });

      const group = new THREE.Group();
      group.visible = false;
      this.scene.add(group);

      // The shell itself on the way up, then the burst it breaks into.
      const streak = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), material);
      group.add(streak);

      const sparks = [];

      for (let spark = 0; spark < SHELL_SPARKS; spark += 1) {
        const mesh = new THREE.Mesh(sparkGeometry, material);
        mesh.visible = false;
        group.add(mesh);

        // The way each spark flies out when the shell breaks.
        const angle = (spark / SHELL_SPARKS) * Math.PI * 2;
        const tilt = Math.sin(spark * 2.3) * 0.9;

        sparks.push({
          mesh,
          x: Math.cos(angle) * Math.cos(tilt),
          y: Math.sin(tilt),
          z: Math.sin(angle) * Math.cos(tilt)
        });
      }

      this.shells.push({
        group,
        material,
        streak,
        sparks,
        launch: new THREE.Vector3(),
        burst: new THREE.Vector3(),
        time: 0,
        live: false,
        broke: false
      });
    }
  }

  /// A rung of the ladder taken or the championship won is put up over the
  /// strip: a few shells go up from behind the shut-down road and break over it,
  /// and the grandstand is on its feet under them.
  fireworks() {
    this.show = SHOW_TIME;
    this.shellTimer = 0;
    this.shellNext = 0;

    this.standRoar = 1;
  }

  /// A shell up from behind the shut-down road, breaking over the strip rather
  /// than out past it.
  launchShell(shell) {
    const lane = (this.shellNext % 3) - 1;

    shell.launch.set(FINISH.x + 34, 0, START.z + lane * 9);
    shell.burst.set(
      FINISH.x + 6 - (this.shellNext % 2) * 18,
      26 + (this.shellNext % 3) * 5,
      START.z + lane * 6
    );

    shell.time = 0;
    shell.broke = false;
    shell.live = true;

    shell.group.visible = true;
    shell.group.position.copy(shell.launch);
    shell.streak.visible = true;
    shell.material.opacity = 0.9;

    for (const spark of shell.sparks) {
      spark.mesh.visible = false;
      spark.mesh.position.set(0, 0, 0);
      spark.mesh.scale.setScalar(1);
    }
  }

  /// The show over the strip: a shell up every so often, each breaking into its
  /// burst, and the whole of it cleared once the last of them is out.
  updateFireworks(dt) {
    if (this.show <= 0) return;

    this.show = Math.max(0, this.show - dt);
    this.shellTimer -= dt;

    if (this.shellTimer <= 0 && this.shellNext < this.shells.length) {
      this.shellTimer = SHELL_EVERY;
      this.launchShell(this.shells[this.shellNext]);
      this.shellNext += 1;
    }

    // The grandstand stays up under them for as long as they are over the strip.
    this.standRoar = Math.max(this.standRoar, 0.9);

    for (const shell of this.shells) {
      if (!shell.live) continue;

      shell.time += dt;

      if (!shell.broke) {
        const rise = Math.min(1, shell.time / SHELL_RISE);
        shell.group.position.lerpVectors(shell.launch, shell.burst, rise);
        shell.material.opacity = 0.9;

        if (rise < 1) continue;

        shell.broke = true;
        shell.time = 0;
        shell.streak.visible = false;

        for (const spark of shell.sparks) spark.mesh.visible = true;
        continue;
      }

      const out = Math.min(1, shell.time / BURST_TIME);
      const reach = BURST_RADIUS * (0.35 + 0.65 * out);

      for (const spark of shell.sparks) {
        spark.mesh.position.set(spark.x * reach, spark.y * reach, spark.z * reach);
        spark.mesh.scale.setScalar(1 - out * 0.6);
      }

      shell.material.opacity = 0.95 * (1 - out);

      if (out < 1) continue;

      shell.live = false;
      shell.group.visible = false;
    }
  }

  /// What a meal at the snack trailer comes to: a little more once the night is
  /// in and the board on it is read lit from the strip.
  get snackPrice() {
    const dark = this.getDark ? Math.max(0, Math.min(1, this.getDark())) : 0;
    return Math.round(TRAILER.price + dark * TRAILER.nightPrice);
  }

  /// The snack trailer on the shoulder beside the grandstand: a lit trailer with
  /// a serving hatch and a board of what a meal comes to, and the queue out of
  /// the seats that grows while the band plays.
  buildSnackTrailer() {
    const group = new THREE.Group();
    group.position.set(TRAILER.x, 0, TRAILER.z);
    this.scene.add(group);

    const shell = new THREE.MeshStandardMaterial({ color: 0xe6e0d0, roughness: 0.8 });
    const trim = new THREE.MeshStandardMaterial({ color: 0xd9541f, roughness: 0.7 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x241f2c, roughness: 0.85 });
    const light = new THREE.MeshBasicMaterial({ color: 0xffe9b8 });

    // The body of the trailer, stood up on its wheels.
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(TRAILER.width, TRAILER.height, TRAILER.depth),
      shell
    );
    body.position.y = TRAILER.height / 2 + 0.45;
    group.add(body);

    // The stripe along it, so it reads as the snack trailer from the line.
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(TRAILER.width + 0.02, 0.5, TRAILER.depth + 0.02),
      trim
    );
    stripe.position.y = TRAILER.height - 0.3;
    group.add(stripe);

    // The serving hatch on the side the queue stands at, lit from under it.
    const hatch = new THREE.Mesh(
      new THREE.BoxGeometry(TRAILER.width - 1.6, 1.1, 0.12),
      light
    );
    hatch.position.set(0, 1.9, TRAILER.depth / 2 + 0.02);
    group.add(hatch);

    // The awning over the hatch, under a lamp.
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(TRAILER.width - 1, 0.12, 1.5),
      trim
    );
    awning.position.set(0, 2.7, TRAILER.depth / 2 + 0.7);
    awning.rotation.x = 0.25;
    group.add(awning);

    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(TRAILER.width - 1.2, 0.16, 0.5),
      light
    );
    lamp.position.set(0, TRAILER.height + 0.3, TRAILER.depth / 2 + 0.4);
    group.add(lamp);

    // The board over it, on the side the queue stands at, so what a meal comes
    // to is read from the strip.
    this.snackCanvas = document.createElement('canvas');
    this.snackCanvas.width = 512;
    this.snackCanvas.height = 256;

    this.snackTexture = new THREE.CanvasTexture(this.snackCanvas);
    this.snackTexture.colorSpace = THREE.SRGBColorSpace;

    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(TRAILER.width - 0.4, 2.5, 0.24),
      dark
    );
    backing.position.set(0, TRAILER.height + 1.7, TRAILER.depth / 2 - 0.26);
    group.add(backing);

    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(TRAILER.width - 0.6, 2.4),
      new THREE.MeshBasicMaterial({ map: this.snackTexture })
    );
    board.position.set(0, TRAILER.height + 1.7, TRAILER.depth / 2 - 0.1);
    group.add(board);

    // The wheels under it: four of them, turned across the trailer.
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.4, 10), dark);
    wheel.rotation.z = Math.PI / 2;

    for (const side of [-1, 1]) {
      for (const x of [-1.6, 1.6]) {
        const mesh = wheel.clone();
        mesh.position.set(x, 0.5, side * (TRAILER.depth / 2 - 0.8));
        group.add(mesh);
      }
    }

    // The queue out of the seats, standing from the grandstand round to the
    // hatch, so it is seen growing when the band plays.
    this.snackQueueSpots = [];

    for (let index = 0; index < SNACK_QUEUE.seats; index += 1) {
      const blend = index / Math.max(1, SNACK_QUEUE.seats - 1);

      this.snackQueueSpots.push({
        x: SNACK_QUEUE.from.x + (SNACK_QUEUE.to.x - SNACK_QUEUE.from.x) * blend
          + (index % 2 === 0 ? 0.45 : -0.45),
        z: SNACK_QUEUE.from.z + (SNACK_QUEUE.to.z - SNACK_QUEUE.from.z) * blend,
        phase: index * 0.8
      });
    }

    this.snackBodies = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.46, 0.9, 0.46),
      new THREE.MeshStandardMaterial({ color: 0x3a3048, roughness: 0.9 }),
      this.snackQueueSpots.length
    );
    this.snackHeads = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.2, 6, 5),
      new THREE.MeshStandardMaterial({ color: 0x8a5a42, roughness: 0.8 }),
      this.snackQueueSpots.length
    );

    this.scene.add(this.snackBodies);
    this.scene.add(this.snackHeads);

    this.snackPriceShown = this.snackPrice;
    this.drawSnackBoard();
    this.applySnackQueue();
  }

  /// The queue out of the seats grows while the band plays and thins back down
  /// while it is quiet, the price on the board goes up once the night is in, and
  /// a meal is served from the head of it between runs.
  updateSnackTrailer(dt, roaming) {
    const target = this.bandPlaying ? 1 : 0.3;
    this.snackFill += (target - this.snackFill) * Math.min(1, dt * 0.6);
    if (Math.abs(target - this.snackFill) < 0.004) this.snackFill = target;

    this.applySnackQueue();

    const price = this.snackPrice;
    if (price !== this.snackPriceShown) {
      this.snackPriceShown = price;
      this.drawSnackBoard();
    }

    // Meals are sold off the trailer only on a night the strip is open, and with
    // the car at the strip rather than off across the city.
    if (!roaming || this.snackFill < 0.3) return;

    const player = this.getPlayer();
    const away = Math.hypot(player.position.x - TRAILER.x, player.position.z - TRAILER.z);
    if (away > 80) return;

    this.serveTimer -= dt;
    if (this.serveTimer > 0) return;
    this.serveTimer = SNACK_SERVE;

    if (this.onSnack) this.onSnack(price);
  }

  /// The crowd in the queue is set out down the line: as far as it has grown
  /// the seats are filled, and those past it are dropped out of sight.
  applySnackQueue() {
    for (let index = 0; index < this.snackQueueSpots.length; index += 1) {
      const spot = this.snackQueueSpots[index];
      const filled = index / Math.max(1, this.snackQueueSpots.length) < this.snackFill;

      const bob = filled
        ? Math.abs(Math.sin(this.danceTime * 5 + spot.phase)) * 0.06
        : 0;

      const y = filled ? 0.48 + bob : -30;

      this.snackMatrix.makeTranslation(spot.x, y, spot.z);
      this.snackBodies.setMatrixAt(index, this.snackMatrix);

      this.snackMatrix.makeTranslation(spot.x, y + 0.7, spot.z);
      this.snackHeads.setMatrixAt(index, this.snackMatrix);
    }

    this.snackBodies.instanceMatrix.needsUpdate = true;
    this.snackHeads.instanceMatrix.needsUpdate = true;
  }

  /// The board over the trailer reads what a meal comes to, which goes up a
  /// little once the night is in.
  drawSnackBoard() {
    const ctx = this.snackCanvas.getContext('2d');
    const w = this.snackCanvas.width;
    const h = this.snackCanvas.height;

    ctx.fillStyle = '#120c1c';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 194, 61, 0.85)';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, w - 12, h - 12);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd479';
    ctx.font = 'bold 54px -apple-system, system-ui, sans-serif';
    ctx.fillText('SNACKS', w / 2, 62);

    ctx.fillStyle = '#f7f1ff';
    ctx.font = 'bold 104px -apple-system, system-ui, sans-serif';
    ctx.fillText(`$${this.snackPrice}`, w / 2, 150);

    ctx.fillStyle = 'rgba(247, 241, 255, 0.5)';
    ctx.font = '600 26px -apple-system, system-ui, sans-serif';
    ctx.fillText('a meal, between runs', w / 2, 218);

    this.snackTexture.needsUpdate = true;
  }

  /// The marshal waves a car that is not fit to make a run off the line: the
  /// flag goes across it, the reason is written in the ticker, and nothing is
  /// staked or taken on a run that is waved off. The car has to be hammered
  /// straight in the shop before the line is offered to it again.
  waveOff() {
    if (this.waved) return;

    this.waved = true;
    this.wave = WAVE;
    this.cooldown = 4;

    if (this.onWave) this.onWave();
  }

  /// The line the run last settled was taken on, for the career to keep when it
  /// was the quickest quarter mile ever run at the strip: a flat list of
  /// [time, x, z, heading] samples, or null when none of it was written down.
  get stripPath() {
    return this.runPath.length >= 8 ? this.runPath.slice() : null;
  }

  /// The clock the best quarter mile was run in, the clock the ride with its
  /// ghost is counting up to, or 0 when there is nothing to ride with.
  get rideBest() {
    return this.bestLine && this.bestLine.time > 0 ? this.bestLine.time : 0;
  }

  /// Where the ghost of the best quarter mile is while it is being ridden, and
  /// which way it is pointed, so the camera can drop into its seat.
  get ghostSeat() {
    if (!this.riding || !this.ghost || !this.ghost.group.visible) return null;

    const group = this.ghost.group;
    return { x: group.position.x, z: group.position.z, heading: group.rotation.y };
  }

  /// Riding the ghost of the best quarter mile: it is replayed down the other
  /// lane on its own, from the line and through the shut-down road, so the line
  /// can be learned before a pass is made.
  startRide() {
    if (this.riding || this.state !== 'idle') return false;

    this.prepareGhost();
    if (!this.bestLine) return false;

    this.riding = true;
    this.rideClock = 0;

    if (this.ghost) {
      // The ghost runs in the lane the car is not stood in, so the ride is
      // beside it rather than through it on the line.
      const player = this.getPlayer();
      const other = this.otherLane(this.bestLine.path);
      const lane = other.length >= 4 ? other[2] : START.z;
      const path = Math.abs(lane - player.position.z) < 3
        ? this.bestLine.path
        : other;

      this.ghost.setPath(path);
      this.ghost.start();
    }

    return true;
  }

  /// The ride is over: the ghost goes away down the shut-down road, and the
  /// camera goes back to the car.
  stopRide() {
    if (!this.riding) return;

    this.riding = false;
    this.rideClock = 0;

    if (this.ghost) this.ghost.hide();
  }

  /// The ghost of the best quarter mile is lined up with the car down the other
  /// lane: its line is kept with the career when a best is run, and a best from
  /// before any line was kept is run straight down the strip in its own clock.
  prepareGhost() {
    const line = this.getLine ? this.getLine() : null;
    const best = this.getBest ? this.getBest() : null;

    if (line) this.bestLine = line;
    else if (best && best.time > 0) {
      this.bestLine = { time: best.time, path: this.runLine(best.time) };
    } else this.bestLine = null;

    if (!this.bestLine) {
      if (this.ghost) this.ghost.hide();
      return;
    }

    if (!this.ghost) this.ghost = new Ghost(this.scene);
    this.ghost.setPath(this.otherLane(this.bestLine.path));
  }

  /// A quarter mile run in the time it was run in, straight down the strip from
  /// the line and on down the shut-down road, for a best kept before the line
  /// it was taken on was ever written down.
  runLine(time) {
    const line = [];
    const steps = 60;
    const span = FINISH.x - START.x;

    for (let i = 0; i <= steps; i += 1) {
      const at = time * (i / steps);
      line.push(at, START.x + span * Math.pow(i / steps, 1.5), START.z, Math.PI / 2);
    }

    // Down the shut-down road past the line, so the ghost runs out the back of
    // the strip the way a car that has just run does.
    const speed = (span * 1.5) / time;
    for (let i = 1; i <= 20; i += 1) {
      line.push(time + i * 0.1, FINISH.x + speed * i * 0.1, START.z, Math.PI / 2);
    }

    return line;
  }

  /// The line a best quarter mile was run on, moved across the strip into the
  /// other lane, so the ghost runs beside the car rather than through it. The
  /// heading turns the other way for the move, so the ghost faces the way it is
  /// going down the shut-down road.
  otherLane(path) {
    const line = path.slice();

    for (let i = 2; i < line.length; i += 4) {
      line[i] = START.z * 2 - line[i];
      line[i + 1] = Math.PI - line[i + 1];
    }

    return line;
  }

  /// The clock a line was through a point on the ground at: the line is a flat
  /// list of [time, x, z, heading] samples, so the time is read off the two of
  /// them either side of that point, or null when it never got there.
  clockAt(path, x) {
    if (!path || path.length < 8) return null;

    for (let i = 0; i + 5 < path.length; i += 4) {
      const from = path[i + 1];
      const to = path[i + 5];
      if (to <= from || x < from || x > to) continue;

      const blend = (x - from) / (to - from);
      return path[i] + (path[i + 4] - path[i]) * blend;
    }

    return null;
  }

  /// How far ahead of the ghost the car is: the clock the ghost was through the
  /// line at against the clock the run was through it in.
  ghostFinishGap(time) {
    const clock = this.bestLine
      ? this.clockAt(this.bestLine.path, FINISH.x)
      : null;

    if (typeof clock !== 'number' || typeof time !== 'number') return null;

    return clock - time;
  }

  /// The gap the car has on the ghost as the run goes down the strip is read on
  /// the board past the finish line and on the board under the tower.
  readGhostGap(player) {
    if (!this.bestLine || this.playerTime !== null) return;

    const clock = this.clockAt(this.bestLine.path, player.position.x);
    if (clock === null) return;

    this.ghostGap = clock - this.runTime;

    this.drawBoard();
    this.drawRuns();
  }

  /// The timing tower beside the finish line: a lit tower on legs with a clock
  /// on its face, standing over the timing board and the photographer.
  buildTower() {
    const legMaterial = new THREE.MeshStandardMaterial({ color: 0x241f2c, roughness: 0.85 });
    const legGeometry = new THREE.CylinderGeometry(0.24, 0.32, TOWER.legY, 8);

    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(legGeometry, legMaterial);
      leg.position.set(TOWER.x, TOWER.legY / 2, START.z + side * 2.6);
      this.scene.add(leg);
    }

    // A cross brace between the legs, under the face.
    const brace = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.24, 5.4),
      legMaterial
    );
    brace.position.set(TOWER.x, TOWER.legY - 1.6, START.z);
    this.scene.add(brace);

    // The face itself, turned back up the strip to the start line, with a
    // backing behind it so the tower is seen from the shut-down road too.
    this.towerCanvas = document.createElement('canvas');
    this.towerCanvas.width = 512;
    this.towerCanvas.height = 320;

    this.towerTexture = new THREE.CanvasTexture(this.towerCanvas);
    this.towerTexture.colorSpace = THREE.SRGBColorSpace;

    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, TOWER.height + 0.3, TOWER.width + 0.3),
      new THREE.MeshStandardMaterial({ color: 0x1a1424, roughness: 0.8 })
    );
    backing.position.set(TOWER.x + 0.24, TOWER.y, START.z);
    this.scene.add(backing);

    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(TOWER.width, TOWER.height),
      new THREE.MeshBasicMaterial({ map: this.towerTexture })
    );
    face.position.set(TOWER.x, TOWER.y, START.z);
    face.rotation.y = -Math.PI / 2;
    this.scene.add(face);

    // The glow over it, going as a new best is kept.
    this.towerFlash = 0;
    this.towerGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(TOWER.width, TOWER.height),
      new THREE.MeshBasicMaterial({ color: 0xffc23d, transparent: true, opacity: 0 })
    );
    this.towerGlow.position.set(TOWER.x - 0.03, TOWER.y, START.z);
    this.towerGlow.rotation.y = -Math.PI / 2;
    this.scene.add(this.towerGlow);

    // The light over the face, so the clock is read lit down the strip.
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.18, TOWER.width),
      new THREE.MeshBasicMaterial({ color: 0xfff0c0 })
    );
    lamp.position.set(TOWER.x, TOWER.y + TOWER.height / 2 + 0.3, START.z);
    this.scene.add(lamp);

    // The PA horn under the face, spread down the strip to the start line, so
    // a voice out of it is heard before the strip is seen.
    const horn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.52, 0.14, 1.2, 12, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0x8a7458, roughness: 0.7, metalness: 0.35, side: THREE.DoubleSide
      })
    );
    horn.rotation.z = Math.PI / 2;
    horn.position.set(TOWER.x - 0.9, TOWER.y - TOWER.height / 2 - 0.35, START.z);
    this.scene.add(horn);

    const mount = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.5, 0.3),
      legMaterial
    );
    mount.position.set(TOWER.x - 0.4, TOWER.y - TOWER.height / 2 - 0.35, START.z);
    this.scene.add(mount);

    this.drawTower();
  }

  /// The clock on the face of the tower reads the last run as it came through
  /// the line, and the quickest pass ever run at the strip under it.
  drawTower() {
    const ctx = this.towerCanvas.getContext('2d');
    const w = this.towerCanvas.width;
    const h = this.towerCanvas.height;

    const run = this.lastRun;
    const time = run && typeof run.time === 'number' ? run.time : null;

    ctx.fillStyle = '#120c1c';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 194, 61, 0.85)';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, w - 12, h - 12);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd479';
    ctx.font = 'bold 22px -apple-system, system-ui, sans-serif';
    ctx.fillText('THE TOWER', w / 2, 34);

    // The clock face: a ring with a tick at every hour, and a hand standing at
    // the second the last run came through the line.
    const cx = w / 2;
    const cy = 150;
    const radius = 76;

    ctx.strokeStyle = 'rgba(255, 194, 61, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 12; i += 1) {
      const angle = (i / 12) * Math.PI * 2;
      const long = i % 3 === 0;

      ctx.strokeStyle = long ? 'rgba(255, 212, 121, 0.9)' : 'rgba(247, 241, 255, 0.28)';
      ctx.lineWidth = long ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.sin(angle) * (radius - 12), cy - Math.cos(angle) * (radius - 12));
      ctx.lineTo(cx + Math.sin(angle) * (radius - 4), cy - Math.cos(angle) * (radius - 4));
      ctx.stroke();
    }

    if (time !== null) {
      const angle = ((time % 60) / 60) * Math.PI * 2;

      ctx.strokeStyle = '#ffd479';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.sin(angle) * (radius - 22), cy - Math.cos(angle) * (radius - 22));
      ctx.stroke();
    }

    // The clock the last run stopped at, on the face of the tower.
    ctx.fillStyle = time === null ? 'rgba(247, 241, 255, 0.45)' : '#f7f1ff';
    ctx.font = 'bold 36px -apple-system, system-ui, sans-serif';
    ctx.fillText(time === null ? '—' : `${time.toFixed(2)}s`, cx, cy + 4);

    // The quickest pass ever run at the strip, under it.
    const best = this.getBest ? this.getBest() : null;

    ctx.fillStyle = '#ffd479';
    ctx.font = 'bold 24px -apple-system, system-ui, sans-serif';
    ctx.fillText(best && typeof best.time === 'number'
      ? `The best · ${best.time.toFixed(2)}s`
      : 'The best · nothing yet', cx, h - 34);

    this.towerTexture.needsUpdate = true;
  }

  /// The board of the last five runs under the timing tower: a lit board on two
  /// posts beside the legs, with its face turned back up the strip to the start
  /// line and a back of it turned the other way, so the last five runs are read
  /// from the start line as well as from the shut-down road.
  buildRuns() {
    const postMaterial = new THREE.MeshStandardMaterial({ color: 0x241f2c, roughness: 0.85 });
    const postHeight = RUNS.y - RUNS.height / 2;

    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.22, postHeight, 8),
        postMaterial
      );
      post.position.set(
        RUNS.x + 0.2,
        postHeight / 2,
        RUNS.z + side * (RUNS.width / 2 - 0.6)
      );
      this.scene.add(post);
    }

    this.runsCanvas = document.createElement('canvas');
    this.runsCanvas.width = 640;
    this.runsCanvas.height = 448;

    this.runsTexture = new THREE.CanvasTexture(this.runsCanvas);
    this.runsTexture.colorSpace = THREE.SRGBColorSpace;

    // A backing between the two faces, so the board is seen edge-on from the line
    // as well as read from either end of it.
    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, RUNS.height + 0.3, RUNS.width + 0.3),
      new THREE.MeshStandardMaterial({ color: 0x1a1424, roughness: 0.8 })
    );
    backing.position.set(RUNS.x + 0.18, RUNS.y, RUNS.z);
    this.scene.add(backing);

    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(RUNS.width, RUNS.height),
      new THREE.MeshBasicMaterial({ map: this.runsTexture })
    );
    face.position.set(RUNS.x, RUNS.y, RUNS.z);
    face.rotation.y = -Math.PI / 2;
    this.scene.add(face);

    // The other side of it, turned down the strip, read from the shut-down road.
    const back = new THREE.Mesh(
      new THREE.PlaneGeometry(RUNS.width, RUNS.height),
      new THREE.MeshBasicMaterial({ map: this.runsTexture })
    );
    back.position.set(RUNS.x + 0.36, RUNS.y, RUNS.z);
    back.rotation.y = Math.PI / 2;
    this.scene.add(back);

    // The glow over both faces, going as a new best is put up on the board.
    this.runsGlowMaterial = new THREE.MeshBasicMaterial({
      color: 0xffc23d, transparent: true, opacity: 0
    });

    for (const x of [RUNS.x - 0.03, RUNS.x + 0.39]) {
      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(RUNS.width, RUNS.height),
        this.runsGlowMaterial
      );
      glow.position.set(x, RUNS.y, RUNS.z);
      glow.rotation.y = x < RUNS.x ? -Math.PI / 2 : Math.PI / 2;
      this.scene.add(glow);
    }

    // The lamp over the board, so the last five runs are read lit from the line.
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.18, RUNS.width),
      new THREE.MeshBasicMaterial({ color: 0xfff0c0 })
    );
    lamp.position.set(RUNS.x + 0.2, RUNS.y + RUNS.height / 2 + 0.3, RUNS.z);
    this.scene.add(lamp);

    this.drawRuns();
  }

  /// The board of the last five runs reads the clock of each of them and the car
  /// that ran it, the newest at the top, and the quickest of them lit gold.
  drawRuns() {
    const ctx = this.runsCanvas.getContext('2d');
    const w = this.runsCanvas.width;
    const h = this.runsCanvas.height;

    const runs = this.runs || [];
    const quickest = runs.length > 0
      ? Math.min(...runs.map((run) => run.time))
      : null;

    ctx.fillStyle = '#120c1c';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 194, 61, 0.85)';
    ctx.lineWidth = 8;
    ctx.strokeRect(5, 5, w - 10, h - 10);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd479';
    ctx.font = 'bold 30px -apple-system, system-ui, sans-serif';
    ctx.fillText('THE LAST FIVE', w / 2, 40);

    ctx.strokeStyle = 'rgba(255, 194, 61, 0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(26, 70);
    ctx.lineTo(w - 26, 70);
    ctx.stroke();

    if (runs.length === 0) {
      ctx.fillStyle = 'rgba(247, 241, 255, 0.45)';
      ctx.font = '600 28px -apple-system, system-ui, sans-serif';
      ctx.fillText('Nothing run yet', w / 2, h / 2 + 28);
    }

    runs.forEach((run, index) => {
      const y = 112 + index * 64;
      const gold = run.time === quickest;

      // Where the run sits down the board from the newest of them.
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(247, 241, 255, 0.3)';
      ctx.font = '700 24px -apple-system, system-ui, sans-serif';
      ctx.fillText(`${index + 1}`, 44, y);

      // The clock it ran the quarter mile in.
      ctx.textAlign = 'left';
      ctx.fillStyle = gold ? '#ffd479' : 'rgba(247, 241, 255, 0.85)';
      ctx.font = gold
        ? '800 40px -apple-system, system-ui, sans-serif'
        : '700 32px -apple-system, system-ui, sans-serif';
      ctx.fillText(`${run.time.toFixed(2)}s`, 76, y);

      // The car that ran it.
      ctx.textAlign = 'right';
      ctx.fillStyle = gold ? '#ffd479' : 'rgba(247, 241, 255, 0.55)';
      ctx.font = '600 24px -apple-system, system-ui, sans-serif';
      ctx.fillText(run.car || 'a car off the street', w - 34, y);
    });

    // The ghost of the best quarter mile, and whether the car is ahead of it or
    // behind as the run goes down the strip: the cold blue of the ghost while
    // the car is ahead of it, and gold while the car is behind it.
    const ahead = typeof this.ghostGap === 'number';

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(247, 241, 255, 0.4)';
    ctx.font = '600 22px -apple-system, system-ui, sans-serif';
    ctx.fillText('GHOST', 26, 414);

    ctx.textAlign = 'right';
    ctx.fillStyle = !ahead
      ? 'rgba(247, 241, 255, 0.35)'
      : this.ghostGap > 0 ? '#7fd8ff' : '#ffd479';
    ctx.font = '700 22px -apple-system, system-ui, sans-serif';
    ctx.fillText(!ahead
      ? 'nothing yet'
      : `${this.ghostGap > 0 ? '+' : '−'}${Math.abs(this.ghostGap).toFixed(2)}s`,
      w - 26, 414);

    this.runsTexture.needsUpdate = true;
  }

  /// A quarter mile run goes up on the board under the tower, whether it was run
  /// by the player or by a pair off the street: it goes on at the top of the
  /// last five, and the oldest of them drops off the bottom of it.
  boardRun(time, car) {
    if (typeof time !== 'number' || time <= 0) return;

    this.runs.unshift({ time, car: car ?? null });
    if (this.runs.length > RUNS_KEPT) this.runs.length = RUNS_KEPT;

    this.drawRuns();
  }

  /// The marshal on the line at the strip: a man in a vest on the shoulder
  /// beside the start line, with a yellow flag he throws across the line to call
  /// off a car that is not fit to make a run down it.
  buildMarshal() {
    const group = new THREE.Group();
    group.position.set(MARSHAL.x, 0, MARSHAL.z);
    // He stands on the shoulder looking across the road at the line.
    group.rotation.y = Math.PI;
    this.scene.add(group);

    const vest = new THREE.MeshStandardMaterial({ color: 0xe6e0d0, roughness: 0.85 });
    const stripe = new THREE.MeshStandardMaterial({ color: 0xd9541f, roughness: 0.75 });
    const skin = new THREE.MeshStandardMaterial({ color: 0x8a5a42, roughness: 0.8 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x241f2c, roughness: 0.85 });

    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.95, 0.32), dark);
    legs.position.set(0, 0.48, 0);
    group.add(legs);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.72, 0.38), vest);
    body.position.set(0, 1.3, 0);
    group.add(body);

    // The stripe over the vest, so he reads as the marshal on the line.
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.42), stripe);
    band.position.set(0, 1.26, 0);
    group.add(band);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), skin);
    head.position.set(0, 1.82, 0);
    group.add(head);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.38), stripe);
    cap.position.set(0, 1.98, 0);
    group.add(cap);

    // The flag arm: hung at his side while the strip runs, and thrown across
    // the line as a car that is not fit to run is waved off it.
    this.waveArm = new THREE.Group();
    this.waveArm.position.set(0.34, 1.58, 0);
    this.waveArm.rotation.z = 0.35;
    group.add(this.waveArm);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.6, 0.16), vest);
    arm.position.set(0, 0.28, 0);
    this.waveArm.add(arm);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.5, 6), dark);
    pole.position.set(0, 1.15, 0);
    this.waveArm.add(pole);

    this.waveFlag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.62),
      new THREE.MeshStandardMaterial({
        color: 0xffc23d, roughness: 0.8, side: THREE.DoubleSide
      })
    );
    this.waveFlag.position.set(0.52, 1.3, 0);
    this.waveArm.add(this.waveFlag);
  }

  /// The grandstand on the shoulder past the start line: a bank of seats with
  /// the crowd that fills it while a rung or the champion comes to the line.
  buildStand() {
    const group = new THREE.Group();
    group.position.set(STAND.x, 0, STAND.z);
    this.scene.add(group);

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(STAND.width, 1.1, STAND.depth),
      new THREE.MeshStandardMaterial({ color: 0x1b1622, roughness: 0.9 })
    );
    base.position.y = 0.55;
    group.add(base);

    const seats = [];

    // The rows of seats, each stepped up and back from the one under it.
    for (let row = 0; row < STAND.rows; row += 1) {
      const z = -STAND.depth / 2 + 1.2
        + row * ((STAND.depth - 2.4) / Math.max(1, STAND.rows - 1));
      const y = 1.2 + row * 0.62;

      const bench = new THREE.Mesh(
        new THREE.BoxGeometry(STAND.width - 0.8, 0.28, 0.9),
        new THREE.MeshStandardMaterial({ color: 0x2c2434, roughness: 0.8 })
      );
      bench.position.set(0, y, z);
      group.add(bench);

      for (let seat = 0; seat < STAND.seats; seat += 1) {
        const x = -STAND.width / 2 + 1.4
          + seat * ((STAND.width - 2.8) / Math.max(1, STAND.seats - 1));
        const across = (seat + 1) / (STAND.seats + 1);

        // Where the wave reaches the seat: the bank is gone round a row at a
        // time, out along one row and back along the one behind it.
        seats.push({
          x,
          y: y + 0.6,
          z,
          wave: (row + (row % 2 === 0 ? across : 1 - across)) / STAND.rows
        });
      }
    }

    this.standSeats = seats;

    // The crowd in their seats: a body and a head each, instanced so a full bank
    // is two draws rather than one for every one of them.
    this.standBodies = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.46, 0.9, 0.46),
      new THREE.MeshStandardMaterial({ color: 0x3a3048, roughness: 0.9 }),
      seats.length
    );
    this.standHeads = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.2, 6, 5),
      new THREE.MeshStandardMaterial({ color: 0x8a5a42, roughness: 0.8 }),
      seats.length
    );

    group.add(this.standBodies);
    group.add(this.standHeads);

    this.applyStand();
  }

  /// The coat of rubber laid down the quarter mile: a dark band down the road
  /// with a pair of tracks worn into it by the rear tyres. It is nearly gone
  /// once the runs have scrubbed it off and dark where the truck has just been.
  buildRubber() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;

    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#2a2430';
    ctx.fillRect(0, 0, 256, 256);

    // The coat laid on unevenly, darker where the truck has been over the same
    // stretch of the road twice.
    for (let index = 0; index < 120; index += 1) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;

      ctx.fillStyle = `rgba(18, 14, 24, ${0.05 + Math.random() * 0.12})`;
      ctx.fillRect(x, y, 8 + Math.random() * 26, 4 + Math.random() * 14);
    }

    // The black laid down by the rear tyres, one pair in either lane.
    ctx.fillStyle = '#15111c';
    for (const y of [56, 184]) ctx.fillRect(0, y - 8, 256, 16);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.repeat.set(36, 1);

    this.rubberBand = new THREE.Mesh(
      new THREE.PlaneGeometry(FINISH.x - START.x + 12, BEAM.reach * 2),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: 0 })
    );
    this.rubberBand.rotation.x = -Math.PI / 2;
    this.rubberBand.position.set((START.x + FINISH.x) / 2, 0.03, START.z);
    this.scene.add(this.rubberBand);
  }

  /// The truck that drags the strip between runs: a tanker turned to drive down
  /// the quarter mile with the bar it lays the coat out of under the back of it,
  /// seen coming down the road from the line as well as from the shut-down road.
  buildTrackTruck() {
    const group = new THREE.Group();
    group.rotation.y = Math.PI / 2;
    group.visible = false;
    this.scene.add(group);
    this.truck = group;

    const shell = new THREE.MeshStandardMaterial({ color: 0x6b5a86, roughness: 0.75 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x241f2c, roughness: 0.9 });
    const trim = new THREE.MeshStandardMaterial({ color: 0xc8a04a, roughness: 0.6 });
    const lamp = new THREE.MeshBasicMaterial({ color: 0xffc23d });

    // The cab at the front of it, with a gold stripe along the door.
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.9, 2.2), shell);
    cab.position.set(0, 1.35, 2.2);
    group.add(cab);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.36, 2.24), trim);
    stripe.position.set(0, 1.5, 2.2);
    group.add(stripe);

    // The tank of it over the back axle, sitting a little lower than the cab.
    const tank = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.6, 4.4), dark);
    tank.position.set(0, 1.25, -0.9);
    group.add(tank);

    // The bar under the back of it that the coat comes out of.
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 0.6), trim);
    bar.position.set(0, 0.2, -3.4);
    group.add(bar);

    // The lamps over the cab, so it is seen coming down the road at night.
    const lamps = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 0.16), lamp);
    lamps.position.set(0, 2.4, 2.3);
    group.add(lamps);

    // The wheels under it: four of them, turned across the truck.
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.4, 10), dark);
    wheel.rotation.z = Math.PI / 2;

    for (const x of [-1.2, 1.2]) {
      for (const z of [2.3, -2.1]) {
        const mesh = wheel.clone();
        mesh.position.set(x, 0.5, z);
        group.add(mesh);
      }
    }
  }

  /// The rain over the strip: a soaking washes the coat off the quarter mile
  /// over a few seconds, so the launch off the line drops back to what a bare
  /// road gives and the truck has to come out again once the rain has passed.
  /// The strip is read wet rather than dragged, so a night of passes in the rain
  /// is a night without grip.
  updateRain(dt) {
    this.wet = this.surface
      ? Math.max(0, Math.min(1, this.surface.wet ?? 0))
      : 0;

    if (this.wet <= WET.soak) return;

    // The coat is washed off the road as the rain comes in on it, and it goes
    // off the strip rather than being left half dragged on a wet road.
    this.rubber = Math.max(0, this.rubber - (dt / WET.wash) * this.wet);
  }

  /// The truck is out between the runs: the coat on the strip is seen by how
  /// dark the band down the quarter mile is, the passes scrub a little of it off,
  /// and the truck comes out again once the car that made a pass has gone.
  updateTrackTruck(dt, roaming) {
    // The coat is read off the road itself, so a night of runs is read off the
    // surface as much as off the clock.
    this.rubberBand.material.opacity = 0.05 + 0.45 * this.rubber;

    // The truck is only out on a night the strip is quiet.
    if (!roaming) {
      this.truck.visible = false;
      return;
    }

    // The rain is on the road, so the truck is not sent out onto it, and one
    // caught out there is sent home until the strip has dried.
    if (this.wet > WET.soak) {
      this.laying = false;
      this.truck.visible = false;
      return;
    }

    // Down the quarter mile, laying the coat behind it as it goes.
    if (this.laying) {
      this.lay += TRUCK.speed * dt;
      this.truck.position.x = START.x - 6 + this.lay;

      if (this.truck.position.x >= FINISH.x + 6) {
        this.laying = false;
        this.rubber = 1;
      }

      this.truck.visible = this.laying;
      return;
    }

    // The strip is left for a moment after a pass, and the car that made it has
    // to have gone back up the road before the truck comes out behind it.
    this.rest = Math.max(0, this.rest - dt);

    const player = this.getPlayer();
    const away = Math.hypot(player.position.x - START.x, player.position.z - START.z);

    if (this.rest > 0 || this.rubber > 0.999 || away < 30) {
      this.truck.visible = false;
      return;
    }

    this.laying = true;
    this.lay = 0;
    this.truck.position.set(START.x - 6, 0, START.z);
    this.truck.visible = true;
  }

  /// The victory lane past the finish line: a painted box off the shut-down road
  /// with a checkered banner over it, so a won run is taken off the road into it
  /// and the win is seen from the shut-down road as well as driven into it.
  buildLane() {
    const paint = new THREE.Mesh(
      new THREE.PlaneGeometry(LANE.width, LANE.depth),
      new THREE.MeshBasicMaterial({ map: laneTexture(), transparent: true })
    );
    paint.rotation.x = -Math.PI / 2;
    paint.position.set(LANE.x, 0.04, LANE.z);
    this.scene.add(paint);

    // The banner over it, stood on a post either side of the box, so it is read
    // off the shut-down road.
    const postMaterial = new THREE.MeshStandardMaterial({ color: 0x241f2c, roughness: 0.85 });
    const postGeometry = new THREE.CylinderGeometry(0.12, 0.16, 5.4, 8);

    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(postGeometry, postMaterial);
      post.position.set(LANE.x + side * (LANE.width / 2 + 0.2), 2.7, LANE.z);
      this.scene.add(post);
    }

    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(LANE.width + 1, 1.4),
      new THREE.MeshBasicMaterial({ map: laneBannerTexture(), side: THREE.DoubleSide })
    );
    banner.position.set(LANE.x, 4.7, LANE.z);
    this.scene.add(banner);
  }

  /// Whether the car is stood in the victory lane.
  inLane(player) {
    return Math.abs(player.position.x - LANE.x) < LANE.width / 2
      && Math.abs(player.position.z - LANE.z) < LANE.depth / 2;
  }

  /// A won run is taken into the victory lane: the tower calls it out over the
  /// PA, the crowd comes to the rope and roars, and the photographer shoots the
  /// car stood in it with the run's clock under it.
  beginLane() {
    this.laneArmed = 0;
    this.laneTime = LANE_HOLD;
    this.laneCheer = 1;
    this.standFilled = true;
    this.standRoar = 1;

    this.call('victory');

    const time = this.lastRun && typeof this.lastRun.time === 'number'
      ? this.lastRun.time
      : null;

    if (this.onLane) this.onLane(time);
  }

  /// The victory lane is open for a few seconds after a won run, and the car is
  /// stood in it: the crowd comes to the rope and roars over it, and it is driven
  /// away once it has sat there a few seconds.
  updateLane(dt, roaming) {
    const player = this.getPlayer();

    // The crowd stands at the rope and roars over the car, which sits there a few
    // seconds before it is driven away.
    if (this.laneTime > 0) {
      this.laneTime = Math.max(0, this.laneTime - dt);

      this.standFilled = true;
      this.standRoar = Math.max(this.standRoar, 0.9);

      // Driving out of the box ends it, and the bank takes the crowd back.
      if (!roaming || !this.inLane(player) || Math.abs(player.speed) > 6) {
        this.laneTime = 0;
        this.laneCheer = 0;
      }

      return;
    }

    // The crowd stands back into the bank once the car has been driven away.
    this.laneCheer = Math.max(0, this.laneCheer - dt * 0.35);

    // A won run leaves it open for a few seconds, and rolling off the shut-down
    // road into the box takes the car in.
    if (this.laneArmed <= 0) return;
    this.laneArmed = Math.max(0, this.laneArmed - dt);

    if (!roaming) return;
    if (!this.inLane(player) || Math.abs(player.speed) > 7) return;

    this.beginLane();
  }

  /// The car park off the access road beside the strip: a painted lot with the
  /// crowd's cars stood nose in and their lamps off, empty until the bank fills.
  buildPark() {
    const lot = new THREE.Mesh(
      new THREE.PlaneGeometry(PARK.bays * PARK.bay + 1.4, PARK.depth),
      new THREE.MeshStandardMaterial({ map: parkTexture(PARK.bays), roughness: 0.86 })
    );
    lot.rotation.x = -Math.PI / 2;
    lot.position.set(PARK.x, 0.035, PARK.z);
    this.scene.add(lot);

    this.parkedCars = [];
    this.parkedShown = -1;

    const left = PARK.x - (PARK.bays - 1) * PARK.bay / 2;

    for (let index = 0; index < PARK.bays; index += 1) {
      const model = buildCar({
        style: PARK_STYLES[index % PARK_STYLES.length],
        color: PARK_COLOURS[index % PARK_COLOURS.length],
        accent: 0xffc23d
      });

      model.group.position.set(left + index * PARK.bay, 0, PARK.z);
      model.group.rotation.y = Math.PI;
      model.group.visible = false;

      // Parked up with the lamps off.
      for (const beam of model.beams) beam.visible = false;

      this.scene.add(model.group);
      this.parkedCars.push(model.group);
    }
  }

  /// The car park fills up as the grandstand does, and empties again once the run
  /// is settled and the bank has gone home.
  updatePark() {
    if (!this.parkedCars) return;

    const filled = Math.round(
      Math.max(0, Math.min(1, this.standFill)) * this.parkedCars.length
    );
    if (filled === this.parkedShown) return;

    this.parkedShown = filled;
    this.parkedCars.forEach((group, index) => {
      group.visible = index < filled;
    });
  }

  /// The tyre trailer on the shoulder at the strip: a stack of fresh sets on the
  /// back of it with a board over them, and a car stood beside it is fitted with
  /// a set for what the board says.
  buildTyres() {
    const group = new THREE.Group();
    group.position.set(TYRES.x, 0, TYRES.z);
    this.scene.add(group);

    const shell = new THREE.MeshStandardMaterial({ color: 0x3a3048, roughness: 0.85 });
    const rubber = new THREE.MeshStandardMaterial({ color: 0x14121a, roughness: 0.95 });

    const bed = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.5, 2.6), shell);
    bed.position.y = 0.75;
    group.add(bed);

    // The stacks of them on the back of it.
    for (const x of [-1.2, 0, 1.2]) {
      for (let index = 0; index < 4; index += 1) {
        const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.16, 6, 12), rubber);
        tyre.rotation.x = Math.PI / 2;
        tyre.position.set(x, 1.25 + index * 0.3, 0);
        group.add(tyre);
      }
    }

    // The part-worn sets on a low rack in front of it, scuffed grey with what
    // they have already been down the quarter mile.
    const scuffed = new THREE.MeshStandardMaterial({ color: 0x35303c, roughness: 1 });

    const rack = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.6, 1.2), shell);
    rack.position.set(0, 0.3, 2);
    group.add(rack);

    for (const x of [-1, 0, 1]) {
      for (let index = 0; index < 2; index += 1) {
        const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.16, 6, 12), scuffed);
        tyre.rotation.x = Math.PI / 2;
        tyre.position.set(x, 0.72 + index * 0.3, 2);
        group.add(tyre);
      }
    }

    // The board over it, read from the strip.
    this.tyresCanvas = document.createElement('canvas');
    this.tyresCanvas.width = 256;
    this.tyresCanvas.height = 128;
    this.tyresTexture = new THREE.CanvasTexture(this.tyresCanvas);
    this.tyresTexture.colorSpace = THREE.SRGBColorSpace;
    this.drawTyres();

    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 1.9, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x241f2c, roughness: 0.85 })
    );
    backing.position.set(0, 3.2, 0);
    group.add(backing);

    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 1.6),
      new THREE.MeshBasicMaterial({ map: this.tyresTexture })
    );
    board.position.set(0, 3.2, 0.12);
    group.add(board);
  }

  drawTyres() {
    const ctx = this.tyresCanvas.getContext('2d');
    ctx.fillStyle = '#120c1c';
    ctx.fillRect(0, 0, 256, 128);

    ctx.strokeStyle = 'rgba(255, 194, 61, 0.8)';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 244, 116);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd479';
    ctx.font = 'bold 26px -apple-system, system-ui, sans-serif';
    ctx.fillText('TYRES', 128, 32);

    // A fresh set, and the part-worn one beside it that comes to less.
    ctx.fillStyle = '#f7f1ff';
    ctx.font = 'bold 24px -apple-system, system-ui, sans-serif';
    ctx.fillText(`FRESH $${TYRES.price}`, 128, 70);

    ctx.fillStyle = 'rgba(255, 232, 184, 0.72)';
    ctx.font = 'bold 20px -apple-system, system-ui, sans-serif';
    ctx.fillText(`PART WORN $${PART_WORN.price}`, 128, 104);

    this.tyresTexture.needsUpdate = true;
  }

  /// A car stopped at the trailer has a set fitted, and what it costs comes out
  /// of the cash: a fresh one, or the part-worn one it also sells, which is
  /// already scrubbed and lets go sooner. A set that has let go is all either of
  /// them is needed for.
  updateTyres(dt, player, roaming) {
    if (!roaming) {
      this.tyreHold = 0;
      return;
    }

    const away = Math.hypot(player.position.x - TYRES.x, player.position.z - TYRES.z);
    if (away > 6 || Math.abs(player.speed) > 2 || player.tyres > 0.99) {
      this.tyreHold = 0;
      return;
    }

    this.tyreHold += dt;
    if (this.tyreHold < TYRES.hold) return;

    this.tyreHold = 0;
    if (this.onTyres) {
      this.onTyres(TYRES.price, PART_WORN.price, PART_WORN.tread);
    }
  }

  /// The pressure board beside the tyre trailer: a lit board on a post, turned to
  /// the strip, that reads what the rear set of the car stood beside it is pumped
  /// to, so the set is known from the line before it goes up on it.
  buildPressureBoard() {
    const group = new THREE.Group();
    group.position.set(PRESSURE_BOARD.x, 0, PRESSURE_BOARD.z);
    // Turned to face the strip, so the board is read from the line.
    group.rotation.y = Math.PI;
    this.scene.add(group);

    const frame = new THREE.MeshStandardMaterial({ color: 0x3a3048, roughness: 0.85 });

    // The post it stands on, and the board on top of it, above the trailer.
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.1, 8), frame);
    post.position.y = 1.55;
    group.add(post);

    this.pressureCanvas = document.createElement('canvas');
    this.pressureCanvas.width = 256;
    this.pressureCanvas.height = 128;
    this.pressureTexture = new THREE.CanvasTexture(this.pressureCanvas);
    this.pressureTexture.colorSpace = THREE.SRGBColorSpace;
    this.drawPressureBoard();

    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(3, 1.8, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x241f2c, roughness: 0.85 })
    );
    backing.position.set(0, 3.9, 0);
    group.add(backing);

    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 1.5),
      new THREE.MeshBasicMaterial({ map: this.pressureTexture })
    );
    board.position.set(0, 3.9, 0.1);
    group.add(board);
  }

  drawPressureBoard() {
    const ctx = this.pressureCanvas.getContext('2d');
    ctx.fillStyle = '#120c1c';
    ctx.fillRect(0, 0, 256, 128);

    ctx.strokeStyle = 'rgba(255, 194, 61, 0.8)';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 244, 116);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd479';
    ctx.font = 'bold 24px -apple-system, system-ui, sans-serif';
    ctx.fillText('REAR SET', 128, 36);

    // What the car stood beside the trailer is pumped to: a soft set hooks up off
    // the line, a hard one rolls quicker down the strip.
    const shown = this.pressureShown;

    if (shown) {
      ctx.fillStyle = '#f7f1ff';
      ctx.font = 'bold 30px -apple-system, system-ui, sans-serif';
      ctx.fillText(shown.name.toUpperCase(), 128, 74);

      ctx.fillStyle = 'rgba(255, 232, 184, 0.78)';
      ctx.font = 'bold 22px -apple-system, system-ui, sans-serif';
      ctx.fillText(`${shown.psi} psi`, 128, 106);
    } else {
      ctx.fillStyle = 'rgba(255, 232, 184, 0.62)';
      ctx.font = '500 20px -apple-system, system-ui, sans-serif';
      ctx.fillText('Stood by', 128, 74);
      ctx.font = '500 18px -apple-system, system-ui, sans-serif';
      ctx.fillText('with the car', 128, 102);
    }

    this.pressureTexture.needsUpdate = true;
  }

  /// A car stood beside the trailer has the pressures of its rear set read on the
  /// board, and the board is written again as the car stood there or the set it is
  /// pumped to changes. A car set soft or hard is read there before it goes up on
  /// the line, and nothing is written on a car that is rolling past it.
  updatePressureBoard(dt, player, roaming) {
    if (!roaming) {
      this.pressureHold = 0;
      return;
    }

    const away = Math.hypot(
      player.position.x - PRESSURE_BOARD.x,
      player.position.z - PRESSURE_BOARD.z
    );
    if (away > PRESSURE_BOARD.reach || Math.abs(player.speed) > 2) {
      this.pressureHold = 0;
      return;
    }

    this.pressureHold += dt;
    if (this.pressureHold < PRESSURE_BOARD.hold) return;

    this.pressureHold = 0;

    const key = this.getPressure ? this.getPressure() : 'stock';
    const car = this.getCarName ? this.getCarName() : '';

    if (this.pressureShown && this.pressureShown.key === key
      && this.pressureShown.car === car) return;

    this.pressureShown = {
      key,
      car,
      name: key,
      psi: PRESSURE_PSI[key] ?? PRESSURE_PSI.stock
    };
    this.drawPressureBoard();
  }

  /// The tech inspector's card beside the tree: a lit card on a post that reads
  /// what the car stood on the line comes to — what it weighs, the cage it
  /// carries and what its rear set is pumped to.
  buildTechCard() {
    const group = new THREE.Group();
    group.position.set(TECH.x, 0, TECH.z);
    this.scene.add(group);

    const frame = new THREE.MeshStandardMaterial({ color: 0x3a3048, roughness: 0.85 });

    // The post it stands on, with the card on top of it beside the tree.
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.2, 8), frame);
    post.position.y = 1.1;
    group.add(post);

    this.techCanvas = document.createElement('canvas');
    this.techCanvas.width = 256;
    this.techCanvas.height = 128;
    this.techTexture = new THREE.CanvasTexture(this.techCanvas);
    this.techTexture.colorSpace = THREE.SRGBColorSpace;
    this.drawTechCard();

    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.5, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x241f2c, roughness: 0.85 })
    );
    backing.position.set(0, 2.9, 0);
    group.add(backing);

    const card = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 1.2),
      new THREE.MeshBasicMaterial({ map: this.techTexture })
    );
    card.position.set(0, 2.9, 0.1);
    group.add(card);
  }

  drawTechCard() {
    const ctx = this.techCanvas.getContext('2d');
    ctx.fillStyle = '#120c1c';
    ctx.fillRect(0, 0, 256, 128);

    ctx.strokeStyle = 'rgba(255, 194, 61, 0.8)';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 244, 116);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd479';
    ctx.font = 'bold 23px -apple-system, system-ui, sans-serif';
    ctx.fillText('TECH', 128, 32);

    // What the car on the line came to, and what it carries into the class.
    const shown = this.techShown;

    if (shown) {
      ctx.fillStyle = '#f7f1ff';
      ctx.font = 'bold 22px -apple-system, system-ui, sans-serif';
      ctx.fillText(`${shown.weight.toLocaleString('en-US')} kg`, 128, 62);

      const set = shown.pressure.charAt(0).toUpperCase() + shown.pressure.slice(1);
      ctx.fillStyle = 'rgba(255, 232, 184, 0.78)';
      ctx.font = 'bold 17px -apple-system, system-ui, sans-serif';
      ctx.fillText(`cage ${shown.cage} · ${set}`, 128, 86);

      ctx.fillStyle = shown.over ? '#ff8a6a' : '#ffd479';
      ctx.font = 'bold 19px -apple-system, system-ui, sans-serif';
      ctx.fillText(shown.over
        ? `OVER BY ${(shown.weight - TECH.limit).toLocaleString('en-US')} kg`
        : 'WITHIN THE CLASS', 128, 110);
    } else {
      ctx.fillStyle = 'rgba(255, 232, 184, 0.62)';
      ctx.font = '500 20px -apple-system, system-ui, sans-serif';
      ctx.fillText('Stood by', 128, 74);
      ctx.font = '500 18px -apple-system, system-ui, sans-serif';
      ctx.fillText('on the line', 128, 102);
    }

    this.techTexture.needsUpdate = true;
  }

  /// The card beside the tree is written again as the car stood on the line or
  /// the set-up it came to changes, so a car over what the class allows is read
  /// there before the inspector turns it away.
  updateTechCard(dt, player, roaming) {
    if (!roaming) {
      this.techHold = 0;
      return;
    }

    const toLine = Math.hypot(player.position.x - START.x, player.position.z - START.z);
    if (toLine > TECH.reach || Math.abs(player.speed) > 2) {
      this.techHold = 0;
      return;
    }

    this.techHold += dt;
    if (this.techHold < TECH.hold) return;

    this.techHold = 0;

    const weight = this.getWeight ? this.getWeight() : 0;
    const cage = this.getCage ? this.getCage() : 0;
    const pressure = this.getPressure ? this.getPressure() : 'stock';

    const shown = this.techShown;
    if (shown && shown.weight === weight && shown.cage === cage
      && shown.pressure === pressure) return;

    this.techShown = { weight, cage, pressure, over: weight > TECH.limit };
    this.drawTechCard();
  }

  /// Whether the car on the line is over what the class allows on a race night:
  /// nothing is over the class on a test and tune night, where nothing is staked
  /// and the strip is open to the clock alone.
  overClass() {
    const test = this.getTestNight ? this.getTestNight() : null;
    if (test && test.on) return false;

    const weight = this.getWeight ? this.getWeight() : 0;
    return weight > TECH.limit;
  }

  /// The tech inspector sends a car over what the class allows back to the shop
  /// to be stripped out before it runs: nothing is staked or taken on it, and the
  /// reason is written in the ticker so a car turned away is heard at the line.
  techOff() {
    if (this.techRefused) return;

    this.techRefused = true;
    this.cooldown = 4;
    this.drawTechCard();

    if (this.onTech) this.onTech();
  }

  /// The scales on the shoulder beside the start line: a low pad a car is driven
  /// onto to be weighed before a run, with a lit board on a post beside it that
  /// reads what the car and the driver come to and what is on each of its corners.
  buildScales() {
    const group = new THREE.Group();
    group.position.set(SCALES.x, 0, SCALES.z);
    this.scene.add(group);

    const frame = new THREE.MeshStandardMaterial({ color: 0x3a3048, roughness: 0.85 });
    const steel = new THREE.MeshStandardMaterial({ color: 0x6a6376, roughness: 0.5, metalness: 0.4 });

    // The pad itself, low enough for a car to be driven up onto.
    const pad = new THREE.Mesh(new THREE.BoxGeometry(SCALES.pad, 0.22, SCALES.pad), steel);
    pad.position.y = 0.11;
    group.add(pad);

    // A rail down either side of it, to be driven between.
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(SCALES.pad, 0.18, 0.18), frame);
      rail.position.set(0, 0.3, side * (SCALES.pad / 2 - 0.1));
      group.add(rail);
    }

    // The post at the side of it, and the board on it read from the line.
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.4, 8), frame);
    post.position.set(SCALES.pad / 2 + 0.5, 1.2, 0);
    group.add(post);

    this.scalesCanvas = document.createElement('canvas');
    this.scalesCanvas.width = 256;
    this.scalesCanvas.height = 128;
    this.scalesTexture = new THREE.CanvasTexture(this.scalesCanvas);
    this.scalesTexture.colorSpace = THREE.SRGBColorSpace;
    this.drawScales();

    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 1.2, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x241f2c, roughness: 0.85 })
    );
    backing.position.set(SCALES.pad / 2 + 0.5, 2.6, 0);
    group.add(backing);

    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 1),
      new THREE.MeshBasicMaterial({ map: this.scalesTexture })
    );
    board.position.set(SCALES.pad / 2 + 0.5, 2.6, 0.1);
    group.add(board);
  }

  drawScales() {
    const ctx = this.scalesCanvas.getContext('2d');
    ctx.fillStyle = '#120c1c';
    ctx.fillRect(0, 0, 256, 128);

    ctx.strokeStyle = 'rgba(255, 194, 61, 0.8)';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 244, 116);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd479';
    ctx.font = 'bold 24px -apple-system, system-ui, sans-serif';
    ctx.fillText('THE SCALES', 128, 36);

    const on = this.weighed > 0;

    ctx.fillStyle = '#f7f1ff';
    ctx.font = 'bold 26px -apple-system, system-ui, sans-serif';
    ctx.fillText(on ? `${this.weighed.toLocaleString('en-US')} kg` : 'Roll on', 128, 66);

    // What is on each of the four corners of the car stood on the pads.
    if (on && this.corners) {
      ctx.fillStyle = 'rgba(255, 232, 184, 0.78)';
      ctx.font = '600 17px -apple-system, system-ui, sans-serif';
      ctx.fillText(`${this.corners.fl}  ${this.corners.fr}`, 128, 90);
      ctx.fillText(`${this.corners.rl}  ${this.corners.rr}`, 128, 110);
    } else {
      ctx.fillStyle = 'rgba(255, 232, 184, 0.62)';
      ctx.font = '500 18px -apple-system, system-ui, sans-serif';
      ctx.fillText('Car and driver', 128, 104);
    }

    this.scalesTexture.needsUpdate = true;
  }

  /// A car driven onto the pad is weighed, and the board beside it reads what the
  /// car and the driver come to and what is on each of its four corners.
  updateScales(dt, player, roaming) {
    const away = Math.hypot(player.position.x - SCALES.x, player.position.z - SCALES.z);
    const on = roaming && away < SCALES.reach && Math.abs(player.speed) < 2.5;

    if (!on) {
      this.scalesHold = 0;
      return;
    }

    this.scalesHold += dt;
    if (this.scalesHold < SCALES.hold) return;

    this.scalesHold = 0;

    const weight = this.getWeight ? this.getWeight() : 0;
    const corners = this.getCorners ? this.getCorners() : null;

    // Nothing is written again unless the car on the pads has changed, or a corner
    // of it has been set up since it was last weighed.
    const same = weight === this.weighed && (!corners || !this.corners
      || (corners.fl === this.corners.fl && corners.fr === this.corners.fr
        && corners.rl === this.corners.rl && corners.rr === this.corners.rr));
    if (same) return;

    this.weighed = weight;
    this.corners = corners ? { fl: corners.fl, fr: corners.fr, rl: corners.rl, rr: corners.rr } : null;
    this.drawScales();
  }

  /// How far the car on the line is still out of square, in kg across the
  /// diagonals of the corner weights: a car set square on its pads reads even.
  cornerPullNow() {
    const corners = this.getCorners ? this.getCorners() : null;
    if (!corners) return 0;

    return Math.max(0,
      Math.abs(corners.fl + corners.rr - corners.fr - corners.rl) / 2);
  }

  /// The blankets on the rear set: a cart of them on the shoulder at the strip,
  /// and a pair of covers that go over the rear tyres while they are on the car.
  buildBlankets() {
    const group = new THREE.Group();
    group.position.set(BLANKET.x, 0, BLANKET.z);
    this.scene.add(group);

    const shell = new THREE.MeshStandardMaterial({ color: 0x3a3048, roughness: 0.85 });
    const cloth = new THREE.MeshStandardMaterial({ color: 0x2f4a6a, roughness: 0.95 });

    const cart = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 1.6), shell);
    cart.position.y = 0.6;
    group.add(cart);

    // The folds of them piled on the back of it.
    for (let index = 0; index < 3; index += 1) {
      const fold = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 1.3), cloth);
      fold.position.set(0, 1.16 + index * 0.24, 0);
      group.add(fold);
    }

    // The covers themselves, out of sight until they are on the car.
    this.blanketCovers = [];

    for (let index = 0; index < 2; index += 1) {
      const cover = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 1.1), cloth);
      cover.visible = false;
      this.scene.add(cover);
      this.blanketCovers.push(cover);
    }
  }

  /// A car stood beside the cart has the blankets put on its rear set, or pulled
  /// off it again. The heat stays in the tyres under them, so the first pass off
  /// the line is warmer than a cold set, and a hot set left under them boils.
  updateBlankets(dt, player, roaming) {
    const away = Math.hypot(player.position.x - BLANKET.x, player.position.z - BLANKET.z);
    const atCart = roaming && away < 6 && Math.abs(player.speed) < 2;

    if (!atCart) {
      this.blanketHold = 0;
      this.blanketArmed = true;
    } else if (this.blanketArmed) {
      this.blanketHold += dt;

      if (this.blanketHold >= BLANKET.hold) {
        this.blanketHold = 0;
        this.blanketArmed = false;
        this.toggleBlankets(player);
      }
    }

    if (this.blanketOn) {
      // The heat stays in the set under them, so it cools no further.
      player.tyresHeat = Math.max(player.tyresHeat, this.blanketHeat);

      // A hot set left under them for too long boils, and the pass it makes is
      // marked down for it.
      if (this.blanketHeat >= BLANKET.hot) {
        this.blanketBoil += dt;

        if (this.blanketBoil >= BLANKET.boil) {
          this.blanketBoil = 0;
          this.blanketOn = false;
          player.tyresHeat = 1;
          player.tyres = Math.max(0, player.tyres - 0.4);

          if (this.onBoil) this.onBoil();
        }
      } else {
        this.blanketBoil = 0;
      }
    }

    this.applyCovers(player);
  }

  /// The blankets go on the rear set, or come off it again.
  toggleBlankets(player) {
    if (this.blanketOn) {
      this.blanketOn = false;
      this.blanketBoil = 0;

      if (this.onBlankets) this.onBlankets(false, player.tyresHeat);
      return;
    }

    this.blanketOn = true;
    this.blanketHeat = player.tyresHeat;
    this.blanketBoil = 0;

    if (this.onBlankets) this.onBlankets(true, player.tyresHeat);
  }

  /// The covers are laid over the rear tyres of the car while they are on it.
  applyCovers(player) {
    if (!this.blanketCovers) return;

    const on = this.blanketOn;
    const sin = Math.sin(player.heading);
    const cos = Math.cos(player.heading);

    this.blanketCovers.forEach((cover, index) => {
      cover.visible = on;
      if (!on) return;

      const side = index === 0 ? -0.85 : 0.85;

      cover.position.set(
        player.position.x - sin * 1.35 + cos * side,
        0.45,
        player.position.z - cos * 1.35 - sin * side
      );
      cover.rotation.y = player.heading;
    });
  }

  /// A spare set in the boot is put on the tyre that let go where the car stands,
  /// with a moment's work rather than a drive back to the trailer. One spare is
  /// carried at a time, so the boot is empty until another is bought.
  swapSpare(dt, player, roaming) {
    if (!roaming || player.tyres >= BLOW.fresh || !player.spare
        || Math.abs(player.speed) > 2) {
      this.spareHold = 0;
      return;
    }

    this.spareHold += dt;
    if (this.spareHold < SPARE.hold) return;

    this.spareHold = 0;
    player.tyres = 1;
    player.spare = false;

    if (this.onSpare) this.onSpare();
  }

  /// A rear tyre lets go on a hard pass with a hot set under it: it goes with a
  /// thud, the car pulls to one side and slows, and the run is marked down. A
  /// fresh set is the only way another pass can be made.
  blowTyre(player) {
    this.blown = true;

    const sin = Math.sin(player.heading);
    const cos = Math.cos(player.heading);

    player.vx += cos * BLOW.pull;
    player.vz -= sin * BLOW.pull;
    player.vx *= BLOW.slow;
    player.vz *= BLOW.slow;

    player.tyres = 0;
    player.tyresHeat = 0;

    // The run is marked down from what it would have been.
    this.runTime += BLOW.hold;

    if (this.emitSmoke) {
      this.emitSmoke(player.position.x, player.position.z, 1.3);
    }
    if (this.onBlow) this.onBlow();
  }

  /// The timing beams across the line: a pair of small posts either side of the
  /// road with a beam between them, one at the start of the line and one at the
  /// finish. A beam lights gold for a moment as a car comes through it, and the
  /// clock on the tower is read as the one at the finish stops it.
  buildBeams() {
    this.beams = [];

    const postMaterial = new THREE.MeshStandardMaterial({ color: 0x241f2c, roughness: 0.85 });
    const postGeometry = new THREE.CylinderGeometry(0.12, 0.16, BEAM.height, 8);

    for (const at of [START.x, FINISH.x]) {
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(postGeometry, postMaterial);
        post.position.set(at, BEAM.height / 2, START.z + side * BEAM.reach);
        this.scene.add(post);
      }

      // The beam itself, over the road between its posts.
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.14, BEAM.reach * 2),
        new THREE.MeshBasicMaterial({ color: 0x2a2434 })
      );
      bar.userData.on = 0xffd479;
      bar.position.set(at, BEAM.height, START.z);
      this.scene.add(bar);

      // The glow it throws across the road, seen from the line as well as from
      // the shut-down road.
      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(BEAM.reach * 2, 2.4),
        new THREE.MeshBasicMaterial({
          color: 0xffc23d, transparent: true, opacity: 0, side: THREE.DoubleSide
        })
      );
      glow.position.set(at, BEAM.height, START.z);
      glow.rotation.y = Math.PI / 2;
      this.scene.add(glow);

      this.beams.push({ at, time: 0, mesh: bar, glow });
    }
  }

  /// The crowd in the grandstand is set out: the seats fill from the front of
  /// the bank back, the crowd stands as the tree drops, and it roars as a run is
  /// won. A seat nobody has filled is dropped out of sight under the bank.
  applyStand() {
    for (let index = 0; index < this.standSeats.length; index += 1) {
      const seat = this.standSeats[index];
      const filled = this.standFill > 0
        && index / this.standSeats.length < this.standFill;

      const bob = this.standRoar > 0
        ? Math.sin(this.standTime * 11 + index * 0.7) * 0.16 * this.standRoar
        : 0;

      // The crowd stands up as the wave passes them and sits back down once it
      // has gone by along the bank.
      const wave = this.standWave < 0 || !filled
        ? 0
        : Math.max(0, 1 - Math.abs(seat.wave - this.standWave) / STAND_WAVE.crest);

      const y = filled
        ? seat.y + this.standStand * 0.34 + bob + wave * 0.42
        : -30;

      this.standMatrix.makeTranslation(seat.x, y, seat.z);
      this.standBodies.setMatrixAt(index, this.standMatrix);

      this.standMatrix.makeTranslation(seat.x, y + 0.58, seat.z);
      this.standHeads.setMatrixAt(index, this.standMatrix);
    }

    this.standBodies.instanceMatrix.needsUpdate = true;
    this.standHeads.instanceMatrix.needsUpdate = true;
  }

  /// The grandstand fills up for a rung or the champion on the line, the crowd
  /// stands as the tree drops and roars as the run is won, and the bank is left
  /// empty again once the run has been settled and the car has gone.
  updateStand(dt) {
    this.standTime += dt;

    const fill = this.standFilled ? 1 : 0;
    const stand = this.standOnTree || this.laneCheer > 0 ? 1 : 0;

    const moving = this.standFill !== fill || this.standStand !== stand
      || this.standRoar > 0;

    if (!moving) return;

    this.standFill += (fill - this.standFill) * Math.min(1, dt * 2.2);
    if (Math.abs(fill - this.standFill) < 0.004) this.standFill = fill;

    this.standStand += (stand - this.standStand) * Math.min(1, dt * 3.6);
    if (Math.abs(stand - this.standStand) < 0.004) this.standStand = stand;

    if (this.standRoar > 0) this.standRoar = Math.max(0, this.standRoar - dt / ROAR);

    this.applyStand();
  }

  /// The wave round the grandstand between runs: it starts at one end of the
  /// bank and goes round the seats a row at a time while the band plays, with
  /// the crowd standing as it passes them. It stops the moment the tree drops
  /// and picks up again once the run is settled.
  updateStandWave(dt) {
    const before = this.standWave;

    // The wave only goes round a bank with a crowd in it, and only while the
    // band is playing between the runs.
    if (!this.bandPlaying || this.standFill < 0.4) {
      this.standWave = -1;
      this.waveWait = STAND_WAVE.again;
    } else if (this.standWave < 0) {
      // The bank is left for a moment before the wave goes round it again.
      this.waveWait = Math.max(0, this.waveWait - dt);
      if (this.waveWait <= 0) this.standWave = 0;
    } else {
      this.standWave += STAND_WAVE.speed * dt;

      // Once it has gone round the last row the crowd is sat back down, and the
      // bank is left for a moment before it comes round again.
      if (this.standWave > 1 + STAND_WAVE.crest) {
        this.standWave = -1;
        this.waveWait = STAND_WAVE.again;
      }
    }

    if (this.standWave !== before) this.applyStand();
  }

  /// The bandstand on the shoulder at the strip: a lit stage on legs with the
  /// band on it, and the crowd out of the grandstand dancing in front of it.
  buildStage() {
    const group = new THREE.Group();
    group.position.set(STAGE.x, 0, STAGE.z);
    this.scene.add(group);

    const frame = new THREE.MeshStandardMaterial({ color: 0x241f2c, roughness: 0.85 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x161220, roughness: 0.9 });

    // The deck of the stage, stood up on its skirting.
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(STAGE.width, 0.35, STAGE.depth),
      frame
    );
    deck.position.y = STAGE.height;
    group.add(deck);

    const skirt = new THREE.Mesh(
      new THREE.BoxGeometry(STAGE.width, STAGE.height, STAGE.depth - 0.8),
      dark
    );
    skirt.position.y = STAGE.height / 2;
    group.add(skirt);

    // The rim of the deck, lit so the stage is read from the line.
    const rim = new THREE.Mesh(
      new THREE.BoxGeometry(STAGE.width, 0.12, 0.14),
      new THREE.MeshBasicMaterial({ color: 0xffd479 })
    );
    rim.position.set(0, STAGE.height + 0.22, STAGE.depth / 2 - 0.1);
    group.add(rim);

    // The backdrop behind the band, so the stage is seen from down the strip.
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(STAGE.width, 5.4, 0.3),
      dark
    );
    back.position.set(0, STAGE.height + 2.7, -STAGE.depth / 2 + 0.2);
    group.add(back);

    // The band: the drummer at the kit, and two guitars across the front.
    const skin = new THREE.MeshStandardMaterial({ color: 0x8a5a42, roughness: 0.8 });
    const shirt = new THREE.MeshStandardMaterial({ color: 0x3a2f52, roughness: 0.85 });
    const brass = new THREE.MeshStandardMaterial({ color: 0xc9962a, roughness: 0.55 });

    for (const member of [
      { x: 0, seated: true },
      { x: -4.4, seated: false },
      { x: 4.4, seated: false }
    ]) {
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.86, 0.42), shirt);
      torso.position.set(member.x, STAGE.height + (member.seated ? 0.98 : 1.2), 0);
      group.add(torso);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), skin);
      head.position.set(member.x, STAGE.height + (member.seated ? 1.56 : 1.8), 0);
      group.add(head);

      // The guitar held across the front of him.
      const guitar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.34), brass);
      guitar.position.set(
        member.x + 0.36,
        STAGE.height + (member.seated ? 1.1 : 1.3),
        0.3
      );
      guitar.rotation.z = 0.5;
      group.add(guitar);
    }

    // The kit behind the drummer.
    const kit = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.5, 12), brass);
    kit.rotation.x = Math.PI / 2;
    kit.position.set(0, STAGE.height + 0.9, -1.2);
    group.add(kit);

    // The amps on either side of the band.
    const amp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.2, 0.7), dark);
    for (const side of [-1, 1]) {
      const box = amp.clone();
      box.position.set(side * 6.4, STAGE.height + 0.95, -0.7);
      group.add(box);
    }

    // The lights over the stage, on their poles.
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 6.4, 8), frame);
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.3, 0.4),
      new THREE.MeshBasicMaterial({ color: 0xffe9b8 })
    );

    for (const side of [-1, 1]) {
      const post = pole.clone();
      post.position.set(side * (STAGE.width / 2 + 1.2), 3.2, -STAGE.depth / 2);
      group.add(post);

      const light = lamp.clone();
      light.position.set(side * (STAGE.width / 2 + 1.2), 6.4, -STAGE.depth / 2);
      group.add(light);
    }

    // The crowd out of the grandstand, dancing in front of the stage between
    // the two of them while the band plays.
    this.danceSpots = [];

    for (let row = 0; row < DANCE.rows; row += 1) {
      for (let seat = 0; seat < DANCE.seats; seat += 1) {
        const x = DANCE.x - DANCE.width / 2 + 1
          + seat * ((DANCE.width - 2) / Math.max(1, DANCE.seats - 1));
        const z = DANCE.z - DANCE.depth / 2 + 0.6
          + row * ((DANCE.depth - 1.2) / Math.max(1, DANCE.rows - 1));

        this.danceSpots.push({ x, z, phase: row * 1.1 + seat * 0.7 });
      }
    }

    this.danceBodies = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.46, 0.9, 0.46),
      new THREE.MeshStandardMaterial({ color: 0x3a3048, roughness: 0.9 }),
      this.danceSpots.length
    );
    this.danceHeads = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.2, 6, 5),
      new THREE.MeshStandardMaterial({ color: 0x8a5a42, roughness: 0.8 }),
      this.danceSpots.length
    );

    this.scene.add(this.danceBodies);
    this.scene.add(this.danceHeads);

    this.danceTime = 0;
    this.danceOn = false;
    this.updateDancers(0);
  }

  /// The crowd out of the grandstand dances in front of the bandstand while
  /// the band plays, and stands still the moment the tree drops.
  updateDancers(dt) {
    this.danceTime += dt;

    const playing = this.bandPlaying;
    if (!playing && !this.danceOn) return;
    this.danceOn = playing;

    for (let index = 0; index < this.danceSpots.length; index += 1) {
      const spot = this.danceSpots[index];

      const bob = playing
        ? Math.abs(Math.sin(this.danceTime * 6 + spot.phase)) * 0.22
        : 0;
      const sway = playing
        ? Math.sin(this.danceTime * 3 + spot.phase) * 0.12
        : 0;

      this.danceMatrix.makeTranslation(spot.x + sway, 0.48 + bob, spot.z);
      this.danceBodies.setMatrixAt(index, this.danceMatrix);

      this.danceMatrix.makeTranslation(spot.x + sway, 1.18 + bob, spot.z);
      this.danceHeads.setMatrixAt(index, this.danceMatrix);
    }

    this.danceBodies.instanceMatrix.needsUpdate = true;
    this.danceHeads.instanceMatrix.needsUpdate = true;
  }

  setTree(stage) {
    this.lights.forEach((light, index) => {
      const on = index + 1 === stage;
      light.material.color.setHex(on ? light.userData.on : 0x241c2a);
    });

    // The crowd stands as the tree drops, and sits back as it is reset.
    this.standOnTree = stage > 0;

    // The PA horn calls the head of the tree off as it drops.
    if (stage === 1) this.call('tree');
  }

  /// The pro tree: all three ambers drop together, with the green out until it
  /// comes a moment later, so there is no countdown to follow.
  setTreePro(on) {
    this.lights.forEach((light, index) => {
      const lit = on && index < 2;
      light.material.color.setHex(lit ? light.userData.on : 0x241c2a);
    });

    this.standOnTree = on;
  }

  /// The voice down the PA horn on the tower: heard out over the engine at the
  /// start line and less of it down the shut-down road, so the strip is heard
  /// before it is seen.
  call(what) {
    if (!this.onCall) return;

    const player = this.getPlayer();
    const along = Math.abs(player.position.x - START.x);
    const near = Math.max(0.2, 1 - along / 220);

    this.onCall(what, near);
  }

  /// The board says which rung of which round the player is on, who is next up
  /// it, and what the top of it pays; with the bracket on, the rounds of it;
  /// with the dial-in class on, the dial-ins; with a match on the line, both of
  /// its clocks; with the ladder cleared, the champion; and on the night the
  /// engines of the city are sealed, that nothing is fitted to a car for it.
  drawLadder() {
    const info = this.getLadder();
    const bracket = this.getBracket ? this.getBracket() : null;
    const dial = this.getDialIn ? this.getDialIn() : null;
    const test = this.getTestNight ? this.getTestNight() : null;
    const sealed = this.getSealed ? this.getSealed() : null;
    const champ = this.getChampion ? this.getChampion() : null;

    if (sealed && sealed.on) {
      this.drawSealedBoard(sealed);
      return;
    }

    if (test && test.on) {
      this.drawTestBoard(test);
      return;
    }

    if (this.match) {
      this.drawMatchBoard(this.match);
      return;
    }

    if (dial && dial.on) {
      this.drawDialBoard(dial);
      return;
    }

    if (!info.rung && bracket) {
      this.drawBracketBoard(bracket);
      return;
    }

    if (!info.rung && champ && champ.on) {
      this.drawChampionBoard(champ);
      return;
    }

    const ctx = this.ladderCanvas.getContext('2d');
    const w = this.ladderCanvas.width;
    const h = this.ladderCanvas.height;

    ctx.fillStyle = '#171021';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 194, 61, 0.85)';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd479';
    ctx.font = info.round > 0
      ? '800 34px -apple-system, system-ui, sans-serif'
      : '800 40px -apple-system, system-ui, sans-serif';
    ctx.fillText(info.round > 0
      ? `NIGHT LADDER · ROUND ${info.round + 1}`
      : 'NIGHT LADDER', w / 2, 66);

    // One mark per rung, gold for every rung already taken.
    const step = 62;
    const first = w / 2 - ((info.total - 1) * step) / 2;

    for (let i = 0; i < info.total; i += 1) {
      ctx.fillStyle = i < info.taken ? '#ffc23d' : 'rgba(247, 241, 255, 0.22)';
      ctx.fillRect(first + i * step - 22, 96, 44, 12);
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(247, 241, 255, 0.92)';
    ctx.font = '700 30px -apple-system, system-ui, sans-serif';
    ctx.fillText(info.rung ? `Rung ${info.taken + 1} of ${info.total}` : 'Ladder cleared', 48, 168);

    ctx.fillStyle = 'rgba(247, 241, 255, 0.62)';
    ctx.font = '700 26px -apple-system, system-ui, sans-serif';
    ctx.fillText(info.rung ? `Next up · ${info.rung.name}` : 'Nobody left to run', 48, 208);

    ctx.fillStyle = '#ffd479';
    ctx.fillText(`Top pays $${info.top.toLocaleString('en-US')}`, 48, 242);

    // The reaction off the green of the last run at the strip, read on the board
    // beside the tree: on a pro tree it is all the launch is read off.
    ctx.fillStyle = 'rgba(255, 232, 184, 0.72)';
    ctx.font = '500 24px -apple-system, system-ui, sans-serif';
    ctx.fillText(this.lastRun && typeof this.lastRun.reaction === 'number'
      ? `Reaction ${this.lastRun.reaction.toFixed(2)}s`
      : 'Reaction —', 48, 276);

    this.ladderTexture.needsUpdate = true;
  }

  /// The board beside the tree draws the match race: the rival already beaten
  /// down the strip, both clocks and which of the two runs was the quicker,
  /// with the small stake put on it.
  drawMatchBoard(match) {
    const ctx = this.ladderCanvas.getContext('2d');
    const w = this.ladderCanvas.width;
    const h = this.ladderCanvas.height;

    const first = match.first;
    const second = match.run >= 2 ? this.lastRun : null;

    ctx.fillStyle = '#171021';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 194, 61, 0.85)';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd479';
    ctx.font = '800 40px -apple-system, system-ui, sans-serif';
    ctx.fillText('THE MATCH', w / 2, 66);

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(247, 241, 255, 0.92)';
    ctx.font = '700 30px -apple-system, system-ui, sans-serif';
    ctx.fillText(match.name, 48, 140);

    // Both clocks, and the rival's beside them.
    const clock = (run) => (run && typeof run.time === 'number'
      ? `${run.time.toFixed(2)}s`
      : '—');
    const rivalClock = (run) => (run && typeof run.rival === 'number'
      ? ` · ${run.rival.toFixed(2)}s`
      : '');

    ctx.font = '600 26px -apple-system, system-ui, sans-serif';
    ctx.fillStyle = 'rgba(247, 241, 255, 0.78)';
    ctx.fillText(`Run 1 · ${clock(first)}${rivalClock(first)}`, 48, 184);
    ctx.fillText(second
      ? `Run 2 · ${clock(second)}${rivalClock(second)}`
      : 'Run 2 · to come', 48, 218);

    // Which of the two runs was the quicker, and the stake put on it.
    let verdict = 'The quicker of the two takes it';

    if (match.settled) {
      const earliest = first && typeof first.time === 'number' ? first.time : null;
      const latest = second && typeof second.time === 'number' ? second.time : null;

      const quicker = earliest === null ? 2 : latest === null ? 1 : latest <= earliest ? 2 : 1;

      verdict = `The quicker · run ${quicker}${match.won ? ' · it is taken' : ' · it is held'}`;
    }

    ctx.fillStyle = '#ffd479';
    ctx.font = '700 26px -apple-system, system-ui, sans-serif';
    ctx.fillText(verdict, 48, 252);

    ctx.fillStyle = 'rgba(247, 241, 255, 0.62)';
    ctx.font = '500 24px -apple-system, system-ui, sans-serif';
    ctx.fillText(`$${match.stake.toLocaleString('en-US')} on it`, 48, 278);

    this.ladderTexture.needsUpdate = true;
  }

  /// The board beside the tree draws the test and tune night: no rival in the
  /// other lane, nothing staked, and the clock the last run stopped at.
  drawTestBoard(test) {
    const ctx = this.ladderCanvas.getContext('2d');
    const w = this.ladderCanvas.width;
    const h = this.ladderCanvas.height;
    const run = this.lastRun;

    ctx.fillStyle = '#171021';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 194, 61, 0.85)';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd479';
    ctx.font = '800 40px -apple-system, system-ui, sans-serif';
    ctx.fillText('TEST AND TUNE', w / 2, 66);

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(247, 241, 255, 0.92)';
    ctx.font = '700 30px -apple-system, system-ui, sans-serif';
    ctx.fillText(`Night ${test.night} of 7`, 48, 168);

    ctx.fillStyle = 'rgba(247, 241, 255, 0.62)';
    ctx.font = '500 26px -apple-system, system-ui, sans-serif';
    ctx.fillText('Solo runs · nothing staked', 48, 208);

    ctx.fillStyle = '#ffd479';
    ctx.font = '700 26px -apple-system, system-ui, sans-serif';
    ctx.fillText(run && typeof run.time === 'number'
      ? `Last run · ${run.time.toFixed(2)}s`
      : 'The lane is open', 48, 250);

    this.ladderTexture.needsUpdate = true;
  }

  /// The board beside the tree draws the sealed engine night: nothing is fitted
  /// to the car for the runs, so the dyno numbers stand as the shop last left
  /// them and the pass is settled on the driving and the tune alone.
  drawSealedBoard(sealed) {
    const ctx = this.ladderCanvas.getContext('2d');
    const w = this.ladderCanvas.width;
    const h = this.ladderCanvas.height;

    ctx.fillStyle = '#171021';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 194, 61, 0.85)';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd479';
    ctx.font = '800 38px -apple-system, system-ui, sans-serif';
    ctx.fillText('ENGINES SEALED', w / 2, 66);

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(247, 241, 255, 0.92)';
    ctx.font = '700 30px -apple-system, system-ui, sans-serif';
    ctx.fillText(`Week ${sealed.week}`, 48, 168);

    ctx.fillStyle = 'rgba(247, 241, 255, 0.62)';
    ctx.font = '500 25px -apple-system, system-ui, sans-serif';
    ctx.fillText('Nothing is fitted tonight', 48, 208);

    ctx.fillStyle = '#ffd479';
    ctx.font = '700 25px -apple-system, system-ui, sans-serif';
    ctx.fillText('The dyno stands as it was', 48, 250);

    this.ladderTexture.needsUpdate = true;
  }

  /// The board beside the tree draws the rounds of the bracket: how many of them
  /// are won, which round is next and what the final pays.
  drawBracketBoard(bracket) {
    const ctx = this.ladderCanvas.getContext('2d');
    const w = this.ladderCanvas.width;
    const h = this.ladderCanvas.height;

    ctx.fillStyle = '#171021';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 194, 61, 0.85)';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd479';
    ctx.font = '800 40px -apple-system, system-ui, sans-serif';
    ctx.fillText('THE BRACKET', w / 2, 66);

    // One mark per round, gold for every round won.
    const step = 62;
    const first = w / 2 - ((bracket.total - 1) * step) / 2;

    for (let i = 0; i < bracket.total; i += 1) {
      ctx.fillStyle = i < bracket.taken ? '#ffc23d' : 'rgba(247, 241, 255, 0.22)';
      ctx.fillRect(first + i * step - 22, 96, 44, 12);
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(247, 241, 255, 0.92)';
    ctx.font = '700 30px -apple-system, system-ui, sans-serif';
    ctx.fillText(bracket.round
      ? `Round ${bracket.taken + 1} of ${bracket.total}`
      : 'Bracket won', 48, 168);

    ctx.fillStyle = 'rgba(247, 241, 255, 0.62)';
    ctx.font = '500 26px -apple-system, system-ui, sans-serif';
    ctx.fillText(bracket.round
      ? `Next up · ${bracket.round.name}`
      : 'Nobody left to run', 48, 208);

    ctx.fillStyle = '#ffd479';
    ctx.font = '700 26px -apple-system, system-ui, sans-serif';
    ctx.fillText(`Final pays $${bracket.purse.toLocaleString('en-US')}`, 48, 250);

    this.ladderTexture.needsUpdate = true;
  }

  /// The board beside the tree draws the champion at the top of the ladder: who
  /// he is, that there is nothing under him, and what the run pays.
  drawChampionBoard(champ) {
    const ctx = this.ladderCanvas.getContext('2d');
    const w = this.ladderCanvas.width;
    const h = this.ladderCanvas.height;

    ctx.fillStyle = '#171021';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 194, 61, 0.85)';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd479';
    ctx.font = '800 40px -apple-system, system-ui, sans-serif';
    ctx.fillText('THE CHAMPION', w / 2, 66);

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(247, 241, 255, 0.92)';
    ctx.font = '700 30px -apple-system, system-ui, sans-serif';
    ctx.fillText(champ.name, 48, 168);

    ctx.fillStyle = 'rgba(247, 241, 255, 0.62)';
    ctx.font = '500 26px -apple-system, system-ui, sans-serif';
    ctx.fillText('The ladder is cleared · he is all that is left', 48, 208);

    ctx.fillStyle = '#ffd479';
    ctx.font = '700 26px -apple-system, system-ui, sans-serif';
    ctx.fillText(`The run pays $${champ.purse.toLocaleString('en-US')}`, 48, 250);

    this.ladderTexture.needsUpdate = true;
  }

  /// The board beside the tree draws the dial-in class: the number each lane
  /// named beside the clock it ran, who took it, and the three that can be
  /// named with the one on the light lit gold.
  drawDialBoard(dial) {
    const ctx = this.ladderCanvas.getContext('2d');
    const w = this.ladderCanvas.width;
    const h = this.ladderCanvas.height;
    const run = this.dialRun;

    ctx.fillStyle = '#171021';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 194, 61, 0.85)';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd479';
    ctx.font = '800 40px -apple-system, system-ui, sans-serif';
    ctx.fillText('THE DIAL-IN', w / 2, 62);

    // The two lanes: the number each named beside the clock it ran.
    const rows = [
      {
        name: 'YOU',
        dial: dial.time,
        time: run ? run.playerTime : null
      },
      {
        name: this.rivalLabel.toUpperCase(),
        dial: run ? run.rivalDial : dial.rival,
        time: run ? run.rivalTime : null
      }
    ];

    rows.forEach((row, index) => {
      const y = 118 + index * 54;

      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(247, 241, 255, 0.85)';
      ctx.font = '700 26px -apple-system, system-ui, sans-serif';
      ctx.fillText(row.name, 32, y);

      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(247, 241, 255, 0.55)';
      ctx.font = '600 24px -apple-system, system-ui, sans-serif';
      ctx.fillText(`dial ${row.dial.toFixed(2)}`, w - 190, y);

      ctx.fillStyle = '#ffe9b8';
      ctx.font = '700 26px -apple-system, system-ui, sans-serif';
      ctx.fillText(row.time === null ? '—' : `${row.time.toFixed(2)}s`, w - 32, y);
    });

    // Who took it, and a lane under its number out of the run.
    let verdict = 'The closest to its number takes it';
    if (run) {
      verdict = run.out
        ? 'Out on a breakout'
        : run.won ? 'You took it' : `${this.rivalLabel} took it`;
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = run && !run.out && run.won ? '#ffd479' : '#7fd8ff';
    ctx.font = '700 24px -apple-system, system-ui, sans-serif';
    ctx.fillText(verdict, 32, 232);

    // The three numbers that can be named, the one on the light lit gold.
    let x = 32;
    for (let i = 0; i < dial.options.length; i += 1) {
      ctx.textAlign = 'left';
      ctx.fillStyle = i + 1 === dial.chosen ? '#ffd479' : 'rgba(247, 241, 255, 0.4)';
      ctx.font = '700 24px -apple-system, system-ui, sans-serif';
      ctx.fillText(dial.options[i].toFixed(2), x, 266);
      x += 110;
    }

    this.ladderTexture.needsUpdate = true;
  }

  /// The board past the finish line reads both lanes: the time the player ran
  /// the quarter mile in and the time the rival ran it in, the speed each of them
  /// went through the trap at, the lane that got there first lit gold, the best
  /// quarter mile and the best mile, and the quickest pass through the trap.
  drawBoard() {
    const best = this.getBest ? this.getBest() : null;
    const mile = this.getMile ? this.getMile() : 0;
    const gaps = this.getMileGaps ? this.getMileGaps() : [];
    const trap = this.getTrap ? this.getTrap() : 0;
    const sixty = this.getSixty ? this.getSixty() : 0;
    const run = this.lastRun;

    const ctx = this.boardCanvas.getContext('2d');
    const w = this.boardCanvas.width;
    const h = this.boardCanvas.height;

    ctx.fillStyle = '#120c1c';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 194, 61, 0.85)';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, w - 12, h - 12);

    ctx.textBaseline = 'middle';

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd479';
    ctx.font = '800 42px -apple-system, system-ui, sans-serif';
    ctx.fillText('HARBOR GATEWAY', w / 2, 44);

    ctx.strokeStyle = 'rgba(255, 194, 61, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(24, 74);
    ctx.lineTo(w - 24, 74);
    ctx.stroke();

    // The two lanes, the clock on each and the speed through the trap: the
    // winning lane, and its trap speed, are lit gold.
    const lanes = [
      {
        name: 'YOU',
        time: run ? run.time : null,
        speed: run ? run.speed : null,
        split: run && typeof run.sixty === 'number' ? run.sixty : null,
        gold: !!run && run.won
      },
      {
        name: this.rivalLabel.toUpperCase(),
        time: run ? run.rival : null,
        speed: run ? run.rivalSpeed : null,
        gold: !!run && !run.won && run.rival !== null
      }
    ];

    lanes.forEach((lane, index) => {
      const y = 112 + index * 46;

      ctx.textAlign = 'left';
      ctx.fillStyle = lane.gold ? '#ffc23d' : 'rgba(247, 241, 255, 0.78)';
      ctx.font = '700 32px -apple-system, system-ui, sans-serif';
      ctx.fillText(lane.name, 40, y);

      ctx.textAlign = 'right';
      ctx.fillStyle = lane.gold ? '#ffd479' : 'rgba(247, 241, 255, 0.55)';
      ctx.font = '800 38px -apple-system, system-ui, sans-serif';
      ctx.fillText(lane.time === null ? '—' : `${lane.time.toFixed(2)}s`, w - 150, y);

      ctx.fillStyle = lane.gold ? '#ffd479' : 'rgba(247, 241, 255, 0.4)';
      ctx.font = '700 28px -apple-system, system-ui, sans-serif';
      ctx.fillText(typeof lane.speed === 'number' ? `${lane.speed}` : '—', w - 40, y);

      // The split at sixty feet off the line, read beside the clock of the lane.
      if (typeof lane.split === 'number') {
        ctx.textAlign = 'left';
        ctx.fillStyle = lane.gold ? '#ffd479' : 'rgba(247, 241, 255, 0.62)';
        ctx.font = '700 24px -apple-system, system-ui, sans-serif';
        ctx.fillText(`60 ft ${lane.split.toFixed(2)}s`, 190, y);
      }
    });

    // The speed column through the trap is read in kilometres an hour.
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(247, 241, 255, 0.35)';
    ctx.font = '500 18px -apple-system, system-ui, sans-serif';
    ctx.fillText('KM/H', w - 40, 92);

    // The quickest sixty feet ever run off the line there, kept with the career.
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(247, 241, 255, 0.35)';
    ctx.font = '500 18px -apple-system, system-ui, sans-serif';
    ctx.fillText(sixty > 0 ? `60 FT BEST ${sixty.toFixed(2)}s` : '60 FT BEST —', 40, 92);

    // The quickest quarter mile ever run there, and the car that ran it.
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(247, 241, 255, 0.55)';
    ctx.font = '500 22px -apple-system, system-ui, sans-serif';
    ctx.fillText('BEST QUARTER MILE', 40, 192);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd479';
    ctx.font = '700 28px -apple-system, system-ui, sans-serif';
    ctx.fillText(best
      ? `${best.time.toFixed(2)}s · ${best.car ?? 'this city'}`
      : 'nothing yet', w - 40, 192);

    // The best mile down Harbor Gateway, taken from the line.
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(247, 241, 255, 0.55)';
    ctx.font = '500 22px -apple-system, system-ui, sans-serif';
    ctx.fillText('MILE', 40, 226);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd479';
    ctx.font = '700 26px -apple-system, system-ui, sans-serif';
    ctx.fillText(mile > 0 ? `${mile.toFixed(2)}s` : 'nothing yet', w - 40, 226);

    // How far ahead or behind the best mile the car was at each corner of the
    // lap: gold behind it, and the cold blue of the ghost ahead of it.
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(247, 241, 255, 0.55)';
    ctx.font = '500 20px -apple-system, system-ui, sans-serif';
    ctx.fillText('GAP', 40, 260);

    for (let i = 0; i < 4; i += 1) {
      const gap = gaps[i];
      const shown = typeof gap === 'number';

      ctx.textAlign = 'center';
      ctx.fillStyle = !shown
        ? 'rgba(247, 241, 255, 0.35)'
        : gap < 0 ? '#7fd8ff' : '#ffd479';
      ctx.font = '700 24px -apple-system, system-ui, sans-serif';
      ctx.fillText(shown
        ? `${gap < 0 ? '−' : '+'}${Math.abs(gap).toFixed(1)}`
        : '—', 340 + i * 80, 260);
    }

    // The ghost of the best quarter mile, read against the car as the run goes
    // down the other lane: the cold blue of the ghost while the car is ahead of
    // it, and gold while the car is behind it.
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(247, 241, 255, 0.55)';
    ctx.font = '500 20px -apple-system, system-ui, sans-serif';
    ctx.fillText('GHOST', 40, 294);

    const ahead = typeof this.ghostGap === 'number';

    ctx.textAlign = 'right';
    ctx.fillStyle = !ahead
      ? 'rgba(247, 241, 255, 0.35)'
      : this.ghostGap > 0 ? '#7fd8ff' : '#ffd479';
    ctx.font = '700 24px -apple-system, system-ui, sans-serif';
    ctx.fillText(!ahead
      ? 'nothing yet'
      : `${this.ghostGap > 0 ? '+' : '−'}${Math.abs(this.ghostGap).toFixed(2)}s`,
      w - 40, 294);

    // The quickest pass ever through the trap at the line.
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(247, 241, 255, 0.55)';
    ctx.font = '500 22px -apple-system, system-ui, sans-serif';
    ctx.fillText('TRAP', 40, 328);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd479';
    ctx.font = '700 26px -apple-system, system-ui, sans-serif';
    ctx.fillText(trap > 0 ? `${trap} km/h` : 'nothing yet', w - 40, 328);

    this.boardTexture.needsUpdate = true;
  }

  /// A new best quarter mile is kept: the board flashes, and it is drawn
  /// again with the run on it.
  flashBoard() {
    this.glint = 1.8;
    this.drawBoard();

    // The tower flashes as the new best goes up, with the face reading it.
    this.towerFlash = 1.8;
    this.drawTower();

    // The board of the last five runs flashes too, the new best on top of it.
    this.runsFlash = 1.8;
    this.drawRuns();
  }

  /// The photographer at the finish line shoots a good run: his flash goes as
  /// the board reads it.
  flashPhotographer() {
    this.flashTime = FLASH;
    this.flashLamp.material.color.setHex(0xfff6e2);
    this.flashGlow.material.opacity = 0.9;
  }

  // ---- the run -----------------------------------------------------------

  clearRival() {
    if (!this.rival) return;
    this.scene.remove(this.rival.group);
    disposeSceneGraph(this.rival.group);
    this.rival = null;
  }

  /// The rear tyres spun up in the water box before the line, or burnt out on
  /// the line itself: the rubber is dragged warm, and a cloud comes off the
  /// tyres for the wind to carry down the street.
  burnout(dt, player) {
    const control = this.getControl ? this.getControl() : null;
    const throttle = control ? (control.throttle ?? 0) : 0;
    const handbrake = !!control && !!control.handbrake;

    // The box is the wet patch of road before the line, and a burnout on the
    // line is done within a short way of it past the box.
    const boxed = player.position.x > BOX_X - BOX_LONG / 2
      && player.position.x < BOX_X + BOX_LONG / 2
      && Math.abs(player.position.z - START.z) < BOX_WIDE / 2;

    const toLine = Math.hypot(player.position.x - START.x, player.position.z - START.z);

    // The tyres only spin with the car stood still, the handbrake holding it
    // and the throttle in: through the box, or on the line past it.
    this.burning = (boxed || toLine < 12)
      && handbrake && throttle > 0.5 && Math.abs(player.speed) < 4;

    // Rolling through the box drags the rubber warm even without a burnout on
    // it; standing in it with a burnout does a lot more, and one on the line a
    // little less than that.
    let rate = 0;
    if (this.burning) rate = boxed ? BOX_HEAT : LINE_HEAT;
    else if (boxed && throttle > 0.3) rate = BOX_ROLL;

    if (rate <= 0) {
      this.smokeTimer = 0;
      return;
    }

    player.tyresHeat = Math.min(1, player.tyresHeat + dt * rate);

    // The cloud comes off the rear tyres, a puff at a time, while they burn.
    if (!this.burning) return;

    this.smokeTimer -= dt;
    if (this.smokeTimer > 0 || !this.emitSmoke) return;
    this.smokeTimer = BURNOUT_SMOKE;

    const sin = Math.sin(player.heading);
    const cos = Math.cos(player.heading);
    const side = Math.random() < 0.5 ? -1 : 1;
    const x = side * (player.width / 2 - 0.2);
    const z = -(player.length / 2 - 0.95);

    this.emitSmoke(player.position.x + x * cos + z * sin, player.position.z - x * sin + z * cos, 0.9);
  }

  /// A car rolled across the line at speed beside a rival already beaten starts a
  /// run from a roll, with no tree at all. Both lanes are rolling into the
  /// quarter mile, so the throttle and the top end settle it rather than the
  /// launch, and a rival wound up short of the line leaves it to be run again.
  rollUp(player) {
    const beaten = this.getBeaten ? this.getBeaten() : null;
    if (!beaten || beaten.length === 0) return false;

    const speed = Math.abs(player.speed);
    if (speed < ROLL.speed || speed > ROLL.limit) return false;
    if (player.tyres < BLOW.fresh) return false;

    const across = player.position.x - START.x;
    if (across < -ROLL.across || across > ROLL.across) return false;
    if (Math.abs(player.position.z - START.z) > 14) return false;

    this.rollLineUp(player, beaten[beaten.length - 1], speed);
    return true;
  }

  rollLineUp(player, beaten, speed) {
    const stats = this.getStats();
    const lane = player.position.z > START.z ? -4.4 : 4.4;
    const rolling = Math.max(ROLL.speed, Math.min(ROLL.limit, speed));

    // The car and the driver are weighed on the scales before the run, and what
    // they come to is what the pass off the roll is set up on.
    this.runWeight = this.getWeight ? this.getWeight() : 0;

    this.clearRival();
    this.testRun = false;
    this.championRun = false;
    this.standFilled = false;
    this.match = null;
    this.rung = null;
    this.bracketRound = null;
    this.dial = null;

    // The roll race is run for the stakes a standing start is run for.
    this.stake = STAKE;
    this.launch = 0;
    this.rivalLabel = beaten && beaten.rival ? beaten.rival : 'The rival';

    this.rival = new Car({
      style: 'gt',
      color: 0x8b1f2f,
      accent: 0xffd166,
      stats: {
        topSpeed: stats.topSpeed * 0.98,
        accel: stats.accel * 0.98,
        grip: stats.grip,
        brake: stats.brake,
        handling: 1,
        nitroTime: 2
      },
      colliders: this.colliders,
      limit: this.limit,
      surface: this.surface
    });

    // Both lanes come to the line rolling: the rival is put beside the car at the
    // speed the car crossed the line at, so nothing is launched from a standstill.
    this.rival.reset(player.position.x, START.z + lane, player.heading);
    this.rival.vx = Math.sin(player.heading) * rolling;
    this.rival.vz = Math.cos(player.heading) * rolling;
    this.scene.add(this.rival.group);

    // The clock is run from the line the car came across, and the tree is dark.
    this.state = 'run';
    this.timer = 0;
    this.runTime = 0;
    this.over = 0;
    this.rivalDelay = 0;
    this.setTree(0);

    if (this.ghost && this.bestLine) this.ghost.start();
    this.runPath.push(0, player.position.x, player.position.z, player.heading);
  }

  lineUp(player) {
    const stats = this.getStats();

    // The car and the driver are weighed on the scales before the run, and what
    // they come to is what the pass is set up on. The corner weights are read
    // there too: a car set square on its pads leaves the line straight, and one
    // still out of square pulls to one side under the green.
    this.runWeight = this.getWeight ? this.getWeight() : 0;
    this.runPull = this.cornerPullNow();
    const rung = this.getLadder().rung;
    const dial = this.getDialIn ? this.getDialIn() : null;
    const champ = this.getChampion ? this.getChampion() : null;

    // A match that has been settled is done: the strip goes back to the money
    // on the line.
    if (this.match && this.match.settled) this.match = null;

    // Somebody pulls up in the lane the player is not in.
    const lane = player.position.z > START.z ? -4.4 : 4.4;

    this.clearRival();
    this.testRun = false;
    this.championRun = false;

    // The grandstand fills for a rung of the ladder or for the champion, and
    // stays filled until the run is settled and the car has gone.
    this.standFilled = !!rung || !!(champ && champ.on);

    if (this.match) {
      // The match race: the rival already beaten down the strip, lined up again
      // with nothing staked on the strip, for the quicker of the two runs.
      this.rung = null;
      this.bracketRound = null;
      this.dial = null;
      this.stake = 0;
      this.launch = this.match.launch;

      this.rival = new Car({
        style: this.match.style,
        color: this.match.color,
        accent: this.match.accent,
        stats: {
          topSpeed: stats.topSpeed * this.match.pace,
          accel: stats.accel * this.match.pace,
          grip: stats.grip,
          brake: stats.brake,
          handling: 1,
          nitroTime: 2
        },
        colliders: this.colliders,
        limit: this.limit,
        surface: this.surface
      });
    } else if (this.getTestNight && this.getTestNight().on) {
      // The test and tune night: nobody pulls up in the other lane and nothing
      // is staked, so the strip is open to the clock and the trap alone.
      this.rung = null;
      this.bracketRound = null;
      this.dial = null;
      this.testRun = true;
      this.stake = 0;
      this.launch = RIVAL_LAUNCH;
    } else if (dial && dial.on) {
      // The dial-in class: the money on the line, run to a number each lane has
      // named and may not beat.
      this.rung = null;
      this.bracketRound = null;
      this.dial = { time: dial.time, rival: dial.rival };
      this.stake = dial.stake;
      this.launch = RIVAL_LAUNCH;

      this.rival = new Car({
        style: 'gt',
        color: 0x8b1f2f,
        accent: 0xffd166,
        stats: {
          topSpeed: stats.topSpeed * 0.95,
          accel: stats.accel * 0.92,
          grip: stats.grip,
          brake: stats.brake,
          handling: 1,
          nitroTime: 2
        },
        colliders: this.colliders,
        limit: this.limit,
        surface: this.surface
      });
    } else if (rung) {
      // The next rung of the ladder: a car a little stronger up the strip and
      // a driver a little quicker off the green than the rung under him.
      this.rung = rung;
      this.bracketRound = null;
      this.dial = null;
      this.stake = 0;
      this.launch = rung.launch;

      this.rival = new Car({
        style: rung.style,
        color: rung.color,
        accent: rung.accent,
        stats: {
          topSpeed: stats.topSpeed * rung.pace,
          accel: stats.accel * rung.pace,
          grip: stats.grip,
          brake: stats.brake,
          handling: 1,
          nitroTime: 2
        },
        colliders: this.colliders,
        limit: this.limit,
        surface: this.surface
      });
    } else if (this.getBracket && this.getBracket().round) {
      // Every rung taken and the bracket on: one rival at a time, from the
      // first round to the final, each a little quicker than the one under it.
      const bracket = this.getBracket();

      this.rung = null;
      this.bracketRound = bracket.round;
      this.dial = null;
      this.stake = 0;
      this.launch = bracket.round.launch;

      this.rival = new Car({
        style: bracket.round.style,
        color: bracket.round.color,
        accent: bracket.round.accent,
        stats: {
          topSpeed: stats.topSpeed * bracket.round.pace,
          accel: stats.accel * bracket.round.pace,
          grip: stats.grip,
          brake: stats.brake,
          handling: 1,
          nitroTime: 2
        },
        colliders: this.colliders,
        limit: this.limit,
        surface: this.surface
      });
    } else if (champ && champ.on) {
      // The champion at the top of the ladder: his own car, the quickest tune
      // in the city and one the shop cannot sell, for one run with nothing
      // staked on it.
      this.rung = null;
      this.bracketRound = null;
      this.dial = null;
      this.championRun = true;
      this.stake = 0;
      this.launch = champ.launch;

      this.rival = new Car({
        style: champ.style,
        color: champ.color,
        accent: champ.accent,
        stats: {
          topSpeed: stats.topSpeed * champ.pace,
          accel: stats.accel * champ.pace,
          grip: stats.grip,
          brake: stats.brake,
          handling: 1,
          nitroTime: 2
        },
        colliders: this.colliders,
        limit: this.limit,
        surface: this.surface
      });
    } else {
      // The bracket is done, or it is not on: the strip goes back to the money
      // on the line.
      this.rung = null;
      this.bracketRound = null;
      this.dial = null;
      this.stake = STAKE;
      this.launch = RIVAL_LAUNCH;

      this.rival = new Car({
        style: 'gt',
        color: 0x8b1f2f,
        accent: 0xffd166,
        stats: {
          topSpeed: stats.topSpeed * 0.95,
          accel: stats.accel * 0.92,
          grip: stats.grip,
          brake: stats.brake,
          handling: 1,
          nitroTime: 2
        },
        colliders: this.colliders,
        limit: this.limit,
        surface: this.surface
      });
    }

    this.rival.reset(START.x - 1.5, START.z + lane, Math.PI / 2);
    this.scene.add(this.rival.group);

    this.state = 'staging';
    this.timer = 0;
    this.stage = 0;
    this.rivalDelay = 0;

    // The crew chief reads the set-up out once the car is stood on the line.
    this.setupCalled = false;

    // The clock waits on the green, and the board past the finish is told
    // which rival is in the other lane and which rung the run is for.
    this.runTime = 0;
    this.playerTime = null;
    this.rivalTime = null;
    this.sixtyTime = null;
    this.over = 0;
    this.rungNumber = rung ? this.getLadder().taken + 1 : null;
    this.rivalLabel = this.match
      ? this.match.name
      : rung
        ? rung.name
        : champ && champ.on ? champ.name : 'The rival';

    // The revs wait at nothing until the brake is held on the line, and the trap
    // waits at nothing until each lane goes through it.
    this.twoStep = 0;
    this.launchRev = 0;
    this.playerSpeed = null;
    this.rivalSpeed = null;
    this.reaction = null;
    this.fouled = null;

    // The ghost of the best quarter mile is lined up with the car, and the line
    // this run is taken on is written down from the green.
    this.runPath = [];
    this.sampleTimer = 0;
    this.gapTick = 0;
    this.prepareGhost();

    // One of the regulars on the line takes a side bet on the pass against the
    // clock of the last quarter mile, before the tree drops.
    if (this.onBet) this.onBet();

    this.setTree(0);
  }

  /// A match race is lined up from the line: the rival already beaten down the
  /// strip, for two runs back to back and one of three small stakes.
  startMatch() {
    if (this.state !== 'idle') return false;

    const info = this.getMatch ? this.getMatch() : null;
    if (!info || !info.on || !info.rival) return false;

    this.match = {
      name: info.rival.name,
      style: info.rival.style,
      color: info.rival.color,
      accent: info.rival.accent,
      launch: info.rival.launch,
      pace: info.rival.pace,
      stake: info.stake,
      run: 0,
      first: null,
      won: null,
      settled: false
    };

    this.armed = false;
    this.lineUp(this.getPlayer());

    return true;
  }

  /// The bracket is entered from the line: whatever is stood on the line is
  /// stood down, and the first round is lined up in its place.
  startBracket() {
    const player = this.getPlayer();

    this.clearRival();
    this.setTree(0);
    this.state = 'idle';
    this.armed = false;
    this.cooldown = 0;
    this.bracketRound = null;
    this.dial = null;

    this.lineUp(player);
  }

  settle(won) {
    const stake = this.stake;
    const rung = this.rung;
    const bracket = this.bracketRound;
    const dial = this.dial;
    const test = this.testRun;
    const champion = this.championRun;
    const time = this.playerTime;
    const rivalTime = this.rivalTime;
    const reaction = this.reaction;

    // The crew chief's call of the launch: a foul on either bulb of the tree
    // is a jump start or a red light, no revs on his number is a bog, and the
    // revs let off where he called them make a hard one.
    const fouled = this.fouled;
    const bogged = this.bogged || this.launchRev < CHIEF_REVS - CHIEF_BAND;
    const launch = fouled ?? (bogged ? 'bog' : 'hard');
    this.fouled = null;

    // A run won brings the grandstand up out of its seats, roaring.
    if (won) this.standRoar = 1;

    // A match race is two runs back to back from the line, and the quicker of
    // the two of them takes the small stake put on it. The first run is kept
    // with the match, and the rival is lined up again for the second.
    let match = null;

    if (this.match) {
      const live = this.match;
      live.run += 1;

      if (live.run === 1) {
        live.first = { time, rival: rivalTime };
      } else {
        const clocks = [live.first, { time, rival: rivalTime }]
          .filter((run) => run && typeof run.time === 'number');
        const rivals = [live.first, { time, rival: rivalTime }]
          .filter((run) => run && typeof run.rival === 'number');

        const quickest = clocks.length > 0
          ? Math.min(...clocks.map((run) => run.time))
          : null;
        const rivalQuickest = rivals.length > 0
          ? Math.min(...rivals.map((run) => run.rival))
          : null;

        // A run with no clock against it cannot take the match: it is held by
        // the rival, and left there to be taken on again.
        live.won = quickest !== null
          && (rivalQuickest === null || quickest <= rivalQuickest);
        live.settled = true;
      }

      match = {
        run: live.run,
        stake: live.stake,
        won: live.run >= 2 ? live.won : null,
        first: live.first ? live.first.time : null,
        rivalFirst: live.first ? live.first.rival : null,
        time,
        rival: rivalTime
      };
    }

    // The dial-in class is settled on the margin each lane ran to the number it
    // named: the closest without going under it takes the money, and a lane
    // quicker than its own number has broken out and is out of the run.
    let settled = won;
    if (dial) {
      const margin = time === null ? null : time - dial.time;
      const rivalMargin = rivalTime === null ? null : rivalTime - dial.rival;

      const legal = typeof margin === 'number' && margin >= 0;
      const rivalLegal = typeof rivalMargin === 'number' && rivalMargin >= 0;

      settled = legal && (!rivalLegal || margin <= rivalMargin);

      this.dialRun = {
        playerDial: dial.time,
        rivalDial: dial.rival,
        playerTime: time,
        rivalTime,
        out: typeof margin === 'number' && !legal,
        won: settled
      };
    }

    // The run is kept for the board past the finish: its clock, the lane that
    // got there first, and what was staked on it or the rung it was run for. A
    // run off the line before the green has nothing to keep.
    this.lastRun = time === null && rivalTime === null ? null : {
      time,
      rival: rivalTime,
      sixty: this.sixtyTime,
      reaction,
      won: settled,
      stake,
      rung: rung ? this.rungNumber : null,
      speed: this.playerSpeed,
      rivalSpeed: this.rivalSpeed
    };

    // A won run leaves the victory lane open past the finish line, so the car can
    // be taken off the shut-down road into it.
    if (settled) this.laneArmed = LANE_WINDOW;

    // The run goes up on the board under the tower, with the car that ran it.
    this.boardRun(time, this.getCarName ? this.getCarName() : null);

    // The wind comes off the car as the run is settled.
    this.getPlayer().windPush = 1;

    this.clearRival();
    this.setTree(0);

    this.rung = null;
    this.bracketRound = null;
    this.dial = null;
    this.testRun = false;
    this.championRun = false;
    this.state = 'idle';
    this.armed = false;
    this.cooldown = 5;
    this.timer = 0;
    this.runTime = 0;
    this.playerTime = null;
    this.rivalTime = null;
    this.over = 0;
    this.twoStep = 0;
    this.reaction = null;
    this.sixtyTime = null;
    this.lateHold = 0;
    this.bogged = false;
    this.bog = 0;

    // A pass on the bottle empties it, so it has to be filled at the pumps
    // before another one is made with it.
    if (this.bottleUsed) this.getPlayer().nitro = 0;
    this.bottleUsed = false;
    this.bottleOn = false;
    this.blown = false;

    // The tank of race fuel is burnt through the pass, so what is left in it
    // after the run is a tank of pump fuel again.
    this.getPlayer().raceFuel = false;
    this.tyreHold = 0;

    // Every pass scrubs a little of the coat off the quarter mile, and the strip
    // is left for a moment before the truck is wanted out on it again.
    if (typeof time === 'number' && time > 0) {
      this.rubber = Math.max(0, this.rubber - RUBBER.wear);
      this.rest = RUBBER.rest;
    }

    // The ghost of the best quarter mile is left at the line, the line this run
    // was taken on is closed off down the shut-down road, and the gap the car
    // had on the ghost is read against the run on both boards.
    if (this.ghost) this.ghost.hide();
    this.runPath.push(this.runTime, this.getPlayer().position.x,
      this.getPlayer().position.z, this.getPlayer().heading);
    this.ghostGap = this.ghostFinishGap(time);

    // The board past the finish line and the one beside the tree read the run
    // that has just gone, and the tower over them reads its clock too.
    this.drawBoard();
    this.drawLadder();
    this.drawTower();

    // The PA horn calls the next rival up now that the run is settled.
    this.call('next');

    this.onResult({ won: settled, stake, rung, bracket, dial, test, champion, match, time, reaction, launch, sixty: this.sixtyTime, trap: this.playerSpeed, rival: rivalTime, weight: this.runWeight });
  }

  update(dt, roaming) {
    if (this.cooldown > 0) this.cooldown -= dt;

    // The grandstand along the shoulder, filled for a rung or the champion.
    this.updateStand(dt);

    // The wave going round the seats between the runs.
    this.updateStandWave(dt);

    // The crowd out of the grandstand, dancing in front of the bandstand while
    // the band plays between runs.
    this.updateDancers(dt);

    // The show over the strip, when there is one to put up.
    this.updateFireworks(dt);

    // The snack trailer beside the grandstand, and the queue out of the seats.
    this.updateSnackTrailer(dt, roaming);

    // The rain over the strip, washing the coat off the quarter mile.
    this.updateRain(dt);

    // The track truck, out on the strip between the runs.
    this.updateTrackTruck(dt, roaming);

    // The victory lane past the finish line, where a won run is taken.
    this.updateLane(dt, roaming);

    // The car park beside the access road, filled as the grandstand is.
    this.updatePark();

    // The tyre trailer on the shoulder, where a fresh set is fitted.
    this.updateTyres(dt, player, roaming);

    // The pressure board beside the trailer, reading the set on the car stood by it.
    this.updatePressureBoard(dt, player, roaming);

    // The tech inspector's card beside the tree, read off the car on the line.
    this.updateTechCard(dt, player, roaming);

    // The scales beside the start line, where a car is weighed before a run.
    this.updateScales(dt, player, roaming);

    // The spare set in the boot, put on a tyre that has let go.
    this.swapSpare(dt, player, roaming);

    // The blankets on the rear set, holding the heat in them between runs.
    this.updateBlankets(dt, player, roaming);

    // The flag on the strip turns with the wind, and the sock lies out with
    // how hard it is blowing.
    const wind = this.getWind ? this.getWind() : null;
    if (wind) {
      this.sockTurn.rotation.y = wind.direction;
      this.sockDrop.rotation.x = (1 - wind.strength) * 1.15;
    }

    // A new best flashes the board past the finish line.
    if (this.glint > 0) {
      this.glint = Math.max(0, this.glint - dt);
      this.glintMesh.material.opacity = 0.5 * Math.abs(Math.sin(this.glint * 14));
    } else if (this.glintMesh.material.opacity !== 0) {
      this.glintMesh.material.opacity = 0;
    }

    // The tower flashes as a new best goes up.
    if (this.towerFlash > 0) {
      this.towerFlash = Math.max(0, this.towerFlash - dt);
      this.towerGlow.material.opacity = 0.45 * Math.abs(Math.sin(this.towerFlash * 12));
    } else if (this.towerGlow.material.opacity !== 0) {
      this.towerGlow.material.opacity = 0;
    }

    // The board of the last five runs flashes as a new best goes up on it.
    if (this.runsFlash > 0) {
      this.runsFlash = Math.max(0, this.runsFlash - dt);
      const glow = this.runsGlowMaterial;
      if (glow) glow.opacity = 0.45 * Math.abs(Math.sin(this.runsFlash * 12));
    } else if (this.runsGlowMaterial && this.runsGlowMaterial.opacity !== 0) {
      this.runsGlowMaterial.opacity = 0;
    }

    // The marshal's flag is thrown across the line as a car that is not fit to
    // make a run is waved off, and drops back at his side once it has gone.
    if (this.wave > 0) {
      this.wave = Math.max(0, this.wave - dt);
      const swing = Math.sin(this.wave * 14);
      this.waveArm.rotation.z = 0.35 + 0.9 * Math.abs(swing);
      this.waveArm.rotation.y = 0.5 * swing;
    } else if (this.waveArm && this.waveArm.rotation.z !== 0.35) {
      this.waveArm.rotation.z = 0.35;
      this.waveArm.rotation.y = 0;
    }

    // The arrows down the return road are lit: brighter once the city is dark,
    // so the way back off the shut-down road is found from the line.
    if (this.arrowMaterial) {
      const dark = this.getDark ? this.getDark() : 0;
      this.arrowMaterial.opacity = 0.28 + 0.62 * Math.max(0, Math.min(1, dark));
    }

    // The photographer's flash, going as a good run comes through the line.
    if (this.flashTime > 0) {
      this.flashTime = Math.max(0, this.flashTime - dt);
      const fade = Math.min(1, this.flashTime / FLASH);

      this.flashLamp.material.color.setHex(0xfff6e2);
      this.flashGlow.material.opacity = 0.45 + 0.45 * fade;
    } else if (this.flashGlow.material.opacity !== 0) {
      this.flashLamp.material.color.setHex(0x2a2434);
      this.flashGlow.material.opacity = 0;
    }

    // The speed trap lights for a moment as a car comes through over the limit.
    if (this.trapTime > 0) {
      this.trapTime = Math.max(0, this.trapTime - dt);

      this.trapLamp.material.color.setHex(0xfff0c0);
      this.trapGlow.material.opacity = 0.6;
    } else if (this.trapGlow.material.opacity !== 0) {
      this.trapLamp.material.color.setHex(0x2a2434);
      this.trapGlow.material.opacity = 0;
    }

    const player = this.getPlayer();
    const toLine = Math.hypot(player.position.x - START.x, player.position.z - START.z);

    // Driving away re-arms the strip for the next run.
    if (toLine > RE_ARM) this.armed = true;

    // The marshal's wave is over once the car has been hammered straight in the
    // shop, or driven away from the line and brought back to it.
    if (this.waved && (!this.unfit || toLine > RE_ARM)) this.waved = false;

    // The inspector's card is put by once the car is under what the class
    // allows, or driven away from the line and brought back to it.
    if (this.techRefused && (!this.overClass() || toLine > RE_ARM)) {
      this.techRefused = false;
    }

    // The grandstand is left empty again once the run has been settled and the
    // car has gone from the line.
    if (this.standFilled && this.state === 'idle' && this.standRoar <= 0
        && toLine > RE_ARM) {
      this.standFilled = false;
    }

    // A match driven away from before its first run is left there to be taken
    // on again, with the strip back to the money on the line.
    if (this.match && !this.match.settled && this.match.run === 0
        && this.state === 'idle' && toLine > RE_ARM) {
      this.match = null;
    }

    if (!roaming) {
      if (this.rival) this.clearRival();

      // The strip is closed: the ghost of the best quarter mile goes away with
      // it, and the gap the car had on it is read on the boards no more.
      if (this.ghost) this.ghost.hide();
      this.ghostGap = null;
      if (this.riding) this.stopRide();
      if (this.state !== 'idle') {
        this.state = 'idle';
        this.setTree(0);
      }
      player.windPush = 1;
      return;
    }

    // Riding the ghost of the best quarter mile: it is replayed down the other
    // lane on its own, and the clock is read across the bottom as it goes. The
    // ride is over once the ghost is through the shut-down road, or the car is
    // driven off the line under it.
    if (this.riding) {
      this.rideClock += dt;

      if (this.ghost) this.ghost.update(dt);

      if (!this.ghost || !this.ghost.group.visible
          || Math.abs(player.speed) > 1.5 || this.state !== 'idle') {
        this.stopRide();
      }
    }

    // The beams across the line light gold as a car comes through them: the one
    // at the start of the line, then the one at the finish, where the clock on
    // the tower is read as it is stopped.
    if (this.beamLast === null) this.beamLast = player.position.x;

    for (const beam of this.beams) {
      if (this.beamLast < beam.at && player.position.x >= beam.at) {
        beam.time = BEAM.flash;
      }

      if (beam.time > 0) {
        beam.time = Math.max(0, beam.time - dt);

        beam.mesh.material.color.setHex(0xffd479);
        beam.glow.material.opacity = 0.55 * (beam.time / BEAM.flash);
      } else if (beam.glow.material.opacity !== 0) {
        beam.mesh.material.color.setHex(0x2a2434);
        beam.glow.material.opacity = 0;
      }
    }

    this.beamLast = player.position.x;

    // The rear tyres are spun warm in the water box, or burnt out on the line.
    this.burnout(dt, player);

    // A car through the line too fast is pulled up short in the sand trap.
    this.sandTrap(dt, player);

    // Through the sand as well, and the car is pulled up in the hay bales at
    // the end of the shut-down road rather than running on into the fence.
    this.bales(dt, player);

    if (this.state === 'idle') {
      if (!this.armed || this.cooldown > 0) return;

      // Riding the ghost of the best quarter mile: the line is left open for
      // the ride rather than lining the car up for a pass of its own.
      if (this.riding) return;

      // The pair off the street have the strip: the line waits until they are
      // through it and off down the shut-down road, so their run is watched
      // from the line before one is made.
      if (this.getQueue && this.getQueue()) return;

      // Rolling across the line at speed beside a rival already beaten, the run is
      // made from a roll with no tree at all.
      if (this.rollUp(player)) return;

      if (Math.abs(player.speed) > 2.5 || toLine > LINE_UP) return;

      // A car smoking off a wrecked panel or with its engine missing is not fit
      // to make a run: the marshal waves it off the line before the tree drops.
      if (this.unfit) {
        this.waveOff();
        return;
      }

      // A car over what the class allows is not let on the strip on a race
      // night: the inspector sends it back to the shop to be stripped out.
      if (this.overClass()) {
        this.techOff();
        return;
      }

      // A set of tyres that has let go is swapped for a fresh one before
      // another pass is made, at the pumps or at the trailer.
      if (player.tyres < BLOW.fresh) return;

      // The blankets are pulled off the rear set before the car goes up on the
      // line, so what is under them is known before a pass is made.
      if (this.blanketOn) return;

      this.lineUp(player);
      return;
    }

    this.timer += dt;

    // The wind at the tree, read down the strip: a headwind takes a little of
    // the top end out of both cars, and a tailwind gives it back.
    if (wind) {
      player.windPush = wind.topEnd(player.heading);
      if (this.rival) this.rival.windPush = wind.topEnd(this.rival.heading);
    }

    // The two-step: the brake held at the lights brings the revs up and sits
    // them on the limit, and let off they fall back away.
    const control = this.getControl ? this.getControl() : null;
    const brakeIn = !!control && (control.brake ?? 0) > 0.4;

    this.twoStep = Math.max(0, Math.min(1, brakeIn
      ? this.twoStep + dt * TWO_STEP_RISE
      : this.twoStep - dt * TWO_STEP_FALL));

    if (this.state === 'staging') {
      // Going on the throttle before the tree is a jump start.
      if (Math.abs(player.speed) > 4.5) {
        this.fouled = 'jump';
        this.settle(false);
        return;
      }

      // The crew chief reads the car's set-up out on the radio a moment before
      // the tree drops: what it comes to on the scales, the cage it carries and
      // the set its rear wheels are pumped to, so the weight and the set are
      // known before the run is made.
      if (!this.setupCalled && this.timer > CHIEF_SETUP) {
        this.setupCalled = true;

        if (this.onChiefSetup) {
          this.onChiefSetup({
            weight: this.getWeight ? this.getWeight() : 0,
            cage: this.getCage ? this.getCage() : 0,
            pressure: this.getPressure ? this.getPressure() : 'stock'
          });
        }
      }

      if (this.timer > 0.9) {
        this.state = 'tree';
        this.timer = 0;

        // The tree the player switched at the line: a pro tree drops all three
        // ambers together and the green a moment later, and a sportsman tree
        // counts down a bulb at a time.
        this.proTree = this.getProTree ? !!this.getProTree() : false;

        if (this.proTree) {
          this.stage = 3;
          this.setTreePro(true);
          this.call('tree');
        } else {
          this.stage = 1;
          this.setTree(1);
        }
      }
      return;
    }

    if (this.state === 'tree') {
      // Leaving on the tree before it is green is a red light.
      if (Math.abs(player.speed) > 4.5) {
        this.fouled = 'red';
        this.settle(false);
        return;
      }

      // The sportsman tree counts down a bulb at a time. On a pro tree the three
      // ambers are already down, and there is only the green left to come.
      if (!this.proTree && this.stage === 1 && this.timer > 0.55) {
        this.stage = 2;
        this.setTree(2);
      }

      if (this.timer > (this.proTree ? PRO_GREEN : 1.1)) {
        this.stage = 3;
        this.setTree(3);
        this.state = 'run';
        this.timer = 0;
        this.runTime = 0;
        this.sixtyTime = null;
        this.over = 0;

        // The revs on the chip are let off into a hard launch, and the brake
        // held past the green is what bogs the car rather than launching it.
        this.launchRev = this.twoStep;
        this.lateHold = 0;
        this.bogged = false;
        this.bog = 0;

        // Warm rubber bites off the green and cold rubber spins up: the car
        // that came to the line cold hooks up less and gets away slower, so a
        // run can be lost before it has even moved. The coat on the strip is
        // what the tyres bite into, so a dragged strip hooks up harder.
        const warm = Math.max(0, Math.min(1, player.tyresHeat));
        const fresh = 0.8 + 0.2 * this.rubber;

        // The scales are read before the car goes up on the line: the lighter
        // car is quicker off the green, and the heavier one puts its drive down
        // better, so what the car and driver came to sets the pass up.
        const heft = this.runWeight > 0
          ? Math.max(0.9, Math.min(1.1, this.runWeight / SCALES.reference))
          : 1;

        player.traction = (0.55 + 0.45 * warm) * fresh
          * Math.max(0.85, Math.min(1.15, 0.85 + 0.15 * heft));

        // The corner weights are read before the car goes up on the line: a car
        // stood square on its pads leaves the line straight, and one still out of
        // square pulls to one side under the green and has to be gathered up.
        if (this.runPull > 0) {
          const pull = Math.min(1, this.runPull * 0.02);
          player.vx += Math.cos(player.heading) * pull;
          player.vz -= Math.sin(player.heading) * pull;
        }

        // The pyrometer is read off the rear set as the car goes up on the line:
        // a set cooked by a long burnout in the box is marked down before the
        // launch off the green is tried, and it spins up under the green.
        if (player.tyresHeat >= TYRE_BOIL) {
          player.traction *= BOIL.spin;
          this.runTime += BOIL.mark;
          if (this.onCook) this.onCook(tyreTemp(player.tyresHeat));
        }

        if (this.launchRev >= CHIEF_REVS - CHIEF_BAND) {
          const kick = LAUNCH_KICK * (0.55 + 0.45 * warm) * fresh
            * Math.max(0.9, Math.min(1.1, 1.4 - 0.4 * heft));
          player.vx += Math.sin(player.heading) * kick;
          player.vz += Math.cos(player.heading) * kick;
        }

        // A shot of the bottle is asked for with the boost held as the tree
        // drops: it pulls the car off the line harder than the launch does on
        // its own, and the tyres spin under the hit for a moment.
        const shot = this.getControl ? this.getControl() : null;
        this.bottleUsed = !!shot && !!shot.boost && player.nitro > BOTTLE.dry;
        this.bottleOn = this.bottleUsed;

        if (this.bottleUsed) {
          player.vx += Math.sin(player.heading) * BOTTLE.kick;
          player.vz += Math.cos(player.heading) * BOTTLE.kick;
          player.traction *= BOTTLE.grip;
        }

        // The ghost of the best quarter mile goes off the line with the car,
        // and the line this run is taken on starts at the line.
        if (this.ghost && this.bestLine) this.ghost.start();
        this.runPath.push(0, player.position.x, player.position.z, player.heading);
      }
      return;
    }

    // The run: the rival leaves a moment after the green, and the further up
    // the ladder it is, the less of a moment.
    if (this.rival) {
      this.rivalDelay += dt;
      const control = this.rivalDelay < this.launch
        ? { throttle: 0, brake: 1, steer: 0 }
        : launchControl(this.rival);

      this.rival.update(dt, control);
    }

    // The clock over the quarter mile is run from the green, and each lane
    // stops it as it goes through the line.
    this.runTime += dt;

    // A bottle on the run empties down the quarter mile, and the moment it is
    // dry the shot is over and the pass settles back onto the throttle.
    if (this.bottleOn) {
      player.nitro = Math.max(0, player.nitro - dt * BOTTLE.drain);

      if (player.nitro <= BOTTLE.dry) {
        player.nitro = 0;
        this.bottleOn = false;
      }
    }

    // A rear tyre lets go on a hard pass with a hot set under it: it goes with a
    // thud, the car pulls to one side and slows, and the run is marked down.
    if (!this.blown && player.tyresHeat >= BLOW.heat
        && Math.abs(player.speed) > BLOW.speed) {
      this.blowTyre(player);
    }

    // The line the run is taken on is written down as it goes, ten times a
    // second, so the quickest quarter mile can be replayed down the other lane.
    this.sampleTimer += dt;
    if (this.sampleTimer >= LINE_SAMPLE) {
      this.sampleTimer -= LINE_SAMPLE;
      this.runPath.push(this.runTime, player.position.x, player.position.z, player.heading);
    }

    // The ghost of the best quarter mile runs down the other lane, and the gap
    // the car has on it is read on the boards as the run goes down the strip.
    if (this.ghost) {
      this.ghost.update(dt);

      this.gapTick -= dt;
      if (this.gapTick <= 0) {
        this.gapTick = GHOST_TICK;
        this.readGhostGap(player);
      }
    }

    // The reaction off the green is read as the car first rolls off the line.
    if (this.reaction === null && Math.abs(player.speed) > 2) {
      this.reaction = this.runTime;
    }

    // Holding the brake in past the green bogs the car for a moment: the
    // two-step has to be let off on the green, not after it.
    if (brakeIn) {
      this.lateHold += dt;
      if (!this.bogged && this.lateHold > BOG_HOLD) {
        this.bogged = true;
        this.bog = BOG_TIME;
      }
    }

    if (this.bog > 0) {
      this.bog = Math.max(0, this.bog - dt);
      player.vx = 0;
      player.vz = 0;
      player.speed = 0;
    }

    // The split at sixty feet off the line: the first mark of the pass, so a
    // launch that spins off the green is read there as well as off the clock.
    if (this.sixtyTime === null && player.position.x > START.x + SIXTY_FEET) {
      this.sixtyTime = this.runTime;
    }

    if (this.playerTime === null && player.position.x > FINISH.x) {
      this.playerTime = this.runTime;
      this.playerSpeed = Math.round(Math.abs(player.speed) * 3.6);

      // Through the trap over the limit, and its light goes for a moment. A pass
      // that fast pulls the chute out on the back of the car, which slows it
      // hard down the shut-down road; a pass under the speed never shows one.
      if (this.playerSpeed > TRAP_LIMIT) {
        this.trapTime = TRAP_FLASH;
        player.setChute(true);
      }

      // The PA horn calls the run out over the strip as the car comes through
      // the line.
      this.call('run');
    }

    if (this.rivalTime === null && this.rival && this.rival.position.x > FINISH.x) {
      this.rivalTime = this.runTime;
      this.rivalSpeed = Math.round(Math.abs(this.rival.speed) * 3.6);

      if (this.rivalSpeed > TRAP_LIMIT) {
        this.trapTime = TRAP_FLASH;
        this.rival.setChute(true);
      }
    }

    // One lane is through: the other is given a moment to follow it, so both
    // clocks are read off the line before the run is settled.
    if (this.playerTime !== null || this.rivalTime !== null) this.over += dt;

    if ((this.playerTime !== null && this.rivalTime !== null) || this.over > 2.5) {
      // Settled on the lane that got there first, and a dead heat is the
      // player's: both lanes cannot be told apart from one frame.
      this.settle(this.playerTime !== null
        && (this.rivalTime === null || this.playerTime <= this.rivalTime));
      return;
    }

    if (this.timer > 25) this.settle(false);
  }

  dispose() {
    this.clearRival();
    if (this.ghost) this.ghost.hide();
  }
}
