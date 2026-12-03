// The gas station on the strip.
//
// A block off the east side of the strip with a kiosk at the back of it, a
// canopy over two pumps and a sign over the door. Pull onto the apron and stop
// and the pumps open: a fill of the tank, or a fresh set of tyres, both dearer
// in the rain.

import * as THREE from 'three';
import { GAS_STATION } from './city.js';
import { disposeSceneGraph } from '../scene.js';

// Holding still on the apron for a moment is what opens the pumps.
const HOLD = 0.5;

// Where it all stands on the block: the kiosk at the back of it, the canopy
// and the pumps beside it, and the apron a car pulls onto off the street.
const KIOSK = {
  x: GAS_STATION.x - 10, z: GAS_STATION.z, width: 13, depth: 13, height: 5
};
const CANOPY = {
  x: GAS_STATION.x + 6, z: GAS_STATION.z, width: 14, depth: 20, height: 4.6
};
const PUMP_X = GAS_STATION.x + 2;
const PUMPS = [GAS_STATION.z - 6, GAS_STATION.z + 6];
const APRON = {
  minX: GAS_STATION.x - 2, maxX: GAS_STATION.x + 21,
  minZ: GAS_STATION.z - 16, maxZ: GAS_STATION.z + 16
};

// Where the car has to be stood to take the pumps.
const STOP = {
  minX: GAS_STATION.x + 7, maxX: GAS_STATION.x + 21,
  minZ: GAS_STATION.z - 14, maxZ: GAS_STATION.z + 14
};

/// What the prices on the board are written as.
function money(value) {
  return `$${Math.round(value).toLocaleString('en-US')}`;
}

/// The apron: concrete marked out in bays, with the way in off the street.
function apronTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#2c2634';
  ctx.fillRect(0, 0, 256, 384);

  // The paint around the edge of it, and the bays the pumps stand in.
  ctx.strokeStyle = 'rgba(255, 194, 61, 0.5)';
  ctx.lineWidth = 7;
  ctx.strokeRect(10, 10, 236, 364);

  ctx.strokeStyle = 'rgba(240, 232, 210, 0.26)';
  ctx.lineWidth = 5;
  for (const y of [96, 224, 352]) {
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(150, y);
    ctx.stroke();
  }

  // The way in, marked down the street end of it.
  ctx.fillStyle = 'rgba(255, 212, 121, 0.6)';
  ctx.fillRect(150, 24, 8, 90);
  ctx.fillRect(150, 270, 8, 90);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/// What the pumps sell: a board over the kiosk door, read from the apron.
function signTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#141020';
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = 'rgba(255, 194, 61, 0.85)';
  ctx.lineWidth = 7;
  ctx.strokeRect(5, 5, 502, 118);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#ffd479';
  ctx.font = 'bold 52px -apple-system, system-ui, sans-serif';
  ctx.fillText('BUZZ FUEL', 256, 50);

  ctx.fillStyle = 'rgba(247, 241, 255, 0.72)';
  ctx.font = 'bold 30px -apple-system, system-ui, sans-serif';
  ctx.fillText('FUEL · TYRES', 256, 96);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class GasStation {
  constructor({ scene, colliders, getPlayer, onOpen, getFillPrice, getTyrePrice, getRaceFuelPrice, getWet }) {
    this.scene = scene;
    this.colliders = colliders;
    this.getPlayer = getPlayer;
    this.onOpen = onOpen;
    this.getFillPrice = getFillPrice;
    this.getTyrePrice = getTyrePrice;
    this.getRaceFuelPrice = getRaceFuelPrice;
    this.getWet = getWet;

    this.hold = 0;
    this.armed = true;

    // What the board over the pumps last read.
    this.boardFill = -1;
    this.boardTyres = -1;
    this.boardRace = -1;
    this.raining = false;

    this.build();
    this.refreshBoard();
  }

  /// True while the car is stood on the apron at the pumps.
  inside(player) {
    return player.position.x > STOP.minX
      && player.position.x < STOP.maxX
      && player.position.z > STOP.minZ
      && player.position.z < STOP.maxZ;
  }

  build() {
    const group = new THREE.Group();
    this.group = group;
    this.scene.add(group);

    // The apron a car pulls onto.
    const apron = new THREE.Mesh(
      new THREE.PlaneGeometry(APRON.maxX - APRON.minX, APRON.maxZ - APRON.minZ),
      new THREE.MeshStandardMaterial({ map: apronTexture(), roughness: 0.86, metalness: 0.14 })
    );
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(
      (APRON.minX + APRON.maxX) / 2,
      0.05,
      (APRON.minZ + APRON.maxZ) / 2
    );
    group.add(apron);

    // The kiosk at the back of it, with the sign over the door and a lit window
    // down the side, so it is seen on a night.
    const kiosk = new THREE.Mesh(
      new THREE.BoxGeometry(KIOSK.width, KIOSK.height, KIOSK.depth),
      new THREE.MeshStandardMaterial({ color: 0x241d30, roughness: 0.85, metalness: 0.2 })
    );
    kiosk.position.set(KIOSK.x, KIOSK.height / 2, KIOSK.z);
    group.add(kiosk);

    this.colliders.push({
      minX: KIOSK.x - KIOSK.width / 2,
      maxX: KIOSK.x + KIOSK.width / 2,
      minZ: KIOSK.z - KIOSK.depth / 2,
      maxZ: KIOSK.z + KIOSK.depth / 2
    });

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(KIOSK.width - 2, 3),
      new THREE.MeshBasicMaterial({ map: signTexture() })
    );
    sign.position.set(KIOSK.x + KIOSK.width / 2 + 0.06, KIOSK.height - 2.2, KIOSK.z);
    sign.rotation.y = Math.PI / 2;
    group.add(sign);

    const litWindow = new THREE.Mesh(
      new THREE.PlaneGeometry(KIOSK.depth - 4, 2.2),
      new THREE.MeshBasicMaterial({ color: 0xffd6a0, transparent: true, opacity: 0.8 })
    );
    litWindow.position.set(KIOSK.x + KIOSK.width / 2 + 0.05, 2.1, KIOSK.z);
    litWindow.rotation.y = Math.PI / 2;
    group.add(litWindow);

    // The canopy over the pumps, on four posts, with a lit edge under it.
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(CANOPY.width, 0.4, CANOPY.depth),
      new THREE.MeshStandardMaterial({ color: 0x2d2538, roughness: 0.8, metalness: 0.3 })
    );
    roof.position.set(CANOPY.x, CANOPY.height, CANOPY.z);
    group.add(roof);

    const litEdge = new THREE.Mesh(
      new THREE.BoxGeometry(CANOPY.width - 0.6, 0.16, CANOPY.depth - 0.6),
      new THREE.MeshBasicMaterial({ color: 0xffe2b0 })
    );
    litEdge.position.set(CANOPY.x, CANOPY.height - 0.3, CANOPY.z);
    group.add(litEdge);

    const postMaterial = new THREE.MeshStandardMaterial({ color: 0x241f2c, roughness: 0.85 });
    const postGeometry = new THREE.BoxGeometry(0.34, CANOPY.height, 0.34);

    for (const x of [-1, 1]) {
      for (const z of [-1, 1]) {
        const post = new THREE.Mesh(postGeometry, postMaterial);
        post.position.set(
          CANOPY.x + x * (CANOPY.width / 2 - 0.6),
          CANOPY.height / 2,
          CANOPY.z + z * (CANOPY.depth / 2 - 0.6)
        );
        group.add(post);
      }
    }

    // The pumps themselves: a red unit on a small island, with a dark hose.
    const islandMaterial = new THREE.MeshStandardMaterial({ color: 0x3a3346, roughness: 0.9 });
    const pumpMaterial = new THREE.MeshStandardMaterial({ color: 0xc2342f, roughness: 0.55 });
    const hoseMaterial = new THREE.MeshStandardMaterial({ color: 0x14121a, roughness: 0.95 });

    for (const z of PUMPS) {
      const island = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.2, 3), islandMaterial);
      island.position.set(PUMP_X, 0.1, z);
      group.add(island);

      const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.5, 0.8), pumpMaterial);
      body.position.set(PUMP_X, 0.95, z);
      group.add(body);

      const hose = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.1, 0.16), hoseMaterial);
      hose.position.set(PUMP_X + 0.7, 0.9, z + 0.4);
      group.add(hose);

      this.colliders.push({
        minX: PUMP_X - 0.6,
        maxX: PUMP_X + 0.6,
        minZ: z - 0.4,
        maxZ: z + 0.4
      });
    }

    // The bays beside the pumps a car pulls into: the crew takes one of them
    // behind the player's own car when they fill up, up at the front of the
    // apron and facing the pumps.
    this.bays = PUMPS.map((z) => ({
      x: GAS_STATION.x + 17,
      z,
      heading: -Math.PI / 2
    }));

    // The board over the pumps: what a fill and a set of tyres come to on the
    // night it is, lit and turned out at the strip.
    this.boardCanvas = document.createElement('canvas');
    this.boardCanvas.width = 512;
    this.boardCanvas.height = 224;
    this.boardTexture = new THREE.CanvasTexture(this.boardCanvas);
    this.boardTexture.colorSpace = THREE.SRGBColorSpace;

    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 3.6, 9.6),
      new THREE.MeshStandardMaterial({ color: 0x1a1424, roughness: 0.8 })
    );
    backing.position.set(CANOPY.x, 6.5, CANOPY.z);
    group.add(backing);

    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(9.2, 3.4),
      new THREE.MeshBasicMaterial({ map: this.boardTexture })
    );
    board.position.set(CANOPY.x + 0.22, 6.5, CANOPY.z);
    board.rotation.y = Math.PI / 2;
    group.add(board);
  }

  /// The board reads the night it is: the rain puts every price up and they all
  /// come back down when it clears.
  refreshBoard() {
    const fill = this.getFillPrice ? this.getFillPrice() : 0;
    const tyres = this.getTyrePrice ? this.getTyrePrice() : 0;
    const race = this.getRaceFuelPrice ? this.getRaceFuelPrice() : 0;
    const raining = (this.getWet ? this.getWet() : 0) > 0.15;

    if (fill === this.boardFill && tyres === this.boardTyres
        && race === this.boardRace && raining === this.raining) return;

    this.boardFill = fill;
    this.boardTyres = tyres;
    this.boardRace = race;
    this.raining = raining;
    this.drawBoard();
  }

  drawBoard() {
    const ctx = this.boardCanvas.getContext('2d');
    const w = this.boardCanvas.width;
    const h = this.boardCanvas.height;

    ctx.fillStyle = '#120c1c';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 194, 61, 0.85)';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, w - 12, h - 12);

    ctx.textBaseline = 'middle';

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd479';
    ctx.font = 'bold 36px -apple-system, system-ui, sans-serif';
    ctx.fillText('BUZZ FUEL', 32, 46);

    // Whether the rain has the prices up.
    ctx.textAlign = 'right';
    ctx.fillStyle = this.raining ? '#7fd8ff' : 'rgba(247, 241, 255, 0.55)';
    ctx.font = 'bold 28px -apple-system, system-ui, sans-serif';
    ctx.fillText(this.raining ? 'RAIN' : 'DRY', w - 32, 46);

    // What the three of them come to: a fill of the tank, a set of tyres and a
    // tank of 100 octane for one pass.
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(247, 241, 255, 0.74)';
    ctx.font = 'bold 34px -apple-system, system-ui, sans-serif';
    ctx.fillText('FILL', 32, 100);
    ctx.fillText('TYRES', 32, 152);
    ctx.fillText('100 OCTANE', 32, 204);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffe9b8';
    ctx.font = 'bold 36px -apple-system, system-ui, sans-serif';
    ctx.fillText(money(this.boardFill), w - 32, 100);
    ctx.fillText(money(this.boardTyres), w - 32, 152);
    ctx.fillText(money(this.boardRace), w - 32, 204);

    this.boardTexture.needsUpdate = true;
  }

  update(dt, roaming) {
    this.refreshBoard();

    const player = this.getPlayer();

    if (!this.inside(player)) this.armed = true;

    if (!roaming || !this.armed) {
      this.hold = 0;
      return;
    }

    if (!this.inside(player) || Math.abs(player.speed) > 1.5) {
      this.hold = 0;
      return;
    }

    // Stood on the apron for a moment, and the pumps open.
    this.hold += dt;
    if (this.hold < HOLD) return;

    this.hold = 0;
    this.armed = false;
    this.onOpen();
  }

  dispose() {
    this.scene.remove(this.group);
    disposeSceneGraph(this.group);
  }
}
