// The motel off the strip.
//
// A lit motel set back across its lot from the road, the vacancy sign over the
// way in turned out to the strip so it is read from down the road. Park in the
// lot and hold still for a moment and a room is taken for the night: a small fee
// comes out of the cash and onto the week's page, and the car goes back out with
// the motor and the rear set cold.

import * as THREE from 'three';
import { MOTEL } from './city.js';

// Holding still in the lot for a moment is what takes the room.
const HOLD = 1;

// The doors of the rooms along the front of it, and how wide one is.
const DOORS = 5;
const DOOR_WIDTH = 1.6;

// The lot in front of the building, where a car stands to take a room, and the
// sign over the way in of it.
const LOT = {
  x: MOTEL.x,
  z: MOTEL.front + MOTEL.frontDepth / 2,
  width: MOTEL.width - 2,
  depth: MOTEL.frontDepth
};
const SIGN = {
  x: MOTEL.x,
  y: 6.4,
  z: MOTEL.front + MOTEL.frontDepth - 6
};

/// The lot: tarmac with the bays painted out across it, a row at the doors.
function lotTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#2a2434';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(240, 230, 200, 0.32)';
  ctx.lineWidth = 4;
  for (let i = 1; i < 5; i += 1) {
    const x = i * 51;
    ctx.beginPath();
    ctx.moveTo(x, 62);
    ctx.lineTo(x, 246);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.moveTo(0, 60);
  ctx.lineTo(256, 60);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 194, 61, 0.5)';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 236, 236);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/// The sign over the way in: a lit board with the vacancy lamp under it.
function signTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1a0f22';
  ctx.fillRect(0, 0, 384, 192);

  ctx.strokeStyle = 'rgba(255, 194, 61, 0.9)';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 368, 176);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 66px -apple-system, system-ui, sans-serif';
  ctx.fillText('MOTEL', 192, 66);

  ctx.fillStyle = '#ff5a3d';
  ctx.font = 'bold 44px -apple-system, system-ui, sans-serif';
  ctx.fillText('VACANCY', 192, 134);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class Motel {
  constructor({ scene, colliders, getPlayer, onRoom }) {
    this.scene = scene;
    this.colliders = colliders;
    this.getPlayer = getPlayer;
    this.onRoom = onRoom;

    this.hold = 0;
    this.armed = true;

    this.build();
  }

  build() {
    const lot = new THREE.Mesh(
      new THREE.PlaneGeometry(LOT.width, LOT.depth),
      new THREE.MeshStandardMaterial({ map: lotTexture(), roughness: 0.86, metalness: 0.14 })
    );
    lot.rotation.x = -Math.PI / 2;
    lot.position.set(LOT.x, 0.05, LOT.z);
    this.scene.add(lot);

    // The bays a car stands in on the lot, nose in across the front of it: the
    // crew takes one of them behind the player's own car when a room is taken.
    this.bays = [-1, 1].map((side) => ({
      x: LOT.x + side * (LOT.width / 4),
      z: LOT.z,
      heading: Math.PI
    }));

    // The building, set back across the lot from the road.
    const shell = new THREE.Mesh(
      new THREE.BoxGeometry(MOTEL.width, MOTEL.height, MOTEL.depth),
      new THREE.MeshStandardMaterial({ color: 0x2c2138, roughness: 0.86, metalness: 0.18 })
    );
    shell.position.set(MOTEL.x, MOTEL.height / 2, MOTEL.z);
    this.scene.add(shell);

    this.colliders.push({
      minX: MOTEL.x - MOTEL.width / 2,
      maxX: MOTEL.x + MOTEL.width / 2,
      minZ: MOTEL.z - MOTEL.depth / 2,
      maxZ: MOTEL.z + MOTEL.depth / 2
    });

    // The doors of the rooms along the front, and the walkway over them.
    const doorMaterial = new THREE.MeshStandardMaterial({
      color: 0x3a2b46, roughness: 0.6, metalness: 0.35
    });

    for (let index = 0; index < DOORS; index += 1) {
      const door = new THREE.Mesh(new THREE.BoxGeometry(DOOR_WIDTH, 2, 0.14), doorMaterial);
      door.position.set(
        MOTEL.x - (DOORS - 1) * 2.6 + index * 5.2,
        1,
        MOTEL.front + 0.06
      );
      this.scene.add(door);
    }

    const walkway = new THREE.Mesh(
      new THREE.BoxGeometry(MOTEL.width, 0.24, 2),
      new THREE.MeshStandardMaterial({ color: 0x241c2a, roughness: 0.8 })
    );
    walkway.position.set(MOTEL.x, 3.4, MOTEL.front + 1);
    this.scene.add(walkway);

    // The sign over the way in, turned out to the strip, on two posts.
    this.sign = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 4.5),
      new THREE.MeshBasicMaterial({ map: signTexture(), side: THREE.DoubleSide })
    );
    this.sign.position.set(SIGN.x, SIGN.y, SIGN.z);
    this.scene.add(this.sign);

    const postMaterial = new THREE.MeshStandardMaterial({ color: 0x241c2a, roughness: 0.85 });
    const postHeight = SIGN.y - 2.2;

    for (const x of [-3.6, 3.6]) {
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, postHeight, 0.24),
        postMaterial
      );
      post.position.set(SIGN.x + x, postHeight / 2, SIGN.z);
      this.scene.add(post);
    }

    // The lamp over it, so the sign is read lit from down the road.
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(9.4, 0.2, 0.3),
      new THREE.MeshBasicMaterial({ color: 0xfff0c0 })
    );
    lamp.position.set(SIGN.x, SIGN.y + 2.4, SIGN.z + 0.1);
    this.scene.add(lamp);
  }

  inside(player) {
    return player.position.x > LOT.x - LOT.width / 2
      && player.position.x < LOT.x + LOT.width / 2
      && player.position.z > LOT.z - LOT.depth / 2
      && player.position.z < LOT.z + LOT.depth / 2;
  }

  update(dt, roaming) {
    const player = this.getPlayer();
    if (!this.inside(player)) this.armed = true;

    if (!roaming || !this.armed) {
      this.hold = 0;
      return;
    }

    if (!this.inside(player) || Math.abs(player.speed) > 1.5) {
      this.hold = 0;
      return;
    }

    // Parked in the lot for a moment.
    this.hold += dt;
    if (this.hold < HOLD) return;

    this.hold = 0;
    this.armed = false;
    this.onRoom();
  }
}
