// A little comic beat: when Gristle wipes out in mud or butter he leaves a dark skid streak on the
// ground that smears along the way he was heading and fades over a couple of seconds. A tiny fixed
// pool of flat, unlit quads is reused, so a slip never allocates mid-run.
import * as THREE from 'three';

export function createSkidMarks(scene, poolSize = 8) {
  const marks = [];
  for (let index = 0; index < poolSize; index += 1) {
    const material = new THREE.MeshBasicMaterial({ color: 0x241611, transparent: true, opacity: 0, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
    mesh.visible = false;
    mesh.renderOrder = 1;
    scene.add(mesh);
    marks.push({ mesh, life: 0, maxLife: 1 });
  }
  let cursor = 0;

  /** Lays a streak at (x, z) smeared along `angle` (the slipper's heading). */
  function spawn(x, z, angle) {
    const mark = marks[cursor];
    cursor = (cursor + 1) % marks.length;
    mark.mesh.rotation.set(0, angle, 0);
    mark.mesh.rotateX(-Math.PI / 2);
    mark.mesh.position.set(x, 0.035, z);
    mark.mesh.scale.set(0.55, 2.0, 1);
    mark.life = 0;
    mark.maxLife = 2.2;
    mark.mesh.material.opacity = 0.5;
    mark.mesh.visible = true;
  }

  function update(dt) {
    for (const mark of marks) {
      if (!mark.mesh.visible) continue;
      mark.life += dt;
      const fraction = mark.life / mark.maxLife;
      if (fraction >= 1) { mark.mesh.visible = false; continue; }
      mark.mesh.material.opacity = 0.5 * (1 - fraction);
    }
  }

  function clear() {
    for (const mark of marks) mark.mesh.visible = false;
  }

  return { spawn, update, clear };
}
