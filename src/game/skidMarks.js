// The rubber the car leaves on the road.
//
// A drift, a burnout or a hard stop puts a scuff of black rubber under each
// rear tyre, and the scuffs follow the line the car actually took rather than
// the road it meant to take. They are drawn as flat quads in one instanced
// mesh, a fraction above the tarmac, so they cost a single draw call, sit under
// every car and every racing line, and slow nothing down. They fade back into
// the road over a minute or so, and the oldest go first when the pool is full.

import * as THREE from 'three';
import { disposeSceneGraph } from '../scene.js';

// How many scuffs are kept at once: two rear tyres, enough of them to read as
// a long pair of lines down the road before the oldest are drawn over.
const MAX = 1200;

// How far the car travels between one scuff and the next, how wide a tyre is,
// and how high off the road the rubber sits so it is never lost in the tarmac.
const STEP = 0.7;
const WIDTH = 0.36;
const LIFT = 0.055;

// How long a scuff stays down before the road swallows it, and the two colours
// it fades between: fresh rubber and the road it was laid on.
const FADE = 80;
const RUBBER = 0x0a0810;
const TARMAC = 0x171021;

// What counts as the tyres breaking loose: the handbrake down, the car sliding
// sideways, the throttle spinning them up from a standstill, or the brakes on
// hard enough to lock them.
const SLIDE = 4.2;
const SPIN = 6;
const STOP = 18;

export class SkidMarks {
  constructor({ scene, getPlayer, getControl }) {
    this.scene = scene;
    this.getPlayer = getPlayer;
    this.getControl = getControl;

    this.cursor = 0;
    this.ages = new Float32Array(MAX).fill(2);
    this.timer = 0.12;
    this.lastSpeed = 0;

    // Where each rear tyre was when it last laid a scuff, and whether it has
    // laid one at all since the tyres stopped sliding.
    this.spot = [{ x: 0, z: 0 }, { x: 0, z: 0 }];
    this.started = [false, false];

    this.colour = new THREE.Color();
    this.rubber = new THREE.Color(RUBBER);
    this.tarmac = new THREE.Color(TARMAC);

    this.build();
  }

  build() {
    // One flat quad, unit sized, laid under the tyres rather than stood up.
    const geometry = new THREE.PlaneGeometry(1, 1);
    geometry.rotateX(-Math.PI / 2);

    const material = new THREE.MeshBasicMaterial({ color: 0xffffff });

    this.mesh = new THREE.InstancedMesh(geometry, material, MAX);
    // The scuffs are laid all over the city, so the mesh's own bounds are of
    // no use to the renderer.
    this.mesh.frustumCulled = false;

    this.dummy = new THREE.Object3D();
    this.dummy.scale.set(0, 0, 0);
    this.dummy.updateMatrix();

    for (let i = 0; i < MAX; i += 1) {
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      this.mesh.setColorAt(i, this.colour.setHex(TARMAC));
    }

    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;

    this.scene.add(this.mesh);
  }

  /// One scuff from where a tyre was to where it is now.
  lay(wheel, x, z) {
    const spot = this.spot[wheel];

    const dx = x - spot.x;
    const dz = z - spot.z;
    const length = Math.hypot(dx, dz);
    if (length < 0.001) return;

    const index = this.cursor;
    this.cursor = (this.cursor + 1) % MAX;
    this.ages[index] = 0;

    // A quad as long as the car travelled and turned with the way it went, so
    // a pair of them reads as two lines round a corner.
    this.dummy.position.set((x + spot.x) / 2, LIFT, (z + spot.z) / 2);
    this.dummy.rotation.set(0, Math.atan2(dx, dz), 0);
    this.dummy.scale.set(WIDTH, 1, length + 0.04);
    this.dummy.updateMatrix();

    this.mesh.setMatrixAt(index, this.dummy.matrix);
    this.mesh.instanceMatrix.needsUpdate = true;

    this.mesh.setColorAt(index, this.colour.setHex(RUBBER));
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  /// The scuffs thin back into the tarmac, oldest first.
  recolour() {
    for (let i = 0; i < MAX; i += 1) {
      if (this.ages[i] > 1) continue;

      const left = Math.max(0, 1 - this.ages[i]);
      this.colour.copy(this.tarmac).lerp(this.rubber, left);
      this.mesh.setColorAt(i, this.colour);
    }

    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  update(dt, active) {
    const car = this.getPlayer();
    const speed = Math.abs(car.speed);

    // They are on the road for a minute or so and then they are gone.
    if (dt > 0) {
      for (let i = 0; i < MAX; i += 1) {
        if (this.ages[i] <= 1) this.ages[i] += dt / FADE;
      }

      this.timer -= dt;
      if (this.timer <= 0) {
        this.timer = 0.12;
        this.recolour();
      }
    }

    // Off the ground or out of the driving, and the next scuff starts a new
    // line rather than joining the one before it.
    if (!active || car.position.y > 0.25) {
      this.started[0] = false;
      this.started[1] = false;
      this.lastSpeed = speed;
      return;
    }

    const control = this.getControl();
    const drop = dt > 0 ? (this.lastSpeed - speed) / dt : 0;
    this.lastSpeed = speed;

    const spinning = control.throttle > 0.5 && speed < SPIN;
    const stopping = control.brake > 0.5 && speed > 8 && drop > STOP;
    const sliding = (control.handbrake && speed > 2)
      || Math.abs(car.lateral) > SLIDE
      || spinning
      || stopping;

    if (!sliding) {
      this.started[0] = false;
      this.started[1] = false;
      return;
    }

    // Under the two rear tyres, where the car is now.
    const back = car.length / 2 - 0.95;
    const side = car.width / 2 - 0.12;
    const forwardX = Math.sin(car.heading);
    const forwardZ = Math.cos(car.heading);
    const rightX = Math.cos(car.heading);
    const rightZ = -Math.sin(car.heading);

    for (let wheel = 0; wheel < 2; wheel += 1) {
      const out = wheel === 0 ? side : -side;
      const x = car.position.x - forwardX * back + rightX * out;
      const z = car.position.z - forwardZ * back + rightZ * out;

      const spot = this.spot[wheel];
      if (!this.started[wheel]) {
        this.started[wheel] = true;
        spot.x = x;
        spot.z = z;
        continue;
      }

      if (Math.hypot(x - spot.x, z - spot.z) < STEP) continue;

      this.lay(wheel, x, z);
      spot.x = x;
      spot.z = z;
    }
  }

  dispose() {
    this.scene.remove(this.mesh);
    disposeSceneGraph(this.mesh);
    this.mesh = null;
  }
}
