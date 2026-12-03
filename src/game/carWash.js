// The car wash on the strip.
//
// A drive-through on the strip: a pad with a tunnel over it, side brushes and a
// roller over the top, and a sign over the way in. Stop at the mouth of it and
// the rollers take the car, pulling it through in a burst of water and brushes
// and letting it go at the far end with the road grime washed off the paint. It
// costs nothing, and the grime only comes back with the miles.

import * as THREE from 'three';
import { CAR_WASH } from './city.js';
import { disposeSceneGraph } from '../scene.js';

// The pad a car rolls onto, the tunnel over it, and the brushes down each side.
const PAD = { from: -46, to: -18, z: 30, width: 9 };
const TUNNEL = { from: -42, to: -28, height: 5.2, width: 10 };
const BRUSHES = [-40, -35, -30];

// Holding still at the mouth of it is what hands the car over to the rollers,
// and how fast they pull it through.
const HOLD = 0.4;
const ROLLER = 6;

// Where the car has to stop for the rollers to take it, and how far they carry
// it: from under the sign to the far end of the pad.
const STOP = { minX: -47.5, maxX: -42.5, minZ: 26.5, maxZ: 33.5 };
const CARRY = { from: -45, to: -19 };

/// The pad: concrete, with the two steel tracks the rollers run the wheels on.
function padTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#2a2433';
  ctx.fillRect(0, 0, 256, 384);

  // The tracks, running the length of the pad.
  ctx.fillStyle = '#3f3948';
  ctx.fillRect(48, 0, 34, 384);
  ctx.fillRect(174, 0, 34, 384);

  ctx.strokeStyle = 'rgba(240, 232, 210, 0.24)';
  ctx.lineWidth = 3;
  for (let y = 12; y < 384; y += 26) {
    ctx.beginPath();
    ctx.moveTo(48, y);
    ctx.lineTo(82, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(174, y);
    ctx.lineTo(208, y);
    ctx.stroke();
  }

  // The wet of the last wash, and the paint down the edges.
  ctx.fillStyle = 'rgba(150, 200, 235, 0.1)';
  ctx.fillRect(16, 0, 224, 384);

  ctx.strokeStyle = 'rgba(255, 194, 61, 0.5)';
  ctx.lineWidth = 7;
  ctx.strokeRect(10, 10, 236, 364);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/// A brush: pale bristles in stripes, so they are seen turning.
function brushTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#9fb6c6';
  ctx.fillRect(0, 0, 128, 64);

  ctx.fillStyle = '#e7f2f8';
  for (let x = 0; x < 128; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 8, 0);
    ctx.lineTo(x + 24, 64);
    ctx.lineTo(x + 16, 64);
    ctx.closePath();
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.repeat.set(3, 1);
  return texture;
}

/// The sign over the way in: what the wash is and what it costs.
function signTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#141020';
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = 'rgba(255, 194, 61, 0.85)';
  ctx.lineWidth = 7;
  ctx.strokeRect(5, 5, 502, 150);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#ffd479';
  ctx.font = 'bold 62px -apple-system, system-ui, sans-serif';
  ctx.fillText('BUZZ WASH', 256, 60);

  ctx.fillStyle = 'rgba(247, 241, 255, 0.75)';
  ctx.font = 'bold 34px -apple-system, system-ui, sans-serif';
  ctx.fillText('ROLL IN · FREE', 256, 118);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class CarWash {
  constructor({ scene, colliders, getPlayer, onStart, onFinish }) {
    this.scene = scene;
    this.colliders = colliders;
    this.getPlayer = getPlayer;
    this.onStart = onStart;
    this.onFinish = onFinish;

    this.state = 'idle';
    this.hold = 0;
    this.travel = 0;
    this.armed = true;

    this.build();
  }

  /// True while the rollers have the car.
  get busy() {
    return this.state === 'wash';
  }

  /// True while the car is stood at the mouth of the wash.
  inside(player) {
    return player.position.x > STOP.minX
      && player.position.x < STOP.maxX
      && player.position.z > STOP.minZ
      && player.position.z < STOP.maxZ;
  }

  build() {
    const group = new THREE.Group();
    this.group = group;
    this.scene.add(group);

    // The pad, and the water standing on it.
    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(PAD.to - PAD.from, PAD.width),
      new THREE.MeshStandardMaterial({ map: padTexture(), roughness: 0.55, metalness: 0.25 })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set((PAD.from + PAD.to) / 2, 0.05, PAD.z);
    group.add(pad);

    // The tunnel: a wall down each side and a roof over them, which the car is
    // pulled through.
    const shell = new THREE.MeshStandardMaterial({ color: 0x2a2336, roughness: 0.8, metalness: 0.3 });
    const length = TUNNEL.to - TUNNEL.from;
    const middle = (TUNNEL.from + TUNNEL.to) / 2;

    for (const side of [-1, 1]) {
      const z = PAD.z + side * (TUNNEL.width / 2);

      const wall = new THREE.Mesh(new THREE.BoxGeometry(length, TUNNEL.height, 0.5), shell);
      wall.position.set(middle, TUNNEL.height / 2, z);
      group.add(wall);

      this.colliders.push({
        minX: TUNNEL.from,
        maxX: TUNNEL.to,
        minZ: z - 0.25,
        maxZ: z + 0.25
      });

      // A lit strip along the bottom of the wall, so it is found at night.
      const light = new THREE.Mesh(
        new THREE.BoxGeometry(length - 1, 0.14, 0.16),
        new THREE.MeshBasicMaterial({ color: 0x8fe6ff })
      );
      light.position.set(middle, 0.5, z - side * 0.35);
      group.add(light);
    }

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(length, 0.5, TUNNEL.width + 0.5),
      shell
    );
    roof.position.set(middle, TUNNEL.height, PAD.z);
    group.add(roof);

    // The sign over the way in, turned back down the street at the car.
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 2.8),
      new THREE.MeshBasicMaterial({ map: signTexture() })
    );
    sign.position.set(TUNNEL.from - 0.4, TUNNEL.height - 1.4, PAD.z);
    sign.rotation.y = -Math.PI / 2;
    group.add(sign);

    // The brushes: three up each side, and one over the top of the car.
    const brushMaterial = new THREE.MeshStandardMaterial({
      map: brushTexture(), roughness: 0.85, metalness: 0.05
    });

    const sideGeometry = new THREE.CylinderGeometry(1.15, 1.15, TUNNEL.height - 0.7, 14);
    const topGeometry = new THREE.CylinderGeometry(1.15, 1.15, TUNNEL.width - 1.6, 14);
    topGeometry.rotateX(Math.PI / 2);

    this.brushes = [];

    for (const x of BRUSHES) {
      for (const side of [-1, 1]) {
        const brush = new THREE.Mesh(sideGeometry, brushMaterial);
        brush.position.set(x, (TUNNEL.height - 0.7) / 2 + 0.2, PAD.z + side * (TUNNEL.width / 2 - 1.4));
        group.add(brush);
        this.brushes.push({ mesh: brush, axis: 'y', rate: 7 + Math.random() });
      }
    }

    for (const x of [BRUSHES[0], BRUSHES[2]]) {
      const brush = new THREE.Mesh(topGeometry, brushMaterial);
      brush.position.set(x, TUNNEL.height - 1.5, PAD.z);
      group.add(brush);
      this.brushes.push({ mesh: brush, axis: 'z', rate: 5 + Math.random() });
    }

    // The mist of it: a haze in the tunnel that comes up while a car is in
    // there and settles again when it is out.
    this.mist = new THREE.Mesh(
      new THREE.BoxGeometry(length - 1, TUNNEL.height - 0.8, TUNNEL.width - 1),
      new THREE.MeshBasicMaterial({
        color: 0xd6f0ff, transparent: true, opacity: 0, depthWrite: false
      })
    );
    this.mist.position.set(middle, (TUNNEL.height - 0.8) / 2, PAD.z);
    group.add(this.mist);
  }

  /// The rollers take the car.
  begin() {
    this.state = 'wash';
    this.travel = 0;
    this.hold = 0;

    if (this.onStart) this.onStart();
  }

  update(dt, roaming) {
    const player = this.getPlayer();

    if (this.state === 'wash') {
      this.drive(dt, player);
      return;
    }

    if (!this.inside(player)) this.armed = true;

    // The brushes turn slowly all the while, and the mist settles to nothing.
    for (const brush of this.brushes) {
      const turn = dt * brush.rate * 0.12;
      if (brush.axis === 'y') brush.mesh.rotation.y += turn;
      else brush.mesh.rotation.z += turn;
    }

    if (this.mist.material.opacity > 0.002) {
      this.mist.material.opacity = Math.max(0, this.mist.material.opacity - dt * 0.35);
    }

    if (!roaming || !this.armed) {
      this.hold = 0;
      return;
    }

    if (!this.inside(player) || Math.abs(player.speed) > 2) {
      this.hold = 0;
      return;
    }

    // Stood at the mouth of it, and the rollers take the car.
    this.hold += dt;
    if (this.hold < HOLD) return;

    this.begin();
  }

  /// The car is pulled through on the rollers, in the water and the brushes.
  drive(dt, player) {
    // Taken away from the wash — towed to the yard, jumped across the city —
    // and it is not coming through it.
    if (Math.abs(player.position.z - PAD.z) > 12
        || player.position.x < PAD.from - 20
        || player.position.x > PAD.to + 20) {
      this.state = 'idle';
      this.armed = false;
      return;
    }

    this.travel += ROLLER * dt;

    const span = CARRY.to - CARRY.from;
    const part = Math.min(1, this.travel / span);

    player.position.set(CARRY.from + span * part, 0, PAD.z);
    player.heading = Math.PI / 2;
    player.vx = 0;
    player.vz = 0;
    player.speed = 0;
    player.sync();

    // The brushes turn hard and the water comes up as the car goes through.
    for (const brush of this.brushes) {
      const turn = dt * brush.rate;
      if (brush.axis === 'y') brush.mesh.rotation.y += turn;
      else brush.mesh.rotation.z += turn;
    }

    this.mist.material.opacity = 0.1 + Math.random() * 0.05;

    if (part < 1) return;

    this.state = 'idle';
    this.armed = false;

    if (this.onFinish) this.onFinish();
  }

  dispose() {
    this.scene.remove(this.group);
    disposeSceneGraph(this.group);
  }
}
