// Cheap, collision-free distant scenery beyond the play area, so the land past the fences is not
// empty flat grass (criterion 4, and it shows in the title, stealth and outdoor shots). It rings the
// stage with rolling hills and patchwork fields, autumn tree lines, a silo and a windmill, a winding
// river with a plank bridge, a dirt road leading away and a drifting flock of crows. Everything is
// built from the shared toon geometries as a few InstancedMeshes plus a handful of singletons, so it
// adds only a dozen draw calls and no per-frame cost (it is static; the drifting leaves add the life).
// Indoor stages instead paint the same farm vista onto their window panes (see farmVistaTexture).
import * as THREE from 'three';
import { createRng } from '../core/rng.js';
import { shapes, addPart } from './toon-kit.js';

// A hashed seed per stage id, so each stage's scatter is fixed (deterministic screenshots).
function seedOf(id) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// Theme tints: the farm/cornfield read warm, the night finale cool and dim.
const TINTS = {
  warm: {
    hills: [0x8fa548, 0x9db352, 0x7d9340],
    fields: [0xc9b16a, 0x9fae4e, 0xb98b3f, 0x8a9a44],
    foliage: [0xc85f2a, 0xe0953a, 0xa8471f, 0x7f8a34],
    trunk: 0x6b4a2e, silo: 0xb5472f, cap: 0x8a8f94, mill: 0xe4d2ad, water: 0x4f87a8,
    road: 0xb79a63, crow: 0x241c22,
  },
  night: {
    hills: [0x3a4258, 0x323a52, 0x2e3850],
    fields: [0x3c4152, 0x343d4e, 0x2f3748, 0x414a5c],
    foliage: [0x3a2e3e, 0x463848, 0x2e2a3c, 0x384034],
    trunk: 0x241e28, silo: 0x5a3a40, cap: 0x4a4e60, mill: 0x6a6480, water: 0x2a3a5a,
    road: 0x4a4458, crow: 0x15121c,
  },
};

function toonMat(hex, opts = {}) {
  return new THREE.MeshToonMaterial({ color: hex, fog: opts.fog ?? true, transparent: opts.transparent ?? false, opacity: opts.opacity ?? 1 });
}

/**
 * Where the play camera stands at a stage's start (just behind the spawn, often past the fence): the
 * scenery keeps clear of it, so a hill or a tree mass never fills the opening view (S4). Set while a
 * backdrop is being built.
 */
let clearZone = null;

/** One InstancedMesh placing a shared geometry at many transforms. Cheap: a single draw call. */
function instanced(parent, geometry, material, allPlacements) {
  const placements = clearZone
    ? allPlacements.filter((p) => Math.hypot(p.x - clearZone.x, p.z - clearZone.z) > clearZone.r + Math.max(p.sx ?? 0, p.sz ?? 0))
    : allPlacements;
  if (!placements.length) return null;
  const mesh = new THREE.InstancedMesh(geometry, material, placements.length);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  placements.forEach((p, i) => {
    q.setFromAxisAngle(up, p.ry ?? 0);
    pos.set(p.x, p.y ?? 0, p.z);
    scl.set(p.sx, p.sy, p.sz);
    m.compose(pos, q, scl);
    mesh.setMatrixAt(i, m);
  });
  mesh.instanceMatrix.needsUpdate = true;
  parent.add(mesh);
  return mesh;
}

/**
 * Builds the distant scenery for an outdoor stage into `parent` (the stage root). The scenery sits in
 * the band from just beyond the fence out to the fog, ringing the whole play area so it reads from any
 * camera angle. `bounds` is the stage's play bounds; `theme` picks the palette.
 */
export function createBackdrop(stage, parent) {
  const tint = (stage.theme === 'night') ? TINTS.night : TINTS.warm;
  const { minX, maxX, minZ, maxZ } = stage.bounds;
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  const halfW = (maxX - minX) / 2;
  const halfD = (maxZ - minZ) / 2;
  const rng = createRng(seedOf(stage.id));
  const rand = (a, b) => a + rng() * (b - a);
  const group = new THREE.Group();
  group.name = 'backdrop';
  clearZone = { x: stage.start.x, z: stage.start.z + 8, r: 10 };

  // A point (x, z) at angle `a` on an ellipse `dist` metres beyond the fence, for ring placement.
  const ring = (a, dist) => ({ x: cx + Math.cos(a) * (halfW + dist), z: cz + Math.sin(a) * (halfD + dist) });

  // Rolling hills: big low domes in three green tones, well beyond the field all the way round.
  for (const hex of tint.hills) {
    const spots = [];
    const count = 7;
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + rand(-0.25, 0.25);
      const p = ring(a, rand(24, 48));
      spots.push({ x: p.x, z: p.z, y: rand(-3.5, -1.5), sx: rand(10, 20), sy: rand(4, 8), sz: rand(10, 20), ry: rand(0, 6.28) });
    }
    instanced(group, shapes.sphere(12), toonMat(hex), spots);
  }

  // Patchwork fields: flat tinted quads laid on the ground between the fence and the hills.
  for (const hex of tint.fields) {
    const spots = [];
    for (let i = 0; i < 6; i += 1) {
      const a = rand(0, Math.PI * 2);
      const p = ring(a, rand(10, 34));
      spots.push({ x: p.x, y: 0.05, z: p.z, sx: rand(7, 14), sy: 1, sz: rand(7, 14), ry: rand(0, 6.28) });
    }
    const mat = toonMat(hex);
    mat.side = THREE.DoubleSide;
    const mesh = instanced(group, shapes.box(), mat, spots.map((s) => ({ ...s, sy: 0.04 })));
    if (mesh) mesh.renderOrder = -1;
  }

  // Autumn tree lines: lumpy foliage masses in four tones, dense just beyond the fence, plus a trunk
  // layer so each mass reads as a little wood. One InstancedMesh per tone keeps it to a few calls.
  const trunkSpots = [];
  for (const hex of tint.foliage) {
    const spots = [];
    for (let i = 0; i < 11; i += 1) {
      const a = rand(0, Math.PI * 2);
      const p = ring(a, rand(6, 30));
      const s = rand(2.0, 4.2);
      const y = s * rand(0.8, 1.1);
      spots.push({ x: p.x, y, z: p.z, sx: s, sy: s * rand(0.9, 1.3), sz: s, ry: rand(0, 6.28) });
      if (rng() > 0.4) trunkSpots.push({ x: p.x, y: y * 0.45, z: p.z, sx: 0.4, sy: y, sz: 0.4 });
    }
    instanced(group, shapes.sphere(10), toonMat(hex), spots);
  }
  instanced(group, shapes.cylinder(6), toonMat(tint.trunk), trunkSpots);

  // A grain silo with a domed cap, out past one far corner.
  const siloP = ring(rand(-0.9, -0.6), rand(16, 24));
  const silo = new THREE.Group();
  addPart(silo, shapes.cylinder(16), tint.silo, [2.1, 11, 2.1], [0, 5.5, 0], null, { outline: 0, castShadow: false });
  addPart(silo, shapes.sphere(16), tint.cap, [2.2, 1.7, 2.2], [0, 11, 0], null, { outline: 0, castShadow: false });
  for (let i = 1; i <= 3; i += 1) addPart(silo, shapes.cylinder(16), tint.silo, [2.14, 0.12, 2.14], [0, i * 2.6, 0], null, { outline: 0, castShadow: false });
  silo.position.set(siloP.x, 0, siloP.z);
  group.add(silo);

  // A little barn beside the silo, so the far corner reads as a neighbouring farm.
  const barnP = ring(rand(-0.75, -0.5), rand(26, 34));
  const farBarn = new THREE.Group();
  addPart(farBarn, shapes.box(), tint.silo, [8, 5, 6], [0, 2.5, 0], null, { outline: 0, castShadow: false });
  for (const side of [-1, 1]) addPart(farBarn, shapes.box(), tint.cap, [4.6, 0.4, 6.4], [side * 2, 6, 0], [0, 0, -side * 0.7], { outline: 0, castShadow: false });
  farBarn.position.set(barnP.x, 0, barnP.z);
  farBarn.rotation.y = rand(0, 6.28);
  group.add(farBarn);

  // A windmill on the far side: a tapered tower and four sail arms.
  const millP = ring(rand(0.5, 0.9), rand(18, 28));
  const mill = new THREE.Group();
  addPart(mill, shapes.taper(0.55, 8), tint.mill, [1.8, 10, 1.8], [0, 5, 0], null, { outline: 0, castShadow: false });
  addPart(mill, shapes.cone(8), tint.silo, [1.9, 1.8, 1.9], [0, 10.6, 0], null, { outline: 0, castShadow: false });
  const sails = new THREE.Group();
  sails.position.set(0, 9, 1.2);
  for (let i = 0; i < 4; i += 1) {
    const arm = addPart(sails, shapes.box(), tint.mill, [0.5, 5.4, 0.2], [0, 0, 0], [0, 0, i * Math.PI / 2], { outline: 0, castShadow: false });
    arm.position.set(Math.sin(i * Math.PI / 2) * 2.7, Math.cos(i * Math.PI / 2) * 2.7, 0);
  }
  sails.rotation.z = 0.5;
  mill.add(sails);
  mill.position.set(millP.x, 0, millP.z);
  mill.rotation.y = Math.atan2(cx - millP.x, cz - millP.z);
  group.add(mill);

  // A winding river down one side, faked as a chain of overlapping flat water discs along a sine path,
  // with a plank bridge where the dirt road crosses it.
  const riverSide = rng() > 0.5 ? 1 : -1;
  const riverX = riverSide * (halfW + rand(14, 20));
  const waterMat = toonMat(tint.water, { transparent: true, opacity: 0.92 });
  const discs = [];
  const zTop = cz + halfD + 6;
  const zBot = cz - halfD - 6;
  const bridgeZ = cz + rand(-halfD * 0.3, halfD * 0.3);
  for (let z = zTop; z >= zBot; z -= 3.4) {
    const wobble = Math.sin((z - zTop) * 0.12) * 5;
    discs.push({ x: riverX + wobble, y: 0.06, z, sx: rand(3.4, 4.6), sy: 1, sz: rand(2.8, 3.6), ry: 0 });
  }
  const river = instanced(group, shapes.cylinder(14), waterMat, discs.map((d) => ({ ...d, sy: 0.05 })));
  if (river) river.renderOrder = -1;
  // The plank bridge: a deck with two rails across the river at bridgeZ.
  const bridge = new THREE.Group();
  const bridgeX = riverX + Math.sin((bridgeZ - zTop) * 0.12) * 5;
  addPart(bridge, shapes.box(), tint.trunk, [11, 0.3, 3], [0, 0.5, 0], null, { outline: 0, castShadow: false });
  for (const side of [-1, 1]) {
    addPart(bridge, shapes.box(), tint.trunk, [11, 0.5, 0.2], [0, 1.1, side * 1.4], null, { outline: 0, castShadow: false });
    for (let i = -2; i <= 2; i += 1) addPart(bridge, shapes.box(), tint.trunk, [0.2, 0.6, 0.2], [i * 2.4, 0.9, side * 1.4], null, { outline: 0, castShadow: false });
  }
  bridge.position.set(bridgeX, 0, bridgeZ);
  group.add(bridge);

  // A dirt road leading away from the bridge to the horizon (a flat tan ribbon).
  const road = new THREE.Mesh(new THREE.PlaneGeometry(4, 60), toonMat(tint.road));
  road.rotation.x = -Math.PI / 2;
  road.rotation.z = riverSide * 0.5;
  road.position.set(bridgeX + riverSide * 26, 0.04, bridgeZ);
  road.receiveShadow = false;
  road.renderOrder = -1;
  group.add(road);

  // A flock of crows drifting across the sky (static V shapes, posed mid-flight).
  const flockA = rand(0, Math.PI * 2);
  const flockC = ring(flockA, rand(20, 40));
  const crowMat = toonMat(tint.crow, { fog: false });
  const crowGeo = shapes.box();
  for (let i = 0; i < 7; i += 1) {
    const crow = new THREE.Group();
    const span = rand(0.5, 0.8);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(crowGeo, crowMat);
      wing.castShadow = false;
      wing.scale.set(span, 0.08, 0.26);
      wing.position.set(side * span * 0.5, 0, 0);
      wing.rotation.z = -side * 0.5;
      crow.add(wing);
    }
    crow.position.set(flockC.x + rand(-7, 7), rand(16, 24), flockC.z + rand(-7, 7));
    crow.rotation.y = flockA;
    group.add(crow);
  }

  group.traverse((o) => { o.frustumCulled = true; });
  parent.add(group);
  clearZone = null;
  return group;
}

/**
 * A painted toon farm vista for indoor window panes (farmhouse, kitchen): a golden sky, rolling hills,
 * a silo and barn, tree lines and a fence, so the windows show the same farm outside (S2). One shared
 * texture, drawn once. `night` dims it for a moonlit finale window if ever needed.
 */
let vistaCache = null;
export function farmVistaTexture() {
  if (vistaCache) return vistaCache;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  // Sky.
  const sky = g.createLinearGradient(0, 0, 0, 160);
  sky.addColorStop(0, '#8aa0c8');
  sky.addColorStop(0.6, '#e8b87a');
  sky.addColorStop(1, '#f6d79a');
  g.fillStyle = sky;
  g.fillRect(0, 0, 256, 160);
  // Soft sun.
  g.fillStyle = 'rgba(255,245,210,0.9)';
  g.beginPath(); g.arc(188, 54, 26, 0, Math.PI * 2); g.fill();
  // Distant hills.
  g.fillStyle = '#8fa548';
  g.beginPath(); g.moveTo(0, 150); g.quadraticCurveTo(70, 112, 150, 146); g.quadraticCurveTo(210, 168, 256, 140); g.lineTo(256, 180); g.lineTo(0, 180); g.fill();
  g.fillStyle = '#9db352';
  g.beginPath(); g.moveTo(0, 168); g.quadraticCurveTo(90, 140, 180, 166); g.quadraticCurveTo(230, 180, 256, 166); g.lineTo(256, 200); g.lineTo(0, 200); g.fill();
  // A red barn and silo on the left.
  g.fillStyle = '#b5472f';
  g.fillRect(28, 112, 46, 40);
  g.beginPath(); g.moveTo(24, 112); g.lineTo(51, 96); g.lineTo(78, 112); g.fill();
  g.fillStyle = '#b5472f';
  g.fillRect(84, 104, 16, 48);
  g.fillStyle = '#8a8f94';
  g.beginPath(); g.arc(92, 104, 8, Math.PI, 0); g.fill();
  // Tree line on the right.
  g.fillStyle = '#c85f2a';
  for (let i = 0; i < 7; i += 1) { g.beginPath(); g.arc(150 + i * 16, 150 - (i % 2) * 8, 13, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#a8471f';
  for (let i = 0; i < 6; i += 1) { g.beginPath(); g.arc(160 + i * 16, 158, 11, 0, Math.PI * 2); g.fill(); }
  // Foreground grass.
  g.fillStyle = '#8a9a44';
  g.fillRect(0, 176, 256, 80);
  // A rail fence across the foreground.
  g.strokeStyle = '#6b4a2e';
  g.lineWidth = 4;
  for (const y of [196, 212]) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  for (let x = 16; x < 256; x += 40) { g.beginPath(); g.moveTo(x, 186); g.lineTo(x, 222); g.stroke(); }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  vistaCache = texture;
  return texture;
}
