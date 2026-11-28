// Turns a stage's data into a live scene: paints and lays the ground, builds every prop through the
// farm and kitchen prop kits (each registering its collision, hiding spots and landmarks), scatters
// the corn pickups, raises the glowing exit marker, and bakes the farmer's walk grid. It returns
// everything the game loop needs to run the stage.
import * as THREE from 'three';
import { createCollisionMap } from './collision-map.js';
import { paintGround } from './ground-painter.js';
import { FARM_PROPS } from './farm-props.js';
import { KITCHEN_PROPS } from '../stages/kitchen-props.js';
import { createPathFinder } from '../ai/path-finder.js';
import { createBackdrop } from './backdrop.js';
import { POWERUPS } from '../player/power-ups.js';
import { PALETTE, shapes, toonMesh, addPart, markerMaterial } from './toon-kit.js';

const BUILDERS = { ...FARM_PROPS, ...KITCHEN_PROPS };

function makeCorn(x, z, parent) {
  const group = new THREE.Group();
  addPart(group, shapes.capsule(), PALETTE.gold, [0.12, 0.16, 0.12], [0, 0.45, 0], null, { outline: 0.02 });
  for (const side of [-1, 1]) {
    addPart(group, shapes.sphere(8), PALETTE.olive, [0.07, 0.22, 0.03], [side * 0.1, 0.4, 0], [0, 0, side * 0.5], { outline: 0.015 });
  }
  group.position.set(x, 0, z);
  parent.add(group);
  return { x, z, group, taken: false };
}

/** A glowing, bobbing power-up pickup: a golden cob or a violet feather over a bright ground ring. */
function makePowerUp(x, z, type, parent) {
  const def = POWERUPS[type] ?? POWERUPS.dash;
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.74, 26), markerMaterial(def.glow, 0.7));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  group.add(ring);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.62, 26), markerMaterial(def.color, 0.26));
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.04;
  group.add(disc);

  // The floating item bobs and spins (animated by the game loop).
  const bob = new THREE.Group();
  bob.position.y = 0.95;
  group.add(bob);
  if (def.shape === 'feather') {
    const quill = addPart(bob, shapes.sphere(14), def.color, [0.16, 0.42, 0.06], [0, 0, 0], [0.2, 0, 0.25], { outline: 0.03 });
    addPart(bob, shapes.sphere(12), def.glow, [0.1, 0.16, 0.05], [0, 0.26, 0.01], [0.2, 0, 0.25], { outline: 0 });
    addPart(bob, shapes.cylinder(6), 0xf2ead0, [0.012, 0.2, 0.012], [0, -0.26, -0.03], [0.2, 0, 0], { outline: 0 });
    quill.castShadow = false;
  } else {
    addPart(bob, shapes.capsule(), def.color, [0.17, 0.26, 0.17], [0, 0, 0], null, { outline: 0.028 });
    for (const side of [-1, 1]) {
      addPart(bob, shapes.sphere(8), PALETTE.olive, [0.08, 0.3, 0.04], [side * 0.13, -0.04, 0], [0, 0, side * 0.5], { outline: 0.015 });
    }
    // Sparkle pips to say "special".
    for (let index = 0; index < 3; index += 1) {
      addPart(bob, shapes.sphere(8), def.glow, [0.05, 0.05, 0.05], [Math.sin(index * 2.1) * 0.24, 0.1 + index * 0.08, Math.cos(index * 2.1) * 0.24], null, { outline: 0 });
    }
  }
  parent.add(group);
  return { x, z, type, def, group, bob, taken: false };
}

function buildExitMarker(stage, parent) {
  const group = new THREE.Group();
  group.position.set(stage.exit.x, 0, stage.exit.z);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(stage.exit.w * 0.5, stage.exit.w * 0.62, 28),
    markerMaterial(0x7cf08a, 0.6),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  group.add(ring);
  const glow = new THREE.Mesh(
    new THREE.CircleGeometry(stage.exit.w * 0.55, 28),
    markerMaterial(0xaef5b4, 0.22),
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.04;
  group.add(glow);
  const arrows = new THREE.Group();
  for (let index = 0; index < 2; index += 1) {
    const arrow = toonMesh(shapes.cone(4), 0x5fd873, [0.4, 0.7, 0.1], { outline: 0.03, castShadow: false });
    arrow.rotation.x = -Math.PI / 2;
    arrow.position.set(0, 2.2 + index * 0.8, 0.3);
    arrows.add(arrow);
  }
  group.add(arrows);
  parent.add(group);
  return { group, ring, arrows };
}

export function buildStage(stage) {
  const root = new THREE.Group();
  const collision = createCollisionMap(stage.bounds);
  const landmarks = [];
  const hidingSpots = [];
  const dynamics = {};
  const ctx = {
    group: root,
    collision,
    landmark(x, z, name) { if (name) landmarks.push({ x, z, name }); },
    hidingSpot(x, z, r, type, name, group) { hidingSpots.push({ x, z, r, type, name, group }); },
    // Props that the game mutates later (e.g. the chalkboard crossed out on escape) register here.
    addDynamic(key, value) { dynamics[key] = value; },
  };

  const { minX, maxX, minZ, maxZ } = stage.bounds;
  const width = maxX - minX;
  const depth = maxZ - minZ;
  const { texture } = paintGround(stage);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshToonMaterial({ map: texture }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set((minX + maxX) / 2, 0, (minZ + maxZ) / 2);
  ground.receiveShadow = true;
  root.add(ground);

  const outdoor = stage.theme !== 'kitchen' && stage.theme !== 'house';
  if (outdoor) {
    const apron = new THREE.Mesh(
      new THREE.PlaneGeometry(width + 120, depth + 120),
      new THREE.MeshToonMaterial({ color: stage.theme === 'night' ? 0x303650 : 0x8f983c }),
    );
    apron.rotation.x = -Math.PI / 2;
    apron.position.set((minX + maxX) / 2, -0.02, (minZ + maxZ) / 2);
    apron.receiveShadow = true;
    root.add(apron);
    // Fill the land beyond the fences with distant toon scenery (S2): hills, fields, tree lines, a
    // silo, a windmill, a winding river with a bridge, a dirt road and a flock of crows. No collision.
    createBackdrop(stage, root);
  } else {
    const ceilingFill = new THREE.Mesh(
      new THREE.PlaneGeometry(width + 2, depth + 2),
      new THREE.MeshBasicMaterial({ color: 0x1a120c }),
    );
    ceilingFill.rotation.x = Math.PI / 2;
    ceilingFill.position.set((minX + maxX) / 2, 4.2, (minZ + maxZ) / 2);
    root.add(ceilingFill);
  }

  for (const prop of stage.props) {
    const builder = BUILDERS[prop.type];
    if (builder) builder(prop, ctx);
  }

  const exit = buildExitMarker(stage, root);
  const corn = (stage.pickups ?? []).map(([x, z]) => makeCorn(x, z, root));
  const powerUps = (stage.powerups ?? []).map(([x, z, type]) => makePowerUp(x, z, type, root));
  const pathFinder = createPathFinder(collision, 0.5);

  return { root, collision, pathFinder, landmarks, hidingSpots, corn, powerUps, exit, groundTexture: texture, dynamics };
}
