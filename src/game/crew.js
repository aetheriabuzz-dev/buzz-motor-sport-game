// The crew that rides with the player.
//
// Two cars out of the Buzz Motor Sport forecourt. There is no driving brain here
// and no physics: the crew rides the line the player has just driven, a little way
// back along it, so it is always on the road the player chose and never has to
// find its own way through the city. It drops back when the player opens it up,
// closes in at a cruise, and pulls up on either side when the player sits still
// at a light.

import * as THREE from 'three';
import { buildCar, createGlowMesh } from './carModel.js';
import { SHOP } from './city.js';
import { disposeSceneGraph } from '../scene.js';

// Who rides in them, and what they bring out of the shop.
const CREW = [
  { name: 'The lowrider', style: 'lowrider', color: 0x2f6f8a, accent: 0xffd166 },
  { name: 'The coupe', style: 'coupe', color: 0x8a2f4a, accent: 0xfff0c0 }
];

// How far back each of them sits on the line at a cruise, and how far out to its
// side: two cars staggered, the way a convoy runs.
const GAP = [9, 16];
const LANE = [-1.9, 1.9];

// Where they pull up when the player is standing still: one to each side.
const ALONGSIDE = [3.4, -3.4];

// The lamps on their noses: the light they run with, and the flash they give the
// player as they pull up alongside at a light — held for a moment, dark between,
// and held again, so it is read as two rather than as one long hold.
const LAMPS = 0.16;
const FLASH = { on: 0.16, off: 0.24, bright: 0.6 };

// The moment the player's own flash is answered in: a beat rather than a lamp of
// theirs coming on with the player's.
const ANSWER = 0.22;

// The police on the road: at a bar of heat with a cruiser coming on them either
// way the crew pulls out of the line to the kerb with their lamps off, and they
// fall in behind again once it has gone. How far off a cruiser counts as coming
// on them, how far out to the side they stand at the kerb, how far back along the
// line they drop to it, and how far past them it has to be gone before they pull
// back in.
const KERB = { near: 48, gone: 74, out: 5.2, back: 6 };

// The forecourt at the pumps: how long the crew sits there taking a fill of their
// own out of their own pockets before rolling back out onto the road.
const FUEL = 5;

// The wash on the strip: how long after the player the crew follow through the
// rollers, and how much road grime the paint of one of them takes on for every
// metre it follows behind, greying to the dust it was painted over.
const WASH = 2.6;
const GRIME = 0.00028;
const DUST = new THREE.Color(0x9a8d80);

// The motel off the strip: how many seconds the crew stand in a bay of its lot
// for behind the player, taking a room and resting the car, before rolling back
// out onto the road.
const ROOM = 4;

// The coffee at the diner on Crenshaw: how many seconds the crew stand at the
// counter for behind the player, the car resting there while it is bought.
const COFFEE = 4;

// The picture over: how long the second of them stands in its bay after the first
// has eased out of it, so they pull out of the rows one at a time and the last of
// them is still in the rows after the crowd has gone. How far a car has to roll
// out of its bay before it is back in the line with its lamps on, so one that is
// slow to pull out is left in the rows until it has rolled away.
const LEAVE = 0.6;
const ROLL = 5;

// The hazards of a car stood waiting at the kerb: how long each blink is held
// for, so the car is read from the road as waiting rather than as running.
const HAZARD = 0.45;

// The line is sampled rather than smoothed, so a corner is a corner.
const SAMPLE = 0.28;
const KEEP = 260;

export class Crew {
  constructor({ scene, getPlayer, onFlash, onPump, onKerb, getPolice }) {
    this.scene = scene;
    this.getPlayer = getPlayer;

    // The horn of the crew on the audio, played as their lamps come up, so the
    // flash is heard as well as seen from the line.
    this.onFlash = onFlash;

    // The fill they take at the pumps on the audio, played as they pull onto the
    // forecourt in a bay behind the player.
    this.onPump = onPump;

    // The police on the road, so a cruiser coming past is seen by them.
    this.getPolice = getPolice;

    // The kerb they pull to for a cruiser on the road, so the logbook in the
    // garage writes the pull-over down as it happens.
    this.onKerb = onKerb ?? null;

    this.out = false;
    this.idle = 0;
    this.sampleTimer = 0;
    this.trail = [];

    // Whether the crew has pulled out of the line to the kerb with a cruiser on
    // the road, their lamps off until it has gone.
    this.pulled = false;

    // The cars stood with their hazards going, blinking, and what is left of the
    // blink: one of them waiting outside the yard for the player has them on.
    this.hazards = new Set();
    this.blink = 0;

    // The fill of their own at the pumps: what is left of the few moments they
    // stand on the forecourt for, and the bays they take there.
    this.fuelling = 0;
    this.bays = [];

    // The wash: what is left of the few moments the crew follow the player
    // through the rollers in, out on the road behind them.
    this.washing = 0;

    // The room at the motel: what is left of the few moments they stand in a bay
    // of the lot for, and the bays they take there.
    this.rooming = 0;
    this.rooms = [];

    // The coffee at the diner: what is left of the few moments they stand at the
    // counter for, and the bays they take there.
    this.coffee = 0;
    this.counter = [];

    // The rows at the drive-in, or null while they are not stood in them: the bay
    // each of them is parked in for the picture, with their lamps off.
    this.picture = null;

    // Whether the picture is over and they are pulling out of the rows one at a
    // time: the last of them is still in the rows after the crowd has gone.
    this.leaving = false;

    // The night it last rode: the week the career is in when a car is called
    // out, so the board reads when each of them was last out on the road.
    this.night = 0;

    // The flash of the headlights: what is left of it, whether they have
    // flashed since they pulled up, and whether they were alongside the frame
    // before — so the flash goes again only on a second pull up.
    this.flash = 0;
    this.flashed = false;
    this.alongside = false;

    // The beat before they answer the player's own flash, so the two flashes are
    // a conversation rather than a lamp of theirs coming on with theirs.
    this.answer = 0;

    this.cars = CREW.map((entry, index) => {
      const model = buildCar({ style: entry.style, color: entry.color, accent: entry.accent });

      // Headlights on: the crew is seen coming before it is heard. One beam
      // material per car, so this only brightens these two.
      for (const beam of model.beams) {
        beam.visible = true;
        beam.material.opacity = LAMPS;
      }

      model.group.visible = false;
      this.scene.add(model.group);

      return {
        index,
        group: model.group,
        wheels: model.wheels,
        // What they wear: the body, the stripe and the rims, painted to match
        // the car the player is driving, and the light under it.
        paint: model.paint,
        trim: model.trim,
        // The paint as it was painted, under the road grime on it now.
        paintBase: model.paint.color.clone(),
        trimBase: model.trim.color.clone(),
        grime: 0,
        grimeShown: 0,
        width: model.width,
        length: model.length,
        // What it has done on the road: the night it last rode, the laps of the
        // city it has followed, the farthest it has been left behind and how far
        // it has travelled behind the player.
        name: entry.name,
        out: false,
        night: null,
        laps: 0,
        farthest: 0,
        travel: 0,
        // The bay it is stood in while the picture is over: what is left of its
        // moment there before it eases out, and the row it pulls out of once it
        // has rolled away from it, so the last of them is left in the rows.
        row: null,
        leave: 0,
        glow: null,
        glowMesh: null,
        x: SHOP.x,
        z: SHOP.front + 2,
        heading: 0,
        spin: 0
      };
    });

    this.parkAll();
  }

  /// Out of the forecourt, or home again. Returns whether they are riding.
  toggle() {
    if (this.out) {
      this.sendHome();
      return false;
    }

    this.call();
    return true;
  }

  call() {
    this.out = true;
    this.idle = 0;
    this.sampleTimer = 0;
    this.trail.length = 0;
    this.parkAll();

    // Out on the road again with the light they run with rather than a flash
    // left over from the last time the player pulled up at a light.
    this.flash = 0;
    this.flashed = false;
    this.alongside = false;
    this.answer = 0;
    this.pulled = false;
    this.fuelling = 0;
    this.bays = [];
    this.washing = 0;
    this.rooming = 0;
    this.rooms = [];
    this.coffee = 0;
    this.counter = [];
    this.picture = null;
    this.leaving = false;
    this.hazards.clear();
    this.blink = 0;

    for (const car of this.cars) {
      car.out = true;
      car.night = this.night;
      car.group.visible = true;
      car.row = null;
      car.leave = 0;
      for (const beam of car.beams) {
        beam.visible = true;
        beam.material.opacity = LAMPS;
      }
    }

    // The line starts where the player stands, so the two of them come to it.
    this.seed();
  }

  sendHome() {
    this.out = false;
    this.idle = 0;
    this.trail.length = 0;
    this.flash = 0;
    this.flashed = false;
    this.alongside = false;
    this.answer = 0;
    this.pulled = false;
    this.fuelling = 0;
    this.bays = [];
    this.washing = 0;
    this.rooming = 0;
    this.rooms = [];
    this.coffee = 0;
    this.counter = [];
    this.picture = null;
    this.leaving = false;
    this.hazards.clear();
    this.blink = 0;

    for (const car of this.cars) {
      car.out = false;
      car.row = null;
      car.leave = 0;
    }
    this.parkAll();
  }

  /// One of the two is called out of the forecourt on its own, and comes across
  /// the city to the line the player has taken. Returns whether it was called.
  callCar(index) {
    const car = this.cars.find((entry) => entry.index === index);
    if (!car || car.out) return false;

    car.out = true;
    car.night = this.night;
    car.group.visible = true;
    for (const beam of car.beams) {
      beam.visible = true;
      beam.material.opacity = LAMPS;
    }
    this.out = true;

    // Coming out of the shop door it is not alongside the player, so it can
    // flash at them the next time it pulls up.
    this.alongside = false;

    // The line starts with the player when there is nothing on it yet.
    if (this.trail.length === 0) this.seed();

    return true;
  }

  /// One of the two goes home under the shop door on its own, and the other one
  /// keeps the road. Returns whether it was sent home.
  homeCar(index) {
    const car = this.cars.find((entry) => entry.index === index);
    if (!car || !car.out) return false;

    car.out = false;
    car.row = null;
    car.leave = 0;
    this.park(car);

    // The crew is out while either of them is still on the road.
    this.out = this.cars.some((entry) => entry.out);
    if (!this.out) this.trail.length = 0;

    return true;
  }

  /// A lap of the course has been run: every car out on the road has followed
  /// the player round it one more, which the board counts.
  lap() {
    for (const car of this.cars) if (car.out) car.laps += 1;
  }

  /// One of them is stood with its hazards going, or they are put out again: the
  /// lamps of that car blink on and off where it stands, so a car waiting
  /// outside the yard is read from the road as waiting rather than as running.
  hazard(index, on = true) {
    const car = this.cars.find((entry) => entry.index === index);
    if (!car) return;

    if (on) {
      this.hazards.add(index);
    } else {
      this.hazards.delete(index);
    }

    this.blink = 0;

    for (const beam of car.beams) {
      beam.visible = true;
      beam.material.opacity = LAMPS;
    }
  }

  /// The hazards of the cars stood waiting: their lamps blink, held on and then
  /// off again, over the light they run with rather than instead of it.
  updateHazards(dt) {
    if (this.hazards.size === 0) return;

    this.blink = (this.blink + dt) % (HAZARD * 2);
    const lit = this.blink < HAZARD;

    for (const index of this.hazards) {
      const car = this.cars.find((entry) => entry.index === index);
      if (!car || !car.out) continue;

      for (const beam of car.beams) beam.material.opacity = lit ? FLASH.bright : LAMPS * 0.35;
    }
  }

  /// The car of the two that is nearest the player, which is the one leading
  /// the line and the one a shot of the crew has at the front of it, or null
  /// while they are both home.
  nearestCar() {
    const player = this.getPlayer();
    let best = null;
    let away = Infinity;

    for (const car of this.cars) {
      if (!car.out) continue;

      const distance = Math.hypot(car.x - player.position.x, car.z - player.position.z);
      if (distance < away) {
        away = distance;
        best = car;
      }
    }

    return best;
  }

  /// The crew is painted the way the car the player is driving is: their bodies
  /// in its colour, the stripe and the rims in its accent, and the same pool of
  /// light under them if the paint bay fitted an underglow to it. Repainting in
  /// the bay repaints them where they stand.
  setPaint({ color, accent, glow } = {}) {
    for (const car of this.cars) this.setCarPaint(car.index, { color, accent, glow });
  }

  /// One of them is painted the way the car it rides in is: the body in its
  /// colour, the stripe and the rims in its accent, and the same pool of light
  /// under it if an underglow was fitted to that car. Repainting in the bay
  /// repaints it where it stands.
  setCarPaint(index, { color, accent, glow } = {}) {
    const car = this.cars.find((entry) => entry.index === index);
    if (!car) return;

    const wanted = typeof glow === 'number' ? glow : null;

    // The paint as it is painted now, with the road grime on it underneath.
    if (typeof color === 'number') car.paintBase.setHex(color);
    if (typeof accent === 'number') car.trimBase.setHex(accent);
    this.finish(car);

    if (car.glow === wanted) return;

    car.glow = wanted;
    this.fitGlow(car, wanted);
  }

  /// The finish on the paint of one of them: the road grime greying it over the
  /// colour it was painted in, which the wash takes back off where it stands.
  finish(car) {
    const grime = car.grime ?? 0;

    car.paint.color.copy(car.paintBase).lerp(DUST, grime * 0.55);
    car.trim.color.copy(car.trimBase).lerp(DUST, grime * 0.6);
  }

  /// The light under one of them, or none at all.
  fitGlow(car, color) {
    if (car.glowMesh) {
      car.group.remove(car.glowMesh);
      car.glowMesh.geometry.dispose();
      if (car.glowMesh.material.map) car.glowMesh.material.map.dispose();
      car.glowMesh.material.dispose();
      car.glowMesh = null;
    }

    if (typeof color !== 'number') return;

    car.glowMesh = createGlowMesh(color, car.width, car.length);
    car.group.add(car.glowMesh);
  }

  /// The crew is stood beside the car for the camera in the shop: both of them
  /// are brought out of the forecourt and parked nose in, one along either side
  /// of the car, with their headlights on, and they wait there until the camera
  /// is put back and they are sent home again.
  standBeside(player) {
    if (!this.cars.every((car) => car.out)) this.call();

    // Standing at the car, they are put down along either side of it at once
    // rather than driving across the forecourt to it.
    this.idle = 1;
    this.trail.length = 0;
    this.seed();

    // Stood beside the car for the camera they are already alongside, so the
    // lamps are not flashed at the player being photographed with them.
    this.flash = 0;
    this.alongside = true;

    for (const car of this.cars) {
      const spot = this.beside(player, ALONGSIDE[car.index]);

      car.x = spot.x;
      car.z = spot.z;
      car.heading = spot.heading;
      car.group.position.set(car.x, 0, car.z);
      car.group.rotation.y = spot.heading;
      car.group.visible = true;
    }
  }

  /// The player was put down somewhere else: the crew stands behind them rather
  /// than driving across the city to catch up.
  regroup() {
    if (!this.out) return;

    this.idle = 0;
    this.trail.length = 0;
    this.seed();

    // Put down somewhere else, they are back behind the car, so they flash at
    // the player the next time they pull up alongside.
    this.flash = 0;
    this.flashed = false;
    this.alongside = false;

    const player = this.getPlayer();
    const heading = player.heading;
    const forwardX = Math.sin(heading);
    const forwardZ = Math.cos(heading);
    const rightX = Math.cos(heading);
    const rightZ = -Math.sin(heading);

    for (const car of this.cars) {
      if (!car.out) continue;

      const back = GAP[car.index] + 4;
      car.x = player.position.x - forwardX * back + rightX * LANE[car.index];
      car.z = player.position.z - forwardZ * back + rightZ * LANE[car.index];
      car.heading = heading;
      car.group.position.set(car.x, 0, car.z);
      car.group.rotation.y = heading;
      car.group.visible = true;
    }
  }

  update(dt) {
    if (!this.out) {
      for (const car of this.cars) car.group.visible = false;
      this.flash = 0;
      this.flashed = false;
      this.alongside = false;
      this.answer = 0;
      this.pulled = false;
      this.washing = 0;
      this.rooming = 0;
      this.rooms = [];
      return;
    }

    const player = this.getPlayer();
    const speed = Math.abs(player.speed);

    this.sampleTimer -= dt;
    if (this.sampleTimer <= 0) {
      this.sampleTimer = SAMPLE;
      this.record(player);
    }

    // The player standing still at a light gets the crew along either side, unless
    // they are stood in the rows at the drive-in for the picture.
    this.idle = speed < 1.5 ? this.idle + dt : 0;
    const alongside = this.idle > 0.9 && !this.picture;

    // Pulled up alongside at a light, they flash their headlights at the player
    // twice, and again only once they have fallen back and come alongside a
    // second time rather than every time the car is sat still.
    if (!alongside) {
      this.alongside = false;
      this.flashed = false;
    } else if (!this.alongside && !this.flashed) {
      this.alongside = true;
      this.flashed = true;
      this.flashUp();
    }

    // The faster the player goes, the further back the crew is left.
    const back = Math.min(38, GAP[0] + speed * 0.5);

    // A fill of their own at the pumps: they roll back out onto the road a few
    // moments later, and leave the forecourt after it.
    if (this.fuelling > 0) {
      this.fuelling = Math.max(0, this.fuelling - dt);
      if (this.fuelling === 0) this.bays = [];
    }

    // A room at the motel: they stand in the lot for a few moments and roll back
    // out onto the road after it.
    if (this.rooming > 0) {
      this.rooming = Math.max(0, this.rooming - dt);
      if (this.rooming === 0) this.rooms = [];
    }

    // A coffee at the diner: they stand at the counter for a few moments, the car
    // resting there with its engine cool, and roll back out onto the road after it.
    if (this.coffee > 0) {
      this.coffee = Math.max(0, this.coffee - dt);
      if (this.coffee === 0) this.counter = [];
    }

    // The wash: a few seconds after the player they follow through the rollers
    // and come out of it clean, their paint back to what it was.
    if (this.washing > 0) {
      this.washing = Math.max(0, this.washing - dt);

      if (this.washing === 0) {
        for (const car of this.cars) {
          if (!car.out) continue;

          car.grime = 0;
          car.grimeShown = 0;
          this.finish(car);
        }
      }
    }

    // A cruiser on the road makes them pull over, and once it has gone they fall
    // in behind again. Stood in the rows for the picture they are off the road.
    if (!this.picture) this.updateKerb();

    // The picture is over: they pull out of the rows one at a time, the first
    // easing out of its bay and the second a beat behind it.
    if (this.leaving) this.updateLeaving(dt);

    for (const car of this.cars) {
      // A car sent home from the board stays under the shop door until it is
      // called out again, and the other one keeps the road on its own.
      if (!car.out) {
        car.group.visible = false;
        continue;
      }

      // The farthest it has ever been left behind is kept for the board.
      const away = Math.hypot(car.x - player.position.x, car.z - player.position.z);
      if (away > car.farthest) car.farthest = away;

      let target;

      if (car.row && car.leave > 0) {
        // Stood in its bay for the picture, or left in the rows for its beat
        // after the one in front of it has eased out.
        target = car.row;
      } else if (this.picture && !this.leaving) {
        target = this.picture[car.index % this.picture.length];
      } else if (this.coffee > 0 && this.counter.length) {
        target = this.counter[car.index % this.counter.length];
      } else if (this.rooming > 0 && this.rooms.length) {
        target = this.rooms[car.index % this.rooms.length];
      } else if (this.fuelling > 0 && this.bays.length) {
        target = this.bays[car.index % this.bays.length];
      } else if (this.pulled) {
        target = this.kerbTarget(car);
        if (!target) continue;
      } else if (alongside) {
        target = this.beside(player, ALONGSIDE[car.index]);
      } else {
        const point = this.pointAt(back + (GAP[car.index] - GAP[0]));
        if (!point) continue;
        target = this.lane(point, LANE[car.index]);
      }

      this.steer(car, target, dt);
    }

    this.updateFlash(dt);
    this.updateHazards(dt);
  }

  /// The police on the road: at a bar of heat with a cruiser coming on them the
  /// crew drops out of the line and stands at the kerb with their lamps off, and
  /// it falls in behind again once the cruiser has gone. A quiet night, with no
  /// bars of heat up, keeps them riding where they were, so a hot chase is run
  /// alone.
  updateKerb() {
    const police = this.getPolice ? this.getPolice() : null;
    const bars = police ? Math.floor(police.heat) : 0;
    const unit = police ? police.nearestUnit() : null;

    let near = Infinity;
    if (unit) {
      const player = this.getPlayer();
      near = Math.hypot(
        unit.car.position.x - player.position.x,
        unit.car.position.z - player.position.z
      );
    }

    // Coming on them, they pull out; a cruiser already past has to be well clear
    // before they come back in, so they are not in and out of the line.
    const pulled = bars >= 1 && near < (this.pulled ? KERB.gone : KERB.near);
    if (pulled === this.pulled) return;

    this.pulled = pulled;

    // Pulled out of the line for a cruiser: the logbook writes the pull-over
    // down as it happens.
    if (pulled && this.onKerb) this.onKerb();

    // Out at the kerb their lamps are off; back in the line they are lit.
    for (const car of this.cars) {
      if (!car.out) continue;

      for (const beam of car.beams) {
        beam.visible = !pulled;
        beam.material.opacity = LAMPS;
      }
    }
  }

  /// The player has filled up: out on the road behind them the crew pulls onto
  /// the forecourt at the pumps, takes a bay of their own, pays for the fill out
  /// of their own pockets rather than the player's cash, and rolls back out onto
  /// the road a few moments later. A crew at home under the shop door stays
  /// there, and one already at the pumps does not come round again. Returns
  /// whether a fill was taken.
  fillAt(bays) {
    if (!this.out || this.fuelling > 0) return false;
    if (!bays || bays.length === 0) return false;

    this.fuelling = FUEL;
    this.bays = bays;

    // The nozzle going in and the tank filling, heard as they pull onto the
    // forecourt behind the player.
    if (this.onPump) this.onPump();

    return true;
  }

  /// The player has taken the car through the wash: out on the road behind them
  /// the crew follow through the rollers a few seconds later, and come out of it
  /// clean, their paint back to the colour it was painted in. A crew at home
  /// under the shop door stays there, and a crew already through the wash does
  /// not go round twice.
  wash() {
    if (!this.out || this.washing > 0) return;

    this.washing = WASH;
  }

  /// The player has taken a room at the motel off the strip: out on the road
  /// behind them the crew pull into its lot and stand in a bay of their own for a
  /// few moments, the car resting while a room is taken, and roll back out onto
  /// the road after it. A crew at home under the shop door stays there, and one
  /// already in the lot does not take a second room.
  roomAt(bays) {
    if (!this.out || this.rooming > 0) return;
    if (!bays || bays.length === 0) return;

    this.rooming = ROOM;
    this.rooms = bays;
  }

  /// The crew are called to the picture at the drive-in: out on the road they come
  /// across the city to the rows and park nose in with their lamps off, and they
  /// stay there for the whole showing. Returns whether they were called.
  pictureAt(bays) {
    if (!this.out) return false;
    if (!bays || bays.length === 0) return false;

    this.picture = bays;

    // Called back to the rows before they have all pulled out of them: they are
    // stood there again with their lamps off rather than half out of the park.
    this.leaving = false;

    // Nose in for the picture their lamps are off, so nothing of it is flashed.
    for (const car of this.cars) {
      if (!car.out) continue;

      car.row = null;
      car.leave = 0;

      for (const beam of car.beams) beam.visible = false;
    }

    return true;
  }

  /// The picture is over, or they are lost for the night: they pull out of the
  /// rows with the crowd one at a time, the first easing out of its bay and the
  /// second a beat behind it, so the last of them is still in the rows after the
  /// crowd has gone. Their lamps come on out on the road behind the player as
  /// each of them has rolled away from the row. Returns whether the pull-out was
  /// started, rather than one already under way.
  leaveRows() {
    if (!this.picture || this.leaving) return false;

    this.leaving = true;

    let order = 0;

    for (const car of this.cars) {
      if (!car.out) continue;

      // The bay it is stood in, kept until it has rolled out of it, and the beat
      // it waits there for after the one in front of it has eased out.
      car.row = this.picture[car.index % this.picture.length];
      car.leave = order * LEAVE;
      order += 1;
    }

    return true;
  }

  /// The crew pulling out of the rows at the drive-in once the picture is over:
  /// a car stands in its bay for its beat and then eases out, and once it has
  /// rolled away from the row its lamps come on and it is back in the line. The
  /// rows are behind them for the night only once the last of them has gone.
  updateLeaving(dt) {
    let left = false;

    for (const car of this.cars) {
      if (!car.row) continue;

      // Stood in its bay for its beat, with its lamps still off.
      if (car.leave > 0) {
        car.leave = Math.max(0, car.leave - dt);
        left = true;
        continue;
      }

      // Easing out of the bay it is on the road behind the player, and it is
      // left in the rows with its lamps off until it has rolled away.
      const away = Math.hypot(car.x - car.row.x, car.z - car.row.z);
      if (away < ROLL) {
        left = true;
        continue;
      }

      // Rolled away from the row: its lamps are back on out on the road.
      car.row = null;

      for (const beam of car.beams) {
        beam.visible = !this.pulled;
        beam.material.opacity = LAMPS;
      }
    }

    if (left) return;

    // The last of them has rolled away: there is nothing in the rows for the
    // night, and the crowd has already gone.
    this.picture = null;
    this.leaving = false;
  }

  /// The player has bought a coffee at the diner on Crenshaw: out on the road
  /// behind them one of the crew pulls into the diner's lot and stops at the
  /// counter for a coffee of their own, the car resting there with its engine
  /// cool while it is bought, and rolls back out onto the road a few moments
  /// later. A crew at home under the shop door stays there, and one already at
  /// the counter does not buy a second.
  coffeeAt(bays) {
    if (!this.out || this.coffee > 0) return false;
    if (!bays || bays.length === 0) return false;

    this.coffee = COFFEE;
    this.counter = bays;

    return true;
  }

  /// The kerb they have pulled out to, beside the line the player has taken,
  /// with the lamps off.
  kerbTarget(car) {
    const point = this.pointAt(KERB.back + GAP[car.index]);
    if (!point) return null;

    return this.lane(point, KERB.out * Math.sign(LANE[car.index]));
  }

  /// The lamps on their noses come up: the flash starts, and their horn toots
  /// once for it, so the flash is heard out over the engine and the radio as it
  /// is seen. Two flashes in a row are two toots rather than one longer one.
  flashUp() {
    // Pulled out at the kerb their lamps are off, and stood in the rows for the
    // picture they are off too, so there is nothing to flash.
    if (this.pulled || this.picture) return;

    this.flash = FLASH.on * 2 + FLASH.off;
    if (this.onFlash) this.onFlash();
  }

  /// The two lamps on their noses come up bright, twice, as they flash at the
  /// player, with the road dark between them so it is read as two rather than
  /// as one long hold.
  updateFlash(dt) {
    // The player flashed their own headlights at them: out on the road they
    // answer a moment later rather than at once, so a lamp of theirs is not
    // taken for the one the player has just worked.
    if (this.answer > 0) {
      this.answer = Math.max(0, this.answer - dt);
      if (this.answer > 0) return;

      this.flashUp();
    }

    if (this.flash <= 0) return;

    const elapsed = FLASH.on * 2 + FLASH.off - this.flash;
    this.flash = Math.max(0, this.flash - dt);

    // The second of the two goes once the first has gone dark again.
    const second = FLASH.on + FLASH.off;
    const lit = elapsed < FLASH.on || (elapsed >= second && elapsed < second + FLASH.on);

    for (const car of this.cars) {
      if (!car.out) continue;

      const opacity = lit ? FLASH.bright : LAMPS;
      for (const beam of car.beams) beam.material.opacity = opacity;
    }

    if (this.flash > 0) return;

    // The flash is over: they are back to the light they run with.
    for (const car of this.cars) {
      if (!car.out) continue;
      for (const beam of car.beams) beam.material.opacity = LAMPS;
    }
  }

  /// The player flashed their own headlights at them. Out on the road behind
  /// the car they answer twice, a moment later, so a flash between the two is a
  /// conversation; with them home under the shop door nothing is answered, and a
  /// flash of theirs already going is not cut short by one of the player's.
  answerFlash() {
    if (!this.out || this.flash > 0 || this.pulled || this.picture) return;

    this.answer = ANSWER;
  }

  /// The line starts where the player is, and nothing is behind it yet.
  seed() {
    const player = this.getPlayer();
    this.trail.length = 0;
    this.trail.push({ x: player.position.x, z: player.position.z, heading: player.heading });
  }

  record(player) {
    const x = player.position.x;
    const z = player.position.z;
    const head = this.trail[0];

    // A jump across the map is a new line, not a straight one drawn through
    // every building in between.
    if (head && Math.hypot(x - head.x, z - head.z) > 30) this.trail.length = 0;

    this.trail.unshift({ x, z, heading: player.heading });
    if (this.trail.length > KEEP) this.trail.length = KEEP;
  }

  /// The point on the line that is the given distance back from the player.
  pointAt(distance) {
    const trail = this.trail;
    if (trail.length === 0) return null;

    let left = distance;

    for (let i = 0; i < trail.length - 1; i += 1) {
      const a = trail[i];
      const b = trail[i + 1];
      const segment = Math.hypot(a.x - b.x, a.z - b.z);

      if (segment < 0.001) continue;

      if (left <= segment) {
        const part = left / segment;
        return {
          x: a.x + (b.x - a.x) * part,
          z: a.z + (b.z - a.z) * part,
          heading: a.heading
        };
      }

      left -= segment;
    }

    return trail[trail.length - 1];
  }

  /// A point on the line, moved out to its side by the lane each car keeps.
  lane(point, offset) {
    return {
      x: point.x + Math.cos(point.heading) * offset,
      z: point.z - Math.sin(point.heading) * offset,
      heading: point.heading
    };
  }

  /// An empty bit of road beside the player, a touch behind the nose.
  beside(player, side) {
    const heading = player.heading;
    return {
      x: player.position.x + Math.cos(heading) * side - Math.sin(heading) * 1.0,
      z: player.position.z - Math.sin(heading) * side - Math.cos(heading) * 1.0,
      heading
    };
  }

  steer(car, target, dt) {
    const dx = target.x - car.x;
    const dz = target.z - car.z;
    const distance = Math.hypot(dx, dz);

    if (distance > 0.01) {
      // A car far behind closes on the line quickly, and one on it sits there.
      // Even from across the city it runs the road rather than jumping it.
      const reach = Math.min(52, distance * 3 + 2);
      const step = Math.min(distance, reach * dt);
      car.x += (dx / distance) * step;
      car.z += (dz / distance) * step;
      car.travel += step;

      // The paint picks up the road grime as the miles go by behind the player,
      // and only the wash takes it back off.
      car.grime = Math.min(1, car.grime + step * GRIME);
      if (car.grime - car.grimeShown > 0.02) {
        car.grimeShown = car.grime;
        this.finish(car);
      }

      car.spin -= step / 0.38;
      for (const wheel of car.wheels) wheel.spin.rotation.x = car.spin;
    }

    // Coming from across the city it faces the way it is going; on the line it
    // faces the way the line runs.
    const wanted = distance > 5 ? Math.atan2(dx, dz) : target.heading;

    let difference = wanted - car.heading;
    difference = Math.atan2(Math.sin(difference), Math.cos(difference));
    car.heading += Math.sign(difference) * Math.min(Math.abs(difference), 3.4 * dt);

    car.group.visible = true;
    car.group.position.set(car.x, 0, car.z);
    car.group.rotation.y = car.heading;
  }

  /// Home: under the shop door, out of sight until they are called again.
  parkAll() {
    for (const car of this.cars) this.park(car);
  }

  /// One of them home: under the shop door, out of sight until it is called out
  /// again on its own.
  park(car) {
    car.x = SHOP.x + (car.index === 0 ? -2.4 : 2.4);
    car.z = SHOP.front + 2;
    car.heading = 0;
    car.group.position.set(car.x, 0, car.z);
    car.group.rotation.y = 0;
    car.group.visible = false;
  }

  dispose() {
    for (const car of this.cars) {
      this.scene.remove(car.group);
      disposeSceneGraph(car.group);
    }
    this.cars = [];
  }
}
