// The ghost of the fastest lap run on a route.
//
// A lap is kept as a flat list of [time, x, z, heading] samples taken ten
// times a second while it was driven. This replays those samples as a
// translucent car on the same line, so every run has something to chase.

import { buildCar } from './carModel.js';
import { disposeSceneGraph } from '../scene.js';

export class Ghost {
  constructor(scene) {
    this.scene = scene;
    this.group = null;
    this.path = null;
    this.time = 0;
    this.index = 0;
  }

  build() {
    if (this.group) return;

    const model = buildCar({ style: 'coupe', color: 0x58e0ff, accent: 0xffffff });

    // Everything the car is made of turns see-through, so the ghost reads as a
    // memory of a car rather than a second one on the track.
    model.group.traverse((object) => {
      const materials = Array.isArray(object.material)
        ? object.material
        : object.material ? [object.material] : [];

      for (const material of materials) {
        material.transparent = true;
        material.opacity = 0.34;
        material.depthWrite = false;
      }
    });

    model.group.visible = false;
    this.scene.add(model.group);
    this.group = model.group;
  }

  setPath(path) {
    this.path = path && path.length >= 8 ? path : null;
    this.time = 0;
    this.index = 0;
    if (this.path) this.build();
    if (this.group) this.group.visible = false;
  }

  start() {
    if (!this.path) return;
    this.build();
    this.time = 0;
    this.index = 0;
    this.group.visible = true;
    this.place(0);
  }

  hide() {
    if (this.group) this.group.visible = false;
  }

  place(time) {
    const path = this.path;
    const count = path.length / 4;

    if (count < 2 || time > path[(count - 1) * 4] + 0.2) {
      this.hide();
      return;
    }

    let index = this.index;
    while (index < count - 2 && path[(index + 1) * 4] <= time) index += 1;
    this.index = index;

    const base = index * 4;
    const nextBase = base + 4;
    const span = Math.max(0.001, path[nextBase] - path[base]);
    const blend = Math.min(1, Math.max(0, (time - path[base]) / span));

    const x = path[base + 1] + (path[nextBase + 1] - path[base + 1]) * blend;
    const z = path[base + 2] + (path[nextBase + 2] - path[base + 2]) * blend;

    // The heading has to turn the short way round, or a ghost crossing from
    // one side of north to the other spins on the spot.
    let turn = path[nextBase + 3] - path[base + 3];
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));

    this.group.position.set(x, 0, z);
    this.group.rotation.y = path[base + 3] + turn * blend;
  }

  update(dt) {
    if (!this.path || !this.group || !this.group.visible) return;
    this.time += dt;
    this.place(this.time);
  }

  dispose() {
    if (!this.group) return;
    this.scene.remove(this.group);
    disposeSceneGraph(this.group);
    this.group = null;
    this.path = null;
  }
}
