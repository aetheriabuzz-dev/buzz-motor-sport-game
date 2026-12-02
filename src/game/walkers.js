// The folks on foot about the city.
//
// They stand about in small groups on the corners of the grid, along the shoulder
// of the strip and outside the shop's forecourt, drawn as two instanced meshes so
// a crowd of them costs little. They step back out of the road as a car comes at
// them and drift back to the kerb once it has gone, and a car put through them
// at speed scatters them out of its way rather than through them.
//
// Nobody is on foot while a race is running: the street is the cars' then.

import * as THREE from 'three';
import { ROAD_WIDTH, SHOP } from './city.js';

// How far off the middle of the road they stand, and how far back off it they
// step when a car comes at them.
const KERB = ROAD_WIDTH / 2 + 0.7;
const STEP_BACK = 3.4;

// How far off a car is before they step back out of its way, how close it has to
// come to scatter them, and how fast it has to be going to do it.
const NEAR = 16;
const SCATTER_NEAR = 5.5;
const SCATTER_SPEED = 12;

// How many stand in a group, how far apart they stand in it, and how far apart
// the groups are along the strip.
const GROUP = 3;
const SPREAD = 1.15;
const STRIP_STEP = 60;

// The strip runs down Harbor Gateway on the road at z = -60, so the groups along
// it stand on that shoulder.
const STRIP_Z = -60;

// The corners they stand on: the intersections of the grid, each corner taken.
const CORNERS = [
  [-120, -120], [-60, -120], [0, -120], [60, -120],
  [-120, -60], [0, -60], [60, -60],
  [-120, 0], [0, 0], [60, 0],
  [-120, 60], [0, 60]
];

// What they are wearing, and the skin they are in.
const CLOTHES = [0x3a3048, 0x4a2f3a, 0x2f3a44, 0x43304a, 0x55403a, 0x2c2c38];
const SKINS = [0x8a5a42, 0x6f4632, 0xa4714f, 0x5c3a28, 0x9a6a4a];

/// Where they stand about: a place on the pavement, and which way is off the
/// road from it, so they step away from the road rather than into it.
function standSpots() {
  const spots = [];

  // The corners of the grid: a couple of them stood on every kerb corner.
  for (const [cx, cz] of CORNERS) {
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const diag = Math.hypot(sx, sz);

        for (let index = 0; index < GROUP - 1; index += 1) {
          const along = index * SPREAD;

          spots.push({
            x: cx + sx * (KERB + along * 0.4),
            z: cz + sz * (KERB + along),
            nx: sx / diag,
            nz: sz / diag
          });
        }
      }
    }
  }

  // The shoulder of the strip: groups down both sides of it, seen from the line
  // as well as from the shut-down road.
  for (let x = -120; x <= 120; x += STRIP_STEP) {
    for (const side of [-1, 1]) {
      for (let index = 0; index < GROUP; index += 1) {
        spots.push({
          x: x + (index - (GROUP - 1) / 2) * SPREAD,
          z: STRIP_Z + side * KERB,
          nx: 0,
          nz: side
        });
      }
    }
  }

  // Outside the shop: a group stood on the edge of the forecourt, on the side
  // the street is on.
  for (let index = 0; index < GROUP; index += 1) {
    spots.push({
      x: SHOP.x - 12 + index * SPREAD,
      z: SHOP.front + 16,
      nx: 0,
      nz: -1
    });
  }

  return spots;
}

export class Walkers {
  constructor(scene) {
    this.scene = scene;
    this.time = 0;
    this.shown = false;

    this.people = standSpots().map((spot, index) => ({
      x: spot.x,
      z: spot.z,
      nx: spot.nx,
      nz: spot.nz,
      // How tall they stand, so a group is not all one height.
      scale: 0.9 + (index % 5) * 0.05,
      // How far back off the road they have stepped, how far a car at speed has
      // scattered them and which way, and how they stand about and face.
      step: 0,
      leap: 0,
      leapX: 0,
      leapZ: 0,
      phase: index * 1.7,
      face: Math.atan2(spot.nx, spot.nz) + Math.PI
    }));

    const count = this.people.length;

    // A body and a head each, so a crowd of them is two draws rather than two
    // for every one of them.
    this.bodies = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.46, 0.9, 0.46),
      new THREE.MeshStandardMaterial({ roughness: 0.9 }),
      count
    );
    this.heads = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.2, 6, 5),
      new THREE.MeshStandardMaterial({ roughness: 0.8 }),
      count
    );

    this.dummy = new THREE.Object3D();
    this.colour = new THREE.Color();

    this.people.forEach((person, index) => {
      this.bodies.setColorAt(index, this.colour.setHex(CLOTHES[index % CLOTHES.length]));
      this.heads.setColorAt(index, this.colour.setHex(SKINS[index % SKINS.length]));
    });

    if (this.bodies.instanceColor) this.bodies.instanceColor.needsUpdate = true;
    if (this.heads.instanceColor) this.heads.instanceColor.needsUpdate = true;

    this.bodies.visible = false;
    this.heads.visible = false;

    this.scene.add(this.bodies);
    this.scene.add(this.heads);

    this.apply();
  }

  /// Where they stand this frame: out of the road as far as a car has come at
  /// them, and out of the way of one put through them at speed.
  apply() {
    for (let index = 0; index < this.people.length; index += 1) {
      const person = this.people[index];

      const bob = Math.abs(Math.sin(this.time * 1.7 + person.phase)) * 0.05;
      const back = person.step * STEP_BACK + person.leap * 2.6;

      const x = person.x + person.nx * back + person.leapX * person.leap * 1.8;
      const z = person.z + person.nz * back + person.leapZ * person.leap * 1.8;

      // A body put through them at speed ducks a little as it goes by.
      const s = person.scale * (1 - person.leap * 0.12);

      this.dummy.position.set(x, 0.45 * s + bob, z);
      this.dummy.rotation.set(0, person.face, 0);
      this.dummy.scale.set(s, s, s);
      this.dummy.updateMatrix();
      this.bodies.setMatrixAt(index, this.dummy.matrix);

      this.dummy.position.set(x, 1.06 * s + bob, z);
      this.dummy.updateMatrix();
      this.heads.setMatrixAt(index, this.dummy.matrix);
    }

    this.bodies.instanceMatrix.needsUpdate = true;
    this.heads.instanceMatrix.needsUpdate = true;
  }

  /// The crowd on the street is moved: they stand about, step back off the road
  /// as a car comes at them and drift back to the kerb once it has gone, and a
  /// car put through them at speed scatters them. Nobody is on foot while a race
  /// is running.
  update(dt, player, roaming) {
    this.time += dt;

    // While a race is running the street belongs to the cars, so nobody is out
    // on it.
    if (!roaming) {
      if (this.shown) {
        this.shown = false;
        this.bodies.visible = false;
        this.heads.visible = false;
      }
      return;
    }

    if (!this.shown) {
      this.shown = true;
      this.bodies.visible = true;
      this.heads.visible = true;
    }

    const speed = Math.abs(player.speed);

    for (const person of this.people) {
      const dx = person.x - player.position.x;
      const dz = person.z - player.position.z;
      const away = Math.hypot(dx, dz);

      // The closer the car is, the further back off the road they step, and they
      // are back on the kerb once it has gone.
      const near = away < NEAR ? 1 - away / NEAR : 0;

      person.step = Math.max(person.step - dt * 0.8, near);
      person.leap = Math.max(0, person.leap - dt * 1.6);

      // A car put through them at speed scatters them out of its way.
      if (away < SCATTER_NEAR && speed > SCATTER_SPEED) {
        person.leap = 1;

        if (away > 0.001) {
          person.leapX = dx / away;
          person.leapZ = dz / away;
        }
      }
    }

    this.apply();
  }
}
