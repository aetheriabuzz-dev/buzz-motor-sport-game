// The jump over the harbor docks.
//
// A long run-up of tarmac on the west dock, a ramp at the end of it, the harbor
// water past the ramp and the far dock to come down on. Hit it fast and the car
// flies, and where it comes down is what it costs: a clean landing on all four
// wheels at speed pays a bonus and brings the dockside out cheering, a car that
// stops short of the far dock drops in the water and is fished back onto the
// road, and one that only just gets over digs the nose in and bends the panels.
// The longest jump ever landed is kept on a board beside the ramp.

import * as THREE from 'three';
import { disposeSceneGraph } from '../scene.js';

// The docks, west of the last street in the city and clear of every block: the
// run-up, the ramp, the water it has to clear and the far dock.
const RUN = { x: -206, from: -120, to: 4, width: 16 };
const RAMP = { base: 4, length: 9, height: 3.6, width: 16 };
const DOCK = { from: 32, to: 68, width: 16 };
const WATER = { minX: -222, maxX: -190, minZ: 13, maxZ: 32 };

const SLOPE = RAMP.height / RAMP.length;

// How much of its speed a launch throws the car up by, and how quick it has to
// be coming down for the landing to count on all four wheels.
const LIFT = 0.37;
const CLEAN_SPEED = 27;

// What a clean landing pays for every metre of it, and where a car that went in
// the water is put back on the road.
const CASH_PER_METRE = 10;
const FISHED = { x: RUN.x, z: -14, heading: 0 };
const FISH_COOLDOWN = 3;

/// The tarmac of the run-up: kerbs down both sides, dashes up the middle and
/// the chevrons pointing at the ramp at the end of it.
function runUpTexture() {
  const px = 20;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(RUN.width * px);
  canvas.height = Math.round((RUN.to - RUN.from) * px);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#181322';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(255, 194, 61, 0.5)';
  ctx.fillRect(6, 0, 8, canvas.height);
  ctx.fillRect(canvas.width - 14, 0, 8, canvas.height);

  ctx.fillStyle = 'rgba(247, 241, 255, 0.14)';
  for (let y = 0; y < canvas.height; y += 110) {
    ctx.fillRect(canvas.width / 2 - 4, y, 8, 56);
  }

  // The chevrons, pointing down the picture and so up the run at the ramp.
  ctx.strokeStyle = 'rgba(255, 212, 121, 0.4)';
  ctx.lineWidth = 9;
  for (let i = 0; i < 4; i += 1) {
    const y = canvas.height - 180 - i * 150;
    ctx.beginPath();
    ctx.moveTo(38, y);
    ctx.lineTo(canvas.width / 2, y + 74);
    ctx.lineTo(canvas.width - 38, y);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/// The far dock: where the landing is, and a tick across it every ten metres
/// so the length of a jump can be read off the ground.
function dockTexture() {
  const px = 22;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(DOCK.width * px);
  canvas.height = Math.round((DOCK.to - DOCK.from) * px);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#181322';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(255, 194, 61, 0.5)';
  ctx.fillRect(6, 0, 8, canvas.height);
  ctx.fillRect(canvas.width - 14, 0, 8, canvas.height);

  // The landing mark, across the near end of the dock.
  ctx.fillStyle = 'rgba(247, 241, 255, 0.42)';
  ctx.fillRect(0, 20, canvas.width, 24);

  for (let metres = 10; metres < DOCK.to - DOCK.from; metres += 10) {
    const y = metres * px;
    ctx.fillStyle = 'rgba(247, 241, 255, 0.2)';
    ctx.fillRect(14, y, 34, 6);
    ctx.fillRect(canvas.width - 48, y, 34, 6);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function waterTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0c1726';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(120, 190, 220, 0.13)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 24; i += 1) {
    const y = Math.random() * 256;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(70, y + 6, 150, y - 6, 256, y);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/// A wedge: the ramp itself, flat on the ground at the back and standing at its
/// full height at the lip, with the surface between them to climb.
function wedgeGeometry(width, length, height) {
  const w = width / 2;
  const positions = [
    // The surface the car climbs.
    -w, 0, 0, -w, height, length, w, height, length,
    -w, 0, 0, w, height, length, w, 0, 0,
    // The back of it, standing straight at the lip.
    -w, 0, length, w, 0, length, w, height, length,
    -w, 0, length, w, height, length, -w, height, length,
    // The floor it sits on, and the two sides.
    -w, 0, 0, w, 0, length, -w, 0, length,
    -w, 0, 0, w, 0, 0, w, 0, length,
    -w, 0, 0, -w, 0, length, -w, height, length,
    w, 0, 0, w, height, length, w, 0, length
  ];

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export class JumpRamp {
  constructor({ scene, getPlayer, best = 0, onLand, onFished }) {
    this.scene = scene;
    this.getPlayer = getPlayer;
    this.onLand = onLand;
    this.onFished = onFished;

    this.phase = 'idle';
    this.lastY = 0;
    this.airTime = 0;
    this.cooldown = 0;
    this.best = best;

    this.build();
  }

  // ---- what stands on the docks ------------------------------------------

  build() {
    const group = new THREE.Group();
    this.group = group;
    this.scene.add(group);

    const runUp = new THREE.Mesh(
      new THREE.PlaneGeometry(RUN.width, RUN.to - RUN.from),
      new THREE.MeshStandardMaterial({ map: runUpTexture(), roughness: 0.92, metalness: 0.1 })
    );
    runUp.rotation.x = -Math.PI / 2;
    runUp.position.set(RUN.x, 0.045, (RUN.from + RUN.to) / 2);
    group.add(runUp);

    // The water the car has to clear, and the dock it has to reach.
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(WATER.maxX - WATER.minX, WATER.maxZ - WATER.minZ),
      new THREE.MeshStandardMaterial({
        map: waterTexture(), roughness: 0.18, metalness: 0.7
      })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(
      (WATER.minX + WATER.maxX) / 2,
      0.03,
      (WATER.minZ + WATER.maxZ) / 2
    );
    group.add(water);

    const dock = new THREE.Mesh(
      new THREE.PlaneGeometry(DOCK.width, DOCK.to - DOCK.from),
      new THREE.MeshStandardMaterial({ map: dockTexture(), roughness: 0.92, metalness: 0.1 })
    );
    dock.rotation.x = -Math.PI / 2;
    dock.position.set(RUN.x, 0.045, (DOCK.from + DOCK.to) / 2);
    group.add(dock);

    // The edge of the water, where the dock it is fished out to begins.
    const foam = new THREE.Mesh(
      new THREE.BoxGeometry(WATER.maxX - WATER.minX, 0.12, 0.8),
      new THREE.MeshBasicMaterial({ color: 0x9fc4d8, transparent: true, opacity: 0.5 })
    );
    foam.position.set((WATER.minX + WATER.maxX) / 2, 0.06, WATER.maxZ);
    group.add(foam);

    // The ramp itself.
    const ramp = new THREE.Mesh(
      wedgeGeometry(RAMP.width, RAMP.length, RAMP.height),
      new THREE.MeshStandardMaterial({
        color: 0x2b2338, roughness: 0.85, metalness: 0.25, flatShading: true
      })
    );
    ramp.position.set(RUN.x, 0, RAMP.base);
    group.add(ramp);

    // The surface of it, painted with chevrons up to the lip.
    const surfaceLength = Math.hypot(RAMP.length, RAMP.height);
    const surface = new THREE.Mesh(
      new THREE.PlaneGeometry(RAMP.width - 0.6, surfaceLength),
      new THREE.MeshStandardMaterial({
        map: chevronTexture(), roughness: 0.8, metalness: 0.2
      })
    );
    surface.rotation.x = -Math.PI / 2 - Math.atan(SLOPE);
    surface.position.set(
      RUN.x,
      RAMP.height / 2 + 0.03,
      RAMP.base + RAMP.length / 2
    );
    group.add(surface);

    // A bright edge across the lip, and a lamp on each corner of it.
    const lip = new THREE.Mesh(
      new THREE.BoxGeometry(RAMP.width, 0.24, 0.4),
      new THREE.MeshBasicMaterial({ color: 0xffc23d })
    );
    lip.position.set(RUN.x, RAMP.height + 0.02, RAMP.base + RAMP.length);
    group.add(lip);

    const postMaterial = new THREE.MeshStandardMaterial({ color: 0x241f2c, roughness: 0.85 });
    const lampMaterial = new THREE.MeshBasicMaterial({ color: 0xffb03d });

    for (const side of [-1, 1]) {
      const x = RUN.x + side * (RAMP.width / 2 - 0.5);

      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.4, 0.22), postMaterial);
      post.position.set(x, 2.2, RAMP.base + RAMP.length + 0.2);
      group.add(post);

      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.42), lampMaterial);
      lamp.position.set(x, 4.5, RAMP.base + RAMP.length + 0.2);
      group.add(lamp);
    }

    // The dockside, come out to watch: a row of cars with their lights on,
    // turned in at the dock the car has to reach.
    const bodyGeometry = new THREE.BoxGeometry(1.9, 0.62, 4.2);
    const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0x1b1622, roughness: 0.85 });
    const beamMaterial = new THREE.MeshBasicMaterial({ color: 0xfff0c8 });

    for (let i = 0; i < 4; i += 1) {
      const side = i % 2 === 0 ? 1 : -1;
      const car = new THREE.Group();
      car.position.set(
        RUN.x + side * (DOCK.width / 2 + 4),
        0,
        DOCK.from + 8 + Math.floor(i / 2) * 22
      );
      car.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;

      const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
      body.position.y = 0.62;
      car.add(body);

      for (const x of [-0.6, 0.6]) {
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.18, 0.1), beamMaterial);
        lamp.position.set(x, 0.72, 2.15);
        car.add(lamp);
      }

      group.add(car);
    }

    // The board with the longest jump ever landed on the board beside the
    // ramp, turned back down the run so it is read on the way in.
    this.boardCanvas = document.createElement('canvas');
    this.boardCanvas.width = 512;
    this.boardCanvas.height = 192;
    this.boardTexture = new THREE.CanvasTexture(this.boardCanvas);
    this.boardTexture.colorSpace = THREE.SRGBColorSpace;
    this.drawBoard();

    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(7, 2.6),
      new THREE.MeshBasicMaterial({ map: this.boardTexture })
    );
    board.position.set(RUN.x + 12, 4.1, RAMP.base - 10);
    board.rotation.y = Math.PI;
    group.add(board);

    for (const x of [RUN.x + 12 - 2.6, RUN.x + 12 + 2.6]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4.1, 0.25), postMaterial);
      post.position.set(x, 2.05, RAMP.base - 10.2);
      group.add(post);
    }
  }

  drawBoard() {
    const ctx = this.boardCanvas.getContext('2d');
    ctx.fillStyle = '#120c1c';
    ctx.fillRect(0, 0, 512, 192);

    ctx.strokeStyle = 'rgba(255, 194, 61, 0.8)';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 172);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd479';
    ctx.font = 'bold 30px -apple-system, system-ui, sans-serif';
    ctx.fillText('HARBOR JUMP', 256, 56);

    ctx.fillStyle = '#f7f1ff';
    ctx.font = 'bold 54px -apple-system, system-ui, sans-serif';
    ctx.fillText(this.best > 0 ? `${Math.round(this.best)} m` : '—', 256, 122);

    ctx.fillStyle = 'rgba(255, 212, 121, 0.7)';
    ctx.font = 'bold 20px -apple-system, system-ui, sans-serif';
    ctx.fillText('BEST JUMPED', 256, 166);

    this.boardTexture.needsUpdate = true;
  }

  /// What a clean landing is worth: the further it went, the more the dockside
  /// pays for it.
  payout(metres) {
    return Math.round((Math.max(0, metres) * CASH_PER_METRE) / 10) * 10;
  }

  // ---- the jump ----------------------------------------------------------

  /// It comes down: on the dock in one piece, on the nose, or in the water.
  land(player) {
    this.phase = 'idle';
    this.lastY = 0;

    const z = player.position.z;
    const speed = Math.abs(player.speed);

    player.position.y = 0;
    player.vy = 0;

    // Short of the far dock it went in the harbor, and is fished back out.
    if (z < WATER.maxZ) {
      this.cooldown = FISH_COOLDOWN;
      player.reset(FISHED.x, FISHED.z, FISHED.heading);
      if (this.onFished) this.onFished();
      return;
    }

    const metres = Math.max(0, Math.round(z - (RAMP.base + RAMP.length)));

    let beaten = false;
    if (metres > this.best) {
      this.best = metres;
      this.drawBoard();
      beaten = true;
    }

    this.cooldown = 1.5;

    if (this.onLand) this.onLand({ metres, clean: speed >= CLEAN_SPEED, beaten });
  }

  update(dt, roaming) {
    const player = this.getPlayer();

    if (!roaming) {
      if (this.phase !== 'idle') {
        this.phase = 'idle';
        player.position.y = 0;
        player.vy = 0;
      }
      return;
    }

    if (this.cooldown > 0) this.cooldown -= dt;

    const x = player.position.x;
    const z = player.position.z;
    const over = Math.abs(x - RUN.x) < RAMP.width / 2;
    const speed = Math.abs(player.speed);

    if (this.phase === 'idle') {
      if (!over || this.cooldown > 0) return;
      if (speed < 1.5) return;
      // A little short of the foot of it, so the nose is on the ramp as it
      // starts to climb rather than buried in the back of it.
      if (z < RAMP.base - 2 || z > RAMP.base + RAMP.length) return;

      this.phase = 'climb';
      return;
    }

    if (this.phase === 'climb') {
      // Off the side of it, or rolled back down the run, and it is over.
      if (!over || z < RAMP.base - 3) {
        this.phase = 'idle';
        player.position.y = 0;
        player.vy = 0;
        return;
      }

      if (z < RAMP.base + RAMP.length) {
        const along = z - RAMP.base;
        player.position.y = Math.max(0, along) * SLOPE;
        player.vy = along > 0.3 ? speed * SLOPE : 0;
        player.sync();
        return;
      }

      // Off the lip, thrown at the angle the ramp stands at. A car that came
      // at it slowly is thrown just as far as the angle allows, which is not
      // far enough to clear the water.
      this.phase = 'air';
      this.airTime = 0;
      player.position.y = RAMP.height;
      player.vy = Math.max(1.6, speed * LIFT);
      player.sync();

      this.lastY = player.position.y;
      return;
    }

    // In the air it comes down where it comes down.
    this.airTime += dt;

    const landed = this.lastY > 0.03 && player.position.y <= 0.03;
    this.lastY = player.position.y;

    if (!landed && this.airTime < 6) return;

    this.land(player);
  }

  dispose() {
    this.scene.remove(this.group);
    disposeSceneGraph(this.group);
  }
}

/// The paint up the face of the ramp: chevrons pointing at the lip.
function chevronTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#241d30';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(255, 194, 61, 0.55)';
  ctx.lineWidth = 14;
  for (let i = 0; i < 3; i += 1) {
    const y = 30 + i * 84;
    ctx.beginPath();
    ctx.moveTo(44, y);
    ctx.lineTo(128, y + 56);
    ctx.lineTo(212, y);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
