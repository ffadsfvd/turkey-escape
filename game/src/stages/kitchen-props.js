// The kitchen's props, built from toon shapes like the farm's: walls and windows, counters and the
// stove, the icebox and pantry, the table and chairs to hide under, the carving island with its
// knife block, flour sacks, the rug, a pickle barrel, the corn basket, and the back door to freedom.
// The oven itself is a hazard (see hazards/oven.js); everything here is scenery, collision and
// landmarks. Each builder registers what it is so the caught screen can name it.
import * as THREE from 'three';
import { PALETTE, addPart, shapes, toonMesh } from '../world/toon-kit.js';
import { farmVistaTexture } from '../world/backdrop.js';

// Yaw for a wall-mounted prop so its front faces into the room, by which wall it sits on.
const WALL_FACE = { north: 0, east: Math.PI / 2, south: Math.PI, west: -Math.PI / 2 };

function wallSegment(prop, ctx, height, color) {
  const dx = prop.x2 - prop.x1;
  const dz = prop.z2 - prop.z1;
  const length = Math.hypot(dx, dz) || 0.1;
  const group = new THREE.Group();
  // The box's length runs along its local x: turn local x onto the segment (dx, dz).
  const yaw = Math.atan2(-dz, dx);
  const panel = addPart(group, shapes.box(), color, [length, height, 0.3], [0, height / 2, 0], null, { outline: 0.05, receiveShadow: true });
  panel.rotation.y = yaw;
  addPart(group, shapes.box(), PALETTE.cream, [length, 0.25, 0.34], [0, 0.12, 0], null, { outline: 0 }).rotation.y = yaw;
  group.position.set(prop.x1 + dx / 2, 0, prop.z1 + dz / 2);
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
    // The frame and pane sit proud of the wall's inner face (the wall is 0.3 m thick), so the room
    // side actually shows them rather than the wall occluding them. `facing` turns the window to sit
    // on a side wall (the proud offsets rotate with it, so the pane always faces into the room).
    addPart(group, shapes.box(), PALETTE.woodDark, [1.9, 1.7, 0.16], [0, 2.3, 0.16], null, { outline: 0.03 });
    // The same farm outside, painted on the pane (S2): rolling hills, a red barn and silo, tree lines
    // and a fence, so the kitchen and farmhouse windows look out onto the farm rather than a flat glow.
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.3), new THREE.MeshBasicMaterial({ map: farmVistaTexture() }));
    pane.position.set(0, 2.3, 0.26);
    group.add(pane);
    addPart(group, shapes.box(), PALETTE.cream, [0.08, 1.3, 0.04], [0, 2.3, 0.3], null, { outline: 0 });
    addPart(group, shapes.box(), PALETTE.cream, [1.5, 0.08, 0.04], [0, 2.3, 0.3], null, { outline: 0 });
    // Short gingham curtains either side, for a homely Thanksgiving kitchen window (R1).
    for (const sx of [-1, 1]) {
      const curtain = addPart(group, shapes.box(), 0xcf5a3c, [0.3, 1.4, 0.05], [sx * 0.78, 2.35, 0.32], null, { outline: 0.02 });
      curtain.scale.z = 1;
    }
    addPart(group, shapes.box(), 0xcf5a3c, [1.9, 0.26, 0.06], [0, 3.02, 0.33], null, { outline: 0.02 });
    group.position.set(prop.x, 0, prop.z);
    group.rotation.y = WALL_FACE[prop.facing] ?? 0;
    ctx.group.add(group);
  },

  /**
   * A wall calendar turned to NOVEMBER with Thanksgiving circled in red (R1): a quick, unmistakable
   * "the big dinner is today" cue in the kitchen, painted to a canvas. Wall-mounted, `facing` aware.
   */
  calendar(prop, ctx) {
    const group = new THREE.Group();
    addPart(group, shapes.box(), PALETTE.woodDark, [1.0, 1.25, 0.08], [0, 0, 0.04], null, { outline: 0.03 });
    const canvas = document.createElement('canvas');
    canvas.width = 200;
    canvas.height = 250;
    const g = canvas.getContext('2d');
    g.fillStyle = '#f3ead0';
    g.fillRect(0, 0, 200, 250);
    g.fillStyle = '#b5472f';
    g.fillRect(0, 0, 200, 52);
    g.fillStyle = '#fff';
    g.font = '900 34px "Arial Black", "Segoe UI Black", sans-serif';
    g.textAlign = 'center';
    g.fillText('NOVEMBER', 100, 38);
    g.fillStyle = '#5a4030';
    g.font = '700 18px "Trebuchet MS", sans-serif';
    const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    for (let c = 0; c < 7; c += 1) g.fillText(days[c], 18 + c * 27, 78);
    g.font = '16px "Trebuchet MS", sans-serif';
    let day = 1;
    for (let row = 0; row < 5 && day <= 30; row += 1) {
      for (let col = 0; col < 7 && day <= 30; col += 1) {
        if (row === 0 && col < 2) continue;
        const x = 18 + col * 27;
        const y = 104 + row * 30;
        g.fillStyle = '#5a4030';
        g.fillText(String(day), x, y);
        day += 1;
      }
    }
    // Circle the fourth Thursday (Thanksgiving) in red, with a tiny turkey glyph.
    g.strokeStyle = '#d4342a';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(18 + 5 * 27, 104 + 3 * 30 - 5, 15, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#d4342a';
    g.font = 'italic 900 15px "Arial Black", sans-serif';
    g.fillText('EAT!', 18 + 5 * 27, 104 + 4 * 30 + 6);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.08), new THREE.MeshBasicMaterial({ map: texture }));
    face.position.set(0, 0, 0.085);
    group.add(face);
    group.position.set(prop.x, prop.y ?? 2.35, prop.z);
    group.rotation.y = WALL_FACE[prop.facing] ?? 0;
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
    }
    // A pie cooling on top, the reason the kitchen smells of cinnamon.
    addPart(group, shapes.cylinder(16), 0xd99a4a, [0.4, 0.14, 0.4], [prop.w * 0.2, h + 0.15, 0], null, { outline: 0.03 });
    group.position.set(prop.x, 0, prop.z);
    ctx.group.add(group);
    // A solid waist-high body so the turkey can never stand inside the table (S1): it may only get
    // under it by hiding (press E at the hiding spot), which freezes it at the centre. Flappable over
    // like a counter. The box matches the tabletop footprint.
    ctx.collision.addBox(prop.x, prop.z, prop.w, prop.d, 1.0, { sight: false, tag: 'table' });
    ctx.hidingSpot(prop.x, prop.z, Math.max(prop.w, prop.d) / 2, 'table', prop.name, group);
  },

  /**
   * The Thanksgiving dinner table, laid for the feast with an EMPTY roasting platter at its centre
   * (waiting for Wattles), pies, a cranberry bowl, a plate of corn and a lit candle. It is also a
   * hiding spot — dive under the table. This prop is what makes the kitchen read as Thanksgiving.
   */
  feastTable(prop, ctx) {
    const group = new THREE.Group();
    const h = 1.05;
    addPart(group, shapes.roundedBox(), PALETTE.wood, [prop.w, 0.16, prop.d], [0, h, 0], null, { outline: 0.04 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      addPart(group, shapes.box(), PALETTE.woodDark, [0.16, h, 0.16], [sx * (prop.w / 2 - 0.3), h / 2, sz * (prop.d / 2 - 0.3)], null, { outline: 0.02 });
    }
    // A cream tablecloth draped over the top.
    addPart(group, shapes.roundedBox(), 0xf1e7cf, [prop.w + 0.3, 0.08, prop.d + 0.3], [0, h + 0.1, 0], null, { outline: 0.03 });
    // The empty silver roasting platter at the centre, with a garnish ring and a lonely sprig.
    addPart(group, shapes.cylinder(22), 0xd7dbdf, [0.64, 0.05, 0.46], [0, h + 0.19, 0], null, { outline: 0.03 });
    addPart(group, shapes.torus(0.18), 0xc2c7cc, [0.62, 0.62, 0.42], [0, h + 0.2, 0], [Math.PI / 2, 0, 0], { outline: 0.02 });
    for (let index = 0; index < 7; index += 1) {
      const a = (index / 7) * Math.PI * 2;
      addPart(group, shapes.sphere(6), PALETTE.olive, [0.05, 0.03, 0.05], [Math.sin(a) * 0.5, h + 0.21, Math.cos(a) * 0.32], null, { outline: 0 });
    }
    addPart(group, shapes.capsule(), PALETTE.maple, [0.04, 0.07, 0.04], [0.1, h + 0.24, 0], [0.4, 0, 0.3], { outline: 0 });
    // Two pumpkin pies with a lattice-brown filling.
    for (const px of [-1, 1]) {
      addPart(group, shapes.cylinder(18), 0xe8d3a6, [0.3, 0.1, 0.3], [px * prop.w * 0.3, h + 0.17, -prop.d * 0.24], null, { outline: 0.025 });
      addPart(group, shapes.cylinder(18), 0xb9772f, [0.25, 0.05, 0.25], [px * prop.w * 0.3, h + 0.23, -prop.d * 0.24], null, { outline: 0 });
    }
    // A bowl of cranberry sauce.
    addPart(group, shapes.sphere(14), PALETTE.cream, [0.2, 0.13, 0.2], [prop.w * 0.33, h + 0.19, prop.d * 0.25], null, { outline: 0.02 });
    addPart(group, shapes.sphere(12), 0x8c1f22, [0.16, 0.11, 0.16], [prop.w * 0.33, h + 0.25, prop.d * 0.25], null, { outline: 0 });
    // A plate of corn cobs.
    addPart(group, shapes.cylinder(16), PALETTE.white, [0.24, 0.03, 0.24], [-prop.w * 0.33, h + 0.17, prop.d * 0.25], null, { outline: 0.02 });
    for (let index = 0; index < 3; index += 1) {
      addPart(group, shapes.capsule(), PALETTE.gold, [0.05, 0.08, 0.05], [-prop.w * 0.33 + (index - 1) * 0.11, h + 0.23, prop.d * 0.25], [Math.PI / 2, 0, 0.3], { outline: 0.015 });
    }
    // A lit candlestick.
    addPart(group, shapes.cylinder(8), 0xe8dcc0, [0.05, 0.34, 0.05], [0, h + 0.3, prop.d * 0.3], null, { outline: 0.02 });
    addPart(group, shapes.cone(8), PALETTE.gold, [0.045, 0.14, 0.045], [0, h + 0.54, prop.d * 0.3], null, { outline: 0 });
    group.position.set(prop.x, 0, prop.z);
    group.rotation.y = prop.rot ?? 0;
    ctx.group.add(group);
    // Solid body (S1): the turkey can never stand inside the laid table; it only gets under it by
    // hiding (E at the spot). The dinner table is the stage's centrepiece hiding place.
    ctx.collision.addBox(prop.x, prop.z, prop.w, prop.d, 1.0, { sight: false, tag: 'table' });
    ctx.hidingSpot(prop.x, prop.z, Math.max(prop.w, prop.d) / 2, 'table', prop.name, group);
    ctx.landmark(prop.x, prop.z, prop.name);
  },

  /**
   * A slate chalkboard on the wall: "TONIGHT'S FEAST — ROAST TURKEY". The game crosses it out with a
   * red scrawl when Wattles escapes the kitchen. Drawn to a canvas texture, two states on demand.
   */
  chalkboard(prop, ctx) {
    const group = new THREE.Group();
    addPart(group, shapes.box(), PALETTE.woodDark, [2.3, 1.55, 0.12], [0, 0, 0], null, { outline: 0.04 });
    function paint(crossed) {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 350;
      const g = canvas.getContext('2d');
      g.fillStyle = '#243029';
      g.fillRect(0, 0, 512, 350);
      g.strokeStyle = 'rgba(243,234,208,0.5)';
      g.lineWidth = 5;
      g.strokeRect(20, 20, 472, 310);
      g.fillStyle = '#f3ead0';
      g.textAlign = 'center';
      g.font = 'italic 700 42px "Trebuchet MS", sans-serif';
      g.fillText("TONIGHT'S FEAST", 256, 78);
      g.font = '900 76px "Arial Black", "Segoe UI Black", sans-serif';
      g.fillText('ROAST TURKEY', 256, 172);
      g.font = 'italic 34px "Trebuchet MS", sans-serif';
      g.fillText('— with all the trimmings —', 256, 232);
      g.font = '30px "Trebuchet MS", sans-serif';
      g.fillText('Thursday  ·  6 o\u2019clock sharp', 256, 288);
      if (crossed) {
        g.strokeStyle = '#e23a2c';
        g.lineWidth = 15;
        g.lineCap = 'round';
        g.beginPath(); g.moveTo(70, 120); g.lineTo(442, 210); g.stroke();
        g.beginPath(); g.moveTo(70, 210); g.lineTo(442, 120); g.stroke();
        g.save();
        g.translate(256, 300);
        g.rotate(-0.09);
        g.fillStyle = '#ffd23f';
        g.font = '900 italic 50px "Arial Black", sans-serif';
        g.fillText('ESCAPED!', 0, 0);
        g.restore();
      }
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      return texture;
    }
    const material = new THREE.MeshBasicMaterial({ map: paint(false) });
    const slate = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 1.32), material);
    slate.position.set(0, 0, 0.07);
    group.add(slate);
    group.position.set(prop.x, prop.y ?? 2.2, prop.z);
    group.rotation.y = prop.rot ?? 0;
    ctx.group.add(group);
    ctx.addDynamic('chalkboard', {
      crossOut() {
        const old = material.map;
        material.map = paint(true);
        material.needsUpdate = true;
        old?.dispose?.();
      },
    });
    if (prop.name) ctx.landmark(prop.x, prop.z, prop.name);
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

  /** A drooping autumn garland of leaves and berries, strung along a wall as Thanksgiving dressing. */
  garland(prop, ctx) {
    const group = new THREE.Group();
    const w = prop.w ?? 6;
    const n = Math.max(6, Math.round(w / 0.5));
    const tones = [PALETTE.maple, PALETTE.amber, PALETTE.pumpkin, PALETTE.barnRed, PALETTE.olive];
    for (let index = 0; index <= n; index += 1) {
      const t = index / n;
      const x = (t - 0.5) * w;
      const y = -Math.sin(t * Math.PI) * 0.45;
      addPart(group, shapes.sphere(6), tones[index % tones.length], [0.13, 0.1, 0.03], [x, y, 0], [0.2, 0, t * 7], { outline: 0.015 });
      if (index % 2 === 0) addPart(group, shapes.sphere(6), PALETTE.barnRed, [0.04, 0.04, 0.04], [x, y - 0.12, 0.02], null, { outline: 0 });
    }
    group.position.set(prop.x, prop.y ?? 3.3, prop.z);
    group.rotation.y = prop.rot ?? 0;
    ctx.group.add(group);
  },

  /** A small decorative pumpkin or gourd. On a counter it is pure dressing; a fat one on the floor
   * gets a collider so the turkey cannot walk through it (S1). */
  gourd(prop, ctx) {
    const group = new THREE.Group();
    const r = prop.r ?? 0.22;
    addPart(group, shapes.sphere(14), prop.color ?? PALETTE.pumpkin, [r, r * 0.8, r], [0, r * 0.8, 0], null, { outline: 0.02 });
    addPart(group, shapes.cylinder(6), PALETTE.olive, [0.03, r * 0.5, 0.03], [0, r * 1.5, 0], null, { outline: 0.012 });
    group.position.set(prop.x, prop.y ?? 0, prop.z);
    ctx.group.add(group);
    if ((prop.y ?? 0) < 0.3 && r >= 0.3) ctx.collision.addCircle(prop.x, prop.z, r * 0.95, r * 1.6, { sight: false, tag: 'low' });
  },

  /**
   * A slatted wooden produce crate (S4), filled with apples, potatoes or corn: a waist-high block the
   * turkey can flap over or weave round, and that Gristle and Biscuit must path around. Its collider
   * matches the box. Used in the larder, the laundry, the coop yard and the kitchen garden.
   */
  crate(prop, ctx) {
    const group = new THREE.Group();
    const s = prop.s ?? 0.9;
    addPart(group, shapes.box(), 0xc4955a, [s, s * 0.92, s], [0, s * 0.46, 0], null, { outline: 0.035 });
    for (const y of [0.18, 0.5, 0.82]) {
      addPart(group, shapes.box(), 0x8a5a32, [s + 0.03, s * 0.08, s + 0.03], [0, s * 0.92 * y, 0], null, { outline: 0 });
    }
    const fill = { apples: PALETTE.barnRed, potatoes: 0xb08a5a, corn: PALETTE.gold, squash: PALETTE.pumpkin }[prop.fill ?? 'apples'];
    for (let index = 0; index < 5; index += 1) {
      const a = index * 1.37;
      addPart(group, shapes.sphere(8), fill, [s * 0.16, s * 0.14, s * 0.16], [Math.cos(a) * s * 0.24, s * 0.95, Math.sin(a) * s * 0.24], null, { outline: 0.015 });
    }
    group.position.set(prop.x, 0, prop.z);
    ctx.group.add(group);
    ctx.collision.addBox(prop.x, prop.z, s, s, s * 0.95, { sight: false, tag: 'counter' });
    if (prop.name) ctx.landmark(prop.x, prop.z, prop.name);
  },
};
