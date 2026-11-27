import * as THREE from './vendor/three.module.min.js';

const degrees = Math.PI / 180;
const vector = (x, y, z) => new THREE.Vector3(x, y, z);
const up = vector(0, 1, 0);
const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
const geometryCache = new Map();

const standard = (color, roughness = 0.8, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, ...extra });

function roundedGeometry(width, height, depth, radius) {
  const key = [width, height, depth, radius].join(',');
  if (geometryCache.has(key)) return geometryCache.get(key);

  const geometry = new THREE.BoxGeometry(width, height, depth, 5, 5, 5);
  const positions = geometry.attributes.position;
  const normals = geometry.attributes.normal;
  const extent = [width, height, depth].map(size => Math.max(0, size / 2 - radius));
  const position = vector(0, 0, 0);
  const corner = vector(0, 0, 0);
  const normal = vector(0, 0, 0);

  for (let index = 0; index < positions.count; index += 1) {
    position.fromBufferAttribute(positions, index);
    corner.set(
      clamp(position.x, -extent[0], extent[0]),
      clamp(position.y, -extent[1], extent[1]),
      clamp(position.z, -extent[2], extent[2]),
    );
    normal.copy(position).sub(corner).normalize();
    position.copy(corner).addScaledVector(normal, radius);
    positions.setXYZ(index, position.x, position.y, position.z);
    normals.setXYZ(index, normal.x, normal.y, normal.z);
  }

  geometryCache.set(key, geometry);
  return geometry;
}

function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(x, y, z);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

function box(parent, width, height, depth, radius, material, x, y, z) {
  const geometry = radius
    ? roundedGeometry(width, height, depth, radius)
    : new THREE.BoxGeometry(width, height, depth);
  return mesh(parent, geometry, material, x, y, z);
}

const sphereGeometry = new THREE.SphereGeometry(1, 20, 12);
const unitCylinder = new THREE.CylinderGeometry(1, 1, 1, 12, 1);
const planeGeometry = new THREE.PlaneGeometry(1, 1);

function ball(parent, material, sx, sy, sz, x, y, z) {
  const object = mesh(parent, sphereGeometry, material, x, y, z);
  object.scale.set(sx, sy, sz);
  return object;
}

function cylinder(parent, material, upperRadius, lowerRadius, height, x, y, z) {
  return mesh(parent, new THREE.CylinderGeometry(upperRadius, lowerRadius, height, 24), material, x, y, z);
}

function group(parent, x = 0, y = 0, z = 0) {
  const object = new THREE.Group();
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

function drawTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function generator(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function woodTexture() {
  return drawTexture(1024, 768, (context, width, height) => {
    const random = generator(78);
    const colors = ['#dfba8d', '#e9caa2', '#e1be95', '#edceaa', '#dbb78b', '#e8c49c'];
    context.fillStyle = '#b99a75';
    context.fillRect(0, 0, width, height);
    const boardHeight = 47;

    for (let row = 0; row * boardHeight < height; row += 1) {
      const top = row * boardHeight;
      let left = -136 * (row % 3);

      while (left < width) {
        const length = 255 + random() * 133;
        context.fillStyle = colors[Math.floor(random() * colors.length)];
        context.fillRect(left + 1, top + 1, length - 1.5, boardHeight - 1.2);
        context.save();
        context.beginPath();
        context.rect(left + 2, top + 1, length - 3, boardHeight - 2);
        context.clip();

        for (let line = 0; line < 28; line += 1) {
          const y = top + 1 + random() * (boardHeight - 2);
          const begin = left + random() * length;
          const end = begin + 22 + random() * 200;
          context.strokeStyle = random() > 0.52 ? 'rgba(115,71,37,.09)' : 'rgba(255,249,220,.17)';
          context.lineWidth = 0.55 + random() * 0.85;
          context.beginPath();
          context.moveTo(begin, y);
          context.bezierCurveTo(begin + 44, y + 1.4 * random(), end - 36, y - 1.5 * random(), end, y);
          context.stroke();
        }

        context.restore();
        left += length;
      }
    }
  });
}

function rugTexture() {
  return drawTexture(512, 384, (context, width, height) => {
    const random = generator(91);
    context.fillStyle = '#cec2ab';
    context.fillRect(0, 0, width, height);
    context.strokeStyle = '#e8e0ce';
    context.lineWidth = 4;
    for (const inset of [15, 24, 36]) {
      context.strokeRect(inset, inset, width - inset * 2, height - inset * 2);
    }
    context.strokeStyle = 'rgba(89,79,66,.10)';
    context.lineWidth = 1;
    for (let y = 2; y < height; y += 3) {
      context.beginPath();
      context.moveTo(0, y);
      for (let x = 6; x < width; x += 6) context.lineTo(x, y + random() * 1.8);
      context.stroke();
    }
    for (let index = 0; index < 4300; index += 1) {
      context.fillStyle = index % 4 ? 'rgba(248,238,217,.18)' : 'rgba(104,86,62,.16)';
      context.fillRect(random() * width, random() * height, 1 + random() * 2, 1.5);
    }
  });
}

function viewTexture() {
  return drawTexture(540, 420, (context, width, height) => {
    const gradient = context.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#98c5f4');
    gradient.addColorStop(0.66, '#e6f2ff');
    gradient.addColorStop(1, '#f8fbff');
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
    const glow = context.createRadialGradient(260, 113, 0, 260, 113, 130);
    glow.addColorStop(0, '#fffdf6');
    glow.addColorStop(0.17, 'rgba(255,254,248,.75)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = glow;
    context.fillRect(100, 0, 320, 235);
    context.fillStyle = '#c4d9dc';
    context.beginPath();
    context.moveTo(0, 375);
    context.bezierCurveTo(120, 270, 170, 315, 265, 353);
    context.bezierCurveTo(379, 305, 425, 328, 540, 297);
    context.lineTo(540, height);
    context.lineTo(0, height);
    context.fill();
    context.fillStyle = '#acc7b8';
    context.beginPath();
    context.moveTo(0, 369);
    context.bezierCurveTo(100, 328, 196, 365, 272, 393);
    context.bezierCurveTo(392, 340, 477, 357, 540, 348);
    context.lineTo(540, height);
    context.lineTo(0, height);
    context.fill();
  });
}

function artworkTexture() {
  return drawTexture(256, 304, (context, width, height) => {
    context.fillStyle = '#f2e6d3';
    context.fillRect(0, 0, width, height);
    context.fillStyle = '#cf9863';
    context.beginPath();
    context.arc(158, 96, 35, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#718c8c';
    context.beginPath();
    context.moveTo(25, 245);
    context.quadraticCurveTo(54, 99, 157, 124);
    context.quadraticCurveTo(216, 149, 235, 245);
    context.fill();
    context.fillStyle = '#a9a47e';
    context.beginPath();
    context.moveTo(20, 258);
    context.quadraticCurveTo(102, 174, 165, 207);
    context.quadraticCurveTo(206, 227, 238, 258);
    context.fill();
  });
}

function shadowTexture() {
  return drawTexture(128, 128, (context, width, height) => {
    const gradient = context.createRadialGradient(64, 64, 4, 64, 64, 62);
    gradient.addColorStop(0, 'rgba(28,48,80,.38)');
    gradient.addColorStop(0.45, 'rgba(32,54,88,.23)');
    gradient.addColorStop(1, 'rgba(37,62,99,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
  });
}

function shadow(parent, material, x, y, z, width, depth) {
  const object = mesh(parent, planeGeometry, material, x, y, z);
  object.rotation.x = -Math.PI / 2;
  object.scale.set(width, depth, 1);
  object.castShadow = false;
  object.receiveShadow = false;
  return object;
}

function plant(parent, palette, x, y, z, scale = 1) {
  const model = group(parent, x, y, z);
  model.scale.setScalar(scale);
  cylinder(model, palette.pot, 0.26, 0.198, 0.35, 0, 0.175, 0);
  cylinder(model, palette.potLip, 0.269, 0.269, 0.06, 0, 0.347, 0);
  cylinder(model, palette.soil, 0.237, 0.237, 0.01, 0, 0.379, 0);
  const random = generator(139 + Math.round(scale * 93));

  for (let index = 0; index < 12; index += 1) {
    const angle = index * 2.39996;
    const spread = 0.21 + random() * 0.34;
    const leafHeight = 0.63 + random() * 0.47;
    const base = vector(0, 0.369, 0);
    const tip = vector(Math.sin(angle) * spread, leafHeight, Math.cos(angle) * spread);
    const stem = mesh(model, unitCylinder, palette.stems);
    segment(stem, base, tip, 0.013);
    const leaf = ball(model, palette.leaves[index % 3], 0.105 + random() * 0.043, 0.244, 0.042,
      tip.x * 1.18, tip.y + 0.12, tip.z * 1.18);
    leaf.quaternion.setFromUnitVectors(up, tip.clone().sub(base).setY(0.46).normalize());
  }
  return model;
}

function createPalette() {
  return {
    wall: standard(0xf5f3ed),
    ledge: standard(0xe9e7e0),
    white: standard(0xfdfaf2),
    platform: standard(0xd5e8f8),
    edging: standard(0x8eadd0),
    floor: standard(0xffffff, 0.88, { map: woodTexture() }),
    rug: standard(0xffffff, 1, { map: rugTexture() }),
    walnut: standard(0xa37654),
    oak: standard(0xca9f75),
    darkWood: standard(0x675444),
    fabric: standard(0xece2cf, 1),
    cushion: standard(0xf8eedb, 1),
    pillow: standard(0x8fa9b0, 1),
    ochre: standard(0xe1a870, 1),
    indigo: standard(0x244477, 0.63),
    blue: standard(0x2860eb, 0.6),
    sky: standard(0x8fc3f7, 0.7),
    steel: standard(0x7c8da1, 0.34, { metalness: 0.36 }),
    gold: standard(0xc19d62, 0.42, { metalness: 0.26 }),
    rubber: standard(0x334150, 1),
    pot: standard(0xe2dacc),
    potLip: standard(0xf3e9d7),
    soil: standard(0x514032),
    stems: standard(0x5d8162),
    leaves: [standard(0x527e59), standard(0x709365), standard(0x416d55)],
    shadow: new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }),
  };
}

function buildShell(room, palette) {
  shadow(room, palette.shadow, 0.35, -0.58, 0.35, 11.7, 8.7);
  box(room, 8.49, 0.16, 6.43, 0.075, palette.edging, 0, -0.45, 0);
  box(room, 8.57, 0.39, 6.52, 0.12, palette.platform, 0, -0.27, 0);
  box(room, 8.35, 0.13, 6.30, 0.045, palette.white, 0, -0.055, 0);
  const floor = mesh(room, planeGeometry, palette.floor, 0, 0.015, 0);
  floor.scale.set(8.11, 6.02, 1);
  floor.rotation.x = -Math.PI / 2;
  floor.castShadow = false;

  box(room, 0.15, 3.35, 6.01, 0.04, palette.wall, -4.04, 1.68, 0);
  box(room, 0.19, 0.12, 6.11, 0.035, palette.white, -4.04, 3.35, 0);
  box(room, 8.15, 3.35, 0.17, 0.035, palette.wall, 0, 1.67, -3.02);
  box(room, 8.27, 0.12, 0.18, 0.035, palette.white, 0, 3.35, -3.02);
  box(room, 0.08, 0.12, 5.94, 0.02, palette.ledge, -3.94, 0.08, 0.01);
  box(room, 7.93, 0.13, 0.09, 0.02, palette.ledge, 0, 0.08, -2.91);

  const window = group(room, 1.02, 1.94, -2.88);
  box(window, 4.22, 2.26, 0.1, 0.03, palette.ledge, 0, 0, 0.004);
  const view = mesh(window, planeGeometry, new THREE.MeshBasicMaterial({ map: viewTexture() }), 0, 0, 0.064);
  view.scale.set(3.99, 2.04, 1);
  view.castShadow = false;
  view.receiveShadow = false;
  for (const x of [-2.03, -0.68, 0.68, 2.03]) {
    box(window, 0.072, 2.11, 0.09, 0.023, palette.white, x, 0, 0.092);
  }
  for (const y of [-1.05, 0.08, 1.05]) {
    box(window, 4.11, 0.069, 0.09, 0.022, palette.white, 0, y, 0.092);
  }
  box(window, 4.37, 0.09, 0.24, 0.027, palette.white, 0, -1.09, 0.14);
  const sheen = mesh(window, planeGeometry, new THREE.MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0.17, depthWrite: false,
  }), 1.12, 0.34, 0.12);
  sheen.scale.set(0.12, 1.18, 1);
  sheen.rotation.z = -27 * degrees;
  sheen.castShadow = false;

  const door = group(room, -3.94, 1.3, 1.33);
  door.rotation.y = Math.PI / 2;
  box(door, 1.56, 2.62, 0.09, 0.025, palette.ledge, 0, 0, 0);
  box(door, 1.41, 2.53, 0.085, 0.025, palette.oak, 0, -0.025, 0.064);
  for (const y of [-0.57, 0.53]) {
    box(door, 1.12, 0.84, 0.035, 0.017, palette.walnut, 0, y, 0.113);
    box(door, 1.04, 0.77, 0.026, 0.013, palette.oak, 0, y, 0.132);
  }
  ball(door, palette.gold, 0.05, 0.05, 0.05, 0.51, -0.08, 0.151);

  const art = group(room, -3.928, 2.31, -1.11);
  art.rotation.y = Math.PI / 2;
  box(art, 1.09, 1.31, 0.07, 0.02, palette.walnut, 0, 0, 0);
  const picture = mesh(art, planeGeometry, new THREE.MeshBasicMaterial({ map: artworkTexture() }), 0, 0, 0.04);
  picture.scale.set(0.98, 1.20, 1);
  picture.castShadow = false;
}

function buildFurnishings(room, palette) {
  shadow(room, palette.shadow, -2.95, 0.022, -0.72, 2.6, 4.4);
  const sofa = group(room, -3.03, 0, -0.68);
  sofa.rotation.y = Math.PI / 2;
  for (const x of [-1.34, 1.34]) {
    for (const z of [-0.40, 0.40]) cylinder(sofa, palette.darkWood, 0.048, 0.038, 0.18, x, 0.13, z);
  }
  box(sofa, 3.04, 0.37, 1.16, 0.14, palette.fabric, 0, 0.33, 0);
  box(sofa, 2.98, 0.79, 0.24, 0.11, palette.fabric, 0, 0.71, -0.50);
  for (const x of [-1.39, 1.39]) {
    box(sofa, 0.29, 0.52, 1.15, 0.13, palette.fabric, x, 0.53, 0);
  }
  for (const x of [-0.86, 0, 0.86]) {
    box(sofa, 0.83, 0.20, 0.91, 0.095, palette.cushion, x, 0.55, 0.027);
    const back = box(sofa, 0.83, 0.61, 0.25, 0.119, palette.cushion, x, 0.84, -0.31);
    back.rotation.x = -0.10;
  }
  const pillow = box(sofa, 0.48, 0.47, 0.19, 0.093, palette.pillow, -0.96, 0.87, -0.10);
  pillow.rotation.set(-0.21, 0.10, 0.28);
  const secondPillow = box(sofa, 0.48, 0.42, 0.19, 0.093, palette.ochre, 0.97, 0.84, -0.15);
  secondPillow.rotation.set(-0.18, 0.07, -0.25);
  const throwBlanket = box(sofa, 0.48, 0.055, 0.82, 0.027, palette.pillow, 0.87, 0.662, 0.08);
  throwBlanket.rotation.y = -0.04;

  const rug = mesh(room, planeGeometry, palette.rug, -0.63, 0.023, -0.31);
  rug.scale.set(4.19, 3.34, 1);
  rug.rotation.x = -Math.PI / 2;
  rug.castShadow = false;
  for (const z of [-2.00, 1.38]) {
    for (let index = 0; index < 49; index += 1) {
      box(room, 0.026, 0.012, 0.07, 0, palette.fabric, -2.66 + index * 0.085, 0.027, z);
    }
  }

  shadow(room, palette.shadow, -1.05, 0.03, -0.90, 2.50, 1.69);
  const table = group(room, -1.02, 0, -0.91);
  const top = box(table, 1.67, 0.12, 0.96, 0.059, palette.oak, 0, 0.61, 0);
  top.rotation.y = -0.04;
  for (const x of [-0.62, 0.62]) {
    for (const z of [-0.32, 0.32]) {
      const leg = cylinder(table, palette.walnut, 0.041, 0.029, 0.59, x, 0.30, z);
      leg.rotation.z = x > 0 ? -0.10 : 0.10;
    }
  }
  const books = group(table, -0.40, 0.684, 0.03);
  books.rotation.y = 0.24;
  box(books, 0.43, 0.045, 0.30, 0.015, palette.indigo, 0, 0, 0);
  box(books, 0.39, 0.025, 0.278, 0.01, palette.white, 0, 0.005, 0.012);
  box(books, 0.34, 0.040, 0.255, 0.015, palette.ochre, 0.018, 0.041, -0.015);
  box(books, 0.31, 0.021, 0.230, 0.01, palette.white, 0.018, 0.044, -0.002);
  cylinder(table, palette.white, 0.078, 0.061, 0.094, 0.34, 0.716, -0.13);
  cylinder(table, palette.darkWood, 0.059, 0.059, 0.008, 0.34, 0.764, -0.13);
  const cupHandle = mesh(table, new THREE.TorusGeometry(0.039, 0.009, 8, 18), palette.white, 0.421, 0.72, -0.13);
  cupHandle.rotation.y = 0.24;

  shadow(room, palette.shadow, 2.45, 0.028, -2.34, 2.32, 1.36);
  const consoleTable = group(room, 2.30, 0, -2.32);
  for (const x of [-0.7, 0.7]) {
    for (const z of [-0.25, 0.25]) box(consoleTable, 0.095, 0.75, 0.095, 0.035, palette.darkWood, x, 0.40, z);
  }
  box(consoleTable, 1.64, 0.38, 0.64, 0.037, palette.oak, 0, 0.68, 0);
  box(consoleTable, 1.72, 0.09, 0.70, 0.04, palette.walnut, 0, 0.91, 0);
  for (const x of [-0.39, 0.39]) {
    box(consoleTable, 0.74, 0.30, 0.027, 0.013, palette.walnut, x, 0.68, 0.33);
    box(consoleTable, 0.22, 0.041, 0.04, 0.018, palette.gold, x, 0.71, 0.362);
  }
  for (let index = 0; index < 3; index += 1) {
    box(consoleTable, 0.43, 0.067, 0.33, 0.031, index % 2 ? palette.pillow : palette.white,
      0.39 + index * 0.01, 0.974 + index * 0.066, -0.055);
  }
  const vase = cylinder(consoleTable, palette.white, 0.105, 0.136, 0.26, -0.55, 1.08, -0.02);
  vase.rotation.z = -0.04;
  cylinder(consoleTable, palette.pot, 0.060, 0.07, 0.08, -0.55, 1.22, -0.02);

  shadow(room, palette.shadow, 3.36, 0.026, -1.38, 1.7, 1.7);
  plant(room, palette, 3.46, 0.018, -1.76, 1.40);
  plant(room, palette, -2.83, 0.018, -2.36, 0.91);

  const lamp = group(room, -1.68, 0, -2.49);
  cylinder(lamp, palette.gold, 0.25, 0.27, 0.068, 0, 0.05, 0);
  cylinder(lamp, palette.gold, 0.018, 0.02, 1.75, 0, 0.94, 0);
  const shade = cylinder(lamp, standard(0xf5dfba, 0.96, { emissive: 0xf2b96d, emissiveIntensity: 0.08 }),
    0.27, 0.38, 0.38, 0, 1.85, 0);
  shade.castShadow = false;
  ball(lamp, standard(0xffe6bc, 0.65, { emissive: 0xffdeb0, emissiveIntensity: 0.25 }), 0.10, 0.072, 0.10, 0, 1.67, 0);

  const slantedSun = new THREE.MeshBasicMaterial({ color: 0xfff7e8, transparent: true, opacity: 0.17, depthWrite: false });
  for (const x of [0.66, 1.43, 2.20]) {
    const light = mesh(room, planeGeometry, slantedSun, x, 0.038, -0.80);
    light.rotation.set(-Math.PI / 2, 0, -0.41);
    light.scale.set(0.66, 2.45, 1);
    light.castShadow = false;
  }
}

function basket(parent, palette) {
  const caddy = group(parent);
  box(caddy, 0.49, 0.25, 0.31, 0.08, palette.blue, 0, 0.14, 0);
  box(caddy, 0.51, 0.07, 0.33, 0.034, palette.indigo, 0, 0.25, 0);
  box(caddy, 0.44, 0.018, 0.25, 0.009, palette.indigo, 0, 0.282, 0);
  for (const x of [-0.19, 0.19]) {
    box(caddy, 0.031, 0.19, 0.035, 0.015, palette.sky, x, 0.34, 0);
  }
  box(caddy, 0.40, 0.034, 0.035, 0.015, palette.sky, 0, 0.435, 0);
  const bottle = box(caddy, 0.12, 0.20, 0.125, 0.042, palette.white, -0.09, 0.35, 0.045);
  bottle.rotation.z = 0.09;
  box(caddy, 0.06, 0.08, 0.06, 0.022, palette.blue, -0.105, 0.47, 0.045);
  box(caddy, 0.14, 0.045, 0.07, 0.021, palette.blue, -0.079, 0.509, 0.048);
  box(caddy, 0.15, 0.11, 0.15, 0.030, palette.ochre, 0.11, 0.32, 0.050);
  return caddy;
}

function buildWorker(room, palette, { shirt, skin, hair, trousers, cap, bun }) {
  const root = group(room);
  const upper = group(root, 0, 0.794, 0);
  const material = {
    shirt: standard(shirt),
    skin: standard(skin),
    hair: standard(hair),
    trousers: standard(trousers),
    cap: standard(cap),
    glove: standard(0xe1ebef),
    shoe: standard(0xebf0f1),
    eyes: standard(0x2b2a29),
    lips: standard(0xb27a69),
  };
  shadow(root, palette.shadow, 0, 0.032, 0.01, 0.87, 0.71);
  box(upper, 0.46, 0.51, 0.28, 0.12, material.shirt, 0, 0.18, 0);
  const panel = box(upper, 0.27, 0.32, 0.045, 0.021, material.shirt, 0, 0.21, 0.148);
  panel.material = standard(bun ? 0x6e9cca : 0x3780ee);
  box(upper, 0.081, 0.034, 0.023, 0.010, palette.white, 0.117, 0.316, 0.147);
  box(upper, 0.051, 0.009, 0.024, 0.004, palette.sky, 0.117, 0.316, 0.159);
  box(upper, 0.449, 0.088, 0.285, 0.043, material.trousers, 0, -0.018, 0);
  cylinder(upper, material.skin, 0.067, 0.079, 0.12, 0, 0.454, 0.012);

  const head = group(upper, 0, 0.597, 0.019);
  ball(head, material.hair, 0.166, 0.173, 0.154, 0, 0.017, -0.034);
  ball(head, material.skin, 0.146, 0.157, 0.139, 0, 0, 0.02);
  for (const side of [-1, 1]) {
    ball(head, material.skin, 0.033, 0.047, 0.025, side * 0.141, -0.005, 0.02);
    ball(head, material.eyes, 0.0135, 0.016, 0.008, side * 0.052, 0.015, 0.151);
    const brow = box(head, 0.041, 0.009, 0.009, 0.004, material.hair, side * 0.052, 0.041, 0.145);
    brow.rotation.z = side * -0.10;
  }
  ball(head, material.skin, 0.026, 0.031, 0.029, 0, -0.015, 0.156);
  ball(head, material.lips, 0.032, 0.008, 0.005, 0, -0.061, 0.147);
  if (bun) {
    ball(head, material.hair, 0.102, 0.105, 0.093, 0, 0.036, -0.157);
    const lock = ball(head, material.hair, 0.143, 0.066, 0.093, 0.003, 0.110, 0.072);
    lock.rotation.z = -0.22;
    const headband = ball(head, material.cap, 0.160, 0.032, 0.147, 0, 0.097, 0.009);
    headband.rotation.x = -0.24;
  } else {
    ball(head, material.cap, 0.173, 0.112, 0.164, 0, 0.115, -0.015);
    const brim = ball(head, material.cap, 0.142, 0.023, 0.104, 0, 0.091, 0.143);
    brim.rotation.x = 0.06;
  }

  const arms = [];
  const legs = [];
  for (const side of [-1, 1]) {
    arms.push({
      side,
      shoulder: ball(root, material.shirt, 0.102, 0.103, 0.101),
      sleeve: mesh(root, unitCylinder, material.shirt),
      elbow: ball(root, material.skin, 0.064, 0.064, 0.064),
      forearm: mesh(root, unitCylinder, material.skin),
      hand: ball(root, material.glove, 0.069, 0.075, 0.062),
    });
    legs.push({
      side,
      thigh: mesh(root, unitCylinder, material.trousers),
      shin: mesh(root, unitCylinder, material.trousers),
      knee: ball(root, material.trousers, 0.092, 0.092, 0.092),
      foot: box(root, 0.179, 0.132, 0.296, 0.063, material.shoe),
      sole: box(root, 0.181, 0.038, 0.291, 0.018, palette.indigo),
    });
  }

  return { root, upper, head, arms, legs };
}

function segment(object, from, to, radius) {
  object.position.copy(from).lerp(to, 0.5);
  const delta = to.clone().sub(from);
  object.scale.set(radius, Math.max(0.001, delta.length()), radius);
  object.quaternion.setFromUnitVectors(up, delta.normalize());
}

function poseWorker(worker, pose) {
  const { x, z, yaw, lean, bob, stride, glance, left, right } = pose;
  worker.root.position.set(x, 0, z);
  worker.root.rotation.y = yaw;
  worker.upper.position.set(0, 0.792 + bob, 0);
  worker.upper.rotation.x = lean;
  worker.head.rotation.set(-lean * 0.40, glance, 0);
  worker.upper.updateMatrix();
  for (const leg of worker.legs) {
    const side = leg.side;
    const hip = vector(side * 0.13, -0.019, 0).applyMatrix4(worker.upper.matrix);
    const foot = vector(side * 0.137, 0.104 + Math.max(0, stride * side * 0.39), stride * side);
    const knee = hip.clone().lerp(foot, 0.53);
    knee.z += 0.028 + Math.abs(stride) * 0.16;
    segment(leg.thigh, hip, knee, 0.104);
    segment(leg.shin, knee, foot, 0.086);
    leg.knee.position.copy(knee);
    leg.foot.position.copy(foot).add(vector(0, -0.022, 0.058));
    leg.sole.position.copy(leg.foot.position).add(vector(0, -0.050, 0));
  }
  for (const arm of worker.arms) {
    const side = arm.side;
    const shoulder = vector(side * 0.242, 0.343, 0.012).applyMatrix4(worker.upper.matrix);
    const hand = vector(...(side === -1 ? left : right));
    const elbow = shoulder.clone().lerp(hand, 0.54);
    elbow.x += side * 0.074;
    elbow.z -= 0.065;
    arm.shoulder.position.copy(shoulder);
    arm.elbow.position.copy(elbow);
    arm.hand.position.copy(hand);
    segment(arm.sleeve, shoulder, elbow, 0.075);
    segment(arm.forearm, elbow, hand, 0.052);
  }
}

function buildVacuum(room, worker, palette) {
  const canister = group(room);
  shadow(canister, palette.shadow, 0, 0.031, 0, 1.05, 0.69);
  box(canister, 0.55, 0.29, 0.53, 0.12, palette.blue, 0, 0.19, 0);
  box(canister, 0.42, 0.105, 0.44, 0.052, palette.indigo, 0, 0.32, 0);
  box(canister, 0.17, 0.034, 0.082, 0.016, palette.sky, 0, 0.39, 0.067);
  for (const side of [-1, 1]) {
    const wheel = cylinder(canister, palette.rubber, 0.13, 0.13, 0.055, side * 0.277, 0.145, 0.064);
    wheel.rotation.z = Math.PI / 2;
    const cap = cylinder(canister, palette.steel, 0.062, 0.062, 0.029, side * 0.302, 0.145, 0.064);
    cap.rotation.z = Math.PI / 2;
  }
  box(canister, 0.11, 0.09, 0.113, 0.043, palette.rubber, 0, 0.32, 0.235);
  const wand = mesh(worker.root, unitCylinder, palette.steel);
  const handle = mesh(worker.root, unitCylinder, palette.indigo);
  const head = group(worker.root);
  box(head, 0.39, 0.09, 0.25, 0.043, palette.indigo, 0, 0, 0);
  box(head, 0.34, 0.039, 0.073, 0.019, palette.sky, 0, 0.043, 0.038);
  const hose = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(Array.from({ length: 30 }, () => vector(0, 0, 0))),
    new THREE.LineBasicMaterial({ color: 0x364c69, transparent: true, opacity: 0.82 }),
  );
  hose.frustumCulled = false;
  room.add(hose);
  return { canister, wand, handle, head, hose };
}

function createEffect(room, color, radius) {
  const material = new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide,
  });
  const ring = mesh(room, new THREE.RingGeometry(radius, radius + 0.016, 72), material, 0, 0.052, 0);
  ring.rotation.x = -Math.PI / 2;
  ring.castShadow = false;
  return ring;
}

function buildGlints(room) {
  const random = generator(156);
  return Array.from({ length: 18 }, (_, index) => {
    const object = group(room);
    const material = new THREE.MeshBasicMaterial({
      color: index % 3 ? 0xffffff : 0x98ceff, transparent: true, depthWrite: false, opacity: 0,
    });
    const horizontal = box(object, 0.27, 0.025, 0.020, 0.009, material, 0, 0, 0);
    const vertical = box(object, 0.025, 0.27, 0.020, 0.009, material, 0, 0, 0);
    horizontal.castShadow = false;
    vertical.castShadow = false;
    return { object, material, x: random(), y: random(), z: random(), offset: random() };
  });
}

function buildRoom(scene) {
  const room = group(scene);
  const palette = createPalette();
  buildShell(room, palette);
  buildFurnishings(room, palette);

  const cleaner = buildWorker(room, palette, {
    shirt: 0x2f69d5, skin: 0xdcb191, hair: 0x51382c, trousers: 0x243b66, cap: 0xeef0e9,
  });
  const assistant = buildWorker(room, palette, {
    shirt: 0x79a8d4, skin: 0xbe845e, hair: 0x483327, trousers: 0x345677, cap: 0x377cec, bun: true,
  });
  const carriedBasket = basket(cleaner.root, palette);
  const floorBasket = basket(room, palette);
  floorBasket.position.set(-2.47, 0.023, 1.78);
  floorBasket.rotation.y = -0.24;
  const vacuum = buildVacuum(room, cleaner, palette);
  const cloth = box(cleaner.root, 0.235, 0.035, 0.177, 0.015, palette.sky, 0, 0, 0);
  const clipboard = group(cleaner.root);
  box(clipboard, 0.281, 0.37, 0.045, 0.022, palette.indigo, 0, 0, 0);
  box(clipboard, 0.231, 0.306, 0.013, 0.006, palette.white, 0, 0, 0.029);
  box(clipboard, 0.110, 0.034, 0.028, 0.014, palette.steel, 0, 0.157, 0.039);
  for (let index = 0; index < 4; index += 1) {
    box(clipboard, 0.134, 0.013, 0.006, 0.002, palette.sky, 0.022, 0.085 - index * 0.045, 0.038);
    box(clipboard, 0.017, 0.017, 0.006, 0.002, palette.blue, -0.079, 0.085 - index * 0.045, 0.038);
  }
  const assistantCloth = box(assistant.root, 0.190, 0.027, 0.193, 0.013, palette.ochre, 0, 0, 0);
  const towels = group(assistant.root);
  for (let index = 0; index < 4; index += 1) {
    box(towels, 0.46 - index * 0.01, 0.071, 0.32 - index * 0.005, 0.034,
      index % 2 ? palette.pillow : palette.white, index * 0.006, index * 0.064, 0);
  }
  const ring = createEffect(room, 0x528bfd, 0.31);
  const glints = buildGlints(room);
  return {
    room, cleaner, assistant, vacuum, cloth, assistantCloth, carriedBasket, floorBasket, clipboard, towels, ring, glints,
  };
}

const smoothstep = value => {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
};

function makePose(x, z, yaw, options = {}) {
  return {
    x, z, yaw, lean: 0, bob: 0, stride: 0, glance: 0,
    left: [-0.33, 0.735, 0.11],
    right: [0.33, 0.735, 0.11],
    ...options,
  };
}

function blendPose(oldPose, nextPose, amount) {
  const mixed = {};
  for (const key of ['x', 'z', 'yaw', 'lean', 'bob', 'stride', 'glance']) {
    const delta = key === 'yaw'
      ? Math.atan2(Math.sin(nextPose.yaw - oldPose.yaw), Math.cos(nextPose.yaw - oldPose.yaw))
      : nextPose[key] - oldPose[key];
    mixed[key] = oldPose[key] + delta * amount;
  }
  mixed.left = oldPose.left.map((value, index) => lerp(value, nextPose.left[index], amount));
  mixed.right = oldPose.right.map((value, index) => lerp(value, nextPose.right[index], amount));
  return mixed;
}

function choreography(phase, progress, clock) {
  const wave = Math.sin(clock * 2.2);
  const walking = Math.sin(progress * 23 + clock * 1.3);
  const distance = smoothstep(progress);
  if (phase === 0) {
    const step = Math.sin(progress * Math.PI);
    return [
      makePose(lerp(-2.31, -0.73, distance), lerp(1.76, 1.4, distance), lerp(0.88, 0.42, distance), {
        bob: Math.abs(walking) * 0.026 * step,
        stride: walking * 0.14 * step,
        glance: 0.16 + wave * 0.15,
        left: [-0.40, 0.74 + walking * 0.018, 0.14],
        right: [0.33, 0.77, 0.10 - walking * 0.14 * step],
      }),
      makePose(lerp(-0.71, 1.54, distance), lerp(2.09, 1.1, distance), lerp(1.02, -0.28, distance), {
        bob: Math.abs(walking) * 0.024 * step,
        stride: -walking * 0.12 * step,
        glance: -0.17 + wave * 0.12,
        left: [-0.33, 0.76, 0.14 + walking * 0.13 * step],
        right: [0.31, 0.79, 0.18 - walking * 0.13 * step],
      }),
    ];
  }
  if (phase === 1) {
    const sweep = Math.sin(progress * 8.6 + clock * 1.8);
    return [
      makePose(lerp(-0.70, 1.32, distance), 1.28 + sweep * 0.096, 0.80 + sweep * 0.14, {
        lean: 0.12 + 0.05 * sweep,
        stride: 0.13 * sweep,
        bob: 0.007 * sweep,
        glance: -0.17 + 0.08 * sweep,
        left: [-0.31, 0.79, 0.18 - sweep * 0.08],
        right: [0.33 + sweep * 0.06, 0.78 + sweep * 0.045, 0.43 + sweep * 0.11],
      }),
      makePose(2.55, -0.51 - distance * 0.45, -0.28 - distance * 1.12, {
        lean: 0.09,
        bob: wave * 0.008,
        glance: 0.15 + wave * 0.16,
        left: [-0.22, 0.91 + wave * 0.045, 0.29],
        right: [0.36, 0.82, 0.15],
      }),
    ];
  }
  if (phase === 2) {
    const scrub = Math.sin(progress * 12 + clock * 2.1);
    const wipe = Math.sin(progress * 13 + clock * 2.6 + 0.8);
    return [
      makePose(1.12 + distance * 0.20, -1.48, 2.16 + 0.12 * scrub, {
        lean: 0.17 + 0.08 * scrub,
        stride: 0.055,
        glance: -0.11 + 0.13 * scrub,
        left: [-0.26, 0.86, 0.285],
        right: [0.24 + scrub * 0.22, 0.97, 0.49 + scrub * 0.072],
      }),
      makePose(-0.54 + distance * 0.28, 0.02, 3.55 - 0.13 * wipe, {
        lean: 0.26 + 0.045 * wipe,
        stride: -0.095,
        glance: -0.09,
        left: [-0.25, 0.77, 0.28],
        right: [0.25 + wipe * 0.12, 0.71, 0.62 + wipe * 0.12],
      }),
    ];
  }

  const review = Math.sin(progress * 7 + clock * 1.3);
  const fold = Math.sin(progress * 8 + clock * 1.9);
  return [
    makePose(0.14 + distance * 0.26, 1.26, 0.36 - distance * 0.21, {
      bob: 0.01 * wave,
      lean: 0.035,
      glance: -0.10 + review * 0.19,
      left: [-0.23, 0.89, 0.27],
      right: [0.11 + review * 0.075, 1.00 + review * 0.045, 0.31],
    }),
    makePose(1.62 + distance * 0.32, 0.82, 0.27, {
      bob: 0.01 * wave,
      glance: -0.20 + fold * 0.12,
      left: [-0.26, 0.92 + fold * 0.036, 0.32],
      right: [0.25, 0.93 - fold * 0.036, 0.31],
    }),
  ];
}

function updateVacuum(vacuum, cleaner, pose, phase, progress, clock) {
  const working = phase === 1;
  vacuum.head.visible = working;
  vacuum.wand.visible = working;
  vacuum.handle.visible = working;
  vacuum.hose.visible = working;
  vacuum.canister.visible = phase > 0;
  const sweep = Math.sin(progress * 8.6 + clock * 1.8);

  if (!working) {
    vacuum.canister.position.set(3.15, 0, 1.78);
    vacuum.canister.rotation.y = -0.26;
    return;
  }

  const hand = vector(...pose.right);
  const front = vector(0.34 + sweep * 0.15, 0.089, 1.02 + sweep * 0.20);
  const gripTip = hand.clone().lerp(front, 0.18);
  segment(vacuum.handle, hand, gripTip, 0.051);
  segment(vacuum.wand, gripTip, front, 0.024);
  vacuum.head.position.copy(front);
  vacuum.head.rotation.y = sweep * 0.26;
  vacuum.canister.position.set(pose.x - 0.82, 0, pose.z - 0.49 + sweep * 0.11);
  vacuum.canister.rotation.y = 0.41 + sweep * 0.18;

  const hoseStart = vacuum.canister.position.clone().add(vector(0.09, 0.32, 0.22));
  cleaner.root.updateWorldMatrix(true, false);
  const hoseEnd = cleaner.root.localToWorld(hand.clone().add(vector(0.04, -0.04, -0.08)));
  const curve = new THREE.CubicBezierCurve3(
    hoseStart,
    hoseStart.clone().add(vector(-0.47, 0.11, 0.19)),
    hoseEnd.clone().add(vector(-0.57, -0.54, -0.22)),
    hoseEnd,
  );
  const attribute = vacuum.hose.geometry.attributes.position;
  for (let index = 0; index < attribute.count; index += 1) {
    const point = curve.getPoint(index / (attribute.count - 1));
    attribute.setXYZ(index, point.x, point.y, point.z);
  }
  attribute.needsUpdate = true;
}

function updateScene(state, camera, phase, progress, clock, poses, steadyEffects) {
  const [lead, partner] = poses;
  poseWorker(state.cleaner, lead);
  poseWorker(state.assistant, partner);

  state.carriedBasket.visible = phase === 0;
  state.floorBasket.visible = phase > 0;
  state.carriedBasket.position.set(lead.left[0], lead.left[1] - 0.43, lead.left[2]);
  state.carriedBasket.rotation.set(Math.sin(clock * 3) * 0.035, -0.12, Math.sin(clock * 2.4) * 0.09);
  updateVacuum(state.vacuum, state.cleaner, lead, phase, progress, clock);

  state.cloth.visible = phase === 2;
  state.cloth.position.set(lead.right[0], lead.right[1] - 0.046, lead.right[2] + 0.022);
  state.cloth.rotation.y = Math.sin(clock * 3.4 + progress * 12) * 0.27;
  state.assistantCloth.visible = phase === 2;
  state.assistantCloth.position.set(partner.right[0], partner.right[1] - 0.043, partner.right[2] + 0.045);
  state.assistantCloth.rotation.y = Math.sin(clock * 4) * 0.23;

  state.clipboard.visible = phase === 3;
  state.clipboard.position.set(-0.121, 0.968 + Math.sin(clock * 1.3) * 0.018, 0.30);
  state.clipboard.rotation.set(-0.56, 0.035, -0.13);
  state.towels.visible = phase === 3;
  state.towels.position.set(0, Math.min(partner.left[1], partner.right[1]) - 0.025, 0.36);
  state.towels.rotation.set(0, Math.sin(progress * 6 + clock * 1.1) * 0.12, Math.sin(clock * 2.0) * 0.073);

  const pulse = steadyEffects ? 0.36 : (clock * 0.78 + progress * 2.6) % 1;
  state.ring.visible = phase < 3;
  state.ring.position.x = phase === 0 ? lead.x : phase === 1 ? lead.x + 0.76 : 2.39;
  state.ring.position.z = phase === 0 ? lead.z : phase === 1 ? lead.z + 0.58 : -2.28;
  state.ring.scale.setScalar(1.10 + pulse * 1.66);
  state.ring.material.opacity = (1 - pulse) * 0.45;

  for (const glint of state.glints) {
    const interval = ((steadyEffects ? 0 : clock * 0.61 + progress * 2) + glint.offset) % 1;
    const visibility = Math.max(0, 1 - Math.abs(interval - 0.48) * 3.3);
    glint.object.visible = phase >= 2;
    glint.object.position.set(
      phase === 2 ? -0.94 + glint.x * 3.58 : -2.25 + glint.x * 5.18,
      phase === 2 ? 0.70 + glint.y * 0.69 : 0.55 + glint.y * 1.67,
      phase === 2 ? -2.61 + glint.z * 2.38 : -1.95 + glint.z * 4.3,
    );
    glint.object.quaternion.copy(camera.quaternion);
    glint.object.rotateZ(interval * 0.52);
    glint.object.scale.setScalar((0.16 + visibility * 0.43) * (0.65 + glint.x));
    glint.material.opacity = visibility * (steadyEffects ? 0.32 : phase === 3 ? 0.98 : 0.73);
  }
}

function setLights(scene, dynamicShadows) {
  scene.add(new THREE.HemisphereLight(0xf9fbff, 0xc9a98c, 2.32));
  const key = new THREE.DirectionalLight(0xffeddb, 3.0);
  key.position.set(1.2, 8.9, 2.4);
  key.target.position.set(-0.7, 0, 0);
  key.castShadow = dynamicShadows;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -6.0;
  key.shadow.camera.right = 6.0;
  key.shadow.camera.top = 5.3;
  key.shadow.camera.bottom = -5.3;
  key.shadow.camera.near = 0.2;
  key.shadow.camera.far = 21;
  key.shadow.bias = -0.00048;
  key.shadow.normalBias = 0.022;
  key.shadow.radius = 3;
  scene.add(key, key.target);

  const fill = new THREE.DirectionalLight(0xc0dbff, 1.14);
  fill.position.set(6, 5, -4);
  scene.add(fill);

  const front = new THREE.DirectionalLight(0xf4f8ff, 0.56);
  front.position.set(0, 2.6, 9);
  scene.add(front);
}

export function mountScene(host) {
  if (!host) return null;
  const pointerTarget = host.closest('[data-workflow-stage]') || host;
  const prefersLessMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const touchScreen = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
  const dynamicShadows = !touchScreen;
  let renderer;

  try {
    const canvas = document.createElement('canvas');
    const options = { alpha: true, antialias: true, powerPreference: 'low-power' };
    const context = canvas.getContext('webgl2', options) || canvas.getContext('webgl', options);
    if (!context) throw new Error('WebGL unavailable');
    renderer = new THREE.WebGLRenderer({ canvas, context, ...options });
  } catch {
    host.classList.add('scene-fallback');
    return null;
  }

  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'display:block;width:100%;height:100%;pointer-events:none';
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.89;
  renderer.shadowMap.enabled = dynamicShadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearAlpha(0);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-7, 7, 7, -7, 0.01, 55);
  setLights(scene, dynamicShadows);
  const state = buildRoom(scene);
  host.append(canvas);
  host.classList.add('scene-ready');

  let width = 0;
  let height = 0;
  let progress = 0;
  let displayedProgress = 0;
  let selectedPhase = 0;
  let oldPhase = 0;
  let oldProgress = 0;
  let transitionStart = 0;
  let visible = true;
  let frame = 0;
  let clock = 0;
  let lastTime = 0;
  let lastPaint = 0;
  let pointerX = 0;
  let pointerY = 0;
  let cameraPointerX = 0;
  let cameraPointerY = 0;
  let stopped = false;

  function schedule() {
    if (!frame && visible && !document.hidden && !stopped) frame = requestAnimationFrame(draw);
  }

  function resize() {
    const nextWidth = host.clientWidth;
    const nextHeight = host.clientHeight;
    if (!nextWidth || !nextHeight || (nextWidth === width && nextHeight === height)) return;

    width = nextWidth;
    height = nextHeight;
    const ratioLimit = touchScreen ? 1.25 : (width < 520 ? 1.35 : 1.65);
    const pixelRatio = Math.min(window.devicePixelRatio || 1, ratioLimit);
    if (renderer.getPixelRatio() !== pixelRatio) renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    schedule();
  }

  function draw(now) {
    frame = 0;
    if (!width || !height || stopped || !visible || document.hidden) return;
    const reduced = prefersLessMotion.matches;
    if (!reduced && now - lastPaint < 1000 / (width < 550 ? 32 : 42)) {
      schedule();
      return;
    }
    lastPaint = now;
    const delta = lastTime ? Math.min((now - lastTime) / 1000, 0.067) : 0;
    lastTime = now;
    if (!reduced) clock += delta * 1.36;

    const phaseProgress = clamp(progress * 4 - selectedPhase, 0, 1);
    displayedProgress = reduced ? phaseProgress : lerp(displayedProgress, phaseProgress, 0.16);
    cameraPointerX = reduced ? 0 : lerp(cameraPointerX, pointerX, 0.09);
    cameraPointerY = reduced ? 0 : lerp(cameraPointerY, pointerY, 0.09);
    const aspect = width / height;
    const fullHeight = Math.max(10.15, 12.08 / aspect);
    const drift = reduced ? 0 : Math.sin(clock * 0.35) * 0.12;
    const viewShift = reduced ? 0 : (progress - 0.5) * 0.37;
    camera.left = -fullHeight * aspect / 2;
    camera.right = fullHeight * aspect / 2;
    camera.top = fullHeight / 2;
    camera.bottom = -fullHeight / 2;
    camera.position.set(8.5 + cameraPointerX * 0.66 + drift + viewShift, 7.1 + cameraPointerY * 0.50, 10.1 - viewShift);
    camera.lookAt(0, 0.86, -0.13);
    camera.updateProjectionMatrix();

    const elapsed = transitionStart ? now - transitionStart : 1000;
    const transition = reduced ? 1 : smoothstep(elapsed / 580);
    let poses = choreography(selectedPhase, reduced ? Math.max(displayedProgress, 0.31) : displayedProgress, reduced ? 0.31 : clock);
    if (transition < 1) {
      const previous = choreography(oldPhase, oldProgress, clock);
      poses = poses.map((pose, index) => blendPose(previous[index], pose, transition));
    }
    updateScene(state, camera, selectedPhase, displayedProgress, reduced ? 0.31 : clock, poses, touchScreen || reduced);
    renderer.render(scene, camera);
    if (!reduced) schedule();
  }

  function onPointer(event) {
    if (prefersLessMotion.matches || !finePointer.matches) return;
    const bounds = host.getBoundingClientRect();
    pointerX = clamp((event.clientX - bounds.left) / bounds.width * 2 - 1, -1, 1);
    pointerY = clamp((event.clientY - bounds.top) / bounds.height * 2 - 1, -1, 1);
  }

  function resetPointer() {
    pointerX = 0;
    pointerY = 0;
  }

  function onVisibility() {
    lastTime = 0;
    schedule();
  }

  function onContextLost(event) {
    event.preventDefault();
    stopped = true;
    canvas.style.visibility = 'hidden';
    host.classList.remove('scene-ready');
    host.classList.add('scene-fallback');
  }

  function onContextRestored() {
    stopped = false;
    canvas.style.visibility = '';
    host.classList.remove('scene-fallback');
    host.classList.add('scene-ready');
    onVisibility();
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    onVisibility();
  }, { rootMargin: '120px' });
  visibilityObserver.observe(host);
  pointerTarget.addEventListener('pointermove', onPointer, { passive: true });
  pointerTarget.addEventListener('pointerleave', resetPointer);
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);
  document.addEventListener('visibilitychange', onVisibility);
  prefersLessMotion.addEventListener('change', onVisibility);
  resize();

  return {
    setProgress(value, phase) {
      progress = clamp(Number.isFinite(value) ? value : 0, 0, 1);
      const nextPhase = Number.isFinite(phase) ? clamp(Math.floor(phase), 0, 3) : Math.min(3, Math.floor(progress * 4));
      if (nextPhase !== selectedPhase) {
        oldPhase = selectedPhase;
        oldProgress = displayedProgress;
        selectedPhase = nextPhase;
        displayedProgress = clamp(progress * 4 - selectedPhase, 0, 1);
        transitionStart = performance.now();
      }
      schedule();
    },
    destroy() {
      stopped = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      pointerTarget.removeEventListener('pointermove', onPointer);
      pointerTarget.removeEventListener('pointerleave', resetPointer);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      document.removeEventListener('visibilitychange', onVisibility);
      prefersLessMotion.removeEventListener('change', onVisibility);
      const geometries = new Set();
      const materials = new Set();
      scene.traverse(object => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) materials.add(object.material);
      });
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) {
        material.map?.dispose();
        material.dispose();
      }
      renderer.dispose();
      host.classList.remove('scene-ready', 'scene-fallback');
      canvas.remove();
    },
  };
}
