// The gate queue at the drive-in.
//
// On a night the picture is on, the crowd queues down the way into the drive-in,
// one car behind another, for a slip at the ticket booth: the booth takes a slip
// from the car at the head of the queue a moment at a time, its takings going
// into the cash and onto the week's ledger. The queue moves up as the slips are
// sold, a car that has had enough turns off and leaves it, and the lane fills
// behind one car at a time as the queue clears.

import * as THREE from 'three';
import { buildCar } from './carModel.js';
import { DRIVE_IN } from './city.js';
import { disposeSceneGraph } from '../scene.js';

// How many cars queue at the gate, how far apart they stand, how fast they roll up
// the lane, and how long the booth takes over a slip and the lane takes to fill at
// the back of it.
const QUEUE = { cars: 5, spacing: 5.6, speed: 7, slip: 2.2, join: 1.4 };

// The lane down the way in: along the edge of the lot, with the head of the queue
// stood at the booth.
const LANE = {
  x: DRIVE_IN.x + DRIVE_IN.width / 2 - 2.6,
  head: DRIVE_IN.screen + 6
};

// The booth beside the head of the queue, and where a car that has paid for its slip
// pulls out of the lane into the rows.
const BOOTH = {
  x: DRIVE_IN.x + DRIVE_IN.width / 2 - 0.2,
  z: DRIVE_IN.screen + 6,
  width: 2.2,
  depth: 2.4,
  height: 2.6
};

// The cars the crowd brings to the gate, in the order they come down the lane.
const CARS = [
  { style: 'coupe', color: 0x53257d, accent: 0xffc23d },
  { style: 'lowrider', color: 0x0f7b6c, accent: 0xe6dcbe },
  { style: 'muscle', color: 0x8f1d1d, accent: 0x14121a },
  { style: 'jdm', color: 0xe8e8ee, accent: 0xd11c2a },
  { style: 'gt', color: 0xff5a1f, accent: 0x14121a }
];

/// The window of the booth, lit with the slips it is selling of a night.
function windowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1a0f22';
  ctx.fillRect(0, 0, 256, 160);

  ctx.strokeStyle = 'rgba(255, 194, 61, 0.9)';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 244, 148);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#ffd479';
  ctx.font = 'bold 40px -apple-system, system-ui, sans-serif';
  ctx.fillText('SLIPS', 128, 62);

  ctx.fillStyle = 'rgba(255, 233, 184, 0.8)';
  ctx.font = 'bold 22px -apple-system, system-ui, sans-serif';
  ctx.fillText('NIGHT RUN', 128, 112);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class GateQueue {
  constructor({ scene, surface, isOn, onSlip }) {
    this.scene = scene;
    this.surface = surface ?? { lights: false };
    this.isOn = isOn;
    this.onSlip = onSlip;

    this.open = false;
    this.lane = [];
    this.joinTimer = 0;
    this.peelTimer = 0;
    this.slipTimer = 0;

    this.build();
  }

  /// Where a car stood in the lane stands: the head of the queue at the booth.
  slotZ(index) {
    return LANE.head + index * QUEUE.spacing;
  }

  build() {
    this.cars = CARS.map((entry, index) => {
      const model = buildCar({ style: entry.style, color: entry.color, accent: entry.accent });
      model.group.visible = false;

      // Stood in the lane with the lamps off.
      for (const beam of model.beams) beam.visible = false;

      this.scene.add(model.group);

      return {
        group: model.group,
        wheels: model.wheels,
        beams: model.beams,
        x: LANE.x,
        z: this.slotZ(index),
        heading: Math.PI,
        spin: 0,
        state: 'away',
        timer: 0,
        offX: LANE.x,
        offZ: this.slotZ(index)
      };
    });

    this.buildBooth();
  }

  buildBooth() {
    const group = new THREE.Group();

    const concrete = new THREE.MeshStandardMaterial({ color: 0x2b2436, roughness: 0.85 });
    const lit = new THREE.MeshBasicMaterial({ color: 0xfff0c0 });

    const booth = new THREE.Mesh(
      new THREE.BoxGeometry(BOOTH.width, BOOTH.height, BOOTH.depth),
      concrete
    );
    booth.position.set(BOOTH.x, BOOTH.height / 2, BOOTH.z);
    group.add(booth);

    // The lamp over the booth, and the window out to the lane, lit with the slips.
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(BOOTH.width + 0.5, 0.16, BOOTH.depth + 0.5),
      lit
    );
    lamp.position.set(BOOTH.x, BOOTH.height + 0.2, BOOTH.z);
    group.add(lamp);

    const window = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 0.95),
      new THREE.MeshBasicMaterial({ map: windowTexture() })
    );
    window.position.set(BOOTH.x - BOOTH.width / 2 - 0.02, 1.5, BOOTH.z);
    window.rotation.y = -Math.PI / 2;
    group.add(window);

    group.visible = false;
    this.boothGroup = group;
    this.scene.add(group);
  }

  /// The queue is out on the night the picture is on only, and with the day it is
  /// cleared away down the lane.
  reset() {
    this.lane = [];
    this.joinTimer = 0;
    this.peelTimer = 0;
    this.slipTimer = 0;

    for (const car of this.cars) {
      car.state = 'away';
      car.timer = 0;
      car.group.visible = false;
    }
  }

  /// A car that has had enough of the queue turns off before the booth: it pulls out
  /// of the lane and away, and the queue moves up behind it.
  peelOff() {
    const queued = this.lane.slice(1);
    if (queued.length === 0) return;

    const car = queued[Math.floor(Math.random() * queued.length)];
    this.lane = this.lane.filter((entry) => entry !== car);

    car.state = 'off';
    car.timer = 0;
    car.offX = BOOTH.x + 9;
    car.offZ = car.z;
  }

  /// A slip is sold to the car at the head of the queue: the takings go into the
  /// cash and onto the week's page, and the car pulls out of the lane into the rows.
  sold(car) {
    if (this.onSlip) this.onSlip();

    this.lane = this.lane.filter((entry) => entry !== car);

    car.state = 'off';
    car.timer = 0;
    car.offX = LANE.x - 24;
    car.offZ = LANE.head;
  }

  /// A car rolling to where it stands in the lane, its wheels turning with the
  /// ground. Returns how far off it is.
  drive(car, x, z, dt, speed) {
    const dx = x - car.x;
    const dz = z - car.z;
    const distance = Math.hypot(dx, dz);

    if (distance > 0.01) {
      const step = Math.min(distance, speed * dt);
      car.x += (dx / distance) * step;
      car.z += (dz / distance) * step;

      car.spin -= step / 0.38;
      for (const wheel of car.wheels) wheel.spin.rotation.x = car.spin;

      const wanted = Math.atan2(dx, dz);
      let difference = wanted - car.heading;
      difference = Math.atan2(Math.sin(difference), Math.cos(difference));
      car.heading += Math.sign(difference) * Math.min(Math.abs(difference), 3.2 * dt);
    }

    car.group.position.set(car.x, 0, car.z);
    car.group.rotation.y = car.heading;

    return distance;
  }

  update(dt) {
    const on = !!this.surface.lights && !!this.isOn();

    this.open = on;
    this.boothGroup.visible = on;

    if (!on) {
      if (this.lane.length > 0 || this.cars.some((car) => car.state !== 'away')) {
        this.reset();
      }
      return;
    }

    if (dt <= 0) return;

    // The lane fills behind, a car at a time, as the queue clears up the lane.
    if (this.lane.length < QUEUE.cars) {
      this.joinTimer -= dt;

      if (this.joinTimer <= 0) {
        this.joinTimer = QUEUE.join;

        const car = this.cars.find((entry) => entry.state === 'away');

        if (car) {
          this.lane.push(car);
          car.state = 'lane';
          car.timer = 0;
          car.x = LANE.x;
          car.z = this.slotZ(QUEUE.cars);
          car.heading = Math.PI;
          car.group.visible = true;
          car.group.position.set(car.x, 0, car.z);
          car.group.rotation.y = car.heading;
        }
      }
    }

    // A car that has had enough of the queue turns off before the booth.
    this.peelTimer -= dt;
    if (this.peelTimer <= 0) {
      this.peelTimer = 2 + Math.random() * 4;
      this.peelOff();
    }

    // The booth takes a slip from the car at the head of the queue, a moment at a
    // time, and the car is away into the rows with it.
    const head = this.lane[0];
    const atBooth = head && head.state === 'lane'
      && Math.hypot(head.x - LANE.x, head.z - LANE.head) < 0.8;

    if (atBooth) {
      this.slipTimer += dt;

      if (this.slipTimer >= QUEUE.slip) {
        this.slipTimer = 0;
        this.sold(head);
      }
    } else {
      this.slipTimer = 0;
    }

    // Every car rolls up to its place in the lane, or away out of it.
    for (const car of this.cars) {
      if (car.state === 'away') continue;

      if (car.state === 'lane') {
        const slot = this.lane.indexOf(car);
        this.drive(car, LANE.x, this.slotZ(slot > 0 ? slot : 0), dt, QUEUE.speed);
        continue;
      }

      // Paid for, or turned off: out of the lane and away.
      if (this.drive(car, car.offX, car.offZ, dt, QUEUE.speed + 3) > 0.6) continue;

      car.timer += dt;
      if (car.timer < 1.4) continue;

      car.state = 'away';
      car.group.visible = false;
    }
  }

  dispose() {
    for (const car of this.cars) {
      this.scene.remove(car.group);
      disposeSceneGraph(car.group);
    }

    this.cars = [];

    this.scene.remove(this.boothGroup);
    disposeSceneGraph(this.boothGroup);
  }
}
