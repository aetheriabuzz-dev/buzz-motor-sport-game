// The speed camera on the strip.
//
// A camera on a pole beside the strip, its head aimed down the road: a car that
// goes through its beam over the limit is caught — the lamp flashes twice and
// the fine is taken off the cash and written on the week's page. It reads which
// car went through, so a rival gets caught as readily as the player does, and it
// reloads for a few seconds afterwards, so one pass is only ever charged once.

import * as THREE from 'three';
import { disposeSceneGraph } from '../scene.js';

/// What the camera reads as the limit, in kilometres an hour.
export const CAMERA_LIMIT = 70;

// Where the pole stands on the pavement beside the strip, and the line across
// the road it watches.
const POLE = { x: -48, z: 20 };
const LINE = { minX: -69, maxX: -51 };
const BEAM = 6;

// How long the lamp flashes for, and how long the camera takes to reload.
const FLASH = 0.6;
const RELOAD = 5;

/// The flash of the lamp, as a soft white burst that fades out at its edge.
function flashTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  const gradient = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  gradient.addColorStop(0.42, 'rgba(255, 246, 220, 0.42)');
  gradient.addColorStop(1, 'rgba(255, 246, 220, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class SpeedCamera {
  constructor({ scene, colliders, getPlayer, getRivals, onCaught }) {
    this.scene = scene;
    this.colliders = colliders;
    this.getPlayer = getPlayer;
    this.getRivals = getRivals;
    this.onCaught = onCaught;

    this.cooldown = 0;
    this.flashTime = 0;

    this.build();
    this.applyLamp();
  }

  build() {
    const group = new THREE.Group();
    this.group = group;
    this.scene.add(group);

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.22, 4.6, 8),
      new THREE.MeshStandardMaterial({ color: 0x241f2c, roughness: 0.85 })
    );
    pole.position.set(POLE.x, 2.3, POLE.z);
    group.add(pole);

    this.colliders.push({
      minX: POLE.x - 0.3,
      maxX: POLE.x + 0.3,
      minZ: POLE.z - 0.3,
      maxZ: POLE.z + 0.3
    });

    // The head, turned down the strip at the cars coming along it.
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.7, 1.6),
      new THREE.MeshStandardMaterial({ color: 0x2d2538, roughness: 0.6, metalness: 0.35 })
    );
    head.position.set(POLE.x, 4.4, POLE.z);
    head.rotation.y = Math.atan2(-12, -30);
    group.add(head);

    const lens = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.36, 0.1),
      new THREE.MeshBasicMaterial({ color: 0x101a26 })
    );
    lens.position.set(0, 0, 0.82);
    head.add(lens);

    // The lamp on top of the head, and the burst it throws when it goes off.
    this.lamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.22, 0.3),
      new THREE.MeshBasicMaterial({ color: 0x2a2434 })
    );
    this.lamp.position.set(0, 0.48, 0.5);
    head.add(this.lamp);

    this.glow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 2.8),
      new THREE.MeshBasicMaterial({
        map: flashTexture(),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
      })
    );
    this.glow.position.set(0, 0.5, 0.95);
    head.add(this.glow);
  }

  /// The lamp: off, or going twice over the flash.
  applyLamp() {
    const phase = FLASH - this.flashTime;
    const lit = this.flashTime > 0
      && (phase < FLASH * 0.3 || (phase > FLASH * 0.5 && phase < FLASH * 0.8));

    this.lamp.material.color.setHex(lit ? 0xfff8e2 : 0x2a2434);
    this.glow.material.opacity = lit ? 0.85 : 0;
  }

  /// What a car reads as it goes through the beam, in kilometres an hour, or 0
  /// when it is not in the beam at all.
  reading(car) {
    if (Math.abs(car.position.z - POLE.z) > BEAM) return 0;
    if (car.position.x < LINE.minX || car.position.x > LINE.maxX) return 0;

    return Math.abs(car.speed) * 3.6;
  }

  update(dt, armed) {
    if (this.cooldown > 0) this.cooldown -= dt;

    if (this.flashTime > 0) {
      this.flashTime = Math.max(0, this.flashTime - dt);
      this.applyLamp();
    }

    if (!armed || this.cooldown > 0) return;

    const player = this.getPlayer();
    const kmh = this.reading(player);

    if (kmh > CAMERA_LIMIT) {
      this.caught(true, kmh);
      return;
    }

    // Somebody else's car, out on the strip: the camera reads it just the same.
    for (const car of this.getRivals()) {
      const theirs = this.reading(car);
      if (theirs <= CAMERA_LIMIT) continue;

      this.caught(false, theirs);
      return;
    }
  }

  caught(player, kmh) {
    this.cooldown = RELOAD;
    this.flashTime = FLASH;
    this.applyLamp();

    if (this.onCaught) this.onCaught({ player, kmh: Math.round(kmh) });
  }

  dispose() {
    this.scene.remove(this.group);
    disposeSceneGraph(this.group);
  }
}
