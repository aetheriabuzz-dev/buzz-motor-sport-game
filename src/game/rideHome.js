// The ride home from the picture.
//
// When the picture at the drive-in is over and the crowd pulls out, one of them
// turns out of the lot after the player: he picks them up on the harbour road,
// draws alongside and wants a run back down to the diner for whatever the player
// will put on it. It goes off from the roll with no countdown, it is settled in the
// diner's lot, and the stake changes hands there. A player who does not take it up
// watches him pull away and go home.

import * as THREE from 'three';
import { buildCar } from './carModel.js';
import { DINER, DRIVE_IN } from './city.js';
import { disposeSceneGraph } from '../scene.js';

// What he will put on the run, from a little to a lot.
export const RIDE_STAKES = [200, 500, 1200];

// The car that comes out of the rows after the player, and what the city calls him.
const DRIVER = {
  style: 'gt',
  color: 0xff5a1f,
  accent: 0x14121a,
  name: 'The orange GT'
};

// The way home: out of the drive-in's lot, onto the harbour road, east along it and
// down Crenshaw into the diner's lot.
const ROUTE = [
  { x: DRIVE_IN.x + 15, z: DRIVE_IN.screen - 4 },
  { x: -60, z: -58 },
  { x: 180, z: -58 },
  { x: 180, z: -156 },
  { x: DINER.x, z: DINER.front - DINER.frontDepth / 2 }
];

// How far off a place counts as reaching it, how close he has to be to pull
// alongside, how fast he comes out after the player, and how quickly he runs the
// road home.
const REACHED = 6;
const BESIDE = 3.6;
const DRAW = 11;
const OUT_SPEED = 48;
const PACE = 34;

// How long he looks for the player, how long he waits alongside, and how long the
// run home is given before it is his.
const CHASE = 22;
const WAIT = 16;
const LIMIT = 90;

export class RideHome {
  constructor({ scene, getPlayer, surface, arrived, onOffer, onResult }) {
    this.scene = scene;
    this.getPlayer = getPlayer || (() => null);
    this.surface = surface ?? { lights: false };
    // Whether the player is stood in the diner's lot, which is where it is settled.
    this.arrived = arrived || (() => false);
    this.onOffer = onOffer;
    this.onResult = onResult;

    this.state = 'off';
    this.timer = 0;
    this.leg = 0;
    this.stake = 0;

    this.build();
  }

  build() {
    const model = buildCar({ style: DRIVER.style, color: DRIVER.color, accent: DRIVER.accent });
    model.group.visible = false;
    this.scene.add(model.group);

    this.car = {
      group: model.group,
      wheels: model.wheels,
      beams: model.beams,
      x: ROUTE[0].x,
      z: ROUTE[0].z,
      heading: 0,
      spin: 0
    };
  }

  /// The picture is over: the crowd pulls out, and one of them turns for the harbour
  /// road after the player.
  start() {
    if (this.state !== 'off') return;

    const car = this.car;
    car.x = ROUTE[0].x;
    car.z = ROUTE[0].z;
    car.heading = Math.atan2(ROUTE[1].x - ROUTE[0].x, ROUTE[1].z - ROUTE[0].z);

    for (const beam of car.beams) beam.visible = !!this.surface.lights;

    car.group.position.set(car.x, 0, car.z);
    car.group.rotation.y = car.heading;
    car.group.visible = true;

    this.state = 'out';
    this.timer = 0;
    this.leg = 0;
    this.stake = 0;
  }

  /// Alongside the player, with the stakes on the table.
  open() {
    this.state = 'alongside';
    this.timer = 0;

    if (this.onOffer) this.onOffer(RIDE_STAKES, DRIVER.name);
  }

  /// The player has picked a stake: it goes off from the roll, from where the two
  /// cars stand.
  accept(stake) {
    if (this.state !== 'alongside') return false;

    this.stake = stake;
    this.state = 'run';
    this.timer = 0;
    this.leg = this.nearestLeg();

    return true;
  }

  /// The player wants no part of it: he goes home.
  decline() {
    if (this.state === 'alongside') this.goHome();
  }

  /// Off the road for the night, or a race is starting: he is gone.
  cancel() {
    if (this.state === 'off') return;

    this.car.group.visible = false;
    this.state = 'off';
    this.timer = 0;
    this.leg = 0;
    this.stake = 0;
  }

  /// The leg of the road home nearest to where he stands, so a run taken up late
  /// still goes the right way.
  nearestLeg() {
    let best = 0;
    let bestDistance = Infinity;

    for (let i = 0; i < ROUTE.length; i += 1) {
      const distance = Math.hypot(ROUTE[i].x - this.car.x, ROUTE[i].z - this.car.z);
      if (distance >= bestDistance) continue;

      bestDistance = distance;
      best = i;
    }

    return best;
  }

  /// The spot alongside the player, on his own side of the road.
  alongside(player) {
    return {
      x: player.position.x + Math.cos(player.heading) * BESIDE,
      z: player.position.z - Math.sin(player.heading) * BESIDE
    };
  }

  update(dt, player) {
    if (this.state === 'off' || !player) return;

    const car = this.car;
    for (const beam of car.beams) beam.visible = !!this.surface.lights;

    this.timer += dt;

    if (this.state === 'home') {
      this.drive(dt, ROUTE[0], PACE);

      // Out of sight of the player, he is gone for the night rather than seen
      // crossing the city.
      const away = Math.hypot(player.position.x - car.x, player.position.z - car.z);
      if (away > 90) {
        this.cancel();
        return;
      }

      const distance = Math.hypot(ROUTE[0].x - car.x, ROUTE[0].z - car.z);
      if (distance < REACHED && this.timer > 3) this.cancel();
      return;
    }

    if (this.state === 'out') {
      const target = this.alongside(player);
      this.drive(dt, target, OUT_SPEED);

      const distance = Math.hypot(target.x - car.x, target.z - car.z);
      if (distance < DRAW && Math.abs(player.speed) > 3) {
        this.open();
        return;
      }

      if (this.timer > CHASE) this.goHome();
      return;
    }

    if (this.state === 'alongside') {
      // He holds station beside the player's window, and will not wait there for
      // ever.
      this.drive(dt, this.alongside(player), Math.max(14, Math.abs(player.speed) + 4));

      if (this.timer > WAIT) this.goHome();
      return;
    }

    // The run home: out onto the harbour road, east along it and down into the
    // diner's lot.
    const target = ROUTE[this.leg];
    const distance = Math.hypot(target.x - car.x, target.z - car.z);

    if (distance < 5) {
      this.leg += 1;

      if (this.leg >= ROUTE.length) {
        this.settle(false);
        return;
      }
    }

    this.drive(dt, ROUTE[this.leg], PACE);

    if (this.arrived()) {
      this.settle(true);
      return;
    }

    if (this.timer > LIMIT) this.settle(false);
  }

  /// Along the road to a point, the wheels turning with the ground he covers and the
  /// nose following the line.
  drive(dt, target, speed) {
    const car = this.car;
    const dx = target.x - car.x;
    const dz = target.z - car.z;
    const distance = Math.hypot(dx, dz);

    if (distance > 0.01) {
      const step = Math.min(distance, speed * dt);

      car.x += (dx / distance) * step;
      car.z += (dz / distance) * step;

      car.spin -= step / 0.38;
      for (const wheel of car.wheels) wheel.spin.rotation.x = car.spin;
    }

    if (distance > 3) {
      const wanted = Math.atan2(dx, dz);
      let difference = wanted - car.heading;
      difference = Math.atan2(Math.sin(difference), Math.cos(difference));
      car.heading += Math.sign(difference) * Math.min(Math.abs(difference), 3.4 * dt);
    }

    car.group.position.set(car.x, 0, car.z);
    car.group.rotation.y = car.heading;
  }

  /// Away from the player and back into the rows, and out of the night.
  goHome() {
    this.state = 'home';
    this.timer = 0;
  }

  /// Settled in the diner's lot: the stake changes hands, and he goes home.
  settle(won) {
    const stake = this.stake;

    this.stake = 0;
    this.goHome();

    if (this.onResult) this.onResult({ won, stake, name: DRIVER.name });
  }

  dispose() {
    this.scene.remove(this.car.group);
    disposeSceneGraph(this.car.group);
    this.state = 'off';
  }
}
