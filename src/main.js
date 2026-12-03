// Entry point: the renderer, the camera and the frame loop, and nothing else.
// Gameplay lives in scenes under src/scenes/.

import * as THREE from 'three';
import { SceneManager } from './scene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { themeColor } from './theme.js';
import { registerIcons } from './icons.js';

const stage = document.getElementById('stage');

// Every symbol the interface uses, published once as a CSS variable.
registerIcons([
  'chevron-left', 'chevron-right', 'arrow-up', 'arrow-down',
  'zap', 'wind', 'flag', 'wrench', 'radio', 'map', 'camera', 'lock', 'x',
  'droplet', 'moon', 'play', 'rotate-ccw', 'trophy', 'users', 'megaphone', 'lightbulb',
  'gauge', 'disc',
  'video', 'images', 'trash-2', 'truck', 'fuel', 'timer', 'swords', 'dices', 'eye',
  'compass', 'phone', 'utensils', 'shopping-bag', 'ticket', 'popcorn', 'pin',
  'scan', 'aperture'
]);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance'
});

// Phones report a device pixel ratio of 3, which means rendering nine times the
// pixels for a difference nobody can see and a frame rate everybody can.
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setClearColor(themeColor('--bg'));
stage.appendChild(renderer.domElement);

// The city is 480 units across and the sky dome sits at 660, so the far plane
// has to reach past both or the horizon is clipped away.
const camera = new THREE.PerspectiveCamera(62, 1, 0.5, 1200);
camera.position.set(0, 4, 11);
camera.lookAt(0, 1, 0);

// On window so the running game can be inspected from outside the module graph.
window.game = new SceneManager(renderer, camera, stage);
window.game.start(TitleScene);
window.game.run();
