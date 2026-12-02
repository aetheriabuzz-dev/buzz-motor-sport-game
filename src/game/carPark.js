// The car park behind the shop.
//
// A roofed deck on four posts, open to the road at the back of the block, with
// the bays painted on the tarmac under it. The deck is high enough for the car
// and the camera that follows it, so a car under it is out of sight from the
// air and out from under the light of a helicopter.

import * as THREE from 'three';

export const CAR_PARK = {
  x: -98,
  z: -173,
  width: 24,
  depth: 14,
  height: 6.6
};

function signTexture(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#141020';
  ctx.fillRect(0, 0, 256, 64);

  ctx.strokeStyle = 'rgba(255, 194, 61, 0.85)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 58);

  ctx.fillStyle = '#ffd479';
  ctx.font = 'bold 34px -apple-system, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 34);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/// The bays painted on the floor: pale lines across the tarmac.
function bayTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1a1720';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(240, 230, 200, 0.32)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 5; i += 1) {
    const x = 24 + i * 52;
    ctx.beginPath();
    ctx.moveTo(x, 40);
    ctx.lineTo(x, 244);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/// Builds the deck, the posts and the sign, and puts the posts in the way of
/// anything that hits them.
export function buildCarPark(scene, colliders) {
  const { x, z, width, depth, height } = CAR_PARK;

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshStandardMaterial({ map: bayTexture(), roughness: 0.88, metalness: 0.1 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(x, 0.05, z);
  scene.add(floor);

  const concrete = new THREE.MeshStandardMaterial({ color: 0x2b2436, roughness: 0.85 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(width, 0.6, depth), concrete);
  deck.position.set(x, height + 0.3, z);
  scene.add(deck);

  const postGeometry = new THREE.BoxGeometry(0.5, height, 0.5);
  const insetX = width / 2 - 1;
  const insetZ = depth / 2 - 1;

  for (const sideX of [-insetX, insetX]) {
    for (const sideZ of [-insetZ, insetZ]) {
      const post = new THREE.Mesh(postGeometry, concrete);
      post.position.set(x + sideX, height / 2, z + sideZ);
      scene.add(post);

      colliders.push({
        minX: x + sideX - 0.25,
        maxX: x + sideX + 0.25,
        minZ: z + sideZ - 0.25,
        maxZ: z + sideZ + 0.25
      });
    }
  }

  // The sign on the road side, and a light under the deck so the bays read.
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 0.85),
    new THREE.MeshBasicMaterial({ map: signTexture('CAR PARK') })
  );
  sign.position.set(x, height - 0.6, z + depth / 2 + 0.08);
  scene.add(sign);

  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(width - 1, 0.14, 0.18),
    new THREE.MeshBasicMaterial({ color: 0xfff0c0 })
  );
  strip.position.set(x, height - 0.06, z + depth / 2 - 0.4);
  scene.add(strip);
}
