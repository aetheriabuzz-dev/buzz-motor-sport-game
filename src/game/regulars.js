// The strip's regulars: the cars that race there, out on the line of a night.
//
// Four of them stand on the line at the strip of a night. Park up on the line and
// they roll out with the player for a lap of Crenshaw and back, a steady distance
// behind and to the side of the car: nobody is timed and nothing is paid. Pull off
// the Crenshaw ring, or open a race, and the cruise goes home to the line, where
// they are again on the next night. Called out from the line, they run with the
// car across the city to the picture at the drive-in, park up nose in through the
// front row for it with their lights out, and pull out after the crowd when it is
// over — unless the car leaves the lot before it is, and they are lost for the
// night.

import { buildCar } from './carModel.js';
import { DRIVE_IN, ROUTES } from './city.js';
import { START } from './dragStrip.js';
import { disposeSceneGraph } from '../scene.js';

// Standing still on the line for this long puts them out on the road.
const IDLE = 1.5;

// How far from the line at the strip a car can be and still be on it.
const LINE = 14;

// How far off the Crenshaw ring the car can be before the cruise goes home.
const ROUTE_OFF = 32;

// How close the car has to come to a corner of the ring to have taken it, and
// so have the next one called.
const CORNER_REACH = 36;

// Where each of them stands on the line of a night, out on the shoulders either
// side of the car, and the distance back it keeps on the cruise with the side of
// the lane it runs in.
const SPOT = [
  { x: -3, z: -8.5 },
  { x: -3, z: 8.5 },
  { x: -10, z: -8.5 },
  { x: -10, z: 8.5 }
];
const GAP = [11, 18, 25, 32];
const LANE = [-2.2, 2.2, -2.2, 2.2];

// The row they park up in at the drive-in for the picture: the row nearest the
// screen, every one of them nose in like the crowd behind them. How far each bay
// stands off the middle of the lot, how far off the screen the row is, and how fast
// a car rolls into its bay.
const PICTURE_BAYS = [-9, -3, 3, 9];
const PICTURE_ROW = 4;
const PARK = { speed: 9 };

// How the regulars pull out of the lot once the picture is over: a moment apart,
// and how fast they run off down the access road after the crowd.
const LEAVE = { apart: 0.85, speed: 9 };

// How often the line the player has driven is written down, and how much of it is
// kept behind the car.
const SAMPLE = 0.28;
const KEEP = 260;

// The regulars, the cars they race there of a night, and what the club knows
// each of them by.
export const REGULARS = [
  { id: 'tray', name: 'Tray', style: 'muscle', color: 0x8f1d1d, accent: 0x14121a },
  { id: 'slim', name: 'Slim', style: 'coupe', color: 0x53257d, accent: 0xffc23d },
  { id: 'rico', name: 'Rico', style: 'lowrider', color: 0x0f7b6c, accent: 0xe6dcbe },
  { id: 'ash', name: 'Ash', style: 'jdm', color: 0xe8e8ee, accent: 0xd11c2a }
];

// The lap the cruise goes round: the corners of Crenshaw, the last of them running
// back into the first.
const RING = ROUTES.crenshaw.points;

/// How far the car is off the Crenshaw ring: the nearest leg of the lap.
function offRing(x, z) {
  let best = Infinity;

  for (let i = 0; i < RING.length; i += 1) {
    const a = RING[i];
    const b = RING[(i + 1) % RING.length];

    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const length = dx * dx + dz * dz;
    const along = length > 0
      ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / length))
      : 0;

    const distance = Math.hypot(x - (a[0] + dx * along), z - (a[1] + dz * along));
    best = Math.min(best, distance);
  }

  return best;
}

/// The corner of the ring lying nearest the car: where the arrow starts from.
function nearestCorner(player) {
  let best = 0;
  let close = Infinity;

  for (let i = 0; i < RING.length; i += 1) {
    const distance = Math.hypot(
      RING[i][0] - player.position.x,
      RING[i][1] - player.position.z
    );

    if (distance < close) {
      close = distance;
      best = i;
    }
  }

  return best;
}

/// Which way the ring turns at a corner, as the driver comes to it: the way it
/// goes on from the corner against the side of the car it comes at.
function turnAt(index) {
  const total = RING.length;
  const a = RING[(index - 1 + total) % total];
  const b = RING[index];
  const c = RING[(index + 1) % total];

  const incoming = Math.atan2(b[0] - a[0], b[1] - a[1]);
  const outgoing = Math.atan2(c[0] - b[0], c[1] - b[1]);

  const side = Math.sin(incoming - outgoing);

  if (Math.abs(side) < 0.3) return 'straight';
  return side > 0 ? 'right' : 'left';
}

export class Regulars {
  constructor({ scene, getPlayer, surface, onCruise, onLap, atRows, onLot, onPicture, onRows, onLost }) {
    this.scene = scene;
    this.getPlayer = getPlayer;
    this.surface = surface;
    this.onCruise = onCruise;
    this.onLap = onLap;

    // The picture at the drive-in: whether the car is stood in the rows for it,
    // whether it is still on the lot, and what to write down as they pull out for
    // it, are stood in it, or are lost on the way.
    this.atRows = atRows || (() => false);
    this.onLot = onLot || (() => false);
    this.onPicture = onPicture;
    this.onRows = onRows;
    this.onLost = onLost;

    this.state = 'home';
    this.idle = 0;
    this.away = false;
    // The car has to come off the line and back to it before another cruise, and
    // the regulars are back on the line on the next night.
    this.armed = true;
    this.gone = false;
    this.sampleTimer = 0;
    // The corner of the ring the cruise is running for, how much of the ring has
    // been run round since the last lap, and which of the regulars is leading it.
    this.corner = 0;
    this.passed = 0;
    this.lead = -1;
    this.trail = [];

    // The row they park in at the drive-in, and the way each of them backs out of
    // it and runs off down the access road after the crowd.
    this.bays = PICTURE_BAYS.map((offset) => ({
      x: DRIVE_IN.x + offset,
      z: DRIVE_IN.screen + PICTURE_ROW,
      heading: Math.PI,
      legs: [
        { x: DRIVE_IN.x + offset, z: DRIVE_IN.screen + 14 },
        { x: DRIVE_IN.x + 15, z: DRIVE_IN.screen + 14 },
        { x: DRIVE_IN.x + 15, z: DRIVE_IN.screen - 4 }
      ]
    }));

    this.cars = REGULARS.map((entry, index) => {
      const model = buildCar({ style: entry.style, color: entry.color, accent: entry.accent });
      model.group.visible = false;
      this.scene.add(model.group);

      return {
        index,
        bay: this.bays[index],
        group: model.group,
        wheels: model.wheels,
        beams: model.beams,
        x: START.x,
        z: START.z,
        heading: Math.PI / 2,
        spin: 0,
        state: 'out',
        leg: 0,
        delay: 0
      };
    });
  }

  /// On the line at the strip: stood at the lights where a run is made from.
  onLine(player) {
    return Math.hypot(player.position.x - START.x, player.position.z - START.z) < LINE;
  }

  /// True while the regulars are out on the road with the player.
  get cruising() {
    return this.state === 'cruise';
  }

  /// True while they are out with the car for the picture: on the way to the
  /// drive-in with it, or stood in its rows for the showing.
  get atPicture() {
    return this.state === 'picture' || this.state === 'rows';
  }

  /// They have been lost for the night: they are back on the line the next one.
  get lost() {
    return this.gone;
  }

  /// Stood on the line and ready to be called out.
  get waiting() {
    return this.state === 'parked' && !this.gone;
  }

  /// The regulars are on the line: their cars stood where a run is made from,
  /// nose down the strip.
  park() {
    this.state = 'parked';
    this.idle = 0;
    this.away = false;
    this.trail.length = 0;

    this.cars.forEach((car, index) => {
      const spot = SPOT[index];

      car.x = START.x + spot.x;
      car.z = START.z + spot.z;
      car.heading = Math.PI / 2;
      car.state = 'out';
      car.leg = 0;
      car.delay = 0;
      car.group.position.set(car.x, 0, car.z);
      car.group.rotation.y = car.heading;
      car.group.visible = true;

      for (const beam of car.beams) beam.visible = false;
    });
  }

  /// They roll out with the player, their headlights on.
  startCruise(player) {
    this.state = 'cruise';
    this.idle = 0;
    this.away = false;
    this.sampleTimer = 0;
    this.trail.length = 0;

    for (const car of this.cars) {
      for (const beam of car.beams) beam.visible = true;
      car.spin = 0;
    }

    // The arrow on the HUD starts on the corner of the ring nearest the car, and
    // the man leading this one is the next of the regulars in turn.
    this.corner = nearestCorner(player);
    this.passed = 0;
    this.lead = (this.lead + 1) % REGULARS.length;

    if (this.onCruise) this.onCruise();

    this.seed(player);
  }

  /// The cruise is over and they go home to the line. They stay home until the
  /// next night comes round.
  sendHome() {
    this.state = 'home';
    this.idle = 0;
    this.away = false;
    this.gone = true;
    this.trail.length = 0;

    this.hide();
  }

  hide() {
    for (const car of this.cars) {
      car.group.visible = false;
      for (const beam of car.beams) beam.visible = false;
    }
  }

  /// Called out from the line for the picture at the drive-in: they roll out after
  /// the car with their lights on and run with it across the city.
  callOut(player) {
    this.state = 'picture';
    this.idle = 0;
    this.away = false;
    this.sampleTimer = 0;
    this.trail.length = 0;

    for (const car of this.cars) {
      for (const beam of car.beams) beam.visible = true;
      car.spin = 0;
      car.state = 'out';
      car.leg = 0;
      car.delay = 0;
      car.group.visible = true;
      car.group.position.set(car.x, 0, car.z);
      car.group.rotation.y = car.heading;
    }

    this.seed(player);

    if (this.onPicture) this.onPicture();
  }

  /// Running with the car to the drive-in: the same line the cruise runs on, with no
  /// ring to hold them to. Once the car is stood in the rows with the picture up,
  /// they pull in through the front row.
  follow(dt, player) {
    if (this.atRows(player)) {
      this.parkRows();
      return;
    }

    this.sampleTimer -= dt;
    if (this.sampleTimer <= 0) {
      this.sampleTimer = SAMPLE;
      this.record(player);
    }

    for (const car of this.cars) {
      const point = this.pointAt(GAP[car.index]);
      if (!point) continue;

      this.steer(car, this.lane(point, LANE[car.index]), dt);
    }
  }

  /// The car is stood in the rows for the showing: they pull in nose in through the
  /// front row and put their lights out.
  parkRows() {
    this.state = 'rows';

    for (const car of this.cars) {
      car.spin = 0;
      car.state = 'out';
      car.group.visible = true;
    }

    if (this.onRows) this.onRows();
  }

  /// In the bays for the picture: each of them rolls into the bay it parks in and
  /// stands there with its lights off. A car of the player's that leaves the lot
  /// before the picture is over loses them, and they go back to the line.
  holdRows(dt) {
    const player = this.getPlayer();

    if (!this.onLot(player)) {
      this.loseThem();
      return;
    }

    let parked = true;

    for (const car of this.cars) {
      const bay = car.bay;

      if (Math.hypot(bay.x - car.x, bay.z - car.z) > 0.7) {
        parked = false;
        this.steer(car, bay, dt, PARK.speed);
        continue;
      }

      car.x = bay.x;
      car.z = bay.z;
      car.heading = bay.heading;
      car.group.position.set(car.x, 0, car.z);
      car.group.rotation.y = car.heading;
      car.group.visible = true;

      // Nose in with the engine off and the lights out.
      for (const beam of car.beams) beam.visible = false;
    }

    if (!parked) return;

    this.state = 'rows';
  }

  /// The picture is over: they pull out of the rows with the crowd. A car that had
  /// not reached the lot yet turns back for the line at the strip.
  pictureOver() {
    if (this.state === 'rows') {
      this.startLeaving();
      return;
    }

    if (this.state === 'picture') this.sendHome();
  }

  /// Out of the bays after the crowd, one of them after another.
  startLeaving() {
    this.state = 'leaving';

    this.cars.forEach((car, index) => {
      car.state = 'out';
      car.leg = 0;
      car.delay = index * LEAVE.apart;
      car.spin = 0;

      for (const beam of car.beams) beam.visible = true;
    });
  }

  /// A car pulling out of the lot after the picture: back out of its bay, round into
  /// the lane behind the rows and away down the access road, its wheels turning with
  /// the ground it covers.
  leave(dt) {
    let left = 0;

    for (const car of this.cars) {
      if (car.state === 'gone') continue;

      if (car.delay > 0) {
        car.delay -= dt;
        left += 1;
        continue;
      }

      const target = car.bay.legs[car.leg];
      const dx = target.x - car.x;
      const dz = target.z - car.z;
      const distance = Math.hypot(dx, dz);

      if (distance < 0.7) {
        if (car.leg < car.bay.legs.length - 1) {
          car.leg += 1;
          left += 1;
          continue;
        }

        car.state = 'gone';
        car.group.visible = false;
        for (const beam of car.beams) beam.visible = false;
        continue;
      }

      const step = Math.min(distance, LEAVE.speed * dt);
      car.x += (dx / distance) * step;
      car.z += (dz / distance) * step;

      // Out of the bay in reverse, nose to the screen; in the lane it turns and runs
      // for the way out.
      if (car.leg === 0) {
        car.spin += step / 0.38;
      } else {
        const wanted = Math.atan2(dx, dz);
        let difference = wanted - car.heading;
        difference = Math.atan2(Math.sin(difference), Math.cos(difference));
        car.heading += Math.sign(difference) * Math.min(Math.abs(difference), 3.2 * dt);

        car.spin -= step / 0.38;
      }

      for (const wheel of car.wheels) wheel.spin.rotation.x = car.spin;

      car.group.position.set(car.x, 0, car.z);
      car.group.rotation.y = car.heading;
      left += 1;
    }

    if (left > 0) return;

    this.state = 'home';
    this.gone = true;
    this.hide();
  }

  /// The car left the lot before the picture was over: the regulars are lost for the
  /// night and go back to the line.
  loseThem() {
    this.sendHome();

    if (this.onLost) this.onLost();
  }

  update(dt, roaming, busy = false) {
    const player = this.getPlayer();

    // The regulars are out of a night only: with the day they go home, and the
    // next night they are back on the line.
    if (!roaming || !this.surface.lights) {
      this.gone = false;
      this.armed = true;
      this.state = 'home';
      this.idle = 0;
      this.trail.length = 0;
      this.hide();
      return;
    }

    if (this.gone) {
      this.hide();
      return;
    }

    // A run being made at the strip is no cruise: the regulars stay on the line
    // for it rather than rolling out behind the car.
    if (this.state === 'cruise' && busy) {
      this.sendHome();
      return;
    }

    if (this.state === 'cruise') {
      this.cruise(dt, player);
      return;
    }

    // Out to the picture at the drive-in: running with the car to the lot, stood in
    // the rows for the showing, or pulling out of it after the crowd.
    if (this.state === 'picture') {
      this.follow(dt, player);
      return;
    }

    if (this.state === 'rows') {
      this.holdRows(dt);
      return;
    }

    if (this.state === 'leaving') {
      this.leave(dt);
      return;
    }

    if (this.state !== 'parked') this.park();

    // The car has to come off the line and back to it before another cruise, so
    // they do not roll out over and over while it sits at the lights.
    if (this.onLine(player)) {
      if (!this.armed) return;
    } else {
      this.armed = true;
      return;
    }

    // Stood on the line for a moment, with nothing being run: they roll out with
    // the player.
    const stopped = !busy && Math.abs(player.speed) < 1.5;
    this.idle = stopped ? this.idle + dt : 0;
    if (this.idle < IDLE) return;

    this.startCruise(player);
  }

  cruise(dt, player) {
    // Off the Crenshaw ring is the cruise going home.
    if (offRing(player.position.x, player.position.z) > ROUTE_OFF) {
      this.sendHome();
      return;
    }

    // The corner of the ring the cruise is running for, and the lap counted off it
    // when the ring has been run right round.
    this.trackRing(player);

    // Back at the line after the lap: the regulars park on it again.
    const onLine = this.onLine(player);
    if (!this.away) {
      if (!onLine) this.away = true;
    } else if (onLine && Math.abs(player.speed) < 4) {
      this.armed = false;
      this.park();
      return;
    }

    this.sampleTimer -= dt;
    if (this.sampleTimer <= 0) {
      this.sampleTimer = SAMPLE;
      this.record(player);
    }

    for (const car of this.cars) {
      const point = this.pointAt(GAP[car.index]);
      if (!point) continue;

      this.steer(car, this.lane(point, LANE[car.index]), dt);
    }
  }

  /// Which corner of the ring the cruise is running for, written down as the car
  /// comes up to each of them, and the lap counted off when the ring has been run
  /// right round.
  trackRing(player) {
    const total = RING.length;

    for (let i = 0; i < total; i += 1) {
      const corner = RING[i];
      const off = Math.hypot(
        corner[0] - player.position.x,
        corner[1] - player.position.z
      );

      if (off >= CORNER_REACH) continue;

      const next = (i + 1) % total;
      if (next === this.corner) break;

      // The corner that closes the ring, with the ring behind it, is a lap.
      if (next === 0 && this.passed >= total - 1) this.lapDone();

      this.corner = next;
      this.passed += 1;
      break;
    }
  }

  /// A lap of Crenshaw has been run with the regulars: it is written against the
  /// man leading the cruise.
  lapDone() {
    this.passed = 0;

    if (this.onLap) this.onLap(REGULARS[this.lead].id);
  }

  /// The corner the cruise is running for, as the arrow on the HUD reads it:
  /// which corner of the ring, how far off it stands, the way it lies against the
  /// nose of the car and which way the ring turns there. Null unless they are out.
  guide(player) {
    if (this.state !== 'cruise') return null;

    const total = RING.length;
    const point = RING[this.corner];
    const distance = Math.hypot(
      point[0] - player.position.x,
      point[1] - player.position.z
    );

    const dx = point[0] - player.position.x;
    const dz = point[1] - player.position.z;

    // The way the corner lies against the nose of the car, on the screen: a corner
    // off the right of the nose turns the arrow clockwise.
    const angle = Math.atan2(
      -dx * Math.cos(player.heading) + dz * Math.sin(player.heading),
      dx * Math.sin(player.heading) + dz * Math.cos(player.heading)
    );

    return {
      index: this.corner,
      total,
      distance,
      angle,
      turn: turnAt(this.corner)
    };
  }

  /// The line starts where the player is, drawn back behind the car so each of
  /// them has a distance to keep from the first frame.
  seed(player) {
    const x = player.position.x;
    const z = player.position.z;
    const heading = player.heading;

    this.trail.length = 0;

    for (let i = 0; i < 12; i += 1) {
      const back = i * 4;
      this.trail.push({
        x: x - Math.sin(heading) * back,
        z: z - Math.cos(heading) * back,
        heading
      });
    }
  }

  record(player) {
    const x = player.position.x;
    const z = player.position.z;
    const head = this.trail[0];

    // A jump across the map is a new line rather than a straight one drawn
    // through the buildings in between.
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

  /// A point on the line, moved out to its side by the lane it runs in.
  lane(point, offset) {
    return {
      x: point.x + Math.cos(point.heading) * offset,
      z: point.z - Math.sin(point.heading) * offset,
      heading: point.heading
    };
  }

  steer(car, target, dt, speed = 0) {
    const dx = target.x - car.x;
    const dz = target.z - car.z;
    const distance = Math.hypot(dx, dz);

    if (distance > 0.01) {
      // Close on the line quickly, so the distance back stays steady; a car rolling
      // into its bay keeps to a parking pace.
      const reach = speed > 0 ? speed : Math.min(52, distance * 6 + 2);
      const step = Math.min(distance, reach * dt);
      car.x += (dx / distance) * step;
      car.z += (dz / distance) * step;

      car.spin -= step / 0.38;
      for (const wheel of car.wheels) wheel.spin.rotation.x = car.spin;
    }

    const wanted = distance > 5 ? Math.atan2(dx, dz) : target.heading;

    let difference = wanted - car.heading;
    difference = Math.atan2(Math.sin(difference), Math.cos(difference));
    car.heading += Math.sign(difference) * Math.min(Math.abs(difference), 3.4 * dt);

    car.group.visible = true;
    car.group.position.set(car.x, 0, car.z);
    car.group.rotation.y = car.heading;
  }

  dispose() {
    for (const car of this.cars) {
      this.scene.remove(car.group);
      disposeSceneGraph(car.group);
    }
    this.cars = [];
  }
}
