// The projector booth behind the drive-in screen.
//
// A small lit room up on its stilts behind the screen, with a window out to the
// lot and the beam of the picture coming out through the dust above the rows. Of a
// night the beam swings a little as the film runs and the window stays lit until
// the picture is over; a picture called off leaves the booth dark for the night.

import * as THREE from 'three';
import { DRIVE_IN } from './city.js';
import { disposeSceneGraph } from '../scene.js';

// The booth: behind the screen, up on its stilts, with its window out to the rows.
const BOOTH = {
  x: DRIVE_IN.x,
  z: DRIVE_IN.screen - 6,
  width: 5.6,
  depth: 3.4,
  height: 2.8,
  foot: 4.4
};

// How far out the beam goes and how wide it is where it reaches the rows, how fast
// it swings with the film, and how often the window flickers with the screen.
const BEAM = { reach: 16, mouth: 9, lift: 0.12 };
const SWING = 0.9;
const FRAME = 0.16;

export class ProjectorBooth {
  constructor({ scene, isOn }) {
    this.scene = scene;
    this.isOn = isOn;

    this.lit = false;
    this.time = 0;
    this.flicker = 1;
    this.flickerTimer = 0;

    this.build();
  }

  build() {
    const group = new THREE.Group();

    const frameMaterial = new THREE.MeshStandardMaterial({ color: 0x241c2a, roughness: 0.85 });
    const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x322838, roughness: 0.8 });

    // The stilts it stands on, and the room up on them.
    for (const sideX of [-1, 1]) {
      for (const sideZ of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.4, BOOTH.foot, 0.4), frameMaterial);
        post.position.set(
          BOOTH.x + sideX * (BOOTH.width / 2 - 0.6),
          BOOTH.foot / 2,
          BOOTH.z + sideZ * (BOOTH.depth / 2 - 0.6)
        );
        group.add(post);
      }
    }

    const room = new THREE.Mesh(
      new THREE.BoxGeometry(BOOTH.width, BOOTH.height, BOOTH.depth),
      wallMaterial
    );
    room.position.set(BOOTH.x, BOOTH.foot + BOOTH.height / 2, BOOTH.z);
    group.add(room);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(BOOTH.width + 0.6, 0.2, BOOTH.depth + 0.6),
      frameMaterial
    );
    roof.position.set(BOOTH.x, BOOTH.foot + BOOTH.height + 0.1, BOOTH.z);
    group.add(roof);

    // The window, turned out to the lot, lit with the picture.
    const windowZ = BOOTH.z + BOOTH.depth / 2 + 0.02;
    const windowY = BOOTH.foot + BOOTH.height * 0.6;

    this.windowMaterial = new THREE.MeshBasicMaterial({ color: 0x3a3442 });

    const window = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.5), this.windowMaterial);
    window.position.set(BOOTH.x, windowY, windowZ);
    group.add(window);

    // The beam of the picture, its mouth out over the rows, coming out of the
    // window and lifted a little as it goes.
    this.beamMaterial = new THREE.MeshBasicMaterial({
      color: 0xfff4d6,
      transparent: true,
      opacity: 0.06,
      depthWrite: false
    });

    this.beam = new THREE.Mesh(
      new THREE.ConeGeometry(BEAM.mouth, BEAM.reach, 12, 1, true),
      this.beamMaterial
    );

    // The point of the cone is the window, so the mouth stands out over the rows,
    // lifted a little as it goes out over them.
    const tilt = Math.PI / 2 + BEAM.lift;
    const half = BEAM.reach / 2;

    this.beam.rotation.x = -tilt;
    this.beam.position.set(
      BOOTH.x,
      windowY + Math.sin(BEAM.lift) * half,
      windowZ + Math.cos(BEAM.lift) * half
    );

    this.beam.visible = false;
    group.add(this.beam);

    group.visible = false;
    this.group = group;
    this.scene.add(group);
  }

  /// The picture is on: the window is lit and the beam comes out of it. A picture
  /// called off leaves the booth dark for the rest of the night.
  update(dt) {
    const on = !!this.isOn();

    this.lit = on;
    this.group.visible = true;

    if (!on) {
      this.windowMaterial.color.setHex(0x3a3442);
      this.beam.visible = false;
      return;
    }

    if (dt > 0) {
      this.time += dt;

      this.flickerTimer -= dt;
      if (this.flickerTimer <= 0) {
        this.flickerTimer = FRAME;
        this.flicker = 0.55 + Math.random() * 0.45;
      }
    }

    // The window is lit with the picture, and the screen's flicker is read on it.
    this.windowMaterial.color.setRGB(this.flicker, 0.92 * this.flicker, 0.74 * this.flicker);

    // The beam swings a little as the film runs, and glows through the dust.
    this.beam.visible = true;
    this.beam.rotation.z = Math.sin(this.time * SWING) * 0.06;
    this.beamMaterial.opacity = 0.04 + this.flicker * 0.05;
  }

  dispose() {
    this.scene.remove(this.group);
    disposeSceneGraph(this.group);
  }
}
