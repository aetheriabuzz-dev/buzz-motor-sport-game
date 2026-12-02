// The slalom down Crenshaw.
//
// A line of cones down the west straight, from just past the drift lot, with a
// painted line across the road where the run starts. Pull up to the line and
// stop, and the clock starts counting: every cone has to be passed on its right
// side, one after another, and a cone that is knocked over — or gone round on
// the wrong side — adds a second to the clock. Passing the last of them writes
// the run against the best time ever run, which is kept with the career.

import * as THREE from 'three';
import { disposeSceneGraph } from '../scene.js';

// Where the line and the cones are: the middle of the west straight, from the
// drift lot end of it, and how far apart the cones stand.
const LINE_X = -180;
const START = { x: LINE_X, z: -12 };
const FIRST = -8;
const SPACING = 16;
const COUNT = 12;

// How close the car has to stop to the line to take the start, how far off it
// has to be before the run can be taken again, and how close a cone has to come
// for the car to be into it.
const OFFER = 4;
const RE_ARM = 22;
const HIT = 1.9;

// How far off the line the car can wander before the run is dropped, and what
// a cone costs on the clock.
const WANDER = 26;
const PENALTY = 1;

const CONES = [];
for (let i = 0; i < COUNT; i += 1) {
  CONES.push({ x: LINE_X, z: FIRST + i * SPACING });
}

/// A cone: orange with a band of white round it, so it stands out from the
/// tarmac under it.
function coneTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#ff7733';
  ctx.fillRect(0, 0, 32, 64);

  ctx.fillStyle = '#f7f1ff';
  ctx.fillRect(0, 22, 32, 12);

  ctx.fillStyle = 'rgba(18, 10, 24, 0.3)';
  ctx.fillRect(0, 60, 32, 4);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/// The line the run starts from, painted across the road.
function lineTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');

  for (let x = 0; x < 20; x += 1) {
    for (let y = 0; y < 2; y += 1) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#f7f1ff' : '#ff7733';
      ctx.fillRect(x * 8, y * 8, 8, 8);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class Slalom {
  constructor({ scene, getPlayer, best = 0, onStart, onFinish }) {
    this.scene = scene;
    this.getPlayer = getPlayer;
    this.onStart = onStart;
    this.onFinish = onFinish;

    this.state = 'idle';
    this.time = 0;
    this.next = 0;
    this.best = best;
    this.armed = true;
    this.near = false;

    this.down = CONES.map(() => false);
    this.dummy = new THREE.Object3D();

    this.build();
  }

  /// How many cones the run has to pass.
  get total() {
    return COUNT;
  }

  // ---- what stands on the road ------------------------------------------

  build() {
    const group = new THREE.Group();
    this.group = group;
    this.scene.add(group);

    const line = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 1.7),
      new THREE.MeshBasicMaterial({ map: lineTexture(), transparent: true, opacity: 0.9 })
    );
    line.rotation.x = -Math.PI / 2;
    line.position.set(START.x, 0.06, START.z);
    group.add(line);

    // The cones are one instanced mesh: a single draw call for the line of
    // them, and each is moved on its own when it goes down.
    const geometry = new THREE.ConeGeometry(0.45, 1.2, 10);
    const material = new THREE.MeshStandardMaterial({
      map: coneTexture(), roughness: 0.66, metalness: 0.06
    });

    this.mesh = new THREE.InstancedMesh(geometry, material, COUNT);
    this.mesh.frustumCulled = false;
    group.add(this.mesh);

    this.resetCones();
  }

  /// Every cone standing again, at the start of a run.
  resetCones() {
    for (let i = 0; i < COUNT; i += 1) {
      this.down[i] = false;
      this.writeCone(i);
    }

    this.mesh.instanceMatrix.needsUpdate = true;
  }

  /// One cone: standing on the road, or lying where it was knocked.
  writeCone(index) {
    const cone = CONES[index];
    const down = this.down[index];

    this.dummy.position.set(cone.x, down ? 0.28 : 0.6, cone.z);
    this.dummy.rotation.set(down ? 1.4 : 0, index * 1.7, 0);
    this.dummy.scale.set(1, 1, 1);
    this.dummy.updateMatrix();

    this.mesh.setMatrixAt(index, this.dummy.matrix);
  }

  // ---- the run ----------------------------------------------------------

  begin() {
    this.state = 'run';
    this.time = 0;
    this.next = 0;
    this.near = false;

    this.resetCones();
    if (this.onStart) this.onStart();
  }

  /// The run is dropped: nothing is written against the best.
  abandon() {
    this.state = 'idle';
    this.time = 0;
    this.next = 0;

    this.resetCones();
  }

  /// A cone goes down, and a second goes on the clock with it.
  knock(index) {
    this.down[index] = true;
    this.writeCone(index);
    this.mesh.instanceMatrix.needsUpdate = true;
    this.time += PENALTY;
  }

  /// The last cone is passed: the run is written against the best ever run.
  finish() {
    const time = this.time;

    this.state = 'idle';
    this.next = 0;
    this.armed = false;

    let beaten = false;
    if (this.best <= 0 || time < this.best) {
      this.best = time;
      beaten = true;
    }

    if (this.onFinish) this.onFinish({ time, best: this.best, beaten });
  }

  update(dt, roaming) {
    const car = this.getPlayer();

    if (!roaming) {
      if (this.state === 'run') this.abandon();
      this.near = false;
      return;
    }

    if (this.state === 'idle') {
      const away = Math.hypot(car.position.x - START.x, car.position.z - START.z);

      // Driving off from the line is what readies it for the next run.
      if (away > RE_ARM) this.armed = true;

      this.near = this.armed && away < OFFER;
      if (!this.near) return;
      if (Math.abs(car.speed) > 2.5) return;

      this.begin();
      return;
    }

    // Off the road, or back down the run, and the clock is dropped.
    if (Math.abs(car.position.x - LINE_X) > WANDER || car.position.z < START.z - 8) {
      this.abandon();
      return;
    }

    this.time += dt;

    const cone = CONES[this.next];
    if (!cone) {
      this.finish();
      return;
    }

    const dx = car.position.x - cone.x;
    const dz = car.position.z - cone.z;

    // Into the cone: down it goes, and a second with it.
    if (dx * dx + dz * dz < HIT * HIT) {
      this.knock(this.next);
      this.next += 1;
      if (this.next >= CONES.length) this.finish();
      return;
    }

    // Drawn level with it: on its right side the cone is passed, and on the
    // wrong side it goes down the way a knocked one does.
    if (car.position.z < cone.z) return;

    if (car.position.x < cone.x) this.knock(this.next);

    this.next += 1;
    if (this.next >= CONES.length) this.finish();
  }

  dispose() {
    this.scene.remove(this.group);
    disposeSceneGraph(this.group);
    this.mesh = null;
  }
}
