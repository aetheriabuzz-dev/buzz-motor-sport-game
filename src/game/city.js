// The city: streets on a grid, blocks of buildings, palms, lamps and the four
// routes the races run on.
//
// The streets themselves are painted once into a canvas texture and stretched
// over one big plane, so the whole road network costs a single draw call. The
// buildings are one instanced mesh, the palms two, the lamps two.

import * as THREE from 'three';

export const ROAD_STEP = 60;
export const WORLD_HALF = 240;
export const ROAD_WIDTH = 18;
export const DRIVE_LIMIT = 224;
export const SKY_HORIZON = 0x57274f;

/// The routes, as the corners and mid-points a lap passes through, on the road
/// grid. Each one is a closed loop: the last point runs back into the first.
export const ROUTES = {
  blocks: {
    name: 'The Blocks',
    points: [[-120, -120], [0, -120], [120, -120], [120, 0], [120, 120], [0, 120], [-120, 120], [-120, 0]]
  },
  crenshaw: {
    name: 'Crenshaw Run',
    points: [[-180, -180], [0, -180], [180, -180], [180, 0], [180, 180], [0, 180], [-180, 180], [-180, 0]]
  },
  harbor: {
    name: 'Harbor Loop',
    points: [[-180, -60], [0, -60], [180, -60], [180, 60], [0, 60], [-180, 60]]
  },
  strip: {
    name: 'The Strip',
    points: [[-60, -180], [-60, 0], [-60, 180], [0, 180], [60, 180], [60, 0], [60, -180], [0, -180]]
  }
};

/// The block behind the harbor that is left empty for the drift lot.
export const DRIFT_LOT = { x: -150, z: -30 };

/// The police yard, kept clear of buildings so a held car can sit in the open.
export const IMPOUND = { x: 30, z: -90, width: 26, depth: 20 };

// The block the yard stands on, which is kept clear of everything else.
const IMPOUND_BLOCK = { x: 30, z: -90 };

/// The shop, set back from the street so the forecourt has room in front of it.
export const SHOP = {
  x: -90,
  z: -156,
  width: 26,
  depth: 18,
  height: 11,
  front: -147,
  frontDepth: 18
};

// The block the shop stands on, which is kept clear of everything else.
const SHOP_BLOCK = { x: -90, z: -150 };

/// The block the gas station on the strip stands on, kept clear of buildings so
/// a car can pull in off the road and stop at the pumps.
export const GAS_STATION = { x: 30, z: -30 };

/// The block the car wash on the strip stands on, kept clear of buildings so a
/// car can be rolled through it.
export const CAR_WASH = { x: -30, z: 30 };

/// The motel off the strip, set back across its lot from the road, so a car can
/// pull in off the strip and stop under the sign.
export const MOTEL = {
  x: 90,
  z: -98,
  width: 26,
  depth: 14,
  height: 8.6,
  front: -91,
  frontDepth: 18
};

// The block the motel stands on, which is kept clear of everything else.
const MOTEL_BLOCK = { x: 90, z: -90 };

/// The diner on the corner of Crenshaw, set back across its lot from the corner
/// block so a car can pull up off the road and stop at the counter.
export const DINER = {
  x: 150,
  z: -144,
  width: 22,
  depth: 14,
  height: 7.2,
  front: -151,
  frontDepth: 17
};

// The block the diner stands on, which is kept clear of everything else.
const DINER_BLOCK = { x: 150, z: -150 };

/// The payphone on the corner of Crenshaw, stood out on the open corner of the
/// block the diner is on so a car can pull up beside it off the road.
export const PAYPHONE = { x: 170, z: -170 };

/// The drive-in at the edge of the harbour: the block its screen and its rows of
/// cars stand on, kept clear of everything else. `screen` is the face the picture
/// is thrown on, the cars stood nose in before it.
export const DRIVE_IN = {
  x: -90,
  z: -30,
  screen: -48,
  width: 30,
  depth: 34
};

// The block the drive-in stands on, which is kept clear of everything else.
const DRIVE_IN_BLOCK = { x: -90, z: -30 };

function skyTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, '#150a26');
  sky.addColorStop(0.3, '#3d1a55');
  sky.addColorStop(0.42, '#8d2f6b');
  sky.addColorStop(0.49, '#e8603a');
  sky.addColorStop(0.54, '#ffa54a');
  sky.addColorStop(0.62, '#8a2f45');
  sky.addColorStop(1, '#160b1f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 512);

  for (let i = 0; i < 90; i += 1) {
    ctx.fillStyle = `rgba(255, 235, 220, ${0.12 + Math.random() * 0.45})`;
    ctx.fillRect(Math.random() * 1024, Math.random() * 140, 1.7, 1.7);
  }

  // The sun, sitting on the horizon line where the sphere's UVs put it.
  const sunX = 620;
  const sunY = 232;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 200);
  glow.addColorStop(0, 'rgba(255, 231, 165, 0.95)');
  glow.addColorStop(0.24, 'rgba(255, 150, 70, 0.55)');
  glow.addColorStop(1, 'rgba(255, 110, 60, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 210, sunY - 210, 420, 420);

  ctx.beginPath();
  ctx.arc(sunX, sunY, 58, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 238, 182, 0.95)';
  ctx.fill();

  // A low skyline so the world does not end at a clean line.
  ctx.fillStyle = 'rgba(22, 9, 30, 0.9)';
  let x = 0;
  while (x < 1024) {
    const w = 16 + Math.random() * 44;
    const h = 10 + Math.random() * 58;
    ctx.fillRect(x, 258 - h, w, h);
    x += w + 4;
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function cityTexture() {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const scale = size / (WORLD_HALF * 2);
  const px = (world) => (world + WORLD_HALF) * scale;

  ctx.fillStyle = '#1e1730';
  ctx.fillRect(0, 0, size, size);

  // Blocks: a raised kerb ring with a darker lot inside.
  for (let bx = -3; bx < 3; bx += 1) {
    for (let bz = -3; bz < 3; bz += 1) {
      const x0 = px(bx * ROAD_STEP + ROAD_WIDTH / 2);
      const x1 = px((bx + 1) * ROAD_STEP - ROAD_WIDTH / 2);
      const z0 = px(bz * ROAD_STEP + ROAD_WIDTH / 2);
      const z1 = px((bz + 1) * ROAD_STEP - ROAD_WIDTH / 2);
      ctx.fillStyle = '#3a2b4a';
      ctx.fillRect(x0, z0, x1 - x0, z1 - z0);
      const kerb = 3.2 * scale;
      ctx.fillStyle = '#241a33';
      ctx.fillRect(x0 + kerb, z0 + kerb, x1 - x0 - kerb * 2, z1 - z0 - kerb * 2);
    }
  }

  // The streets themselves.
  ctx.fillStyle = '#15111f';
  for (let i = -3; i <= 3; i += 1) {
    const centre = i * ROAD_STEP;
    ctx.fillRect(0, px(centre - ROAD_WIDTH / 2), size, ROAD_WIDTH * scale);
    ctx.fillRect(px(centre - ROAD_WIDTH / 2), 0, ROAD_WIDTH * scale, size);
  }

  // Kerb lines, then the gold dashes down the middle of every street.
  ctx.strokeStyle = '#4b3a5c';
  ctx.lineWidth = 1.8 * scale;
  for (let i = -3; i <= 3; i += 1) {
    const centre = i * ROAD_STEP;
    for (const side of [-1, 1]) {
      const offset = centre + side * ROAD_WIDTH / 2;
      ctx.beginPath();
      ctx.moveTo(px(offset), 0);
      ctx.lineTo(px(offset), size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, px(offset));
      ctx.lineTo(size, px(offset));
      ctx.stroke();
    }
  }

  ctx.setLineDash([7 * scale, 9 * scale]);
  ctx.strokeStyle = '#f2c860';
  ctx.lineWidth = 1.4 * scale;
  for (let i = -3; i <= 3; i += 1) {
    const centre = px(i * ROAD_STEP);
    ctx.beginPath();
    ctx.moveTo(centre, 0);
    ctx.lineTo(centre, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, centre);
    ctx.lineTo(size, centre);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function signTexture(text, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(14, 8, 20, 0.94)';
  ctx.fillRect(0, 0, 512, 128);
  ctx.font = 'bold 54px -apple-system, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = color;
  ctx.shadowBlur = 26;
  ctx.fillStyle = color;
  ctx.fillText(text, 256, 68);
  ctx.fillText(text, 256, 68);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function buildGarage(scene, colliders) {
  const group = new THREE.Group();
  group.position.set(SHOP.x, 0, SHOP.z);

  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(SHOP.width, SHOP.height, SHOP.depth),
    new THREE.MeshStandardMaterial({ color: 0x231a30, roughness: 0.85, metalness: 0.2 })
  );
  shell.position.y = SHOP.height / 2;
  group.add(shell);

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 5.5),
    new THREE.MeshBasicMaterial({ map: signTexture('BUZZ MOTOR SPORT', '#ffc23d') })
  );
  sign.position.set(0, 8, SHOP.depth / 2 + 0.06);
  group.add(sign);

  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(SHOP.width - 2, 0.3, 0.3),
    new THREE.MeshBasicMaterial({ color: 0xffc23d })
  );
  strip.position.set(0, 6.6, SHOP.depth / 2 + 0.1);
  group.add(strip);

  scene.add(group);
  colliders.push({
    minX: SHOP.x - SHOP.width / 2,
    maxX: SHOP.x + SHOP.width / 2,
    minZ: SHOP.z - SHOP.depth / 2,
    maxZ: SHOP.z + SHOP.depth / 2
  });
}

function buildBillboards(scene) {
  const spots = [
    { x: 30, z: -150, rotation: Math.PI, text: 'STREETS', color: '#39d4ff' },
    { x: -150, z: 30, rotation: -Math.PI / 2, text: 'COM', color: '#ff8a3d' },
    { x: 150, z: 30, rotation: Math.PI / 2, text: '24/7', color: '#ffc23d' },
    { x: 30, z: 150, rotation: 0, text: 'BUZZ', color: '#ff5a1f' }
  ];

  const poleMaterial = new THREE.MeshStandardMaterial({ color: 0x2a2236, roughness: 0.8 });
  const poleGeometry = new THREE.CylinderGeometry(0.22, 0.26, 7, 6);

  for (const spot of spots) {
    const group = new THREE.Group();
    group.position.set(spot.x, 0, spot.z);
    group.rotation.y = spot.rotation;

    for (const x of [-5, 5]) {
      const pole = new THREE.Mesh(poleGeometry, poleMaterial);
      pole.position.set(x, 3.5, 0);
      group.add(pole);
    }

    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(13, 3.3),
      new THREE.MeshBasicMaterial({ map: signTexture(spot.text, spot.color), side: THREE.DoubleSide })
    );
    board.position.set(0, 7.6, 0);
    group.add(board);

    scene.add(group);
  }
}

/// The sunset on its own, for the title screen and for the city alike.
export function buildSky(scene) {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(660, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTexture(), side: THREE.BackSide, fog: false, depthWrite: false })
  );
  scene.add(sky);
  return sky;
}

export function buildCity(scene) {
  const colliders = [];

  const sky = buildSky(scene);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD_HALF * 2, WORLD_HALF * 2),
    new THREE.MeshStandardMaterial({ map: cityTexture(), roughness: 0.94, metalness: 0.08 })
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // Buildings: one instanced mesh, a colour per block.
  const palette = [0x2b2040, 0x352a4e, 0x1e1930, 0x41305c, 0x2a2444, 0x3b2a52];
  const cells = [[-8.5, -8.5], [8.5, -8.5], [-8.5, 8.5], [8.5, 8.5]];
  const buildings = [];

  for (let bx = -3; bx < 3; bx += 1) {
    for (let bz = -3; bz < 3; bz += 1) {
      const cx = bx * ROAD_STEP + ROAD_STEP / 2;
      const cz = bz * ROAD_STEP + ROAD_STEP / 2;
      if (Math.abs(cx - SHOP_BLOCK.x) < 1 && Math.abs(cz - SHOP_BLOCK.z) < 1) continue;
      if (Math.abs(cx - IMPOUND_BLOCK.x) < 1 && Math.abs(cz - IMPOUND_BLOCK.z) < 1) continue;
      if (Math.abs(cx - DRIFT_LOT.x) < 1 && Math.abs(cz - DRIFT_LOT.z) < 1) continue;
      if (Math.abs(cx - GAS_STATION.x) < 1 && Math.abs(cz - GAS_STATION.z) < 1) continue;
      if (Math.abs(cx - CAR_WASH.x) < 1 && Math.abs(cz - CAR_WASH.z) < 1) continue;
      if (Math.abs(cx - MOTEL_BLOCK.x) < 1 && Math.abs(cz - MOTEL_BLOCK.z) < 1) continue;
      if (Math.abs(cx - DINER_BLOCK.x) < 1 && Math.abs(cz - DINER_BLOCK.z) < 1) continue;
      if (Math.abs(cx - DRIVE_IN_BLOCK.x) < 1 && Math.abs(cz - DRIVE_IN_BLOCK.z) < 1) continue;

      const shuffled = cells.slice().sort(() => Math.random() - 0.5);
      const count = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i += 1) {
        const cell = shuffled[i];
        buildings.push({
          x: cx + cell[0],
          z: cz + cell[1],
          cx,
          cz,
          w: 9 + Math.random() * 6,
          d: 9 + Math.random() * 6,
          h: 7 + Math.random() * 27,
          color: palette[Math.floor(Math.random() * palette.length)]
        });
      }
    }
  }

  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const boxMaterial = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0.12 });
  const blocks = new THREE.InstancedMesh(boxGeometry, boxMaterial, buildings.length);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  buildings.forEach((building, index) => {
    dummy.position.set(building.x, building.h / 2, building.z);
    dummy.scale.set(building.w, building.h, building.d);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    blocks.setMatrixAt(index, dummy.matrix);
    color.setHex(building.color);
    blocks.setColorAt(index, color);
    colliders.push({
      minX: building.x - building.w / 2,
      maxX: building.x + building.w / 2,
      minZ: building.z - building.d / 2,
      maxZ: building.z + building.d / 2
    });
  });

  blocks.instanceMatrix.needsUpdate = true;
  if (blocks.instanceColor) blocks.instanceColor.needsUpdate = true;
  scene.add(blocks);

  // Lit windows: two quads on the street-facing side of every building, dark
  // until the weather turns to night.
  const windowGeometry = new THREE.PlaneGeometry(1.1, 1.6);
  const windowMaterial = new THREE.MeshBasicMaterial({
    color: 0xffd6a0, transparent: true, opacity: 0.85, side: THREE.DoubleSide
  });
  const windows = new THREE.InstancedMesh(windowGeometry, windowMaterial, buildings.length * 2);

  buildings.forEach((building, index) => {
    const dx = building.x - building.cx;
    const dz = building.z - building.cz;
    const alongX = Math.abs(dx) > Math.abs(dz);
    const side = alongX ? Math.sign(dx) || 1 : Math.sign(dz) || 1;

    for (let i = 0; i < 2; i += 1) {
      const across = (i - 0.5) * 0.44;
      const y = 3.2 + building.h * (0.16 + i * 0.34);

      if (alongX) {
        dummy.position.set(
          building.x + side * (building.w / 2 + 0.07),
          y,
          building.z + across * building.d
        );
        dummy.rotation.set(0, side > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
      } else {
        dummy.position.set(
          building.x + across * building.w,
          y,
          building.z + side * (building.d / 2 + 0.07)
        );
        dummy.rotation.set(0, side > 0 ? 0 : Math.PI, 0);
      }

      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      windows.setMatrixAt(index * 2 + i, dummy.matrix);
    }
  });

  windows.instanceMatrix.needsUpdate = true;
  windows.visible = false;
  scene.add(windows);

  buildGarage(scene, colliders);
  buildBillboards(scene);

  // Palms along the kerbs: two instanced meshes for every tree in the city.
  const palms = [];
  for (let bx = -3; bx < 3; bx += 1) {
    for (let bz = -3; bz < 3; bz += 1) {
      const cx = bx * ROAD_STEP + ROAD_STEP / 2;
      const cz = bz * ROAD_STEP + ROAD_STEP / 2;
      if (Math.abs(cx - SHOP_BLOCK.x) < 1 && Math.abs(cz - SHOP_BLOCK.z) < 1) continue;
      if (Math.abs(cx - IMPOUND_BLOCK.x) < 1 && Math.abs(cz - IMPOUND_BLOCK.z) < 1) continue;
      if (Math.abs(cx - DRIFT_LOT.x) < 1 && Math.abs(cz - DRIFT_LOT.z) < 1) continue;
      if (Math.abs(cx - GAS_STATION.x) < 1 && Math.abs(cz - GAS_STATION.z) < 1) continue;
      if (Math.abs(cx - CAR_WASH.x) < 1 && Math.abs(cz - CAR_WASH.z) < 1) continue;
      if (Math.abs(cx - MOTEL_BLOCK.x) < 1 && Math.abs(cz - MOTEL_BLOCK.z) < 1) continue;
      if (Math.abs(cx - DINER_BLOCK.x) < 1 && Math.abs(cz - DINER_BLOCK.z) < 1) continue;
      if (Math.abs(cx - DRIVE_IN_BLOCK.x) < 1 && Math.abs(cz - DRIVE_IN_BLOCK.z) < 1) continue;

      for (let i = 0; i < 3; i += 1) {
        const edge = Math.floor(Math.random() * 4);
        const along = (Math.random() - 0.5) * 34;
        const offset = 19;
        let x = cx;
        let z = cz;
        if (edge === 0) { x += along; z -= offset; }
        else if (edge === 1) { x += along; z += offset; }
        else if (edge === 2) { x -= offset; z += along; }
        else { x += offset; z += along; }
        palms.push({ x, z, scale: 0.85 + Math.random() * 0.5, turn: Math.random() * Math.PI });
      }
    }
  }

  const trunkGeometry = new THREE.CylinderGeometry(0.2, 0.32, 7, 6);
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x4a3327, roughness: 0.95 });
  const trunks = new THREE.InstancedMesh(trunkGeometry, trunkMaterial, palms.length);

  const crownGeometry = new THREE.IcosahedronGeometry(1.9, 0);
  const crownMaterial = new THREE.MeshStandardMaterial({ color: 0x2f6b3a, roughness: 0.9, flatShading: true });
  const crowns = new THREE.InstancedMesh(crownGeometry, crownMaterial, palms.length);

  palms.forEach((palm, index) => {
    dummy.rotation.set(0, palm.turn, 0);
    dummy.scale.setScalar(palm.scale);

    dummy.position.set(palm.x, 3.5 * palm.scale, palm.z);
    dummy.updateMatrix();
    trunks.setMatrixAt(index, dummy.matrix);

    dummy.position.set(palm.x, 7.1 * palm.scale, palm.z);
    dummy.scale.set(palm.scale, palm.scale * 0.55, palm.scale);
    dummy.updateMatrix();
    crowns.setMatrixAt(index, dummy.matrix);
  });

  trunks.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  scene.add(trunks);
  scene.add(crowns);

  // Street lamps at every intersection.
  const lamps = [];
  for (let i = -3; i <= 3; i += 1) {
    for (let j = -3; j <= 3; j += 1) {
      lamps.push({ x: i * ROAD_STEP + 11, z: j * ROAD_STEP + 11 });
    }
  }

  const poleGeometry = new THREE.CylinderGeometry(0.09, 0.14, 5.6, 6);
  const poleMaterial = new THREE.MeshStandardMaterial({ color: 0x1d1826, roughness: 0.8 });
  const poles = new THREE.InstancedMesh(poleGeometry, poleMaterial, lamps.length);

  const bulbGeometry = new THREE.BoxGeometry(0.6, 0.16, 0.6);
  const bulbMaterial = new THREE.MeshBasicMaterial({ color: 0xffd9a0 });
  const bulbs = new THREE.InstancedMesh(bulbGeometry, bulbMaterial, lamps.length);

  lamps.forEach((lamp, index) => {
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.position.set(lamp.x, 2.8, lamp.z);
    dummy.updateMatrix();
    poles.setMatrixAt(index, dummy.matrix);

    dummy.position.set(lamp.x, 5.65, lamp.z);
    dummy.updateMatrix();
    bulbs.setMatrixAt(index, dummy.matrix);
  });

  poles.instanceMatrix.needsUpdate = true;
  bulbs.instanceMatrix.needsUpdate = true;
  scene.add(poles);
  scene.add(bulbs);

  // The start gate of every route, so each event has a place in the city. It
  // stands a street down the road from the line rather than over it, so a car on
  // the line is not inside the ring with the tube sweeping across the camera.
  for (const route of Object.values(ROUTES)) {
    const start = route.points[0];
    const next = route.points[1];
    const heading = Math.atan2(next[0] - start[0], next[1] - start[1]);
    const along = 26;
    const gate = new THREE.Mesh(
      new THREE.TorusGeometry(8, 0.42, 8, 26),
      new THREE.MeshBasicMaterial({ color: 0xffc23d, transparent: true, opacity: 0.75 })
    );
    gate.position.set(
      start[0] + Math.sin(heading) * along,
      8,
      start[1] + Math.cos(heading) * along
    );
    gate.rotation.y = heading;
    scene.add(gate);
  }

  return { colliders, sky, ground: ground.material, windows, lamps: bulbMaterial };
}
