// Wattles the turkey, built from toon shapes: a round body, a fan tail in banded autumn feathers,
// googly eyes, a red snood and wattle, orange legs and a hat slot for unlocked hats. Its pose is
// driven every frame from the controller's state: waddle, sprint lean, flapping jump, panic fan,
// dodge spin, squash and stretch on landing, held upside down when caught.
import * as THREE from 'three';
import { PALETTE, addPart, shapes } from '../world/toon-kit.js';
import { buildHat } from './turkey-hats.js';
import { plumageById } from './turkey-plumage.js';

/** Every hat the turkey can wear, in unlock order. */
export { TURKEY_HATS } from './turkey-hats.js';
export { TURKEY_PLUMAGE } from './turkey-plumage.js';

const FAN_FEATHERS = 9;

export function createTurkeyModel() {
  const root = new THREE.Group();
  root.name = 'turkey';
  const body = new THREE.Group();
  root.add(body);

  // Recolorable materials by role, cloned so retinting one turkey never touches shared cache colours.
  const recolor = { body: [], breast: [], band1: [], band2: [], tip: [] };
  function tint(mesh, role) {
    mesh.material = mesh.material.clone();
    recolor[role].push(mesh.material);
    return mesh;
  }

  // Legs on hip pivots, so the waddle swings them.
  const legs = [];
  for (const side of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.13, 0.46, 0.02);
    body.add(hip);
    addPart(hip, shapes.cylinder(8), PALETTE.leg, [0.04, 0.42, 0.04], [0, -0.21, 0]);
    const foot = new THREE.Group();
    foot.position.set(0, -0.43, 0.02);
    hip.add(foot);
    for (const toe of [-0.5, 0, 0.5]) {
      addPart(foot, shapes.box(), PALETTE.leg, [0.035, 0.03, 0.17], [Math.sin(toe) * 0.05, 0, 0.06], [0, toe, 0], { outline: 0.02 });
    }
    legs.push(hip);
  }

  // Tail fan: banded feathers on a pivot behind the body.
  const fan = new THREE.Group();
  fan.position.set(0, 0.78, -0.3);
  fan.rotation.x = -0.32;
  body.add(fan);
  const feathers = [];
  for (let index = 0; index < FAN_FEATHERS; index += 1) {
    const t = index / (FAN_FEATHERS - 1);
    const spoke = new THREE.Group();
    spoke.rotation.z = (t - 0.5) * 2.7;
    fan.add(spoke);
    const band = index % 2 === 0 ? PALETTE.tailBand2 : PALETTE.tailBand1;
    tint(addPart(spoke, shapes.sphere(14), band, [0.13, 0.42, 0.035], [0, 0.4, 0], null, { outline: 0.028 }), index % 2 === 0 ? 'band2' : 'band1');
    tint(addPart(spoke, shapes.sphere(12), PALETTE.tailBand1, [0.1, 0.12, 0.04], [0, 0.62, 0.004], null, { outline: 0 }), 'band1');
    tint(addPart(spoke, shapes.sphere(12), PALETTE.tailTip, [0.11, 0.09, 0.045], [0, 0.76, 0.006], null, { outline: 0 }), 'tip');
    feathers.push(spoke);
  }

  // Body, breast and wings.
  tint(addPart(body, shapes.sphere(20), PALETTE.turkeyBody, [0.44, 0.4, 0.5], [0, 0.72, -0.02]), 'body');
  tint(addPart(body, shapes.sphere(18), PALETTE.turkeyBreast, [0.33, 0.33, 0.3], [0, 0.72, 0.22], null, { outline: 0.03 }), 'breast');
  tint(addPart(body, shapes.sphere(12), PALETTE.tailTip, [0.14, 0.1, 0.06], [0, 0.6, 0.47], null, { outline: 0 }), 'tip');
  const wings = [];
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.36, 0.86, 0.02);
    body.add(shoulder);
    tint(addPart(shoulder, shapes.sphere(14), PALETTE.tailBand1, [0.1, 0.25, 0.36], [side * 0.04, -0.15, -0.02], null, { outline: 0.03 }), 'band1');
    tint(addPart(shoulder, shapes.sphere(12), PALETTE.tailBand2, [0.08, 0.12, 0.26], [side * 0.07, -0.3, -0.06], null, { outline: 0 }), 'band2');
    wings.push(shoulder);
  }

  // Neck and head on a pivot that bobs back and forth as turkeys do when they walk.
  const neck = new THREE.Group();
  neck.position.set(0, 0.92, 0.3);
  body.add(neck);
  addPart(neck, shapes.taper(0.7, 10), PALETTE.turkeyHead, [0.1, 0.36, 0.1], [0, 0.14, 0.02], [0.25, 0, 0], { outline: 0.03 });
  const head = new THREE.Group();
  head.position.set(0, 0.36, 0.08);
  neck.add(head);
  addPart(head, shapes.sphere(16), PALETTE.turkeyHead, [0.17, 0.18, 0.17], [0, 0, 0]);
  addPart(head, shapes.cone(10), PALETTE.beak, [0.06, 0.16, 0.05], [0, -0.02, 0.2], [Math.PI / 2, 0, 0], { outline: 0.02 });
  const snood = addPart(head, shapes.capsule(), PALETTE.wattle, [0.06, 0.12, 0.06], [0.02, -0.03, 0.17], [0.2, 0, 0.25], { outline: 0.018 });
  const wattle = addPart(head, shapes.sphere(12), PALETTE.wattle, [0.07, 0.12, 0.06], [0, -0.16, 0.08], null, { outline: 0.02 });
  const pupils = [];
  for (const side of [-1, 1]) {
    addPart(head, shapes.sphere(14), PALETTE.white, [0.1, 0.11, 0.07], [side * 0.085, 0.055, 0.12], null, { outline: 0.02 });
    const pupil = addPart(head, shapes.sphere(12), PALETTE.ink, [0.052, 0.058, 0.04], [side * 0.095, 0.05, 0.16], null, { outline: 0 });
    pupil.userData.baseX = side * 0.095;
    // A bright catchlight so the eye reads as a cartoon eye at thumbnail size.
    const shine = new THREE.Mesh(shapes.sphere(8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    shine.scale.set(0.018, 0.02, 0.012);
    shine.position.set(0.02, 0.025, 0.04);
    pupil.add(shine);
    pupils.push(pupil);
  }
  const brows = [];
  for (const side of [-1, 1]) {
    brows.push(addPart(head, shapes.box(), PALETTE.ink, [0.095, 0.02, 0.025], [side * 0.085, 0.18, 0.12], [0, 0, side * -0.3], { outline: 0 }));
  }
  const hatSlot = new THREE.Group();
  hatSlot.position.set(0, 0.15, 0);
  head.add(hatSlot);

  let walkPhase = 0;
  let squash = 0;
  let squashVelocity = 0;
  let lastAirborne = false;
  let hatId = 'none';
  let plumageId = 'classic';

  /** Puts on one of the unlocked hats ('none' takes it off). */
  function setHat(id) {
    if (id === hatId) return;
    hatId = id;
    hatSlot.clear();
    const hat = buildHat(id);
    if (hat) hatSlot.add(hat);
  }

  /** Repaints the body, breast, tail bands and feather tips to an unlocked plumage scheme. */
  function setPlumage(id) {
    const scheme = plumageById(id);
    plumageId = scheme.id;
    const apply = (materials, hex) => { for (const material of materials) material.color.setHex(hex); };
    apply(recolor.body, scheme.body);
    apply(recolor.breast, scheme.breast);
    apply(recolor.band1, scheme.band1);
    apply(recolor.band2, scheme.band2);
    apply(recolor.tip, scheme.tip);
  }

  /**
   * Poses the turkey for this frame. `pose` comes from the controller: speed (m/s), sprinting,
   * airborne, rising, panic (0..1), dodging, stunned, hidden, caught, celebrating and time.
   */
  function update(dt, pose) {
    const speed = pose.speed ?? 0;
    const time = pose.time ?? 0;
    walkPhase += dt * (4 + speed * 3.1);
    const stride = Math.min(1, speed / 3.2);

    // Landing squash: a damped spring kicked when the turkey touches down.
    if (lastAirborne && !pose.airborne) squashVelocity -= 4.5;
    lastAirborne = Boolean(pose.airborne);
    squashVelocity += (-squash * 120 - squashVelocity * 12) * dt;
    squash += squashVelocity * dt;
    const stretch = pose.airborne ? (pose.rising ? 0.14 : -0.04) : 0;
    const s = Math.max(-0.35, Math.min(0.35, squash + stretch));
    body.scale.set(1 - s * 0.6, 1 + s, 1 - s * 0.6);

    // Waddle: legs swing, body rocks and bobs, head pecks forward on every step.
    const swing = Math.sin(walkPhase) * 0.75 * stride;
    legs[0].rotation.x = pose.airborne ? -0.9 : swing;
    legs[1].rotation.x = pose.airborne ? -0.9 : -swing;
    body.position.y = pose.airborne ? 0 : Math.abs(Math.sin(walkPhase)) * 0.06 * stride;
    body.rotation.z = Math.sin(walkPhase) * 0.09 * stride;
    const lean = pose.sprinting ? 0.32 : stride * 0.1;
    body.rotation.x += ((pose.airborne ? -0.1 : lean) - body.rotation.x) * Math.min(1, dt * 10);
    neck.position.z = 0.3 + Math.sin(walkPhase * 2) * 0.05 * stride;
    neck.rotation.x = pose.sprinting ? 0.35 : 0;

    // Wings: tucked, half out when sprinting, flapping hard in the air or in a panic.
    let flap = 0.05;
    if (pose.airborne) flap = 0.5 + Math.sin(time * 34) * 0.9;
    else if (pose.sprinting) flap = 0.35 + Math.sin(time * 22) * 0.35;
    else if (pose.panic > 0.5) flap = 0.25 + Math.sin(time * 26) * 0.2;
    if (pose.celebrating) flap = 0.8 + Math.sin(time * 18) * 0.8;
    wings[0].rotation.z = -flap;
    wings[1].rotation.z = flap;

    // Fan: spread wide and proud, folded down when sprinting, shivering in a panic.
    const spread = pose.celebrating ? 1.15 : pose.sprinting ? 0.55 : 0.85 + (pose.panic ?? 0) * 0.25;
    for (let index = 0; index < feathers.length; index += 1) {
      const t = index / (feathers.length - 1);
      const shiver = (pose.panic ?? 0) > 0.4 ? Math.sin(time * 40 + index) * 0.04 : 0;
      feathers[index].rotation.z = (t - 0.5) * 2.7 * spread + shiver;
    }
    fan.rotation.x = pose.sprinting ? -1.0 : -0.32;

    // Face: eyes go wide (pupils shrink) when panicked or hit, brows fly up.
    const fright = Math.max(pose.panic ?? 0, pose.stunned ? 1 : 0);
    const pk = 1 - fright * 0.4;
    for (const pupil of pupils) pupil.scale.set(0.052 * pk, 0.058 * pk, 0.04 * pk);
    // Brows arch up and apart into a worried, wide-eyed look when frightened.
    brows[0].position.y = 0.18 + fright * 0.055;
    brows[1].position.y = 0.18 + fright * 0.055;
    brows[0].rotation.z = -0.3 - fright * 0.35;
    brows[1].rotation.z = 0.3 + fright * 0.35;
    // Eyes and head glance toward the threat (the chasing farmer) for a comic frightened look.
    const look = pose.lookYaw ?? 0;
    head.rotation.y += (look * 0.5 - head.rotation.y) * Math.min(1, dt * 9);
    const glance = Math.sin(look) * 0.028;
    for (const pupil of pupils) pupil.position.x = pupil.userData.baseX + glance;
    wattle.rotation.z = Math.sin(walkPhase) * 0.3 * stride;
    snood.rotation.z = 0.25 + Math.sin(walkPhase + 1) * 0.35 * stride;

    // Whole-body moves: dodge spin, dizzy wobble, upside down in the farmer's grip.
    if (pose.dodging) body.rotation.y += dt * 26;
    else body.rotation.y *= Math.max(0, 1 - dt * 14);
    if (pose.stunned) body.rotation.z = Math.sin(time * 14) * 0.25;
    root.rotation.z = pose.caught ? Math.PI : 0;
  }

  return { root, setHat, setPlumage, update, get hat() { return hatId; }, get plumage() { return plumageId; } };
}
