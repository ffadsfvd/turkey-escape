// A high three-quarter chase camera that follows the turkey from behind and above, looking north
// toward the exit, easing into place so it never snaps. It leans a little toward where the turkey is
// heading, pulls back when the farmer is close, and shakes briefly on a hit.
import * as THREE from 'three';

export function createCameraRig(camera) {
  const focus = new THREE.Vector3();
  const desired = new THREE.Vector3();
  const lookTarget = new THREE.Vector3();
  const offset = new THREE.Vector3(0, 9.5, 12.5);
  let lookAhead = 5.5;
  let shake = 0;
  let extraPull = 0;

  /** Points the camera at a focus on the ground; snap places it instantly (first frame, shots). */
  function follow(x, z, dt, options = {}) {
    focus.set(x, 1.1, z);
    const pull = 1 + extraPull;
    desired.set(x + offset.x, offset.y * pull, z + offset.z * pull);
    if (options.snap) {
      camera.position.copy(desired);
    } else {
      const ease = 1 - Math.pow(0.0015, dt);
      camera.position.lerp(desired, ease);
    }
    extraPull += ((options.pull ?? 0) - extraPull) * Math.min(1, dt * 3);

    lookTarget.set(x + (options.leadX ?? 0), 1.0, z - lookAhead);
    if (shake > 0) {
      shake = Math.max(0, shake - dt * 2.5);
      const amount = shake * shake * 0.5;
      camera.position.x += (Math.random() - 0.5) * amount;
      camera.position.y += (Math.random() - 0.5) * amount;
    }
    camera.lookAt(lookTarget);
  }

  /** Frames a fixed shot for the screenshot scenes: a camera spot and a point to look at. */
  function frame(position, target) {
    camera.position.set(position[0], position[1], position[2]);
    camera.lookAt(target[0], target[1], target[2]);
  }

  return {
    follow,
    frame,
    addShake(amount) { shake = Math.min(1.6, shake + amount); },
    setOffset(x, y, z) { offset.set(x, y, z); },
    setLookAhead(value) { lookAhead = value; },
  };
}
