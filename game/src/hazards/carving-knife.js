// The carving knives the farmer throws: a small pool of blades that fly in a straight line from his
// hand, stick into the first wall or prop they meet, and either strike the turkey or whistle past.
// A flap or a dodge roll beats a knife, and a near miss counts toward the "dodge the knife" goal.
import * as THREE from 'three';
import { PALETTE, addPart, shapes } from '../world/toon-kit.js';

const SPEED = 16;
const RANGE = 15;

function buildBlade() {
  const group = new THREE.Group();
  addPart(group, shapes.roundedBox(), PALETTE.woodDark, [0.06, 0.07, 0.2], [0, 0, -0.1], null, { outline: 0.015 });
  addPart(group, shapes.box(), PALETTE.steel, [0.02, 0.1, 0.5], [0, 0.01, 0.2], null, { outline: 0.015 });
  addPart(group, shapes.cone(4), PALETTE.steel, [0.04, 0.14, 0.012], [0, 0.02, 0.5], [Math.PI / 2, 0, Math.PI / 4], { outline: 0.012 });
  // A bright glint on the blade so a thrown knife catches the eye.
  const glint = new THREE.Mesh(shapes.sphere(8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  glint.scale.set(0.05, 0.05, 0.12);
  glint.position.set(0.03, 0.05, 0.28);
  group.add(glint);
  // Motion trail: a soft streak that lies flat behind the blade, shown only in flight so a thrown
  // knife reads clearly as it whistles across the kitchen.
  const trail = new THREE.Mesh(
    new THREE.PlaneGeometry(0.34, 1.9),
    new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
  );
  trail.rotation.x = -Math.PI / 2;
  trail.position.set(0, -0.02, -0.75);
  group.add(trail);
  group.userData.trail = trail;
  return group;
}

export function createKnives(parent, collision) {
  const pool = [];
  for (let index = 0; index < 4; index += 1) {
    const mesh = buildBlade();
    mesh.visible = false;
    parent.add(mesh);
    pool.push({ mesh, trail: mesh.userData.trail, active: false, x: 0, z: 0, dirX: 0, dirZ: 1, travelled: 0, counted: false, stuck: 0 });
  }

  function spawn() {
    return pool.find((knife) => !knife.active && knife.stuck <= 0) ?? pool[0];
  }

  /** Launches a knife from (x, z) along a unit direction. */
  function throwKnife(x, z, dirX, dirZ) {
    const knife = spawn();
    knife.active = true;
    knife.x = x;
    knife.z = z;
    knife.dirX = dirX;
    knife.dirZ = dirZ;
    knife.travelled = 0;
    knife.counted = false;
    knife.stuck = 0;
    knife.mesh.visible = true;
    knife.trail.material.opacity = 0.55;
    knife.mesh.position.set(x, 1.05, z);
    knife.mesh.rotation.set(0, Math.atan2(dirX, dirZ), 0);
  }

  function update(dt, turkey) {
    const events = [];
    for (const knife of pool) {
      if (knife.stuck > 0) {
        knife.stuck -= dt;
        if (knife.stuck <= 0) knife.mesh.visible = false;
        continue;
      }
      if (!knife.active) continue;
      const step = SPEED * dt;
      const nextX = knife.x + knife.dirX * step;
      const nextZ = knife.z + knife.dirZ * step;
      knife.travelled += step;
      // Strike a wall or prop: stick there for a moment.
      if (collision.blocked(nextX, nextZ, 0.1, 0.9) || knife.travelled > RANGE) {
        knife.active = false;
        knife.stuck = 0.8;
        knife.x = nextX;
        knife.z = nextZ;
        knife.mesh.position.set(nextX, 1.0, nextZ);
        knife.mesh.rotation.z = 0.4;
        knife.trail.material.opacity = 0;
        events.push({ type: 'thunk', x: nextX, z: nextZ });
        continue;
      }
      knife.x = nextX;
      knife.z = nextZ;
      knife.mesh.position.set(nextX, 1.05, nextZ);
      knife.mesh.rotation.y = Math.atan2(knife.dirX, knife.dirZ);
      knife.mesh.rotation.x += dt * 4;
      const d = Math.hypot(turkey.x - knife.x, turkey.z - knife.z);
      const overHead = turkey.feet > 1.2;
      if (d < 0.6 && !overHead && !turkey.invulnerable) {
        knife.active = false;
        knife.stuck = 0.5;
        knife.mesh.rotation.z = 0.4;
        knife.trail.material.opacity = 0;
        events.push({ type: 'hit', x: knife.x, z: knife.z });
      } else if (d < 1.3 && !knife.counted) {
        knife.counted = true;
        events.push({ type: 'nearMiss', x: knife.x, z: knife.z });
      }
    }
    return events;
  }

  function clear() {
    for (const knife of pool) { knife.active = false; knife.stuck = 0; knife.mesh.visible = false; knife.mesh.scale.setScalar(1); knife.trail.material.opacity = 0; }
  }

  /** Enlarges the blades for a screenshot scene so a thrown knife reads at thumbnail size. */
  function setShotScale(scale) {
    for (const knife of pool) knife.mesh.scale.setScalar(scale);
  }

  return { throwKnife, update, clear, setShotScale, get anyActive() { return pool.some((knife) => knife.active); } };
}
