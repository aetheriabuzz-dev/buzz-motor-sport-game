// The champion's trophy in the shop.
//
// His trophy is hung on a lit board beside the roller door, on the other side of
// the forecourt from the wall of shots, with his name and what the run paid, so
// the best night at the strip is seen from the street on the way in. Once it is
// up the board stays as it is: a second champion's trophy is never hung.

import * as THREE from 'three';
import { SHOP } from './city.js';
import * as progress from './progress.js';

const BOARD = {
  width: 4.8,
  height: 3,
  x: SHOP.x - 9.6,
  y: 3.4,
  z: SHOP.front + 0.12
};

function money(value) {
  return `$${Math.round(value).toLocaleString('en-US')}`;
}

export class TrophyWall {
  constructor({ scene, state }) {
    this.scene = scene;
    this.state = state;
    this.shown = false;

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

    // The light over it, so the board reads lit from out in the forecourt.
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(BOARD.width + 0.4, 0.16, 0.2),
      new THREE.MeshBasicMaterial({ color: 0xfff0c0 })
    );
    lamp.position.set(BOARD.x, BOARD.y + BOARD.height / 2 + 0.24, BOARD.z + 0.06);
    this.scene.add(lamp);
  }

  /// The board hangs the champion's trophy, or says there is not one. Once it
  /// is up it stays as it is: a second trophy is never hung on it.
  refresh() {
    if (this.shown) return;

    const champion = progress.championInfo(this.state);
    if (!champion.beaten) {
      this.drawEmpty();
      return;
    }

    this.shown = true;
    this.drawTrophy(champion);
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
    ctx.fillText('No trophy on the ladder yet', w / 2, h / 2 - 16);

    ctx.fillStyle = 'rgba(247, 241, 255, 0.55)';
    ctx.font = '500 22px -apple-system, system-ui, sans-serif';
    ctx.fillText('The champion is still to be beaten at the strip', w / 2, h / 2 + 28);

    this.texture.needsUpdate = true;
  }

  drawTrophy(champion) {
    const ctx = this.frame();
    const w = this.canvas.width;
    const h = this.canvas.height;
    const cx = w / 2;

    ctx.fillStyle = '#ffd479';
    ctx.font = 'bold 26px -apple-system, system-ui, sans-serif';
    ctx.fillText('THE CHAMPION', cx, 42);

    // The cup: a gold bowl on its stem and base, with a handle either side.
    ctx.strokeStyle = '#ffd479';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.arc(cx, 118, 54, 0, Math.PI);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx - 54, 116, 22, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx + 54, 116, 22, Math.PI * 1.5, Math.PI * 2.5);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx, 172);
    ctx.lineTo(cx, 196);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - 26, 198);
    ctx.lineTo(cx + 26, 198);
    ctx.stroke();

    ctx.fillStyle = '#f7f1ff';
    ctx.font = 'bold 34px -apple-system, system-ui, sans-serif';
    ctx.fillText(champion.name, cx, 238);

    ctx.fillStyle = '#ffd479';
    ctx.font = 'bold 24px -apple-system, system-ui, sans-serif';
    ctx.fillText(`The run paid ${money(champion.purse)}`, cx, 278);

    this.texture.needsUpdate = true;
  }
}
