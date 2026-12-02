// The mechanic in his van.
//
// A car wrecked past three quarters is not driven to the shop: a light in the
// HUD calls the mechanic out, and he drives to the car and pulls up beside it a
// minute later with his hazards going. Pay him and the panels are hammered
// straight where the car stands. Drive off before he arrives and he goes home.

import * as THREE from 'three';
import { disposeSceneGraph } from '../scene.js';

// How long he takes to arrive, how fast he drives and where he sits.
const DUE = 60;
const SPEED = 24;
const BEHIND = 16;
const BESIDE = 4.8;
const LEAVE = 45;

export class MechanicVan {
  constructor({ scene, getPlayer }) {
    this.scene = scene;
    this.getPlayer = getPlayer;

    this.phase = 'home';
    this.due = 0;
    this.time = 0;

    this.x = 0;
    this.z = 0;
    this.heading = 0;
    this.callSpot = { x: 0, z: 0 };

    this.build();
    this.sendHome();
  }

  build() {
    const group = new THREE.Group();

    const paint = new THREE.MeshStandardMaterial({ color: 0xd8d4cc, roughness: 0.6, metalness: 0.25 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x1b1a24, roughness: 0.8 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x0a1220, roughness: 0.2, metalness: 0.9 });
    const amber = new THREE.MeshBasicMaterial({ color: 0xffb03d });

    const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 5), paint);
    body.position.y = 1.6;
    group.add(body);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.2, 1.6), paint);
    cab.position.set(0, 1, 2.6);
    group.add(cab);

    const windscreen = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.7, 0.1), glass);
    windscreen.position.set(0, 1.5, 3.35);
    group.add(windscreen);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.5, 0.1), paint);
    tail.position.set(0, 1.1, -2.5);
    group.add(tail);

    const wheelGeometry = new THREE.CylinderGeometry(0.42, 0.42, 0.34, 12);
    wheelGeometry.rotateZ(Math.PI / 2);
    const rubber = new THREE.MeshStandardMaterial({ color: 0x101014, roughness: 0.95 });

    for (const x of [-1, 1]) {
      for (const z of [-1.5, 2.4]) {
        const wheel = new THREE.Mesh(wheelGeometry, rubber);
        wheel.position.set(x * 1.0, 0.42, z);
        group.add(wheel);
      }
    }

    // The hazards on the roof, going all the while he is out.
    this.hazards = [];
    for (const x of [-0.55, 0.55]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.3), amber);
      lamp.position.set(x, 2.78, 1.2);
      group.add(lamp);
      this.hazards.push(lamp);
    }

    const headlightMaterial = new THREE.MeshBasicMaterial({ color: 0xfff4cc });
    for (const x of [-0.7, 0.7]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.16, 0.1), headlightMaterial);
      lamp.position.set(x, 0.9, 3.4);
      group.add(lamp);
    }

    group.visible = false;
    this.group = group;
    this.scene.add(group);
  }

  /// True while he is pulled up beside the car, ready to be paid.
  get ready() {
    return this.phase === 'parked';
  }

  /// The car is wrecked and stopped: he is called out and drives in.
  call(player) {
    if (this.phase !== 'home') return;

    this.phase = 'coming';
    this.due = DUE;
    this.time = 0;
    this.callSpot = { x: player.position.x, z: player.position.z };

    // Somewhere back down the road the car is on, driving in.
    this.x = player.position.x - Math.sin(player.heading) * 90;
    this.z = player.position.z - Math.cos(player.heading) * 90;
    this.heading = player.heading;

    this.group.position.set(this.x, 0, this.z);
    this.group.rotation.y = this.heading;
    this.group.visible = true;
  }

  /// He packs up and goes home.
  sendHome() {
    this.phase = 'home';
    this.due = 0;
    this.group.visible = false;
  }

  update(dt, roaming) {
    if (this.phase === 'home') {
      this.group.visible = false;
      return;
    }

    const player = this.getPlayer();

    if (!roaming) {
      this.sendHome();
      return;
    }

    // Driving off, or leaving him standing at the kerb, sends him home.
    const away = Math.hypot(
      player.position.x - this.callSpot.x,
      player.position.z - this.callSpot.z
    );

    if (away > LEAVE) {
      this.sendHome();
      return;
    }

    this.time += dt;

    const heading = player.heading;
    const target = this.phase === 'parked'
      ? {
        x: player.position.x + Math.cos(heading) * BESIDE,
        z: player.position.z - Math.sin(heading) * BESIDE
      }
      : {
        x: player.position.x - Math.sin(heading) * BEHIND,
        z: player.position.z - Math.cos(heading) * BEHIND
      };

    const dx = target.x - this.x;
    const dz = target.z - this.z;
    const distance = Math.hypot(dx, dz);

    if (distance > 0.2) {
      const step = Math.min(distance, SPEED * dt);
      this.x += (dx / distance) * step;
      this.z += (dz / distance) * step;

      // Turned the way he is going.
      const wanted = Math.atan2(dx, dz);
      let difference = wanted - this.heading;
      difference = Math.atan2(Math.sin(difference), Math.cos(difference));
      this.heading += difference * Math.min(1, dt * 3);
    }

    // A minute after the call he pulls up beside the car.
    if (this.phase === 'coming') {
      this.due -= dt;
      if (this.due <= 0) this.phase = 'parked';
    }

    // The hazards going.
    const flash = Math.floor(this.time * 2.2) % 2 === 0;
    for (const lamp of this.hazards) lamp.material.color.setHex(flash ? 0xffb03d : 0x4a3010);

    this.group.position.set(this.x, 0, this.z);
    this.group.rotation.y = this.heading;
  }

  dispose() {
    this.scene.remove(this.group);
    disposeSceneGraph(this.group);
  }
}
