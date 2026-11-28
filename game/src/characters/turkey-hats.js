// The hats Wattles can unlock with stars: each is a few toon shapes sat on the head slot.
import * as THREE from 'three';
import { PALETTE, addPart, shapes } from '../world/toon-kit.js';

/** Every unlockable hat, the stars it needs and its name on the wardrobe card. */
export const TURKEY_HATS = [
  { id: 'none', name: 'Bare head', stars: 0 },
  { id: 'acorn', name: 'Acorn cap', stars: 2 },
  { id: 'pilgrim', name: 'Buckle hat', stars: 4 },
  { id: 'leaf', name: 'Maple crown', stars: 6 },
  { id: 'pumpkin', name: 'Pumpkin helm', stars: 9 },
  { id: 'chef', name: 'Ironic toque', stars: 12 },
];

/** Builds the hat's group, or null for a bare head. */
export function buildHat(id) {
  const hat = new THREE.Group();
  switch (id) {
    case 'acorn':
      addPart(hat, shapes.sphere(14), PALETTE.woodDark, [0.16, 0.08, 0.16], [0, 0.02, 0], null, { outline: 0.02 });
      addPart(hat, shapes.cylinder(6), PALETTE.woodDark, [0.015, 0.08, 0.015], [0, 0.1, 0], null, { outline: 0.012 });
      break;
    case 'pilgrim':
      addPart(hat, shapes.cylinder(18), PALETTE.ink, [0.2, 0.02, 0.2], [0, 0, 0], null, { outline: 0.015 });
      addPart(hat, shapes.taper(0.85, 18), 0x3a2e2a, [0.12, 0.2, 0.12], [0, 0.11, 0], null, { outline: 0.02 });
      addPart(hat, shapes.box(), PALETTE.gold, [0.07, 0.05, 0.02], [0, 0.05, 0.115], null, { outline: 0.01 });
      break;
    case 'leaf':
      for (let index = 0; index < 5; index += 1) {
        const angle = (index / 5) * Math.PI * 2;
        const color = [PALETTE.maple, PALETTE.amber, PALETTE.pumpkin][index % 3];
        addPart(hat, shapes.cone(5), color, [0.06, 0.14, 0.02], [Math.sin(angle) * 0.1, 0.04, Math.cos(angle) * 0.1], [0, angle, Math.sin(angle) * 0.3], { outline: 0.012 });
      }
      break;
    case 'pumpkin':
      addPart(hat, shapes.sphere(16), PALETTE.pumpkin, [0.19, 0.13, 0.19], [0, 0.03, 0], null, { outline: 0.02 });
      addPart(hat, shapes.cylinder(6), PALETTE.olive, [0.025, 0.07, 0.025], [0, 0.17, 0], null, { outline: 0.012 });
      break;
    case 'chef':
      addPart(hat, shapes.cylinder(16), PALETTE.white, [0.13, 0.12, 0.13], [0, 0.06, 0], null, { outline: 0.015 });
      addPart(hat, shapes.sphere(14), PALETTE.white, [0.17, 0.1, 0.17], [0, 0.15, 0], null, { outline: 0.018 });
      break;
    default:
      return null;
  }
  return hat;
}
