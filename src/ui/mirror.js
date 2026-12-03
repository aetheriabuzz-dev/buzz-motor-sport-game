// The mirror at the top of the chase view.
//
// A second camera sits at the back of the car, turned round and looking down the
// road it has just come along, and it is drawn into a small slice of the same
// canvas after the frame has been drawn — so a cruiser, a rival or the traffic
// closing in is seen without turning round. A frame over the slice darkens its
// edges like the glass of a mirror, and the crew that rides behind the player is
// marked on the glass in the paint each of them wears, their lamps lit, so they
// are seen in the mirror as well as read on the corner map. Nothing is drawn in
// the hood or bumper views, or in photo mode.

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

// How far behind the car a crew car is still drawn on the glass, and how far off
// its edge a mark is allowed to sit before it is dropped.
const CREW = { near: 2.5, far: 90, edge: 24 };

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

    // Worked out afresh every frame, and never allocated in draw().
    this.point = new THREE.Vector3();
    this.delta = new THREE.Vector3();
    this.forward = new THREE.Vector3();

    this.build();
  }

  build() {
    this.element = document.createElement('div');
    this.element.className = 'bm-mirror';
    this.element.style.display = 'none';

    // The glass the crew is drawn on: a small canvas over the mirror view, in
    // the pixels of the mirror itself, cleared every frame.
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'bm-mirror-crew';
    this.overlay = this.canvas.getContext('2d');
    this.element.appendChild(this.canvas);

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

    // The glass is drawn in the mirror's own pixels, so a mark lands on the car
    // it belongs to at whatever shape the panel is.
    this.canvas.width = w;
    this.canvas.height = h;
  }

  /// The road behind the car, drawn over the frame: `shown` is false in every
  /// view but the chase, and the mirror is taken away with it. `crew` is the two
  /// cars that ride with the player, drawn on the glass behind the car.
  draw(shown, crew) {
    if (!shown || this.rect.w <= 0) {
      if (this.shown) {
        this.shown = false;
        this.element.style.display = 'none';
        this.overlay.clearRect(0, 0, this.rect.w, this.rect.h);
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

    this.drawCrew(crew);
  }

  /// The crew out on the road behind, marked on the glass: a small shape in the
  /// paint each of them wears with its two lamps lit, so the two of them are seen
  /// in the mirror rather than only read on the corner map. A car sent home under
  /// the shop door, or the crew never called out, leaves the glass as it was.
  drawCrew(crew) {
    const context = this.overlay;
    const rect = this.rect;

    context.clearRect(0, 0, rect.w, rect.h);

    if (!crew || !crew.out) return;

    // The way the mirror looks, so a car in front of the camera is left out.
    const camera = this.camera;
    camera.getWorldDirection(this.forward);

    // How wide the glass is for one metre of road, from the angle it takes in.
    const wide = rect.w / (2 * Math.tan(ACROSS / 2));

    for (const car of crew.cars) {
      if (!car.out) continue;

      this.point.set(car.x, 0.8, car.z);
      this.delta.copy(this.point).sub(camera.position);

      const depth = this.delta.dot(this.forward);
      if (depth < CREW.near || depth > CREW.far) continue;

      this.point.project(camera);
      if (this.point.z > 1) continue;

      const x = (this.point.x * 0.5 + 0.5) * rect.w;
      const y = (-this.point.y * 0.5 + 0.5) * rect.h;
      if (x < -CREW.edge || x > rect.w + CREW.edge) continue;
      if (y < -CREW.edge || y > rect.h + CREW.edge) continue;

      // Smaller the further back it is, as the car it sits on is drawn.
      const across = wide / depth;
      const w = Math.max(5, Math.min(34, across * 2));
      const h = Math.max(2.5, Math.min(13, across * 0.9));

      // The paint it wears, dulled so the glass still reads as glass.
      context.globalAlpha = Math.max(0.3, Math.min(0.85, 1.5 - depth / 24));
      context.fillStyle = `#${car.paint.color.getHexString()}`;
      context.fillRect(x - w / 2, y - h / 2, w, h);
      context.strokeStyle = '#ffe9b8';
      context.lineWidth = 1;
      context.strokeRect(x - w / 2 + 0.5, y - h / 2 + 0.5, w - 1, h - 1);

      // Its two lamps, lit at the front of it, towards the car behind them.
      const lamp = Math.max(1, Math.min(2.6, w * 0.09));
      context.globalAlpha = 1;
      context.fillStyle = '#fff0c0';
      context.fillRect(x - w * 0.3 - lamp / 2, y - h / 2 + 1, lamp, lamp);
      context.fillRect(x + w * 0.3 - lamp / 2, y - h / 2 + 1, lamp, lamp);
    }

    context.globalAlpha = 1;
  }

  dispose() {
    this.overlay = null;
    this.element.remove();
  }
}
