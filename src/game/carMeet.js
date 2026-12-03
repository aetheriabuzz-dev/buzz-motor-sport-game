// The car meet at the drift lot.
//
// Of a night the lot behind the harbor fills with parked cars and the owners
// standing by them. Stand still in the lot for a couple of seconds and three of
// them pull out after the player, a steady distance back along the line the
// player has just driven: nobody is timed and nothing is paid. Drive out of the
// lot and the meet goes home; come back to the lot and the three park again.

import * as THREE from 'three';
import { buildCar } from './carModel.js';
import { DRIFT_LOT } from './city.js';
import { disposeSceneGraph } from '../scene.js';

// How much of the lot the meet keeps off the walls.
const HALF = 18;

// Standing still for this long puts three of them on the road.
const IDLE = 2;

// Three of the cars leave; the rest of the lot stays parked.
const CRUISERS = 3;

// The distance back along the player's line each of them keeps, and the lane.
const GAP = [9, 15, 21];
const LANE = [-1.9, 0, 1.9];

const SAMPLE = 0.28;
const KEEP = 240;

// Who brought what, and the coat they are standing by it in.
const MEET = [
  { style: 'lowrider', color: 0x0f7b6c, accent: 0xe6dcbe, coat: 0x2f6f8a },
  { style: 'coupe', color: 0x53257d, accent: 0xffc23d, coat: 0x8f1d1d },
  { style: 'muscle', color: 0x8f1d1d, accent: 0x14121a, coat: 0x2f7a4a },
  { style: 'jdm', color: 0xe8e8ee, accent: 0xd11c2a, coat: 0x3a3a46 },
  { style: 'gt', color: 0xff5a1f, accent: 0x14121a, coat: 0x8a4a2f }
];

/// One of the owners, standing by the door of the car they brought.
function buildOwner(coat) {
  const group = new THREE.Group();
  const cube = new THREE.BoxGeometry(1, 1, 1);

  const cloth = new THREE.MeshStandardMaterial({ color: coat, roughness: 0.85 });
  const jeans = new THREE.MeshStandardMaterial({ color: 0x1b1a24, roughness: 0.9 });
  const skin = new THREE.MeshStandardMaterial({ color: 0x6b4a3a, roughness: 0.8 });

  const legs = new THREE.Mesh(cube, jeans);
  legs.scale.set(0.62, 0.86, 0.42);
  legs.position.y = 0.43;
  group.add(legs);

  const torso = new THREE.Mesh(cube, cloth);
  torso.scale.set(0.7, 0.72, 0.44);
  torso.position.y = 1.22;
  group.add(torso);

  for (const x of [-0.46, 0.46]) {
    const arm = new THREE.Mesh(cube, cloth);
    arm.scale.set(0.2, 0.62, 0.24);
    arm.position.set(x, 1.2, 0);
    group.add(arm);
  }

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), skin);
  head.position.y = 1.75;
  group.add(head);

  return group;
}

export class CarMeet {
  constructor({ scene, getPlayer, surface }) {
    this.scene = scene;
    this.getPlayer = getPlayer;
    this.surface = surface;

    this.state = 'home';
    this.idle = 0;
    this.away = false;
    this.sampleTimer = 0;
    this.trail = [];

    this.cars = MEET.map((entry, index) => {
      const model = buildCar({ style: entry.style, color: entry.color, accent: entry.accent });
      model.group.visible = false;
      this.scene.add(model.group);

      return {
        index,
        group: model.group,
        wheels: model.wheels,
        beams: model.beams,
        x: DRIFT_LOT.x,
        z: DRIFT_LOT.z,
        heading: Math.PI,
        spin: 0
      };
    });

    this.owners = MEET.map((entry) => {
      const owner = buildOwner(entry.coat);
      owner.visible = false;
      this.scene.add(owner);
      return owner;
    });
  }

  inside(player) {
    return Math.abs(player.position.x - DRIFT_LOT.x) < HALF
      && Math.abs(player.position.z - DRIFT_LOT.z) < HALF;
  }

  /// The lot fills: the cars in a line at the back of it and the owners
  /// standing by the doors.
  park() {
    this.state = 'parked';
    this.idle = 0;
    this.away = false;
    this.trail.length = 0;

    this.cars.forEach((car, index) => {
      car.x = DRIFT_LOT.x + (index - 2) * 7;
      car.z = DRIFT_LOT.z + HALF - 7;
      car.heading = Math.PI;
      car.group.position.set(car.x, 0, car.z);
      car.group.rotation.y = car.heading;
      car.group.visible = true;
      for (const beam of car.beams) beam.visible = false;

      const owner = this.owners[index];
      owner.position.set(car.x - 2.1, 0, car.z + 1.2);
      owner.rotation.y = 0;
      owner.visible = true;
    });
  }

  /// Three of them pull out of the line after the player, their headlights on.
  startCruise(player) {
    this.state = 'cruise';
    this.idle = 0;
    this.away = false;
    this.sampleTimer = 0;
    this.trail.length = 0;

    this.cars.forEach((car, index) => {
      this.owners[index].visible = false;
      if (index >= CRUISERS) return;

      for (const beam of car.beams) beam.visible = true;
      car.spin = 0;
    });

    this.seed(player);
  }

  sendHome() {
    if (this.state === 'home') return;

    this.state = 'home';
    this.idle = 0;
    this.away = false;
    this.trail.length = 0;

    for (const car of this.cars) {
      car.group.visible = false;
      for (const beam of car.beams) beam.visible = false;
    }

    for (const owner of this.owners) owner.visible = false;
  }

  update(dt, roaming) {
    const player = this.getPlayer();

    // The meet is out of a night only, and it goes home with the day.
    if (!roaming || !this.surface.lights) {
      this.sendHome();
      return;
    }

    const inside = this.inside(player);

    if (this.state === 'cruise') {
      this.cruise(dt, player, inside);
      return;
    }

    // Driving out of the lot is the meet going home.
    if (!inside) {
      this.sendHome();
      return;
    }

    if (this.state !== 'parked') this.park();

    // Standing in the lot for a couple of seconds puts three of them on the road.
    this.idle = Math.abs(player.speed) < 1.5 ? this.idle + dt : 0;
    if (this.idle < IDLE) return;

    this.startCruise(player);
  }

  cruise(dt, player, inside) {
    // Back in the lot after the run: the three park again.
    if (!this.away) {
      if (!inside) this.away = true;
    } else if (inside && Math.abs(player.speed) < 4) {
      this.park();
      return;
    }

    this.sampleTimer -= dt;
    if (this.sampleTimer <= 0) {
      this.sampleTimer = SAMPLE;
      this.record(player);
    }

    for (const car of this.cars) {
      if (car.index >= CRUISERS) continue;

      const point = this.pointAt(GAP[car.index]);
      if (!point) continue;

      this.steer(car, this.lane(point, LANE[car.index]), dt);
    }
  }

  /// The line starts where the player is, drawn back behind the car so the
  /// three of them have a distance to keep from the first frame.
  seed(player) {
    const x = player.position.x;
    const z = player.position.z;
    const heading = player.heading;

    this.trail.length = 0;

    for (let i = 0; i < 10; i += 1) {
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

  steer(car, target, dt) {
    const dx = target.x - car.x;
    const dz = target.z - car.z;
    const distance = Math.hypot(dx, dz);

    if (distance > 0.01) {
      // Close on the line quickly, so the distance back stays steady.
      const reach = Math.min(52, distance * 6 + 2);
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
    for (const owner of this.owners) {
      this.scene.remove(owner);
      disposeSceneGraph(owner);
    }
    this.cars = [];
    this.owners = [];
  }
}
