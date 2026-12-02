// The police yard: a fenced square of tarmac where a car taken off the player
// sits, painted the way it went in, until the release fee is paid out of the
// garage.

import * as THREE from 'three';
import { buildCar } from './carModel.js';
import { disposeSceneGraph } from '../scene.js';
import { IMPOUND } from './city.js';

function yardTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1a1720';
  ctx.fillRect(0, 0, 256, 256);

  // The bays, marked out across the yard.
  ctx.strokeStyle = 'rgba(240, 230, 200, 0.35)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 4; i += 1) {
    const x = 44 + i * 56;
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x, 224);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(255, 194, 61, 0.55)';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 236, 236);

  ctx.fillStyle = 'rgba(255, 194, 61, 0.5)';
  ctx.font = 'bold 22px -apple-system, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('IMPOUND', 128, 44);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class Impound {
  constructor({ scene, getCars, getAuction }) {
    this.scene = scene;
    this.getCars = getCars;
    this.getAuction = getAuction;
    this.cars = [];

    this.build();
    this.refresh();
  }

  build() {
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(IMPOUND.width, IMPOUND.depth),
      new THREE.MeshStandardMaterial({ map: yardTexture(), roughness: 0.9, metalness: 0.1 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(IMPOUND.x, 0.04, IMPOUND.z);
    this.scene.add(floor);

    // A fence around the back and the sides, open to the street.
    const fenceMaterial = new THREE.MeshStandardMaterial({ color: 0x2b2436, roughness: 0.85 });
    const postGeometry = new THREE.BoxGeometry(0.22, 2.2, 0.22);
    const halfX = IMPOUND.width / 2;
    const halfZ = IMPOUND.depth / 2;

    const fence = (x, z, w, d) => {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(w, 2, d), fenceMaterial);
      panel.position.set(IMPOUND.x + x, 1, IMPOUND.z + z);
      this.scene.add(panel);
    };

    fence(0, -halfZ, IMPOUND.width, 0.2);
    fence(-halfX, 0, 0.2, IMPOUND.depth);
    fence(halfX, 0, 0.2, IMPOUND.depth);

    for (const x of [-halfX, halfX]) {
      for (const z of [-halfZ, halfZ]) {
        const post = new THREE.Mesh(postGeometry, fenceMaterial);
        post.position.set(IMPOUND.x + x, 1.1, IMPOUND.z + z);
        this.scene.add(post);
      }
    }

    // The auction board at the back of the yard, turned out through the open
    // front: what is on the block and what each car on it is down to.
    this.boardCanvas = document.createElement('canvas');
    this.boardCanvas.width = 512;
    this.boardCanvas.height = 288;

    this.boardTexture = new THREE.CanvasTexture(this.boardCanvas);
    this.boardTexture.colorSpace = THREE.SRGBColorSpace;

    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 2.6),
      new THREE.MeshBasicMaterial({ map: this.boardTexture })
    );
    board.position.set(IMPOUND.x, 2.9, IMPOUND.z - IMPOUND.depth / 2 + 0.6);
    this.scene.add(board);

    const postMaterial = new THREE.MeshStandardMaterial({ color: 0x2b2436, roughness: 0.85 });
    const boardPost = new THREE.CylinderGeometry(0.12, 0.14, 2.9, 8);

    for (const offset of [-1.5, 1.5]) {
      const leg = new THREE.Mesh(boardPost, postMaterial);
      leg.position.set(IMPOUND.x + offset, 1.45, IMPOUND.z - IMPOUND.depth / 2 + 0.6);
      this.scene.add(leg);
    }

    this.drawBoard();
  }

  /// The board says what is on the block and what it is down to now.
  drawBoard() {
    const cars = this.getAuction();
    const ctx = this.boardCanvas.getContext('2d');
    const w = this.boardCanvas.width;
    const h = this.boardCanvas.height;

    ctx.fillStyle = '#171021';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 194, 61, 0.85)';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd479';
    ctx.font = '800 34px -apple-system, system-ui, sans-serif';
    ctx.fillText('POLICE AUCTION', w / 2, 56);

    if (cars.length === 0) {
      ctx.fillStyle = 'rgba(247, 241, 255, 0.72)';
      ctx.font = '600 24px -apple-system, system-ui, sans-serif';
      ctx.fillText('Nothing on the block', w / 2, 142);

      ctx.fillStyle = 'rgba(247, 241, 255, 0.45)';
      ctx.font = '500 19px -apple-system, system-ui, sans-serif';
      ctx.fillText('A car goes up three days past its release date,', w / 2, 186);
      ctx.fillText('and comes down a day at a time.', w / 2, 214);

      this.boardTexture.needsUpdate = true;
      return;
    }

    cars.slice(0, 3).forEach((car, index) => {
      const y = 118 + index * 62;

      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(247, 241, 255, 0.92)';
      ctx.font = '700 25px -apple-system, system-ui, sans-serif';
      ctx.fillText(car.name, 42, y);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffd479';
      ctx.font = '800 26px -apple-system, system-ui, sans-serif';
      ctx.fillText(`$${car.price.toLocaleString('en-US')}`, w - 42, y);

      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(247, 241, 255, 0.5)';
      ctx.font = '500 18px -apple-system, system-ui, sans-serif';
      ctx.fillText(car.days === 1 ? 'gone tomorrow' : `gone in ${car.days} days`, 42, y + 22);
    });

    this.boardTexture.needsUpdate = true;
  }

  /// Every car sitting in the yard right now, in its own paint.
  refresh() {
    for (const car of this.cars) {
      this.scene.remove(car.group);
      disposeSceneGraph(car.group);
    }
    this.cars = [];

    const held = this.getCars();

    held.forEach((heldCar, index) => {
      const model = buildCar({
        style: heldCar.style,
        color: heldCar.color,
        accent: heldCar.accent
      });

      model.group.position.set(
        IMPOUND.x - IMPOUND.width / 2 + 4.6 + index * 4.4,
        0,
        IMPOUND.z + 2
      );
      model.group.rotation.y = Math.PI / 2;

      this.scene.add(model.group);
      this.cars.push(model);
    });

    this.drawBoard();
  }
}
