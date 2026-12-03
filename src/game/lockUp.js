// The lock-up at the yard.
//
// A small unit on the yard with a lit roller door, come open now and then, and an
// old car under a sheet standing inside it. Nothing of the car is read from the
// street while the sheet is on it, so what is in the lock-up is only known once
// it has been paid for blind. When every car has come out of it the unit stands
// empty, and until one has been paid for the door stays down.

import * as THREE from 'three';
import { IMPOUND } from './city.js';
import * as progress from './progress.js';

// Where the unit stands on the yard, its door turned out toward the street.
const UNIT = {
  x: IMPOUND.x + 8,
  z: IMPOUND.z - IMPOUND.depth / 2 + 3.2,
  width: 8,
  depth: 6,
  height: 4.4
};

const DOOR_HEIGHT = 3.4;
const DOOR_WIDTH = 6.6;

/// Where the lock-up stands on the yard, so the map can mark it.
export const LOCK_UP = { x: UNIT.x, z: UNIT.z };

// The cloth thrown over the car: two boxes, a body and the cabin behind it, so
// the shape under it reads as an old car without showing any of it.
const SHEET = { width: 3.2, length: 5.2, height: 1.1 };

export class LockUp {
  constructor({ scene, state }) {
    this.scene = scene;
    this.state = state;

    this.build();
    this.refresh();
  }

  build() {
    const group = new THREE.Group();
    this.group = group;
    group.position.set(UNIT.x, 0, UNIT.z);
    this.scene.add(group);

    const wall = new THREE.MeshStandardMaterial({ color: 0x2a2130, roughness: 0.9 });
    const roof = new THREE.MeshStandardMaterial({ color: 0x221b28, roughness: 0.8, metalness: 0.2 });

    // The back and the two sides, with the roof over them.
    const back = new THREE.Mesh(new THREE.BoxGeometry(UNIT.width, UNIT.height, 0.3), wall);
    back.position.set(0, UNIT.height / 2, -UNIT.depth / 2 + 0.15);
    group.add(back);

    for (const x of [-UNIT.width / 2 + 0.15, UNIT.width / 2 - 0.15]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.3, UNIT.height, UNIT.depth), wall);
      side.position.set(x, UNIT.height / 2, 0);
      group.add(side);
    }

    const cover = new THREE.Mesh(
      new THREE.BoxGeometry(UNIT.width + 0.4, 0.25, UNIT.depth + 0.4),
      roof
    );
    cover.position.set(0, UNIT.height + 0.1, 0);
    group.add(cover);

    // The roller door on the front, rolled up under the roof while it is open.
    this.door = new THREE.Mesh(
      new THREE.BoxGeometry(DOOR_WIDTH, DOOR_HEIGHT, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x3b3048, roughness: 0.72, metalness: 0.35 })
    );
    this.door.position.set(0, DOOR_HEIGHT / 2, UNIT.depth / 2 - 0.05);
    group.add(this.door);

    // The light over the door, so the unit is seen lit from the yard.
    this.lamp = new THREE.Mesh(
      new THREE.BoxGeometry(DOOR_WIDTH + 0.3, 0.18, 0.2),
      new THREE.MeshBasicMaterial({ color: 0x2a2130 })
    );
    this.lamp.position.set(0, DOOR_HEIGHT + 0.35, UNIT.depth / 2 + 0.06);
    group.add(this.lamp);

    // The old car under the sheet, stood inside with its nose to the door.
    const cloth = new THREE.MeshStandardMaterial({ color: 0xcfc6b6, roughness: 0.96 });

    this.sheet = new THREE.Group();
    this.sheet.position.set(0, 0, -0.3);
    this.sheet.rotation.y = 0.05;
    group.add(this.sheet);

    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(SHEET.width, SHEET.height, SHEET.length),
      cloth
    );
    hull.position.y = SHEET.height / 2;
    this.sheet.add(hull);

    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(SHEET.width - 0.8, 0.7, SHEET.length * 0.54),
      cloth
    );
    cabin.position.set(0, SHEET.height + 0.3, -0.3);
    this.sheet.add(cabin);
  }

  /// The unit as the career has it: the door up and the lamp lit while it is
  /// open, and the sheet on the car until the last one has come out of it.
  refresh() {
    const info = progress.lockUpInfo(this.state);

    this.sheet.visible = info.left > 0;

    // Rolled up under the roof while it is open, down to the ground when shut.
    this.door.scale.y = info.open ? 0.08 : 1;
    this.door.position.y = info.open
      ? UNIT.height + 0.1 - DOOR_HEIGHT * 0.04
      : DOOR_HEIGHT / 2;

    this.lamp.material.color.setHex(info.open ? 0xfff0c0 : 0x2a2130);
  }
}
