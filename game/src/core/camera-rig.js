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
  let collision = null;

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

    // Keep the camera inside the room: if a wall close to the turkey stands between them, pull the
    // camera in to just this side of it (the high camera already sees over distant, low walls). A low
    // obstacle (a haystack, a bale stack, a half-wall) only draws the camera in as far as it takes to
    // see over it, staying high. Never during a snapped shot frame, so the screenshot cameras stay
    // exactly where they are placed. Pulled in, it also looks nearer ahead, keeping the turkey framed.
    let reach = 1;
    if (collision && !options.snap) {
      const dx = camera.position.x - x;
      const dz = camera.position.z - z;
      const horiz = Math.hypot(dx, dz) || 1;
      const hit = { h: 0 };
      const clear = collision.rayDistance(x, z, dx / horiz, dz / horiz, horiz, hit);
      if (clear < horiz - 0.1 && clear < 2.6) {
        const overD = ((camera.position.y - 0.3) * clear) / Math.max(0.4, hit.h - 0.3);
        if (hit.h < 2.4 && overD > 2.4) {
          const d = Math.min(horiz, overD);
          camera.position.x = x + (dx / horiz) * d;
          camera.position.z = z + (dz / horiz) * d;
          reach = Math.max(0.3, d / horiz);
        } else {
          const d = Math.max(2.4, clear - 0.3);
          camera.position.x = x + (dx / horiz) * d;
          camera.position.z = z + (dz / horiz) * d;
          camera.position.y = Math.max(5.0, 1.1 + d * 0.72);
          reach = Math.max(0.15, d / horiz);
        }
      }
    }

    lookTarget.set(x + (options.leadX ?? 0), 1.0, z - lookAhead * reach);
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
    setCollision(c) { collision = c; },
    addShake(amount) { shake = Math.min(1.6, shake + amount); },
    setOffset(x, y, z) { offset.set(x, y, z); },
    setLookAhead(value) { lookAhead = value; },
  };
}
