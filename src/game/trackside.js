// The photographers at the corners of the routes.
//
// One of them stands off the road at the finish corner of every route, turned
// back up it, so a race won there is shot from the pavement as the car comes
// into the line. Only a won race is shot, and a shot on the same route is kept
// every time it is won, like any other in the album.

import * as THREE from 'three';
import { ROUTES } from './city.js';
import { disposeSceneGraph } from '../scene.js';

// How far back from the line and off the road he stands, how high his eye is,
// and how far in front of his face the lens sits.
const BACK = 5;
const SIDE = 4.2;
const EYE_HEIGHT = 1.5;
const LENS = 0.55;

// How long his flash is up after a win, in seconds.
const FLASH = 0.45;

const COAT = 0x2b1a3a;
const SKIN = 0x7a4a2e;
const CAMERA = 0x14121b;
const LAMP_OFF = 0x3a3348;
const LAMP_ON = 0xfff4d6;

export class Trackside {
  constructor({ scene }) {
    this.scene = scene;
    this.spots = new Map();

    for (const [id, route] of Object.entries(ROUTES)) {
      if (!route || !Array.isArray(route.points) || route.points.length < 3) continue;

      const points = route.points;
      const line = points[0];
      const back = points[points.length - 1];

      // The way the car comes into the line, the pavement to the right of it,
      // and the turn he stands at to face back up the road.
      const heading = Math.atan2(line[0] - back[0], line[1] - back[1]);
      const facing = heading + Math.PI;
      const x = line[0] - Math.sin(heading) * BACK + Math.cos(heading) * SIDE;
      const z = line[1] - Math.cos(heading) * BACK - Math.sin(heading) * SIDE;

      const group = new THREE.Group();
      group.position.set(x, 0, z);
      group.rotation.y = facing;

      const coat = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.24, 1.1, 8),
        new THREE.MeshStandardMaterial({ color: COAT, roughness: 0.9 })
      );
      coat.position.y = 0.9;
      group.add(coat);

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 10, 8),
        new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.8 })
      );
      head.position.y = 1.58;
      group.add(head);

      const camera = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.18, 0.14),
        new THREE.MeshStandardMaterial({ color: CAMERA, roughness: 0.5 })
      );
      camera.position.set(0, 1.55, 0.2);
      group.add(camera);

      // The lamp on the camera, lit for a moment with every shot he takes.
      const lampMaterial = new THREE.MeshBasicMaterial({ color: LAMP_OFF });
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.06), lampMaterial);
      lamp.position.set(0.1, 1.66, 0.2);
      group.add(lamp);

      this.scene.add(group);

      const eye = new THREE.Vector3(
        x + Math.sin(facing) * LENS,
        EYE_HEIGHT,
        z + Math.cos(facing) * LENS
      );

      this.spots.set(id, { group, lampMaterial, eye, timer: 0 });
    }
  }

  /// A race has been won on a route: the photographer stood at its finish
  /// corner puts his flash up. Returns whether there was one there to shoot it.
  flash(routeId) {
    const spot = this.spots.get(routeId);
    if (!spot) return false;

    spot.timer = FLASH;
    spot.lampMaterial.color.setHex(LAMP_ON);
    return true;
  }

  /// The camera is put in the photographer's eye on a route for the shot of the
  /// car that has come into the line. Returns whether he was there to take it.
  place(camera, routeId, car) {
    const spot = this.spots.get(routeId);
    if (!spot) return false;

    camera.position.copy(spot.eye);
    camera.lookAt(car.position.x, 0.85, car.position.z);
    return true;
  }

  update(dt) {
    for (const spot of this.spots.values()) {
      if (spot.timer <= 0) continue;

      spot.timer = Math.max(0, spot.timer - dt);
      if (spot.timer > 0) continue;

      spot.lampMaterial.color.setHex(LAMP_OFF);
    }
  }

  dispose() {
    for (const spot of this.spots.values()) {
      this.scene.remove(spot.group);
      disposeSceneGraph(spot.group);
    }

    this.spots.clear();
  }
}
