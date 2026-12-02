// The tow truck.
//
// A tank run dry in the city is not walked back to the pumps: a light in the
// HUD calls a truck out, and it puts its boom to the car and drags it nose
// first along the streets and onto the forecourt at the pumps. The car is left
// there and the tow is paid for only once it is there; a car back underway
// when the truck pulls up is left where it is.
//
// A tow truck drags a car nose first with its front wheels on the boom, so the
// car sits behind the truck with its nose at the truck's back.

import * as THREE from 'three';
import { disposeSceneGraph } from '../scene.js';
import { ROAD_STEP, GAS_STATION } from './city.js';

// Where the car is left at the pumps, on the apron and facing them.
const PUMPS = { x: GAS_STATION.x + 14, z: GAS_STATION.z, heading: -Math.PI / 2 };

// How far behind the truck the car is dragged, and how far ahead of it the
// truck comes in from.
const TOWED = 8;
const BACK = 90;

// How fast it drives out to the car, and how fast it drags it in.
const SPEED = 22;
const TOW_SPEED = 15;

// The street down the east side of the forecourt, and the way in that is in
// front of the block the pumps stand on.
const STREET_X = GAS_STATION.x + Math.round(ROAD_STEP / 2);

export class TowTruck {
  constructor({ scene, getPlayer, onDeliver }) {
    this.scene = scene;
    this.getPlayer = getPlayer;
    this.onDeliver = onDeliver;

    this.phase = 'home';
    this.time = 0;

    this.x = 0;
    this.z = 0;
    this.heading = 0;

    this.route = [];
    this.index = 0;

    this.build();
    this.sendHome();
  }

  /// True while it is stood in the yard with nothing on the hook.
  get home() {
    return this.phase === 'home';
  }

  /// True while the car is on the hook behind it.
  get towing() {
    return this.phase === 'hooked';
  }

  build() {
    const group = new THREE.Group();

    const paint = new THREE.MeshStandardMaterial({ color: 0x4a3b66, roughness: 0.62, metalness: 0.28 });
    const deckMaterial = new THREE.MeshStandardMaterial({ color: 0x1e1a2a, roughness: 0.9 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x0a1220, roughness: 0.2, metalness: 0.9 });
    const amber = new THREE.MeshBasicMaterial({ color: 0xffb03d });
    const red = new THREE.MeshBasicMaterial({ color: 0xff4a3d });

    // The deck behind the cab, and the cab over the front wheels.
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.4, 3.2), deckMaterial);
    deck.position.set(0, 0.95, -0.9);
    group.add(deck);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.5, 2.2), paint);
    cab.position.set(0, 1.35, 1.4);
    group.add(cab);

    const windscreen = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.7, 0.1), glass);
    windscreen.position.set(0, 1.72, 2.52);
    group.add(windscreen);

    // The boom over the back of it, the front wheels of the car up on that.
    const boom = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.9, 0.6), paint);
    boom.position.set(0, 1.35, -2.35);
    group.add(boom);

    const wheelGeometry = new THREE.CylinderGeometry(0.46, 0.46, 0.38, 12);
    wheelGeometry.rotateZ(Math.PI / 2);
    const rubber = new THREE.MeshStandardMaterial({ color: 0x101014, roughness: 0.95 });

    for (const x of [-1, 1]) {
      for (const z of [-1.6, 1.6]) {
        const wheel = new THREE.Mesh(wheelGeometry, rubber);
        wheel.position.set(x * 1.05, 0.46, z);
        group.add(wheel);
      }
    }

    // The lamps at the back, and the light bar over the cab going while it is
    // out on a call.
    for (const x of [-0.85, 0.85]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.12), red);
      lamp.position.set(x, 1.25, -2.68);
      group.add(lamp);
    }

    this.bar = [];
    for (const x of [-0.4, 0.4]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.2, 0.34), amber);
      lamp.position.set(x, 2.2, 1.4);
      group.add(lamp);
      this.bar.push(lamp);
    }

    const headlightMaterial = new THREE.MeshBasicMaterial({ color: 0xfff4cc });
    for (const x of [-0.8, 0.8]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.12), headlightMaterial);
      lamp.position.set(x, 0.95, 2.52);
      group.add(lamp);
    }

    group.visible = false;
    this.group = group;
    this.scene.add(group);
  }

  /// The tank has run dry: the truck is called out and drives in to the car,
  /// ahead of it, so its rear is put to the car's nose.
  call(player) {
    if (this.phase !== 'home') return;

    this.phase = 'coming';
    this.time = 0;
    this.route = [];
    this.index = 0;

    // Out of the yard ahead of the car, coming back down the road to it.
    this.x = player.position.x + Math.sin(player.heading) * BACK;
    this.z = player.position.z + Math.cos(player.heading) * BACK;
    this.heading = player.heading + Math.PI;

    this.group.position.set(this.x, 0, this.z);
    this.group.rotation.y = this.heading;
    this.group.visible = true;
  }

  /// It packs up and goes home, with nothing on the hook.
  sendHome() {
    this.phase = 'home';
    this.route = [];
    this.index = 0;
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

    this.time += dt;

    if (this.phase === 'coming') {
      // Pulled up with its back to the car's nose.
      const target = {
        x: player.position.x + Math.sin(player.heading) * TOWED,
        z: player.position.z + Math.cos(player.heading) * TOWED,
        heading: player.heading
      };

      const arrived = this.driveTo(target, SPEED, dt);

      // A car back underway — rolling when the truck pulls up, or with a can
      // tipped into it — is left where it is, and the truck goes home.
      if (arrived) {
        if (Math.abs(player.speed) > 1.5 || player.fuel > 0.004) {
          this.sendHome();
          return;
        }

        // The streets the car is dragged along to the forecourt.
        this.route = this.planRoute(player.position.x, player.position.z);
        this.index = 0;
        this.phase = 'hooked';
      }
    }

    if (this.phase === 'hooked') {
      const reached = this.driveTo(this.route[this.index], TOW_SPEED, dt);

      if (reached) {
        if (this.index < this.route.length - 1) {
          this.index += 1;
        } else {
          // On the forecourt at the pumps: the car is unhitched and left
          // stood at them, and the tow is paid for now that it is there.
          this.hitch(player);
          this.sendHome();
          if (this.onDeliver) this.onDeliver();
          return;
        }
      }

      this.hitch(player);
    }

    // The light bar going all the while it is out.
    const flash = Math.floor(this.time * 2.2) % 2 === 0;
    for (const lamp of this.bar) lamp.material.color.setHex(flash ? 0xffb03d : 0x4a3010);

    this.group.position.set(this.x, 0, this.z);
    this.group.rotation.y = this.heading;
  }

  /// The streets the car is dragged along to the forecourt: out onto the
  /// street it is nearest, along that to the cross street, across to the strip
  /// and down it to the way in at the pumps.
  planRoute(x, z) {
    const vertical = Math.round(x / ROAD_STEP) * ROAD_STEP;
    const horizontal = Math.round(z / ROAD_STEP) * ROAD_STEP;
    const route = [];

    if (Math.abs(vertical - STREET_X) < 1) {
      // Already beside the strip: down it and into the forecourt.
    } else if (Math.abs(x - vertical) <= Math.abs(z - horizontal)) {
      route.push({ x: vertical, z });
      route.push({ x: vertical, z: horizontal });
      route.push({ x: STREET_X, z: horizontal });
    } else {
      route.push({ x, z: horizontal });
      route.push({ x: STREET_X, z: horizontal });
    }

    route.push({ x: STREET_X, z: PUMPS.z });
    route.push({ x: PUMPS.x - TOWED, z: PUMPS.z });

    return route;
  }

  /// Drives toward a point, turned the way it is going or the way it is told
  /// to face there: true once it is at the point and round.
  driveTo(target, speed, dt) {
    const dx = target.x - this.x;
    const dz = target.z - this.z;
    const distance = Math.hypot(dx, dz);

    if (distance > 0.4) {
      const step = Math.min(distance, speed * dt);
      this.x += (dx / distance) * step;
      this.z += (dz / distance) * step;
    }

    const wanted = target.heading ?? (distance > 0.2 ? Math.atan2(dx, dz) : this.heading);
    let difference = wanted - this.heading;
    difference = Math.atan2(Math.sin(difference), Math.cos(difference));
    this.heading += difference * Math.min(1, dt * 3);

    return distance <= 0.4 && Math.abs(difference) < 0.35;
  }

  /// The car on the hook: nose first, close behind the truck, and going
  /// nowhere of its own or it would tear itself off it.
  hitch(player) {
    player.position.x = this.x - Math.sin(this.heading) * TOWED;
    player.position.z = this.z - Math.cos(this.heading) * TOWED;
    player.heading = this.heading;
    player.vx = 0;
    player.vz = 0;
    player.speed = 0;
    player.lateral = 0;
    player.sync();
  }

  dispose() {
    this.scene.remove(this.group);
    disposeSceneGraph(this.group);
  }
}
