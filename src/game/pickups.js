// What is lying on the roads of Compton: a bag of money or a can of nitrous.
//
// Each one sits on a pulse of light on the tarmac so it can be spotted at
// speed, and each one comes back a minute after it has been taken.

import * as THREE from 'three';

const RESPAWN = 60;
const REACH = 3.4;

function glowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const gradient = ctx.createRadialGradient(64, 64, 3, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  gradient.addColorStop(0.45, 'rgba(255, 255, 255, 0.35)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class Pickups {
  constructor(scene, { onCash, onNitro } = {}) {
    this.scene = scene;
    this.onCash = onCash;
    this.onNitro = onNitro;
    this.items = [];
    this.time = 0;
    this.texture = glowTexture();

    this.scatter(6, 'cash');
    this.scatter(4, 'nitro');
  }

  /// A spot on the tarmac: a random street, anywhere along it.
  spot() {
    const line = (Math.floor(Math.random() * 7) - 3) * 60;
    const along = (Math.random() * 2 - 1) * 165;

    return Math.random() < 0.5
      ? { x: along, z: line }
      : { x: line, z: along };
  }

  scatter(count, kind) {
    const color = kind === 'cash' ? 0xffc23d : 0x58e0ff;

    for (let i = 0; i < count; i += 1) {
      const spot = this.spot();
      const group = new THREE.Group();
      group.position.set(spot.x, 0, spot.z);

      // The pulse on the road under it.
      const disc = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({
          map: this.texture,
          color,
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      disc.rotation.x = -Math.PI / 2;
      disc.position.y = 0.06;
      disc.scale.set(4.4, 4.4, 1);
      group.add(disc);

      // The thing itself, hanging over the road.
      const body = new THREE.Mesh(
        kind === 'cash'
          ? new THREE.BoxGeometry(0.6, 0.7, 0.45)
          : new THREE.CylinderGeometry(0.28, 0.28, 0.9, 10),
        new THREE.MeshStandardMaterial({
          color,
          emissive: kind === 'cash' ? 0x6a4a00 : 0x1a5a70,
          emissiveIntensity: 0.9,
          roughness: 0.35,
          metalness: 0.5
        })
      );
      body.position.y = 1.2;
      group.add(body);

      this.scene.add(group);

      this.items.push({
        kind,
        group,
        disc,
        body,
        x: spot.x,
        z: spot.z,
        phase: Math.random() * Math.PI * 2,
        amount: 150 + Math.floor(Math.random() * 5) * 100,
        taken: false,
        timer: 0
      });
    }
  }

  update(dt, player, roaming) {
    this.time += dt;

    for (const item of this.items) {
      if (item.taken) {
        item.timer -= dt;
        if (item.timer <= 0) {
          item.taken = false;
          item.group.visible = roaming;
        }
        continue;
      }

      item.group.visible = roaming;
      if (!roaming) continue;

      // The pulse on the tarmac, so a bag reads from a long way off.
      const pulse = 0.85 + Math.sin(this.time * 3 + item.phase) * 0.25;
      item.disc.scale.set(4.4 * pulse, 4.4 * pulse, 1);
      item.disc.material.opacity = 0.3 + pulse * 0.3;

      item.body.rotation.y += dt * 1.6;
      item.body.position.y = 1.15 + Math.sin(this.time * 2 + item.phase) * 0.15;

      const dx = player.position.x - item.x;
      const dz = player.position.z - item.z;
      if (dx * dx + dz * dz > REACH * REACH) continue;

      item.taken = true;
      item.timer = RESPAWN;
      item.group.visible = false;

      if (item.kind === 'cash') this.onCash?.(item.amount);
      else this.onNitro?.();
    }
  }

  /// The closest bag or can still lying there, for the map.
  nearest(player) {
    let best = null;
    let bestDistance = Infinity;

    for (const item of this.items) {
      if (item.taken) continue;

      const dx = player.position.x - item.x;
      const dz = player.position.z - item.z;
      const distance = dx * dx + dz * dz;
      if (distance < bestDistance) {
        bestDistance = distance;
        best = item;
      }
    }

    return best ? { x: best.x, z: best.z, kind: best.kind } : null;
  }
}
