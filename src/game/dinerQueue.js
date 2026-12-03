// The crowd at the diner after the picture.
//
// When the picture at the drive-in is over the crowd does not all go home: car after
// car turns down Crenshaw and fills the diner's lot, queueing nose in at the counter
// with their tail lights red across the tarmac. The queue thins out through the night
// as the counter serves them, one car pulling away at a time, until the lot is empty
// again.

import * as THREE from 'three';
import { buildCar } from './carModel.js';
import { DINER } from './city.js';
import { disposeSceneGraph } from '../scene.js';

// How many of the crowd queue up, how far apart they stand, and where the row sits on
// the diner's lot: nose in at the counter, in a line across it.
const QUEUE = 5;
const SPACING = 3.8;
const ROW_X = DINER.x;
const ROW_Z = DINER.front - DINER.frontDepth / 2;

// How far back a car comes in from, how long it takes to roll into its place, and how
// long the counter takes over each of them before the next pulls away.
const IN_FROM = 14;
const ROLL_IN = 1.6;
const ARRIVE = 3.5;
const LEAVE = 26;

// The cars the crowd brings, in the order they pull in.
const CARS = [
  { style: 'coupe', color: 0x53257d, accent: 0xffc23d },
  { style: 'lowrider', color: 0x0f7b6c, accent: 0xe6dcbe },
  { style: 'muscle', color: 0x8f1d1d, accent: 0x14121a },
  { style: 'jdm', color: 0xe8e8ee, accent: 0xd11c2a },
  { style: 'gt', color: 0x2b3f8a, accent: 0xffd166 }
];

export class DinerQueue {
  constructor({ scene, surface }) {
    this.scene = scene;
    this.surface = surface ?? { lights: false };

    this.cars = [];
    this.waiting = 0;
    this.next = 0;
    this.arriveTimer = 0;
    this.leaveTimer = 0;

    this.build();
  }

  build() {
    const tailMaterial = new THREE.MeshBasicMaterial({ color: 0xff2a1a });
    const lampGeometry = new THREE.BoxGeometry(0.28, 0.14, 0.1);

    for (let i = 0; i < QUEUE; i += 1) {
      const spec = CARS[i % CARS.length];
      const model = buildCar({ style: spec.style, color: spec.color, accent: spec.accent });
      const bayX = ROW_X + (i - (QUEUE - 1) / 2) * SPACING;

      model.group.visible = false;
      for (const beam of model.beams) beam.visible = false;

      // The tail lights, red across the lot of a night.
      for (const x of [-0.62, 0.62]) {
        const lamp = new THREE.Mesh(lampGeometry, tailMaterial);
        lamp.position.set(x, 0.78, -2.1);
        model.group.add(lamp);
      }

      this.scene.add(model.group);

      this.cars.push({
        group: model.group,
        wheels: model.wheels,
        beams: model.beams,
        bayX,
        z: ROW_Z - IN_FROM,
        spin: 0,
        state: 'off',
        timer: 0
      });
    }
  }

  /// How many of the crowd are at the counter: stood in the queue or rolling into it.
  get count() {
    return this.waiting;
  }

  /// The picture is over and the crowd is heading for the diner: the lot fills up one
  /// car at a time.
  start() {
    this.next = 0;
    this.arriveTimer = 0;
    this.leaveTimer = LEAVE;
    this.waiting = 0;

    for (const car of this.cars) {
      car.state = 'off';
      car.timer = 0;
      car.z = ROW_Z - IN_FROM;
      car.group.visible = false;
      car.group.position.set(car.bayX, 0, car.z);
      car.group.rotation.y = 0;
    }
  }

  update(dt) {
    if (dt <= 0) return;

    const lights = !!this.surface.lights;

    // One car at a time pulls in off Crenshaw.
    if (this.next < this.cars.length) {
      this.arriveTimer -= dt;

      if (this.arriveTimer <= 0) {
        this.arriveTimer = ARRIVE;

        const car = this.cars[this.next];
        this.next += 1;

        car.state = 'in';
        car.timer = 0;
        car.z = ROW_Z - IN_FROM;
        car.group.visible = true;
        car.group.position.set(car.bayX, 0, car.z);
        car.group.rotation.y = 0;
      }
    }

    let waiting = 0;

    for (const car of this.cars) {
      if (car.state === 'off' || car.state === 'gone') continue;

      if (car.state === 'in' || car.state === 'parked') waiting += 1;
      for (const beam of car.beams) beam.visible = lights;

      if (car.state === 'in' || car.state === 'leaving') {
        car.timer += dt;

        const part = Math.min(1, car.timer / ROLL_IN);
        car.z = car.state === 'in'
          ? ROW_Z - IN_FROM * (1 - part)
          : ROW_Z - IN_FROM * part;

        car.spin -= (dt * 9) / 0.38;
        for (const wheel of car.wheels) wheel.spin.rotation.x = car.spin;

        if (part >= 1) {
          if (car.state === 'in') {
            car.state = 'parked';
            car.z = ROW_Z;
          } else {
            car.state = 'gone';
            car.group.visible = false;
          }
        }
      }

      car.group.position.set(car.bayX, 0, car.z);
      car.group.rotation.y = 0;
    }

    this.waiting = waiting;

    if (waiting === 0) return;

    // The queue thins out through the night: the car at the counter pulls away.
    this.leaveTimer -= dt;
    if (this.leaveTimer > 0) return;

    this.leaveTimer = LEAVE;

    const front = this.cars.find((car) => car.state === 'parked');
    if (!front) return;

    front.state = 'leaving';
    front.timer = 0;
  }

  dispose() {
    for (const car of this.cars) {
      this.scene.remove(car.group);
      disposeSceneGraph(car.group);
    }

    this.cars = [];
  }
}
