// What comes off the cars, carried down the street by the wind.
//
// The thin grey smoke off a wrecked car's hood and the dust off sliding tyres
// are both left in the street: the wind takes them down it and they thin out as
// they go, a car driven through them scatters them, and on a still night the
// smoke only stands where it came off.

import * as THREE from 'three';
import { disposeSceneGraph } from '../scene.js';

// How many puffs of each can be in the street at once.
const SMOKE = 20;
const DUST = 16;

// How long a puff lasts, how big it grows, how fast the wind takes it down the
// street and how fast it rises as it goes.
const LIFE = 3.4;
const GROW = 2.2;
const DRIFT = 2.8;
const LIFT = 0.75;

// How often a puff comes off the hood and off the tyres, how hard a car driven
// through one throws it, and how close it has to be to be scattered.
const SMOKE_EVERY = 0.24;
const DUST_EVERY = 0.1;
const SCATTER = 3.4;
const REACH = 2.8;

export class Plume {
  constructor({ scene, getPlayer }) {
    this.scene = scene;
    this.getPlayer = getPlayer;

    this.smokeTimer = 0;
    this.dustTimer = 0;

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.puffs = [];
    this.build();
  }

  build() {
    const geometry = new THREE.IcosahedronGeometry(0.5, 0);

    const kinds = [
      { kind: 'smoke', count: SMOKE, colour: 0x9a97a6, size: 1 },
      { kind: 'dust', count: DUST, colour: 0x9a8d80, size: 0.8 }
    ];

    for (const spec of kinds) {
      for (let i = 0; i < spec.count; i += 1) {
        // Its own material, so one puff thins out without taking the rest of
        // them with it.
        const material = new THREE.MeshBasicMaterial({
          color: spec.colour, transparent: true, opacity: 0, depthWrite: false
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.visible = false;
        this.group.add(mesh);

        this.puffs.push({
          kind: spec.kind,
          size: spec.size,
          mesh,
          material,
          age: 0,
          life: 0,
          thin: 1,
          scattered: false,
          vx: 0,
          vz: 0,
          vy: 0
        });
      }
    }
  }

  /// A puff is put into the street: off the car's hood, or off one of its
  /// tyres as it is slid.
  emit(kind, x, y, z, size = 1) {
    const puff = this.puffs.find((slot) => slot.kind === kind && slot.life <= 0);
    if (!puff) return;

    puff.life = LIFE;
    puff.age = 0;
    puff.thin = 1;
    puff.scattered = false;

    puff.mesh.visible = true;
    puff.mesh.position.set(x, y, z);
    puff.mesh.scale.setScalar(puff.size * size * 0.6);
    puff.material.opacity = 0;

    puff.vx = (Math.random() - 0.5) * 1.2;
    puff.vz = (Math.random() - 0.5) * 1.2;
    puff.vy = LIFT + Math.random() * 0.4;
  }

  /// A point of the car, put into the street: the hood, or a rear wheel.
  place(player, x, z) {
    const sin = Math.sin(player.heading);
    const cos = Math.cos(player.heading);

    return {
      x: player.position.x + x * cos + z * sin,
      z: player.position.z - x * sin + z * cos
    };
  }

  update(dt, wind, active) {
    // A card up freezes what is in the street, with the city around it.
    if (!active) return;

    const player = this.getPlayer();

    for (const puff of this.puffs) {
      if (puff.life <= 0) continue;

      puff.age += dt;
      puff.life -= dt;

      if (puff.life <= 0) {
        puff.life = 0;
        puff.mesh.visible = false;
        continue;
      }

      // The wind takes it down the street, and it rises as it goes.
      const sin = wind ? Math.sin(wind.direction) : 0;
      const cos = wind ? Math.cos(wind.direction) : 1;
      const blown = (wind ? wind.strength : 0) * DRIFT * puff.size;

      puff.vx *= Math.max(0, 1 - dt * 1.4);
      puff.vz *= Math.max(0, 1 - dt * 1.4);

      puff.mesh.position.x += (sin * blown + puff.vx) * dt;
      puff.mesh.position.z += (cos * blown + puff.vz) * dt;
      puff.mesh.position.y += puff.vy * dt;

      // A car driven through it throws it off the side of the car and thins it
      // out; its own smoke, left behind it, is never the one it is driven
      // through.
      if (player && puff.age > 0.3 && Math.abs(player.speed) > 4) {
        const dx = puff.mesh.position.x - player.position.x;
        const dz = puff.mesh.position.z - player.position.z;
        const distance = Math.hypot(dx, dz);
        const ahead = dx * Math.sin(player.heading) + dz * Math.cos(player.heading);

        if (distance > 0.01 && distance < REACH && ahead > 0 && !puff.scattered) {
          const push = Math.min(1, Math.abs(player.speed) / 18) * SCATTER;

          puff.scattered = true;
          puff.thin = 0.35;
          puff.vx += (dx / distance) * push;
          puff.vz += (dz / distance) * push;
        }
      }

      // It grows as it is carried, and thins out as it goes.
      const part = 1 - puff.life / LIFE;
      const fade = Math.sin(Math.min(1, part * 1.2) * Math.PI) * puff.thin;

      puff.mesh.scale.setScalar(puff.size * (0.7 + part * GROW));
      puff.material.opacity = Math.min(0.42, (puff.kind === 'smoke' ? 0.34 : 0.26) * fade);
    }

    if (!player) return;

    // The smoke comes off the hood while the panels are bent past half of the
    // way, more of it the worse the car is bent.
    const damage = player.damage ?? 0;
    this.smokeTimer -= dt;

    if (damage > 0.5 && this.smokeTimer <= 0) {
      const level = Math.min(1, (damage - 0.5) / 0.5);
      this.smokeTimer = SMOKE_EVERY / (0.6 + level);

      const hood = this.place(player, (Math.random() - 0.5) * 0.8, player.length * 0.24);
      this.emit('smoke', hood.x, 1, hood.z, 0.8 + level * 0.5);
    }

    // The dust comes off a rear tyre while it is slid.
    const sliding = Math.abs(player.speed) > 6 && Math.abs(player.lateral) > 4;
    this.dustTimer -= dt;

    if (sliding && this.dustTimer <= 0) {
      this.dustTimer = DUST_EVERY;

      const side = Math.random() < 0.5 ? -1 : 1;
      const wheel = this.place(player, side * (player.width / 2 - 0.2), -(player.length / 2 - 0.95));
      this.emit('dust', wheel.x, 0.3, wheel.z, 0.7);
    }
  }

  dispose() {
    this.scene.remove(this.group);
    disposeSceneGraph(this.group);
  }
}
