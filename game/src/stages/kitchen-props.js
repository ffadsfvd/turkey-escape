// The kitchen's props, built from toon shapes like the farm's: walls and windows, counters and the
// stove, the icebox and pantry, the table and chairs to hide under, the carving island with its
// knife block, flour sacks, the rug, a pickle barrel, the corn basket, and the back door to freedom.
// The oven itself is a hazard (see hazards/oven.js); everything here is scenery, collision and
// landmarks. Each builder registers what it is so the caught screen can name it.
import * as THREE from 'three';
import { PALETTE, addPart, shapes, toonMesh } from '../world/toon-kit.js';

function wallSegment(prop, ctx, height, color) {
  const dx = prop.x2 - prop.x1;
  const dz = prop.z2 - prop.z1;
  const length = Math.hypot(dx, dz) || 0.1;
  const group = new THREE.Group();
  const panel = addPart(group, shapes.box(), color, [length, height, 0.3], [0, height / 2, 0], null, { outline: 0.05, receiveShadow: true });
  panel.rotation.y = Math.atan2(dx, dz);
  addPart(group, shapes.box(), PALETTE.cream, [length, 0.25, 0.34], [0, 0.12, 0], null, { outline: 0 }).rotation.y = Math.atan2(dx, dz);
  group.position.set(prop.x1 + dx / 2, 0, prop.z1 + dz / 2);
  group.rotation.y = 0;
  ctx.group.add(group);
  const horizontal = Math.abs(dz) < Math.abs(dx);
  ctx.collision.addBox(prop.x1 + dx / 2, prop.z1 + dz / 2, horizontal ? length : 0.3, horizontal ? 0.3 : length, height, { sight: true, tag: 'wall' });
}

export const KITCHEN_PROPS = {
  floor() { /* the checker tiles are painted by the ground painter */ },

  wall(prop, ctx) {
    wallSegment(prop, ctx, prop.cut ? 1.1 : 3.6, prop.cut ? 0xd8c7a6 : 0xe4d2ad);
  },

  backDoor(prop, ctx) {
    const group = new THREE.Group();
    // The daylight glow of freedom behind the open door.
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(prop.w + 0.6, 3.2), new THREE.MeshBasicMaterial({ color: 0xfff0c0 }));
    glow.position.set(0, 1.6, 0.2);
    group.add(glow);
    addPart(group, shapes.box(), 0x6e4526, [prop.w + 0.8, 3.6, 0.3], [0, 1.8, -0.1], null, { outline: 0.05 });
    const leaf = addPart(group, shapes.box(), PALETTE.olive, [prop.w, 3.1, 0.14], [prop.w * 0.42, 1.55, 0.26], null, { outline: 0.04 });
    leaf.rotation.y = -0.6;
    addPart(group, shapes.sphere(8), PALETTE.gold, [0.08, 0.08, 0.08], [0.05, 1.5, 0.3], null, { outline: 0.02 });
    // An EXIT arrow sign over the door.
    addPart(group, shapes.cone(3), 0x3fa65a, [0.5, 0.5, 0.1], [0, 3.9, 0.2], [Math.PI, 0, 0], { outline: 0.03 });
    group.position.set(prop.x, 0, prop.z);
    ctx.group.add(group);
    ctx.landmark(prop.x, prop.z, prop.name);
  },

  window(prop, ctx) {
    const group = new THREE.Group();
    addPart(group, shapes.box(), PALETTE.woodDark, [1.9, 1.7, 0.16], [0, 2.3, 0], null, { outline: 0.03 });
    // Warm daylight behind the glass (reads as warm window light in the scene).
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.3), new THREE.MeshBasicMaterial({ color: 0xffdca0 }));
    pane.position.set(0, 2.3, 0.1);
    group.add(pane);
    addPart(group, shapes.box(), PALETTE.cream, [0.08, 1.3, 0.04], [0, 2.3, 0.12], null, { outline: 0 });
    addPart(group, shapes.box(), PALETTE.cream, [1.5, 0.08, 0.04], [0, 2.3, 0.12], null, { outline: 0 });
    group.position.set(prop.x, 0, prop.z);
    ctx.group.add(group);
  },

  /** A pot rack hung from the ceiling: a bar with pots and a frying pan on short chains. Pure dressing. */
  potrack(prop, ctx) {
    const group = new THREE.Group();
    const y = prop.y ?? 3.2;
    const w = prop.w ?? 2.6;
    addPart(group, shapes.box(), PALETTE.ink, [w, 0.08, 0.1], [0, y, 0], null, { outline: 0.02 });
    for (const sx of [-1, 1]) addPart(group, shapes.cylinder(6), PALETTE.steel, [0.02, 0.5, 0.02], [sx * (w / 2 - 0.1), y + 0.25, 0], null, { outline: 0 });
    const hangs = [
      { off: -w / 2 + 0.4, kind: 'pot', color: 0x6a6f74 },
      { off: -w / 2 + 1.1, kind: 'pot', color: 0xb5692f },
      { off: 0.1, kind: 'pan' },
      { off: w / 2 - 0.9, kind: 'pot', color: 0x8a8f94 },
      { off: w / 2 - 0.3, kind: 'pot', color: 0x9a5a2c },
    ];
    for (const hang of hangs) {
      addPart(group, shapes.cylinder(5), PALETTE.steel, [0.012, 0.42, 0.012], [hang.off, y - 0.24, 0], null, { outline: 0 });
      if (hang.kind === 'pan') {
        addPart(group, shapes.cylinder(16), 0x3a3736, [0.32, 0.08, 0.32], [hang.off, y - 0.5, 0], null, { outline: 0.025 });
        addPart(group, shapes.box(), PALETTE.woodDark, [0.05, 0.05, 0.5], [hang.off + 0.5, y - 0.48, 0], null, { outline: 0.015 });
      } else {
        addPart(group, shapes.cylinder(16), hang.color, [0.24, 0.26, 0.24], [hang.off, y - 0.6, 0], null, { outline: 0.025 });
        addPart(group, shapes.torus(0.05), PALETTE.ink, [0.1, 0.1, 0.1], [hang.off - 0.26, y - 0.55, 0], [0, 0, Math.PI / 2], { outline: 0 });
      }
    }
    group.position.set(prop.x, 0, prop.z);
    group.rotation.y = prop.rot ?? 0;
    ctx.group.add(group);
  },

  counter(prop, ctx) {
    const group = new THREE.Group();
    const h = 1.0;
    addPart(group, shapes.roundedBox(), 0xd9c39a, [prop.w, h, prop.d], [0, h / 2, 0], null, { outline: 0.04, receiveShadow: true });
    addPart(group, shapes.box(), PALETTE.cream, [prop.w + 0.1, 0.12, prop.d + 0.1], [0, h + 0.02, 0], null, { outline: 0.03 });
    if (prop.stove) {
      addPart(group, shapes.box(), 0x3a3736, [prop.w * 0.7, 0.16, prop.d * 0.8], [0, h + 0.14, 0], null, { outline: 0.03 });
      for (const [bx, bz] of [[-0.3, -0.25], [0.3, -0.25], [-0.3, 0.25], [0.3, 0.25]]) {
        addPart(group, shapes.torus(0.18), PALETTE.ink, [0.18, 0.18, 0.18], [bx * prop.w * 0.6, h + 0.2, bz * prop.d], [Math.PI / 2, 0, 0], { outline: 0.015 });
      }
      // A pot steaming on a back burner.
      addPart(group, shapes.cylinder(14), 0x9aa0a6, [0.28, 0.26, 0.28], [-0.3 * prop.w * 0.6, h + 0.42, -0.25 * prop.d], null, { outline: 0.03 });
    } else {
      // Cupboard doors along the front.
      const doors = Math.max(1, Math.round(prop.d / 1.4));
      for (let index = 0; index < doors; index += 1) {
        const z = -prop.d / 2 + prop.d * ((index + 0.5) / doors);
        addPart(group, shapes.box(), 0xc2a878, [0.06, h * 0.7, prop.d / doors - 0.12], [prop.w / 2, h * 0.5, z], null, { outline: 0.02 });
      }
    }
    group.position.set(prop.x, 0, prop.z);
    ctx.group.add(group);
    ctx.collision.addBox(prop.x, prop.z, prop.w, prop.d, h, { sight: false, tag: 'counter' });
    if (prop.name) ctx.landmark(prop.x, prop.z, prop.name);
  },

  fridge(prop, ctx) {
    const group = new THREE.Group();
    addPart(group, shapes.roundedBox(), 0xeef0f2, [1.5, 2.6, 1.3], [0, 1.3, 0], null, { outline: 0.05 });
    addPart(group, shapes.box(), 0xd7dadd, [0.1, 1.0, 0.12], [0.76, 1.7, 0.4], null, { outline: 0.02 });
    addPart(group, shapes.box(), 0xd7dadd, [0.1, 0.8, 0.12], [0.76, 0.7, 0.4], null, { outline: 0.02 });
    addPart(group, shapes.box(), 0x9aa6b0, [1.52, 0.08, 1.32], [0, 1.6, 0], null, { outline: 0 });
    group.position.set(prop.x, 0, prop.z);
    ctx.group.add(group);
    ctx.collision.addBox(prop.x, prop.z, 1.5, 1.3, 2.6, { sight: true, tag: 'appliance' });
    ctx.landmark(prop.x, prop.z, prop.name);
  },

  shelf(prop, ctx) {
    const group = new THREE.Group();
    addPart(group, shapes.box(), PALETTE.woodDark, [1.3, 2.6, 0.7], [0, 1.3, 0], null, { outline: 0.04 });
    const jarTones = [0xd8642c, 0xe8a33a, 0xa8322a, 0x8c9a3c];
    for (let row = 0; row < 3; row += 1) {
      addPart(group, shapes.box(), PALETTE.wood, [1.3, 0.08, 0.72], [0, 0.6 + row * 0.8, 0], null, { outline: 0 });
      for (let index = 0; index < 3; index += 1) {
        addPart(group, shapes.cylinder(10), jarTones[(row + index) % jarTones.length], [0.16, 0.3, 0.16], [-0.42 + index * 0.42, 0.78 + row * 0.8, 0], null, { outline: 0.02 });
      }
    }
    group.position.set(prop.x, 0, prop.z);
    ctx.group.add(group);
    ctx.collision.addBox(prop.x, prop.z, 1.3, 0.7, 2.6, { sight: true, tag: 'appliance' });
    ctx.landmark(prop.x, prop.z, prop.name);
  },

  table(prop, ctx) {
    const group = new THREE.Group();
    const h = 1.05;
    addPart(group, shapes.roundedBox(), PALETTE.wood, [prop.w, 0.16, prop.d], [0, h, 0], null, { outline: 0.04 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      addPart(group, shapes.box(), PALETTE.woodDark, [0.16, h, 0.16], [sx * (prop.w / 2 - 0.3), h / 2, sz * (prop.d / 2 - 0.3)], null, { outline: 0.02 });
      ctx.collision.addCircle(prop.x + sx * (prop.w / 2 - 0.3), prop.z + sz * (prop.d / 2 - 0.3), 0.12, 1.2, { sight: false });
    }
    // A pie cooling on top, the reason the kitchen smells of cinnamon.
    addPart(group, shapes.cylinder(16), 0xd99a4a, [0.4, 0.14, 0.4], [prop.w * 0.2, h + 0.15, 0], null, { outline: 0.03 });
    group.position.set(prop.x, 0, prop.z);
    ctx.group.add(group);
    ctx.hidingSpot(prop.x, prop.z, Math.max(prop.w, prop.d) / 2, 'table', prop.name, group);
  },

  chair(prop, ctx) {
    const group = new THREE.Group();
    addPart(group, shapes.box(), PALETTE.wood, [0.5, 0.1, 0.5], [0, 0.55, 0], null, { outline: 0.03 });
    addPart(group, shapes.box(), PALETTE.wood, [0.5, 0.6, 0.08], [0, 0.9, -0.21], null, { outline: 0.03 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      addPart(group, shapes.box(), PALETTE.woodDark, [0.07, 0.55, 0.07], [sx * 0.2, 0.27, sz * 0.2], null, { outline: 0.02 });
    }
    group.position.set(prop.x, 0, prop.z);
    group.rotation.y = prop.rot ?? 0;
    ctx.group.add(group);
    ctx.collision.addCircle(prop.x, prop.z, 0.35, 0.65, { sight: false, tag: 'low' });
  },

  island(prop, ctx) {
    const group = new THREE.Group();
    const h = 1.05;
    addPart(group, shapes.roundedBox(), 0x9a6a3c, [prop.w, h, prop.d], [0, h / 2, 0], null, { outline: 0.04, receiveShadow: true });
    addPart(group, shapes.box(), 0x6e4526, [prop.w + 0.1, 0.14, prop.d + 0.1], [0, h + 0.02, 0], null, { outline: 0.03 });
    if (prop.knifeBlock) {
      addPart(group, shapes.box(), PALETTE.woodDark, [0.5, 0.4, 0.3], [prop.w * 0.3, h + 0.28, 0], [0, 0, 0.12], { outline: 0.03 });
      for (let index = 0; index < 3; index += 1) {
        addPart(group, shapes.box(), PALETTE.steel, [0.02, 0.26, 0.05], [prop.w * 0.3 - 0.12 + index * 0.08, h + 0.55, 0], [0.12, 0, 0.12], { outline: 0.01 });
        addPart(group, shapes.box(), PALETTE.ink, [0.04, 0.1, 0.06], [prop.w * 0.3 - 0.12 + index * 0.08, h + 0.72, 0], null, { outline: 0.01 });
      }
      // A cutting board with a lonely carrot.
      addPart(group, shapes.box(), 0xcaa06a, [0.6, 0.05, 0.4], [-prop.w * 0.2, h + 0.1, 0], null, { outline: 0.02 });
      addPart(group, shapes.cone(8), PALETTE.pumpkin, [0.06, 0.3, 0.06], [-prop.w * 0.2, h + 0.17, 0], [0, 0, Math.PI / 2], { outline: 0.015 });
    }
    group.position.set(prop.x, 0, prop.z);
    ctx.group.add(group);
    ctx.collision.addBox(prop.x, prop.z, prop.w, prop.d, h, { sight: false, tag: 'counter' });
    ctx.landmark(prop.x, prop.z, prop.name);
  },

  sacks(prop, ctx) {
    const group = new THREE.Group();
    const spots = [[0, 0, 0.6], [0.6, 0.2, 0.5], [-0.5, 0.3, 0.45], [0.2, -0.5, 0.5]];
    spots.forEach(([x, z, r], index) => {
      addPart(group, shapes.roundedBox(), index % 2 ? 0xe8dcbf : 0xdccba0, [r, r * 1.4, r], [x, r * 0.7, z], [0, index, 0], { outline: 0.03 });
      addPart(group, shapes.box(), PALETTE.hayDark, [r * 0.5, 0.06, r * 0.5], [x, r * 1.4, z], [0, index, 0], { outline: 0 });
    });
    group.position.set(prop.x, 0, prop.z);
    ctx.group.add(group);
    ctx.collision.addCircle(prop.x, prop.z, 0.9, 1.1, { sight: true, tag: 'sacks' });
    ctx.hidingSpot(prop.x, prop.z, 1.1, 'sacks', prop.name, group);
  },

  rug(prop, ctx) {
    const mesh = toonMesh(shapes.box(), PALETTE.plum, [prop.w, 0.03, prop.d], { outline: 0, castShadow: false, receiveShadow: true });
    mesh.position.set(prop.x, 0.02, prop.z);
    ctx.group.add(mesh);
    const border = toonMesh(shapes.box(), PALETTE.gold, [prop.w * 0.8, 0.032, prop.d * 0.7], { outline: 0, castShadow: false });
    border.position.set(prop.x, 0.03, prop.z);
    ctx.group.add(border);
  },

  barrel(prop, ctx) {
    const group = new THREE.Group();
    addPart(group, shapes.cylinder(16), 0x8a5a32, [0.5, 1.0, 0.5], [0, 0.5, 0], null, { outline: 0.04 });
    for (const y of [0.2, 0.8]) addPart(group, shapes.cylinder(16), PALETTE.ink, [0.52, 0.06, 0.52], [0, y, 0], null, { outline: 0 });
    addPart(group, shapes.cylinder(16), 0x6b8f3a, [0.46, 0.05, 0.46], [0, 1.0, 0], null, { outline: 0 });
    group.position.set(prop.x, 0, prop.z);
    ctx.group.add(group);
    ctx.collision.addCircle(prop.x, prop.z, 0.55, 1.1, { sight: false });
    ctx.landmark(prop.x, prop.z, prop.name);
  },

  basket(prop, ctx) {
    const group = new THREE.Group();
    addPart(group, shapes.taper(0.8, 14), PALETTE.hayDark, [0.5, 0.5, 0.5], [0, 0.25, 0], null, { outline: 0.03 });
    for (let index = 0; index < 5; index += 1) {
      const angle = index * 1.3;
      addPart(group, shapes.sphere(8), PALETTE.gold, [0.12, 0.18, 0.12], [Math.cos(angle) * 0.18, 0.5, Math.sin(angle) * 0.18], [0.3, angle, 0], { outline: 0.015 });
    }
    group.position.set(prop.x, 0, prop.z);
    ctx.group.add(group);
    ctx.collision.addCircle(prop.x, prop.z, 0.5, 0.6, { sight: false, tag: 'low' });
    ctx.landmark(prop.x, prop.z, prop.name);
  },
};
