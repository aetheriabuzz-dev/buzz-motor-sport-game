// The swap meet in the car park beside the strip.
//
// Once a week the car park off the access road holds a swap meet: a lamp over
// each row, with a car for sale under it. Walk the rows on foot or roll up in
// the car and stop among them, and the screen of the meet opens: a car is paid
// for blind off the row it stands in, and it joins the garage as the player's car.

import * as THREE from 'three';
import { buildCar } from './carModel.js';
import { disposeSceneGraph } from '../scene.js';
import { STRIP_PARK } from './dragStrip.js';
import { SWAP_CARS } from './progress.js';

// How long the car is stopped among the rows before the meet opens.
const HOLD = 1;

export class SwapMeet {
  constructor({ scene, getPlayer, isOpen, onOpen }) {
    this.scene = scene;
    this.getPlayer = getPlayer;
    this.isOpen = isOpen;
    this.onOpen = onOpen;

    this.open = false;
    this.armed = true;
    this.hold = 0;

    this.build();
  }

  /// Where a row stands: one bay each across the car park, the row at the foot of
  /// the line on the middle of it.
  bayX(index) {
    return STRIP_PARK.x
      - ((SWAP_CARS.length - 1) * STRIP_PARK.bay) / 2
      + index * STRIP_PARK.bay;
  }

  build() {
    const group = new THREE.Group();

    const postMaterial = new THREE.MeshStandardMaterial({ color: 0x241c2a, roughness: 0.85 });
    const lampMaterial = new THREE.MeshBasicMaterial({ color: 0xffe9b8 });
    const bulbGeometry = new THREE.SphereGeometry(0.22, 8, 6);
    const postGeometry = new THREE.BoxGeometry(0.18, 3.4, 0.18);

    SWAP_CARS.forEach((entry, index) => {
      const x = this.bayX(index);

      const model = buildCar({ style: entry.style, color: entry.color, accent: entry.accent });
      model.group.position.set(x, 0, STRIP_PARK.z);
      model.group.rotation.y = Math.PI;

      // Stood in the rows with the lamps off, the noses to the road.
      for (const beam of model.beams) beam.visible = false;

      group.add(model.group);

      // The lamp over the row, on its own post beside it.
      const post = new THREE.Mesh(postGeometry, postMaterial);
      post.position.set(x, 1.7, STRIP_PARK.z + 1.6);
      group.add(post);

      const lamp = new THREE.Mesh(bulbGeometry, lampMaterial);
      lamp.position.set(x, 3.5, STRIP_PARK.z + 1.6);
      group.add(lamp);
    });

    group.visible = false;
    this.group = group;
    this.scene.add(group);
  }

  /// Among the rows: the car stood in the car park that the rows are in.
  inside(player) {
    const half = ((SWAP_CARS.length - 1) * STRIP_PARK.bay) / 2 + 4;

    return Math.abs(player.position.x - STRIP_PARK.x) < half
      && Math.abs(player.position.z - STRIP_PARK.z) < STRIP_PARK.depth / 2 + 4;
  }

  /// The rows are out on the meet's night only, and the car stopped among them is
  /// what opens the screen of the meet.
  update(dt, roaming) {
    const player = this.getPlayer();

    this.open = !!roaming && !!this.isOpen();
    this.group.visible = this.open;

    if (!this.open) {
      this.armed = true;
      this.hold = 0;
      return;
    }

    if (!this.inside(player)) {
      this.armed = true;
      this.hold = 0;
      return;
    }

    // A car still rolling among the rows is coming in: the screen waits until it
    // is stood there.
    if (Math.abs(player.speed) > 1.5) {
      this.hold = 0;
      return;
    }

    if (!this.armed) return;

    this.hold += dt;
    if (this.hold < HOLD) return;

    this.hold = 0;
    this.armed = false;
    this.onOpen();
  }

  dispose() {
    this.scene.remove(this.group);
    disposeSceneGraph(this.group);
  }
}
