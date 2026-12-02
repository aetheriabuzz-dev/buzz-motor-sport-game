// The helicopter over a hot chase.
//
// Three bars of heat puts it up above the chase with a searchlight swinging
// over the road. While the light is on the car the cruisers cannot lose it,
// however far behind they are; get the car under cover — into the car park
// behind the shop — and the light breaks for a few seconds. The heat coming
// off sends the helicopter home.

import * as THREE from 'three';
import { disposeSceneGraph } from '../scene.js';
import { CAR_PARK } from './carPark.js';

const HEIGHT = 26;
const BACK = 22;
const SIDE = 6;
const LIGHT_BREAK = 4;

const UP = new THREE.Vector3(0, 1, 0);
const AIM = new THREE.Vector3();

export class Helicopter {
  constructor({ scene, getPlayer, getHeat }) {
    this.scene = scene;
    this.getPlayer = getPlayer;
    this.getHeat = getHeat;

    this.out = false;
    this.lit = false;
    this.time = 0;
    this.breakTimer = 0;

    this.x = 0;
    this.y = HEIGHT;
    this.z = 0;
    this.heading = 0;
    this.lightX = 0;
    this.lightZ = 0;

    this.build();
    this.goHome();
  }

  build() {
    const group = new THREE.Group();

    const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0x1b2030, roughness: 0.55, metalness: 0.45 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x0f131c, roughness: 0.75 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x0a1220, roughness: 0.15, metalness: 0.9 });
    const lamp = new THREE.MeshBasicMaterial({ color: 0xfff0c8 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.8, 4.2), bodyMaterial);
    group.add(body);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(1.2, 12, 10), glass);
    nose.position.set(0, -0.1, 2.1);
    group.add(nose);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 5), bodyMaterial);
    tail.position.set(0, 0.3, -4.2);
    group.add(tail);

    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.2, 0.8), bodyMaterial);
    fin.position.set(0, 0.9, -6.4);
    group.add(fin);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.4, 10), dark);
    hub.position.y = 1.1;
    group.add(hub);

    // The main rotor, and the blur it leaves as it turns.
    this.rotor = new THREE.Group();
    this.rotor.position.y = 1.2;

    for (const angle of [0, Math.PI / 2]) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(9, 0.08, 0.5), dark);
      blade.rotation.y = angle;
      this.rotor.add(blade);
    }
    group.add(this.rotor);

    const blur = new THREE.Mesh(
      new THREE.CircleGeometry(4.6, 20),
      new THREE.MeshBasicMaterial({
        color: 0xdfe6ff, transparent: true, opacity: 0.1,
        side: THREE.DoubleSide, depthWrite: false
      })
    );
    blur.rotation.x = -Math.PI / 2;
    blur.position.y = 1.25;
    group.add(blur);

    // The tail rotor.
    this.tailRotor = new THREE.Group();
    this.tailRotor.position.set(0.35, 0.9, -6.4);
    this.tailRotor.add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.8, 0.24), dark));
    this.tailRotor.add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 1.8), dark));
    group.add(this.tailRotor);

    for (const x of [-1.1, 1.1]) {
      const skid = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 3.6), dark);
      skid.position.set(x, -1.1, 0.2);
      group.add(skid);
    }

    const searchlight = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.4, 10), lamp);
    searchlight.rotation.x = Math.PI / 2;
    searchlight.position.set(0, -0.8, 1.9);
    group.add(searchlight);

    this.group = group;
    this.scene.add(group);

    // The beam and the pool of light on the road live in the world rather than
    // on the helicopter, because they point at the car, not where it is facing.
    this.beam = new THREE.Mesh(
      new THREE.ConeGeometry(7, 1, 18, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfff2c0, transparent: true, opacity: 0.13,
        blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
      })
    );
    this.scene.add(this.beam);

    this.pool = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 16),
      new THREE.MeshBasicMaterial({
        map: poolTexture(), color: 0xffe9a8, transparent: true, opacity: 0.55,
        blending: THREE.AdditiveBlending, depthWrite: false
      })
    );
    this.pool.rotation.x = -Math.PI / 2;
    this.scene.add(this.pool);
  }

  /// True while the car is out of the air under the car park.
  underCover(player) {
    return Math.abs(player.position.x - CAR_PARK.x) < CAR_PARK.width / 2
      && Math.abs(player.position.z - CAR_PARK.z) < CAR_PARK.depth / 2;
  }

  arrive(player) {
    this.out = true;
    this.time = 0;
    this.breakTimer = 0;
    this.lit = true;

    this.x = player.position.x - Math.sin(player.heading) * BACK;
    this.z = player.position.z - Math.cos(player.heading) * BACK;
    this.y = HEIGHT;
    this.heading = player.heading;
    this.lightX = player.position.x;
    this.lightZ = player.position.z;

    this.group.position.set(this.x, this.y, this.z);
    this.group.rotation.y = this.heading;
    this.pool.position.set(this.lightX, 0.09, this.lightZ);

    this.group.visible = true;
    this.pool.visible = true;
    this.beam.visible = true;
    this.placeBeam();
  }

  goHome() {
    this.out = false;
    this.lit = false;
    this.breakTimer = 0;

    this.group.visible = false;
    this.beam.visible = false;
    this.pool.visible = false;
  }

  /// The beam as a cone from the searchlight down to where the light lands.
  placeBeam() {
    const from = this.group.position;
    const dx = from.x - this.lightX;
    const dy = from.y - 0.9;
    const dz = from.z - this.lightZ;

    const length = Math.hypot(dx, dy, dz);
    if (length < 1) return;

    this.beam.position.set(
      (from.x + this.lightX) / 2,
      (from.y - 0.9) / 2,
      (from.z + this.lightZ) / 2
    );
    this.beam.scale.set(1, length, 1);
    this.beam.quaternion.setFromUnitVectors(UP, AIM.set(dx / length, dy / length, dz / length));
  }

  update(dt, roaming) {
    const player = this.getPlayer();

    // Three bars of heat is what puts it up, and the heat coming off is what
    // sends it home.
    if (!roaming || Math.floor(this.getHeat()) < 3) {
      if (this.out) this.goHome();
      return;
    }

    if (!this.out) this.arrive(player);

    this.time += dt;

    // Above and a little behind the car, easing onto it.
    const targetX =
      player.position.x - Math.sin(player.heading) * BACK + Math.cos(player.heading) * SIDE;
    const targetZ =
      player.position.z - Math.cos(player.heading) * BACK - Math.sin(player.heading) * SIDE;

    const fly = Math.min(1, dt * 0.9);
    this.x += (targetX - this.x) * fly;
    this.z += (targetZ - this.z) * fly;
    this.y += (HEIGHT + Math.sin(this.time * 0.9) * 0.6 - this.y) * Math.min(1, dt * 2);

    // Turned on the car it is watching.
    const wanted = Math.atan2(player.position.x - this.x, player.position.z - this.z);
    let difference = wanted - this.heading;
    difference = Math.atan2(Math.sin(difference), Math.cos(difference));
    this.heading += difference * Math.min(1, dt * 1.6);

    this.group.position.set(this.x, this.y, this.z);
    this.group.rotation.y = this.heading;

    this.rotor.rotation.y += dt * 26;
    this.tailRotor.rotation.x += dt * 42;

    // The light swings over the road after the car.
    const swing = Math.min(1, dt * 1.8);
    this.lightX += (player.position.x - this.lightX) * swing;
    this.lightZ += (player.position.z - this.lightZ) * swing;

    // Under the car park the light breaks, and stays broken for a few seconds
    // after the car is out again.
    if (this.underCover(player)) this.breakTimer = LIGHT_BREAK;
    else this.breakTimer = Math.max(0, this.breakTimer - dt);

    this.lit = this.breakTimer <= 0;

    this.pool.position.set(this.lightX, 0.09, this.lightZ);
    this.pool.visible = this.lit;
    this.beam.visible = this.lit;

    if (this.lit) this.placeBeam();
  }

  dispose() {
    for (const object of [this.group, this.beam, this.pool]) {
      this.scene.remove(object);
      disposeSceneGraph(object);
    }
  }
}

/// The pool of light the searchlight lays on the road: a disc that fades out
/// at its edge, so it reads as light without a lamp to pay for.
function poolTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const gradient = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
  gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.35)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
