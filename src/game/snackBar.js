// The snack bar at the drive-in.
//
// A lit window beside the rows with a queue stood at it of a night: walk up to it
// in free roam and stop for a moment to buy a bag of popcorn for a few dollars,
// which goes into the cash and onto the week's ledger. The window is lit while the
// picture is on and dark when it is over, and its queue is the same length as the
// cars stood at the diner counter.

import * as THREE from 'three';
import { DRIVE_IN } from './city.js';
import { disposeSceneGraph } from '../scene.js';

// The window beside the rows: inside the lot, on the back of the rows.
const SNACK = { x: DRIVE_IN.x - 10, z: DRIVE_IN.screen + DRIVE_IN.depth - 3 };

// The queue at the window, of the same length as the row of cars at the counter of
// the diner, and how long a stood car takes to be served.
const QUEUE = 5;
const HOLD = 1;

/// A figure stood at the window, out for a bag of popcorn.
function buildFigure(coat, skin) {
  const group = new THREE.Group();
  const cube = new THREE.BoxGeometry(1, 1, 1);

  const legs = new THREE.Mesh(cube, coat);
  legs.scale.set(0.46, 0.8, 0.34);
  legs.position.y = 0.4;
  group.add(legs);

  const torso = new THREE.Mesh(cube, coat);
  torso.scale.set(0.56, 0.62, 0.36);
  torso.position.y = 1.24;
  group.add(torso);

  for (const x of [-0.36, 0.36]) {
    const arm = new THREE.Mesh(cube, coat);
    arm.scale.set(0.14, 0.5, 0.18);
    arm.position.set(x, 1.2, 0.06);
    arm.rotation.x = -0.2;
    group.add(arm);
  }

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), skin);
  head.position.y = 1.76;
  group.add(head);

  return group;
}

/// The window itself, lit of a night with what it sells.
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
  ctx.font = 'bold 36px -apple-system, system-ui, sans-serif';
  ctx.fillText('POPCORN', 128, 56);

  ctx.fillStyle = 'rgba(255, 233, 184, 0.8)';
  ctx.font = 'bold 24px -apple-system, system-ui, sans-serif';
  ctx.fillText('SNACK BAR', 128, 104);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class SnackBar {
  constructor({ scene, getPlayer, surface, isOn, onBuy }) {
    this.scene = scene;
    this.getPlayer = getPlayer;
    this.surface = surface ?? { lights: false };
    this.isOn = isOn;
    this.onBuy = onBuy;

    this.open = false;
    this.armed = true;
    this.hold = 0;

    this.build();
  }

  build() {
    const group = new THREE.Group();

    const concrete = new THREE.MeshStandardMaterial({ color: 0x2b2436, roughness: 0.85 });
    const lampMaterial = new THREE.MeshBasicMaterial({ color: 0x3a3442 });

    const hut = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 3), concrete);
    hut.position.set(SNACK.x, 1.5, SNACK.z);
    group.add(hut);

    // The window, turned out to the rows.
    this.windowMaterial = new THREE.MeshBasicMaterial({
      map: windowTexture(),
      color: 0x3a3442
    });

    const window = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2), this.windowMaterial);
    window.position.set(SNACK.x, 1.6, SNACK.z - 1.52);
    window.rotation.y = Math.PI;
    group.add(window);

    // The lamp over it, going on and out with the window.
    this.lampMaterial = lampMaterial;
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.16, 0.24), lampMaterial);
    lamp.position.set(SNACK.x, 3.2, SNACK.z - 1.3);
    group.add(lamp);

    // The queue at the window, stood nose in at it of a night.
    this.figures = [];

    const coats = [
      new THREE.MeshStandardMaterial({ color: 0x53257d, roughness: 0.82 }),
      new THREE.MeshStandardMaterial({ color: 0x0f7b6c, roughness: 0.82 }),
      new THREE.MeshStandardMaterial({ color: 0x8f1d1d, roughness: 0.82 }),
      new THREE.MeshStandardMaterial({ color: 0x2b3f8a, roughness: 0.82 }),
      new THREE.MeshStandardMaterial({ color: 0x5c4a8a, roughness: 0.82 })
    ];
    const skins = [
      new THREE.MeshStandardMaterial({ color: 0x6b4a3a, roughness: 0.85 }),
      new THREE.MeshStandardMaterial({ color: 0x8a6a52, roughness: 0.85 }),
      new THREE.MeshStandardMaterial({ color: 0x543a2c, roughness: 0.85 }),
      new THREE.MeshStandardMaterial({ color: 0x7a5a44, roughness: 0.85 }),
      new THREE.MeshStandardMaterial({ color: 0x61423a, roughness: 0.85 })
    ];

    for (let index = 0; index < QUEUE; index += 1) {
      const figure = buildFigure(coats[index % coats.length], skins[index % skins.length]);
      const x = SNACK.x + (index - (QUEUE - 1) / 2) * 1.05;

      figure.position.set(x, 0, SNACK.z - 2.6);
      figure.rotation.y = 0;
      group.add(figure);

      this.figures.push(figure);
    }

    group.visible = false;
    this.group = group;
    this.scene.add(group);
  }

  /// Stood at the window, with the money for a bag of popcorn.
  near(player) {
    if (!player) return false;

    return Math.hypot(player.position.x - SNACK.x, player.position.z - (SNACK.z - 2.2)) < 4.5
      && Math.abs(player.speed) < 1.5;
  }

  /// The window is lit while the picture is on and dark when it is over: a car
  /// stood at it a moment buys a bag of popcorn, and does not buy another until it
  /// has been driven away and back again.
  update(dt, roaming) {
    const player = this.getPlayer();
    const on = !!roaming && !!this.isOn() && !!this.surface.lights;

    this.open = on;
    this.group.visible = on;

    this.windowMaterial.color.setHex(on ? 0xffffff : 0x3a3442);
    this.lampMaterial.color.setHex(on ? 0xffe9b8 : 0x3a3442);

    if (!on) {
      this.armed = true;
      this.hold = 0;
      return;
    }

    if (!this.near(player)) {
      this.armed = true;
      this.hold = 0;
      return;
    }

    if (!this.armed) return;

    this.hold += dt;
    if (this.hold < HOLD) return;

    this.hold = 0;
    this.armed = false;
    if (this.onBuy) this.onBuy();
  }

  dispose() {
    this.scene.remove(this.group);
    disposeSceneGraph(this.group);
  }
}
