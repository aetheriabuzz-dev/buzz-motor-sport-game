// The crew that rides with the player.
//
// Two cars out of the Buzz Motor Sport forecourt. There is no driving brain here
// and no physics: the crew rides the line the player has just driven, a little way
// back along it, so it is always on the road the player chose and never has to
// find its own way through the city. It drops back when the player opens it up,
// closes in at a cruise, and pulls up on either side when the player sits still
// at a light.

import { buildCar, createGlowMesh } from './carModel.js';
import { SHOP } from './city.js';
import { disposeSceneGraph } from '../scene.js';

// Who rides in them, and what they bring out of the shop.
const CREW = [
  { style: 'lowrider', color: 0x2f6f8a, accent: 0xffd166 },
  { style: 'coupe', color: 0x8a2f4a, accent: 0xfff0c0 }
];

// How far back each of them sits on the line at a cruise, and how far out to its
// side: two cars staggered, the way a convoy runs.
const GAP = [9, 16];
const LANE = [-1.9, 1.9];

// Where they pull up when the player is standing still: one to each side.
const ALONGSIDE = [3.4, -3.4];

// The line is sampled rather than smoothed, so a corner is a corner.
const SAMPLE = 0.28;
const KEEP = 260;

export class Crew {
  constructor({ scene, getPlayer }) {
    this.scene = scene;
    this.getPlayer = getPlayer;

    this.out = false;
    this.idle = 0;
    this.sampleTimer = 0;
    this.trail = [];

    this.cars = CREW.map((entry, index) => {
      const model = buildCar({ style: entry.style, color: entry.color, accent: entry.accent });

      // Headlights on: the crew is seen coming before it is heard. One beam
      // material per car, so this only brightens these two.
      for (const beam of model.beams) {
        beam.visible = true;
        beam.material.opacity = 0.16;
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
        width: model.width,
        length: model.length,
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

    for (const car of this.cars) car.group.visible = true;

    // The line starts where the player stands, so the two of them come to it.
    this.seed();
  }

  sendHome() {
    this.out = false;
    this.idle = 0;
    this.trail.length = 0;
    this.parkAll();
  }

  /// The crew is painted the way the car the player is driving is: their bodies
  /// in its colour, the stripe and the rims in its accent, and the same pool of
  /// light under them if the paint bay fitted an underglow to it. Repainting in
  /// the bay repaints them where they stand.
  setPaint({ color, accent, glow } = {}) {
    const wanted = typeof glow === 'number' ? glow : null;

    for (const car of this.cars) {
      if (typeof color === 'number') car.paint.color.setHex(color);
      if (typeof accent === 'number') car.trim.color.setHex(accent);

      if (car.glow === wanted) continue;

      car.glow = wanted;
      this.fitGlow(car, wanted);
    }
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

  /// The player was put down somewhere else: the crew stands behind them rather
  /// than driving across the city to catch up.
  regroup() {
    if (!this.out) return;

    this.idle = 0;
    this.trail.length = 0;
    this.seed();

    const player = this.getPlayer();
    const heading = player.heading;
    const forwardX = Math.sin(heading);
    const forwardZ = Math.cos(heading);
    const rightX = Math.cos(heading);
    const rightZ = -Math.sin(heading);

    for (const car of this.cars) {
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
      return;
    }

    const player = this.getPlayer();
    const speed = Math.abs(player.speed);

    this.sampleTimer -= dt;
    if (this.sampleTimer <= 0) {
      this.sampleTimer = SAMPLE;
      this.record(player);
    }

    // The player standing still at a light gets the crew along either side.
    this.idle = speed < 1.5 ? this.idle + dt : 0;
    const alongside = this.idle > 0.9;

    // The faster the player goes, the further back the crew is left.
    const back = Math.min(38, GAP[0] + speed * 0.5);

    for (const car of this.cars) {
      let target;

      if (alongside) {
        target = this.beside(player, ALONGSIDE[car.index]);
      } else {
        const point = this.pointAt(back + (GAP[car.index] - GAP[0]));
        if (!point) continue;
        target = this.lane(point, LANE[car.index]);
      }

      this.steer(car, target, dt);
    }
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
    for (const car of this.cars) {
      car.x = SHOP.x + (car.index === 0 ? -2.4 : 2.4);
      car.z = SHOP.front + 2;
      car.heading = 0;
      car.group.position.set(car.x, 0, car.z);
      car.group.rotation.y = 0;
      car.group.visible = false;
    }
  }

  dispose() {
    for (const car of this.cars) {
      this.scene.remove(car.group);
      disposeSceneGraph(car.group);
    }
    this.cars = [];
  }
}
