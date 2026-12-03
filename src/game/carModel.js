// Every car in the city is built here, out of primitives. There is no model file
// to load and nothing to download: a body in the shape its style asks for, four
// wheels that spin and steer, and the lights behind it.
//
// The body parts hang off their own group so the shell can lean into a corner
// while the wheels stay flat on the road.

import * as THREE from 'three';

const STYLES = {
  coupe: { width: 1.9, length: 4.3, ride: 0.62, wheel: 0.38, rim: 0.2, roof: true, wing: false, scoop: true },
  lowrider: { width: 1.94, length: 4.7, ride: 0.54, wheel: 0.36, rim: 0.22, roof: false, wing: false, scoop: false },
  gt: { width: 2.06, length: 4.4, ride: 0.55, wheel: 0.4, rim: 0.19, roof: true, wing: true, scoop: false },
  // A big American car with a blower standing out of the hood.
  muscle: {
    width: 2.08, length: 4.9, ride: 0.7, wheel: 0.44, rim: 0.17,
    roof: true, wing: false, scoop: false, blower: true
  },
  // A light coupe with a lip on the back rather than a wing.
  jdm: {
    width: 1.76, length: 3.8, ride: 0.54, wheel: 0.33, rim: 0.15,
    roof: true, wing: false, scoop: false, spoiler: true
  },
  // Low, wide, and a wing over the back.
  hyper: {
    width: 2.14, length: 4.7, ride: 0.5, wheel: 0.4, rim: 0.2,
    roof: true, wing: true, scoop: false
  }
};

/// The pool of light a car with underglow lays on the road: one additive disc
/// that fades out at its edge, so it reads as light without a lamp to pay for.
export function createGlowMesh(color, width = 1.9, length = 4.3) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const gradient = ctx.createRadialGradient(64, 64, 3, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  gradient.addColorStop(0.42, 'rgba(255, 255, 255, 0.4)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: texture,
      color,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );

  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.06;
  mesh.scale.set(width * 2.2, length * 1.15, 1);
  return mesh;
}

/// Puts a body kit on a built car, or takes it back off: the lip and the
/// skirts and the wing show or hide, and the rims grow out into the arches.
export function applyKit(parts, kit = {}) {
  const fitted = {
    lip: !!kit.lip,
    skirts: !!kit.skirts,
    wing: !!kit.wing,
    rims: !!kit.rims
  };

  parts.lip.visible = fitted.lip;
  for (const mesh of parts.skirts) mesh.visible = fitted.skirts;
  for (const mesh of parts.wing) mesh.visible = fitted.wing;
  for (const mesh of parts.arches) mesh.visible = fitted.rims;

  // The wide rims: the wheel grows out along its axle, so it sits proud of
  // the arch it is in.
  for (const wheel of parts.wheels) wheel.spin.scale.x = fitted.rims ? 1.24 : 1;

  parts.fitted = fitted;
}

/// A canvas to write a decal on, and the texture it is shown with.
function decalStrip(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  return { canvas, ctx: canvas.getContext('2d'), texture };
}

/// Writes the plate on the back of the car and the line across the bottom of
/// the windscreen, in the colour the decal bay painted them.
export function applyDecals(parts, decals = {}) {
  const plate = String(decals.plate ?? '');
  const line = String(decals.line ?? '');
  const color = typeof decals.color === 'number' ? decals.color : 0xf2eee6;
  const paint = `#${color.toString(16).padStart(6, '0')}`;

  const plateCtx = parts.plate.ctx;
  const plateCanvas = parts.plate.canvas;

  plateCtx.clearRect(0, 0, plateCanvas.width, plateCanvas.height);
  plateCtx.fillStyle = '#f4f0e4';
  plateCtx.fillRect(0, 0, plateCanvas.width, plateCanvas.height);
  plateCtx.strokeStyle = 'rgba(22, 18, 28, 0.55)';
  plateCtx.lineWidth = 6;
  plateCtx.strokeRect(3, 3, plateCanvas.width - 6, plateCanvas.height - 6);
  plateCtx.fillStyle = paint;
  plateCtx.font = 'bold 40px -apple-system, system-ui, sans-serif';
  plateCtx.textAlign = 'center';
  plateCtx.textBaseline = 'middle';
  plateCtx.fillText(plate, plateCanvas.width / 2, plateCanvas.height / 2 + 2);
  parts.plate.texture.needsUpdate = true;

  const lineCtx = parts.line.ctx;
  const lineCanvas = parts.line.canvas;

  lineCtx.clearRect(0, 0, lineCanvas.width, lineCanvas.height);
  lineCtx.fillStyle = paint;
  lineCtx.font = 'bold 58px -apple-system, system-ui, sans-serif';
  lineCtx.textAlign = 'center';
  lineCtx.textBaseline = 'middle';
  lineCtx.fillText(line, lineCanvas.width / 2, lineCanvas.height / 2);
  parts.line.texture.needsUpdate = true;
}

/// Writes the sticker of the firm that sponsors the car on each of its doors,
/// in the colour the firm paints it, or cleans the doors off again when there is
/// no firm on the car.
export function applySponsor(parts, sponsor = null) {
  const name = sponsor ? String(sponsor.name ?? '') : '';
  const color = sponsor && typeof sponsor.color === 'number' ? sponsor.color : 0xffc23d;
  const paint = `#${color.toString(16).padStart(6, '0')}`;

  for (const part of [parts.left, parts.right]) {
    const canvas = part.canvas;
    part.ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (name) {
      part.ctx.fillStyle = 'rgba(18, 12, 28, 0.72)';
      part.ctx.fillRect(0, 0, canvas.width, canvas.height);
      part.ctx.strokeStyle = paint;
      part.ctx.lineWidth = 8;
      part.ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);

      part.ctx.fillStyle = paint;
      part.ctx.font = 'bold 38px -apple-system, system-ui, sans-serif';
      part.ctx.textAlign = 'center';
      part.ctx.textBaseline = 'middle';
      part.ctx.fillText(name.toUpperCase(), canvas.width / 2, canvas.height / 2 + 2);
    }

    part.texture.needsUpdate = true;
  }
}

/// Paints the livery on a built car: the second colour across the roof and the
/// shoulders or across the sills, the stripe down the doors, and the racing
/// number on them — or takes it all back off again. A car painted again in the
/// paint bay brings its trim, so the second colour is mixed off it again.
export function applyLivery(parts, livery = {}, accent = null) {
  const split = livery.split === 'high' || livery.split === 'low' ? livery.split : 'stock';
  const stripe = ['thin', 'thick', 'scalloped'].includes(livery.stripe)
    ? livery.stripe
    : 'none';
  const number = typeof livery.number === 'string' ? livery.number : '';

  if (typeof accent === 'number' && parts.splitPaint) {
    parts.splitPaint.color.copy(new THREE.Color(accent).lerp(new THREE.Color(0x14121b), 0.32));
  }

  for (const mesh of parts.splitHigh) mesh.visible = split === 'high';
  parts.splitLow.visible = split === 'low';

  for (const key of ['thin', 'thick', 'scalloped']) {
    for (const mesh of parts.stripes[key]) mesh.visible = stripe === key;
  }

  for (const part of parts.numbers) {
    const canvas = part.canvas;
    part.ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (number) {
      part.ctx.fillStyle = '#f2eee6';
      part.ctx.font = 'bold 132px -apple-system, system-ui, sans-serif';
      part.ctx.textAlign = 'center';
      part.ctx.textBaseline = 'middle';
      part.ctx.fillText(number, canvas.width / 2, canvas.height / 2 + 4);
    }

    part.texture.needsUpdate = true;
    part.mesh.visible = !!number;
  }

  parts.livery = { split, stripe, number };
}

export function buildCar({ style = 'coupe', color = 0x53257d, accent = 0xffc23d, siren = false, glow = null, kit = null, decals = null, sponsor = null, livery = null } = {}) {
  const spec = STYLES[style] ?? STYLES.coupe;
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  // One unit cube, scaled per part: every panel shares this geometry.
  const cube = new THREE.BoxGeometry(1, 1, 1);

  const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.32, metalness: 0.55 });
  const trim = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.28, metalness: 0.8 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x14121b, roughness: 0.72, metalness: 0.3 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0a1220, roughness: 0.1, metalness: 0.95 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x101014, roughness: 0.95 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xc8ccd6, roughness: 0.2, metalness: 0.95 });
  const headlight = new THREE.MeshStandardMaterial({
    color: 0xfff4cc, emissive: 0xffcf7a, emissiveIntensity: 1.2, roughness: 0.4
  });
  const taillight = new THREE.MeshStandardMaterial({
    color: 0xff4433, emissive: 0xd11c12, emissiveIntensity: 1.3, roughness: 0.5
  });

  const w = spec.width;
  const l = spec.length;
  const ride = spec.ride;

  const slab = (bw, bh, bd, material, x, y, z) => {
    const mesh = new THREE.Mesh(cube, material);
    mesh.scale.set(bw, bh, bd);
    mesh.position.set(x, y, z);
    body.add(mesh);
    return mesh;
  };

  // The shell: sill, main body, hood, rear deck and nose.
  slab(w, 0.46, l, paint, 0, ride, 0);
  slab(w - 0.16, 0.3, l - 0.24, dark, 0, ride - 0.24, 0);
  slab(w - 0.2, 0.18, l * 0.3, paint, 0, ride + 0.3, l * 0.26);
  slab(w - 0.24, 0.16, l * 0.26, paint, 0, ride + 0.3, -l * 0.3);
  slab(w - 0.12, 0.24, 0.55, paint, 0, ride + 0.02, l / 2 - 0.2);

  if (spec.roof) {
    slab(w - 0.36, 0.38, l * 0.36, glass, 0, ride + 0.44, -0.2);
    slab(w - 0.44, 0.1, l * 0.3, paint, 0, ride + 0.66, -0.24);
  } else {
    // An open top: a low screen and a pair of seats behind it.
    slab(w - 0.5, 0.24, 0.1, glass, 0, ride + 0.44, l * 0.02);
    slab(w - 0.6, 0.12, l * 0.3, dark, 0, ride + 0.32, -0.5);
  }

  if (spec.scoop) slab(0.5, 0.12, 0.55, dark, 0, ride + 0.42, l * 0.28);

  if (spec.blower) {
    // The blower standing proud of the hood, and its intake on top of it.
    slab(0.78, 0.34, 0.78, chrome, 0, ride + 0.46, l * 0.26);
    slab(0.5, 0.16, 0.5, dark, 0, ride + 0.68, l * 0.26);
  }

  if (spec.spoiler) {
    // A lip along the back deck rather than a wing over it.
    slab(w - 0.4, 0.07, 0.3, paint, 0, ride + 0.42, -l / 2 + 0.16);
  }

  if (spec.wing) {
    slab(w * 0.94, 0.08, 0.5, dark, 0, ride + 0.62, -l / 2 + 0.18);
    slab(0.1, 0.36, 0.12, dark, -w * 0.36, ride + 0.42, -l / 2 + 0.22);
    slab(0.1, 0.36, 0.12, dark, w * 0.36, ride + 0.42, -l / 2 + 0.22);
  }

  if (style === 'coupe') {
    // The gold stripes the whole neighborhood knows.
    slab(0.24, 0.03, l * 0.62, trim, 0.26, ride + 0.4, l * 0.12);
    slab(0.24, 0.03, l * 0.62, trim, -0.26, ride + 0.4, l * 0.12);
  }

  // Lights, grille, mirrors and pipes.
  slab(0.34, 0.14, 0.09, headlight, 0.6, ride + 0.12, l / 2 - 0.02);
  slab(0.34, 0.14, 0.09, headlight, -0.6, ride + 0.12, l / 2 - 0.02);
  slab(0.38, 0.12, 0.07, taillight, 0.6, ride + 0.2, -l / 2 + 0.02);
  slab(0.38, 0.12, 0.07, taillight, -0.6, ride + 0.2, -l / 2 + 0.02);
  slab(w - 0.55, 0.16, 0.06, dark, 0, ride - 0.02, l / 2 + 0.01);
  slab(0.24, 0.09, 0.12, dark, w / 2 + 0.06, ride + 0.36, l * 0.04);
  slab(0.24, 0.09, 0.12, dark, -w / 2 - 0.06, ride + 0.36, l * 0.04);
  slab(0.14, 0.14, 0.2, chrome, 0.42, ride - 0.32, -l / 2 - 0.02);
  slab(0.14, 0.14, 0.2, chrome, -0.42, ride - 0.32, -l / 2 - 0.02);

  // Wheels: a steered group holding a spinning group, so the tyre turns on its
  // own axis while the wheel as a whole follows the steering.
  const tyreGeometry = new THREE.CylinderGeometry(spec.wheel, spec.wheel, 0.34, 14);
  tyreGeometry.rotateZ(Math.PI / 2);
  const rimGeometry = new THREE.CylinderGeometry(spec.rim, spec.rim, 0.36, 12);
  rimGeometry.rotateZ(Math.PI / 2);

  const wheels = [];
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      const steer = new THREE.Group();
      steer.position.set(x * (w / 2 - 0.12), spec.wheel, z * (l / 2 - 0.95));
      const spin = new THREE.Group();
      spin.add(new THREE.Mesh(tyreGeometry, rubber));
      spin.add(new THREE.Mesh(rimGeometry, trim));
      steer.add(spin);
      group.add(steer);
      wheels.push({ steer, spin, front: z > 0 });
    }
  }

  // What the paint bay can bolt on: a lip under the nose, a skirt down each
  // door, a wing over the back and a flare round each arch. None of it is on
  // the car until the paint bay puts it there.
  const lip = new THREE.Mesh(cube, trim);
  lip.scale.set(w - 0.1, 0.12, 0.44);
  lip.position.set(0, ride - 0.34, l / 2 + 0.12);
  body.add(lip);

  const skirts = [];
  for (const x of [-1, 1]) {
    const skirt = new THREE.Mesh(cube, trim);
    skirt.scale.set(0.12, 0.16, l * 0.54);
    skirt.position.set(x * (w / 2 + 0.02), ride - 0.32, 0);
    body.add(skirt);
    skirts.push(skirt);
  }

  const wing = [];
  const blade = new THREE.Mesh(cube, trim);
  blade.scale.set(w * 0.98, 0.09, 0.52);
  blade.position.set(0, ride + 0.84, -l / 2 + 0.16);
  body.add(blade);
  wing.push(blade);

  for (const x of [-1, 1]) {
    const post = new THREE.Mesh(cube, trim);
    post.scale.set(0.1, 0.42, 0.14);
    post.position.set(x * w * 0.34, ride + 0.62, -l / 2 + 0.2);
    body.add(post);
    wing.push(post);
  }

  const arches = [];
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      const arch = new THREE.Mesh(cube, paint);
      arch.scale.set(0.16, 0.32, 1.06);
      arch.position.set(x * (w / 2 + 0.09), spec.wheel + 0.3, z * (l / 2 - 0.95));
      body.add(arch);
      arches.push(arch);
    }
  }

  const kitParts = { lip, skirts, wing, arches, wheels, fitted: {} };
  applyKit(kitParts, kit ?? {});

  // The plate on the back and the line across the bottom of the windscreen,
  // both written on a canvas so the decal bay can paint them again.
  const platePart = decalStrip(256, 64);
  const plateMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.88, 0.24),
    new THREE.MeshBasicMaterial({ map: platePart.texture, transparent: true })
  );
  plateMesh.position.set(0, ride - 0.1, -l / 2 - 0.03);
  plateMesh.rotation.y = Math.PI;
  group.add(plateMesh);

  const linePart = decalStrip(512, 96);
  const lineMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(Math.min(2.4, w - 0.3), 0.26),
    new THREE.MeshBasicMaterial({ map: linePart.texture, transparent: true, depthWrite: false })
  );
  lineMesh.position.set(
    0,
    spec.roof ? ride + 0.26 : ride + 0.4,
    spec.roof ? -0.2 + l * 0.18 + 0.03 : l * 0.02 + 0.09
  );
  group.add(lineMesh);

  const decalParts = { plate: platePart, line: linePart };
  applyDecals(decalParts, decals ?? {});

  // The sticker of the firm that sponsors the car, on each of its doors: a plane
  // down either side, turned out from it, painted where the car stands.
  const leftPart = decalStrip(256, 64);
  const rightPart = decalStrip(256, 64);

  for (const [side, part] of [[-1, leftPart], [1, rightPart]]) {
    const sticker = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(2.2, l * 0.4), 0.32),
      new THREE.MeshBasicMaterial({ map: part.texture, transparent: true, depthWrite: false })
    );
    sticker.position.set(side * (w / 2 + 0.055), ride + 0.02, l * 0.06);
    sticker.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(sticker);
  }

  const sponsorParts = { left: leftPart, right: rightPart };
  applySponsor(sponsorParts, sponsor ?? null);

  // The livery the paint bay can put on: a second colour across the roof and
  // the shoulders or across the sills, a stripe along the doors, and a racing
  // number on them. None of it is on the car until the paint bay puts it there.
  const splitPaint = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accent).lerp(new THREE.Color(0x14121b), 0.32),
    roughness: 0.3,
    metalness: 0.62
  });
  const stripePaint = new THREE.MeshStandardMaterial({
    color: 0xf2eee6, roughness: 0.34, metalness: 0.32
  });

  // Every panel of the livery sits a hair proud of the shell it is laid over, so
  // it is seen on the car rather than fighting with the paint under it.
  const over = (bw, bh, bd, material, x, y, z) => {
    const mesh = new THREE.Mesh(cube, material);
    mesh.scale.set(bw, bh, bd);
    mesh.position.set(x, y, z);
    mesh.visible = false;
    body.add(mesh);
    return mesh;
  };

  const splitHigh = [];
  if (spec.roof) splitHigh.push(over(w - 0.3, 0.1, l * 0.34, splitPaint, 0, ride + 0.72, -0.24));
  splitHigh.push(over(w - 0.14, 0.06, l * 0.3, splitPaint, 0, ride + 0.4, l * 0.26));
  splitHigh.push(over(w - 0.18, 0.06, l * 0.26, splitPaint, 0, ride + 0.39, -l * 0.3));

  const splitLow = over(w + 0.02, 0.18, l + 0.02, splitPaint, 0, ride - 0.14, 0);

  const stripes = { thin: [], thick: [], scalloped: [] };
  const sideStripe = (height, y, key) => {
    for (const side of [-1, 1]) {
      stripes[key].push(over(0.04, height, l * 0.74, stripePaint,
        side * (w / 2 + 0.03), y, -l * 0.02));
    }
  };
  sideStripe(0.06, ride + 0.08, 'thin');
  sideStripe(0.16, ride + 0.07, 'thick');

  // Scallops: a run of chevrons down each side, leaning back over the rear.
  for (const side of [-1, 1]) {
    for (let index = 0; index < 5; index += 1) {
      const chevron = over(0.04, 0.15, 0.3, stripePaint,
        side * (w / 2 + 0.03), ride + 0.07, l * 0.18 - index * l * 0.13);
      chevron.rotation.x = side * 0.7;
      stripes.scalloped.push(chevron);
    }
  }

  // The racing number on each of the doors, written on a canvas the paint bay
  // writes again when another number is picked. It sits outside the arches the
  // wide rims put on, so it is not swallowed by a wheel that flares out.
  const numbers = [];
  for (const side of [-1, 1]) {
    const part = decalStrip(256, 160);
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.42),
      new THREE.MeshBasicMaterial({ map: part.texture, transparent: true, depthWrite: false })
    );
    plane.position.set(side * (w / 2 + 0.21), ride, -l * 0.22);
    plane.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    plane.visible = false;
    group.add(plane);
    numbers.push({ ...part, mesh: plane });
  }

  const liveryParts = { splitHigh, splitLow, stripes, numbers, splitPaint };
  applyLivery(liveryParts, livery ?? {}, accent);

  // The light bar, for a cruiser. The police swap the two colours to flash it.
  let sirenLights = null;
  if (siren) {
    const red = new THREE.Mesh(cube, new THREE.MeshBasicMaterial({ color: 0xff3344 }));
    red.scale.set(0.52, 0.16, 0.34);
    red.position.set(-0.36, ride + 0.78, -0.16);
    body.add(red);

    const blue = new THREE.Mesh(cube, new THREE.MeshBasicMaterial({ color: 0x3366ff }));
    blue.scale.set(0.52, 0.16, 0.34);
    blue.position.set(0.36, ride + 0.78, -0.16);
    body.add(blue);

    sirenLights = [red, blue];
  }

  // Dents: dark crumples that come out of the panels with the hits and stay
  // there until the shop hammers them out.
  const dentMaterial = new THREE.MeshStandardMaterial({
    color: 0x24202a, roughness: 0.95, metalness: 0.15, flatShading: true
  });
  const dentSpots = [
    { x: w / 2 - 0.02, y: ride + 0.1, z: l * 0.26, sx: 0.1, sy: 0.4, sz: 0.75, ry: 0.1, rz: 0.2 },
    { x: -w / 2 + 0.02, y: ride + 0.04, z: -l * 0.18, sx: 0.1, sy: 0.36, sz: 0.7, ry: -0.12, rz: -0.16 },
    { x: 0.52, y: ride + 0.3, z: l / 2 - 0.04, sx: 0.62, sy: 0.3, sz: 0.12, ry: 0.16, rz: 0.1 },
    { x: -0.3, y: ride + 0.32, z: -l / 2 + 0.04, sx: 0.55, sy: 0.28, sz: 0.12, ry: -0.14, rz: -0.12 },
    { x: w / 2 - 0.02, y: ride + 0.08, z: -l * 0.02, sx: 0.1, sy: 0.34, sz: 0.66, ry: 0.08, rz: 0.22 }
  ];

  const dents = dentSpots.map((spot) => {
    const mesh = new THREE.Mesh(cube, dentMaterial);
    mesh.position.set(spot.x, spot.y, spot.z);
    mesh.scale.set(spot.sx, spot.sy, spot.sz);
    mesh.rotation.set(0, spot.ry, spot.rz);
    mesh.visible = false;
    mesh.userData.base = { x: spot.sx, y: spot.sy, z: spot.sz };
    body.add(mesh);
    return mesh;
  });

  // A soft blob under the car: the game casts no real shadows, and a car with
  // nothing under it reads as floating.
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(1, 24),
    new THREE.MeshBasicMaterial({ color: 0x05030a, transparent: true, opacity: 0.42, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  shadow.scale.set(w * 0.52, l * 0.42, 1);
  group.add(shadow);

  // The underglow the paint bay fitted, laid flat under the car.
  const glowMesh = typeof glow === 'number' ? createGlowMesh(glow, w, l) : null;
  if (glowMesh) group.add(glowMesh);

  // Headlight beams: seen at night and in the rain, hidden in daylight. The
  // car turns them on, the weather decides.
  const beams = [];
  const beamMaterial = new THREE.MeshBasicMaterial({
    color: 0xfff0c0,
    transparent: true,
    opacity: 0.1,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  for (const x of [-0.6, 0.6]) {
    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.4, 7, 12, 1, true), beamMaterial);
    beam.rotation.x = Math.PI / 2;
    beam.position.set(x, ride + 0.12, l / 2 + 3.2);
    // Where the pool of light starts, kept so the weather can cut its reach back
    // in the fog without the near end drifting away from the nose.
    beam.userData.baseZ = l / 2 + 3.2;
    beam.visible = false;
    group.add(beam);
    beams.push(beam);
  }

  // Nitrous flames, hidden until the tank opens.
  const flames = [];
  const flameMaterial = new THREE.MeshBasicMaterial({
    color: 0x7df2ff, transparent: true, opacity: 0.85, depthWrite: false
  });
  for (const x of [-0.42, 0.42]) {
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.17, 1.1, 8), flameMaterial);
    flame.rotation.x = -Math.PI / 2;
    flame.position.set(x, ride - 0.3, -l / 2 - 0.45);
    flame.visible = false;
    group.add(flame);
    flames.push(flame);
  }

  // The nitrous purge: a puff of vapour that hangs off the nose when the
  // bottle is shut off after a pull. It is three soft spheres rather than a
  // particle system, and the car grows them and fades them out.
  const puffGeometry = new THREE.SphereGeometry(0.44, 10, 8);
  const purgeMaterial = new THREE.MeshBasicMaterial({
    color: 0xf2f6ff, transparent: true, opacity: 0.5, depthWrite: false
  });
  const purge = new THREE.Group();

  for (const spot of [[-0.36, 0.1, 0.12], [0.36, 0.1, 0.12], [0, 0.22, 0.34]]) {
    const puff = new THREE.Mesh(puffGeometry, purgeMaterial);
    puff.position.set(spot[0], ride + spot[1], l / 2 + spot[2]);
    purge.add(puff);
  }

  purge.visible = false;
  group.add(purge);

  // The pop out of the pipes: a bright flash where each one ends.
  const popGeometry = new THREE.SphereGeometry(0.24, 8, 6);
  const popMaterial = new THREE.MeshBasicMaterial({
    color: 0xffd08a, transparent: true, opacity: 0.9, depthWrite: false
  });
  const pops = [];

  for (const x of [-0.42, 0.42]) {
    const pop = new THREE.Mesh(popGeometry, popMaterial);
    pop.position.set(x, ride - 0.32, -l / 2 - 0.22);
    pop.visible = false;
    group.add(pop);
    pops.push(pop);
  }

  // The chute on the back of a car that came through the line fast: a cloth
  // canopy on its lines over the boot, packed away until it is pulled.
  const chute = new THREE.Group();
  chute.position.set(0, ride + 0.42, -l / 2 - 0.12);

  const chuteMaterial = new THREE.MeshStandardMaterial({
    color: 0xff8a3d, roughness: 0.85, side: THREE.DoubleSide
  });
  const cordMaterial = new THREE.MeshStandardMaterial({ color: 0x241c30, roughness: 0.9 });

  for (const x of [-0.42, -0.16, 0.16, 0.42]) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.1, 4), cordMaterial);
    cord.position.set(x * 0.5, 0.42, -0.45);
    cord.rotation.x = -0.6;
    chute.add(cord);
  }

  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.85, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    chuteMaterial
  );
  canopy.position.set(0, 0.72, -0.9);
  // The mouth of it turned back at the car that is dragging it.
  canopy.rotation.x = -Math.PI / 2;
  chute.add(canopy);

  chute.visible = false;
  group.add(chute);

  return {
    group,
    body,
    wheels,
    flames,
    beams,
    siren: sirenLights,
    dents,
    paint,
    trim,
    headlight,
    glowMesh,
    kit: kitParts,
    decals: decalParts,
    sponsor: sponsorParts,
    livery: liveryParts,
    purge,
    purgeMaterial,
    pops,
    popMaterial,
    chute,
    width: w,
    length: l
  };
}
