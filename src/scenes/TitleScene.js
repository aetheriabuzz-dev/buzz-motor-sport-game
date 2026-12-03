// The showroom the game opens on: the car on a turntable under a Compton
// sunset, and the menu that starts the career or the free roam.

import * as THREE from 'three';
import { Scene } from '../scene.js';
import { clearHUD } from '../hud.js';
import { buildSky } from '../game/city.js';
import { buildCar } from '../game/carModel.js';
import * as progress from '../game/progress.js';
import * as panels from '../ui/panels.js';
import { haptic } from '../haptics.js';
import { GameScene } from './GameScene.js';
import { Input, PAD_BUTTONS } from '../input.js';

export class TitleScene extends Scene {
  create() {
    this.state = progress.currentProgress();
    this.root.background = new THREE.Color(0x0b0614);
    this.root.fog = new THREE.Fog(0x2a1740, 26, 120);

    buildSky(this.root);

    this.root.add(new THREE.HemisphereLight(0xb08fd8, 0x2a1830, 1.35));
    const key = new THREE.DirectionalLight(0xffb27a, 2.4);
    key.position.set(-7, 10, 9);
    this.root.add(key);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(15, 40),
      new THREE.MeshStandardMaterial({ color: 0x160f22, roughness: 0.3, metalness: 0.65 })
    );
    floor.rotation.x = -Math.PI / 2;
    this.root.add(floor);

    const glow = new THREE.Mesh(
      new THREE.RingGeometry(5.2, 6.1, 44),
      new THREE.MeshBasicMaterial({
        color: 0xffc23d, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false
      })
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.04;
    this.root.add(glow);

    this.turntable = new THREE.Group();
    this.root.add(this.turntable);

    const definition = progress.activeCar(this.state);
    const paint = progress.paintFor(this.state, definition.id);
    const model = buildCar({
      style: definition.style,
      color: paint.color,
      accent: paint.accent,
      glow: paint.glow
    });
    this.turntable.add(model.group);

    this.panel = panels.showTitleMenu({
      state: this.state,
      onRace: () => this.enter({}),
      onFreeRoam: () => this.enter({ freeRoam: true }),
      onReset: () => {
        progress.resetProgress();
        this.panel = null;
        this.game.start(TitleScene);
      }
    });

    this.placeCamera(1, 1);
    haptic('engine', 'engine');

    // A menu works by tap, by click and by key alike.
    this.onKey = (event) => {
      if (event.code !== 'Enter' && event.code !== 'NumpadEnter') return;
      event.preventDefault();
      if (!this.panel) return;
      const primary = this.panel.primary;
      if (primary) primary();
    };
    window.addEventListener('keydown', this.onKey);

    // The menu is read from a pad as well, so a controller on its own starts the
    // career: the stick stays the car's when the city opens, and here Start and A
    // both take the button the menu is waiting on.
    this.input = new Input();
  }

  enter(options) {
    this.state.started = true;
    progress.saveProgress(this.state);
    this.panel = null;
    this.game.start(GameScene, options);
  }

  placeCamera(width, height) {
    const camera = this.game.camera;
    camera.fov = 55;
    if (height > width) camera.position.set(0, 4.4, 14.5);
    else camera.position.set(0, 3.2, 10.5);
    camera.lookAt(0, 1, 0);
    camera.updateProjectionMatrix();
  }

  update(dt) {
    this.turntable.rotation.y += dt * 0.32;

    // Start or A on a pad takes the menu's button, as Enter does on the keyboard.
    this.input.read();
    const pressed = this.input.padPressed();
    if (pressed.size === 0) return;
    if (!pressed.has(PAD_BUTTONS.pause) && !pressed.has(PAD_BUTTONS.handbrake)) return;
    if (!this.panel) return;

    const primary = this.panel.primary;
    if (primary) primary();
  }

  resize(width, height) {
    this.placeCamera(width, height);
  }

  dispose() {
    window.removeEventListener('keydown', this.onKey);
    if (this.input) this.input.detach();
    clearHUD();
  }
}
