// The billboard over Crenshaw.
//
// A lit board on two posts on the shoulder of Crenshaw, stood along the road so a
// car coming down it reads the face head on. The shop's last win goes up on it —
// the race it was, the clock it ran and the car that ran it — and it changes
// with every win, so the street reads which one it was on the way through. A new
// record or a rung of the ladder taken flashes it, so what went up is seen from
// the road before it is read.

import * as THREE from 'three';
import * as progress from './progress.js';

// Where the board stands on the shoulder of Crenshaw, its face turned back down
// the road at the cars coming along it.
const BOARD = {
  width: 16,
  height: 4.4,
  x: 90,
  z: -196,
  y: 9.8,
  rotation: -Math.PI / 2
};

// How long the flash over a record lasts, in seconds.
const FLASH = 1.8;

export class Billboard {
  constructor({ scene, state }) {
    this.scene = scene;
    this.state = state;
    this.shown = null;
    this.flashTime = 0;

    this.build();
    this.refresh();
  }

  build() {
    this.group = new THREE.Group();
    this.group.position.set(BOARD.x, 0, BOARD.z);
    this.group.rotation.y = BOARD.rotation;
    this.scene.add(this.group);

    const poleMaterial = new THREE.MeshStandardMaterial({ color: 0x2a2236, roughness: 0.8 });
    const poleGeometry = new THREE.CylinderGeometry(0.26, 0.3, BOARD.y, 6);

    for (const x of [-BOARD.width / 2 + 1.4, BOARD.width / 2 - 1.4]) {
      const pole = new THREE.Mesh(poleGeometry, poleMaterial);
      pole.position.set(x, BOARD.y / 2, 0);
      this.group.add(pole);
    }

    this.canvas = document.createElement('canvas');
    this.canvas.width = 768;
    this.canvas.height = 212;

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;

    this.board = new THREE.Mesh(
      new THREE.PlaneGeometry(BOARD.width, BOARD.height),
      new THREE.MeshBasicMaterial({ map: this.texture, side: THREE.DoubleSide })
    );
    this.board.position.set(0, BOARD.y, 0);
    this.group.add(this.board);

    // The light over it, so the board reads lit from down the street.
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(BOARD.width + 0.6, 0.2, 0.3),
      new THREE.MeshBasicMaterial({ color: 0xfff0c0 })
    );
    lamp.position.set(0, BOARD.y + BOARD.height / 2 + 0.3, 0.12);
    this.group.add(lamp);

    // The light thrown off it when a record goes up, in front of the face.
    this.glow = new THREE.Mesh(
      new THREE.PlaneGeometry(BOARD.width + 2.4, BOARD.height + 1.6),
      new THREE.MeshBasicMaterial({
        color: 0xfff3cc,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
      })
    );
    this.glow.position.set(0, BOARD.y, 0.24);
    this.group.add(this.glow);
  }

  /// The board reads the shop's last win, or says there has not been one.
  refresh() {
    const win = progress.lastWin(this.state);
    const key = win ? `${win.track}|${win.time}|${win.car}` : '';

    if (key === this.shown) return;
    this.shown = key;

    if (!win) {
      this.drawEmpty();
      return;
    }

    this.drawWin(win);
  }

  /// A record goes up somewhere in the city: the board goes bright and fades.
  flash() {
    this.flashTime = FLASH;
    this.applyGlow();
  }

  applyGlow() {
    const share = this.flashTime > 0 ? this.flashTime / FLASH : 0;
    this.glow.material.opacity = 0.85 * share * share;
  }

  update(dt) {
    if (this.flashTime <= 0) return;

    this.flashTime = Math.max(0, this.flashTime - dt);
    this.applyGlow();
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
    ctx.font = 'bold 38px -apple-system, system-ui, sans-serif';
    ctx.fillText('No win on the board yet', w / 2, h / 2 - 24);

    ctx.fillStyle = 'rgba(247, 241, 255, 0.55)';
    ctx.font = '500 28px -apple-system, system-ui, sans-serif';
    ctx.fillText('The shop is still chasing one down Crenshaw', w / 2, h / 2 + 32);

    this.texture.needsUpdate = true;
  }

  drawWin(win) {
    const ctx = this.frame();
    const w = this.canvas.width;

    ctx.fillStyle = '#ffd479';
    ctx.font = 'bold 26px -apple-system, system-ui, sans-serif';
    ctx.fillText("THE SHOP'S LAST WIN", w / 2, 36);

    ctx.fillStyle = '#f7f1ff';
    ctx.font = 'bold 48px -apple-system, system-ui, sans-serif';
    ctx.fillText(win.track, w / 2, 90);

    ctx.fillStyle = '#ffd479';
    ctx.font = 'bold 46px -apple-system, system-ui, sans-serif';
    ctx.fillText(`${win.time.toFixed(2)}s`, w / 2, 144);

    ctx.fillStyle = 'rgba(247, 241, 255, 0.7)';
    ctx.font = '500 28px -apple-system, system-ui, sans-serif';
    ctx.fillText(win.car || 'The car that ran it', w / 2, 188);

    this.texture.needsUpdate = true;
  }
}
