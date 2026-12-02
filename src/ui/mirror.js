// The mirror at the top of the chase view.
//
// A second camera sits at the back of the car, turned round and looking down the
// road it has just come along, and it is drawn into a small slice of the same
// canvas after the frame has been drawn — so a cruiser, a rival or the traffic
// closing in is seen without turning round. A frame over the slice darkens its
// edges like the glass of a mirror. Nothing is drawn in the hood or bumper
// views, or while the game is standing still behind a card.

import * as THREE from 'three';

// How far down from the top of the screen the mirror sits, the widest it is
// ever, and how tall it is against its own width — and no taller than that, so
// it stays clear of the row of buttons under it.
const TOP = 8;
const MAX_WIDTH = 240;
const MAX_HEIGHT = 48;
const RATIO = 0.34;

// The room kept clear either side of the mirror's middle: the cash and the name
// on the left, and the map and the heat on the right.
const SIDE = 136;

// How wide an angle of the road behind the car it takes in, across its length.
const ACROSS = 1.5;

export class Mirror {
  constructor({ renderer, scene, getPlayer }) {
    this.renderer = renderer;
    this.scene = scene;
    this.getPlayer = getPlayer;

    this.width = 0;
    this.height = 0;
    this.rect = { x: 0, y: 0, w: 0, h: 0 };
    this.shown = false;

    this.camera = new THREE.PerspectiveCamera(30, 3, 0.4, 1200);
    this.look = new THREE.Vector3();

    this.build();
  }

  build() {
    this.element = document.createElement('div');
    this.element.className = 'bm-mirror';
    this.element.style.display = 'none';

    // Over the canvas but under the interface layer, so the frame sits on the
    // picture and a card still covers the two of them.
    document.getElementById('stage').appendChild(this.element);
  }

  /// The mirror takes a fixed slice of the top of the screen, and the view is
  /// cut to fit whatever shape the panel is.
  resize(width, height) {
    this.width = width;
    this.height = height;

    const room = Math.max(96, Math.min(MAX_WIDTH, Math.round(width - SIDE * 2)));
    const h = Math.min(MAX_HEIGHT, Math.round(room * RATIO));
    const w = Math.round(h / RATIO);
    const aspect = w / h;

    this.rect.w = w;
    this.rect.h = h;
    this.rect.x = Math.round((width - w) / 2);
    this.rect.y = Math.max(0, height - TOP - h);

    this.camera.aspect = aspect;
    this.camera.fov = (2 * Math.atan(Math.tan(ACROSS / 2) / aspect) * 180) / Math.PI;
    this.camera.updateProjectionMatrix();

    this.element.style.left = `${this.rect.x}px`;
    this.element.style.top = `${TOP}px`;
    this.element.style.width = `${w}px`;
    this.element.style.height = `${h}px`;
  }

  /// The road behind the car, drawn over the frame: `shown` is false in every
  /// view but the chase, and the mirror is taken away with it.
  draw(shown) {
    if (!shown || this.rect.w <= 0) {
      if (this.shown) {
        this.shown = false;
        this.element.style.display = 'none';
      }
      return;
    }

    if (!this.shown) {
      this.shown = true;
      this.element.style.display = '';
    }

    const car = this.getPlayer();
    const sin = Math.sin(car.heading);
    const cos = Math.cos(car.heading);

    // At the back of the car, over the roof, turned round to look down the road
    // it has just driven along.
    this.camera.position.set(
      car.position.x - sin * 2.4,
      car.position.y + 2.1,
      car.position.z - cos * 2.4
    );

    this.look.set(
      car.position.x - sin * 30,
      car.position.y + 0.6,
      car.position.z - cos * 30
    );
    this.camera.lookAt(this.look);

    const renderer = this.renderer;
    const rect = this.rect;

    // Into the slice of the canvas the frame sits on, and only that: the frame
    // underneath has already been drawn, and the whole canvas is cleared again
    // at the top of the next one.
    renderer.setViewport(rect.x, rect.y, rect.w, rect.h);
    renderer.setScissor(rect.x, rect.y, rect.w, rect.h);
    renderer.setScissorTest(true);
    renderer.render(this.scene, this.camera);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, this.width, this.height);
  }

  dispose() {
    this.element.remove();
  }
}
