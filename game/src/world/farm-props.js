// The farm's props, built from toon shapes, each registering what it is to the stage: solids in the
// collision map (with a height, so low ones can be flapped over), hiding spots, and named landmarks
// the caught screen can mention ("cornered by the barn").
import * as THREE from 'three';
import { PALETTE, addPart, shapes, toonMesh, toonMaterial, outlineMaterial } from './toon-kit.js';

function signTexture(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const g = canvas.getContext('2d');
  g.fillStyle = '#c9965a';
  g.fillRect(0, 0, 256, 128);
  g.strokeStyle = '#6e4526';
  g.lineWidth = 10;
  g.strokeRect(5, 5, 246, 118);
  g.fillStyle = '#3a2214';
  g.font = '900 54px "Arial Black", "Segoe UI Black", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 128, 68);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export const FARM_PROPS = {
  barn(prop, ctx) {
    const group = new THREE.Group();
    const { w, d } = prop;
    const wallH = 4.2;
    addPart(group, shapes.box(), PALETTE.barnRed, [w, wallH, d], [0, wallH / 2, 0], null, { outline: 0.06, receiveShadow: true });
    // Gable roof running along z.
    const half = w / 2 + 0.5;
    const pitch = 0.62;
    const slope = half / Math.cos(pitch);
    for (const side of [-1, 1]) {
      addPart(group, shapes.box(), 0x5a2a22, [slope, 0.3, d + 1], [side * half / 2, wallH + Math.tan(pitch) * half / 2, 0], [0, 0, -side * pitch], { outline: 0.06 });
    }
    // Gable ends: triangular prisms closing the roof at both ends.
    const gableH = Math.tan(pitch) * (w / 2);
    for (const end of [-1, 1]) {
      addPart(group, shapes.cylinder(3), PALETTE.barnRed, [w / 2 / 0.866, 0.25, gableH / 1.5], [0, wallH + 0.5 * (gableH / 1.5), end * (d / 2 - 0.12)], [-Math.PI / 2, 0, 0], { outline: 0.05 });
    }
    addPart(group, shapes.box(), PALETTE.cream, [1.2, 1.2, 0.1], [0, wallH + 1.2, d / 2 + 0.02], [0, 0, Math.PI / 4], { outline: 0.03 });
    // Front gable wall triangle, white trim, big door with its X on the yard side (west).
    const trim = PALETTE.cream;
    addPart(group, shapes.box(), trim, [0.18, wallH, 0.2], [-w / 2 - 0.02, wallH / 2, d / 2 - 0.1], null, { outline: 0 });
    addPart(group, shapes.box(), trim, [0.18, wallH, 0.2], [-w / 2 - 0.02, wallH / 2, -d / 2 + 0.1], null, { outline: 0 });
    addPart(group, shapes.box(), 0x7a2620, [0.12, 3.2, 4.2], [-w / 2 - 0.06, 1.6, 0], null, { outline: 0.03 });
    addPart(group, shapes.box(), trim, [0.16, 0.2, 4.4], [-w / 2 - 0.1, 3.2, 0], null, { outline: 0 });
    addPart(group, shapes.box(), trim, [0.16, 5.2, 0.2], [-w / 2 - 0.1, 1.6, 0], [Math.atan2(4.2, 3.2), 0, 0], { outline: 0 });
    addPart(group, shapes.box(), trim, [0.16, 5.2, 0.2], [-w / 2 - 0.1, 1.6, 0], [-Math.atan2(4.2, 3.2), 0, 0], { outline: 0 });
    addPart(group, shapes.box(), 0x3a2214, [0.1, 1.0, 1.4], [-w / 2 - 0.05, 4.9, 0], null, { outline: 0.03 });
    group.position.set(prop.x, 0, prop.z);
    ctx.group.add(group);
    ctx.collision.addBox(prop.x, prop.z, w, d, 6, { sight: true, tag: 'building' });
    ctx.landmark(prop.x - w / 2, prop.z, prop.name);
  },

  coop(prop, ctx) {
    const group = new THREE.Group();
    addPart(group, shapes.box(), PALETTE.cream, [prop.w, 1.6, prop.d], [0, 0.95, 0], null, { outline: 0.045 });
    addPart(group, shapes.box(), PALETTE.barnRed, [prop.w + 0.5, 0.2, prop.d + 0.6], [0, 1.9, 0], [0.18, 0, 0], { outline: 0.045 });
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      addPart(group, shapes.box(), PALETTE.woodDark, [0.15, 0.4, 0.15], [x * (prop.w / 2 - 0.2), 0.2, z * (prop.d / 2 - 0.2)], null, { outline: 0.02 });
    }
    addPart(group, shapes.box(), PALETTE.ink, [0.6, 0.6, 0.05], [prop.w / 2 - 1, 1.0, prop.d / 2 + 0.01], null, { outline: 0 });
    addPart(group, shapes.box(), PALETTE.wood, [0.6, 0.06, 1.4], [prop.w / 2 - 1, 0.35, prop.d / 2 + 0.6], [0.5, 0, 0], { outline: 0.02 });
    group.position.set(prop.x, 0, prop.z);
    ctx.group.add(group);
    ctx.collision.addBox(prop.x, prop.z, prop.w, prop.d, 2.2, { sight: true, tag: 'building' });
    ctx.landmark(prop.x, prop.z, prop.name);
  },

  well(prop, ctx) {
    const group = new THREE.Group();
    addPart(group, shapes.cylinder(18), PALETTE.stone, [0.9, 0.8, 0.9], [0, 0.4, 0], null, { outline: 0.04 });
    addPart(group, shapes.cylinder(18), 0x2a3a4a, [0.72, 0.05, 0.72], [0, 0.8, 0], null, { outline: 0 });
    for (const side of [-1, 1]) addPart(group, shapes.box(), PALETTE.woodDark, [0.12, 1.6, 0.12], [side * 0.8, 1.2, 0], null, { outline: 0.02 });
    addPart(group, shapes.box(), PALETTE.barnRed, [2.1, 0.12, 1.3], [0, 2.1, 0.32], [0.5, 0, 0], { outline: 0.03 });
    addPart(group, shapes.box(), PALETTE.barnRed, [2.1, 0.12, 1.3], [0, 2.1, -0.32], [-0.5, 0, 0], { outline: 0.03 });
    addPart(group, shapes.cylinder(10), PALETTE.wood, [0.25, 0.3, 0.25], [0.15, 0.95, 0.1], null, { outline: 0.02 });
    group.position.set(prop.x, 0, prop.z);
    ctx.group.add(group);
    ctx.collision.addCircle(prop.x, prop.z, 0.95, 1.0, { sight: false });
    ctx.landmark(prop.x, prop.z, prop.name);
  },

  cart(prop, ctx) {
    const group = new THREE.Group();
    addPart(group, shapes.box(), PALETTE.wood, [2.2, 0.5, 1.4], [0, 0.85, 0], null, { outline: 0.035 });
    addPart(group, shapes.sphere(14), PALETTE.hay, [1.05, 0.55, 0.7], [0, 1.15, 0], null, { outline: 0.035 });
    for (const side of [-1, 1]) {
      addPart(group, shapes.cylinder(16), PALETTE.woodDark, [0.5, 0.12, 0.5], [0.3, 0.5, side * 0.78], [Math.PI / 2, 0, 0], { outline: 0.03 });
    }
    addPart(group, shapes.box(), PALETTE.woodDark, [1.8, 0.08, 0.08], [-1.8, 0.6, 0.3], [0, 0, -0.25], { outline: 0.02 });
    addPart(group, shapes.box(), PALETTE.woodDark, [1.8, 0.08, 0.08], [-1.8, 0.6, -0.3], [0, 0, -0.25], { outline: 0.02 });
    group.position.set(prop.x, 0, prop.z);
    group.rotation.y = 0.3;
    ctx.group.add(group);
    ctx.collision.addBox(prop.x, prop.z, 2.3, 1.6, 1.4, { sight: true });
    ctx.landmark(prop.x, prop.z, prop.name);
  },

  haystack(prop, ctx) {
    const group = new THREE.Group();
    addPart(group, shapes.sphere(20), PALETTE.hay, [1.3, 1.25, 1.3], [0, 0.55, 0], null, { outline: 0.045 });
    addPart(group, shapes.cylinder(20), PALETTE.hayDark, [1.32, 0.5, 1.32], [0, 0.25, 0], null, { outline: 0.04 });
    for (let index = 0; index < 9; index += 1) {
      const angle = index * 2.4;
      addPart(group, shapes.cone(4), PALETTE.hayDark, [0.05, 0.5, 0.05], [Math.cos(angle) * 0.9, 1.0 + (index % 3) * 0.25, Math.sin(angle) * 0.9], [Math.sin(angle) * 0.8, 0, Math.cos(angle) * 0.8], { outline: 0 });
    }
    group.position.set(prop.x, 0, prop.z);
    ctx.group.add(group);
    ctx.collision.addCircle(prop.x, prop.z, 1.2, 1.8, { sight: true, tag: 'haystack' });
    ctx.hidingSpot(prop.x, prop.z, 1.2, 'haystack', prop.name, group);
  },

  hayBale(prop, ctx) {
    const along = prop.along === 'z';
    const w = along ? 0.85 : 1.5;
    const d = along ? 1.5 : 0.85;
    const group = new THREE.Group();
    addPart(group, shapes.roundedBox(), PALETTE.hay, [w, 0.62, d], [0, 0.31, 0], null, { outline: 0.035 });
    for (const offset of [-0.35, 0.35]) {
      addPart(group, shapes.box(), PALETTE.woodDark, along ? [w + 0.02, 0.64, 0.05] : [0.05, 0.64, d + 0.02], along ? [0, 0.31, offset] : [offset, 0.31, 0], null, { outline: 0 });
    }
    group.position.set(prop.x, 0, prop.z);
    ctx.group.add(group);
    ctx.collision.addBox(prop.x, prop.z, w, d, 0.62, { sight: false, tag: 'low' });
  },

  pumpkins(prop, ctx) {
    const group = new THREE.Group();
    const spots = [[0, 0, 0.55], [0.85, 0.35, 0.42], [-0.8, 0.3, 0.45], [0.3, -0.8, 0.5], [-0.5, -0.7, 0.38], [0.95, -0.5, 0.33], [-0.2, 0.85, 0.36]];
    const tones = [PALETTE.pumpkin, 0xf08a2a, 0xd8641a, PALETTE.amber];
    spots.forEach(([x, z, r], index) => {
      addPart(group, shapes.sphere(16), tones[index % tones.length], [r, r * 0.75, r], [x, r * 0.7, z], null, { outline: 0.035 });
      addPart(group, shapes.cylinder(6), PALETTE.olive, [0.05, 0.16, 0.05], [x, r * 1.45, z], [0.3, 0, 0.2], { outline: 0.015 });
    });
    for (let index = 0; index < 6; index += 1) {
      const angle = index * 1.1;
      addPart(group, shapes.sphere(8), PALETTE.olive, [0.35, 0.06, 0.25], [Math.cos(angle) * 1.1, 0.06, Math.sin(angle) * 1.1], [0, angle, 0], { outline: 0.015 });
    }
    group.position.set(prop.x, 0, prop.z);
    ctx.group.add(group);
    ctx.collision.addCircle(prop.x, prop.z, 1.0, 0.75, { sight: false, tag: 'pumpkins' });
    ctx.hidingSpot(prop.x, prop.z, 1.0, 'pumpkins', prop.name, group);
  },

  tree(prop, ctx) {
    const s = prop.s ?? 1;
    const group = new THREE.Group();
    addPart(group, shapes.taper(0.6, 10), PALETTE.woodDark, [0.4 * s, 3.2 * s, 0.4 * s], [0, 1.6 * s, 0], null, { outline: 0.04 });
    const leaf = prop.leaf ?? PALETTE.amber;
    const blobs = [[0, 3.8, 0, 1.9], [1.3, 3.3, 0.4, 1.3], [-1.2, 3.4, -0.3, 1.4], [0.2, 4.7, -0.3, 1.3], [-0.4, 3.1, 1.1, 1.1]];
    for (const [x, y, z, r] of blobs) addPart(group, shapes.sphere(16), leaf, [r * s, r * s * 0.9, r * s], [x * s, y * s, z * s], null, { outline: 0.05 });
    group.position.set(prop.x, 0, prop.z);
    ctx.group.add(group);
    ctx.collision.addCircle(prop.x, prop.z, 0.45 * s, 4, { sight: true, tag: 'tree' });
    if (prop.name) ctx.landmark(prop.x, prop.z, prop.name);
  },

  fence(prop, ctx) {
    const dx = prop.x2 - prop.x1;
    const dz = prop.z2 - prop.z1;
    const length = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const group = new THREE.Group();
    const posts = Math.max(1, Math.round(length / 2));
    for (let index = 0; index <= posts; index += 1) {
      const t = index / posts;
      addPart(group, shapes.box(), PALETTE.woodDark, [0.16, 1.0, 0.16], [prop.x1 + dx * t, 0.5, prop.z1 + dz * t], null, { outline: 0.025 });
    }
    for (const y of [0.35, 0.75]) {
      const rail = addPart(group, shapes.box(), PALETTE.wood, [0.08, 0.14, length], [prop.x1 + dx / 2, y, prop.z1 + dz / 2], null, { outline: 0.025 });
      rail.rotation.y = angle;
    }
    ctx.group.add(group);
    const horizontal = Math.abs(dz) < 0.01;
    ctx.collision.addBox(prop.x1 + dx / 2, prop.z1 + dz / 2, horizontal ? length : 0.24, horizontal ? 0.24 : length, 0.8, { sight: false, tag: 'fence' });
  },

  gate(prop, ctx) {
    const group = new THREE.Group();
    for (const side of [-1, 1]) addPart(group, shapes.box(), PALETTE.woodDark, [0.2, 1.3, 0.2], [side * prop.w / 2, 0.65, 0], null, { outline: 0.03 });
    const panel = new THREE.Group();
    panel.position.set(-prop.w / 2, 0, 0);
    panel.rotation.y = 1.9;
    group.add(panel);
    for (const y of [0.3, 0.65, 1.0]) addPart(panel, shapes.box(), PALETTE.cream, [prop.w * 0.48, 0.1, 0.07], [prop.w * 0.24, y, 0], null, { outline: 0.02 });
    addPart(panel, shapes.box(), PALETTE.cream, [prop.w * 0.52, 0.09, 0.06], [prop.w * 0.24, 0.65, 0], [0, 0, 0.62], { outline: 0.02 });
    group.position.set(prop.x, 0, prop.z);
    ctx.group.add(group);
    ctx.landmark(prop.x, prop.z, prop.name);
  },

  sign(prop, ctx) {
    const group = new THREE.Group();
    addPart(group, shapes.box(), PALETTE.woodDark, [0.12, 1.3, 0.12], [0, 0.65, 0], null, { outline: 0.02 });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.55), new THREE.MeshBasicMaterial({ map: signTexture(prop.text) }));
    board.position.set(0, 1.25, 0.08);
    board.rotation.x = -0.35;
    group.add(board);
    group.position.set(prop.x, 0, prop.z);
    ctx.group.add(group);
    // A thin but solid signpost, so the turkey cannot walk through it (S1).
    ctx.collision.addCircle(prop.x, prop.z, 0.2, 1.3, { sight: false, tag: 'low' });
    if (prop.name) ctx.landmark(prop.x, prop.z, prop.name);
  },

  scarecrow(prop, ctx) {
    const group = new THREE.Group();
    addPart(group, shapes.box(), PALETTE.woodDark, [0.12, 2.4, 0.12], [0, 1.2, 0], null, { outline: 0.02 });
    addPart(group, shapes.box(), PALETTE.woodDark, [1.8, 0.1, 0.1], [0, 1.85, 0], null, { outline: 0.02 });
    addPart(group, shapes.sphere(14), PALETTE.plaid, [0.38, 0.45, 0.25], [0, 1.65, 0], null, { outline: 0.03 });
    addPart(group, shapes.sphere(14), PALETTE.cream, [0.27, 0.28, 0.27], [0, 2.35, 0], null, { outline: 0.03 });
    addPart(group, shapes.cylinder(16), PALETTE.hay, [0.42, 0.04, 0.42], [0, 2.56, 0], null, { outline: 0.02 });
    addPart(group, shapes.taper(0.5, 12), PALETTE.hay, [0.2, 0.3, 0.2], [0, 2.7, 0], null, { outline: 0.02 });
    group.position.set(prop.x, 0, prop.z);
    ctx.group.add(group);
    ctx.collision.addCircle(prop.x, prop.z, 0.25, 2.4, { sight: false });
    ctx.landmark(prop.x, prop.z, prop.name);
  },

  cornpatch(prop, ctx) {
    const group = new THREE.Group();
    const r = prop.r ?? 1.3;
    const stalks = prop.stalks ?? 11;
    for (let index = 0; index < stalks; index += 1) {
      const angle = index * 2.399;
      const radius = (index / stalks) * r;
      const sx = Math.cos(angle) * radius;
      const sz = Math.sin(angle) * radius;
      const height = 2.0 + (index % 3) * 0.3;
      addPart(group, shapes.cylinder(5), 0x7f8a34, [0.06, height, 0.06], [sx, height / 2, sz], [0, angle, 0.05], { outline: 0.02 });
      for (const side of [-1, 1]) {
        addPart(group, shapes.sphere(6), PALETTE.olive, [0.1, 0.5, 0.04], [sx + side * 0.1, height * 0.6, sz], [0, angle, side * 0.7], { outline: 0 });
      }
      addPart(group, shapes.capsule(), PALETTE.gold, [0.08, 0.12, 0.08], [sx, height * 0.8, sz], null, { outline: 0.015 });
      addPart(group, shapes.cone(6), 0x9aa63c, [0.06, 0.4, 0.06], [sx, height + 0.2, sz], null, { outline: 0 });
    }
    group.position.set(prop.x, 0, prop.z);
    ctx.group.add(group);
    ctx.collision.addCircle(prop.x, prop.z, r * 0.9, 2.2, { sight: true, tag: 'corn' });
    ctx.hidingSpot(prop.x, prop.z, r, 'corn', prop.name, group);
  },

  /**
   * A wall of hay bales stacked `tiers` high (S4), for the cornfield's bale maze. A full stack (three
   * tiers, about 1.9 m) blocks the way and the farmer's eye and takes a well-timed double flap to
   * clear; a toppled stretch (one tier) is a quick hop. The wall runs along x at `at` (or along z with
   * along: 'z') from `from` to `to`; its bales are staggered tier to tier like real stacking, and all
   * of them are two instanced draws (fill + ink hull), so long walls stay cheap. One box collider.
   */
  hayWall(prop, ctx) {
    const tiers = prop.tiers ?? 3;
    const alongZ = prop.along === 'z';
    const a0 = Math.min(prop.from, prop.to);
    const a1 = Math.max(prop.from, prop.to);
    const BALE = 1.5;
    const H = 0.62;
    const D = 0.9;
    const bales = [];
    for (let tier = 0; tier < tiers; tier += 1) {
      let s = a0;
      if (tier % 2 === 1 && a1 - a0 > BALE) { bales.push({ s, len: BALE / 2, tier }); s += BALE / 2; }
      while (s < a1 - 0.3) { const len = Math.min(BALE, a1 - s); bales.push({ s, len, tier }); s += len; }
    }
    const geometry = shapes.roundedBox();
    const fill = new THREE.InstancedMesh(geometry, toonMaterial(PALETTE.hay), bales.length);
    const hull = new THREE.InstancedMesh(geometry, outlineMaterial(0.035), bales.length);
    const matrix = new THREE.Matrix4();
    const quat = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const tone = new THREE.Color();
    bales.forEach((bale, index) => {
      const mid = bale.s + bale.len / 2;
      const jitter = Math.sin(index * 12.9898) * 0.05;
      quat.setFromAxisAngle(up, (alongZ ? Math.PI / 2 : 0) + jitter);
      const pos = alongZ ? new THREE.Vector3(prop.at, bale.tier * H + H / 2, mid) : new THREE.Vector3(mid, bale.tier * H + H / 2, prop.at);
      matrix.compose(pos, quat, new THREE.Vector3(bale.len - 0.05, H - 0.03, D));
      fill.setMatrixAt(index, matrix);
      hull.setMatrixAt(index, matrix);
      fill.setColorAt(index, tone.setScalar(index % 3 === 0 ? 0.86 : 1));
    });
    fill.castShadow = true;
    fill.frustumCulled = false;
    hull.frustumCulled = false;
    hull.userData.isOutline = true;
    ctx.group.add(fill);
    ctx.group.add(hull);
    const mid = (a0 + a1) / 2;
    const length = a1 - a0;
    const x = alongZ ? prop.at : mid;
    const z = alongZ ? mid : prop.at;
    ctx.collision.addBox(x, z, alongZ ? D : length, alongZ ? length : D, tiers * H, { sight: tiers * H > 1.2, tag: tiers > 1 ? 'haywall' : 'low' });
    if (prop.name) ctx.landmark(x, z, prop.name);
  },
};

/** The mud puddle: a glossy brown pool the turkey slogs through and the farmer slips in. */
export function buildMud(zone, group) {
  const mesh = toonMesh(shapes.cylinder(28), PALETTE.mud, [zone.r, 0.04, zone.r * 0.82], { outline: 0, castShadow: false, receiveShadow: true });
  mesh.position.set(zone.x, 0.02, zone.z);
  group.add(mesh);
  const shine = toonMesh(shapes.cylinder(20), 0x7a5232, [zone.r * 0.45, 0.045, zone.r * 0.25], { outline: 0, castShadow: false });
  shine.position.set(zone.x - zone.r * 0.25, 0.03, zone.z - zone.r * 0.2);
  group.add(shine);
}

/** A butter slick or polished patch: a pale glossy sheen laid flat, so it reads as slippery and
 * never fights with a rug under it. Both the turkey and the farmer skid on it. */
export function buildSlick(zone, group) {
  const sheen = new THREE.Mesh(
    new THREE.CircleGeometry(zone.r, 24),
    new THREE.MeshBasicMaterial({ color: 0xfff0cf, transparent: true, opacity: 0.4, depthWrite: false }),
  );
  sheen.rotation.x = -Math.PI / 2;
  sheen.position.set(zone.x, 0.06, zone.z);
  sheen.renderOrder = 1;
  group.add(sheen);
  const shine = new THREE.Mesh(
    new THREE.CircleGeometry(zone.r * 0.5, 20),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }),
  );
  shine.rotation.x = -Math.PI / 2;
  shine.position.set(zone.x - zone.r * 0.3, 0.065, zone.z - zone.r * 0.2);
  shine.renderOrder = 1;
  group.add(shine);
}

/** A rake lying tines-up: step on it and the handle swings up into your face. */
export function buildRake(zone, group) {
  const pivot = new THREE.Group();
  pivot.position.set(zone.x, 0.05, zone.z);
  pivot.rotation.y = zone.rot ?? 0;
  const handle = new THREE.Group();
  pivot.add(handle);
  addPart(handle, shapes.box(), PALETTE.wood, [0.07, 0.07, 1.7], [0, 0.04, -0.85], null, { outline: 0.02 });
  addPart(pivot, shapes.box(), PALETTE.steel, [0.7, 0.06, 0.08], [0, 0.04, 0], null, { outline: 0.02 });
  for (let index = 0; index < 6; index += 1) {
    addPart(pivot, shapes.box(), PALETTE.steel, [0.035, 0.16, 0.035], [-0.3 + index * 0.12, 0.1, 0.04], null, { outline: 0.012 });
  }
  group.add(pivot);
  return handle;
}
