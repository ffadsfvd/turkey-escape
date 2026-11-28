// The ovens of the kitchen: each sits against a wall and, on its own clock, telegraphs with a
// brightening window and a door that drops open, then blasts a cone of heat across the aisle for a
// beat. The blast hurts the turkey but also singes the farmer if he is caught in it (the kitchen's
// lure goal). A cartoon oven that reads at a glance: a cream enamel body, a big glowing round window,
// a row of knobs and a temperature dial with a needle, a drop-down door. Built here, not in the prop
// kit, because the oven is a hazard, not scenery.
import * as THREE from 'three';
import { PALETTE, addPart, shapes } from '../world/toon-kit.js';

const TELL = 1.2;
const BLAST = 1.0;
const DIRS = { west: [-1, 0], east: [1, 0], north: [0, -1], south: [0, 1] };

function basic(color, opacity = 1) {
  return new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, side: THREE.DoubleSide });
}

export function createOvens(stage, parent, collision) {
  const specs = (stage.props ?? []).filter((prop) => prop.type === 'oven');
  const ovens = specs.map((prop) => {
    const [dx, dz] = DIRS[prop.facing] ?? DIRS.west;
    const group = new THREE.Group();
    group.position.set(prop.x, 0, prop.z);

    // Cream enamel body with a steel stovetop and burners.
    addPart(group, shapes.roundedBox(), 0xdccdb0, [1.5, 2.2, 1.6], [0, 1.1, 0], null, { outline: 0.05 });
    addPart(group, shapes.box(), 0xb9a988, [1.58, 0.14, 1.68], [0, 2.17, 0], null, { outline: 0.03 });
    addPart(group, shapes.box(), 0x9a948c, [1.42, 0.08, 1.52], [0, 2.26, 0], null, { outline: 0.02 });
    for (const [bx, bz] of [[-0.35, -0.3], [0.35, -0.3], [-0.35, 0.3], [0.35, 0.3]]) {
      addPart(group, shapes.torus(0.3), PALETTE.ink, [0.14, 0.14, 0.14], [bx, 2.32, bz], [Math.PI / 2, 0, 0], { outline: 0.01 });
    }

    // Everything that faces the aisle lives on a face group, its local +z pointing outward.
    const face = new THREE.Group();
    face.rotation.y = Math.atan2(dx, dz);
    group.add(face);
    const FZ = 0.78;

    // A big round window, dark glass over an orange glow, in an ink frame.
    const winDark = new THREE.Mesh(new THREE.CircleGeometry(0.42, 22), basic(0x231610));
    winDark.position.set(0, 0.98, FZ + 0.005);
    face.add(winDark);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.35, 22), basic(PALETTE.ovenGlow, 0.5));
    glow.position.set(0, 0.98, FZ + 0.012);
    face.add(glow);
    addPart(face, shapes.torus(0.14), PALETTE.ink, [0.5, 0.5, 0.26], [0, 0.98, FZ], null, { outline: 0 });

    // Control panel across the top with three knobs and a temperature dial with a needle.
    addPart(face, shapes.box(), 0xb7a684, [1.3, 0.34, 0.12], [0, 1.78, FZ - 0.02], null, { outline: 0.025 });
    for (let index = 0; index < 3; index += 1) {
      addPart(face, shapes.cylinder(10), PALETTE.ink, [0.055, 0.05, 0.055], [-0.5 + index * 0.26, 1.78, FZ + 0.03], [Math.PI / 2, 0, 0], { outline: 0.012 });
      addPart(face, shapes.box(), PALETTE.cream, [0.012, 0.05, 0.012], [-0.5 + index * 0.26, 1.78, FZ + 0.06], [0, 0, index], { outline: 0 });
    }
    addPart(face, shapes.cylinder(16), 0xf1ead9, [0.15, 0.04, 0.15], [0.46, 1.78, FZ + 0.02], [Math.PI / 2, 0, 0], { outline: 0.015 });
    const needle = new THREE.Group();
    needle.position.set(0.46, 1.78, FZ + 0.06);
    face.add(needle);
    addPart(needle, shapes.box(), PALETTE.barnRed, [0.018, 0.12, 0.018], [0, 0.05, 0], null, { outline: 0 });

    // A drop-down door hinged at the bottom, covering the window when shut.
    const doorPivot = new THREE.Group();
    doorPivot.position.set(0, 0.42, FZ);
    face.add(doorPivot);
    addPart(doorPivot, shapes.roundedBox(), 0xcfc0a0, [1.16, 1.12, 0.1], [0, 0.56, 0.02], null, { outline: 0.03 });
    addPart(doorPivot, shapes.box(), PALETTE.ink, [0.9, 0.08, 0.06], [0, 1.0, 0.08], null, { outline: 0.012 });

    // The heat blast: a cluster of flame cones that flares out of the open door, pointing outward.
    const blast = new THREE.Group();
    blast.position.set(0, 0.95, FZ + 0.3);
    const flames = [];
    for (let index = 0; index < 5; index += 1) {
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.3, 1.4, 8),
        basic(index % 2 ? 0xffd23f : PALETTE.ovenGlow, 0.85),
      );
      flame.rotation.x = Math.PI / 2;
      flame.position.set((index - 2) * 0.16, 0, 0);
      blast.add(flame);
      flames.push(flame);
    }
    blast.visible = false;
    face.add(blast);

    parent.add(group);
    collision.addBox(prop.x, prop.z, 1.6, 1.7, 2.2, { sight: true, tag: 'appliance' });

    const len = 5.2;
    const halfWidth = 1.5;
    return { prop, dx, dz, glow, blast, flames, doorPivot, needle, len, halfWidth, phase: 'idle', doorOpen: 0 };
  });

  function phaseOf(oven, time) {
    const t = (time + (oven.prop.offset ?? 0)) % oven.prop.period;
    const left = oven.prop.period - t;
    if (left < BLAST) return { phase: 'blast', k: 1 - left / BLAST };
    if (left < BLAST + TELL) return { phase: 'tell', k: 1 - (left - BLAST) / TELL };
    return { phase: 'idle', k: 0 };
  }

  function inZone(oven, x, z) {
    const rx = x - oven.prop.x;
    const rz = z - oven.prop.z;
    const along = rx * oven.dx + rz * oven.dz;
    const across = rx * -oven.dz + rz * oven.dx;
    return along > 0.4 && along < oven.len && Math.abs(across) < oven.halfWidth;
  }

  function update(dt, time) {
    for (const oven of ovens) {
      const { phase, k } = phaseOf(oven, time);
      oven.phase = phase;
      const hot = phase === 'blast';
      oven.glow.material.opacity = phase === 'idle' ? 0.38 : 0.5 + k * 0.5;
      // The temperature needle swings up as the oven heats toward a blast.
      const heat = phase === 'idle' ? 0 : phase === 'tell' ? k * 0.6 : 0.6 + k * 0.4;
      oven.needle.rotation.z = -heat * 1.9 + 0.95;
      // The door drops open as it preheats and gapes wide on the blast.
      const targetOpen = hot ? 1.5 : phase === 'tell' ? 0.25 + k * 0.5 : 0;
      oven.doorOpen += (targetOpen - oven.doorOpen) * Math.min(1, dt * 12);
      oven.doorPivot.rotation.x = oven.doorOpen;
      oven.blast.visible = hot;
      if (hot) {
        const flare = 0.6 + Math.sin(time * 30) * 0.15 + k * 0.5;
        oven.blast.scale.set(flare, flare, oven.len / 1.4);
        for (const flame of oven.flames) flame.material.opacity = 0.6 + Math.random() * 0.4;
      }
    }
  }

  return {
    update,
    get anyBlast() { return ovens.some((oven) => oven.phase === 'blast'); },
    get anyTell() { return ovens.some((oven) => oven.phase === 'tell'); },
    /** True when the point is inside a live heat blast. */
    blastingAt(x, z) {
      return ovens.some((oven) => oven.phase === 'blast' && inZone(oven, x, z));
    },
  };
}
