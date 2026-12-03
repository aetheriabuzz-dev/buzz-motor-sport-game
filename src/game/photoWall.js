// The wall of the shop.
//
// The shot pinned in the album is printed large on a lit board beside the roller
// door, with the car it was of under it, so the wall is seen from the forecourt
// on the way in. Until a shot is pinned the newest one hangs there, and an album
// with nothing in it says so where the shot would hang.

import * as THREE from 'three';
import { SHOP } from './city.js';
import * as progress from './progress.js';

const BOARD = {
  width: 4.8,
  height: 3,
  x: SHOP.x + 9.6,
  y: 3.4,
  z: SHOP.front + 0.12
};

export class PhotoWall {
  constructor({ scene }) {
    this.scene = scene;
    this.shown = null;

    this.build();
    this.refresh();
  }

  build() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 512;
    this.canvas.height = 320;

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;

    this.board = new THREE.Mesh(
      new THREE.PlaneGeometry(BOARD.width, BOARD.height),
      new THREE.MeshBasicMaterial({ map: this.texture })
    );
    this.board.position.set(BOARD.x, BOARD.y, BOARD.z);
    this.scene.add(this.board);

    // The light over it, so the wall reads lit from out in the forecourt.
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(BOARD.width + 0.4, 0.16, 0.2),
      new THREE.MeshBasicMaterial({ color: 0xfff0c0 })
    );
    lamp.position.set(BOARD.x, BOARD.y + BOARD.height / 2 + 0.24, BOARD.z + 0.06);
    this.scene.add(lamp);
  }

  /// The wall hangs the shot pinned in the album, or the newest one where
  /// nothing is pinned, or says there is not one.
  refresh() {
    const shots = progress.albumShots();
    const shot = progress.albumPin() ?? (shots.length > 0 ? shots[0] : null);
    const id = shot ? shot.id : null;

    if (id === this.shown) return;
    this.shown = id;

    if (!shot) {
      this.drawEmpty();
      return;
    }

    this.drawShot(shot);
  }

  frame() {
    const ctx = this.canvas.getContext('2d');
    const w = this.canvas.width;
    const h = this.canvas.height;

    ctx.fillStyle = '#120c1c';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 194, 61, 0.85)';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, w - 12, h - 12);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    return ctx;
  }

  drawEmpty() {
    const ctx = this.frame();
    const w = this.canvas.width;
    const h = this.canvas.height;

    ctx.fillStyle = 'rgba(255, 212, 121, 0.85)';
    ctx.font = 'bold 30px -apple-system, system-ui, sans-serif';
    ctx.fillText('Nothing has been shot yet', w / 2, h / 2 - 16);

    ctx.fillStyle = 'rgba(247, 241, 255, 0.55)';
    ctx.font = '500 22px -apple-system, system-ui, sans-serif';
    ctx.fillText('Photo mode takes them out in the city', w / 2, h / 2 + 28);

    this.texture.needsUpdate = true;
  }

  drawShot(shot) {
    const image = new Image();
    image.onload = () => {
      // A newer shot may have gone up while this one was coming in.
      if (this.shown !== shot.id) return;
      this.drawPicture(shot, image);
    };

    image.src = shot.image;
  }

  drawPicture(shot, image) {
    const ctx = this.frame();
    const w = this.canvas.width;
    const h = this.canvas.height;

    // The shot as large as the board will take it, keeping the shape it was
    // taken in, with the car it was of along the bottom.
    const band = 62;
    const roomW = w - 28;
    const roomH = h - band - 22;
    const scale = Math.min(roomW / image.width, roomH / image.height);
    const dw = Math.round(image.width * scale);
    const dh = Math.round(image.height * scale);

    ctx.drawImage(
      image,
      Math.round((w - dw) / 2),
      14 + Math.round((roomH - dh) / 2),
      dw,
      dh
    );

    ctx.fillStyle = '#ffd479';
    ctx.font = 'bold 30px -apple-system, system-ui, sans-serif';
    ctx.fillText(shot.car, w / 2, h - band / 2 + 6);

    this.texture.needsUpdate = true;
  }
}
