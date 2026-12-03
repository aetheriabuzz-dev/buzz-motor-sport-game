// The drive-in at the edge of the harbour.
//
// A big lit screen stood at the edge of the harbour with the crowd's cars parked
// nose in before it. Of a night a picture runs on it, its sound coming over the
// car radio and thinning with the distance from the rows. When the picture is over
// the crowd pulls out of the rows, car by car, and runs off down the access road,
// and the screen stays dark until the next night comes round — but once a week a
// double feature runs, a second full-length picture back to back with the first and
// an intermission reel between them for whoever is still parked up in the rows. The
// crowd's cars stay parked through both of them, and a car that drives out of the
// lot in the middle of either is lost for the night. A few dollars at the board
// books the picture for the player alone, the rows left empty for it and nobody to
// pull out when it ends. Under the marquee's card a second lit board reads how
// many of the crowd's cars are stood in the rows and how many minutes are left of
// the film, redrawn as the rows fill and clear and as the picture runs down.

import * as THREE from 'three';
import { buildCar } from './carModel.js';
import { DRIVE_IN } from './city.js';
import { disposeSceneGraph } from '../scene.js';

// How long the picture runs for, and how often a frame of it is drawn.
const PICTURE = 78;
const FRAME = 0.16;

// The screen: its size on the ground, and the size of the picture in pixels.
const SCREEN = { width: 26, height: 13, foot: 4 };
const CANVAS = { width: 512, height: 256 };

// The marquee beside the way in, read from the harbour road: where it stands, how
// big its board is and how high it sits on its posts.
const MARQUEE = {
  x: DRIVE_IN.x + 16,
  z: DRIVE_IN.screen + 4,
  width: 7.6,
  height: 3.4,
  y: 6,
  foot: 4.4
};

// The rows the crowd's cars stand nose in on, and how far apart they stand.
const ROWS = [-38, -28];
const SPACING = 7;

// How far the picture is heard over the car radio.
const SOUND_REACH = 120;

// The crowd's cars, in the order they stand in the rows.
const CROWD = [
  { style: 'lowrider', color: 0x0f7b6c, accent: 0xe6dcbe },
  { style: 'coupe', color: 0x53257d, accent: 0xffc23d },
  { style: 'muscle', color: 0x8f1d1d, accent: 0x14121a },
  { style: 'jdm', color: 0xe8e8ee, accent: 0xd11c2a },
  { style: 'gt', color: 0xff5a1f, accent: 0x14121a },
  { style: 'coupe', color: 0x2b3f8a, accent: 0xffd166 },
  { style: 'lowrider', color: 0x8b1f2f, accent: 0xf2f2f6 },
  { style: 'muscle', color: 0x16121c, accent: 0xffc23d },
  { style: 'jdm', color: 0x3a7a5a, accent: 0xe6dcbe },
  { style: 'gt', color: 0x5c4a8a, accent: 0xf2f2f6 }
];

// The car-hop: how fast they come round the rows, and how long a plate takes to
// come off the tray to the car that ordered it.
const HOP = { speed: 6.5, plate: 5 };

// How the crowd leaves when the picture ends: a moment apart, and how fast they
// run off down the access road.
const LEAVE = { apart: 0.85, speed: 9 };

// What the screen and the marquee burn at when they are lit, so the fog can take
// the brightness out of them without losing the colour they are meant to be.
const SHOWING = new THREE.Color(0xffffff);
const LIT_BOARD = new THREE.Color(0xffffff);
const LIT_BULBS = new THREE.Color(0xffe9b8);

// The late showing, once a week: the dark the screen stands in while the lot
// clears, how long the second feature runs for, and the intermission reel that is
// run before it — a minute of adverts, a cartoon and the marquee's card for the
// next night.
const LATE = { picture: 168 };
const REEL = { adverts: 18, cartoon: 26, card: 14 };

// The round the car-hop skates, bay to bay behind the rows.
const ROUND = [
  { x: DRIVE_IN.x - 12, z: DRIVE_IN.screen + 14 },
  { x: DRIVE_IN.x + 12, z: DRIVE_IN.screen + 14 },
  { x: DRIVE_IN.x + 12, z: DRIVE_IN.screen + 24 },
  { x: DRIVE_IN.x - 12, z: DRIVE_IN.screen + 24 }
];

/// The lot: tarmac with the rows of bays painted across it, the screen at the top.
function lotTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#221d2c';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(240, 230, 200, 0.3)';
  ctx.lineWidth = 3;
  for (let row = 0; row < 2; row += 1) {
    const top = 70 + row * 78;

    ctx.beginPath();
    ctx.moveTo(8, top);
    ctx.lineTo(248, top);
    ctx.stroke();

    for (let i = 0; i <= 5; i += 1) {
      const x = 8 + i * 48;
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, top + 62);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/// The car-hop: a figure on skates with the tray out in front and a plate on it.
function buildHop() {
  const group = new THREE.Group();
  const cube = new THREE.BoxGeometry(1, 1, 1);

  const dress = new THREE.MeshStandardMaterial({ color: 0xe6e0f2, roughness: 0.72 });
  const apron = new THREE.MeshStandardMaterial({ color: 0x8f1d2f, roughness: 0.8 });
  const skin = new THREE.MeshStandardMaterial({ color: 0x6b4a3a, roughness: 0.8 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xc9ccd6, roughness: 0.4, metalness: 0.55 });

  const legs = new THREE.Mesh(cube, apron);
  legs.scale.set(0.56, 0.82, 0.4);
  legs.position.y = 0.62;
  group.add(legs);

  const torso = new THREE.Mesh(cube, dress);
  torso.scale.set(0.62, 0.66, 0.4);
  torso.position.y = 1.32;
  group.add(torso);

  for (const x of [-0.4, 0.4]) {
    const arm = new THREE.Mesh(cube, dress);
    arm.scale.set(0.18, 0.56, 0.22);
    arm.position.set(x, 1.28, 0.12);
    arm.rotation.x = -0.5;
    group.add(arm);
  }

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), skin);
  head.position.y = 1.86;
  group.add(head);

  const cap = new THREE.Mesh(cube, apron);
  cap.scale.set(0.3, 0.1, 0.3);
  cap.position.y = 2.02;
  group.add(cap);

  // The skates under them, and the tray held out in front.
  for (const x of [-0.18, 0.18]) {
    const skate = new THREE.Mesh(cube, steel);
    skate.scale.set(0.16, 0.1, 0.42);
    skate.position.set(x, 0.16, 0.05);
    group.add(skate);
  }

  const tray = new THREE.Mesh(cube, steel);
  tray.scale.set(0.9, 0.06, 0.6);
  tray.position.set(0, 1.24, 0.56);
  group.add(tray);

  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 10), dress);
  plate.position.set(0, 1.3, 0.56);
  group.add(plate);

  return group;
}

/// The marquee: tonight's picture and the hour it starts, lit on its board.
function marqueeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 224;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1a0f22';
  ctx.fillRect(0, 0, 512, 224);

  ctx.strokeStyle = 'rgba(255, 194, 61, 0.9)';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 208);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = 'rgba(255, 233, 184, 0.8)';
  ctx.font = 'bold 30px -apple-system, system-ui, sans-serif';
  ctx.fillText('THE DRIVE-IN', 256, 52);

  ctx.fillStyle = '#ffd479';
  ctx.font = 'bold 66px -apple-system, system-ui, sans-serif';
  ctx.fillText('NIGHT RUN', 256, 122);

  ctx.fillStyle = '#ff9a3d';
  ctx.font = 'bold 36px -apple-system, system-ui, sans-serif';
  ctx.fillText('STARTS 9 PM', 256, 182);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/// The board under the marquee: how many of the crowd's cars are stood in the rows,
/// and how many minutes are left of the film.
function drawCount(ctx, cars, minutes) {
  ctx.fillStyle = '#141020';
  ctx.fillRect(0, 0, 256, 96);

  ctx.strokeStyle = 'rgba(255, 194, 61, 0.85)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 90);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#ffd479';
  ctx.font = 'bold 30px -apple-system, system-ui, sans-serif';
  ctx.fillText(cars === 1 ? '1 car in the rows' : `${cars} cars in the rows`, 128, 33);

  ctx.fillStyle = 'rgba(255, 233, 184, 0.82)';
  ctx.font = 'bold 26px -apple-system, system-ui, sans-serif';
  ctx.fillText(minutes === 1 ? '1 minute left' : `${minutes} minutes left`, 128, 68);
}

export class DriveIn {
  constructor({ scene, colliders, getPlayer, surface, onEnd, onPlate, lateOpen, onLate, onLost }) {
    this.scene = scene;
    this.colliders = colliders;
    this.getPlayer = getPlayer || (() => null);
    this.surface = surface ?? { lights: false };
    this.onEnd = onEnd;
    this.onPlate = onPlate;
    // The late showing: whether one is left in the week, and what to write down
    // once it has been run.
    this.lateOpen = lateOpen || (() => false);
    this.onLate = onLate;
    // A car that drives out of the lot during either feature of the double feature
    // is lost for the night.
    this.onLost = onLost;

    // The picture is run once a night: dark until the sky turns, and dark again
    // once it has been shown.
    this.state = 'dark';
    this.nightDone = false;
    this.timer = 0;
    this.frameTimer = 0;
    this.watched = 0;

    // The late showing: the intermission reel between the two features of the
    // double feature, the clock on the second one, and whether it has already been
    // run tonight.
    this.intermission = 0;
    this.reelTimer = 0;
    this.lateTimer = 0;
    this.lateDone = false;

    // The car in the lot for the double feature: whether it has been in for either
    // feature, and whether it has driven out of the lot in the middle of one.
    this.arrived = false;
    this.lost = false;

    // The car-hop: a plate ordered off the tray, and one a showing.
    this.served = false;
    this.hopOrder = null;

    // A private showing booked at the board: the picture run for the player alone,
    // with the rows left empty for it. One booking is good for the one showing of
    // the night.
    this.booked = false;

    // The marquee is lit until the night's picture has been shown.
    this.marqueeLit = null;

    this.cars = [];
    this.rowsEmpty = true;

    // The rows in front of the screen: a bay the crew's two cars stand in, nose
    // in with the picture in front of them, when they are called to it of a night.
    this.rows = [-1, 1].map((side) => ({
      x: DRIVE_IN.x + side * 5,
      z: DRIVE_IN.screen + 7,
      heading: Math.PI
    }));

    this.build();

    colliders.push({
      minX: DRIVE_IN.x - SCREEN.width / 2,
      maxX: DRIVE_IN.x + SCREEN.width / 2,
      minZ: DRIVE_IN.screen - 0.9,
      maxZ: DRIVE_IN.screen + 0.9
    });
  }

  build() {
    const lot = new THREE.Mesh(
      new THREE.PlaneGeometry(DRIVE_IN.width, DRIVE_IN.depth),
      new THREE.MeshStandardMaterial({ map: lotTexture(), roughness: 0.88, metalness: 0.12 })
    );
    lot.rotation.x = -Math.PI / 2;
    lot.position.set(DRIVE_IN.x, 0.05, DRIVE_IN.screen + DRIVE_IN.depth / 2);
    this.scene.add(lot);

    // The screen itself, on its legs, with the picture drawn on its face and the
    // boards round it dark.
    this.canvas = document.createElement('canvas');
    this.canvas.width = CANVAS.width;
    this.canvas.height = CANVAS.height;
    this.context = this.canvas.getContext('2d');

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;

    this.screenMaterial = new THREE.MeshBasicMaterial({ map: this.texture });
    this.screenMaterial.color.setHex(0x14101c);

    this.screen = new THREE.Mesh(
      new THREE.PlaneGeometry(SCREEN.width, SCREEN.height),
      this.screenMaterial
    );
    this.screen.position.set(DRIVE_IN.x, SCREEN.foot + SCREEN.height / 2, DRIVE_IN.screen);
    this.scene.add(this.screen);

    const frameMaterial = new THREE.MeshStandardMaterial({
      color: 0x1b1428, roughness: 0.85, metalness: 0.2
    });

    const board = new THREE.Mesh(
      new THREE.BoxGeometry(SCREEN.width + 1.6, SCREEN.height + 1.6, 0.5),
      frameMaterial
    );
    board.position.set(DRIVE_IN.x, SCREEN.foot + SCREEN.height / 2, DRIVE_IN.screen - 0.3);
    this.scene.add(board);

    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.8, SCREEN.foot, 0.8), frameMaterial);
      leg.position.set(DRIVE_IN.x + side * (SCREEN.width / 2 - 2), SCREEN.foot / 2, DRIVE_IN.screen - 0.3);
      this.scene.add(leg);
    }

    // The lamp over the screen, and the posts the speakers stand on.
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(SCREEN.width + 2, 0.24, 0.3),
      new THREE.MeshBasicMaterial({ color: 0xfff0c0 })
    );
    lamp.position.set(DRIVE_IN.x, SCREEN.foot + SCREEN.height + 1, DRIVE_IN.screen - 0.2);
    this.scene.add(lamp);

    const postMaterial = new THREE.MeshStandardMaterial({ color: 0x241c2a, roughness: 0.85 });

    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.2, 0.3), postMaterial);
      post.position.set(
        DRIVE_IN.x + side * (SCREEN.width / 2 - 1),
        1.6,
        DRIVE_IN.screen + 7
      );
      this.scene.add(post);

      const speaker = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.8, 0.7),
        new THREE.MeshStandardMaterial({ color: 0x2c2138, roughness: 0.8 })
      );
      speaker.position.set(post.position.x, 3.4, post.position.z);
      this.scene.add(speaker);
    }

    // The crowd's cars, stood nose in through the rows with their lights off.
    this.cars = CROWD.map((entry, index) => {
      const model = buildCar({ style: entry.style, color: entry.color, accent: entry.accent });
      const row = index % ROWS.length;
      const column = Math.floor(index / ROWS.length);
      const bayX = DRIVE_IN.x + (column - 2) * SPACING;
      const bayZ = DRIVE_IN.screen + 10 + row * 10;

      model.group.position.set(bayX, 0, bayZ);
      model.group.rotation.y = Math.PI;
      model.group.visible = false;

      for (const beam of model.beams) beam.visible = false;

      this.scene.add(model.group);

      return {
        group: model.group,
        beams: model.beams,
        wheels: model.wheels,
        bayX,
        bayZ,
        x: bayX,
        z: bayZ,
        heading: Math.PI,
        spin: 0,
        state: 'parked',
        delay: 0,
        leg: 0,
        // Out of the bay into the lane behind its own row, east along that lane,
        // and out past the marquee towards the harbour road. Each row keeps its
        // own lane so the two never run through one another.
        legs: [
          { x: bayX, z: DRIVE_IN.screen + (row === 0 ? 14 : 26) },
          { x: DRIVE_IN.x + 15, z: DRIVE_IN.screen + (row === 0 ? 14 : 26) },
          { x: DRIVE_IN.x + 15, z: DRIVE_IN.screen - 4 }
        ]
      };
    });

    // The marquee beside the way in, its board turned out to the harbour road so
    // it is read before the car turns in.
    const mx = MARQUEE.x;
    const mz = MARQUEE.z;

    this.marqueeMaterial = new THREE.MeshBasicMaterial({ map: marqueeTexture() });
    this.marqueeMaterial.color.setHex(0x1c1526);

    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(MARQUEE.width, MARQUEE.height),
      this.marqueeMaterial
    );
    face.position.set(mx, MARQUEE.y, mz);
    face.rotation.y = Math.PI;
    this.scene.add(face);

    const back = new THREE.Mesh(
      new THREE.BoxGeometry(MARQUEE.width + 0.8, MARQUEE.height + 0.8, 0.5),
      frameMaterial
    );
    back.position.set(mx, MARQUEE.y, mz + 0.28);
    this.scene.add(back);

    // The posts it stands on, each set down where a car has to go round it.
    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, MARQUEE.foot, 0.4),
        postMaterial
      );
      post.position.set(mx + side * (MARQUEE.width / 2 - 1), MARQUEE.foot / 2, mz + 0.28);
      this.scene.add(post);

      this.colliders.push({
        minX: post.position.x - 0.4,
        maxX: post.position.x + 0.4,
        minZ: post.position.z - 0.4,
        maxZ: post.position.z + 0.4
      });
    }

    // The lamps round the board, going on as one with the dark.
    this.bulbMaterial = new THREE.MeshBasicMaterial({ color: 0x2a2434 });
    const bulbGeometry = new THREE.BoxGeometry(0.22, 0.22, 0.14);
    const halfWidth = MARQUEE.width / 2 + 0.42;
    const halfHeight = MARQUEE.height / 2 + 0.42;
    const spots = [];

    for (let i = 0; i < 6; i += 1) {
      const across = -halfWidth + (i * halfWidth * 2) / 5;
      spots.push([across, halfHeight], [across, -halfHeight]);
    }

    for (let i = 1; i < 3; i += 1) {
      const up = -halfHeight + (i * halfHeight * 2) / 3;
      spots.push([-halfWidth, up], [halfWidth, up]);
    }

    for (const spot of spots) {
      const bulb = new THREE.Mesh(bulbGeometry, this.bulbMaterial);
      bulb.position.set(mx + spot[0], MARQUEE.y + spot[1], mz - 0.08);
      this.scene.add(bulb);
    }

    // The board under it, reading how many of the crowd's cars are stood in the
    // rows and how many minutes are left of the film, lit with the marquee.
    this.countCanvas = document.createElement('canvas');
    this.countCanvas.width = 256;
    this.countCanvas.height = 96;
    this.countContext = this.countCanvas.getContext('2d');
    this.countCars = -1;
    this.countMinutes = -1;

    this.countTexture = new THREE.CanvasTexture(this.countCanvas);
    this.countTexture.colorSpace = THREE.SRGBColorSpace;

    this.countMaterial = new THREE.MeshBasicMaterial({ map: this.countTexture });
    this.countMaterial.color.setHex(0x1c1526);

    drawCount(this.countContext, 0, 0);

    const countFace = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 1.65),
      this.countMaterial
    );
    countFace.position.set(mx, MARQUEE.y - MARQUEE.height / 2 - 0.95, mz);
    countFace.rotation.y = Math.PI;
    this.scene.add(countFace);

    const countBack = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 2.05, 0.4),
      frameMaterial
    );
    countBack.position.set(mx, MARQUEE.y - MARQUEE.height / 2 - 0.95, mz + 0.26);
    this.scene.add(countBack);

    // The car-hop, out on their skates of a night with the tray out in front.
    const hopGroup = buildHop();
    hopGroup.position.set(ROUND[0].x, 0, ROUND[0].z);
    hopGroup.visible = false;
    this.scene.add(hopGroup);

    this.hop = {
      group: hopGroup,
      x: ROUND[0].x,
      z: ROUND[0].z,
      heading: 0,
      leg: 0,
      stride: 0
    };
  }

  /// Stood in the rows before the screen, close enough to watch the picture.
  inRows(player) {
    if (!player) return false;

    return Math.abs(player.position.x - DRIVE_IN.x) < 17
      && player.position.z > DRIVE_IN.screen + 2
      && player.position.z < DRIVE_IN.screen + 36;
  }

  /// Stood in the rows with the picture up and the car all but stopped: the showing
  /// is being watched from the rows.
  canWatch(player) {
    if (!this.showing) return false;

    return this.inRows(player) && Math.abs(player.speed) < 2;
  }

  /// The picture is up: the rows are full of the crowd watching it, so a tray of
  /// plates run out from the diner has somebody to be sold to.
  get showing() {
    return this.state === 'running' || this.state === 'late';
  }

  /// Anywhere on the drive-in's lot: the rows before the screen, the aisle behind
  /// them and the way out to the harbour road.
  inLot(player) {
    if (!player) return false;

    return Math.abs(player.position.x - DRIVE_IN.x) < DRIVE_IN.width / 2 + 3
      && player.position.z > DRIVE_IN.screen - 2
      && player.position.z < DRIVE_IN.screen + DRIVE_IN.depth + 3;
  }

  /// A car that has driven out of the lot during a picture, or during the second
  /// feature of the double feature, is lost for the night: it is written down the
  /// once, and the picture it left is not counted as watched.
  checkAway(player) {
    if (!player) return;

    if (this.inLot(player)) {
      this.arrived = true;
      return;
    }

    if (!this.arrived || this.lost) return;

    this.lost = true;
    if (this.onLost) this.onLost();
  }

  /// Stood at the board beside the way in, stopped, with the money for a showing.
  atMarquee(player) {
    if (!player) return false;

    return Math.hypot(player.position.x - MARQUEE.x, player.position.z - MARQUEE.z) < 13
      && Math.abs(player.speed) < 1.5;
  }

  /// The cruisers have called the picture off: the screen goes dark where it is, the
  /// crowd starts up and clears out of the rows, and there is no showing for the
  /// rest of the night. Returns false when the night's picture is already over and
  /// there is nothing left to call off.
  callOff() {
    if (this.nightDone) return false;

    this.nightDone = true;
    this.lateDone = true;
    this.served = false;
    this.hopOrder = null;

    this.setDark();
    this.leaveCrowd();

    return true;
  }

  /// A private showing booked at the board: the few dollars put the picture on for
  /// the player alone, the rows left empty for it, no car-hop out and no crowd to
  /// pull out of the lot when it is over. The booking is good for the one showing of
  /// the night; a cruiser with the heat up can still call it off. Returns false when
  /// a showing has already been booked tonight.
  book() {
    if (this.booked) return false;

    this.booked = true;
    this.served = false;
    this.hopOrder = null;

    // A picture already on the screen goes on for the player alone: the crowd pulls
    // out of the rows where they stand and nobody is left to pull out at the end.
    if (this.state !== 'dark') {
      this.leaveCrowd();
      return true;
    }

    // The screen has gone dark: it comes back up on the night's picture, run for the
    // player alone, and nothing follows it.
    this.nightDone = false;
    this.lateDone = true;
    this.start();

    return true;
  }

  /// What is left of what is on the screen, in seconds: the picture while it runs,
  /// the second feature while that runs, and nothing with the screen dark.
  get remaining() {
    if (this.state === 'running') return Math.max(0, PICTURE - this.timer);
    if (this.state === 'late') return Math.max(0, LATE.picture - this.lateTimer);

    return 0;
  }

  /// How loud the picture is heard over the car radio: nothing when it is not
  /// running, and quieter the further the car stands from the screen.
  sound(player) {
    if (!player) return 0;
    if (this.state !== 'running' && this.state !== 'late') return 0;

    const distance = Math.hypot(
      player.position.x - DRIVE_IN.x,
      player.position.z - (DRIVE_IN.screen + 12)
    );

    return Math.max(0, 1 - distance / SOUND_REACH);
  }

  /// How loud the intermission reel's tune comes over the car radio: nothing unless
  /// the reel is running, and quieter the further the car stands from the screen.
  reel(player) {
    if (!player) return 0;
    if (this.state !== 'intermission') return 0;

    const distance = Math.hypot(
      player.position.x - DRIVE_IN.x,
      player.position.z - (DRIVE_IN.screen + 12)
    );

    return Math.max(0, 1 - distance / SOUND_REACH);
  }

  /// Stood in the rows with the picture running: the car-hop can be called over
  /// for a plate, once a showing.
  canOrder(player) {
    if (this.booked) return false;
    if (this.state !== 'running' || this.served || this.hopOrder) return false;
    if (!this.inRows(player)) return false;

    return Math.abs(player.speed) < 1.5;
  }

  /// The plate is ordered: the car-hop turns for the car with it, and it comes off
  /// the tray a moment later.
  order(player) {
    if (this.booked) return false;
    if (this.served || this.hopOrder) return false;

    this.served = true;
    this.hopOrder = {
      at: { x: player.position.x, z: player.position.z },
      timer: HOP.plate
    };

    return true;
  }

  /// The car-hop on their skates: round the rows of a night, or out to the car that
  /// ordered a plate with it on the tray.
  updateHop(dt) {
    const hop = this.hop;

    // No car-hop is out on a night booked for a private showing.
    if (this.state !== 'running' || this.booked) {
      hop.group.visible = false;
      this.hopOrder = null;
      return;
    }

    hop.group.visible = true;

    const goal = this.hopOrder ? this.hopOrder.at : ROUND[hop.leg];
    const dx = goal.x - hop.x;
    const dz = goal.z - hop.z;
    const distance = Math.hypot(dx, dz);

    if (distance > 1.2) {
      const step = Math.min(distance, HOP.speed * dt);
      hop.x += (dx / distance) * step;
      hop.z += (dz / distance) * step;
      hop.heading = Math.atan2(dx, dz);
      hop.stride += dt * 9;
    } else if (!this.hopOrder) {
      hop.leg = (hop.leg + 1) % ROUND.length;
      hop.stride += dt * 2;
    }

    hop.group.position.set(hop.x, Math.abs(Math.sin(hop.stride)) * 0.08, hop.z);
    hop.group.rotation.y = hop.heading;

    if (!this.hopOrder) return;

    this.hopOrder.timer -= dt;
    if (this.hopOrder.timer > 0) return;

    this.hopOrder = null;
    if (this.onPlate) this.onPlate();
  }

  /// The picture starts: the screen comes up, the crowd's cars are in the rows and
  /// the clock on it runs from the front of the film.
  start() {
    this.state = 'running';
    this.timer = 0;
    this.frameTimer = 0;
    this.watched = 0;

    this.screenMaterial.color.setHex(0xffffff);

    // The rows fill up for the night's picture, unless the night has been booked
    // for a private showing and they are left empty.
    this.resetCrowd(!this.booked);

    // A fresh showing: the car-hop is out, and nothing has been ordered off them.
    this.served = false;
    this.hopOrder = null;

    this.drawPicture();
  }

  /// The picture, or the rest of the night after it: the screen goes dark.
  setDark() {
    this.state = 'dark';
    this.screenMaterial.color.setHex(0x14101c);
  }

  /// The crowd's cars: back in their bays for a showing, or cleared out of the lot
  /// altogether, every one with its engine off and its lights out.
  resetCrowd(parked) {
    for (const car of this.cars) {
      // A car already pulling out of the lot is left to finish its run out.
      if (!parked && car.state === 'leaving') continue;

      car.state = parked ? 'parked' : 'gone';
      car.x = car.bayX;
      car.z = car.bayZ;
      car.heading = Math.PI;
      car.spin = 0;
      car.delay = 0;
      car.leg = 0;

      car.group.position.set(car.bayX, 0, car.bayZ);
      car.group.rotation.y = Math.PI;
      car.group.visible = parked;

      for (const wheel of car.wheels) wheel.spin.rotation.x = 0;
      for (const beam of car.beams) beam.visible = false;
    }

    this.rowsEmpty = !parked;
  }

  /// The picture is over: the crowd starts up and pulls out of the rows, one car
  /// after another, their headlights on and the lot left behind them.
  leaveCrowd() {
    if (this.rowsEmpty) return;

    let index = 0;

    for (const car of this.cars) {
      if (car.state === 'gone' || car.state === 'leaving') continue;

      car.state = 'leaving';
      car.leg = 0;
      car.delay = index * LEAVE.apart;
      car.group.visible = true;

      for (const beam of car.beams) beam.visible = true;

      index += 1;
    }
  }

  /// A car leaving the lot: back out of its bay, round into the rear lane and away
  /// down the access road, its wheels turning with the ground it covers.
  updateCrowd(dt) {
    for (const car of this.cars) {
      if (car.state !== 'leaving') continue;

      if (car.delay > 0) {
        car.delay -= dt;
        continue;
      }

      const target = car.legs[car.leg];
      const dx = target.x - car.x;
      const dz = target.z - car.z;
      const distance = Math.hypot(dx, dz);

      if (distance < 0.6) {
        if (car.leg < car.legs.length - 1) {
          car.leg += 1;
          continue;
        }

        car.state = 'gone';
        car.group.visible = false;
        for (const beam of car.beams) beam.visible = false;
        continue;
      }

      const step = Math.min(distance, LEAVE.speed * dt);
      car.x += (dx / distance) * step;
      car.z += (dz / distance) * step;

      // Out of the bay the car is still in reverse, its nose to the screen; in the
      // lane it turns and runs for the way out.
      if (car.leg === 0) {
        car.spin += step / 0.38;
      } else {
        const wanted = Math.atan2(dx, dz);
        let difference = wanted - car.heading;
        difference = Math.atan2(Math.sin(difference), Math.cos(difference));
        car.heading += Math.sign(difference) * Math.min(Math.abs(difference), 3.2 * dt);

        car.spin -= step / 0.38;
      }

      for (const wheel of car.wheels) wheel.spin.rotation.x = car.spin;

      car.group.position.set(car.x, 0, car.z);
      car.group.rotation.y = car.heading;
    }
  }

  /// The marquee: its board lit with tonight's picture and the hour it starts, and
  /// the lamps round it going with the dark. It goes dark once the night's picture
  /// has been shown, and is lit again on the next night.
  applyMarquee(lit) {
    if (lit === this.marqueeLit) return;

    this.marqueeLit = lit;
    this.marqueeMaterial.color.setHex(lit ? 0xffffff : 0x1c1526);
    this.countMaterial.color.setHex(lit ? 0xffffff : 0x1c1526);
    this.bulbMaterial.color.setHex(lit ? 0xffe9b8 : 0x2a2434);
  }

  /// The board under the marquee: how many of the crowd's cars are stood in the rows
  /// and how many minutes are left of the film. It is written again only as one of the
  /// two changes, as the rows fill and clear and as the picture runs down.
  applyCount(cars, minutes) {
    const count = Math.max(0, cars);
    const left = Math.max(0, minutes);

    if (count === this.countCars && left === this.countMinutes) return;

    this.countCars = count;
    this.countMinutes = left;
    drawCount(this.countContext, count, left);
    this.countTexture.needsUpdate = true;
  }

  /// The fog takes the brightness out of what is lit — the picture on the screen
  /// and the board beside the way in — so both glow through it without lighting
  /// the lot. They come back to full with the clear air.
  applyMist() {
    const mist = Math.max(0, Math.min(1, this.surface.mist ?? 0));
    const glow = 1 - mist * 0.5;

    if (this.state === 'running' || this.state === 'late' || this.state === 'intermission') {
      this.screenMaterial.color.copy(SHOWING).multiplyScalar(glow);
    }

    if (!this.marqueeLit) return;

    this.marqueeMaterial.color.copy(LIT_BOARD).multiplyScalar(glow);
    this.bulbMaterial.color.copy(LIT_BULBS).multiplyScalar(glow);
  }

  update(dt, player) {
    const car = player ?? this.getPlayer();

    // The lamps round the marquee come on as the sky darkens and go out with the
    // day, and the board stays lit with the picture — through the intermission reel
    // and the second feature of the double feature — going dark only once both of
    // them are over for the night.
    this.applyMarquee(!!this.surface.lights && !this.nightDone);

    // The board under the marquee: how many of the crowd's cars are stood in the
    // rows, and how many minutes are left of the film.
    const inRows = this.cars.filter((car) => car.state === 'parked').length;
    this.applyCount(inRows, Math.ceil(this.remaining / 60));

    // The fog takes the brightness out of the picture and the board, so they glow
    // through it without lighting the lot.
    this.applyMist();

    // The car-hop comes round the rows with the picture running, and the crowd
    // pulls out of the lot once it is over.
    this.updateHop(dt);
    this.updateCrowd(dt);

    // With the day the picture is done with, the rows empty, and the next night
    // brings it back with a double feature to be had again.
    if (!this.surface.lights) {
      this.nightDone = false;
      this.lateDone = false;
      this.booked = false;
      this.arrived = false;
      this.lost = false;
      if (this.state !== 'dark') this.setDark();
      if (!this.rowsEmpty) this.resetCrowd(false);
      return;
    }

    if (this.nightDone) {
      if (this.state !== 'dark') this.setDark();
      return;
    }

    // The picture is over and the lot is clearing: the screen stands dark for a
    // moment, and then, on the night of the late showing, the intermission reel
    // comes up on it — a minute of adverts, a cartoon and the marquee's card for
    // the next night — so long as a car is still stood in the rows for it.
    if (this.state === 'intermission') {
      this.intermission -= dt;

      this.reelTimer -= dt;
      if (this.reelTimer <= 0) {
        this.reelTimer = FRAME;
        this.drawReel();
      }

      if (!this.inRows(car)) {
        this.nightDone = true;
        this.setDark();
        return;
      }

      if (this.intermission > 0) return;

      this.startLate();
    }

    if (this.state === 'late') {
      this.lateTimer += dt;

      // The second feature of the double feature: a car that drove out of the lot in
      // the middle of it is lost for the night.
      this.checkAway(car);

      this.frameTimer -= dt;
      if (this.frameTimer <= 0) {
        this.frameTimer = FRAME;
        this.drawPicture();
      }

      if (this.lateTimer < LATE.picture) return;

      // The second feature is over: the crowd pulls out and the screen goes dark
      // for good.
      this.nightDone = true;
      this.setDark();
      this.leaveCrowd();
      return;
    }

    if (this.state === 'dark') this.start();

    this.timer += dt;

    this.frameTimer -= dt;
    if (this.frameTimer <= 0) {
      this.frameTimer = FRAME;
      this.drawPicture();
    }

    // A car stood in the rows is watching the film: it is there for the whole of
    // it if it has not pulled out before the end.
    if (this.inRows(car)) this.watched += dt;

    // A car that drives out of the lot in the middle of the picture is lost for the
    // night, and the picture it left is not counted as watched.
    this.checkAway(car);

    if (this.timer < PICTURE) return;

    const watched = this.watched >= PICTURE * 0.9 && !this.lost;

    // Once a week a double feature follows the picture, the intermission reel
    // between the two, and the night is not done with until the second feature has
    // been run. The crowd's cars stay parked in the rows through both of them, and
    // pull out with the crowd when the second one is over.
    const late = !this.lateDone && this.lateOpen();
    this.nightDone = !late;

    if (late) {
      this.startReel();
    } else {
      this.setDark();
      this.leaveCrowd();
    }

    if (this.onEnd) this.onEnd(watched);
  }

  /// The intermission reel, run between the picture and the late showing: the screen
  /// comes up on a minute of adverts, a cartoon and the marquee's card for the next
  /// night, while the crowd stays parked in the rows.
  startReel() {
    this.state = 'intermission';
    this.intermission = REEL.adverts + REEL.cartoon + REEL.card;
    this.reelTimer = 0;

    this.screenMaterial.color.setHex(0xffffff);
    this.drawReel();
  }

  /// A frame of the intermission reel, drawn up on the screen and cut from the
  /// adverts to the cartoon and then to the marquee's card for the next night.
  drawReel() {
    const ctx = this.context;
    const w = CANVAS.width;
    const h = CANVAS.height;

    const total = REEL.adverts + REEL.cartoon + REEL.card;
    const run = total - Math.max(0, this.intermission);

    if (run < REEL.adverts) {
      this.drawAdvert(ctx, w, h, run / REEL.adverts, run);
    } else if (run < REEL.adverts + REEL.cartoon) {
      this.drawCartoon(ctx, w, h, run - REEL.adverts);
    } else {
      this.drawNextNight(ctx, w, h);
    }

    // The print of it: the flicker of the lamp, the lines down the film, and the
    // corners of a big screen falling away.
    ctx.fillStyle = `rgba(255, 240, 200, ${0.04 + Math.random() * 0.03})`;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);

    const vignette = ctx.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, h * 0.78);
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);

    this.texture.needsUpdate = true;
  }

  /// The adverts of the reel: a lit card each with a line across it and the shop it
  /// is for, cut from one to the next as the minute runs.
  drawAdvert(ctx, w, h, progress, run) {
    const adverts = [
      { color: '#3b1250', line: 'BUZZ MOTOR SPORT', under: 'Crenshaw and the harbour' },
      { color: '#0f3f38', line: "BIG MIKE'S", under: 'The diner on Crenshaw' },
      { color: '#4a1712', line: 'THE STRIP', under: 'A quarter mile down Harbor Gateway' },
      { color: '#241d38', line: 'NIGHT MARKET', under: 'Cheap parts, one night a week' }
    ];

    const slot = Math.floor(run / (REEL.adverts / adverts.length)) % adverts.length;
    const advert = adverts[slot];

    ctx.fillStyle = advert.color;
    ctx.fillRect(0, 0, w, h);

    // A band sweeping down the card, to give it a little life.
    ctx.fillStyle = 'rgba(255, 233, 184, 0.16)';
    ctx.fillRect(0, ((progress * 4) % 1) * h, w, 26);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = '#ffd479';
    ctx.font = 'bold 52px -apple-system, system-ui, sans-serif';
    ctx.fillText(advert.line, w / 2, h / 2 - 12);

    ctx.fillStyle = 'rgba(255, 233, 184, 0.75)';
    ctx.font = 'bold 20px -apple-system, system-ui, sans-serif';
    ctx.fillText(advert.under, w / 2, h / 2 + 40);
  }

  /// The cartoon of the reel: a lowrider hopping down a night road with its nose up
  /// on the pumps, and the stars out over it.
  drawCartoon(ctx, w, h, t) {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#101a3a');
    sky.addColorStop(1, '#2a2a52');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // The stars, stood where they always are, and the moon over the road.
    ctx.fillStyle = 'rgba(255, 238, 210, 0.8)';
    for (let i = 0; i < 24; i += 1) {
      ctx.fillRect((i * 97) % w, (i * 41) % Math.floor(h * 0.5), 3, 3);
    }

    ctx.beginPath();
    ctx.arc(w * 0.82, h * 0.2, 22, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 240, 190, 0.9)';
    ctx.fill();

    // The road, its line running back to the camera.
    ctx.fillStyle = '#221a2e';
    ctx.fillRect(0, h * 0.72, w, h * 0.28);

    ctx.fillStyle = 'rgba(255, 214, 122, 0.7)';
    const offset = (t * 90) % 44;
    for (let i = -1; i < 12; i += 1) ctx.fillRect(i * 44 + offset, h * 0.86, 20, 4);

    // The lowrider, its nose hopping up and down on the pumps.
    const hop = Math.abs(Math.sin(t * 5)) * 26;
    const carX = w * 0.3;
    const carY = h * 0.7 - hop;

    ctx.fillStyle = '#ff5a1f';
    ctx.fillRect(carX, carY - 16, 74, 16);
    ctx.fillRect(carX + 18, carY - 30, 38, 14);

    ctx.beginPath();
    ctx.arc(carX + 14, carY + 2, 9, 0, Math.PI * 2);
    ctx.arc(carX + 60, carY + 2, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#120c16';
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 238, 200, 0.85)';
    ctx.fillRect(carX + 66, carY - 12, 8, 4);

    // The sparks coming out from under the nose as it comes up.
    ctx.fillStyle = 'rgba(255, 214, 122, 0.55)';
    for (let i = 0; i < 4; i += 1) {
      ctx.fillRect(carX - 6 - i * 6, carY - 4 + i * 3, 5, 2);
    }
  }

  /// The marquee's card for the next night, drawn up on the screen: the picture it
  /// names and the hour it starts, so a car in the rows knows what is on.
  drawNextNight(ctx, w, h) {
    ctx.fillStyle = '#1a0f22';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 194, 61, 0.9)';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = 'rgba(255, 233, 184, 0.8)';
    ctx.font = 'bold 30px -apple-system, system-ui, sans-serif';
    ctx.fillText('THE DRIVE-IN', w / 2, h * 0.28);

    ctx.fillStyle = '#ffd479';
    ctx.font = 'bold 60px -apple-system, system-ui, sans-serif';
    ctx.fillText('NIGHT RUN', w / 2, h * 0.52);

    ctx.fillStyle = '#ff9a3d';
    ctx.font = 'bold 34px -apple-system, system-ui, sans-serif';
    ctx.fillText('NEXT NIGHT · 9 PM', w / 2, h * 0.78);
  }

  /// The late showing: the screen comes back up on a short second feature, run for
  /// the car that is still stood in the rows.
  startLate() {
    this.state = 'late';
    this.lateTimer = 0;
    this.frameTimer = 0;
    this.lateDone = true;

    this.screenMaterial.color.setHex(0xffffff);
    this.drawPicture();

    if (this.onLate) this.onLate();
  }

  /// A frame of the picture: a night road with a car running for the horizon, the
  /// titles at the front and the end of the film, and the print of it over all.
  drawPicture() {
    const ctx = this.context;
    const w = CANVAS.width;
    const h = CANVAS.height;

    // The second feature is a picture of its own, run to its own clock.
    const late = this.state === 'late';
    const t = late ? this.lateTimer : this.timer;
    const length = late ? LATE.picture : PICTURE;

    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0b0616');
    sky.addColorStop(0.55, '#2a1030');
    sky.addColorStop(1, '#542033');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // The stars, stood where they always are so only the road moves.
    ctx.fillStyle = 'rgba(255, 238, 210, 0.7)';
    for (let i = 0; i < 60; i += 1) {
      const x = ((i * 79) % w);
      const y = ((i * 53) % Math.floor(h * 0.55));
      ctx.fillRect(x, y, 2, 2);
    }

    // The moon over the road, with its glow on the sky.
    const moonX = w * 0.74;
    const moonY = h * 0.24;
    const glow = ctx.createRadialGradient(moonX, moonY, 6, moonX, moonY, 92);
    glow.addColorStop(0, 'rgba(255, 226, 170, 0.5)');
    glow.addColorStop(1, 'rgba(255, 200, 140, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(moonX - 100, moonY - 100, 200, 200);

    ctx.beginPath();
    ctx.arc(moonX, moonY, 26, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 238, 190, 0.95)';
    ctx.fill();

    // The hills the road runs out to.
    ctx.fillStyle = '#160c22';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.74);
    ctx.lineTo(w * 0.16, h * 0.6);
    ctx.lineTo(w * 0.3, h * 0.72);
    ctx.lineTo(w * 0.46, h * 0.56);
    ctx.lineTo(w * 0.62, h * 0.72);
    ctx.lineTo(w * 0.8, h * 0.58);
    ctx.lineTo(w, h * 0.74);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // The road, its line running back to the camera as the car goes down it.
    ctx.fillStyle = '#241a2e';
    ctx.fillRect(0, h * 0.74, w, h * 0.26);

    ctx.fillStyle = 'rgba(255, 214, 122, 0.75)';
    const offset = (t * 60) % 48;
    for (let i = -1; i < 12; i += 1) {
      ctx.fillRect(i * 48 + offset, h * 0.88, 24, 4);
    }

    // The car on it, running for the horizon with the dust off its tyres.
    const carX = ((t * 54) % (w + 160)) - 80;
    const carY = h * 0.78;

    ctx.fillStyle = 'rgba(20, 12, 22, 0.85)';
    ctx.fillRect(carX, carY - 14, 54, 16);
    ctx.fillRect(carX + 12, carY - 26, 26, 13);

    ctx.beginPath();
    ctx.arc(carX + 12, carY + 3, 7, 0, Math.PI * 2);
    ctx.arc(carX + 42, carY + 3, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#120c16';
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 238, 200, 0.75)';
    ctx.fillRect(carX + 50, carY - 10, 6, 4);

    ctx.fillStyle = 'rgba(200, 170, 210, 0.28)';
    for (let i = 0; i < 5; i += 1) {
      ctx.fillRect(carX - 8 - i * 12, carY - 4 + i * 2, 8, 3);
    }

    // The front of the film, and the end of it.
    if (t < 6) {
      ctx.fillStyle = 'rgba(8, 5, 12, 0.86)';
      ctx.fillRect(0, 0, w, h);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffd479';
      ctx.font = 'bold 44px -apple-system, system-ui, sans-serif';
      ctx.fillText(late ? 'THE LATE SHOW' : 'NIGHT RUN', w / 2, h / 2 - 14);

      ctx.fillStyle = 'rgba(255, 233, 184, 0.75)';
      ctx.font = 'bold 18px -apple-system, system-ui, sans-serif';
      ctx.fillText(late ? 'The second feature' : 'A Buzz Motor Sport picture', w / 2, h / 2 + 34);
    } else if (t > length - 6) {
      ctx.fillStyle = 'rgba(8, 5, 12, 0.86)';
      ctx.fillRect(0, 0, w, h);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffd479';
      ctx.font = 'bold 46px -apple-system, system-ui, sans-serif';
      ctx.fillText('THE END', w / 2, h / 2);
    }

    // The print of it: the flicker of the lamp, the lines down the film, and the
    // corners of a big screen falling away.
    ctx.fillStyle = `rgba(255, 240, 200, ${0.04 + Math.random() * 0.03})`;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);

    const vignette = ctx.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, h * 0.78);
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);

    this.texture.needsUpdate = true;
  }

  dispose() {
    for (const car of this.cars) {
      this.scene.remove(car.group);
      disposeSceneGraph(car.group);
    }

    this.cars = [];
  }
}
