// The weather over the city: sunset, then night, then rain, then round again.
//
// The cycle moves the sun and the fog, switches the windows and the headlights
// on, brings the rain down in streaks and wets the road with a sheen. Rain also
// cuts the grip and the brakes of every car through one shared surface object
// that all of them read, so a wet race has to be driven differently.

import * as THREE from 'three';

const PHASES = [
  { name: 'sunset', seconds: 70 },
  { name: 'night', seconds: 45 },
  { name: 'rain', seconds: 55 }
];

const RAIN_COUNT = 460;
const RAIN_AREA = 42;
const RAIN_HEIGHT = 34;

const SUNSET = {
  hemiSky: new THREE.Color(0x9a76c8),
  hemiGround: new THREE.Color(0x3a2038),
  hemiIntensity: 1.25,
  sunColor: new THREE.Color(0xffb27a),
  sunIntensity: 2.2,
  fog: new THREE.Color(0x57274f),
  fogNear: 90,
  fogFar: 420,
  skyTint: new THREE.Color(0xffffff),
  roughness: 0.94,
  metalness: 0.08
};

const NIGHT = {
  hemiSky: new THREE.Color(0x2a3566),
  hemiGround: new THREE.Color(0x0b0916),
  hemiIntensity: 0.8,
  sunColor: new THREE.Color(0x7f9dd8),
  sunIntensity: 0.95,
  fog: new THREE.Color(0x130d20),
  fogNear: 60,
  fogFar: 300,
  skyTint: new THREE.Color(0x2b2a52),
  roughness: 0.85,
  metalness: 0.12
};

const RAIN = {
  hemiSky: new THREE.Color(0x3a4468),
  hemiGround: new THREE.Color(0x0d0b18),
  hemiIntensity: 0.9,
  sunColor: new THREE.Color(0x9fb2d8),
  sunIntensity: 1.3,
  fog: new THREE.Color(0x1a1726),
  fogNear: 38,
  fogFar: 220,
  skyTint: new THREE.Color(0x333a5e),
  roughness: 0.28,
  metalness: 0.2
};

const mix = (a, b, t) => a + (b - a) * t;

export class Weather {
  constructor({ scene, camera, sky, ground, windows, hemi, sun, surface }) {
    this.scene = scene;
    this.camera = camera;
    this.sky = sky;
    this.ground = ground;
    this.windows = windows;
    this.hemi = hemi;
    this.sun = sun;
    this.surface = surface;

    this.phaseIndex = 0;
    this.phase = PHASES[0].name;
    this.timer = 0;
    this.wet = 0;
    this.dark = 0;

    this.buildRain();
    this.applyVisuals();
  }

  buildRain() {
    const positions = new Float32Array(RAIN_COUNT * 6);

    for (let i = 0; i < RAIN_COUNT; i += 1) {
      const x = (Math.random() - 0.5) * RAIN_AREA * 2;
      const z = (Math.random() - 0.5) * RAIN_AREA * 2;
      const y = Math.random() * RAIN_HEIGHT;

      // Each drop is one short line: a streak rather than a dot.
      positions[i * 6] = x;
      positions[i * 6 + 1] = y;
      positions[i * 6 + 2] = z;
      positions[i * 6 + 3] = x + 0.12;
      positions[i * 6 + 4] = y - 0.9;
      positions[i * 6 + 5] = z;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    this.rainMaterial = new THREE.LineBasicMaterial({
      color: 0xbcd4ec, transparent: true, opacity: 0, depthWrite: false
    });

    this.rain = new THREE.LineSegments(geometry, this.rainMaterial);
    this.rain.frustumCulled = false;
    this.rain.visible = false;
    this.positions = positions;
    this.scene.add(this.rain);
  }

  /// Puts the sky where a race needs it, so a wet night is wet off the line
  /// and a midnight run is run in the dark.
  force(name) {
    const index = PHASES.findIndex((entry) => entry.name === name);
    if (index < 0) return;

    this.phaseIndex = index;
    this.phase = PHASES[index].name;
    this.timer = 0;
  }

  /// How long the sky has left as it is, in seconds.
  get remaining() {
    return Math.max(0, PHASES[this.phaseIndex].seconds - this.timer);
  }

  /// What the sky turns to when that runs out.
  get next() {
    return PHASES[(this.phaseIndex + 1) % PHASES.length].name;
  }

  /// Turns the weather on. `net` is 1 for night, 2 for rain, 0 for sunset.
  update(dt) {
    if (dt > 0) {
      this.timer += dt;
      const current = PHASES[this.phaseIndex];
      if (this.timer >= current.seconds) {
        this.timer -= current.seconds;
        this.phaseIndex = (this.phaseIndex + 1) % PHASES.length;
        this.phase = PHASES[this.phaseIndex].name;
      }

      const wetTarget = this.phase === 'rain' ? 1 : 0;
      const darkTarget = this.phase === 'sunset' ? 0 : 1;
      const blend = Math.min(1, dt * 0.35);
      this.wet += (wetTarget - this.wet) * blend;
      this.dark += (darkTarget - this.dark) * blend;
    }

    this.applyVisuals();
    this.fallRain(dt);
  }

  applyVisuals() {
    const night = this.dark;
    const storm = this.wet;

    // What the cars drive on: one object every car reads as it moves.
    this.surface.grip = 1 - storm * 0.4;
    this.surface.brake = 1 - storm * 0.45;
    this.surface.lights = night > 0.35;
    this.surface.wet = storm;

    this.hemi.color.lerpColors(SUNSET.hemiSky, NIGHT.hemiSky, night);
    this.hemi.groundColor.lerpColors(SUNSET.hemiGround, NIGHT.hemiGround, night);
    this.hemi.intensity = mix(mix(SUNSET.hemiIntensity, NIGHT.hemiIntensity, night), RAIN.hemiIntensity, storm);

    this.sun.color.lerpColors(SUNSET.sunColor, NIGHT.sunColor, night);
    this.sun.intensity = mix(mix(SUNSET.sunIntensity, NIGHT.sunIntensity, night), RAIN.sunIntensity, storm);

    const fog = this.scene.fog;
    if (fog) {
      fog.color.lerpColors(SUNSET.fog, NIGHT.fog, night);
      if (storm > 0) fog.color.lerp(RAIN.fog, storm * 0.7);
      fog.near = mix(mix(SUNSET.fogNear, NIGHT.fogNear, night), RAIN.fogNear, storm);
      fog.far = mix(mix(SUNSET.fogFar, NIGHT.fogFar, night), RAIN.fogFar, storm);
    }

    if (this.sky) {
      this.sky.material.color.lerpColors(SUNSET.skyTint, NIGHT.skyTint, night);
      if (storm > 0) this.sky.material.color.lerp(RAIN.skyTint, storm * 0.6);
    }

    // Wet tarmac: smoother and a little more mirror-like, so the light runs
    // along it instead of sinking into it.
    if (this.ground) {
      this.ground.roughness = mix(mix(SUNSET.roughness, NIGHT.roughness, night), RAIN.roughness, storm);
      this.ground.metalness = mix(mix(SUNSET.metalness, NIGHT.metalness, night), RAIN.metalness, storm);
    }

    if (this.windows) this.windows.visible = night > 0.45;

    if (this.rain) {
      this.rain.visible = storm > 0.02;
      this.rainMaterial.opacity = storm * 0.5;
    }
  }

  fallRain(dt) {
    if (dt <= 0 || !this.rain || !this.rain.visible) return;

    const fall = 46 * dt;
    const positions = this.positions;

    for (let i = 0; i < positions.length; i += 6) {
      positions[i + 1] -= fall;
      positions[i + 4] -= fall;

      if (positions[i + 4] < 0) {
        positions[i + 1] += RAIN_HEIGHT;
        positions[i + 4] += RAIN_HEIGHT;
      }
    }

    this.rain.geometry.attributes.position.needsUpdate = true;

    // The streak field travels with the player, so it is always raining here.
    this.rain.position.set(this.camera.position.x, 0, this.camera.position.z);
  }
}
