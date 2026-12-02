// The night market on Crenshaw.
//
// A row of stalls under bulbs on the shoulder of Crenshaw, on one night of the
// week. Pull off the road and stop in front of them and the stalls can be
// walked: the screen is the market, and the stock in it is what the stalls
// still have.

import * as THREE from 'three';
import { disposeSceneGraph } from '../scene.js';
import { MARKET_STALLS } from './progress.js';

const ROW = { x: -164, z: -191, spacing: 5.8 };
const HOLD = 1;

export function marketBounds() {
  const half = ((MARKET_STALLS.length - 1) * ROW.spacing) / 2 + 4;

  return {
    minX: ROW.x - half,
    maxX: ROW.x + half,
    minZ: ROW.z - 6,
    maxZ: ROW.z + 6
  };
}

function signTexture(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#141020';
  ctx.fillRect(0, 0, 256, 64);

  ctx.strokeStyle = 'rgba(255, 194, 61, 0.85)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 58);

  ctx.fillStyle = '#ffd479';
  ctx.font = 'bold 32px -apple-system, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.toUpperCase(), 128, 34);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class Market {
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

  build() {
    const group = new THREE.Group();

    const wood = new THREE.MeshStandardMaterial({ color: 0x3a2b26, roughness: 0.85 });
    const cloth = new THREE.MeshStandardMaterial({ color: 0x6d2438, roughness: 0.9 });
    const bulbMaterial = new THREE.MeshBasicMaterial({ color: 0xfff0c0 });

    const cube = new THREE.BoxGeometry(1, 1, 1);
    const bulbGeometry = new THREE.SphereGeometry(0.12, 8, 6);

    MARKET_STALLS.forEach((stall, index) => {
      const x = ROW.x + (index - (MARKET_STALLS.length - 1) / 2) * ROW.spacing;

      const counter = new THREE.Mesh(cube, wood);
      counter.scale.set(4.2, 1.1, 1.5);
      counter.position.set(x, 0.55, ROW.z);
      group.add(counter);

      const back = new THREE.Mesh(cube, wood);
      back.scale.set(4.2, 2.2, 0.2);
      back.position.set(x, 1.1, ROW.z - 1.4);
      group.add(back);

      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(3.4, 0.85),
        new THREE.MeshBasicMaterial({ map: signTexture(stall.name) })
      );
      sign.position.set(x, 2.6, ROW.z - 1.24);
      group.add(sign);

      const awning = new THREE.Mesh(cube, cloth);
      awning.scale.set(4.6, 0.12, 2.6);
      awning.position.set(x, 3.2, ROW.z + 0.2);
      group.add(awning);

      for (const side of [-1.6, 1.6]) {
        const post = new THREE.Mesh(cube, wood);
        post.scale.set(0.14, 3.2, 0.14);
        post.position.set(x + side, 1.6, ROW.z - 1.3);
        group.add(post);

        const bulb = new THREE.Mesh(bulbGeometry, bulbMaterial);
        bulb.position.set(x + side, 3, ROW.z + 1.1);
        group.add(bulb);
      }
    });

    // A string of bulbs along the front of the whole row.
    for (let i = 0; i < 12; i += 1) {
      const bulb = new THREE.Mesh(bulbGeometry, bulbMaterial);
      bulb.position.set(ROW.x - 13 + i * 2.4, 3.05, ROW.z + 1.2);
      group.add(bulb);
    }

    group.visible = false;
    this.group = group;
    this.scene.add(group);
  }

  inside(player) {
    const bounds = marketBounds();

    return player.position.x > bounds.minX
      && player.position.x < bounds.maxX
      && player.position.z > bounds.minZ
      && player.position.z < bounds.maxZ;
  }

  /// The stalls are out on their night only, and the car standing in front of
  /// them is what opens them.
  update(dt, roaming) {
    const player = this.getPlayer();

    this.open = roaming && this.isOpen();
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
