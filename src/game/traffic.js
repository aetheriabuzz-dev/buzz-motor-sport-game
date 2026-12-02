// The other cars on the road.
//
// They loop their block at a legal speed and nothing else: no physics, no
// collisions with the city, just enough of a car to be in the way. A player who
// slams into one gets the whole neighborhood looking, which is where the heat
// comes from.

import * as THREE from 'three';

// Each loop is a rectangle of road intersections, so the traffic never leaves
// the streets and never has to be teleported across the map.
const LOOPS = [
  [[-180, -120], [180, -120], [180, -60], [-180, -60]],
  [[-120, -180], [-120, 180], [-60, 180], [-60, -180]],
  [[60, -180], [180, -180], [180, -120], [60, -120]]
];

const COLORS = [0x2f6f8a, 0x8a4a2f, 0x5a5a66, 0x2f7a4a];

// Who is behind the wheel, for the nights they want to run for money.
const NAMES = ['Lil Ray', 'Scooter', 'Deuce', 'Tiny'];

function buildSimpleCar(color) {
  const group = new THREE.Group();
  const cube = new THREE.BoxGeometry(1, 1, 1);

  const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.35 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x16141c, roughness: 0.85 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x0f0f13, roughness: 0.95 });
  const lamp = new THREE.MeshBasicMaterial({ color: 0xffd9a0 });

  const body = new THREE.Mesh(cube, paint);
  body.scale.set(1.9, 0.55, 4.2);
  body.position.y = 0.62;
  group.add(body);

  const cabin = new THREE.Mesh(cube, dark);
  cabin.scale.set(1.6, 0.5, 1.9);
  cabin.position.set(0, 1.05, -0.2);
  group.add(cabin);

  const headlights = new THREE.Mesh(cube, lamp);
  headlights.scale.set(1.4, 0.16, 0.08);
  headlights.position.set(0, 0.7, 2.11);
  group.add(headlights);

  const wheelGeometry = new THREE.CylinderGeometry(0.36, 0.36, 0.3, 10);
  wheelGeometry.rotateZ(Math.PI / 2);
  for (const x of [-0.92, 0.92]) {
    for (const z of [-1.35, 1.35]) {
      const wheel = new THREE.Mesh(wheelGeometry, rubber);
      wheel.position.set(x, 0.36, z);
      group.add(wheel);
    }
  }

  return group;
}

export class Traffic {
  constructor(scene, count = 4) {
    this.cars = [];

    for (let i = 0; i < count; i += 1) {
      const loop = LOOPS[i % LOOPS.length];
      const group = buildSimpleCar(COLORS[i % COLORS.length]);
      scene.add(group);

      const start = loop[0];
      const next = loop[1];

      this.cars.push({
        group,
        name: NAMES[i % NAMES.length],
        loop,
        index: 1,
        x: start[0],
        z: start[1],
        heading: Math.atan2(next[0] - start[0], next[1] - start[1]),
        speed: 9 + (i % 3) * 1.6,
        stun: 0,
        // A horn goes off behind it and it pulls over for a moment.
        pull: 0,
        // A held car is standing at the lights with the player: it is not
        // driving its loop, and whoever holds it moves it.
        held: false
      });
    }
  }

  /// Moves the traffic and reports how hard the player hit one this frame: 0
  /// for nothing, up to 1 for a full-speed slam. The cars only exist while the
  /// player is in free roam, so a race is never run through a crowd.
  update(dt, player, roaming) {
    let slam = 0;

    for (const car of this.cars) {
      car.group.visible = roaming;

      if (car.held) {
        // Standing at the lights, or running for the money.
        car.group.position.set(car.x, 0, car.z);
        car.group.rotation.y = car.heading;
        continue;
      }

      if (car.stun > 0) {
        car.stun -= dt;
      } else {
        const target = car.loop[car.index];
        const dx = target[0] - car.x;
        const dz = target[1] - car.z;

        if (Math.hypot(dx, dz) < 4) {
          car.index = (car.index + 1) % car.loop.length;
        } else {
          const desired = Math.atan2(dx, dz);
          let difference = desired - car.heading;
          difference = Math.atan2(Math.sin(difference), Math.cos(difference));
          car.heading += Math.sign(difference) * Math.min(Math.abs(difference), 2.2 * dt);

          // A horn behind it pulls the car over: off its line and slow, and
          // back onto it once the horn has gone.
          const pulled = car.pull > 0;
          if (pulled) car.pull -= dt;

          const speed = pulled ? car.speed * 0.35 : car.speed;
          car.x += Math.sin(car.heading) * speed * dt;
          car.z += Math.cos(car.heading) * speed * dt;

          if (pulled) {
            car.x += Math.cos(car.heading) * 3.4 * dt;
            car.z -= Math.sin(car.heading) * 3.4 * dt;
          }
        }
      }

      if (roaming && car.stun <= 0) {
        const dx = player.position.x - car.x;
        const dz = player.position.z - car.z;
        if (dx * dx + dz * dz < 12 && Math.abs(player.speed) > 8) {
          slam = Math.max(slam, Math.min(1, Math.abs(player.speed) / 28));
          car.stun = 2.2;
        }
      }

      car.group.position.set(car.x, 0, car.z);
      car.group.rotation.y = car.heading;
    }

    return slam;
  }

  /// The horn: every car around the player pulls over for a moment. Returns
  /// whether anybody was near enough to hear it.
  honk(player) {
    let heard = false;

    for (const car of this.cars) {
      if (car.held) continue;

      const dx = car.x - player.position.x;
      const dz = car.z - player.position.z;
      if (dx * dx + dz * dz > 45 * 45) continue;

      car.pull = 1.6;
      heard = true;
    }

    return heard;
  }
}
