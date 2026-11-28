// Rolling pots that trundle across the kitchen aisles on a timer: a heavy pot rolls from one wall to
// the other and wraps around, and the turkey must time a flap over it. A pot caught on the ground
// knocks a life off; clearing one in the air counts toward the "hop the pots" goal.
import * as THREE from 'three';
import { PALETTE, addPart, shapes } from '../world/toon-kit.js';

const TRAVEL = 2.6;
const POT_TOP = 0.55;

export function createRollingPots(stage, parent) {
  const lanes = (stage.hazards ?? []).filter((hazard) => hazard.type === 'potLane').map((lane) => {
    const group = new THREE.Group();
    addPart(group, shapes.cylinder(16), 0x9aa0a6, [0.42, 0.7, 0.42], [0, 0, 0], [0, 0, Math.PI / 2], { outline: 0.035 });
    addPart(group, shapes.cylinder(16), 0x6e757b, [0.44, 0.1, 0.44], [0.36, 0, 0], [0, 0, Math.PI / 2], { outline: 0 });
    addPart(group, shapes.torus(0.12), 0x4a4f54, [0.3, 0.3, 0.3], [-0.42, 0, 0], [0, Math.PI / 2, 0], { outline: 0.02 });
    group.position.set(lane.fromX, POT_TOP, lane.z);
    parent.add(group);
    return { lane, group, hopped: false, x: lane.fromX };
  });

  function update(dt, time) {
    for (const pot of lanes) {
      const { lane } = pot;
      const frac = (((time + lane.offset) / (lane.period)) % 1 + 1) % 1;
      pot.x = lane.fromX + (lane.toX - lane.fromX) * frac;
      pot.group.position.x = pot.x;
      pot.group.rotation.x += dt * 6 * Math.sign(lane.toX - lane.fromX || 1);
      if (frac < 0.05) pot.hopped = false;
    }
  }

  /** Tests the turkey against every pot: a ground hit, or a clean hop when airborne over one. */
  function sample(turkey) {
    for (const pot of lanes) {
      const d = Math.hypot(turkey.x - pot.x, turkey.z - pot.lane.z);
      if (d < 0.75) {
        if (turkey.feet > POT_TOP + 0.2) {
          if (!pot.hopped) { pot.hopped = true; return { hopped: true }; }
        } else if (!turkey.invulnerable) {
          const dirX = turkey.x - pot.x;
          const dirZ = turkey.z - pot.lane.z;
          const len = Math.hypot(dirX, dirZ) || 1;
          return { hit: true, knockX: (dirX / len) * 4, knockZ: (dirZ / len) * 4 };
        }
      }
    }
    return null;
  }

  return { update, sample, get groups() { return lanes.map((pot) => pot.group); } };
}
