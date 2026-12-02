// The forecourt in front of the Buzz Motor Sport shop.
//
// A swept apron with the shop's roller door at the end of it, and two lamps
// over the door. Park in the apron and hold still for a second and the door
// rolls up and the lights come on: the garage opens from the world itself.

import * as THREE from 'three';
import { SHOP } from './city.js';

const HOLD = 1;
const DOOR_WIDTH = 8.6;
const DOOR_HEIGHT = 5.2;

function apronTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#2a2434';
  ctx.fillRect(0, 0, 256, 256);

  // The paint around the edge of the apron.
  ctx.strokeStyle = 'rgba(255, 194, 61, 0.55)';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 228, 228);

  // Guide lines running in to the door.
  ctx.strokeStyle = 'rgba(240, 230, 200, 0.35)';
  ctx.lineWidth = 6;
  for (const x of [78, 178]) {
    ctx.beginPath();
    ctx.moveTo(x, 250);
    ctx.lineTo(x, 60);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class Forecourt {
  constructor({ scene, getPlayer, onOpen }) {
    this.scene = scene;
    this.getPlayer = getPlayer;
    this.onOpen = onOpen;

    this.door = 0;
    this.target = 0;
    this.hold = 0;
    this.armed = true;

    this.build();
    this.applyDoor();
  }

  build() {
    const apron = new THREE.Mesh(
      new THREE.PlaneGeometry(SHOP.width, SHOP.frontDepth),
      new THREE.MeshStandardMaterial({ map: apronTexture(), roughness: 0.82, metalness: 0.18 })
    );
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(SHOP.x, 0.05, SHOP.front + SHOP.frontDepth / 2);
    this.scene.add(apron);

    // The roller door, which comes up under its own lintel.
    this.doorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(DOOR_WIDTH, DOOR_HEIGHT, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x3a3346, roughness: 0.62, metalness: 0.42 })
    );
    this.doorMesh.position.set(SHOP.x, DOOR_HEIGHT / 2, SHOP.front + 0.1);
    this.scene.add(this.doorMesh);

    // The light inside the shop, seen as the door comes up.
    this.innerGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(DOOR_WIDTH - 0.4, DOOR_HEIGHT - 0.2),
      new THREE.MeshBasicMaterial({ color: 0xffcf8a, transparent: true, opacity: 0 })
    );
    this.innerGlow.position.set(SHOP.x, DOOR_HEIGHT / 2, SHOP.front - 0.05);
    this.scene.add(this.innerGlow);

    // Two lamps over the door, dark until it opens.
    this.lamps = [];
    for (const x of [-4.8, 4.8]) {
      const lamp = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.28, 0.32),
        new THREE.MeshBasicMaterial({ color: 0x241c2a })
      );
      lamp.userData.on = 0xffe2b0;
      lamp.position.set(SHOP.x + x, 5.95, SHOP.front + 0.2);
      this.scene.add(lamp);
      this.lamps.push(lamp);
    }
  }

  applyDoor() {
    const open = this.door;

    this.doorMesh.scale.y = 1 - open * 0.94;
    this.doorMesh.position.y = DOOR_HEIGHT / 2 + open * (DOOR_HEIGHT / 2 - 0.16);
    this.innerGlow.material.opacity = open * 0.92;

    for (const lamp of this.lamps) {
      lamp.material.color.setHex(open > 0.4 ? lamp.userData.on : 0x241c2a);
    }
  }

  setOpen(open) {
    this.target = open ? 1 : 0;
  }

  inside(player) {
    return player.position.x > SHOP.x - SHOP.width / 2
      && player.position.x < SHOP.x + SHOP.width / 2
      && player.position.z > SHOP.front
      && player.position.z < SHOP.front + SHOP.frontDepth;
  }

  update(dt, roaming) {
    // The door eases to where it has been told, even while the garage card is
    // up over it.
    if (Math.abs(this.door - this.target) > 0.002) {
      this.door += (this.target - this.door) * Math.min(1, dt * 2.4);
      this.applyDoor();
    }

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

    // Parked in the forecourt for a moment.
    this.hold += dt;
    if (this.hold < HOLD) return;

    this.hold = 0;
    this.armed = false;
    this.setOpen(true);
    this.onOpen();
  }
}
