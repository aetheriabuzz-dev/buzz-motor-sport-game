// The police: the heat the city has on the player, the cruisers it sends after
// them, and the two ways a chase ends — breaking away, or getting boxed in.
//
// A cruiser drives with the same physics as every other car, so a chase is a
// race against somebody who takes a corner better and a straight worse than the
// car the player tuned. Three of them box the player in.

import { Car } from './car.js';
import { disposeSceneGraph } from '../scene.js';

const MAX_HEAT = 3;
const ESCAPE_TIME = 20;

// Three bars of heat is what puts a block up on the road ahead, and it is taken
// up again after a while so the same street cannot be used twice.
const BLOCK_HEAT = 3;
const BLOCK_AHEAD = 90;
const BLOCK_LIFE = 25;
const BLOCK_CLEAR = 40;
const BLOCK_HELD = 8;
const BLOCK_SLOW = 6.5;

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

/// A road intersection, because that is the only place a car can be put down
/// without landing inside a building.
const road = (value) => Math.max(-180, Math.min(180, Math.round(value / 60) * 60));

function chaseControl(cruiser, target) {
  const dx = target.x - cruiser.position.x;
  const dz = target.z - cruiser.position.z;
  let difference = Math.atan2(dx, dz) - cruiser.heading;
  difference = Math.atan2(Math.sin(difference), Math.cos(difference));

  const sharp = Math.abs(difference);
  return {
    throttle: sharp > 1.2 ? 0.45 : 1,
    brake: sharp > 0.9 && cruiser.speed > 24 ? 1 : 0,
    steer: clamp(difference * 2.4, -1, 1),
    boost: false,
    handbrake: false
  };
}

export class Police {
  constructor({ scene, colliders, limit, getPlayer, getStats, onEvent, surface }) {
    this.scene = scene;
    this.colliders = colliders;
    this.limit = limit;
    this.getPlayer = getPlayer;
    this.getStats = getStats;
    this.onEvent = onEvent;
    this.surface = surface ?? { grip: 1, brake: 1, lights: false, wet: 0 };

    // Heat is counted in whole bars for the HUD and in fractions underneath,
    // so a tap on the traffic nudges the meter without filling a bar.
    this.heat = 0;
    this.cruisers = [];
    this.escape = 0;
    this.bust = 0;
    this.flashPhase = 0;
    // A cruiser that has just been flashed at holds its lights on.
    this.look = 0;
    this.lookAt = null;
    // A helicopter with its light on the car marks it, so the cruisers are
    // never out of touch, however far behind they are.
    this.spotted = false;

    // The block across the road ahead, and how long until another can go up.
    this.block = null;
    this.blockCooldown = 0;
  }

  addHeat(amount) {
    if (amount <= 0) return;
    const before = Math.floor(this.heat);
    this.heat = clamp(this.heat + amount, 0, MAX_HEAT);
    const after = Math.floor(this.heat);
    if (after > before) this.onEvent('heat', { bars: after });
  }

  /// A coffee at the diner takes the edge off it: the city lets go of a little
  /// of the heat it has on the player, down to what it is already at. Returns
  /// how many bars it came off.
  calm(amount) {
    if (amount <= 0) return 0;

    const before = Math.floor(this.heat + 0.001);
    this.heat = clamp(this.heat - amount, 0, MAX_HEAT);
    const after = Math.floor(this.heat + 0.001);
    return Math.max(0, before - after);
  }

  spawn(count) {
    const stats = this.getStats();
    const player = this.getPlayer();

    for (let i = 0; i < count; i += 1) {
      const car = new Car({
        style: 'gt',
        color: 0x1b2030,
        accent: 0xf2f2f6,
        siren: true,
        stats: {
          topSpeed: stats.topSpeed * 0.92,
          accel: stats.accel * 1.05,
          grip: stats.grip * 1.15,
          brake: stats.brake,
          handling: 1.05,
          nitroTime: 2
        },
        colliders: this.colliders,
        limit: this.limit,
        surface: this.surface
      });

      this.scene.add(car.group);

      // Put the cruisers behind the player, spaced out so three of them do not
      // arrive as one.
      const back = 55 + i * 16;
      const side = (i - 1) * 22;
      const rawX =
        player.position.x - Math.sin(player.heading) * back + Math.cos(player.heading) * side;
      const rawZ =
        player.position.z - Math.cos(player.heading) * back - Math.sin(player.heading) * side;
      const x = road(rawX);
      const z = road(rawZ);

      car.reset(x, z, Math.atan2(player.position.x - x, player.position.z - z));
      this.cruisers.push({ car, stuck: 0 });
    }
  }

  clear() {
    for (const unit of this.cruisers) {
      this.scene.remove(unit.car.group);
      disposeSceneGraph(unit.car.group);
    }
    this.cruisers = [];
    this.look = 0;
    this.lookAt = null;
    this.clearBlock();
  }

  /// Two cruisers parked nose to nose across the road ahead, their bars going.
  raiseBlock() {
    const player = this.getPlayer();
    const stats = this.getStats();
    const spot = this.blockSpot(player);

    // The block lies across the road the car is driving along.
    const across = spot.along === 'z';
    const units = [];

    for (const side of [-1, 1]) {
      const car = new Car({
        style: 'gt',
        color: 0x1b2030,
        accent: 0xf2f2f6,
        siren: true,
        stats: {
          topSpeed: stats.topSpeed * 0.8,
          accel: stats.accel,
          grip: stats.grip,
          brake: stats.brake,
          handling: 1,
          nitroTime: 2
        },
        colliders: this.colliders,
        limit: this.limit,
        surface: this.surface
      });

      const x = spot.x + (across ? side * 3.4 : 0);
      const z = spot.z + (across ? 0 : side * 3.4);
      const heading = across ? side * (Math.PI / 2) : (side > 0 ? 0 : Math.PI);

      car.reset(x, z, heading);
      this.scene.add(car.group);
      units.push(car);
    }

    // One wall across the road while the block is up: half of the tarmac is
    // shut and the rest has to be gone round.
    const box = {
      minX: spot.x - (across ? 5 : 3),
      maxX: spot.x + (across ? 5 : 3),
      minZ: spot.z - (across ? 3 : 5),
      maxZ: spot.z + (across ? 3 : 5)
    };

    this.colliders.push(box);
    this.block = { units, box, spot, timer: BLOCK_LIFE };
    this.blockCooldown = BLOCK_CLEAR;
  }

  /// The road ahead of the car, on the grid: the line it is driving along and
  /// how far up it the block goes.
  blockSpot(player) {
    const line = (value) => Math.round(value / 60) * 60;

    const onZRoad = Math.abs(player.position.x - line(player.position.x))
      < Math.abs(player.position.z - line(player.position.z));

    if (onZRoad) {
      const x = line(player.position.x);
      const ahead = player.position.z + (Math.cos(player.heading) >= 0 ? 1 : -1) * BLOCK_AHEAD;

      return { x, z: clamp(ahead, -180, 180), along: 'z' };
    }

    const z = line(player.position.z);
    const ahead = player.position.x + (Math.sin(player.heading) >= 0 ? 1 : -1) * BLOCK_AHEAD;

    return { x: clamp(ahead, -180, 180), z, along: 'x' };
  }

  /// The block is taken up again, and the road it stood on is open.
  clearBlock() {
    if (!this.block) return;

    for (const car of this.block.units) {
      this.scene.remove(car.group);
      disposeSceneGraph(car.group);
    }

    const index = this.colliders.indexOf(this.block.box);
    if (index >= 0) this.colliders.splice(index, 1);

    this.block = null;
  }

  /// The cruiser nearest the car, for the scanner.
  nearest() {
    const unit = this.nearestUnit();
    return unit ? { x: unit.car.position.x, z: unit.car.position.z } : null;
  }

  /// The cruiser nearest the car, for whoever needs the car itself.
  nearestUnit() {
    const player = this.getPlayer();
    let best = null;
    let bestDistance = Infinity;

    for (const unit of this.cruisers) {
      const distance = Math.hypot(
        unit.car.position.x - player.position.x,
        unit.car.position.z - player.position.z
      );

      if (distance < bestDistance) {
        bestDistance = distance;
        best = unit;
      }
    }

    return best;
  }

  /// A flash of the headlights out of the window: the nearest cruiser turns
  /// its lights on and has a look at whoever did it.
  flash() {
    const unit = this.nearestUnit();
    this.lookAt = unit;
    this.look = unit ? 1.2 : 0;
  }

  /// `roaming` is false during a race or a card: the cruisers stand down and
  /// the heat stays where it was. `drifting` is what makes a slide in front of
  /// a patrol car a thing to notice.
  update(dt, roaming, drifting) {
    this.flashPhase += dt;

    if (!roaming) {
      this.clearBlock();
      if (this.cruisers.length) this.clear();
      return;
    }

    const player = this.getPlayer();
    const bars = Math.floor(this.heat);

    if (bars >= 1 && this.cruisers.length === 0) {
      this.spawn(1);
      this.onEvent('chase', {});
    }
    if (bars >= MAX_HEAT && this.cruisers.length < MAX_HEAT) {
      this.spawn(MAX_HEAT - this.cruisers.length);
    }

    if (this.cruisers.length === 0) {
      // Nobody is hunting, so the city forgets about it.
      this.heat = Math.max(0, this.heat - dt * 0.05);
      this.escape = 0;
      this.bust = 0;
      return;
    }

    if (this.look > 0) {
      this.look -= dt;
      if (this.look <= 0) this.lookAt = null;
    }

    const flash = Math.floor(this.flashPhase * 3) % 2 === 0;
    let nearest = Infinity;

    for (const unit of this.cruisers) {
      const car = unit.car;
      const control = chaseControl(car, player.position);

      // A car with no speed cannot steer, so a cruiser that has run itself
      // into a wall has to back off before it can come on again.
      if (Math.abs(car.speed) < 1.5) unit.stuck += dt;
      else unit.stuck = 0;
      if (unit.stuck > 0.7) {
        control.throttle = 0;
        control.brake = 1;
        if (unit.stuck > 1.6) unit.stuck = 0;
      }

      car.update(dt, control);

      const dx = player.position.x - car.position.x;
      const dz = player.position.z - car.position.z;
      nearest = Math.min(nearest, Math.hypot(dx, dz));

      if (car.siren) {
        // A cruiser that has just been flashed at holds both lamps on.
        const lit = this.look > 0 && this.lookAt === unit;
        const red = lit || flash;
        const blue = lit || !flash;

        car.siren[0].material.color.setHex(red ? 0xff3344 : 0x3a0a12);
        car.siren[1].material.color.setHex(blue ? 0x3366ff : 0x10224a);
      }
    }

    // Drifting in front of a patrol car is asking for it.
    if (drifting && nearest < 26) this.addHeat(dt * 0.45);

    // Three bars of heat puts a block up on the road ahead, and it is taken up
    // again after a while so the same street cannot be used twice.
    this.blockCooldown = Math.max(0, this.blockCooldown - dt);

    if (this.block) {
      this.block.timer -= dt;

      if (this.block.timer <= 0 || bars < BLOCK_HEAT) {
        this.clearBlock();
      } else {
        // The bars on the block going, and the road held at a crawl taken.
        for (const car of this.block.units) {
          if (!car.siren) continue;
          car.siren[0].material.color.setHex(flash ? 0xff3344 : 0x3a0a12);
          car.siren[1].material.color.setHex(flash ? 0x10224a : 0x3366ff);
        }
      }
    } else if (bars >= BLOCK_HEAT && this.blockCooldown <= 0) {
      this.raiseBlock();
    }

    // Standing still at the block is being caught; running into it at speed is
    // a shunt, which the panels are left to remember.
    const atBlock = this.block
      ? Math.hypot(
        player.position.x - this.block.spot.x,
        player.position.z - this.block.spot.z
      ) < BLOCK_HELD
      : false;

    if ((atBlock || nearest < 7) && Math.abs(player.speed) < BLOCK_SLOW) this.bust += dt;
    else this.bust = Math.max(0, this.bust - dt * 2);

    if (this.bust > 1.1) {
      const heat = this.heat;
      this.bust = 0;
      this.escape = 0;
      this.heat = 0;
      this.clear();
      this.onEvent('busted', { heat });
      return;
    }

    // In the fog the cruisers only see as far as the road is lit, so a car that
    // pulls off the road and out of sight is lost far sooner than on a clear
    // night. The helicopter's light still counts as eyes on the car.
    const sight = 45 - Math.max(0, Math.min(1, this.surface.mist ?? 0)) * 32;

    if (this.spotted) this.escape = 0;
    else if (nearest > sight) this.escape += dt;
    else this.escape = 0;

    if (this.escape >= ESCAPE_TIME) {
      this.escape = 0;
      this.heat = 0;
      this.clear();
      this.onEvent('escaped', {});
    }
  }
}
