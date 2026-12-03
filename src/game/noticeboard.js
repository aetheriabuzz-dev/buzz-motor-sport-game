// The noticeboard in the shop's forecourt.
//
// A lit board on a post beside the roller door, read from the street: what the crew
// are at tonight — waiting under the shop door, out on the road behind the player,
// at the pumps, in the rows at the picture or at the counter for a coffee — with
// the night they last rode under it. It redraws as they are called out or sent
// home, and as they pull in and out of the pumps, the rows and the counter, so the
// board is read from the forecourt on the way in as well as on the crew board.

import * as THREE from 'three';
import { SHOP } from './city.js';

const NIGHTS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// How big the board is, and where it stands: on the right-hand side of the roller
// door, out in the apron on its post rather than against the wall, so it is read
// from the street without hiding the wall of shots hung behind it.
const BOARD = {
  width: 2.6,
  height: 1.63,
  x: SHOP.x + 6,
  y: 2.55,
  z: SHOP.front + 4.4
};

// The post the board stands on: how far below the board it reaches, and how thick
// it is, so the board is above the cars of the forecourt rather than in them.
const POST = { height: 1.73, thick: 0.12 };

/// The night the crew last rode, as the city names its nights, or that they have
/// not been out on the road at all.
function nightName(night) {
  if (night === null || night === undefined) return 'Never ridden';
  return `${NIGHTS[Math.abs(Math.round(night)) % NIGHTS.length]} night`;
}

export class Noticeboard {
  constructor({ scene, getCrew }) {
    this.scene = scene;
    this.getCrew = getCrew;

    // What the board is saying, so it is redrawn only as the crew move.
    this.shown = '';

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

    // The post, out on the apron rather than against the wall of the shop.
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(POST.thick, POST.height, POST.thick),
      new THREE.MeshStandardMaterial({ color: 0x2a2434, roughness: 0.7, metalness: 0.3 })
    );
    post.position.set(BOARD.x, POST.height / 2, BOARD.z - 0.1);
    this.scene.add(post);

    // The light over it, so the board reads lit from out on the street.
    const lamp = new THREE.Mesh(
      new THREE.BoxGeometry(BOARD.width + 0.3, 0.12, 0.18),
      new THREE.MeshBasicMaterial({ color: 0xfff0c0 })
    );
    lamp.position.set(BOARD.x, BOARD.y + BOARD.height / 2 + 0.18, BOARD.z + 0.05);
    this.scene.add(lamp);
  }

  /// What the crew are at tonight, as the board names it: home under the shop
  /// door, stood in the rows at the picture, at the counter of the diner, at the
  /// pumps, or out on the road behind the player.
  what(crew) {
    if (!crew || !crew.out) return 'Waiting under the shop door';
    if (crew.picture) return 'In the rows at the picture';
    if (crew.coffee > 0) return 'At the counter for a coffee';
    if (crew.fuelling > 0) return 'At the pumps';
    return 'Out on the road behind you';
  }

  /// The board is redrawn as the crew are at something else, or on another night.
  refresh() {
    const crew = this.getCrew ? this.getCrew() : null;
    const what = this.what(crew);
    const night = nightName(crew ? crew.night : null);

    const line = `${what}|${night}`;
    if (line === this.shown) return;

    this.shown = line;
    this.draw(what, night);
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

  draw(what, night) {
    const ctx = this.frame();
    const w = this.canvas.width;

    ctx.fillStyle = '#ffd479';
    ctx.font = 'bold 26px -apple-system, system-ui, sans-serif';
    ctx.fillText('THE CREW', w / 2, 46);

    // What they are at tonight, in the white the board keeps for the news.
    ctx.fillStyle = '#f7f1ff';
    ctx.font = 'bold 32px -apple-system, system-ui, sans-serif';
    ctx.fillText(what, w / 2, 148);

    // The night they last rode, in the gold the boards of the shop use.
    ctx.fillStyle = 'rgba(255, 212, 121, 0.85)';
    ctx.font = '500 26px -apple-system, system-ui, sans-serif';
    ctx.fillText(night, w / 2, 226);

    ctx.fillStyle = 'rgba(247, 241, 255, 0.45)';
    ctx.font = '500 20px -apple-system, system-ui, sans-serif';
    ctx.fillText('Called out of the forecourt', w / 2, 282);

    this.texture.needsUpdate = true;
  }
}
