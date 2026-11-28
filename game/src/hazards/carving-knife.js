// The carving knives the farmer throws: a small pool of blades that fly in a straight line from his
// hand, tumbling end over end behind a motion streak, stick into the first wall or prop they meet,
// and either strike the turkey or whistle past. A flap or a dodge roll beats a knife, and a near miss
// counts toward the "dodge the knife" goal.
import * as THREE from 'three';
import { PALETTE, addPart, shapes } from '../world/toon-kit.js';

const SPEED = 16;
const RANGE = 15;
const TRAIL_OPACITY = 0.8;

let streakMaps = null;

/** Two soft gradient strips (bright at the blade, clear at the tail), one per streak orientation. */
function streakTextures() {
  if (streakMaps) return streakMaps;
  const make = (horizontal) => {
    const canvas = document.createElement('canvas');
    canvas.width = horizontal ? 128 : 16;
    canvas.height = horizontal ? 16 : 128;
    const g = canvas.getContext('2d');
    const gradient = horizontal ? g.createLinearGradient(0, 0, 128, 0) : g.createLinearGradient(0, 128, 0, 0);
    gradient.addColorStop(0, 'rgba(255,250,225,0.95)');
    gradient.addColorStop(0.35, 'rgba(255,236,170,0.55)');
    gradient.addColorStop(1, 'rgba(255,236,170,0)');
    g.fillStyle = gradient;
    g.fillRect(0, 0, canvas.width, canvas.height);
    // Feather the long edges so the streak reads as motion blur, not a slab.
    const edge = horizontal ? g.createLinearGradient(0, 0, 0, 16) : g.createLinearGradient(0, 0, 16, 0);
    edge.addColorStop(0, 'rgba(0,0,0,1)');
    edge.addColorStop(0.3, 'rgba(0,0,0,0)');
    edge.addColorStop(0.7, 'rgba(0,0,0,0)');
    edge.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = edge;
    g.fillRect(0, 0, canvas.width, canvas.height);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };
  streakMaps = { flat: make(false), upright: make(true) };
  return streakMaps;
}

function streakMaterial(map) {
  return new THREE.MeshBasicMaterial({ map, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
}

function buildBlade() {
  // The outer group flies and faces the line of flight; the inner blade tumbles inside it, so the
  // motion streak stays straight behind the knife instead of spinning with it.
  const group = new THREE.Group();
  const blade = new THREE.Group();
  group.add(blade);
  // Dark wooden handle with two brass rivets, then a steel bolster where the blade meets the grip.
  addPart(blade, shapes.roundedBox(), PALETTE.woodDark, [0.085, 0.11, 0.26], [0, 0, -0.15], null, { outline: 0.016 });
  for (const rz of [-0.1, -0.2]) addPart(blade, shapes.cylinder(8), 0xe8c86a, [0.028, 0.05, 0.028], [0, 0, rz], [0, 0, Math.PI / 2], { outline: 0 });
  addPart(blade, shapes.box(), 0xb9bdc4, [0.075, 0.12, 0.05], [0, 0, 0], null, { outline: 0.014 });
  // A long bright silver blade: a flat spine with a white cutting edge below and a pointed tip.
  addPart(blade, shapes.box(), 0xe6ebf2, [0.024, 0.13, 0.5], [0, 0.015, 0.27], null, { outline: 0.016 });
  addPart(blade, shapes.box(), 0xffffff, [0.03, 0.03, 0.5], [0, -0.05, 0.27], null, { outline: 0 });
  addPart(blade, shapes.cone(4), 0xeef2f8, [0.05, 0.17, 0.014], [0, 0.015, 0.53], [Math.PI / 2, 0, Math.PI / 4], { outline: 0.014 });
  // A bright glint on the blade so a thrown knife catches the eye.
  const glint = new THREE.Mesh(shapes.sphere(8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  glint.scale.set(0.05, 0.05, 0.14);
  glint.position.set(0.03, 0.06, 0.3);
  blade.add(glint);
  // Motion streak: a flat strip for the high chase camera crossed with an upright one for low views.
  const maps = streakTextures();
  const flat = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 2.1), streakMaterial(maps.flat));
  flat.rotation.x = -Math.PI / 2;
  flat.position.set(0, 0, -1.0);
  const upright = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.3), streakMaterial(maps.upright));
  upright.rotation.y = Math.PI / 2;
  upright.position.set(0, 0.02, -1.0);
  group.add(flat, upright);
  group.userData.blade = blade;
  group.userData.trails = [flat, upright];
  return group;
}

export function createKnives(parent, collision) {
  const pool = [];
  for (let index = 0; index < 4; index += 1) {
    const mesh = buildBlade();
    mesh.visible = false;
    parent.add(mesh);
    pool.push({ mesh, blade: mesh.userData.blade, trails: mesh.userData.trails, active: false, x: 0, z: 0, dirX: 0, dirZ: 1, travelled: 0, counted: false, stuck: 0 });
  }

  function setTrail(knife, opacity) {
    for (const trail of knife.trails) trail.material.opacity = opacity;
  }

  function spawn() {
    return pool.find((knife) => !knife.active && knife.stuck <= 0) ?? pool[0];
  }

  /** Stops a knife in place, tip down at a slight tilt (stuck in a wall, or after a strike). */
  function stick(knife, seconds) {
    knife.active = false;
    knife.stuck = seconds;
    knife.mesh.rotation.z = 0.4;
    knife.blade.rotation.x = 0.35;
    setTrail(knife, 0);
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
    setTrail(knife, TRAIL_OPACITY);
    knife.mesh.position.set(x, 1.05, z);
    knife.mesh.rotation.set(0, Math.atan2(dirX, dirZ), 0);
    knife.blade.rotation.set(0, 0, 0);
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
        knife.x = nextX;
        knife.z = nextZ;
        knife.mesh.position.set(nextX, 1.0, nextZ);
        stick(knife, 0.8);
        events.push({ type: 'thunk', x: nextX, z: nextZ });
        continue;
      }
      knife.x = nextX;
      knife.z = nextZ;
      knife.mesh.position.set(nextX, 1.05, nextZ);
      knife.mesh.rotation.y = Math.atan2(knife.dirX, knife.dirZ);
      // End over end, the way a thrown carving knife tumbles.
      knife.blade.rotation.x += dt * 9;
      const d = Math.hypot(turkey.x - knife.x, turkey.z - knife.z);
      const overHead = turkey.feet > 1.2;
      if (d < 0.6 && !overHead && !turkey.invulnerable) {
        stick(knife, 0.5);
        events.push({ type: 'hit', x: knife.x, z: knife.z });
      } else if (d < 1.3 && !knife.counted) {
        knife.counted = true;
        events.push({ type: 'nearMiss', x: knife.x, z: knife.z });
      }
    }
    return events;
  }

  function clear() {
    for (const knife of pool) {
      knife.active = false;
      knife.stuck = 0;
      knife.mesh.visible = false;
      knife.mesh.scale.setScalar(1);
      setTrail(knife, 0);
    }
  }

  /** Enlarges the blades for a screenshot scene so a thrown knife reads at thumbnail size. */
  function setShotScale(scale) {
    for (const knife of pool) knife.mesh.scale.setScalar(scale);
  }

  /**
   * Freezes one knife mid-flight for a screenshot scene: at a point and height, flying along a
   * direction, with a tumble angle, a size and its streak showing.
   */
  function poseForShot(desc) {
    const knife = pool[0];
    knife.active = false;
    knife.stuck = 0;
    knife.mesh.visible = true;
    knife.mesh.position.set(desc.x, desc.y ?? 1.05, desc.z);
    knife.mesh.rotation.set(0, Math.atan2(desc.dirX, desc.dirZ), desc.roll ?? 0);
    knife.blade.rotation.set(desc.spin ?? 0, 0, 0);
    knife.mesh.scale.setScalar(desc.scale ?? 1);
    setTrail(knife, desc.trail ?? TRAIL_OPACITY);
  }

  return { throwKnife, update, clear, setShotScale, poseForShot, get anyActive() { return pool.some((knife) => knife.active); } };
}
