// The ovens of the kitchen: each sits against a wall and, on its own clock, telegraphs with a
// brightening glow and an open door, then blasts a cone of heat across the aisle for a beat. The
// blast hurts the turkey but also singes the farmer if he is caught in it (the kitchen's lure goal).
// Built here rather than in the prop kit because the oven is a hazard, not scenery.
import * as THREE from 'three';
import { PALETTE, addPart, shapes } from '../world/toon-kit.js';

const TELL = 1.2;
const BLAST = 1.0;
const DIRS = { west: [-1, 0], east: [1, 0], north: [0, -1], south: [0, 1] };

export function createOvens(stage, parent, collision) {
  const specs = (stage.props ?? []).filter((prop) => prop.type === 'oven');
  const ovens = specs.map((prop) => {
    const [dx, dz] = DIRS[prop.facing] ?? DIRS.west;
    const group = new THREE.Group();
    group.position.set(prop.x, 0, prop.z);
    addPart(group, shapes.roundedBox(), PALETTE.ovenBody, [1.5, 2.2, 1.6], [0, 1.1, 0], null, { outline: 0.05 });
    addPart(group, shapes.box(), 0x2a2727, [0.2, 2.2, 1.6], [dx * 0.76, 1.1, 0], null, { outline: 0 });
    // The door and its glowing window, facing the aisle.
    const door = addPart(group, shapes.box(), 0x4a4645, [0.12, 1.0, 1.1], [dx * 0.82, 0.9, 0], null, { outline: 0.03 });
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.7), new THREE.MeshBasicMaterial({ color: PALETTE.ovenGlow, transparent: true, opacity: 0.4 }));
    glow.position.set(dx * 0.9, 0.9, 0);
    glow.rotation.y = dx !== 0 ? Math.PI / 2 : 0;
    group.add(glow);
    // Dials and a stovetop.
    for (let index = 0; index < 3; index += 1) addPart(group, shapes.cylinder(10), PALETTE.steel, [0.08, 0.05, 0.08], [-0.4 + index * 0.4, 1.9, dz === 0 ? dx * 0.7 : 0.6], [Math.PI / 2, 0, 0], { outline: 0.01 });
    // The heat blast: a cluster of flame cones that flares out of the door.
    const blast = new THREE.Group();
    blast.position.set(dx * 1.0, 0.9, 0);
    const flames = [];
    for (let index = 0; index < 5; index += 1) {
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.3, 1.4, 8),
        new THREE.MeshBasicMaterial({ color: index % 2 ? 0xffd23f : PALETTE.ovenGlow, transparent: true, opacity: 0.85 }),
      );
      flame.rotation.z = dx > 0 ? -Math.PI / 2 : dx < 0 ? Math.PI / 2 : 0;
      flame.rotation.x = dz > 0 ? Math.PI / 2 : dz < 0 ? -Math.PI / 2 : 0;
      flame.position.set(0, (index - 2) * 0.35, 0);
      blast.add(flame);
      flames.push(flame);
    }
    blast.visible = false;
    group.add(blast);
    parent.add(group);
    collision.addBox(prop.x, prop.z, 1.6, 1.7, 2.2, { sight: true, tag: 'appliance' });

    const len = 5.2;
    const halfWidth = 1.5;
    return { prop, dx, dz, glow, blast, flames, door, len, halfWidth, phase: 'idle' };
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
      oven.glow.material.opacity = phase === 'idle' ? 0.35 : 0.5 + k * 0.5;
      oven.blast.visible = hot;
      if (hot) {
        const flare = 0.6 + Math.sin(time * 30) * 0.15 + k * 0.5;
        oven.blast.scale.set(flare, oven.len / 1.4, flare);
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
