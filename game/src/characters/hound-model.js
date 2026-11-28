// Biscuit, the farmer's old hound: long floppy ears, a red collar and a wagging tail. Built from
// toon shapes; its pose follows the hound brain: asleep, sniffing, galloping, panting, munching corn.
import * as THREE from 'three';
import { PALETTE, addPart, shapes } from '../world/toon-kit.js';

export function createHoundModel() {
  const root = new THREE.Group();
  root.name = 'hound';
  const body = new THREE.Group();
  root.add(body);
  addPart(body, shapes.sphere(16), PALETTE.hound, [0.24, 0.24, 0.48], [0, 0.48, 0]);
  addPart(body, shapes.sphere(12), PALETTE.cream, [0.17, 0.16, 0.22], [0, 0.42, 0.24], null, { outline: 0 });
  addPart(body, shapes.sphere(12), PALETTE.houndDark, [0.16, 0.08, 0.2], [0, 0.69, -0.08], null, { outline: 0 });

  const legs = [];
  for (const [x, z] of [[-0.13, 0.28], [0.13, 0.28], [-0.13, -0.28], [0.13, -0.28]]) {
    const hip = new THREE.Group();
    hip.position.set(x, 0.42, z);
    body.add(hip);
    addPart(hip, shapes.cylinder(8), PALETTE.hound, [0.06, 0.4, 0.06], [0, -0.2, 0]);
    addPart(hip, shapes.sphere(8), PALETTE.cream, [0.07, 0.05, 0.09], [0, -0.4, 0.03], null, { outline: 0.015 });
    legs.push(hip);
  }

  const head = new THREE.Group();
  head.position.set(0, 0.72, 0.44);
  body.add(head);
  addPart(head, shapes.sphere(14), PALETTE.hound, [0.19, 0.18, 0.2], [0, 0, 0]);
  addPart(head, shapes.roundedBox(), PALETTE.cream, [0.17, 0.13, 0.22], [0, -0.05, 0.17]);
  addPart(head, shapes.sphere(10), PALETTE.ink, [0.05, 0.04, 0.04], [0, -0.01, 0.29], null, { outline: 0.01 });
  for (const side of [-1, 1]) {
    addPart(head, shapes.sphere(8), PALETTE.ink, [0.03, 0.035, 0.02], [side * 0.08, 0.06, 0.17], null, { outline: 0.008 });
  }
  const ears = [];
  for (const side of [-1, 1]) {
    const earPivot = new THREE.Group();
    earPivot.position.set(side * 0.15, 0.08, -0.02);
    head.add(earPivot);
    addPart(earPivot, shapes.sphere(10), PALETTE.houndDark, [0.06, 0.2, 0.11], [side * 0.03, -0.16, 0], null, { outline: 0.018 });
    ears.push(earPivot);
  }
  const tongue = addPart(head, shapes.sphere(8), 0xe06a7a, [0.045, 0.02, 0.07], [0, -0.13, 0.24], null, { outline: 0.008 });
  addPart(body, shapes.torus(0.3), PALETTE.barnRed, [0.15, 0.15, 0.15], [0, 0.64, 0.34], [Math.PI / 2 - 0.4, 0, 0], { outline: 0.012 });

  const tail = new THREE.Group();
  tail.position.set(0, 0.58, -0.44);
  body.add(tail);
  addPart(tail, shapes.cylinder(6), PALETTE.hound, [0.035, 0.32, 0.035], [0, 0.15, -0.04], [-0.4, 0, 0], { outline: 0.015 });

  let phase = 0;

  /** Poses the hound. `pose`: speed, action (sleep|sniff|gallop|pant|munch|bark), time. */
  function update(dt, pose) {
    const speed = pose.speed ?? 0;
    const time = pose.time ?? 0;
    const action = pose.action ?? 'sniff';
    phase += dt * (5 + speed * 2.8);
    const stride = Math.min(1.3, speed / 3);
    const swing = Math.sin(phase) * 0.8 * stride;
    legs[0].rotation.x = swing;
    legs[1].rotation.x = -swing;
    legs[2].rotation.x = -swing;
    legs[3].rotation.x = swing;
    body.position.y = Math.abs(Math.sin(phase)) * 0.07 * stride;
    ears[0].rotation.x = -stride * 0.9 + Math.sin(phase) * 0.2;
    ears[1].rotation.x = -stride * 0.9 + Math.sin(phase + 0.5) * 0.2;
    tail.rotation.z = Math.sin(time * (action === 'gallop' ? 20 : 9)) * 0.6;
    tongue.visible = action === 'pant' || action === 'gallop';
    head.rotation.x = action === 'sniff' || action === 'munch' ? 0.5 + Math.sin(time * 12) * 0.1 : action === 'bark' ? -0.3 + Math.sin(time * 25) * 0.15 : 0;
    if (action === 'sleep') {
      body.scale.set(1, 0.7 + Math.sin(time * 2) * 0.03, 1);
      body.position.y = -0.18;
      head.rotation.x = 0.6;
      for (const leg of legs) leg.rotation.x = 1.3;
    } else {
      body.scale.set(1, action === 'pant' ? 1 + Math.sin(time * 16) * 0.04 : 1, 1);
    }
  }

  return { root, update };
}
