// The diner on the corner of Crenshaw.
//
// A lit diner on the corner, the sign over the way in turned out to the road so
// it is read from Crenshaw. Park on the lot and hold still for a moment and a
// coffee is bought for a few dollars: the city lets go of a little of the heat it
// has on the player, the car is rested where it stands, and the money comes out
// of the cash and onto the week's page.

import * as THREE from 'three';
import { DINER } from './city.js';

// Holding still in the lot for a moment is what buys the coffee.
const HOLD = 1;

// The stools along the counter in the window.
const STOOLS = 5;

// The lot in front of the building, where a car stands to buy the coffee, and
// the sign over the way in of it.
const LOT = {
  x: DINER.x,
  z: DINER.front - DINER.frontDepth / 2,
  width: DINER.width - 2,
  depth: DINER.frontDepth
};
const SIGN = {
  x: DINER.x,
  y: 5.6,
  z: DINER.front - DINER.frontDepth + 5
};

/// The lot: tarmac with the bays painted out across it, a row at the counter.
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
    ctx.moveTo(x, 10);
    ctx.lineTo(x, 246);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.moveTo(8, 190);
  ctx.lineTo(248, 190);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 194, 61, 0.5)';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 236, 236);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/// The glass along the front: the lit counter seen through it, the stools out
/// in front of it and the shelves over the back, with the mullions in front.
function glassTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  // The room behind the glass, lit warm all night.
  const room = ctx.createLinearGradient(0, 0, 0, 160);
  room.addColorStop(0, '#3a2418');
  room.addColorStop(0.5, '#8a4a22');
  room.addColorStop(1, '#ffce8a');
  ctx.fillStyle = room;
  ctx.fillRect(0, 0, 512, 160);

  // The shelves over the back, with the bottles stood on them.
  ctx.fillStyle = 'rgba(255, 226, 170, 0.55)';
  ctx.fillRect(40, 22, 432, 4);
  ctx.fillRect(40, 54, 432, 4);
  for (let i = 0; i < 22; i += 1) {
    const x = 46 + i * 19;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 140, 70, 0.9)' : 'rgba(255, 220, 160, 0.8)';
    ctx.fillRect(x, 26, 5, 26);
    ctx.fillRect(x, 58, 5, 22);
  }

  // The counter across the room, and the stools pulled up to it.
  ctx.fillStyle = 'rgba(28, 16, 22, 0.92)';
  ctx.fillRect(24, 104, 464, 30);
  ctx.fillStyle = 'rgba(255, 214, 140, 0.95)';
  ctx.fillRect(24, 100, 464, 6);

  for (let index = 0; index < STOOLS; index += 1) {
    const x = 256 - (STOOLS - 1) * 20 + index * 40;
    ctx.fillStyle = 'rgba(30, 18, 26, 0.95)';
    ctx.beginPath();
    ctx.arc(x, 140, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Somebody at the counter, seen from the lot.
  ctx.fillStyle = 'rgba(20, 12, 20, 0.8)';
  ctx.fillRect(196, 62, 26, 40);
  ctx.beginPath();
  ctx.arc(209, 56, 12, 0, Math.PI * 2);
  ctx.fill();

  // The mullions in front of it all, and the frame round the glass.
  ctx.fillStyle = 'rgba(24, 16, 32, 0.95)';
  for (let index = 1; index < 4; index += 1) {
    ctx.fillRect((512 / 4) * index - 4, 0, 8, 160);
  }
  ctx.fillRect(0, 0, 512, 6);
  ctx.fillRect(0, 154, 512, 6);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/// The sign over the way in: a lit board with the place open all night under it.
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
  ctx.font = 'bold 72px -apple-system, system-ui, sans-serif';
  ctx.fillText('DINER', 192, 68);

  ctx.fillStyle = '#ff9a3d';
  ctx.font = 'bold 38px -apple-system, system-ui, sans-serif';
  ctx.fillText('OPEN ALL NIGHT', 192, 136);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class Diner {
  constructor({ scene, colliders, getPlayer, onCoffee }) {
    this.scene = scene;
    this.colliders = colliders;
    this.getPlayer = getPlayer;
    this.onCoffee = onCoffee;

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

    // The bays a car stands in on the lot, nose in at the counter: one of the
    // crew takes one of them behind the player's own car when a coffee is bought.
    this.bays = [-1, 1].map((side) => ({
      x: LOT.x + side * (LOT.width / 4),
      z: LOT.z,
      heading: 0
    }));

    // The building itself, standing back across the lot from the corner.
    const shell = new THREE.Mesh(
      new THREE.BoxGeometry(DINER.width, DINER.height, DINER.depth),
      new THREE.MeshStandardMaterial({ color: 0x33243f, roughness: 0.82, metalness: 0.2 })
    );
    shell.position.set(DINER.x, DINER.height / 2, DINER.z);
    this.scene.add(shell);

    this.colliders.push({
      minX: DINER.x - DINER.width / 2,
      maxX: DINER.x + DINER.width / 2,
      minZ: DINER.z - DINER.depth / 2,
      maxZ: DINER.z + DINER.depth / 2
    });

    // The band over the roof, and the neon running along its front edge.
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(DINER.width + 1.6, 0.7, DINER.depth + 1.6),
      new THREE.MeshStandardMaterial({ color: 0x1f1630, roughness: 0.8 })
    );
    roof.position.set(DINER.x, DINER.height + 0.25, DINER.z);
    this.scene.add(roof);

    const neon = new THREE.Mesh(
      new THREE.BoxGeometry(DINER.width, 0.2, 0.2),
      new THREE.MeshBasicMaterial({ color: 0xffc23d })
    );
    neon.position.set(DINER.x, DINER.height - 0.5, DINER.front - 0.06);
    this.scene.add(neon);

    // The glass along the front, lit from inside: the counter and the stools
    // seen through it from the lot.
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(DINER.width - 3, 3.4),
      new THREE.MeshBasicMaterial({ map: glassTexture() })
    );
    glass.position.set(DINER.x, 2.6, DINER.front - 0.07);
    glass.rotation.y = Math.PI;
    this.scene.add(glass);

    // The step across the front of it, where the door lets in off the lot.
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(DINER.width - 3, 0.24, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x241c2a, roughness: 0.86 })
    );
    step.position.set(DINER.x, 0.12, DINER.front - 0.7);
    this.scene.add(step);

    // The sign over the way in, turned out to Crenshaw, on two posts.
    this.sign = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 4),
      new THREE.MeshBasicMaterial({ map: signTexture(), side: THREE.DoubleSide })
    );
    this.sign.position.set(SIGN.x, SIGN.y, SIGN.z);
    this.sign.rotation.y = Math.PI;
    this.scene.add(this.sign);

    const postMaterial = new THREE.MeshStandardMaterial({ color: 0x241c2a, roughness: 0.85 });
    const postHeight = SIGN.y - 2;

    for (const x of [-3.2, 3.2]) {
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, postHeight, 0.24),
        postMaterial
      );
      post.position.set(SIGN.x + x, postHeight / 2, SIGN.z);
      this.scene.add(post);
    }

    // The lamp over it, so the sign is read lit from down the road.
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(8.4, 0.2, 0.3),
      new THREE.MeshBasicMaterial({ color: 0xfff0c0 })
    );
    lamp.position.set(SIGN.x, SIGN.y + 2.2, SIGN.z - 0.1);
    this.scene.add(lamp);
  }

  inside(player) {
    return player.position.x > LOT.x - LOT.width / 2
      && player.position.x < LOT.x + LOT.width / 2
      && player.position.z > LOT.z - LOT.depth / 2
      && player.position.z < LOT.z + LOT.depth / 2;
  }

  /// Stood at the counter: the car is on the lot and stopped, which is what takes an
  /// order as well as buying a coffee.
  parked(player) {
    if (!player || !this.inside(player)) return false;

    return Math.abs(player.speed) < 1.5;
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

    // Parked on the lot for a moment.
    this.hold += dt;
    if (this.hold < HOLD) return;

    this.hold = 0;
    this.armed = false;
    this.onCoffee();
  }
}
