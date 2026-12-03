// The drift lot behind the harbor.
//
// A walled square of tarmac with one way in and a board that carries the best
// run ever scored on it. A run starts when the car is marked in and scores
// every slide on how sideways it is, how fast it is, and how close it is to the
// walls — so one perfect line round the edge of the lot pays more than a long
// lazy one in the middle.
//
// The box painted in the lot holds the burnout competition, once a night: the car
// is held still in the box with the throttle in, and the crowd scores it on how
// hard and how long the smoke runs off the tyres. A run that stops early or
// boils the tyres is marked down, and the best of them goes up on the board.

import * as THREE from 'three';
import { DRIFT_LOT } from './city.js';

const HALF = 19;
const ENTRY = 4;
const WALL = 1.2;

const CASH_PER_POINT = 2;

// The box the burnout is made in, on the way in at the front of the lot.
const BOX = { x: DRIFT_LOT.x + 11, z: DRIFT_LOT.z - 11, width: 7.4, depth: 7.4 };

// How hard the throttle has to be in and how still the car held for the tyres to
// be lit up, and how short a run is marked down for stopping early.
const BURN_THROTTLE = 0.55;
const BURN_STILL = 2;
const BURN_LONG = 2.4;

// How quickly the tyres heat through a burnout, how much a point of it is worth
// when it is paid out, and how many puffs the cloud off the tyres is made of.
const BURN_HEAT = 0.28;
const BURN_CASH = 0.45;
const PUFFS = 15;

// The hop-off in the box, of a night: how still the car is held and how hard the
// brake is pumped for the front end to come up, how high a pump lifts it and how
// fast it settles back down, and what a point of the crowd's score is worth.
const HOP_STILL = 2;
const HOP_LIFT = 0.42;
const HOP_FALL = 0.9;
const HOP_CASH = 0.5;

function lotTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#171320';
  ctx.fillRect(0, 0, 512, 512);

  // The paint around the edge of the lot.
  ctx.strokeStyle = 'rgba(255, 194, 61, 0.85)';
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 24, 464, 464);

  // The target in the middle.
  ctx.strokeStyle = 'rgba(255, 138, 61, 0.75)';
  ctx.lineWidth = 6;
  for (const radius of [60, 120]) {
    ctx.beginPath();
    ctx.arc(256, 256, radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Skid marks left by every run before this one.
  ctx.strokeStyle = 'rgba(235, 235, 240, 0.08)';
  ctx.lineWidth = 14;
  for (let i = 0; i < 9; i += 1) {
    ctx.beginPath();
    ctx.arc(
      256 + (Math.random() - 0.5) * 140,
      256 + (Math.random() - 0.5) * 140,
      50 + Math.random() * 120,
      Math.random() * 6,
      Math.random() * 4 + 1
    );
    ctx.stroke();
  }

  // The way in, marked at the harbor end of the lot.
  ctx.fillStyle = '#ffd479';
  ctx.fillRect(216, 8, 10, 26);
  ctx.fillRect(286, 8, 10, 26);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/// The box the burnout is made in, painted out on the tarmac with the name on
/// it, so it is seen from the way in.
function boxTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.setLineDash([26, 18]);
  ctx.lineWidth = 11;
  ctx.strokeStyle = 'rgba(255, 138, 61, 0.95)';
  ctx.strokeRect(18, 18, 220, 220);

  ctx.setLineDash([]);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 212, 121, 0.9)';
  ctx.font = 'bold 32px -apple-system, system-ui, sans-serif';
  ctx.fillText('BURNOUT', 128, 122);

  ctx.font = 'bold 21px -apple-system, system-ui, sans-serif';
  ctx.fillText('ONCE A NIGHT', 128, 156);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class DriftLot {
  constructor({
    scene, colliders, getPlayer, best = 0, burnoutBest = 0, hopBest = 0,
    getControl, getNight, onScore, onFinish, onBurnoutScore, onBurnout, onHop
  }) {
    this.scene = scene;
    this.getPlayer = getPlayer;
    this.getControl = getControl;
    this.getNight = getNight;
    this.onScore = onScore;
    this.onFinish = onFinish;
    this.onBurnoutScore = onBurnoutScore;
    this.onBurnout = onBurnout;
    this.onHop = onHop;

    this.state = 'idle';
    this.score = 0;
    this.quiet = 0;
    this.best = best;
    this.burnoutBest = burnoutBest;
    this.hopBest = hopBest;

    // The burnout in the box: how long it has run for, whether the tyres boiled
    // in it, whether the night's competition has been run, and how big the cloud
    // off the tyres has grown.
    this.burnTime = 0;
    this.boiled = false;
    this.spent = false;
    this.cloud = 0;
    this.puffSpots = [];
    this.puffDummy = new THREE.Object3D();

    // The hop-off in the box: how far the front end is up on the hydraulics, how
    // many pumps are strung together, how many the night has taken, whether the
    // night's competition has been run, what the run has scored, and whether the
    // brake was held the frame before.
    this.hopLevel = 0;
    this.hopChain = 0;
    this.hopPumps = 0;
    this.hopScore = 0;
    this.hopSpent = false;
    this.hopHeld = false;

    this.build(colliders);
  }

  // ---- what is painted behind the harbor ---------------------------------

  build(colliders) {
    const cx = DRIFT_LOT.x;
    const cz = DRIFT_LOT.z;

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(HALF * 2, HALF * 2),
      new THREE.MeshStandardMaterial({ map: lotTexture(), roughness: 0.72, metalness: 0.2 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(cx, 0.04, cz);
    this.scene.add(floor);

    const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x2b2436, roughness: 0.9 });

    const wall = (x, z, w, d) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, WALL, d), wallMaterial);
      mesh.position.set(x, WALL / 2, z);
      this.scene.add(mesh);

      colliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2
      });
    };

    // Three sides closed, and the harbor side split by the way in.
    wall(cx, cz + HALF, HALF * 2, WALL);
    wall(cx - HALF, cz, WALL, HALF * 2);
    wall(cx + HALF, cz, WALL, HALF * 2);

    const side = HALF - ENTRY;
    wall(cx - ENTRY - side / 2, cz - HALF, side, WALL);
    wall(cx + ENTRY + side / 2, cz - HALF, side, WALL);

    this.buildBox();
    this.buildPuffs();

    // The board with the best run on it, facing the way in.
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
    board.position.set(cx, 4.1, cz + HALF - 1);
    board.rotation.y = Math.PI;
    this.scene.add(board);

    const postMaterial = new THREE.MeshStandardMaterial({ color: 0x241f2c, roughness: 0.85 });
    for (const x of [cx - 2.6, cx + 2.6]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4.1, 0.25), postMaterial);
      post.position.set(x, 2.05, cz + HALF - 1.1);
      this.scene.add(post);
    }
  }

  /// The box the burnout is made in, painted out on the tarmac, so a car can be
  /// pulled into it off the way in.
  buildBox() {
    const paint = new THREE.Mesh(
      new THREE.PlaneGeometry(BOX.width, BOX.depth),
      new THREE.MeshBasicMaterial({ map: boxTexture(), transparent: true })
    );
    paint.rotation.x = -Math.PI / 2;
    paint.position.set(BOX.x, 0.055, BOX.z);
    this.scene.add(paint);
  }

  /// The cloud off the tyres: a few puffs that swell out of the box as the
  /// burnout runs, and thin away again once it has stopped.
  buildPuffs() {
    this.puffs = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.5, 7, 5),
      new THREE.MeshBasicMaterial({ color: 0xe7e2ee, transparent: true, opacity: 0 }),
      PUFFS
    );
    this.puffs.visible = false;
    this.scene.add(this.puffs);

    for (let index = 0; index < PUFFS; index += 1) {
      const angle = (index / PUFFS) * Math.PI * 2;

      this.puffSpots.push({
        x: Math.cos(angle) * (0.5 + (index % 3) * 0.3),
        z: Math.sin(angle) * (0.5 + (index % 4) * 0.26),
        y: 0.35 + (index % 5) * 0.18,
        radius: 0.55 + (index % 4) * 0.22
      });
    }
  }

  /// The cloud stands where the rear of the car is, growing with the burnout
  /// and drifting out from under the tyres.
  applyCloud(player) {
    if (!this.puffs || !player) return;

    if (this.cloud <= 0.002) {
      if (this.puffs.visible) this.puffs.visible = false;
      return;
    }

    this.puffs.visible = true;
    this.puffs.material.opacity = 0.1 + this.cloud * 0.5;

    const sin = Math.sin(player.heading);
    const cos = Math.cos(player.heading);
    const rearX = player.position.x - sin * 1.25;
    const rearZ = player.position.z - cos * 1.25;
    const drift = 0.5 + this.cloud * 2.2;

    for (let index = 0; index < PUFFS; index += 1) {
      const puff = this.puffSpots[index];

      this.puffDummy.position.set(
        rearX + puff.x * drift,
        puff.y + this.cloud * (0.8 + (index % 3) * 0.45),
        rearZ + puff.z * drift
      );
      this.puffDummy.scale.setScalar(Math.max(0.001, this.cloud * puff.radius));
      this.puffDummy.rotation.set(0, 0, 0);
      this.puffDummy.updateMatrix();
      this.puffs.setMatrixAt(index, this.puffDummy.matrix);
    }

    this.puffs.instanceMatrix.needsUpdate = true;
  }

  drawBoard() {
    const ctx = this.boardCanvas.getContext('2d');
    ctx.fillStyle = '#120c1c';
    ctx.fillRect(0, 0, 512, 192);

    ctx.strokeStyle = 'rgba(255, 194, 61, 0.8)';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 172);

    // The three of them side by side: the drift run, the burnout and the hop.
    ctx.strokeStyle = 'rgba(255, 194, 61, 0.25)';
    ctx.lineWidth = 2;
    for (const x of [170, 341]) {
      ctx.beginPath();
      ctx.moveTo(x, 28);
      ctx.lineTo(x, 164);
      ctx.stroke();
    }

    ctx.textAlign = 'center';

    const block = (x, title, value, label) => {
      ctx.fillStyle = '#ffd479';
      ctx.font = 'bold 24px -apple-system, system-ui, sans-serif';
      ctx.fillText(title, x, 46);

      ctx.fillStyle = '#f7f1ff';
      ctx.font = 'bold 48px -apple-system, system-ui, sans-serif';
      ctx.fillText(String(Math.round(value)), x, 106);

      ctx.fillStyle = 'rgba(255, 212, 121, 0.7)';
      ctx.font = 'bold 16px -apple-system, system-ui, sans-serif';
      ctx.fillText(label, x, 146);
    };

    block(85, 'DRIFT LOT', this.best, 'BEST RUN');
    block(256, 'BURNOUT', this.burnoutBest, 'BEST BURNOUT');
    block(427, 'HOP-OFF', this.hopBest, 'BEST HOP');

    this.boardTexture.needsUpdate = true;
  }

  // ---- the run -----------------------------------------------------------

  /// How far the car is from the nearest wall.
  gap(player) {
    const left = player.position.x - (DRIFT_LOT.x - HALF);
    const right = DRIFT_LOT.x + HALF - player.position.x;
    const near = player.position.z - (DRIFT_LOT.z - HALF);
    const far = DRIFT_LOT.z + HALF - player.position.z;

    return Math.max(0, Math.min(left, right, near, far));
  }

  inside(player) {
    return Math.abs(player.position.x - DRIFT_LOT.x) < HALF
      && Math.abs(player.position.z - DRIFT_LOT.z) < HALF;
  }

  /// Whether the car is stood in the box the burnout is made in.
  inBox(player) {
    return Math.abs(player.position.x - BOX.x) < BOX.width / 2
      && Math.abs(player.position.z - BOX.z) < BOX.depth / 2;
  }

  begin() {
    this.state = 'run';
    this.score = 0;
    this.quiet = 0;
    if (this.onScore) this.onScore(0);
  }

  abort() {
    this.state = 'idle';
    this.score = 0;
    this.quiet = 0;
    if (this.onScore) this.onScore(null);
    if (this.onBurnoutScore) this.onBurnoutScore(null);
  }

  finish() {
    const score = Math.round(this.score);
    this.abort();
    if (score <= 0) return;

    let beaten = false;
    if (score > this.best) {
      this.best = score;
      this.drawBoard();
      beaten = true;
    }

    if (this.onFinish) this.onFinish({ score, beaten });
  }

  // ---- the burnout in the box --------------------------------------------

  /// The tyres are lit up in the box: the burnout is scored from here, the tyres
  /// heating through it and the cloud growing off them.
  beginBurnout() {
    this.state = 'burnout';
    this.score = 0;
    this.burnTime = 0;
    this.boiled = false;
    if (this.onBurnoutScore) this.onBurnoutScore(0);
  }

  /// The burnout is over: a run that stopped early or boiled the tyres is marked
  /// down, and the best of them goes up on the board.
  endBurnout() {
    const score = this.score;
    const long = this.burnTime >= BURN_LONG;
    const boiled = this.boiled;

    this.state = 'idle';
    this.score = 0;
    this.burnTime = 0;
    this.boiled = false;
    if (this.onBurnoutScore) this.onBurnoutScore(null);

    // A run that stopped early or boiled the tyres is marked down.
    const marked = Math.round(score * (boiled ? 0.3 : long ? 1 : 0.45));
    if (marked <= 0) return;

    // It is the night's competition, so it is not run again until the next one.
    this.spent = true;

    let beaten = false;
    if (marked > this.burnoutBest) {
      this.burnoutBest = marked;
      this.drawBoard();
      beaten = true;
    }

    if (this.onBurnout) {
      this.onBurnout({ score: marked, beaten, boiled, stopped: !long });
    }
  }

  // ---- the hop-off in the box --------------------------------------------

  /// The hydraulics are pumped in the box of a night: the front end comes up off
  /// the road on every pump of the brake, and the crowd scores it on how high it
  /// hops and how many are strung together. A set of pumps that has already made
  /// a few tonight lifts it lower, and the best hop goes up on the board.
  updateHop(dt, player) {
    const control = this.getControl ? this.getControl() : null;
    const throttle = control ? control.throttle ?? 0 : 0;
    const held = control
      ? (control.brake ?? 0) > 0.25 || !!control.handbrake
      : false;

    // A pump is the brake let in again with the throttle out of it, so the box
    // is not pumping the hydraulics through a burnout.
    const pumping = held && !this.hopHeld && throttle < 0.2;
    this.hopHeld = held;

    // The competition is on once a night: it is offered again once the sky has
    // turned away from the night and come back round to it.
    const night = this.getNight ? !!this.getNight() : true;
    if (!night) this.hopSpent = false;

    const still = Math.abs(player.speed) <= HOP_STILL;
    const ready = night && !this.hopSpent && this.state !== 'burnout'
      && still && this.inBox(player);

    if (ready && pumping) {
      // Every pump the set has made tonight lifts the front end a little lower.
      const tired = Math.min(0.6, this.hopPumps * 0.04);
      const lift = HOP_LIFT * (1 - tired);

      this.hopLevel = Math.min(1, this.hopLevel + lift);
      this.hopChain = this.hopLevel > 0.06 ? this.hopChain + 1 : 1;
      this.hopPumps += 1;

      // The crowd scores it on how high it hops and how many are strung.
      this.hopScore += (5 + 32 * this.hopLevel) * (1 + this.hopChain * 0.22);
    }

    // The front end settles back down once the pumps are let off.
    if (this.hopLevel > 0) {
      this.hopLevel = Math.max(0, this.hopLevel - dt * HOP_FALL);
    }

    // The string of them is done with once the front end is back on the road, or
    // the car is let go or taken out of the box.
    if (this.hopChain > 0) {
      const letGo = !this.inBox(player) || Math.abs(player.speed) > HOP_STILL;
      if (this.hopLevel <= 0 || letGo) this.settleHop();
    }

    player.setHop(this.hopLevel);
  }

  /// The string of pumps is over: what it scored is paid a small purse, and the
  /// best of them is kept on the lot's board. It is on once a night.
  settleHop() {
    const score = Math.round(this.hopScore);

    this.hopChain = 0;
    this.hopScore = 0;
    this.hopLevel = 0;
    if (score <= 0) return;

    this.hopSpent = true;

    let beaten = false;
    if (score > this.hopBest) {
      this.hopBest = score;
      this.drawBoard();
      beaten = true;
    }

    if (this.onHop) this.onHop({ score, beaten });
  }

  /// The burnout in the box: the car is held still with the throttle in and the
  /// tyres are lit up, the crowd scoring it on how hard and how long the smoke
  /// runs. It is on once a night, and once it has been run it is not offered
  /// again until the next one.
  updateBurnout(dt, player) {
    const control = this.getControl ? this.getControl() : null;
    const throttle = control ? control.throttle ?? 0 : 0;
    const held = control
      ? (control.brake ?? 0) > 0.25 || !!control.handbrake
      : false;

    if (this.state === 'burnout') {
      this.burnTime += dt;

      // The tyres heat through it, and the cloud grows with them.
      player.tyresHeat = Math.min(1, player.tyresHeat + dt * BURN_HEAT);
      this.cloud = Math.min(1, this.cloud + dt * 0.8);

      // The crowd scores it on how hard and how long the smoke runs.
      this.score += dt * (30 + 70 * throttle);
      if (this.onBurnoutScore) this.onBurnoutScore(Math.round(this.score));

      // Boiled tyres, a throttle lifted, a car let go or a box left all end it.
      if (player.tyresHeat >= 0.999) {
        this.boiled = true;
        this.endBurnout();
      } else if (throttle < 0.2 || !held || !this.inBox(player)
          || Math.abs(player.speed) > 3) {
        this.endBurnout();
      }
      return;
    }

    // The competition is on once a night: it is not offered again until the sky
    // has turned away from the night and come back round to it.
    const night = this.getNight ? !!this.getNight() : true;
    if (!night) {
      this.spent = false;
      return;
    }

    if (this.spent || !this.inBox(player)) return;
    if (Math.abs(player.speed) > BURN_STILL || throttle <= BURN_THROTTLE) return;
    if (!held) return;

    this.beginBurnout();
  }

  update(dt, roaming) {
    const player = this.getPlayer();

    // The cloud off the tyres thins away once the burnout has stopped.
    if (this.state !== 'burnout') {
      this.cloud = Math.max(0, this.cloud - dt * 0.9);
    }
    this.applyCloud(player);

    if (!roaming) {
      if (this.state !== 'idle') this.abort();

      // The hydraulics are let off with the lot left behind.
      this.hopLevel = 0;
      this.hopChain = 0;
      this.hopScore = 0;
      player.setHop(0);
      return;
    }

    // The burnout in the box, and the hop-off pumped in it, with the run round
    // the lot.
    this.updateBurnout(dt, player);
    this.updateHop(dt, player);
    if (this.state === 'burnout') return;

    if (this.state === 'idle') {
      if (this.inside(player) && Math.abs(player.speed) > 3) this.begin();
      return;
    }

    if (!this.inside(player)) {
      this.finish();
      return;
    }

    const speed = Math.abs(player.speed);
    const lateral = Math.abs(player.lateral);

    if (speed > 8 && lateral > 4) {
      this.quiet = 0;

      const angle = Math.min(1, lateral / Math.max(1, speed));
      const pace = Math.min(1, speed / 35);
      const close = Math.max(0, Math.min(1, 1 - this.gap(player) / 12));

      this.score += dt * (24 + angle * 70) * pace * (1 + close * 1.2);
      if (this.onScore) this.onScore(Math.round(this.score));
      return;
    }

    this.quiet += dt;
    if (this.quiet > 0.8) this.finish();
  }

  /// What a run scored is worth at the end of it.
  payout(score) {
    return Math.round(score * CASH_PER_POINT);
  }

  /// What a burnout is worth at the end of it: a small purse for the crowd's
  /// score, less than a good run round the lot pays.
  burnoutPayout(score) {
    return Math.round(score * BURN_CASH);
  }

  /// What a string of hops is worth at the end of it: a small purse for the
  /// crowd's score, less than a good run round the lot pays.
  hopPayout(score) {
    return Math.round(score * HOP_CASH);
  }

  /// The best burnout ever made on the lot is put up on the board.
  setBurnoutBest(value) {
    this.burnoutBest = Math.max(this.burnoutBest, Math.round(value));
    this.drawBoard();
  }
}
