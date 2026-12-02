// The city, the car, the races and the story: everything after the title screen.

import * as THREE from 'three';
import { Scene, disposeSceneGraph } from '../scene.js';
import { addButton, addText, clearHUD } from '../hud.js';
import { haptic, hapticStop, hapticUpdate } from '../haptics.js';
import { buildCity, ROUTES, DRIVE_LIMIT, SKY_HORIZON, SHOP, DRIFT_LOT, IMPOUND } from '../game/city.js';
import { Car, tyreTemp, TYRE_BOIL } from '../game/car.js';
import { Police } from '../game/police.js';
import { Traffic } from '../game/traffic.js';
import { Walkers } from '../game/walkers.js';
import { Input } from '../input.js';
import { GameAudio } from '../audio.js';
import { Weather } from '../game/weather.js';
import { Wind } from '../game/wind.js';
import { Plume } from '../game/plume.js';
import { MileRun } from '../game/mileRun.js';
import { Ghost } from '../game/ghost.js';
import { StreetChallenge } from '../game/challenge.js';
import { Pickups } from '../game/pickups.js';
import { DragStrip, PART_WORN } from '../game/dragStrip.js';
import { StagingQueue } from '../game/queue.js';
import { DriftLot } from '../game/driftLot.js';
import { JumpRamp } from '../game/jumpRamp.js';
import { Forecourt } from '../game/forecourt.js';
import { Impound } from '../game/impound.js';
import { PhotoWall } from '../game/photoWall.js';
import { TrophyWall } from '../game/trophyWall.js';
import { Helicopter } from '../game/helicopter.js';
import { buildCarPark } from '../game/carPark.js';
import { Market } from '../game/market.js';
import { MechanicVan } from '../game/mechanicVan.js';
import { TowTruck } from '../game/towTruck.js';
import { SkidMarks } from '../game/skidMarks.js';
import { Slalom } from '../game/slalom.js';
import { GasStation } from '../game/gasStation.js';
import { CarWash } from '../game/carWash.js';
import { SpeedCamera, CAMERA_LIMIT } from '../game/speedCamera.js';
import { showNightMarket } from '../ui/nightMarket.js';
import { showFuelCard } from '../ui/fuelCard.js';
import { Glass } from '../ui/glass.js';
import { Mirror } from '../ui/mirror.js';
import { showRaceBuilder } from '../ui/raceBuilder.js';
import { showDriverCard } from '../ui/driverCard.js';
import { showSetupCard } from '../ui/setupCard.js';
import { showFleetBoard } from '../ui/fleetBoard.js';
import { Crew } from '../game/crew.js';
import { CarMeet } from '../game/carMeet.js';
import { showMap } from '../ui/mapScreen.js';
import { Chatter } from '../ui/chatter.js';
import { showDyno } from '../ui/dyno.js';
import { showPhotoControls } from '../ui/photo.js';
import { showCalendar } from '../ui/calendar.js';
import { showDaybook } from '../ui/daybook.js';
import { showLedger } from '../ui/ledger.js';
import { showDecalBay } from '../ui/decalBay.js';
import { showPhotoAlbum } from '../ui/photoAlbum.js';
import { showTimeSlips } from '../ui/timeSlips.js';
import { showTrophyCase } from '../ui/trophyCase.js';
import { showPracticeTree } from '../ui/practiceTree.js';
import { CoDriver } from '../ui/coDriver.js';
import { Scanner } from '../ui/scanner.js';
import * as progress from '../game/progress.js';
import { Minimap } from '../ui/minimap.js';
import * as panels from '../ui/panels.js';

const ROAM_SPAWN = { x: -40, z: -120, heading: Math.PI / 2 };

// Where a test drive starts and where it hands the car back: the shop's apron.
const TEST_SPOT = { x: SHOP.x, z: SHOP.front + SHOP.frontDepth / 2, heading: 0 };

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

// How long before the sky turns the DJ calls the change coming, in seconds.
const FORECAST = 8;

// The side bet one of the regulars takes on the next pass at the strip: the
// three small stakes that can be put on it, in order, and who calls it out.
const BET_STAKES = [250, 500, 1000];
const BET_VOICES = ['Tray', 'Slim', 'Rico'];

/// A shot kept at the size a phone can hold a dozen of: the frame drawn into a
/// smaller canvas and read back as a compressed picture.
function shrinkShot(canvas, width = 720) {
  const scale = Math.min(1, width / Math.max(1, canvas.width));
  const small = document.createElement('canvas');
  small.width = Math.max(1, Math.round(canvas.width * scale));
  small.height = Math.max(1, Math.round(canvas.height * scale));

  const ctx = small.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(canvas, 0, 0, small.width, small.height);

  try {
    return small.toDataURL('image/jpeg', 0.72);
  } catch (error) {
    return null;
  }
}

/// The rival's whole brain: point at the next gate, and lift when the corner is
/// too sharp to hold full throttle into.
function aiControl(car, target) {
  const dx = target.x - car.position.x;
  const dz = target.z - car.position.z;
  let difference = Math.atan2(dx, dz) - car.heading;
  difference = Math.atan2(Math.sin(difference), Math.cos(difference));

  const sharp = Math.abs(difference);
  return {
    throttle: sharp > 0.9 ? 0.3 : sharp > 0.5 ? 0.7 : 1,
    brake: sharp > 1.2 && car.speed > 16 ? 1 : 0,
    steer: clamp(difference * 2.2, -1, 1),
    boost: false,
    handbrake: false
  };
}

export class GameScene extends Scene {
  constructor(game, options = {}) {
    super(game);
    this.options = options;
  }

  create() {
    this.state = progress.currentProgress();
    this.mode = this.options.freeRoam ? 'roam' : 'story';
    this.view = progress.cameraView(this.state);
    this.freezeFrom = 'roam';
    this.panel = null;
    this.panelDismiss = null;

    this.camPos = new THREE.Vector3();
    this.camLook = new THREE.Vector3();
    this.shake = 0;
    this.time = 0;
    this.hudTimer = 0;
    this.flashTimer = 0;
    this.enginePulse = 0;
    this.driftTimer = 0;
    this.driftBank = 0;
    this.wasBoosting = false;
    this.raceMiles = 0;
    this.milesPending = 0;
    this.milesTimer = 0;
    this.wetShown = null;
    this.forecastFor = null;
    this.lapTime = 0;
    this.sampleTimer = 0;
    this.lapSamples = [];
    this.newRecord = false;
    this.routeId = null;
    this.rematch = null;
    this.slipWon = null;
    this.testDrive = null;
    this.calendarNight = null;
    this.calendarPanel = null;
    this.daybookPanel = null;
    this.ledgerPanel = null;
    this.slipPanel = null;
    this.trophyPanel = null;
    this.practicePanel = null;
    this.decalPanel = null;
    this.albumPanel = null;
    this.marketPanel = null;
    this.fuelPanel = null;
    this.fleetPanel = null;
    this.builderPanel = null;
    this.cardPanel = null;
    this.custom = null;

    this.route = null;
    this.raceChapter = null;
    this.seriesRound = null;
    this.rivals = [];
    this.lap = 1;
    this.laps = 0;
    this.playerNext = 0;
    this.raceTime = 0;
    this.countdown = 0;

    this.root.fog = new THREE.Fog(SKY_HORIZON, 90, 420);

    this.hemi = new THREE.HemisphereLight(0x9a76c8, 0x3a2038, 1.25);
    this.root.add(this.hemi);

    this.sun = new THREE.DirectionalLight(0xffb27a, 2.2);
    this.sun.position.set(-90, 70, -140);
    this.root.add(this.sun);

    const city = buildCity(this.root);
    this.colliders = city.colliders;

    // The car park behind the shop, which is the cover a helicopter's light
    // cannot see into.
    buildCarPark(this.root, this.colliders);

    // What every car is driving on, moved by the weather, and the sky, the
    // windows and the road the cycle changes.
    this.surface = { grip: 1, brake: 1, lights: false, wet: 0 };
    this.weather = new Weather({
      scene: this.root,
      camera: this.game.camera,
      sky: city.sky,
      ground: city.ground,
      windows: city.windows,
      hemi: this.hemi,
      sun: this.sun,
      surface: this.surface
    });

    // The wind over the city and the strip: what way it is blowing and how
    // hard, read at the tree and on the tyres readout in the HUD.
    this.wind = new Wind();

    // What comes off the cars: the smoke off a wrecked hood and the dust off
    // sliding tyres, left in the street for the wind to carry down it.
    this.plume = new Plume({
      scene: this.root,
      getPlayer: () => this.player
    });

    // The mile down Harbor Gateway, taken from the line at the strip and
    // settled back at it after a lap of the harbor. The quickest mile is kept
    // as a line and replayed as a ghost, so the run has something to chase.
    this.mile = new MileRun({
      getPlayer: () => this.player,
      getWind: () => this.wind,
      getLine: () => progress.mileLine(this.state),
      onStart: () => this.mileGhost.start(),
      onFinish: (result) => this.mileFinished(result)
    });

    this.mileGhost = new Ghost(this.root);
    const mileLine = progress.mileLine(this.state);
    if (mileLine) this.mileGhost.setPath(mileLine.path);

    this.createMarker();
    this.player = this.createPlayerCar(null);
    this.player.reset(ROAM_SPAWN.x, ROAM_SPAWN.z, ROAM_SPAWN.heading);
    this.snapCamera();

    // The traffic the player can slam into, and the cruisers that come for a
    // player who does it too often.
    this.traffic = new Traffic(this.root, 4);
    this.walkers = new Walkers(this.root);
    this.ghost = new Ghost(this.root);
    this.pickups = new Pickups(this.root, {
      onCash: (amount) => this.pickupCash(amount),
      onNitro: () => this.pickupNitro()
    });
    this.drag = new DragStrip({
      scene: this.root,
      colliders: this.colliders,
      limit: DRIVE_LIMIT,
      surface: this.surface,
      getPlayer: () => this.player,
      getStats: () => progress.carStats(this.state, this.state.active),
      getControl: () => this.input.read(),
      getLadder: () => progress.ladderInfo(this.state),
      getWind: () => this.wind,
      getBest: () => progress.stripBest(this.state),
      getMile: () => progress.mileBest(this.state),
      getMileGaps: () => this.mile.gaps,
      getBracket: () => progress.bracketInfo(this.state),
      getTrap: () => progress.trapBest(this.state),
      getDialIn: () => progress.dialInInfo(this.state),
      getTestNight: () => progress.testNightInfo(this.state),
      getSealed: () => progress.sealedNight(this.state),
      getWeight: () => progress.carWeight(this.state, progress.activeCar(this.state).id),
      // What is on each corner of the car that is stood on the scales there.
      getCorners: () => progress.cornerWeights(this.state, progress.activeCar(this.state).id),
      // The pressures the rear set of the car stood by the trailer is pumped to.
      getPressure: () => progress.pressureFor(this.state, progress.activeCar(this.state).id),
      // The cage the car on the line carries into the class at the strip.
      getCage: () => progress.levelsFor(this.state, progress.activeCar(this.state).id).cage ?? 0,
      getProTree: () => this.proTree,
      getSixty: () => progress.stripSixty(this.state),
      getChampion: () => progress.championInfo(this.state),
      getDark: () => this.weather.dark,
      getMatch: () => progress.matchInfo(this.state),
      getCarName: () => progress.activeCar(this.state).name,
      // The pair of street cars have the strip: the line waits for them.
      getQueue: () => this.queue.busy,
      // The line the quickest quarter mile was run on, replayed as a ghost.
      getLine: () => progress.stripLine(this.state),
      // A rival already beaten is who a run from a roll is made beside.
      getBeaten: () => progress.beatenRivals(this.state),
      emitSmoke: (x, z, size) => this.plume.emit('smoke', x, 0.35, z, size),
      onCall: (what, near) => this.paCall(what, near),
      // The marshal on the line waves a car that is not fit off it.
      onWave: () => this.marshalWave(),
      // The tech inspector sends a car over what the class allows to the shop.
      onTech: () => this.techTurnedAway(),
      // The crew chief reads the car's set-up out on the radio on the line.
      onChiefSetup: (setup) => this.chiefSetup(setup),
      // One of the regulars on the line takes a side bet on the pass.
      onBet: () => this.sideBetCalled(),
      // A car through the sand is pulled up in the hay bales at the end.
      onBales: (speed) => this.baleHit(speed),
      // A meal sold off the snack trailer at the strip, paid into the cash.
      onSnack: (price) => this.snackTakings(price),
      // A won run is taken into the victory lane, and shot there.
      onLane: (time) => this.laneShot(time),
      // A rear tyre that lets go, and a set at the tyre trailer: a fresh one,
      // or the part-worn one it sells for less.
      onBlow: () => this.tyreBlew(),
      onTyres: (price, partPrice, partTread) =>
        this.stripTyres(price, partPrice, partTread),
      onSpare: () => this.spareFitted(),
      onBlankets: (on) => this.blanketsFitted(on),
      onBoil: () => this.tyresBoiled(),
      onCook: (temp) => this.tyresCooked(temp),
      onResult: (result) => this.dragResult(result)
    });

    // The street cars that line up in the other lane and run the quarter mile
    // ahead of the player: a run to watch from the line before one is made.
    this.queue = new StagingQueue({
      scene: this.root,
      colliders: this.colliders,
      limit: DRIVE_LIMIT,
      surface: this.surface,
      getPlayer: () => this.player,
      // The pair of street cars have the strip, and so does the ride with the
      // ghost of the best quarter mile: the line waits for both of them.
      getStripBusy: () => this.drag.busy || this.drag.riding,
      onRun: (result) => this.queueRun(result)
    });
    this.driftLot = new DriftLot({
      scene: this.root,
      colliders: this.colliders,
      getPlayer: () => this.player,
      getControl: () => this.input.read(),
      // The burnout competition is on once a night, so it waits for the dark.
      getNight: () => (this.weather.dark ?? 0) > 0.5,
      best: progress.driftBest(this.state),
      burnoutBest: progress.burnoutBest(this.state),
      onScore: (score) => this.driftReadout(score),
      onFinish: (result) => this.driftRunFinished(result),
      onBurnoutScore: (score) => this.burnoutReadout(score),
      onBurnout: (result) => this.burnoutFinished(result)
    });
    this.ramp = new JumpRamp({
      scene: this.root,
      getPlayer: () => this.player,
      best: progress.jumpBest(this.state),
      onLand: (result) => this.jumpResult(result),
      onFished: () => this.jumpFished()
    });
    this.forecourt = new Forecourt({
      scene: this.root,
      getPlayer: () => this.player,
      onOpen: () => this.openGarage()
    });
    this.photoWall = new PhotoWall({ scene: this.root });
    this.trophyWall = new TrophyWall({ scene: this.root, state: this.state });
    this.helicopter = new Helicopter({
      scene: this.root,
      getPlayer: () => this.player,
      getHeat: () => this.police.heat
    });
    this.market = new Market({
      scene: this.root,
      getPlayer: () => this.player,
      isOpen: () => progress.marketOpen(this.state),
      onOpen: () => this.openNightMarket()
    });
    this.skids = new SkidMarks({
      scene: this.root,
      getPlayer: () => this.player,
      getControl: () => this.input.read()
    });
    this.slalom = new Slalom({
      scene: this.root,
      getPlayer: () => this.player,
      best: progress.slalomBest(this.state),
      onStart: () => this.slalomStarted(),
      onFinish: (result) => this.slalomFinished(result)
    });
    this.gas = new GasStation({
      scene: this.root,
      colliders: this.colliders,
      getPlayer: () => this.player,
      onOpen: () => this.openFuel(),
      // The board over the pumps reads what a fill and a set of tyres come to
      // on the night it is, the rain putting both of them up.
      getFillPrice: () => progress.fillPrice(0, this.surface.wet ?? 0),
      getTyrePrice: () => progress.tyrePrice(this.surface.wet ?? 0),
      getRaceFuelPrice: () => progress.raceFuelPrice(this.surface.wet ?? 0),
      getWet: () => this.surface.wet ?? 0
    });
    this.wash = new CarWash({
      scene: this.root,
      colliders: this.colliders,
      getPlayer: () => this.player,
      onStart: () => this.washStarted(),
      onFinish: () => this.washFinished()
    });
    this.speedCam = new SpeedCamera({
      scene: this.root,
      colliders: this.colliders,
      getPlayer: () => this.player,
      getRivals: () => this.rivals.map((rival) => rival.car),
      onCaught: (result) => this.cameraCaught(result)
    });
    this.van = new MechanicVan({
      scene: this.root,
      getPlayer: () => this.player
    });
    // The tow truck, called out to a tank that has run dry in the city and
    // paid once the car is stood on the forecourt at the pumps.
    this.tow = new TowTruck({
      scene: this.root,
      getPlayer: () => this.player,
      onDeliver: () => this.towedToPumps()
    });
    this.impound = new Impound({
      scene: this.root,
      getCars: () => progress.impoundedCars(this.state),
      getAuction: () => progress.auctionCars(this.state)
    });
    this.crew = new Crew({
      scene: this.root,
      getPlayer: () => this.player
    });
    this.meet = new CarMeet({
      scene: this.root,
      getPlayer: () => this.player,
      surface: this.surface
    });
    this.challenge = new StreetChallenge({
      getPlayer: () => this.player,
      onOffer: (stakes, name) => this.offerStreetRace(stakes, name),
      onResult: (result) => this.streetRaceResult(result),
      onCancel: () => this.closeChallengePrompt()
    });
    this.challengePanel = null;
    this.police = new Police({
      scene: this.root,
      colliders: this.colliders,
      limit: DRIVE_LIMIT,
      getPlayer: () => this.player,
      getStats: () => progress.carStats(this.state, this.state.active),
      surface: this.surface,
      onEvent: (type, data) => this.policeEvent(type, data)
    });

    this.input = new Input();
    this.input.attach();

    this.audio = new GameAudio();
    this.audio.attach();

    this.minimap = new Minimap();
    this.glass = new Glass();
    this.mirror = new Mirror({
      renderer: this.game.renderer,
      scene: this.root,
      getPlayer: () => this.player
    });
    this.buildHUD();
    this.chatter = new Chatter();
    this.coDriver = new CoDriver();
    this.scanner = new Scanner();
    this.wrongTimer = 0;
    this.beepArmed = true;
    this.lastPoliceDistance = null;
    this.policeTrend = '';
    this.trendTimer = 0;
    this.buildControls();
    this.attachKeys();

    this.baseFov = 62;
    this.refreshChips();
    haptic('engine', 'engine');
    hapticUpdate('engine', { intensity: 0.15 });

    if (this.mode === 'story') this.showChapterCard();
  }

  // ---- the cars ----------------------------------------------------------

  createPlayerCar(previous) {
    const definition = progress.activeCar(this.state);
    const paint = progress.paintFor(this.state, definition.id);
    const car = new Car({
      style: definition.style,
      color: paint.color,
      accent: paint.accent,
      glow: paint.glow,
      kit: progress.kitFor(this.state, definition.id),
      decals: progress.decalsFor(this.state, definition.id),
      stats: progress.carStats(this.state, definition.id),
      colliders: this.colliders,
      limit: DRIVE_LIMIT,
      surface: this.surface
    });

    if (previous) {
      car.position.copy(previous.position);
      car.heading = previous.heading;
      car.speed = previous.speed;
      this.root.remove(previous.group);
      disposeSceneGraph(previous.group);
    }

    this.root.add(car.group);
    car.sync();
    car.setDamage(progress.damageFor(this.state, definition.id));

    // The spare set carried in the boot comes with the car.
    car.spare = progress.hasSpare(this.state, definition.id);
    return car;
  }

  /// One or two rivals on the line: a story race brings one, a championship
  /// round brings two, and they start side by side behind the gate.
  createRivals(entries) {
    const points = this.route.points;
    const start = points[0];
    const next = points[1];
    const heading = Math.atan2(next[0] - start[0], next[1] - start[1]);
    const rightX = Math.cos(heading);
    const rightZ = -Math.sin(heading);
    const backX = -Math.sin(heading);
    const backZ = -Math.cos(heading);

    return entries.map((entry, index) => {
      const car = new Car({
        style: entry.style ?? 'coupe',
        color: entry.color ?? 0x8b1f2f,
        accent: entry.accent ?? 0xffd166,
        stats: entry.stats ?? { topSpeed: 48, accel: 12, grip: 9.5, brake: 27, handling: 1, nitroTime: 2 },
        colliders: this.colliders,
        limit: DRIVE_LIMIT,
        surface: this.surface
      });

      const side = typeof entry.side === 'number'
        ? entry.side
        : (index - (entries.length - 1) / 2) * 7;

      car.reset(
        start[0] + backX * (5 + index * 3) + rightX * side,
        start[1] + backZ * (5 + index * 3) + rightZ * side,
        heading
      );

      this.root.add(car.group);
      return { car, name: entry.name, next: 1, lap: 1, done: false, doneAt: 0, stuck: 0 };
    });
  }

  clearRivals() {
    for (const rival of this.rivals) {
      this.root.remove(rival.car.group);
      disposeSceneGraph(rival.car.group);
    }
    this.rivals = [];
  }

  /// Who is on the line, and how they look.
  rivalEntries(chapter, series) {
    if (series) {
      return series.rivals.map((race, index) => ({
        name: race.rival,
        style: race.rivalStyle,
        color: race.rivalColor,
        accent: race.rivalAccent,
        stats: race.rivalStats,
        side: index === 0 ? -7 : 7
      }));
    }

    const race = chapter.race;

    // A built race brings the whole field that was picked for it.
    if (Array.isArray(race.field)) return race.field;

    return [{
      name: race.rival,
      style: race.rivalStyle,
      color: race.rivalColor,
      accent: race.rivalAccent,
      stats: race.rivalStats,
      side: 7
    }];
  }

  // ---- the gate the next checkpoint sits in -------------------------------

  createMarker() {
    const group = new THREE.Group();

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(8, 0.5, 8, 26),
      new THREE.MeshBasicMaterial({ color: 0x58e0ff, transparent: true, opacity: 0.9 })
    );
    group.add(ring);

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(8, 8, 24, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x58e0ff, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false
      })
    );
    beam.position.y = -3;
    group.add(beam);

    group.position.y = 8;
    group.visible = false;
    this.root.add(group);

    this.marker = group;
    this.markerRing = ring;
  }

  updateMarker() {
    if (!this.route) return;
    const points = this.route.points;
    const index = this.playerNext % points.length;
    const point = points[index];
    const previous = points[(index - 1 + points.length) % points.length];
    const heading = Math.atan2(point[0] - previous[0], point[1] - previous[1]);

    this.marker.position.set(point[0], 8, point[1]);
    this.markerRing.rotation.y = heading;
  }

  // ---- the interface -----------------------------------------------------

  buildHUD() {
    this.cashEl = addText('', {
      top: '12px', left: '14px', fontSize: '17px', color: '#ffd479', letterSpacing: '1px',
      textShadow: '0 2px 8px rgba(0, 0, 0, 0.9)'
    });

    this.nameEl = addText('', {
      top: '34px', left: '14px', fontSize: '11px', color: 'rgba(246, 240, 255, 0.68)',
      letterSpacing: '2px', textTransform: 'uppercase'
    });

    this.radioEl = addText('Radio off', {
      top: '116px', left: '14px', fontSize: '10px', letterSpacing: '2px',
      textTransform: 'uppercase', color: 'rgba(255, 232, 184, 0.7)'
    });

    // The race the chapter has on, under the buttons and out of the mirror's
    // way at the top of the screen.
    this.objectiveEl = addText('', {
      top: '268px', left: '92px', right: '142px', textAlign: 'right', fontSize: '11px',
      color: '#ffe9b8', letterSpacing: '1.4px', textTransform: 'uppercase', lineHeight: '1.5'
    });

    this.speedEl = addText('0', {
      bottom: '112px', left: '0', right: '0', textAlign: 'center', fontSize: '42px',
      fontStyle: 'italic', fontWeight: '800', color: '#fff4d6', letterSpacing: '-1px',
      textShadow: '0 3px 16px rgba(0, 0, 0, 0.85)'
    });

    this.unitEl = addText('KM/H', {
      bottom: '98px', left: '0', right: '0', textAlign: 'center', fontSize: '10px',
      letterSpacing: '3px', color: 'rgba(255, 232, 184, 0.7)'
    });

    // Which surface the tyres are on, because a wet road drives differently.
    this.tyresEl = addText('Tyres · Dry', {
      bottom: '66px', left: '0', right: '0', textAlign: 'center', fontSize: '10px',
      letterSpacing: '2.4px', textTransform: 'uppercase', color: 'rgba(255, 232, 184, 0.62)'
    });

    // The two-step on the line at the strip: the revs on the brake, and how
    // close they are to the chip. It is up only while the tree is running.
    this.tachoShown = false;
    this.tachoOnChip = false;

    this.tachoWrap = document.createElement('div');
    this.tachoWrap.className = 'bm-tacho';
    this.tachoWrap.style.display = 'none';

    this.tachoBar = document.createElement('div');
    this.tachoBar.className = 'bm-tacho-bar';

    this.tachoFill = document.createElement('div');
    this.tachoFill.className = 'bm-tacho-fill';
    this.tachoBar.appendChild(this.tachoFill);

    this.tachoLabel = document.createElement('div');
    this.tachoLabel.className = 'bm-tacho-label';
    this.tachoLabel.textContent = 'Two-step';

    this.tachoWrap.appendChild(this.tachoBar);
    this.tachoWrap.appendChild(this.tachoLabel);
    document.getElementById('hud').appendChild(this.tachoWrap);

    // The score of a drift run, shown only while one is going.
    this.driftEl = addText('', {
      bottom: '210px', left: '0', right: '0', textAlign: 'center', fontSize: '13px',
      letterSpacing: '2px', textTransform: 'uppercase', color: '#ffd479',
      textShadow: '0 2px 10px rgba(0, 0, 0, 0.85)'
    });

    // The clock on a slalom run, and the line the run starts from.
    this.slalomEl = addText('', {
      bottom: '238px', left: '0', right: '0', textAlign: 'center', fontSize: '13px',
      letterSpacing: '2px', textTransform: 'uppercase', color: '#ff8a3d',
      textShadow: '0 2px 10px rgba(0, 0, 0, 0.85)'
    });

    // The clock over the mile down Harbor Gateway, taken from the line at the
    // strip and run round the harbor.
    this.mileEl = addText('', {
      bottom: '266px', left: '0', right: '0', textAlign: 'center', fontSize: '13px',
      letterSpacing: '2px', textTransform: 'uppercase', color: '#58e0ff',
      textShadow: '0 2px 10px rgba(0, 0, 0, 0.85)'
    });

    // The minute a shop car is out for, counted down where it can be seen.
    this.testEl = addText('', {
      top: '116px', right: '142px', textAlign: 'right', fontSize: '11px',
      letterSpacing: '1.6px', textTransform: 'uppercase', color: '#58e0ff',
      textShadow: '0 2px 8px rgba(0, 0, 0, 0.9)'
    });

    const hud = document.getElementById('hud');

    this.nitroBar = document.createElement('div');
    this.nitroBar.className = 'bm-bar';
    this.nitroFill = document.createElement('div');
    this.nitroFill.className = 'bm-bar-fill';
    this.nitroBar.appendChild(this.nitroFill);
    hud.appendChild(this.nitroBar);

    // What is left in the tank, and the tyres under it once they are worn.
    this.fuelWrap = document.createElement('div');
    this.fuelWrap.className = 'bm-fuelgauge';

    this.fuelBar = document.createElement('div');
    this.fuelBar.className = 'bm-fuelgauge-bar';

    this.fuelFill = document.createElement('div');
    this.fuelFill.className = 'bm-fuelgauge-fill';

    this.fuelBar.appendChild(this.fuelFill);
    this.fuelWrap.appendChild(this.fuelBar);

    this.treadEl = document.createElement('div');
    this.treadEl.className = 'bm-fuelgauge-tread';
    this.fuelWrap.appendChild(this.treadEl);

    this.warmEl = document.createElement('div');
    this.warmEl.className = 'bm-fuelgauge-warm';
    this.fuelWrap.appendChild(this.warmEl);

    // The pressures the rear set is set at, read under the pyrometer.
    this.pressureEl = document.createElement('div');
    this.pressureEl.className = 'bm-fuelgauge-warm';
    this.fuelWrap.appendChild(this.pressureEl);

    hud.appendChild(this.fuelWrap);

    this.flashEl = document.createElement('div');
    this.flashEl.className = 'bm-flash';
    hud.appendChild(this.flashEl);

    // The heat the city has on the player, one bar per cruiser it sends.
    this.heatWrap = document.createElement('div');
    this.heatWrap.className = 'bm-heat';
    this.heatSegments = [];
    for (let i = 0; i < 3; i += 1) {
      const segment = document.createElement('span');
      segment.className = 'bm-heat-seg';
      this.heatWrap.appendChild(segment);
      this.heatSegments.push(segment);
    }
    hud.appendChild(this.heatWrap);

    this.chaseEl = document.createElement('div');
    this.chaseEl.className = 'bm-chase';
    hud.appendChild(this.chaseEl);
  }

  buildControls() {
    const base = {
      position: 'absolute',
      backgroundColor: 'rgba(18, 10, 28, 0.5)',
      border: '1px solid rgba(255, 194, 61, 0.32)',
      boxShadow: '0 8px 22px rgba(0, 0, 0, 0.45)'
    };

    const touch =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(any-pointer: coarse)').matches;

    if (touch) {
      addButton({
        icon: 'chevron-left',
        label: 'Steer left',
        style: { ...base, left: '18px', bottom: '24px', width: '78px', height: '78px' },
        onPress: () => { this.input.touch.left = true; },
        onRelease: () => { this.input.touch.left = false; }
      });

      addButton({
        icon: 'chevron-right',
        label: 'Steer right',
        style: { ...base, left: '104px', bottom: '24px', width: '78px', height: '78px' },
        onPress: () => { this.input.touch.right = true; },
        onRelease: () => { this.input.touch.right = false; }
      });

      addButton({
        icon: 'wind',
        label: 'Handbrake',
        style: { ...base, left: '104px', bottom: '110px', width: '62px', height: '62px' },
        onPress: () => { this.input.touch.drift = true; },
        onRelease: () => { this.input.touch.drift = false; }
      });

      addButton({
        icon: 'arrow-up',
        label: 'Accelerate',
        style: { ...base, right: '18px', bottom: '24px', width: '88px', height: '88px' },
        onPress: () => { this.input.touch.gas = true; },
        onRelease: () => { this.input.touch.gas = false; }
      });

      addButton({
        icon: 'arrow-down',
        label: 'Brake and reverse',
        style: { ...base, right: '116px', bottom: '30px', width: '70px', height: '70px' },
        onPress: () => { this.input.touch.brake = true; },
        onRelease: () => { this.input.touch.brake = false; }
      });

      addButton({
        icon: 'zap',
        label: 'Nitrous',
        style: { ...base, right: '26px', bottom: '122px', width: '72px', height: '72px' },
        onPress: () => { this.input.touch.boost = true; },
        onRelease: () => { this.input.touch.boost = false; }
      });
    }

    addButton({
      icon: 'flag',
      label: 'Start the race',
      style: { ...base, left: '14px', top: '58px', width: '52px', height: '52px' },
      onPress: () => this.startChapterRace()
    });

    addButton({
      icon: 'wrench',
      label: 'Garage',
      style: { ...base, left: '76px', top: '58px', width: '52px', height: '52px' },
      onPress: () => this.openGarage()
    });

    addButton({
      icon: 'radio',
      label: 'Radio station',
      style: { ...base, left: '138px', top: '58px', width: '52px', height: '52px' },
      onPress: () => this.cycleRadio()
    });

    addButton({
      icon: 'map',
      label: 'Map of the city',
      style: { ...base, left: '200px', top: '58px', width: '52px', height: '52px' },
      onPress: () => this.openMap()
    });

    addButton({
      icon: 'camera',
      label: 'Photo mode',
      style: { ...base, left: '262px', top: '58px', width: '52px', height: '52px' },
      onPress: () => this.startPhoto()
    });

    // The crew, out of the shop or back home again.
    this.crewButton = addButton({
      icon: 'users',
      label: 'Crew',
      style: { ...base, left: '138px', top: '118px', width: '52px', height: '52px' },
      onPress: () => this.toggleCrew()
    });

    // The horn, and a flash of the headlights at whoever is in front.
    addButton({
      icon: 'megaphone',
      label: 'Horn',
      style: { ...base, left: '200px', top: '118px', width: '52px', height: '52px' },
      onPress: () => this.soundHorn()
    });

    addButton({
      icon: 'lightbulb',
      label: 'Flash the headlights',
      style: { ...base, left: '262px', top: '118px', width: '52px', height: '52px' },
      onPress: () => this.flashLights()
    });

    // The view the player drives from, cycled round.
    addButton({
      icon: 'video',
      label: 'Camera view',
      style: { ...base, left: '14px', top: '178px', width: '52px', height: '52px' },
      onPress: () => this.cycleView()
    });

    // The shots kept out of photo mode.
    addButton({
      icon: 'images',
      label: 'Album of shots',
      style: { ...base, left: '76px', top: '178px', width: '52px', height: '52px' },
      onPress: () => this.openAlbum()
    });

    // The mechanic, called out to a car too bent to be driven to the shop.
    this.vanMode = '';
    this.vanIcon = '';
    this.vanButton = addButton({
      icon: 'truck',
      label: 'Call the mechanic',
      style: { ...base, left: '138px', top: '178px', width: '52px', height: '52px' },
      onPress: () => this.vanPress()
    });
    this.vanButton.style.display = 'none';

    this.vanEl = addText('', {
      left: '138px', top: '234px', width: '52px', textAlign: 'center',
      fontSize: '9px', letterSpacing: '0.6px', color: 'rgba(255, 232, 184, 0.62)'
    });
    this.vanEl.style.display = 'none';

    // The can in the boot: a light that tips it into a tank that has run dry.
    this.canShown = false;
    this.canButton = addButton({
      icon: 'fuel',
      label: 'Tip the can in',
      style: { ...base, left: '200px', top: '178px', width: '52px', height: '52px' },
      onPress: () => this.tipCan()
    });
    this.canButton.style.display = 'none';

    // The tow truck: a light that calls it out to a tank that has run dry,
    // with what the tow comes to under it.
    this.towShown = false;
    this.towButton = addButton({
      icon: 'truck',
      label: 'Call a tow truck',
      style: { ...base, left: '262px', top: '178px', width: '52px', height: '52px' },
      onPress: () => this.towPress()
    });
    this.towButton.style.display = 'none';

    this.towEl = addText('', {
      left: '262px', top: '234px', width: '52px', textAlign: 'center',
      fontSize: '9px', letterSpacing: '0.6px', color: 'rgba(255, 232, 184, 0.62)'
    });
    this.towEl.style.display = 'none';

    // The bracket at the strip: a light that enters it from the line, with every
    // rung of the ladder taken and the bracket not on.
    this.bracketShown = false;
    this.bracketButton = addButton({
      icon: 'flag',
      label: 'Enter the bracket',
      style: { ...base, left: '14px', top: '238px', width: '52px', height: '52px' },
      onPress: () => this.bracketPress()
    });
    this.bracketButton.style.display = 'none';

    // The dial-in class: a light at the line that names one of three numbers,
    // with the number it is run to under it.
    this.dialShown = false;
    this.dialButton = addButton({
      icon: 'timer',
      label: 'The dial-in class',
      style: { ...base, left: '76px', top: '238px', width: '52px', height: '52px' },
      onPress: () => this.dialPress()
    });
    this.dialButton.style.display = 'none';

    this.dialEl = addText('', {
      left: '76px', top: '294px', width: '52px', textAlign: 'center',
      fontSize: '9px', letterSpacing: '0.6px', color: 'rgba(255, 232, 184, 0.62)'
    });
    this.dialEl.style.display = 'none';

    // The match race: a light at the line that names one of three small
    // stakes, and a light beside it that starts the match with it on.
    this.matchShown = false;
    this.matchButton = addButton({
      icon: 'swords',
      label: 'The match race',
      style: { ...base, left: '138px', top: '238px', width: '52px', height: '52px' },
      onPress: () => this.matchPress()
    });
    this.matchButton.style.display = 'none';

    this.matchEl = addText('', {
      left: '138px', top: '294px', width: '52px', textAlign: 'center',
      fontSize: '9px', letterSpacing: '0.6px', color: 'rgba(255, 232, 184, 0.62)'
    });
    this.matchEl.style.display = 'none';

    this.matchLineShown = false;
    this.matchLineButton = addButton({
      icon: 'play',
      label: 'Start the match',
      style: { ...base, left: '200px', top: '238px', width: '52px', height: '52px' },
      onPress: () => this.matchStartPress()
    });
    this.matchLineButton.style.display = 'none';

    // The side bet on the next pass at the strip: a light at the line that
    // names one of three small stakes, with what is on it under it.
    this.betShown = false;
    this.betStake = 0;
    this.betClock = 0;

    this.betButton = addButton({
      icon: 'dices',
      label: 'A side bet on the pass',
      style: { ...base, left: '262px', top: '238px', width: '52px', height: '52px' },
      onPress: () => this.betPress()
    });
    this.betButton.style.display = 'none';

    // The one-set night: one set of tyres for the whole night, once a week.
    this.oneSetShown = false;
    this.oneSetButton = addButton({
      icon: 'moon',
      label: 'One-set night',
      style: { ...base, left: '324px', top: '58px', width: '52px', height: '52px' },
      onPress: () => this.oneSetPress()
    });
    this.oneSetButton.style.display = 'none';

    // The sealed engine night: a light at the line that seals the engines for
    // the whole night, so nothing is fitted to the car and the dyno numbers
    // stand as the shop last left them.
    this.sealedShown = false;
    this.sealedButton = addButton({
      icon: 'lock',
      label: 'Sealed engine night',
      style: { ...base, left: '14px', top: '118px', width: '52px', height: '52px' },
      onPress: () => this.sealedPress()
    });
    this.sealedButton.style.display = 'none';

    // The tree at the strip: a light at the line that switches it from the
    // sportsman tree to a pro tree and back, with the one it is on under it.
    this.proTree = false;
    this.proShown = false;
    this.proButton = addButton({
      icon: 'rotate-ccw',
      label: 'The tree',
      style: { ...base, left: '324px', top: '118px', width: '52px', height: '52px' },
      onPress: () => this.proPress()
    });
    this.proButton.style.display = 'none';

    this.proEl = addText('', {
      left: '324px', top: '174px', width: '52px', textAlign: 'center',
      fontSize: '9px', letterSpacing: '0.6px', color: 'rgba(255, 232, 184, 0.62)'
    });
    this.proEl.style.display = 'none';

    this.betEl = addText('', {
      left: '262px', top: '294px', width: '52px', textAlign: 'center',
      fontSize: '9px', letterSpacing: '0.6px', color: 'rgba(255, 232, 184, 0.62)'
    });
    this.betEl.style.display = 'none';

    // The ride with the ghost of the best quarter mile: a light on the line at
    // the strip, with the clock of the ghost run read across the bottom as it
    // goes down the strip.
    this.rideShown = false;
    this.rideButton = addButton({
      icon: 'eye',
      label: 'Ride with the ghost',
      style: { ...base, left: '76px', top: '118px', width: '52px', height: '52px' },
      onPress: () => this.ridePress()
    });
    this.rideButton.style.display = 'none';

    this.rideEl = addText('', {
      bottom: '290px', left: '0', right: '0', textAlign: 'center', fontSize: '13px',
      letterSpacing: '2px', textTransform: 'uppercase', color: '#7fd8ff',
      textShadow: '0 2px 10px rgba(0, 0, 0, 0.85)'
    });
    this.rideEl.style.display = 'none';
  }

  // ---- photo mode ---------------------------------------------------------

  /// Freeze the city, take every readout off the screen, and let the camera be
  /// dragged round the car.
  startPhoto() {
    if (this.mode !== 'roam' || this.photoControls) return;

    this.freezeFrom = 'roam';
    this.mode = 'photo';

    // Behind the car and a little to the side, looking at it.
    this.photoYaw = this.player.heading + Math.PI * 0.8;
    this.photoPitch = 0.38;
    this.placePhotoCamera();

    const camera = this.game.camera;
    camera.fov = 55;
    camera.updateProjectionMatrix();

    this.hideReadouts();
    this.photoControls = showPhotoControls({
      onShot: () => this.takePhoto(),
      onExit: () => this.stopPhoto()
    });

    this.attachPhotoDrag();
    haptic('tick');
  }

  stopPhoto() {
    if (this.mode !== 'photo') return;

    this.detachPhotoDrag();

    if (this.photoControls) {
      this.photoControls.close();
      this.photoControls = null;
    }

    this.showReadouts();

    this.mode = 'roam';
    this.snapCamera();
    this.refreshChips();
  }

  /// Every readout goes, and only what is put back afterwards comes back.
  hideReadouts() {
    const hud = document.getElementById('hud');
    this.hiddenReadouts = [];

    for (const child of Array.from(hud.children)) {
      if (child.style.display === 'none') continue;
      this.hiddenReadouts.push(child);
      child.style.display = 'none';
    }
  }

  showReadouts() {
    for (const child of this.hiddenReadouts ?? []) child.style.display = '';
    this.hiddenReadouts = [];
  }

  placePhotoCamera() {
    const car = this.player;
    const distance = 6 + (1.25 - this.photoPitch) * 10;
    const reach = Math.cos(this.photoPitch) * distance;

    const x = car.position.x + Math.sin(this.photoYaw) * reach;
    const z = car.position.z + Math.cos(this.photoYaw) * reach;
    const y = 0.9 + Math.sin(this.photoPitch) * distance;

    const camera = this.game.camera;
    camera.position.set(x, y, z);
    camera.lookAt(car.position.x, 1.1, car.position.z);
  }

  attachPhotoDrag() {
    const canvas = this.game.renderer.domElement;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    this.onPhotoDown = (event) => {
      dragging = true;
      lastX = event.clientX;
      lastY = event.clientY;
    };

    this.onPhotoMove = (event) => {
      if (!dragging) return;

      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;

      this.photoYaw -= dx * 0.006;
      this.photoPitch = Math.max(0.06, Math.min(1.25, this.photoPitch + dy * 0.004));
      this.placePhotoCamera();
    };

    this.onPhotoUp = () => {
      dragging = false;
    };

    canvas.addEventListener('pointerdown', this.onPhotoDown);
    window.addEventListener('pointermove', this.onPhotoMove);
    window.addEventListener('pointerup', this.onPhotoUp);
    window.addEventListener('pointercancel', this.onPhotoUp);
  }

  detachPhotoDrag() {
    if (!this.onPhotoDown) return;

    const canvas = this.game.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.onPhotoDown);
    window.removeEventListener('pointermove', this.onPhotoMove);
    window.removeEventListener('pointerup', this.onPhotoUp);
    window.removeEventListener('pointercancel', this.onPhotoUp);
  }

  /// The shot has to be drawn and read in the same frame, because the canvas
  /// does not keep its buffer between frames.
  takePhoto() {
    this.game.renderer.render(this.root, this.game.camera);

    let url;
    try {
      url = this.game.renderer.domElement.toDataURL('image/png');
    } catch (error) {
      return;
    }

    const link = document.createElement('a');
    link.href = url;
    link.download = 'buzz-motor-sport.png';
    document.body.appendChild(link);
    link.click();
    link.remove();

    // The shot is kept in the album as well, with where it was taken, and a
    // spot worth looking at pays the shop a little for the wall.
    const image = shrinkShot(this.game.renderer.domElement);
    const place = this.photoPlace();

    if (image) {
      progress.addShot({
        image,
        car: progress.activeCar(this.state).name,
        place: place.name,
        cash: place.worth,
        at: Date.now()
      });

      // The wall of the shop hangs it straight away.
      this.photoWall.refresh();
    }

    if (place.worth > 0) {
      this.state.cash += place.worth;
      progress.saveProgress(this.state);
      this.refreshChips();
    }

    if (this.photoControls) this.photoControls.saved();
    haptic('cash');
  }

  /// Where the car is standing for a photo, and whether it is a spot the shop
  /// pays for: the shop, the drift lot, the yard and the strip are.
  photoPlace() {
    const x = this.player.position.x;
    const z = this.player.position.z;

    const spots = [
      { name: 'The shop', x: SHOP.x, z: SHOP.front + SHOP.frontDepth / 2, near: 34 },
      { name: 'The drift lot', x: DRIFT_LOT.x, z: DRIFT_LOT.z, near: 26 },
      { name: 'The police yard', x: IMPOUND.x, z: IMPOUND.z, near: 26 },
      { name: 'Harbor Gateway', x: 0, z: -60, near: 60 }
    ];

    for (const spot of spots) {
      if (Math.hypot(x - spot.x, z - spot.z) <= spot.near) {
        return { name: spot.name, worth: 250 };
      }
    }

    let best = 'Compton';
    let bestDistance = Infinity;

    for (const route of Object.values(ROUTES)) {
      const gate = route.points[0];
      const distance = Math.hypot(x - gate[0], z - gate[1]);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = route.name;
      }
    }

    return { name: best, worth: 0 };
  }

  /// The map of the city: the routes on it are jumps to their start lines.
  openMap() {
    if (this.mode !== 'roam' || this.mapPanel) return;

    this.freezeFrom = 'roam';
    this.mode = 'map';

    this.mapPanel = showMap({
      state: this.state,
      player: this.player,
      onJump: (route) => this.jumpToRoute(route),
      onClose: () => this.closeMap()
    });
  }

  closeMap() {
    if (!this.mapPanel) return;
    this.mapPanel.close();
    this.mapPanel = null;
    this.mode = 'roam';
    this.setObjective();
  }

  jumpToRoute(route) {
    const start = route.points[0];
    const next = route.points[1];
    const heading = Math.atan2(next[0] - start[0], next[1] - start[1]);

    this.closeMap();
    this.player.reset(start[0], start[1], heading);
    this.crew.regroup();
    this.snapCamera();
    this.flash(route.name);
    haptic('checkpoint');
  }

  /// Off, then each station in turn. The name stays on the HUD so the player
  /// knows what is playing without a menu.
  cycleRadio() {
    const name = this.audio.cycleStation();
    this.radioEl.textContent = name ?? 'Radio off';
    haptic('tick');
  }

  /// The crew out of the forecourt, or home again under the door.
  toggleCrew() {
    if (this.mode !== 'roam') return;

    const riding = this.crew.toggle();
    this.forecourt.setOpen(riding);
    this.setCrewButton(riding);
    this.flash(riding ? 'Crew riding' : 'Crew home');
    haptic('tick');
  }

  /// The horn, out over the engine: the cars around the player pull over.
  soundHorn() {
    if (this.mode !== 'roam') return;

    this.audio.horn();
    this.traffic.honk(this.player);
  }

  /// The PA horn on the tower at the strip: a voice over the strip as the tree
  /// drops, as a run comes through the line and as the next rival is called up.
  /// It says nothing while a card is up over the strip.
  paCall(what, near) {
    if (!this.audio || this.mode !== 'roam') return;

    const seconds = what === 'victory' ? 0.95
      : what === 'run' ? 0.72 : what === 'next' ? 0.55 : 0.4;

    this.audio.pa(near, seconds);
  }

  /// A flash of the headlights: the nearest cruiser looks, and looking is heat.
  flashLights() {
    if (this.mode !== 'roam') return;

    this.player.flashLights();
    this.police.flash();
    this.police.addHeat(0.12);
  }

  /// The night market on Crenshaw: what the stalls have on the night.
  openNightMarket() {
    if (this.mode !== 'roam' || this.marketPanel) return;

    this.freezeFrom = 'roam';
    this.mode = 'market';

    this.marketPanel = showNightMarket({
      state: this.state,
      onBuy: () => this.boughtAtMarket(),
      onClose: () => this.closeNightMarket()
    });
  }

  /// A part off a stall is bolted straight onto the car in the garage.
  boughtAtMarket() {
    this.player.applyStats(progress.carStats(this.state, this.state.active));
    this.refreshChips();
  }

  closeNightMarket() {
    if (!this.marketPanel) return;

    this.marketPanel.close();
    this.marketPanel = null;
    this.mode = 'roam';
    this.setObjective();
  }

  /// The mechanic in his van: he is called out to a car too bent to be driven
  /// to the shop, and paid once he pulls up beside it.
  updateVanButton() {
    const fee = progress.vanFee(this.state, this.state.active);
    const wrecked = progress.damageFor(this.state, this.state.active) > 0.75;

    let mode = '';
    if (this.mode === 'roam' && this.van.ready) {
      mode = 'pay';
    } else if (this.mode === 'roam' && this.van.phase === 'home' && wrecked
        && Math.abs(this.player.speed) < 1.5) {
      mode = 'call';
    }

    if (!mode) {
      if (this.vanMode) {
        this.vanMode = '';
        this.vanButton.style.display = 'none';
        this.vanEl.style.display = 'none';
      }
      return;
    }

    // The truck calls him out, the wrench is what is owed when he is here.
    const icon = mode === 'call' ? 'truck' : 'wrench';

    this.vanButton.style.display = '';
    this.vanEl.style.display = '';

    if (mode !== this.vanMode || icon !== this.vanIcon) {
      this.vanMode = mode;
      this.vanIcon = icon;
      this.vanButton.style.backgroundImage = `var(--icon-${icon})`;
      this.vanButton.setAttribute('aria-label',
        mode === 'call' ? 'Call the mechanic' : 'Pay the mechanic');
    }

    const text = mode === 'call' ? 'Call' : `$${fee.toLocaleString('en-US')}`;
    if (this.vanEl.textContent !== text) this.vanEl.textContent = text;

    this.vanEl.style.color = mode === 'pay' && this.state.cash < fee
      ? '#ff8a8a'
      : mode === 'pay' ? '#ffd479' : 'rgba(255, 232, 184, 0.62)';
  }

  /// Calling him out, and paying the fee for the panels once he is here.
  vanPress() {
    if (this.vanMode === 'call') {
      this.van.call(this.player);
      this.flash('The mechanic is coming');
      haptic('tick');
      return;
    }

    if (this.vanMode !== 'pay') return;

    const fee = progress.vanRepair(this.state, this.state.active);
    if (fee <= 0) {
      this.flash('Not enough cash for the mechanic');
      haptic('impact');
      return;
    }

    this.player.applyStats(progress.carStats(this.state, this.state.active));
    this.player.setDamage(0);
    this.van.sendHome();
    this.refreshChips();
    this.flash(`Panels straight · −$${fee.toLocaleString('en-US')}`);
    haptic('cash');
  }

  /// A jump off the harbor ramp: a clean landing on all four wheels at speed
  /// pays for it, and one that comes down on the nose bends the panels.
  jumpResult({ metres, clean, beaten }) {
    if (beaten) progress.setJumpBest(this.state, metres);

    if (!clean) {
      this.applyDamage(0.18);
      this.flash(`Nose first · ${metres} m`);
      haptic('crash');
      return;
    }

    const cash = this.ramp.payout(metres);
    this.state.cash += cash;
    progress.recordMoney(this.state, 'races', cash);
    progress.saveProgress(this.state);
    this.refreshChips();

    this.audio.cheer();
    this.flash(`Clean landing · ${metres} m · +$${cash.toLocaleString('en-US')}`);
    haptic('victory');
  }

  /// The car stopped short of the dock and went in the water: the dockside
  /// fishes it out and puts it back on the road.
  jumpFished() {
    this.audio.crack();
    this.snapCamera();
    this.flash('Fished out of the harbor');
    haptic('impact');
  }

  /// The slalom is taken from the line: the clock is running over the cones.
  slalomStarted() {
    this.flash('Slalom · go');
    haptic('checkpoint');
  }

  /// The last cone is behind the car: the run is written against the best ever
  /// run of them.
  slalomFinished({ time, beaten }) {
    if (beaten) progress.setSlalomBest(this.state, time);

    this.flash(beaten
      ? `Slalom · record ${time.toFixed(1)}s`
      : `Slalom · ${time.toFixed(1)}s`);
    haptic(beaten ? 'victory' : 'cash');
  }

  /// The clock over the cones while a run is going, and the start offered at
  /// the line where the run begins.
  updateSlalomReadout() {
    const run = this.slalom;

    let text = '';
    if (run.state === 'run') {
      text = `Slalom ${run.time.toFixed(1)}s · ${run.next}/${run.total}`;
    } else if (run.near) {
      text = run.best > 0
        ? `Slalom · best ${run.best.toFixed(1)}s`
        : 'Slalom · stop on the line';
    }

    if (this.slalomEl.textContent !== text) this.slalomEl.textContent = text;
  }

  /// The clock over the mile down Harbor Gateway, running from the line at the
  /// strip to the line again a lap of the harbor later.
  updateMileReadout() {
    const text = this.mile.busy ? `Mile · ${this.mile.time.toFixed(2)}s` : '';
    if (this.mileEl.textContent !== text) this.mileEl.textContent = text;
  }

  /// The mile is settled back at the line at the strip: the run is kept against
  /// the best mile, and the board past the finish line reads it and the gap the
  /// car had on the ghost at each corner of the lap.
  mileFinished({ time, path, corners }) {
    const beaten = progress.setMileBest(this.state, time, { path, corners });

    // The quickest mile is replayed from its own line.
    if (beaten) this.mileGhost.setPath(path);

    this.drag.drawBoard();

    // The photographer at the finish line shoots the new best mile.
    if (beaten) this.stripShot('the mile', time);

    this.flash(beaten
      ? `Mile · record ${time.toFixed(2)}s`
      : `Mile · ${time.toFixed(2)}s`);
    haptic(beaten ? 'victory' : 'checkpoint');
  }

  /// The photographer at the finish line of the strip shoots a good run: his
  /// flash goes as the board reads it, and the shot is kept in the album with
  /// the strip, the run it came off and the clock it ran.
  stripShot(run, time) {
    this.drag.flashPhotographer();

    // The shot has to be drawn and read in the same frame, because the canvas
    // does not keep its buffer between frames.
    this.game.renderer.render(this.root, this.game.camera);

    const image = shrinkShot(this.game.renderer.domElement);
    if (!image) return;

    progress.addShot({
      image,
      car: progress.activeCar(this.state).name,
      place: `Harbor Gateway · ${run} · ${time.toFixed(2)}s`,
      cash: 0,
      at: Date.now()
    });

    // The wall of the shop hangs it straight away.
    this.photoWall.refresh();
  }

  /// The car is stood in the victory lane after a won run: the photographer
  /// shoots it there, and the shot is kept in the album with the run's clock.
  laneShot(time) {
    if (this.mode !== 'roam') return;
    if (typeof time !== 'number' || time <= 0) return;

    this.stripShot('victory lane', time);
  }

  /// A rear tyre has let go on a hard pass: it goes with a thud, and the car is
  /// pulled to one side and slowed down the shut-down road.
  tyreBlew() {
    this.shake = Math.max(this.shake, 0.6);
    this.flash('Rear tyre gone · fresh set needed');
    haptic('crash');
  }

  /// A set is fitted at the tyre trailer on the strip: what it comes to is paid
  /// out of the cash, and the car goes back out on its rubber. The set on a
  /// budget is the part-worn one the trailer also sells: it goes on where the
  /// cash does not reach a fresh set and the rubber on the car is already worn
  /// down past it, so it is scrubbed and it lets go sooner than a fresh one.
  stripTyres(price, partPrice, partTread) {
    if (this.mode !== 'roam') return;

    // The one-set night runs on the set it started with: nothing fresh is fitted
    // at the trailer until the night is over.
    if (progress.oneSetNight(this.state).open) {
      this.flash('One-set night · no fresh sets');
      return;
    }

    // A fresh set where the cash goes the whole way, and the part-worn one where
    // it does not and the rubber on the car is already down past it.
    const scrubbed = this.player.tyres < partTread;
    const worn = this.state.cash < price && scrubbed && this.state.cash >= partPrice;

    if (!worn && this.state.cash < price) {
      this.flash('Tyres · not enough cash');
      return;
    }

    const cost = worn ? partPrice : price;

    this.player.setTyres(worn ? partTread : 1);

    // A spare set goes into the boot with it, one at a time, until a tyre of it
    // lets go on a pass.
    if (!this.player.spare) {
      this.player.spare = true;
      progress.setSpare(this.state, progress.activeCar(this.state).id, true);
    }

    this.state.cash -= cost;
    progress.recordMoney(this.state, 'parts', cost);
    progress.saveProgress(this.state);
    this.refreshChips();

    this.flash(worn
      ? `Part-worn tyres · −$${cost.toLocaleString('en-US')}`
      : `Fresh tyres · −$${cost.toLocaleString('en-US')}`);
    haptic('cash');
  }

  /// A spare set has been put on a tyre that let go where the car was stood: the
  /// boot is empty again until another is bought at the pumps or the trailer.
  spareFitted() {
    this.player.spare = false;
    progress.setSpare(this.state, progress.activeCar(this.state).id, false);

    this.flash('Spare fitted');
    haptic('checkpoint');
  }

  /// The blankets are on the rear set, holding the heat in the tyres between
  /// runs, or they have been pulled off them again and the set cools.
  blanketsFitted(on) {
    this.flash(on ? 'Blankets on · heat held in' : 'Blankets off · cooling');
    haptic('tick');
  }

  /// A hot set left under the blankets has boiled: the tyres are cooked, and the
  /// pass it is taken out on is marked down for them.
  tyresBoiled() {
    this.flash('Tyres boiled under the blankets');
    haptic('crash');
  }

  /// A set read too hot on the pyrometer after a long burnout is cooked: the
  /// pass it is taken out on is marked down before anything else is tried.
  tyresCooked(temp) {
    this.flash(`Pyrometer ${temp}°C · the set is cooked`);
    haptic('crash');
  }

  /// The gas station on the strip: pulling onto the apron and stopping opens
  /// the pumps.
  openFuel() {
    if (this.mode !== 'roam' || this.fuelPanel) return;

    this.freezeFrom = 'roam';
    this.mode = 'fuel';

    this.fuelPanel = showFuelCard({
      state: this.state,
      getFuel: () => this.player.fuel,
      getTyres: () => this.player.tyres,
      getCan: () => this.player.can,
      getSpare: () => this.player.spare,
      wet: this.surface.wet ?? 0,
      onBuy: (kind, price) => this.boughtFuel(kind, price),
      onClose: () => this.closeFuel()
    });
  }

  closeFuel() {
    if (!this.fuelPanel) return;

    this.fuelPanel.close();
    this.fuelPanel = null;
    this.mode = 'roam';
    this.setObjective();
  }

  /// A fill, or a fresh set of tyres, is put on the car where it stands at the
  /// pumps.
  boughtFuel(kind, price) {
    if (kind === 'can') {
      this.player.setCan('full');
      this.flash(`Jerry can · −$${price.toLocaleString('en-US')}`);
      this.refreshChips();
      haptic('cash');
      return;
    }

    if (kind === 'spare') {
      this.player.spare = true;
      progress.setSpare(this.state, progress.activeCar(this.state).id, true);
      this.flash(`Spare set · −$${price.toLocaleString('en-US')}`);
      this.refreshChips();
      haptic('cash');
      return;
    }

    if (kind === 'race') {
      // A tank of 100 octane is in it for one pass: the motor pulls harder off
      // the line and gives a little more at the top end, and it burns through
      // faster down the stretch.
      this.player.setFuel(1);
      this.player.raceFuel = true;

      this.flash(`Race fuel · ${progress.RACE_OCTANE} octane · −$${price.toLocaleString('en-US')}`);
      this.refreshChips();
      haptic('cash');
      return;
    }

    if (kind === 'fill') {
      this.player.setFuel(1);

      // The bottle is filled with it as well, so a pass on the nitrous can be
      // made off the line again.
      this.player.nitro = 1;

      // An empty can goes back in the boot full, swapped with the tank.
      if (this.player.can === 'empty') this.player.setCan('full');

      this.flash(`Tank full · −$${price.toLocaleString('en-US')}`);
    } else {
      this.player.setTyres(1);
      this.flash(`Fresh tyres · −$${price.toLocaleString('en-US')}`);
    }

    this.refreshChips();
    haptic('cash');
  }

  /// The light in the HUD tips the can into a tank that has run dry: a quarter
  /// of a tank, which is enough to get the car to the pumps.
  tipCan() {
    if (this.player.can !== 'full' || this.player.fuel > 0.004) return;

    this.player.setCan('empty');
    this.player.setFuel(0.25);

    this.flash('Can tipped in · quarter tank');
    haptic('cash');
  }

  /// The can light is up only while a full can is in the boot and the tank has
  /// run dry.
  updateCanButton() {
    const driving = this.mode === 'roam' || this.mode === 'race'
      || this.mode === 'countdown';

    const shown = driving
      && this.player.can === 'full'
      && this.player.fuel <= 0.004;

    if (shown === this.canShown) return;

    this.canShown = shown;
    this.canButton.style.display = shown ? '' : 'none';
  }

  /// The tow truck: a tank that has run dry in the city is called in on, and
  /// the truck drags the car onto the forecourt at the pumps. The light is up
  /// with what the tow comes to only while there is no truck out already.
  updateTowButton() {
    const dry = this.player.fuel <= 0.004;

    // A car already stood at the pumps has nothing left for a tow to do.
    const shown = this.mode === 'roam' && dry && this.tow.home
      && !this.gas.inside(this.player);

    if (shown !== this.towShown) {
      this.towShown = shown;
      this.towButton.style.display = shown ? '' : 'none';
      this.towEl.style.display = shown ? '' : 'none';
    }

    if (!shown) return;

    const fee = progress.towFee(this.surface.wet ?? 0);
    const text = `$${fee.toLocaleString('en-US')}`;
    if (this.towEl.textContent !== text) this.towEl.textContent = text;

    this.towEl.style.color = this.state.cash < fee
      ? '#ff8a8a'
      : 'rgba(255, 232, 184, 0.62)';
  }

  /// The two-step on the line at the strip: the revs come up on the brake and
  /// sit on the chip the crew chief called for, read off the strip and lit gold
  /// on his number.
  updateTacho() {
    const shown = this.drag.onLine;

    if (shown !== this.tachoShown) {
      this.tachoShown = shown;
      this.tachoWrap.style.display = shown ? '' : 'none';

      // The crew chief calls the revs in from the line as the car stages.
      if (shown) {
        this.chatter.say(`Let it off at ${Math.round(this.drag.chiefRevs * 100)} `
          + 'on the two-step, and be on that number on the green.', 'Chief');
      }
    }

    if (!shown) return;

    const revs = this.drag.twoStep;
    this.tachoFill.style.width = `${Math.round(revs * 100)}%`;

    // The revs sit on the number he called, or on the chip above it.
    const chip = revs >= 0.995;
    const number = !chip && this.drag.onChiefNumber;
    const label = chip ? 'On the chip' : number ? 'On the number' : 'Two-step';

    if (label === this.tachoLabel.textContent) return;

    this.tachoOnChip = chip;
    this.tachoLabel.textContent = label;
    this.tachoLabel.style.color = chip || number
      ? '#ffd479'
      : 'rgba(255, 232, 184, 0.62)';
    this.tachoFill.style.background = chip
      ? 'linear-gradient(90deg, #ffd479, #ffc23d)'
      : number
        ? 'linear-gradient(90deg, #7df2ff, #ffd479)'
        : 'linear-gradient(90deg, #7df2ff, #ffc23d)';
  }

  /// The bracket is entered from the line, with every rung of the ladder taken
  /// and the bracket not on.
  updateBracketButton() {
    const shown = this.mode === 'roam' && this.drag.atLine
      && !progress.ladderInfo(this.state).rung
      && !progress.bracketInfo(this.state).on;

    if (shown === this.bracketShown) return;

    this.bracketShown = shown;
    this.bracketButton.style.display = shown ? '' : 'none';
  }

  /// The one-set night is offered at the line once a week, and stays up while it
  /// is on so it can be ended there and paid.
  updateOneSetButton() {
    const night = progress.oneSetNight(this.state);
    const shown = this.mode === 'roam' && this.drag.atLine && !night.done;

    if (shown === this.oneSetShown) return;

    this.oneSetShown = shown;
    this.oneSetButton.style.display = shown ? '' : 'none';
  }

  /// The one-set night is started from the line, or ended there and paid on the
  /// runs it made before it went.
  oneSetPress() {
    if (!this.oneSetShown) return;

    const night = progress.oneSetNight(this.state);

    if (night.open) {
      this.oneSetEnd();
      return;
    }

    if (!progress.startOneSet(this.state)) return;

    // One set for the whole night: the set on the car is the night's set, so a
    // part-worn one off the trailer is read off the rubber as much as off the
    // clock, and the night ends the sooner for it.
    const tread = this.player.tyres <= PART_WORN.tread ? this.player.tyres : 1;
    this.player.setTyres(tread);

    this.flash(tread < 1
      ? `One-set night · ${Math.round(tread * 100)}% set`
      : 'One-set night · one set for the night');
    haptic('tick');
  }

  /// The set has let go, or the night has been ended from the line: it pays the
  /// purse it made on the runs before it went.
  oneSetEnd() {
    const purse = progress.endOneSet(this.state);
    this.oneSetButton.style.display = 'none';
    this.oneSetShown = false;
    if (purse <= 0) return;

    this.state.cash += purse;
    progress.recordMoney(this.state, 'races', purse);
    progress.saveProgress(this.state);
    this.refreshChips();

    this.flash(`Set gone · +$${purse.toLocaleString('en-US')}`);
    haptic('victory');
  }

  /// The sealed engine night is offered at the line once a week, and stays up
  /// while it is on so it can be ended there.
  updateSealedButton() {
    const night = progress.sealedNight(this.state);
    const shown = this.mode === 'roam' && this.drag.atLine && !night.done;

    if (shown === this.sealedShown) return;

    this.sealedShown = shown;
    this.sealedButton.style.display = shown ? '' : 'none';
  }

  /// The engines of the city are sealed for the night from the line, or the
  /// night is ended there so a part can be fitted to the car again.
  sealedPress() {
    if (!this.sealedShown) return;

    if (progress.sealedNight(this.state).on) {
      this.sealedEnd();
      return;
    }

    if (!progress.startSealed(this.state)) return;

    // The board beside the tree says the engines are sealed for the night.
    this.drag.drawLadder();

    this.flash('Engines sealed · nothing fitted tonight');
    haptic('tick');
  }

  /// The night is over: a part can be fitted to the car again, and the board
  /// beside the tree goes back to the ladder.
  sealedEnd() {
    if (!progress.endSealed(this.state)) return;

    this.sealedButton.style.display = 'none';
    this.sealedShown = false;
    this.drag.drawLadder();

    this.flash('Engines unsealed · parts can be fitted');
    haptic('checkpoint');
  }

  /// The tree at the strip is switched at the line, and stays up while the car
  /// is there so it can be switched again.
  updateProButton() {
    const shown = this.mode === 'roam' && this.drag.atLine;

    if (shown !== this.proShown) {
      this.proShown = shown;
      this.proButton.style.display = shown ? '' : 'none';
      this.proEl.style.display = shown ? '' : 'none';
    }

    if (!shown) return;

    const label = this.proTree ? 'Pro tree' : 'Sportsman';
    if (this.proEl.textContent !== label) this.proEl.textContent = label;
  }

  /// The tree is switched from the line: in a pro tree all three ambers drop
  /// together and the green comes a moment later, so the launch is read off the
  /// green alone and there is no countdown to follow.
  proPress() {
    if (!this.proShown) return;

    this.proTree = !this.proTree;

    this.flash(this.proTree
      ? 'Pro tree · all three ambers together'
      : 'Sportsman tree · the ambers count down');
    haptic('tick');
    this.updateProButton();
  }

  /// Entering the bracket from the line: the first round is lined up.
  bracketPress() {
    if (!this.bracketShown) return;

    progress.enterBracket(this.state);
    this.drag.startBracket();
    this.flash('Bracket · the first round');
    haptic('tick');
  }

  /// The dial-in class is named from the line, with the bracket not on.
  updateDialButton() {
    const shown = this.mode === 'roam' && this.drag.atLine
      && !progress.bracketInfo(this.state).on;

    if (shown !== this.dialShown) {
      this.dialShown = shown;
      this.dialButton.style.display = shown ? '' : 'none';
      this.dialEl.style.display = shown ? '' : 'none';
    }

    if (!shown) return;

    const info = progress.dialInInfo(this.state);
    const text = info.on ? info.time.toFixed(2) : 'Off';
    if (this.dialEl.textContent !== text) this.dialEl.textContent = text;

    this.dialEl.style.color = info.on ? '#ffd479' : 'rgba(255, 232, 184, 0.62)';
  }

  /// The light names the next of the three numbers, and puts it off again.
  dialPress() {
    if (!this.dialShown) return;

    const chosen = progress.cycleDialIn(this.state);
    this.updateDialButton();

    // The board beside the tree reads the class again.
    this.drag.drawLadder();

    if (chosen > 0) {
      this.flash(`Dial-in · ${progress.dialInTime(this.state).toFixed(2)}s`);
    } else {
      this.flash('Dial-in off');
    }

    haptic('tick');
  }

  /// The match race: a light at the line that names one of the three small
  /// stakes, and a light beside it that starts the match with it on.
  updateMatchButtons() {
    const atLine = this.mode === 'roam' && this.drag.atLine;
    const info = progress.matchInfo(this.state);
    const shown = atLine && !!info.rival;

    if (shown !== this.matchShown) {
      this.matchShown = shown;
      this.matchButton.style.display = shown ? '' : 'none';
      this.matchEl.style.display = shown ? '' : 'none';
    }

    if (!shown) {
      if (this.matchLineShown) {
        this.matchLineShown = false;
        this.matchLineButton.style.display = 'none';
      }
      return;
    }

    const text = info.on ? `$${info.stake.toLocaleString('en-US')}` : 'Off';
    if (this.matchEl.textContent !== text) this.matchEl.textContent = text;

    this.matchEl.style.color = info.on ? '#ffd479' : 'rgba(255, 232, 184, 0.62)';

    const start = info.on && !this.drag.busy;
    if (start !== this.matchLineShown) {
      this.matchLineShown = start;
      this.matchLineButton.style.display = start ? '' : 'none';
    }
  }

  /// The side bet at the strip: a light at the line that names one of the three
  /// small stakes, shown while the car is stood on the line in free roam.
  /// Nothing is staked on a night the strip is closed, so a bet goes with the
  /// city when the player leaves it.
  updateBetButton() {
    if (this.mode !== 'roam' && this.betStake > 0) {
      this.betStake = 0;
      this.betClock = 0;
    }

    const shown = this.mode === 'roam' && this.drag.atLine;

    if (shown !== this.betShown) {
      this.betShown = shown;
      this.betButton.style.display = shown ? '' : 'none';
      this.betEl.style.display = shown ? '' : 'none';
    }

    if (!shown) return;

    const text = this.betStake > 0
      ? `$${this.betStake.toLocaleString('en-US')}`
      : 'Off';
    if (this.betEl.textContent !== text) this.betEl.textContent = text;

    this.betEl.style.color = this.betStake > 0
      ? '#ffd479'
      : 'rgba(255, 232, 184, 0.62)';
  }

  /// The light names the next of the three small stakes, and puts the bet off
  /// again after the last of them.
  betPress() {
    if (!this.betShown) return;

    const at = BET_STAKES.indexOf(this.betStake);
    this.betStake = at + 1 < BET_STAKES.length ? BET_STAKES[at + 1] : 0;
    this.updateBetButton();

    this.flash(this.betStake > 0
      ? `Bet · $${this.betStake.toLocaleString('en-US')} on the pass`
      : 'Bet off');
    haptic('tick');
  }

  /// The ride with the ghost of the best quarter mile: a light on the line at
  /// the strip, which is up while the car is stood on the line and a quarter
  /// mile has been run there to ride with. Nothing is ridden on a night the
  /// strip is closed, so the ride and the camera go with the city when the
  /// player leaves it.
  updateRideButton() {
    if (this.mode !== 'roam' && this.drag.riding) {
      this.drag.stopRide();
      this.snapCamera();
    }

    const shown = this.mode === 'roam' && this.drag.atLine;

    if (shown !== this.rideShown) {
      this.rideShown = shown;
      this.rideButton.style.display = shown ? '' : 'none';
    }

    // The clock of the ghost run is read across the bottom as it goes, with the
    // clock it is running to beside it.
    const riding = this.mode === 'roam' && this.drag.riding;
    const text = riding
      ? `Ghost · ${this.drag.rideClock.toFixed(2)}s of ${this.drag.rideBest.toFixed(2)}s`
      : '';

    this.rideEl.style.display = riding ? '' : 'none';

    if (this.rideEl.textContent !== text) this.rideEl.textContent = text;
  }

  /// The light rides with the ghost of the best quarter mile, or puts the
  /// camera back in the player's own car.
  ridePress() {
    if (!this.rideShown) return;

    if (this.drag.riding) {
      this.drag.stopRide();
      this.snapCamera();
      this.updateRideButton();
      this.flash('Back in your car');
      haptic('tick');
      return;
    }

    if (!this.drag.startRide()) {
      this.flash('Nothing to ride with yet');
      haptic('impact');
      return;
    }

    this.updateRideButton();
    this.flash('Riding the ghost');
    haptic('checkpoint');
  }

  /// Where the ghost of the best quarter mile is while it is being ridden, or
  /// null when nothing is being ridden.
  ridingSeat() {
    if (this.mode !== 'roam') return null;
    return this.drag.ghostSeat;
  }

  /// One of the regulars on the line takes a side bet on the next pass, called
  /// against the clock of the last quarter mile, and it is written in the ticker
  /// so the stake is heard before the tree drops. With no clock to run against
  /// the bet is not taken, and the line says so.
  sideBetCalled() {
    if (this.betStake <= 0) return;

    const clock = this.drag.lastClock;
    this.betClock = clock > 0 ? clock : 0;

    if (this.betClock <= 0) {
      this.betStake = 0;
      this.updateBetButton();
      this.flash('No clock to bet against');
      return;
    }

    const voice = BET_VOICES[Math.floor(Math.random() * BET_VOICES.length)];
    this.chatter.say(
      `$${this.betStake.toLocaleString('en-US')} says you cannot beat that ${this.betClock.toFixed(2)}s.`,
      voice
    );
  }

  /// The side bet is settled against the clock it was called on: the money is
  /// the bystander's when the pass beats that clock, and the player's when it
  /// does not. A pass that was never made stakes nothing, and the bet is left on
  /// the line for the next one.
  settleSideBet(time) {
    const stake = this.betStake;
    const clock = this.betClock;
    if (stake <= 0 || !(clock > 0)) return;
    if (typeof time !== 'number' || time <= 0) return;

    this.betStake = 0;
    this.betClock = 0;
    this.updateBetButton();

    if (time < clock) {
      this.state.cash += stake;
      progress.saveProgress(this.state);
      this.refreshChips();
      this.flash(`The bet · +$${stake.toLocaleString('en-US')}`);
      haptic('cash');
      return;
    }

    const paid = Math.min(this.state.cash, stake);
    this.state.cash = Math.max(0, this.state.cash - paid);
    progress.saveProgress(this.state);
    this.refreshChips();
    this.flash(`The bet · −$${paid.toLocaleString('en-US')}`);
    haptic('crash');
  }

  /// The light names the next of the three small stakes, and puts it off again.
  matchPress() {
    if (!this.matchShown) return;

    const chosen = progress.cycleMatch(this.state);
    this.updateMatchButtons();

    if (chosen > 0) {
      this.flash(`Match · $${progress.matchInfo(this.state).stake.toLocaleString('en-US')} on it`);
    } else {
      this.flash('Match off');
    }

    haptic('tick');
  }

  /// The match is lined up from the line against the rival already beaten down
  /// the strip, for two runs back to back.
  matchStartPress() {
    if (!this.matchLineShown) return;
    if (!this.drag.startMatch()) return;

    // The board beside the tree reads the match now on the line.
    this.drag.drawLadder();

    this.flash('Match · two runs, the quicker takes it');
    haptic('tick');
  }

  /// Calling the tow truck out: it drives in to the car, one tow at a time.
  towPress() {
    if (!this.towShown) return;

    this.tow.call(this.player);
    this.flash('Tow truck coming');
    haptic('tick');
  }

  /// The car is on the forecourt at the pumps, and the tow is paid for out of
  /// the cash only now that it is there.
  towedToPumps() {
    const paid = progress.towDeliver(this.state, this.surface.wet ?? 0);
    this.refreshChips();

    if (paid > 0) {
      this.flash(`Towed in · −$${paid.toLocaleString('en-US')}`);
      haptic('cash');
    } else {
      this.flash('Towed in · nothing to pay');
    }
  }

  /// The rollers take the car: it is pulled through the wash in the water and
  /// the brushes.
  washStarted() {
    this.flash('Into the wash');
    haptic('tick');
  }

  /// The car comes out of the far end with the road grime washed off the paint.
  washFinished() {
    this.player.setGrime(0);
    this.flash('Washed · like new');
    haptic('checkpoint');
  }

  /// The camera on the strip caught a car over the limit: the fine comes off
  /// the cash of the player whose car it was, and the city hears about it.
  cameraCaught({ player, kmh }) {
    this.chatter.announce('camera');

    if (!player) return;

    const fine = Math.min(this.state.cash, progress.cameraFine(kmh, CAMERA_LIMIT));
    if (fine <= 0) return;

    this.state.cash -= fine;
    progress.recordMoney(this.state, 'fines', fine);
    progress.saveProgress(this.state);

    this.refreshChips();
    this.flash(`Camera · −$${fine.toLocaleString('en-US')}`);
    haptic('impact');
  }

  /// The album of shots kept out of photo mode.
  openAlbum() {
    if (this.mode !== 'roam' || this.albumPanel) return;

    this.freezeFrom = 'roam';
    this.mode = 'album';

    this.albumPanel = showPhotoAlbum({ onClose: () => this.closeAlbum() });
  }

  closeAlbum() {
    if (!this.albumPanel) return;

    this.albumPanel.close();
    this.albumPanel = null;
    this.mode = 'roam';
    this.setObjective();

    // A shot thrown away in the album comes off the wall of the shop with it.
    this.photoWall.refresh();
  }

  /// The view the player drives from: over the shoulder, off the hood, or down
  /// at the bumper. The choice is kept with the career.
  cycleView() {
    if (this.mode !== 'roam' && this.mode !== 'race' && this.mode !== 'countdown') return;

    this.view = progress.cycleCameraView(this.state);
    this.snapCamera();

    this.flash(this.view === 'hood'
      ? 'Hood view'
      : this.view === 'bumper' ? 'Bumper view' : 'Chase view');
    haptic('tick');
  }

  /// The crew goes home: a race is no place for them.
  sendCrewHome() {
    this.crew.sendHome();
    this.forecourt.setOpen(false);
    this.setCrewButton(false);
  }

  /// The crew button reads as on while they are out with the player.
  setCrewButton(riding) {
    if (!this.crewButton) return;
    this.crewButton.style.borderColor = riding
      ? 'rgba(255, 194, 61, 0.88)'
      : 'rgba(255, 194, 61, 0.32)';
  }

  refreshChips() {
    const car = this.testDrive
      ? progress.getCar(this.testDrive.carId)
      : progress.activeCar(this.state);

    this.cashEl.textContent = `$${this.state.cash.toLocaleString('en-US')}`;
    this.nameEl.textContent = car.name;
    this.setObjective();
    this.matchCrew();
  }

  /// The crew rides in the paint of the car the player is driving: their bodies
  /// in its colour, the stripe and the rims in its accent, and its underglow
  /// under them. A repaint in the bay repaints the three of them at once.
  matchCrew() {
    if (!this.crew) return;

    this.crew.setPaint({
      color: this.player.paint.color.getHex(),
      accent: this.player.trim.color.getHex(),
      glow: this.player.glowMesh
        ? this.player.glowMesh.material.color.getHex()
        : null
    });
  }

  // ---- the test drive -----------------------------------------------------

  /// A shop car, out for a minute before any money changes hands.
  startTestDrive(carId) {
    if (this.mode !== 'garage' || this.testDrive) return;
    if (this.state.cars[carId]) return;

    const car = progress.getCar(carId);
    this.closeGarage();

    // The car in hand is put away, and the shop car takes its place with the
    // tune it came out of the shop with.
    this.root.remove(this.player.group);
    disposeSceneGraph(this.player.group);

    const test = new Car({
      style: car.style,
      color: car.color,
      accent: car.accent,
      stats: { ...car.stats },
      colliders: this.colliders,
      limit: DRIVE_LIMIT,
      surface: this.surface
    });

    test.reset(TEST_SPOT.x, TEST_SPOT.z, TEST_SPOT.heading);
    this.root.add(test.group);
    this.player = test;
    this.crew.regroup();

    this.testDrive = { carId, time: 60 };
    this.forecourt.armed = false;

    this.snapCamera();
    this.refreshChips();
    this.flash('Test drive');
    haptic('tick');
  }

  /// The minute is up, or the car was bought: either way it is back in the
  /// player's own car.
  endTestDrive(teleport = false) {
    if (!this.testDrive) return;

    const tested = this.testDrive.carId;
    this.testDrive = null;
    this.testEl.textContent = '';

    this.player = this.createPlayerCar(this.player);

    if (teleport) {
      this.player.reset(TEST_SPOT.x, TEST_SPOT.z, TEST_SPOT.heading);
      this.snapCamera();
      this.forecourt.armed = false;
    }

    this.crew.regroup();
    this.refreshChips();

    if (this.state.cars[tested]) this.flash('Yours to keep');
    else if (teleport) this.flash('Test drive over');
  }

  tickTestDrive(dt) {
    this.testDrive.time -= dt;
    this.testEl.textContent = `Test drive ${Math.max(0, Math.ceil(this.testDrive.time))}s`;

    if (this.testDrive.time <= 0) this.endTestDrive(true);
  }

  /// Big Mike in the passenger seat, calling the gate ahead.
  updateCoDriver(dt) {
    const points = this.route.points;
    const index = this.playerNext % points.length;
    const target = points[index];
    const previous = points[(index - 1 + points.length) % points.length];
    const after = points[(index + 1) % points.length];

    // Which way the gate turns: the way out against the way in.
    const incoming = Math.atan2(target[0] - previous[0], target[1] - previous[1]);
    const outgoing = Math.atan2(after[0] - target[0], after[1] - target[1]);
    let turn = outgoing - incoming;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));

    let call = 'straight';
    if (Math.abs(turn) > 2.1) call = 'hairpin';
    else if (turn > 0.45) call = 'right';
    else if (turn < -0.45) call = 'left';

    const dx = target[0] - this.player.position.x;
    const dz = target[1] - this.player.position.z;
    const distance = Math.max(0, Math.round(Math.hypot(dx, dz)));

    // A rival right beside the car gets a word before the corner does.
    let warn = null;
    for (const rival of this.rivals) {
      if (rival.done) continue;

      const away = Math.hypot(
        rival.car.position.x - this.player.position.x,
        rival.car.position.z - this.player.position.z
      );

      if (away < 7) {
        warn = 'rival';
        break;
      }
    }

    // Driving away from the gate for a moment is the wrong way.
    const speed = Math.abs(this.player.speed);
    if (speed > 8 && distance > 1) {
      const towards =
        (this.player.vx * (dx / distance) + this.player.vz * (dz / distance)) / speed;

      if (towards < -0.35) this.wrongTimer += dt;
      else this.wrongTimer = 0;
    } else {
      this.wrongTimer = 0;
    }

    if (this.wrongTimer > 1.2) warn = 'wrong';

    this.coDriver.update({
      call,
      distance,
      wet: (this.surface.wet ?? 0) > 0.4,
      warn
    });
  }

  setObjective() {
    if (this.mode === 'race' || this.mode === 'countdown') return;
    const chapter = progress.chapterAt(this.state.chapter);
    if (!chapter) {
      this.objectiveEl.textContent = 'The city is yours · flag to run';
      return;
    }
    this.objectiveEl.textContent = `Chapter ${this.state.chapter + 1} · ${chapter.title}`;
  }

  flash(text) {
    this.flashEl.textContent = text;
    this.flashEl.classList.remove('show');
    // Reading an offset restarts the CSS animation on the same element.
    void this.flashEl.offsetWidth;
    this.flashEl.classList.add('show');
    this.flashTimer = 1.6;
  }

  placeLabel() {
    const count = this.route.points.length;
    const mine = (this.lap - 1) * count + (this.playerNext || count);

    let ahead = 0;
    for (const rival of this.rivals) {
      if (rival.done) {
        ahead += 1;
        continue;
      }

      const theirs = (rival.lap - 1) * count + (rival.next || count);
      if (theirs > mine) ahead += 1;
    }

    return `P${ahead + 1}`;
  }

  /// The rival closest to the player, for the map.
  nearestRival() {
    const player = this.player;
    let best = null;
    let bestDistance = Infinity;

    for (const rival of this.rivals) {
      if (rival.done) continue;
      const distance = Math.hypot(
        rival.car.position.x - player.position.x,
        rival.car.position.z - player.position.z
      );
      if (distance < bestDistance) {
        bestDistance = distance;
        best = rival;
      }
    }

    return best ? { x: best.car.position.x, z: best.car.position.z } : null;
  }

  /// Whatever finished before the player is ahead; the rest is settled by how
  /// far round the last lap they are.
  rivalsInOrder() {
    const count = this.route.points.length;

    return this.rivals
      .slice()
      .sort((a, b) => {
        const rank = (rival) => {
          if (rival.done) return -100000 + rival.doneAt;
          return -((rival.lap - 1) * count + (rival.next || count));
        };
        return rank(a) - rank(b);
      })
      .map((rival) => rival.name);
  }

  // ---- panels ------------------------------------------------------------

  closePanel() {
    if (this.panel) {
      this.panel.close();
      this.panel = null;
    }
    this.panelDismiss = null;
  }

  openGarage() {
    if (this.mode === 'garage' || this.mode === 'story') return;
    if (this.mode !== 'paused') this.freezeFrom = this.mode;
    this.mode = 'garage';
    this.panel = panels.showGarage({
      state: this.state,
      onChange: (kind) => this.garageChanged(kind),
      onRematch: (chapter, stake, slip) => this.startRematch(chapter, stake, slip),
      onSeriesRace: () => this.startSeriesRound(),
      onDyno: () => this.openDyno(),
      onTestDrive: (carId) => this.startTestDrive(carId),
      onCalendar: () => this.openCalendar(),
      onDaybook: () => this.openDaybook(),
      onLedger: () => this.openLedger(),
      onSlips: () => this.openSlips(),
      onTrophies: () => this.openTrophies(),
      onPractice: () => this.openPractice(),
      onDecals: () => this.openDecals(),
      onBuilder: () => this.openRaceBuilder(),
      onCard: () => this.openDriverCard(),
      onSetup: () => this.openSetup(),
      onFleet: () => this.openFleet(),
      onClose: () => this.closeGarage()
    });
    this.panelDismiss = () => this.closeGarage();
  }

  /// The dyno sheet for the car in the garage: a pull, and what the parts have
  /// added to it.
  openDyno() {
    if (this.mode !== 'garage' || this.dynoPanel) return;

    this.dynoPanel = showDyno({
      state: this.state,
      onClose: () => this.closeDyno()
    });
  }

  closeDyno() {
    const panel = this.dynoPanel;
    if (!panel) return;

    // Cleared before the panel closes, or its own close comes back round here.
    this.dynoPanel = null;
    panel.close();
  }

  /// The week's races, a night at a time.
  openCalendar() {
    if (this.mode !== 'garage' || this.calendarPanel) return;

    this.calendarPanel = showCalendar({
      state: this.state,
      onRace: (index) => this.startCalendarNight(index),
      onClose: () => this.closeCalendar()
    });
  }

  closeCalendar() {
    const panel = this.calendarPanel;
    if (!panel) return;

    this.calendarPanel = null;
    panel.close();
  }

  /// The daybook of customer work, opened from the garage.
  openDaybook() {
    if (this.mode !== 'garage' || this.daybookPanel) return;

    this.daybookPanel = showDaybook({
      state: this.state,
      onTake: (id) => this.takeDaybookJob(id),
      onClose: () => this.closeDaybook()
    });
  }

  closeDaybook() {
    const panel = this.daybookPanel;
    if (!panel) return;

    this.daybookPanel = null;
    panel.close();

    // The garage behind it is redrawn, so a car just booked in shows in the bay.
    if (this.mode === 'garage' && this.panel && this.panel.refresh) this.panel.refresh();
  }

  /// The ledger of the week, opened from the garage.
  openLedger() {
    if (this.mode !== 'garage' || this.ledgerPanel) return;

    this.ledgerPanel = showLedger({
      state: this.state,
      onClose: () => this.closeLedger()
    });
  }

  closeLedger() {
    const panel = this.ledgerPanel;
    if (!panel) return;

    this.ledgerPanel = null;
    panel.close();
  }

  /// The tower's time slips: every run down the strip, read back from the
  /// garage long after it was made.
  openSlips() {
    if (this.mode !== 'garage' || this.slipPanel) return;

    this.slipPanel = showTimeSlips({
      state: this.state,
      onClose: () => this.closeSlips()
    });
  }

  closeSlips() {
    const panel = this.slipPanel;
    if (!panel) return;

    this.slipPanel = null;
    panel.close();
  }

  /// The trophy case: what the night ladder came to, read back from the garage.
  openTrophies() {
    if (this.mode !== 'garage' || this.trophyPanel) return;

    this.trophyPanel = showTrophyCase({
      state: this.state,
      onClose: () => this.closeTrophies()
    });
  }

  closeTrophies() {
    const panel = this.trophyPanel;
    if (!panel) return;

    this.trophyPanel = null;
    panel.close();
  }

  /// The practice tree: a launch practised off a little tree between races,
  /// with no car on the line at the strip.
  openPractice() {
    if (this.mode !== 'garage' || this.practicePanel) return;

    this.practicePanel = showPracticeTree({
      state: this.state,
      onClose: () => this.closePractice()
    });
  }

  closePractice() {
    const panel = this.practicePanel;
    if (!panel) return;

    this.practicePanel = null;
    panel.close();
  }

  /// The fleet board: what every car in the shop has in it, and what each of
  /// them needs before it is taken out.
  openFleet() {
    if (this.mode !== 'garage' || this.fleetPanel) return;

    this.fleetPanel = showFleetBoard({
      state: this.state,
      // The tank and the grime are only known for the car that is out.
      live: {
        id: this.state.active,
        fuel: this.player.fuel,
        grime: this.player.grime
      },
      onTake: (id) => this.takeFleetCar(id),
      onClose: () => this.closeFleet()
    });
  }

  closeFleet() {
    const panel = this.fleetPanel;
    if (!panel) return;

    this.fleetPanel = null;
    panel.close();
  }

  /// A car is taken off the fleet board: it is the one driven out of the shop.
  takeFleetCar(id) {
    this.closeFleet();

    if (!progress.selectCar(this.state, id)) return;

    this.garageChanged('car');

    // The garage behind it is redrawn with the car that is now being driven.
    if (this.panel && this.panel.refresh) this.panel.refresh();
  }

  /// The decal bay: the plate on the back and the line on the windscreen of
  /// the car in the garage.
  openDecals() {
    if (this.mode !== 'garage' || this.decalPanel) return;

    this.decalPanel = showDecalBay({
      state: this.state,
      carId: this.state.active,
      onPaint: () => this.garageChanged('decals'),
      onClose: () => this.closeDecals()
    });
  }

  closeDecals() {
    const panel = this.decalPanel;
    if (!panel) return;

    this.decalPanel = null;
    panel.close();

    if (this.mode === 'garage' && this.panel && this.panel.refresh) this.panel.refresh();
  }

  /// The driver card: the career at a glance.
  openDriverCard() {
    if (this.mode !== 'garage' || this.cardPanel) return;

    this.cardPanel = showDriverCard({
      state: this.state,
      onClose: () => this.closeDriverCard()
    });
  }

  closeDriverCard() {
    const panel = this.cardPanel;
    if (!panel) return;

    this.cardPanel = null;
    panel.close();
  }

  /// The set-up card: what the car comes to on the scales, what has been taken
  /// out of it and what has been bolted on, all on one card.
  openSetup() {
    if (this.mode !== 'garage' || this.setupPanel) return;

    this.setupPanel = showSetupCard({
      state: this.state,
      onClose: () => this.closeSetup()
    });
  }

  closeSetup() {
    const panel = this.setupPanel;
    if (!panel) return;

    this.setupPanel = null;
    panel.close();
  }

  /// The race builder: the route, the laps, the field and the weather.
  openRaceBuilder() {
    if (this.mode !== 'garage' || this.builderPanel) return;

    this.builderPanel = showRaceBuilder({
      state: this.state,
      onRun: () => this.startCustomRace(progress.customRace(this.state)),
      onRunLast: () => this.startCustomRace(progress.customLast(this.state)),
      onClose: () => this.closeRaceBuilder()
    });
  }

  closeRaceBuilder() {
    const panel = this.builderPanel;
    if (!panel) return;

    this.builderPanel = null;
    panel.close();

    if (this.mode === 'garage' && this.panel && this.panel.refresh) this.panel.refresh();
  }

  /// A race built in the garage is run: the entry comes out of the pocket, the
  /// field it was built with lines up, and the purse is what it pays.
  startCustomRace(custom) {
    if (!custom) return;
    if (this.mode !== 'garage') return;

    const fee = progress.customFee(custom);
    if (this.state.cash < fee) return;

    this.state.cash -= fee;
    progress.setCustomRace(this.state, custom);
    progress.keepCustomRace(this.state);
    this.refreshChips();

    this.closeRaceBuilder();
    this.closeGarage();

    const route = ROUTES[custom.route] ?? ROUTES.blocks;

    const chapter = {
      id: 'custom',
      title: 'Built race',
      place: route.name,
      winLine: 'The built race paid.',
      loseLine: 'The built race got away.',
      race: {
        route: custom.route,
        laps: custom.laps,
        rival: 'the field',
        reward: progress.customPurse(custom),
        field: progress.customRivals(this.state, custom)
      }
    };

    // The weather the race was built for.
    if (custom.wet) this.weather.force('rain');
    else if (custom.night) this.weather.force('night');

    this.beginRace(chapter, { custom });
  }

  /// A customer's car is booked in: the parts come out of the player's pocket
  /// here, and the fee comes in when the work is fitted in the garage.
  takeDaybookJob(id) {
    if (!progress.takeDaybookJob(this.state, id)) return false;

    this.refreshChips();
    haptic('cash');
    return true;
  }

  /// A night of the week: those streets, that rival, that reward.
  startCalendarNight(index) {
    const night = progress.CALENDAR[index];
    if (!night) return;
    if (progress.calendarWeek(this.state)[index]) return;

    this.closeCalendar();

    const route = ROUTES[night.route];
    const source = progress.CHAPTERS.find((entry) => entry.race.rival === night.rival);

    const chapter = {
      id: `night-${index}`,
      title: `${night.day} · ${night.note}`,
      place: route ? route.name : 'The city',
      winLine: `${night.rival} paid up on a ${night.day} night.`,
      loseLine: `${night.rival} took the night. It is still on the calendar.`,
      race: {
        route: night.route,
        laps: night.laps,
        rival: night.rival,
        reward: night.reward,
        rivalStyle: source?.race.rivalStyle,
        rivalColor: source?.race.rivalColor,
        rivalAccent: source?.race.rivalAccent,
        rivalStats: source?.race.rivalStats
      }
    };

    this.beginRace(chapter, { calendar: index });
  }

  /// A rematch is the same race against the same rival, with the stake the
  /// player picked from the board on the line.
  startRematch(chapter, stake, slip = false) {
    if (this.state.cash < stake) return;
    this.beginRace(chapter, { rematch: { stake, slip } });
  }

  /// A championship round: the same streets, with two rivals on the line.
  startSeriesRound() {
    const round = progress.seriesRound(this.state);
    if (!round) return;

    const route = ROUTES[round.route];
    const chapter = {
      id: 'series',
      title: `Round ${round.index + 1}`,
      place: route ? route.name : 'The city',
      winLine: 'Round taken.',
      loseLine: 'Not this one.',
      race: {
        route: round.route,
        laps: round.laps,
        rival: round.rivals[0] ? round.rivals[0].rival : 'the field',
        reward: 0
      }
    };

    this.beginRace(chapter, { series: round });
  }

  closeGarage() {
    this.closePanel();
    this.closeDyno();
    this.closeCalendar();
    this.closeDaybook();
    this.closeLedger();
    this.closeSlips();
    this.closeTrophies();
    this.closePractice();
    this.closeFleet();
    this.closeDecals();
    this.closeRaceBuilder();
    this.closeDriverCard();
    this.closeSetup();
    this.forecourt.setOpen(false);
    this.mode = this.freezeFrom === 'garage' ? 'roam' : this.freezeFrom;
    this.refreshChips();
  }

  garageChanged(kind) {
    progress.saveProgress(this.state);

    // The set-up card is written again as the car is worked, so a part fitted or
    // weight taken out of it, bolted in or set square reads on the card at once.
    if (this.setupPanel) {
      this.closeSetup();
      this.openSetup();
    }

    if (kind === 'series') {
      this.refreshChips();
      return;
    }

    if (kind === 'release') {
      this.impound.refresh();
      this.refreshChips();
      return;
    }

    if (kind === 'sell') {
      // Whatever is left is what gets driven, and the money is already in.
      this.player = this.createPlayerCar(this.player);
      this.refreshChips();
      return;
    }

    if (kind === 'engine') {
      // A new motor in the car the player is driving.
      this.player.applyStats(progress.carStats(this.state, this.state.active));
      this.refreshChips();
      return;
    }

    if (kind === 'decals') {
      // The plate and the writing, painted on the car where it stands.
      this.player.setDecals(progress.decalsFor(this.state, this.state.active));
      this.refreshChips();
      return;
    }

    if (kind === 'kit') {
      // Panels bolted on in the paint bay, shown where the car stands.
      this.player.setKit(progress.kitFor(this.state, this.state.active));
      this.player.applyStats(progress.carStats(this.state, this.state.active));
      this.refreshChips();
      return;
    }

    if (kind === 'pressure') {
      // The tyre pressures set on the rear set of the car being driven.
      this.player.applyStats(progress.carStats(this.state, this.state.active));
      this.refreshChips();
      return;
    }

    if (kind === 'car') {
      // Buying the car that is out on test keeps the drive; anything else
      // ends the test right there.
      if (this.testDrive) {
        this.endTestDrive(false);
      } else {
        this.player = this.createPlayerCar(this.player);
      }
    } else if (kind === 'paint') {
      this.player.setPaint(progress.paintFor(this.state, this.state.active));
    } else if (kind === 'repair') {
      this.player.applyStats(progress.carStats(this.state, this.state.active));
      this.player.setDamage(progress.damageFor(this.state, this.state.active));
    } else {
      this.player.applyStats(progress.carStats(this.state, this.state.active));
    }
    this.refreshChips();
  }

  togglePause() {
    if (this.mode === 'paused') {
      this.closePanel();
      this.mode = this.freezeFrom;
      this.refreshChips();
      return;
    }
    if (this.mode === 'garage' || this.mode === 'story' || this.mode === 'results') return;

    this.freezeFrom = this.mode;
    this.mode = 'paused';
    this.panel = panels.showPause({
      onResume: () => this.togglePause(),
      onGarage: () => this.openGarage(),
      onRestart: () => this.restartRun()
    });
    this.panelDismiss = () => this.togglePause();
  }

  restartRun() {
    if (this.raceChapter) {
      this.beginRace(this.raceChapter, { rematch: this.rematch, series: this.seriesRound });
    } else {
      this.player.reset(ROAM_SPAWN.x, ROAM_SPAWN.z, ROAM_SPAWN.heading);
      this.crew.regroup();
      this.snapCamera();
    }
  }

  showChapterCard() {
    const chapter = progress.chapterAt(this.state.chapter);
    if (!chapter) {
      this.showFinale();
      return;
    }

    this.mode = 'story';
    this.panel = panels.showStory(chapter, {
      onStart: () => {
        this.panel = null;
        this.mode = 'roam';
        this.beginRace(chapter);
      }
    });
    this.panelDismiss = () => {
      this.closePanel();
      this.mode = 'roam';
      this.setObjective();
    };
  }

  showFinale() {
    this.mode = 'story';
    this.panel = panels.showFinale({
      wins: this.state.wins,
      cash: this.state.cash,
      onClose: () => {
        this.closePanel();
        this.mode = 'roam';
        this.setObjective();
      }
    });
    this.panelDismiss = () => {
      this.closePanel();
      this.mode = 'roam';
      this.setObjective();
    };
  }

  showResults(won, reward, place = 1, series = null, miles = 0) {
    const chapter = this.raceChapter ?? progress.CHAPTERS[progress.CHAPTERS.length - 1];
    const rematch = !!this.rematch;
    const calendar = this.calendarNight !== null;
    const custom = !!this.custom;
    const hasNext = !rematch && !calendar && !custom && won
      && this.state.chapter < progress.CHAPTERS.length;

    this.mode = 'results';
    this.marker.visible = false;
    this.ghost.hide();
    this.coDriver.hide();

    if (series) {
      const round = this.seriesRound;

      this.panel = panels.showSeriesResults({
        roundIndex: round ? round.index + 1 : 1,
        rounds: progress.SERIES_ROUNDS.length,
        track: this.route ? this.route.name : 'The city',
        place,
        points: series.points,
        time: this.raceTime,
        bestLap: this.routeId ? (progress.bestLap(this.routeId)?.time ?? null) : null,
        purse: series.purse ?? 0,
        finished: series.finished,
        won: series.won,
        standings: progress.seriesStandings(this.state),
        onContinue: () => {
          this.closePanel();
          this.returnToSpawn();
          this.mode = 'roam';
          this.setObjective();
        },
        onGarage: () => {
          this.returnToSpawn();
          this.mode = 'roam';
          this.openGarage();
        }
      });

      this.panelDismiss = () => {
        this.closePanel();
        this.returnToSpawn();
        this.mode = 'roam';
        this.setObjective();
      };
      return;
    }

    this.panel = panels.showResults({
      won,
      rematch,
      rival: chapter.race.rival,
      track: this.route ? this.route.name : 'The city',
      time: this.raceTime,
      bestLap: this.routeId ? (progress.bestLap(this.routeId)?.time ?? null) : null,
      record: this.newRecord,
      reward,
      cash: this.state.cash,
      miles,
      hasNext,
      line: won ? chapter.winLine : chapter.loseLine,
      slipCar: this.slipWon,
      onContinue: () => {
        this.closePanel();
        this.returnToSpawn();
        if (!rematch && !calendar && !custom && won
            && this.state.chapter < progress.CHAPTERS.length) {
          this.showChapterCard();
        } else {
          this.mode = 'roam';
          this.setObjective();
        }
      },
      onRetry: () => {
        this.closePanel();
        this.beginRace(chapter);
      },
      onGarage: () => {
        // The results are done with once the garage opens: the run is over.
        this.returnToSpawn();
        this.mode = 'roam';
        this.openGarage();
      }
    });
    this.panelDismiss = () => {
      this.closePanel();
      this.returnToSpawn();
      this.mode = 'roam';
      this.setObjective();
    };
  }

  // ---- the races ---------------------------------------------------------

  startChapterRace() {
    if (this.mode !== 'roam') return;
    // Once the story is done the flag still runs the last race: the city keeps
    // paying for a night on Crenshaw.
    const chapter = progress.chapterAt(this.state.chapter) ??
      progress.CHAPTERS[progress.CHAPTERS.length - 1];
    this.beginRace(chapter);
  }

  beginRace(chapter, options = {}) {
    this.closePanel();
    this.closeChallenge();
    if (this.testDrive) this.endTestDrive(false);
    this.sendCrewHome();
    this.meet.sendHome();
    this.raceChapter = chapter;
    this.rematch = options.rematch ?? null;
    this.seriesRound = options.series ?? null;
    this.calendarNight = options.calendar ?? null;
    this.custom = options.custom ?? null;
    this.slipWon = null;

    // A wet night is wet off the line, and a midnight run is in the dark.
    if (this.calendarNight !== null) {
      const night = progress.CALENDAR[this.calendarNight];
      if (night && night.wet) this.weather.force('rain');
      else if (night && night.night) this.weather.force('night');
    }

    const race = chapter.race;
    this.route = ROUTES[race.route] ?? ROUTES.blocks;
    this.routeId = ROUTES[race.route] ? race.route : 'blocks';
    this.laps = race.laps;
    this.lap = 1;
    this.playerNext = 1;
    this.raceTime = 0;
    this.raceMiles = 0;
    this.countdown = 4;
    this.mode = 'countdown';
    this.wrongTimer = 0;
    this.coDriver.hide();

    // The fastest lap this city has seen on this route, ready to chase.
    this.lapTime = 0;
    this.sampleTimer = 0;
    this.lapSamples = [];
    this.newRecord = false;
    const best = progress.bestLap(this.routeId);
    this.ghost.setPath(best ? best.path : null);

    const points = this.route.points;
    const start = points[0];
    const next = points[1];
    const heading = Math.atan2(next[0] - start[0], next[1] - start[1]);

    this.player.reset(start[0], start[1], heading);

    this.clearRivals();
    this.rivals = this.createRivals(this.rivalEntries(chapter, this.seriesRound));

    this.marker.visible = true;
    this.updateMarker();
    this.snapCamera();
    this.refreshChips();
    haptic('checkpoint');
  }

  /// A lap is a run out from the start gate and back through it, so every lap
  /// of every race begins in the same place — which is what lets a ghost stand
  /// on the line beside the car.
  advancePlayer() {
    haptic('checkpoint');

    if (this.playerNext !== 0) {
      this.playerNext = (this.playerNext + 1) % this.route.points.length;
      this.updateMarker();
      return;
    }

    this.lap += 1;
    this.playerNext = 1;

    if (this.lap > this.laps) {
      this.completeLap();
      this.finishRace();
      return;
    }

    this.flash(`Lap ${this.lap} / ${this.laps}`);
    this.completeLap();
    this.updateMarker();
  }

  advanceRival(rival) {
    if (rival.next !== 0) {
      rival.next = (rival.next + 1) % this.route.points.length;
      return;
    }

    rival.lap += 1;
    rival.next = 1;
    if (rival.lap > this.laps) {
      rival.done = true;
      rival.doneAt = this.raceTime;
      rival.car.applyStats({ ...rival.car.stats, accel: 0 });
    }
  }

  sampleLap() {
    const player = this.player;
    this.lapSamples.push(
      Math.round(this.lapTime * 100) / 100,
      Math.round(player.position.x * 100) / 100,
      Math.round(player.position.z * 100) / 100,
      Math.round(player.heading * 1000) / 1000
    );
  }

  /// The lap that just ended is kept when it is the fastest this city has seen
  /// on this route, so the next run has a ghost to chase.
  completeLap() {
    if (!this.routeId) return;

    this.sampleLap();
    const time = Math.round(this.lapTime * 100) / 100;

    if (progress.recordLap(this.routeId, time, this.lapSamples.slice())) {
      this.newRecord = true;
      this.flash('New lap record');
      haptic('victory');
      this.chatter.announce('record');
    }

    this.lapTime = 0;
    this.sampleTimer = 0;
    this.lapSamples = [];
  }

  updateRace(dt) {
    const points = this.route.points;

    const target = points[this.playerNext % points.length];
    const dx = target[0] - this.player.position.x;
    const dz = target[1] - this.player.position.z;
    if (dx * dx + dz * dz < 225) this.advancePlayer();
    if (this.mode !== 'race') return;

    for (const rival of this.rivals) {
      if (rival.done) {
        rival.car.update(dt, { throttle: 0, brake: 1, steer: 0 });
        continue;
      }

      const rivalTarget = points[rival.next % points.length];
      const control = aiControl(rival.car, { x: rivalTarget[0], z: rivalTarget[1] });

      // A car against a wall has no speed, and a car with no speed cannot
      // steer, so a rival that has stopped has to back off before it drives on.
      if (Math.abs(rival.car.speed) < 1.5) rival.stuck += dt;
      else rival.stuck = 0;
      if (rival.stuck > 0.7) {
        control.throttle = 0;
        control.brake = 1;
        if (rival.stuck > 1.5) rival.stuck = 0;
      }

      rival.car.update(dt, control);

      const rdx = rivalTarget[0] - rival.car.position.x;
      const rdz = rivalTarget[1] - rival.car.position.z;
      if (rdx * rdx + rdz * rdz < 256) this.advanceRival(rival);
    }

    this.raceTime += dt;
  }

  finishRace() {
    const chapter = this.raceChapter ?? progress.CHAPTERS[progress.CHAPTERS.length - 1];
    const place = 1 + this.rivals.filter((rival) => rival.done).length;
    const won = place === 1;

    let payout = 0;
    let series = null;

    if (this.seriesRound) {
      series = progress.recordSeriesRound(this.state, place, this.rivalsInOrder());
      payout = series.purse ?? 0;
      if (won) this.chatter.announce('series');
    } else if (this.rematch) {
      // A rematch is a bet made on the line: the stake comes in on a win and
      // goes out on a loss, and nothing in the story moves either way. At the
      // biggest stake the rival's own car is on the line instead of money.
      const stake = this.rematch.stake;

      if (won && this.rematch.slip && progress.winPinkSlip(this.state, chapter.id)) {
        this.slipWon = progress.slipCar(progress.pinkSlipId(chapter));
        payout = 0;
      } else {
        payout = won ? stake : -Math.min(this.state.cash, stake);
        this.state.cash = Math.max(0, this.state.cash + payout);
      }
    } else if (this.calendarNight !== null) {
      // A night of the week: a win pays what the night is worth and marks it
      // run, and a loss leaves it on the calendar.
      if (won) {
        payout = chapter.race.reward;
        this.state.cash += payout;
        progress.completeCalendarNight(this.state, this.calendarNight);
      }
    } else if (this.custom) {
      // A built race pays what the builder said it would, and nothing in the
      // story moves either way.
      if (won) {
        payout = chapter.race.reward;
        this.state.cash += payout;
      }
    } else {
      this.state.cash += payout;
      if (won) {
        this.state.wins += 1;
        this.state.chapter = Math.min(this.state.chapter + 1, progress.CHAPTERS.length);
        progress.markBeaten(this.state, chapter.id);
      }
    }

    // The driver card counts every race that was run.
    this.state.races = (Number(this.state.races) || 0) + 1;

    // What the race paid goes onto the week's page in the ledger.
    progress.recordMoney(this.state, 'races', payout);

    progress.saveProgress(this.state);

    // A race run is a day gone: the work in the bay is a day closer to walking.
    progress.advanceDaybook(this.state);

    // And a day in the yard: a car past its release date comes down on the
    // block, and the one nobody buys is gone with it.
    progress.ageImpound(this.state);
    this.impound.refresh();

    // Tearing through a race is the loudest thing a driver can do in this city.
    this.police.addHeat(1);

    // The radio goes down with the flag.
    this.audio.fadeOutRadio(1.6);

    haptic(won ? 'victory' : 'crash');
    this.flash(won ? 'WIN' : `P${place}`);
    this.refreshChips();
    this.showResults(won, payout, place, series, this.raceMiles);
  }

  returnToSpawn() {
    this.route = null;
    this.routeId = null;
    this.raceChapter = null;
    this.rematch = null;
    this.seriesRound = null;
    this.calendarNight = null;
    this.custom = null;
    this.coDriver.hide();
    this.marker.visible = false;
    this.ghost.setPath(null);
    this.clearRivals();
    this.player.reset(ROAM_SPAWN.x, ROAM_SPAWN.z, ROAM_SPAWN.heading);
    this.crew.regroup();
    this.snapCamera();
    this.audio.fadeInRadio();
  }

  // ---- the frame ---------------------------------------------------------

  snapCamera() {
    // Off the hood or the bumper, the camera is put straight back on the car.
    if (this.view !== 'chase') {
      this.placeOnCar(this.game.camera, this.player, 0);
      return;
    }

    const car = this.player;
    const sin = Math.sin(car.heading);
    const cos = Math.cos(car.heading);
    this.camPos.set(car.position.x - sin * 9, 4.2, car.position.z - cos * 9);
    this.camLook.set(car.position.x + sin * 9, 1.6, car.position.z + cos * 9);

    const camera = this.game.camera;
    camera.position.copy(this.camPos);
    camera.lookAt(this.camLook);
  }

  /// The garage camera: a three-quarter view of the parked car, framed high in
  /// the picture so the sheet below it never covers the paint.
  orbitCamera(dt) {
    const car = this.player;
    const sin = Math.sin(car.heading);
    const cos = Math.cos(car.heading);

    const x = car.position.x + cos * 7 + sin * 2.5;
    const z = car.position.z - sin * 7 + cos * 2.5;

    const blend = 1 - Math.exp(-dt * 4);
    this.camPos.x += (x - this.camPos.x) * blend;
    this.camPos.z += (z - this.camPos.z) * blend;
    this.camPos.y += (2.9 - this.camPos.y) * blend;

    // Looking below the car lifts the car above the middle of the picture.
    this.camLook.x += (car.position.x + sin * 1.2 - this.camLook.x) * blend;
    this.camLook.z += (car.position.z + cos * 1.2 - this.camLook.z) * blend;
    this.camLook.y += (-0.9 - this.camLook.y) * blend;

    const camera = this.game.camera;
    camera.position.copy(this.camPos);
    camera.lookAt(this.camLook);

    if (Math.abs(camera.fov - 55) > 0.2) {
      camera.fov += (55 - camera.fov) * Math.min(1, dt * 3);
      camera.updateProjectionMatrix();
    }
  }

  updateCamera(dt, idle = false) {
    // Riding the ghost of the best quarter mile: the camera sits in its seat,
    // and the view down the strip is the ghost's own.
    const seat = this.ridingSeat();
    if (seat) {
      this.placeOnGhost(this.game.camera, seat, dt);
      return;
    }

    if (this.mode === 'garage') {
      this.orbitCamera(dt);
      return;
    }

    // Off the hood or the bumper, the picture is the road ahead.
    if (this.view !== 'chase') {
      this.placeOnCar(this.game.camera, this.player, dt);
      return;
    }

    const car = this.player;
    const speed = Math.abs(car.speed);
    const sin = Math.sin(car.heading);
    const cos = Math.cos(car.heading);

    const back = 9 + speed * 0.085;
    const height = 3.9 + speed * 0.022 + car.position.y * 0.55;

    const blend = 1 - Math.exp(-dt * (idle ? 2.5 : 6));
    this.camPos.x += (car.position.x - sin * back - this.camPos.x) * blend;
    this.camPos.z += (car.position.z - cos * back - this.camPos.z) * blend;
    this.camPos.y += (height - this.camPos.y) * blend;

    const lookBlend = Math.min(1, blend * 1.6);
    this.camLook.x += (car.position.x + sin * 9 - this.camLook.x) * lookBlend;
    this.camLook.z += (car.position.z + cos * 9 - this.camLook.z) * lookBlend;
    this.camLook.y += (1.6 + car.position.y * 0.4 - this.camLook.y) * lookBlend;

    const camera = this.game.camera;
    camera.position.copy(this.camPos);

    if (this.shake > 0) {
      camera.position.x += (Math.random() - 0.5) * this.shake;
      camera.position.y += (Math.random() - 0.5) * this.shake;
      this.shake = Math.max(0, this.shake - dt * 2.4);
    }

    camera.lookAt(this.camLook);

    const targetFov = this.baseFov + Math.min(1, speed / 62) * 14;
    if (Math.abs(camera.fov - targetFov) > 0.12) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 3);
      camera.updateProjectionMatrix();
    }
  }

  /// The camera on the car itself: over the hood, or down at the bumper, both
  /// looking the way the car points so the view turns with it at once.
  placeOnCar(camera, car, dt) {
    const sin = Math.sin(car.heading);
    const cos = Math.cos(car.heading);
    const hood = this.view === 'hood';

    const up = (hood ? 1.5 : 0.7) + car.position.y;
    const ahead = hood ? 1.2 : car.length / 2 - 0.1;

    camera.position.set(
      car.position.x + sin * ahead,
      up,
      car.position.z + cos * ahead
    );

    if (this.shake > 0) {
      camera.position.x += (Math.random() - 0.5) * this.shake;
      camera.position.y += (Math.random() - 0.5) * this.shake;
      this.shake = Math.max(0, this.shake - dt * 2.4);
    }

    // Far enough up the road that the camera turns with the car rather than
    // easing round after it.
    camera.lookAt(
      car.position.x + sin * 24,
      hood ? up - 0.6 : 0.85 + car.position.y,
      car.position.z + cos * 24
    );

    const base = this.baseFov || 62;
    const targetFov = base + 8 + Math.min(1, Math.abs(car.speed) / 62) * 10;

    if (Math.abs(camera.fov - targetFov) > 0.12) {
      camera.fov += dt > 0
        ? (targetFov - camera.fov) * Math.min(1, dt * 3)
        : targetFov - camera.fov;
      camera.updateProjectionMatrix();
    }
  }

  /// The camera in the ghost's seat: low in the car and looking the way it is
  /// pointed, so the line off the line and down the shut-down road is the view
  /// of the run, learned before a pass is made of it.
  placeOnGhost(camera, ghost, dt) {
    const sin = Math.sin(ghost.heading);
    const cos = Math.cos(ghost.heading);

    camera.position.set(
      ghost.x + sin * 0.35,
      1.2,
      ghost.z + cos * 0.35
    );

    camera.lookAt(
      ghost.x + sin * 24,
      1,
      ghost.z + cos * 24
    );

    const base = this.baseFov || 62;
    const targetFov = base + 4;

    if (Math.abs(camera.fov - targetFov) > 0.12) {
      camera.fov += dt > 0
        ? (targetFov - camera.fov) * Math.min(1, dt * 3)
        : targetFov - camera.fov;
      camera.updateProjectionMatrix();
    }
  }

  /// The metres the car is driven go on its odometer and on its trip, and the
  /// save is written every few seconds rather than every frame.
  trackMiles(dt) {
    // A shop car out on a test is not the player's, so nothing is counted.
    if (this.testDrive) return;

    const added = progress.addMetres(
      this.state,
      this.state.active,
      Math.abs(this.player.speed) * dt
    );

    if (added <= 0) return;

    this.raceMiles += added;
    this.milesPending += added;

    this.milesTimer += dt;
    if (this.milesTimer < 5) return;

    this.milesTimer = 0;
    this.milesPending = 0;
    progress.saveProgress(this.state);
  }

  trackDrift(dt) {
    const player = this.player;
    const sliding = Math.abs(player.lateral);

    if (sliding > 5 && Math.abs(player.speed) > 10) {
      this.driftTimer += dt;
      this.driftBank += sliding * dt * 3;
      return;
    }

    if (this.driftTimer > 0.7) {
      const earned = Math.max(1, Math.round(this.driftBank));
      this.state.cash += earned;
      progress.saveProgress(this.state);
      this.cashEl.textContent = `$${this.state.cash.toLocaleString('en-US')}`;
      this.flash(`STYLE +$${earned.toLocaleString('en-US')}`);
      haptic('cash');
    }

    this.driftTimer = 0;
    this.driftBank = 0;
  }

  drivePlayer(dt, control) {
    this.player.update(dt, control);

    // The exhaust crack and the purge of the bottle are heard over the engine.
    if (this.player.purgeStarted) this.audio.purge();
    if (this.player.crack) this.audio.crack();

    if (this.player.impact > 4) {
      this.shake = Math.max(this.shake, Math.min(0.8, this.player.impact * 0.05));
      haptic('crash');
    }

    // Anything solid enough leaves a mark that stays on the car.
    if (this.player.impact > 7) {
      this.applyDamage(Math.min(0.12, (this.player.impact - 7) * 0.011));
    }

    if (this.player.boosting && !this.wasBoosting) haptic('nitro');
    this.wasBoosting = this.player.boosting;
    this.trackDrift(dt);
    this.trackMiles(dt);
  }

  /// Moves the traffic and turns a slam into heat. The cars only exist in free
  /// roam, so a race is never run through a crowd.
  updateTraffic(dt, roaming) {
    // The folks on foot about the corners and along the strip, who step back off
    // the road as a car comes at them.
    this.walkers.update(dt, this.player, roaming);

    const slam = this.traffic.update(dt, this.player, roaming);
    if (slam <= 0) return;

    this.police.addHeat(0.55);
    this.shake = Math.max(this.shake, 0.4 + slam * 0.3);
    this.applyDamage(slam * 0.05);
    haptic('crash');
  }

  /// A hard hit goes into the panels: the car comes out a little bent, does a
  /// little less than it did, and shows it until the shop hammers it straight.
  applyDamage(amount) {
    // A car on test is not the player's, so nothing is bent on either of them.
    if (this.testDrive) return;

    const id = this.state.active;
    if (amount <= 0 || progress.damageFor(this.state, id) >= 1) return;

    const after = progress.addDamage(this.state, id, amount);
    this.player.applyStats(progress.carStats(this.state, id));
    this.player.setDamage(after);
  }

  /// A bag of money on the road, taken up at speed.
  pickupCash(amount) {
    this.state.cash += amount;
    progress.saveProgress(this.state);
    this.refreshChips();
    this.flash(`+$${amount.toLocaleString('en-US')}`);
    haptic('cash');
    this.chatter.announce('bag');
  }

  /// A can of nitrous: the tank is full where it stands.
  pickupNitro() {
    this.player.nitro = 1;
    this.flash('Nitrous');
    haptic('nitro');
  }

  /// The crew chief beside the car calls the launch: what it was off the green,
  /// said in the chatter along the top of the screen with his own voice.
  chiefCall(launch) {
    const said = {
      hard: 'That is a launch! Hard off the green, and nobody in this city leaves like that.',
      bog: 'It bogged on you. There were no revs on the chip — let it off at my number and run it again.',
      jump: 'You went on the throttle before the tree. That is a jump start.',
      red: 'Red light on the tree. You left early, and that run does not count.'
    }[launch];

    if (said) this.chatter.say(said, 'Chief');
  }

  /// The marshal on the line has waved a car that is not fit to make a run off
  /// it: the reason is written in the ticker, so a car called off the line is
  /// heard at the line as well as from the grandstand.
  marshalWave() {
    this.chatter.announce('marshal');
  }

  /// The tech inspector has sent a car over what the class allows back to the
  /// shop to be stripped out before it runs: the reason is written in the ticker,
  /// so a car turned away is heard at the line as well as seen there.
  techTurnedAway() {
    this.chatter.announce('tech');
  }

  /// The crew chief beside the car reads its set-up out on the radio a moment
  /// before the tree drops: what it comes to on the scales, the cage it carries
  /// and the set its rear wheels are pumped to, so the weight and the set are
  /// known before the run is made.
  chiefSetup({ weight, cage, pressure }) {
    const option = progress.TYRE_PRESSURES.find((entry) => entry.key === pressure);
    const set = (option ? option.name : 'stock').toLowerCase();

    this.chatter.say(`${weight.toLocaleString('en-US')} kg on the scales, `
      + `cage ${cage} and the rear set ${set}. `
      + 'That is what you go down the strip with, so do not touch a thing.', 'Chief');
  }

  /// A rung of the ladder taken or the championship won is put up over the
  /// strip: the shells go up from behind the shut-down road and break over it,
  /// with the crack of them heard out over the engine.
  stripFireworks() {
    this.drag.fireworks();
    this.audio.crack();
  }

  /// A meal sold off the snack trailer at the strip is paid into the cash, with
  /// a line for the night's takings on the week's ledger.
  snackTakings(price) {
    this.state.cash += price;
    progress.recordMoney(this.state, 'trailer', price);
    progress.saveProgress(this.state);
    this.refreshChips();
    this.flash(`Snacks · +$${price.toLocaleString('en-US')}`);
    haptic('cash');
  }

  /// A car through the sand and into the hay bales at the end of the shut-down
  /// road is pulled up there: the panels take a knock, and the end of a fast
  /// pass is felt from the shut-down road as well as read from it.
  baleHit(speed) {
    const knock = Math.max(0.06, Math.min(0.24, speed / 70));

    this.applyDamage(knock);
    this.shake = Math.max(this.shake, 0.5);
    this.flash('Into the bales');
    haptic('crash');
  }

  /// A pair off the street have run the quarter mile: both clocks go up on the
  /// board under the tower, the quicker of them first, so a run watched from the
  /// line is read there long after the pair have gone down the shut-down road.
  queueRun({ time, car }) {
    this.drag.boardRun(time, car);
  }

  /// The quarter mile is settled either way: money changes hands, the clock of
  /// it is read off, and the noise of it is another thing the police remember.
  dragResult({ won, stake, rung, bracket, time, trap, test, reaction, rival, launch, champion, match, weight, sixty }) {
    // A one-set night at the strip: another run on the set is scored and the set
    // is scrubbed by it, and a set that has let go ends the night for the purse.
    if (progress.oneSetNight(this.state).open && typeof time === 'number' && time > 0) {
      progress.scoreOneSet(this.state);
      this.player.setTyres(Math.max(0, this.player.tyres - progress.oneSetNight(this.state).wear));

      if (this.player.tyres <= 0.001) {
        this.flash('The set has let go');
        this.oneSetEnd();
      } else {
        this.flash(`One-set night · ${progress.oneSetNight(this.state).runs} runs`);
      }
    }

    // The crew chief calls the launch from the line: a hard one, a bog, a jump
    // start or a red light off the green.
    this.chiefCall(launch);

    // The side bet one of the regulars took on the pass is settled against the
    // clock it was called on, before anything else about the run.
    this.settleSideBet(time);

    // The run's clock and its speed through the trap, written beside what was
    // staked on it or the rung it was run for.
    const clock = typeof time === 'number' && time > 0
      ? ` · ${time.toFixed(2)}s${typeof trap === 'number' ? ` · ${trap} km/h` : ''}`
      : '';

    // A match race is two runs back to back, and the quicker of the two takes
    // the small stake put on it. The first run is only read off the line.
    if (match) {
      if (match.run === 1) {
        this.flash(`Run 1${clock}`);
        haptic('checkpoint');
        return;
      }

      const paid = match.won ? 0 : Math.min(this.state.cash, match.stake);
      this.state.cash = Math.max(0, this.state.cash
        + (match.won ? match.stake : -paid));
      if (match.won) progress.recordMoney(this.state, 'races', match.stake);
      progress.saveProgress(this.state);
      this.refreshChips();

      this.police.addHeat(0.8);
      this.shake = Math.max(this.shake, 0.3);
      this.flash(match.won
        ? `The match · +$${match.stake.toLocaleString('en-US')}${clock}`
        : `The match · −$${paid.toLocaleString('en-US')}${clock}`);
      haptic(match.won ? 'victory' : 'crash');
      return;
    }

    // The quickest pass ever through the trap is kept with the career, and the
    // car that made it for the trophy case.
    if (typeof trap === 'number' && trap > 0) {
      progress.setTrapBest(this.state, trap, progress.activeCar(this.state).name);
    }

    // The split at sixty feet off the line is kept with the career when it is the
    // quickest ever run, so a launch that spins off the green is read there.
    if (typeof sixty === 'number' && sixty > 0) {
      progress.setSixtyBest(this.state, sixty);
    }

    // The quickest quarter mile ever run there is kept with the car that ran
    // it and the line it was taken on, so it can be replayed as a ghost: the
    // board past the finish line flashes, and the DJ calls it out.
    const beaten = typeof time === 'number' && time > 0
      && progress.setStripBest(this.state, time,
        progress.activeCar(this.state).name, this.drag.stripPath);

    if (beaten) {
      this.drag.flashBoard();
      this.chatter.announce('strip');
    }

    // A good run is shot by the photographer at the finish line: a win, or a new
    // best quarter mile, is kept in the album with the strip and the clock.
    if (typeof time === 'number' && time > 0 && (beaten || (won && !test))) {
      this.stripShot('quarter mile', time);
    }

    // The tower prints a slip of the run whatever it was run for — a rung, a
    // round of the bracket, money on the line or a solo run on the test and
    // tune night — with the clock, the trap, the reaction and the gap to the
    // car in the other lane, kept with the career.
    if (typeof time === 'number' && time > 0) {
      progress.addTimeSlip(this.state, {
        time,
        trap: typeof trap === 'number' ? trap : 0,
        reaction: typeof reaction === 'number' ? reaction : null,
        gap: typeof rival === 'number' ? rival - time : null,
        car: progress.activeCar(this.state).name,
        weight,
        sixty,
        sealed: progress.sealedNight(this.state).on
      });
    }

    if (test) {
      // The test and tune night: no rival runs beside the car and nothing is
      // staked, so the run is only the clock it stopped at.
      progress.saveProgress(this.state);
      this.drag.drawLadder();

      this.police.addHeat(0.8);
      this.shake = Math.max(this.shake, 0.3);
      this.flash(`Solo run${clock}`);
      haptic('checkpoint');
      return;
    }

    if (rung) {
      // A rung of the ladder: nothing is staked on it, and the ladder pays.
      // A rung lost is still the rung to run, so it is there to be taken.
      if (won) {
        this.state.cash += rung.purse;
        progress.recordMoney(this.state, 'races', rung.purse);
        progress.winLadder(this.state, time);

        // A rung taken is put up over the strip.
        this.stripFireworks();
      } else {
        progress.loseLadder(this.state);
      }

      // The board beside the tree is written again for the rung now on.
      this.drag.drawLadder();

      this.police.addHeat(0.8);
      this.shake = Math.max(this.shake, 0.3);
      this.refreshChips();
      this.flash(won
        ? `+$${rung.purse.toLocaleString('en-US')}${clock}`
        : `${rung.name} held the rung${clock}`);
      haptic(won ? 'victory' : 'crash');
      return;
    }

    if (bracket) {
      // A round of the bracket: its runs are won one at a time, and the final
      // pays a purse the top of the ladder does not.
      if (won) {
        progress.winBracket(this.state);
        const after = progress.bracketInfo(this.state);

        if (after.round) {
          this.flash(`${bracket.name} won${clock}`);
          haptic('checkpoint');
        } else {
          this.state.cash += after.purse;
          progress.recordMoney(this.state, 'races', after.purse);
          this.flash(`Bracket won · +$${after.purse.toLocaleString('en-US')}${clock}`);
          haptic('victory');
        }
      } else {
        progress.loseBracket(this.state);
        this.flash(`Out of the bracket${clock}`);
        haptic('crash');
      }

      // The board beside the tree is drawn again for the round now on.
      this.drag.drawLadder();

      this.police.addHeat(0.8);
      this.shake = Math.max(this.shake, 0.3);
      this.refreshChips();
      return;
    }

    if (champion) {
      // The champion at the top of the ladder: nothing is staked on the run and
      // his own purse is paid on a win. A run lost leaves him there to be taken
      // on again, with the ladder still cleared under him.
      const info = progress.championInfo(this.state);

      this.police.addHeat(0.8);
      this.shake = Math.max(this.shake, 0.3);

      if (won) {
        progress.winChampion(this.state);
        this.state.cash += info.purse;
        progress.recordMoney(this.state, 'races', info.purse);
        progress.saveProgress(this.state);

        // The board beside the roller door hangs the trophy straight away.
        this.trophyWall.refresh();

        // The championship is put up over the strip.
        this.stripFireworks();

        this.flash(`Champion · +$${info.purse.toLocaleString('en-US')}${clock}`);
        haptic('victory');
      } else {
        this.flash(`The champion held it${clock}`);
        haptic('crash');
      }

      // The board beside the tree is drawn again with the champion off it.
      this.drag.drawLadder();
      this.refreshChips();
      return;
    }

    const paid = won ? 0 : Math.min(this.state.cash, stake);
    this.state.cash = Math.max(0, this.state.cash + (won ? stake : -paid));
    if (won) progress.recordMoney(this.state, 'races', stake);
    progress.saveProgress(this.state);
    this.refreshChips();

    this.police.addHeat(0.8);
    this.shake = Math.max(this.shake, 0.3);
    this.flash(won
      ? `+$${stake.toLocaleString('en-US')}${clock}`
      : `−$${paid.toLocaleString('en-US')}${clock}`);
    haptic(won ? 'victory' : 'crash');
  }

  /// The live score of a run in the lot, or nothing when no run is going.
  driftReadout(score) {
    this.driftEl.textContent = score === null || score === undefined
      ? ''
      : `Drift ${score.toLocaleString('en-US')}`;
  }

  /// A run is over: the score is paid out, and the lot keeps the best of them.
  driftRunFinished({ score, beaten }) {
    if (beaten) progress.setDriftBest(this.state, score);

    const cash = this.driftLot.payout(score);
    this.state.cash += cash;
    progress.recordMoney(this.state, 'races', cash);
    progress.saveProgress(this.state);
    this.refreshChips();

    this.flash(`+$${cash.toLocaleString('en-US')}`);
    haptic('cash');
  }

  /// The live score of the burnout in the box, or nothing when none is going.
  burnoutReadout(score) {
    this.driftEl.textContent = score === null || score === undefined
      ? ''
      : `Burnout ${score.toLocaleString('en-US')}`;
  }

  /// The burnout is over: the crowd's score is paid a small purse, and the lot
  /// keeps the best of them for its board.
  burnoutFinished({ score, beaten }) {
    if (beaten) progress.setBurnoutBest(this.state, score);

    const cash = this.driftLot.burnoutPayout(score);
    this.state.cash += cash;
    progress.recordMoney(this.state, 'races', cash);
    progress.saveProgress(this.state);
    this.refreshChips();

    this.flash(`+$${cash.toLocaleString('en-US')}`);
    haptic('cash');
  }

  /// A kid at the lights wants to run two blocks for money.
  offerStreetRace(stakes, name) {
    this.closeChallengePrompt();
    haptic('tick');

    this.challengePanel = panels.showChallengePrompt({
      name,
      stakes,
      cash: this.state.cash,
      onPick: (index) => {
        this.challengePanel = null;
        const stake = stakes[index];
        if (this.state.cash < stake) return;
        if (this.challenge.accept(stake)) {
          this.flash('Go');
          haptic('checkpoint');
        }
      },
      onDismiss: () => {
        this.challengePanel = null;
        this.challenge.decline();
      }
    });
  }

  /// Settled either way: the stake changes hands, and the noise of it is what
  /// the police remember.
  streetRaceResult({ won, stake }) {
    const payout = won ? stake : -Math.min(this.state.cash, stake);
    this.state.cash = Math.max(0, this.state.cash + payout);
    if (won) progress.recordMoney(this.state, 'races', stake);
    progress.saveProgress(this.state);
    this.refreshChips();

    this.police.addHeat(0.6);
    this.shake = Math.max(this.shake, 0.25);
    this.flash(won ? `+$${stake.toLocaleString('en-US')}` : `−$${stake.toLocaleString('en-US')}`);
    haptic(won ? 'cash' : 'crash');
  }

  closeChallengePrompt() {
    if (!this.challengePanel) return;
    this.challengePanel.close();
    this.challengePanel = null;
  }

  closeChallenge() {
    this.closeChallengePrompt();
    this.challenge.cancel();
  }

  policeEvent(type, data) {
    if (type === 'heat') {
      this.flash(`Heat ${data.bars}`);
      haptic('checkpoint');
      return;
    }

    if (type === 'chase') {
      this.chatter.announce('chase');
      return;
    }

    if (type === 'busted') {
      // Nothing of the player's is out there on a test drive, so the police
      // just end it and hand the car back at the shop.
      if (this.testDrive) {
        this.endTestDrive(true);
        haptic('crash');
        return;
      }

      const fine = Math.min(this.state.cash, Math.round(350 + data.heat * 450));
      this.state.cash -= fine;
      progress.recordMoney(this.state, 'fines', fine);

      // The car goes to the yard as well, unless it is the only one there is,
      // in which case it stays and the fine is the whole of it.
      const taken = progress.impoundCar(this.state, this.state.active);
      progress.saveProgress(this.state);

      this.player.vx = 0;
      this.player.vz = 0;
      this.player.speed = 0;
      this.shake = 0.7;

      if (taken > 0) {
        this.impound.refresh();
        this.player = this.createPlayerCar(this.player);
        this.flash(`Impounded · $${taken.toLocaleString('en-US')}`);
      } else {
        this.flash(`Busted · −$${fine.toLocaleString('en-US')}`);
      }

      this.refreshChips();
      haptic('crash');
      this.chatter.announce('bust');
      return;
    }

    if (type === 'escaped') {
      this.flash('Lost them');
      haptic('cash');
    }
  }

  /// The engine note, the tyres and the nitrous follow the car itself, so the
  /// sound is one more thing that is only read, never written twice.
  /// Flies the helicopter and tells the cruisers whether its light is on the
  /// car, which is what stops them losing it.
  updateHelicopter(dt, roaming) {
    this.helicopter.update(dt, roaming);
    this.police.spotted = this.helicopter.lit;
  }

  /// A few seconds before the sky turns, the DJ calls the change coming over
  /// the radio, so a wet road is heard about before it is driven on.
  updateForecast() {
    const next = this.weather.next;
    const key = `${this.weather.phase}>${next}`;

    if (this.weather.remaining > FORECAST || this.forecastFor === key) return;

    this.forecastFor = key;
    this.chatter.say(this.forecastLine(next));
  }

  /// What the DJ says about the sky that is on its way, and what the road will
  /// be like when it arrives.
  forecastLine(next) {
    if (next === 'rain') {
      return 'Rain on the way in a few seconds. The road goes slick and the stops get long, so back off or get that lap in now.';
    }

    if (next === 'night') {
      return 'Night coming down in a few seconds. Lights on, and the streets go quiet.';
    }

    return 'Sunset in a few seconds. Dry road and the best light of the night.';
  }

  /// The scanner: which way the nearest cruiser lies, how far off it is and
  /// whether it is closing, read out with the helicopter over the chase.
  updateScanner(dt) {
    const player = this.player;

    // Where a thing stands against the nose of the car: 0 ahead, 4 behind.
    const sectorTo = (x, z) => {
      const turned = Math.atan2(x - player.position.x, z - player.position.z) - player.heading;
      const wrapped = Math.atan2(Math.sin(turned), Math.cos(turned));
      return ((Math.round(wrapped / (Math.PI / 4)) % 8) + 8) % 8;
    };

    const nearest = this.police.nearest();
    let distance = 0;

    if (nearest) {
      distance = Math.round(
        Math.hypot(nearest.x - player.position.x, nearest.z - player.position.z)
      );
    }

    // Closing or falling back, measured over a second rather than a frame.
    this.trendTimer += dt;
    if (this.trendTimer > 1) {
      this.trendTimer = 0;

      if (this.lastPoliceDistance !== null) {
        const change = distance - this.lastPoliceDistance;
        this.policeTrend = change < -2 ? 'closing' : change > 2 ? 'falling back' : 'holding';
      }

      this.lastPoliceDistance = distance;
    }

    // A short beep when one gets within a street.
    if (distance > 0 && distance < 45) {
      if (this.beepArmed) {
        this.beepArmed = false;
        this.audio.beep();
      }
    } else if (distance === 0 || distance > 55) {
      this.beepArmed = true;
    }

    const air = this.helicopter.out
      ? {
        sector: sectorTo(this.helicopter.x, this.helicopter.z),
        distance: Math.round(Math.hypot(
          this.helicopter.x - player.position.x,
          this.helicopter.z - player.position.z
        )),
        lit: this.helicopter.lit
      }
      : null;

    this.scanner.update({
      sector: nearest ? sectorTo(nearest.x, nearest.z) : null,
      distance,
      trend: this.policeTrend,
      air
    });
  }

  /// The band on the stage at the strip is heard out over the engine from the
  /// line: it plays between runs on a strip night, goes quiet the moment the
  /// tree drops, and fades down the strip with the distance from the stage.
  updateBand(frozen) {
    if (frozen || this.mode !== 'roam' || !this.drag.bandPlaying) {
      this.audio.setBand(0);
      return;
    }

    const stage = this.drag.bandstand;
    const dx = this.player.position.x - stage.x;
    const dz = this.player.position.z - stage.z;

    this.audio.setBand(Math.max(0, 1 - Math.hypot(dx, dz) / 140));
  }

  updateAudio(dt, frozen) {
    if (!this.audio) return;

    // The band on the stage at the strip is heard out over the engine.
    this.updateBand(frozen);

    if (frozen) {
      this.audio.update(dt, { revs: 0, drift: 0, boosting: false });
      return;
    }

    const player = this.player;
    const top = Math.max(1, player.stats.topSpeed);

    // On the line at the strip the two-step is heard over a car standing still.
    const revs = Math.max(Math.min(1, Math.abs(player.speed) / top), this.drag.engineRevs);
    const drifting = Math.abs(player.speed) > 10 && Math.abs(player.lateral) > 5
      ? Math.min(1, Math.abs(player.lateral) / 16)
      : 0;

    this.audio.update(dt, {
      revs,
      drift: drifting,
      boosting: player.boosting,
      missing: !!player.missing
    });
  }

  updateHUD(dt) {
    this.hudTimer += dt;
    if (this.hudTimer < 0.1) return;
    this.hudTimer = 0;

    const player = this.player;
    const kmh = Math.round(Math.abs(player.speed) * 3.6);
    this.speedEl.textContent = String(kmh);
    this.nitroFill.style.width = `${Math.round(player.nitro * 100)}%`;
    this.nitroFill.style.background = player.boosting
      ? 'linear-gradient(90deg, #7df2ff, #39a8ff)'
      : 'linear-gradient(90deg, #ffd479, #ff8a3d)';

    // The tank, amber under a quarter of it and red when there is nothing in it.
    const fuel = Math.max(0, Math.min(1, player.fuel));
    this.fuelFill.style.width = `${Math.round(fuel * 100)}%`;
    this.fuelFill.style.background = fuel <= 0.004
      ? 'linear-gradient(90deg, #ff5a3d, #c81f1f)'
      : fuel < 0.25
        ? 'linear-gradient(90deg, #ffb03d, #ff8a1f)'
        : 'linear-gradient(90deg, #ffe9b8, #ffc23d)';

    // The tyres under it, once they are past half worn.
    const tread = Math.max(0, Math.min(1, player.tyres));
    const worn = tread < 0.5 ? `Tyres · ${Math.round(tread * 100)}% tread` : '';
    if (this.treadEl.textContent !== worn) this.treadEl.textContent = worn;

    // The pyrometer: how warm the rubber under it has been worked, from the cold
    // air of the morning, read as a number beside cold, warm and hot.
    const heat = Math.max(0, Math.min(1, player.tyresHeat ?? 0));
    const temp = tyreTemp(heat);
    const warmth = `Tyres · ${temp}°C · ${heat < 0.2 ? 'Cold' : heat < 0.6 ? 'Warm' : 'Hot'}`;

    if (this.warmEl.textContent !== warmth) {
      this.warmEl.textContent = warmth;
      this.warmEl.style.color = heat < 0.2
        ? 'rgba(247, 241, 255, 0.45)'
        : heat >= TYRE_BOIL ? '#ff5a3d' : heat < 0.6 ? '#ffd479' : '#ff8a3d';
    }

    // The pressures the rear set is set at: a soft set hooks up off the line and
    // a hard one rolls quicker down the strip, read under the pyrometer.
    const pressure = progress.TYRE_PRESSURES.find(
      (option) => option.key === progress.pressureFor(this.state, this.state.active)
    );
    const pressed = pressure ? `Rear set · ${pressure.name}` : 'Rear set · Stock';

    if (this.pressureEl.textContent !== pressed) {
      this.pressureEl.textContent = pressed;
      this.pressureEl.style.color = !pressure || pressure.key === 'stock'
        ? 'rgba(247, 241, 255, 0.45)'
        : pressure.key === 'soft' ? '#7fd8ff' : '#ffd479';
    }

    // A few seconds out, the radio calls the sky that is on its way.
    this.updateForecast();

    // The tyres: what the road is like now, what it is about to be, and which
    // way the wind is blowing over it.
    const wet = this.surface.grip < 0.85;
    const coming = this.weather.remaining <= FORECAST ? this.weather.next : null;
    const road = coming
      ? `Tyres · ${wet ? 'Wet' : 'Dry'} › ${coming === 'rain' ? 'Wet' : 'Dry'}`
      : wet ? 'Tyres · Wet' : 'Tyres · Dry';
    const label = `${road} · Wind ${this.wind.compass}`;

    if (label !== this.wetShown) {
      this.wetShown = label;
      this.tyresEl.textContent = label;

      const raining = coming ? coming === 'rain' : wet;
      this.tyresEl.style.color = raining ? '#7fd8ff' : 'rgba(255, 232, 184, 0.62)';
    }

    if ((this.mode === 'race' || this.mode === 'countdown') && this.route) {
      const target = this.route.points[this.playerNext % this.route.points.length];
      const distance = Math.round(Math.hypot(target[0] - player.position.x, target[1] - player.position.z));
      this.objectiveEl.textContent =
        `Lap ${Math.min(this.lap, this.laps)}/${this.laps} · ${this.placeLabel()} · ${distance} m`;
    }

    this.enginePulse += dt;
    if (this.enginePulse > 0.16) {
      this.enginePulse = 0;
      hapticUpdate('engine', { intensity: 0.12 + Math.min(1, Math.abs(player.speed) / 55) * 0.65 });
    }

    const bars = Math.floor(this.police.heat + 0.001);
    for (let i = 0; i < this.heatSegments.length; i += 1) {
      this.heatSegments[i].classList.toggle('on', i < bars);
    }

    const chasing = this.police.cruisers.length > 0;
    this.heatWrap.classList.toggle('chasing', chasing);
    if (chasing) {
      this.chaseEl.textContent = `Break away ${Math.ceil(Math.max(0, 20 - this.police.escape))}s`;
    } else if (this.chaseEl.textContent) {
      this.chaseEl.textContent = '';
    }

    const checkpoint = this.route
      ? {
        x: this.route.points[this.playerNext % this.route.points.length][0],
        z: this.route.points[this.playerNext % this.route.points.length][1]
      }
      : null;

    this.minimap.draw({
      route: this.route ? this.route.points : null,
      checkpoint,
      rival: this.nearestRival(),
      pickup: this.mode === 'roam' ? this.pickups.nearest(player) : null,
      strip: this.drag.returnLine,
      player: { x: player.position.x, z: player.position.z, heading: player.heading }
    });

    // A tank run dry is said once, as the throttle gives up on it.
    const dry = player.fuel <= 0.002;
    if (dry !== this.dryShown) {
      this.dryShown = dry;

      if (dry) {
        this.flash('Tank dry · find fuel');
        haptic('impact');
      }
    }

    this.updateVanButton();
    this.updateCanButton();
    this.updateTowButton();
    this.updateTacho();
    this.updateBracketButton();
    this.updateOneSetButton();
    this.updateSealedButton();
    this.updateProButton();
    this.updateDialButton();
    this.updateMatchButtons();
    this.updateBetButton();
    this.updateRideButton();
    this.updateSlalomReadout();
    this.updateMileReadout();
  }

  update(dt) {
    this.time += dt;

    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
      if (this.flashTimer <= 0) this.flashEl.classList.remove('show');
    }

    const frozen = this.mode === 'paused' || this.mode === 'garage' ||
      this.mode === 'story' || this.mode === 'results' || this.mode === 'map' ||
      this.mode === 'photo' || this.mode === 'album' || this.mode === 'market'
      || this.mode === 'fuel';

    // The gauge is on the screen only while the car is being driven: it goes
    // away in the garage, in photo mode and behind any card.
    const gauge = !frozen;
    if (gauge !== this.gaugeShown) {
      this.gaugeShown = gauge;
      this.fuelWrap.style.display = gauge ? '' : 'none';
    }

    // The sky keeps its colour while a card is up, but the clock stops.
    this.weather.update(frozen ? 0 : dt);

    // The wind swings round and gusts on, but a card up holds it where it is.
    this.wind.update(frozen ? 0 : dt);

    // The shop door keeps rolling whether or not the garage card is up, and
    // parking in the forecourt can put the card up right here.
    this.forecourt.update(dt, this.mode === 'roam');

    // The stalls are out on their night, and stopping in front of them opens
    // the market.
    this.market.update(dt, this.mode === 'roam');

    // The gas station on the strip: stood on the apron, the pumps open. Not
    // while the car is on the hook of the tow truck, which is dragging it there.
    this.gas.update(dt, this.mode === 'roam' && !this.tow.towing);

    // The mechanic drives in to a car he has been called out to, and goes home
    // again the moment the car is driven off.
    this.van.update(dt, this.mode === 'roam');

    // The ramp on the harbor docks: the car climbs it, flies and comes down.
    this.ramp.update(dt, this.mode === 'roam');

    // The rubber the rear tyres leave when they break loose, and the scuffs
    // fading back into the road behind the car.
    this.skids.update(dt, this.mode === 'roam' || this.mode === 'race'
      || this.mode === 'countdown');

    // What comes off the cars: the smoke and the dust, carried down the
    // street by the wind, thinned out as they go and scattered by a car driven
    // through them.
    this.plume.update(dt, this.wind, this.mode === 'roam' || this.mode === 'race'
      || this.mode === 'countdown');

    // The clock over the mile, counting up from the line at the strip.
    this.mile.update(dt, this.mode === 'roam');

    // The ghost of the best mile, taken round the harbor with the car, so the
    // mile has something to chase.
    if (this.mile.busy) this.mileGhost.update(dt);
    else this.mileGhost.hide();

    // The slalom down Crenshaw: the cones, the clock over them, and the line
    // the run is taken from.
    this.slalom.update(dt, this.mode === 'roam');

    // Rain on the glass, in the hood and bumper views only.
    this.glass.update(dt, {
      wet: this.surface.wet ?? 0,
      hood: this.view === 'hood',
      active: this.view !== 'chase'
        && (this.mode === 'roam' || this.mode === 'race' || this.mode === 'countdown')
    });

    // The city talks over whatever else is happening.
    this.chatter.update(dt);

    // In photo mode the city stands still and the camera is where the drag
    // left it, so nothing here is allowed to touch either of them.
    if (this.mode === 'photo') return;

    if (this.mode === 'paused' || this.mode === 'garage' || this.mode === 'story'
        || this.mode === 'results' || this.mode === 'map' || this.mode === 'album'
        || this.mode === 'market' || this.mode === 'fuel') {
      this.updateAudio(dt, true);
      this.updateCamera(dt, true);
      return;
    }

    this.updateAudio(dt, false);

    const control = this.input.read();

    if (this.mode === 'countdown') {
      this.countdown -= dt;
      this.player.update(dt, { throttle: 0, brake: 0, steer: 0 });
      this.updateTraffic(dt, false);
      this.pickups.update(dt, this.player, false);
      this.drag.update(dt, false);
      this.queue.update(dt, this.player, false);
      this.driftLot.update(dt, false);
      this.updateHelicopter(dt, false);
      this.police.update(dt, false, false);
      this.updateScanner(dt);
      this.updateCamera(dt);
      if (this.countdown <= 0) {
        this.mode = 'race';
        this.flash('Go');
        haptic('checkpoint');
        this.lapTime = 0;
        this.sampleTimer = 0;
        this.lapSamples = [];
        this.sampleLap();
        this.ghost.start();
      }
      this.updateHUD(dt);
      return;
    }

    if (this.mode === 'roam') {
      this.drivePlayer(dt, control);

      // A tank run dry: the tow truck drives in to the car and drags it onto
      // the forecourt at the pumps, so this is run after the car is driven.
      this.tow.update(dt, true);

      // Stopped at the mouth of the wash, the rollers take the car and pull it
      // through, so this is run after the car has been driven.
      this.wash.update(dt, true);

      // The camera on the strip reads every car that goes through its beam.
      this.speedCam.update(dt, !this.testDrive);
      this.crew.update(dt);
      this.meet.update(dt, true);
      this.drag.update(dt, true);
      // The pair off the street line up and run the quarter mile ahead of the
      // player, so the strip is busy before a run is made on it.
      this.queue.update(dt, this.player, true);
      this.driftLot.update(dt, true);
      if (!this.drag.busy) this.challenge.update(dt, this.traffic);
      this.updateTraffic(dt, true);
      this.pickups.update(dt, this.player, true);
      this.updateHelicopter(dt, true);
      this.police.update(dt, true, this.driftTimer > 0.3);
      this.updateScanner(dt);
      if (this.testDrive) this.tickTestDrive(dt);
      this.updateCamera(dt);
      this.updateHUD(dt);
      return;
    }

    this.drivePlayer(dt, control);
    this.updateTraffic(dt, false);
    this.pickups.update(dt, this.player, false);
    this.drag.update(dt, false);
    this.queue.update(dt, this.player, false);
    this.driftLot.update(dt, false);
    this.updateHelicopter(dt, false);
    this.police.update(dt, false, false);
    this.updateScanner(dt);

    // The lap clock and the line it is writing, for the next ghost.
    this.lapTime += dt;
    this.sampleTimer += dt;
    if (this.sampleTimer >= 0.1) {
      this.sampleTimer = 0;
      this.sampleLap();
    }
    this.ghost.update(dt);

    this.updateRace(dt);
    if (this.mode === 'race') {
      this.updateCoDriver(dt);
      this.updateCamera(dt);
      this.updateHUD(dt);
    }
  }

  resize(width, height) {
    this.baseFov = width < height ? 70 : 62;
    this.game.camera.fov = this.baseFov;
    this.game.camera.updateProjectionMatrix();
    this.mirror.resize(width, height);
  }

  /// The mirror over the top of the chase view: the road behind the car, drawn
  /// over the frame that was just rendered. It is taken away in the hood and
  /// bumper views, in photo mode, and behind every card.
  drawOverlays() {
    const driving = this.mode === 'roam' || this.mode === 'race'
      || this.mode === 'countdown';

    this.mirror.draw(this.view === 'chase' && driving);
  }

  // ---- keys for everything that is not driving ----------------------------

  attachKeys() {
    this.onKey = (event) => {
      if (event.repeat) return;
      const code = event.code;

      // The lights: the numbers pick the stake, Escape backs out of it.
      if (this.challengePanel) {
        if (code === 'Digit1' || code === 'Numpad1') {
          event.preventDefault();
          this.challengePanel.pick(0);
          return;
        }
        if (code === 'Digit2' || code === 'Numpad2') {
          event.preventDefault();
          this.challengePanel.pick(1);
          return;
        }
        if (code === 'Digit3' || code === 'Numpad3') {
          event.preventDefault();
          this.challengePanel.pick(2);
          return;
        }
        if (code === 'Escape') {
          event.preventDefault();
          this.challengePanel.dismiss();
          return;
        }
      }

      if (this.mode === 'photo') {
        if (code === 'Escape' || code === 'KeyC') {
          event.preventDefault();
          this.stopPhoto();
        }
        return;
      }

      if (this.calendarPanel) {
        if (code === 'Escape') {
          event.preventDefault();
          this.closeCalendar();
        }
        return;
      }

      if (this.dynoPanel) {
        if (code === 'Escape') {
          event.preventDefault();
          this.closeDyno();
        }
        return;
      }

      if (this.mapPanel) {
        if (code === 'Escape' || code === 'KeyM') {
          event.preventDefault();
          this.closeMap();
        }
        return;
      }

      if (this.panel) {
        if (code === 'Enter' || code === 'NumpadEnter') {
          event.preventDefault();
          const primary = this.panel.primary;
          if (primary) primary();
          return;
        }
        if (code === 'Escape') {
          event.preventDefault();
          if (this.panelDismiss) this.panelDismiss();
          return;
        }
        return;
      }

      if (code === 'Escape' || code === 'KeyP') {
        event.preventDefault();
        this.togglePause();
      } else if (code === 'KeyG') {
        event.preventDefault();
        this.openGarage();
      } else if (code === 'KeyR') {
        event.preventDefault();
        this.restartRun();
      } else if (code === 'KeyM') {
        event.preventDefault();
        this.openMap();
      } else if (code === 'KeyC') {
        event.preventDefault();
        this.startPhoto();
      } else if (code === 'KeyH') {
        event.preventDefault();
        this.soundHorn();
      } else if (code === 'KeyF') {
        event.preventDefault();
        this.flashLights();
      } else if (code === 'KeyJ') {
        event.preventDefault();
        this.tipCan();
      } else if (code === 'KeyV') {
        event.preventDefault();
        this.cycleView();
      } else if (code === 'KeyT') {
        event.preventDefault();
        this.matchPress();
      } else if (code === 'KeyN') {
        event.preventDefault();
        this.matchStartPress();
      } else if (code === 'KeyB') {
        event.preventDefault();
        this.betPress();
      } else if (code === 'KeyO') {
        event.preventDefault();
        this.ridePress();
      } else if (code === 'Enter') {
        event.preventDefault();
        this.startChapterRace();
      }
    };

    window.addEventListener('keydown', this.onKey);
  }

  dispose() {
    window.removeEventListener('keydown', this.onKey);
    this.stopPhoto();
    this.closeMap();
    this.closeCalendar();
    this.closeDaybook();
    this.closeLedger();
    this.closeFleet();
    this.closeDecals();
    this.closeRaceBuilder();
    this.closeDriverCard();
    this.closeSetup();
    this.closeAlbum();
    this.closeNightMarket();
    this.closeFuel();
    this.closeDyno();
    this.input.detach();
    this.audio.dispose();
    this.closePanel();
    this.closeChallenge();
    this.police.clear();
    this.ghost.dispose();
    this.mileGhost.dispose();
    this.drag.dispose();
    this.queue.dispose();
    this.coDriver.dispose();
    this.scanner.dispose();
    this.glass.dispose();
    this.mirror.dispose();
    this.crew.dispose();
    this.meet.dispose();
    this.helicopter.dispose();
    this.market.dispose();
    this.gas.dispose();
    this.wash.dispose();
    this.speedCam.dispose();
    this.van.dispose();
    this.tow.dispose();
    this.ramp.dispose();
    this.skids.dispose();
    this.plume.dispose();
    this.slalom.dispose();
    clearHUD();
    hapticStop('engine');
    this.clearRivals();
  }
}
