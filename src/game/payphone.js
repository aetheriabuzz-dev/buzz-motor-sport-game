// The payphone on the corner of Crenshaw.
//
// A lit phone box stood out on the open corner of the block, its sign turned out
// to the road. Pull up beside it — or walk to it — and a rival already beaten
// down the strip can be called out for a few dollars: he comes out to the line at
// the strip for one run, with nothing staked on it.

import * as THREE from 'three';
import { PAYPHONE } from './city.js';

// How near the phone a car has to be to use it.
const REACH = 9;

// The box itself, and how tall it stands on its plinth.
const BOX = { width: 1.1, height: 2.3, depth: 1.1 };

/// The sign over the box: a lit board with the word on it.
function signTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1a0f22';
  ctx.fillRect(0, 0, 256, 96);

  ctx.strokeStyle = 'rgba(255, 194, 61, 0.9)';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 246, 86);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 46px -apple-system, system-ui, sans-serif';
  ctx.fillText('PHONE', 128, 50);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class PayPhone {
  constructor({ scene, colliders }) {
    this.scene = scene;

    this.build();

    colliders.push({
      minX: PAYPHONE.x - 0.9,
      maxX: PAYPHONE.x + 0.9,
      minZ: PAYPHONE.z - 0.9,
      maxZ: PAYPHONE.z + 0.9
    });
  }

  build() {
    const dark = new THREE.MeshStandardMaterial({ color: 0x2c2138, roughness: 0.82, metalness: 0.2 });
    const trim = new THREE.MeshStandardMaterial({ color: 0x241c2a, roughness: 0.85 });

    // The plinth the box stands on.
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.24, 1.6), trim);
    plinth.position.set(PAYPHONE.x, 0.12, PAYPHONE.z);
    this.scene.add(plinth);

    // The box itself.
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(BOX.width, BOX.height, BOX.depth),
      dark
    );
    box.position.set(PAYPHONE.x, 0.24 + BOX.height / 2, PAYPHONE.z);
    this.scene.add(box);

    // The glass down the front of it, lit from inside, and the handset on its
    // cord under it.
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(0.8, 1.5),
      new THREE.MeshBasicMaterial({ color: 0xffe1a8 })
    );
    glass.position.set(PAYPHONE.x + BOX.width / 2 + 0.01, 1.62, PAYPHONE.z);
    glass.rotation.y = Math.PI / 2;
    this.scene.add(glass);

    const handset = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.52, 0.2), trim);
    handset.position.set(PAYPHONE.x + BOX.width / 2 + 0.06, 1.35, PAYPHONE.z + 0.34);
    this.scene.add(handset);

    // The sign over it, turned out to the road.
    this.sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 0.7),
      new THREE.MeshBasicMaterial({ map: signTexture(), side: THREE.DoubleSide })
    );
    this.sign.position.set(PAYPHONE.x, 2.9, PAYPHONE.z);
    this.sign.rotation.y = Math.PI / 2;
    this.scene.add(this.sign);

    // The lamp over the sign, so the corner is read from down the road.
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.16, 2.1),
      new THREE.MeshBasicMaterial({ color: 0xfff0c0 })
    );
    lamp.position.set(PAYPHONE.x, 3.3, PAYPHONE.z);
    this.scene.add(lamp);
  }

  /// Close enough to the phone to use it, in the car or on foot.
  near(player) {
    return Math.hypot(
      player.position.x - PAYPHONE.x,
      player.position.z - PAYPHONE.z
    ) < REACH;
  }
}
