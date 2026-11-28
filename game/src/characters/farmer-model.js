// Farmer Gristle, built from toon shapes: straw hat, bushy brows and beard, plaid shirt, denim
// overalls over a round belly, big boots, and the carving knife in his right hand. His pose follows
// the brain's state: patrol stroll, chase sprint, head sweeps when searching, the knife raised for a
// wind-up, the lunge, the throw, the grab, and the comic falls (slipping on mud, singed by the oven).
// The same body, with `variant: 'cook'`, builds Hettie Gristle, his wife (R6): a berry-red dress, a
// white mob cap over a grey bun, rosy cheeks and no beard, swinging a rolling pin instead of a knife.
import * as THREE from 'three';
import { PALETTE, addPart, shapes, toonMesh } from '../world/toon-kit.js';

export function createFarmerModel(options = {}) {
  const cook = options.variant === 'cook';
  const LOWER = cook ? 0x8a2f4e : PALETTE.denim;
  const UPPER = cook ? 0xa8435f : PALETTE.plaid;
  const LEG = cook ? 0x4a3040 : PALETTE.denim;
  const root = new THREE.Group();
  root.name = cook ? 'cook' : 'farmer';
  const body = new THREE.Group();
  root.add(body);

  const legs = [];
  for (const side of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.19, 0.86, 0);
    body.add(hip);
    addPart(hip, shapes.cylinder(10), LEG, [cook ? 0.1 : 0.13, 0.7, cook ? 0.1 : 0.13], [0, -0.38, 0]);
    addPart(hip, shapes.roundedBox(), PALETTE.woodDark, [0.24, 0.17, 0.38], [0, -0.78, 0.07]);
    legs.push(hip);
  }

  // Belly in overalls, plaid chest, straps and a pocket (Hettie: a full dress with a skirt hem).
  const torso = new THREE.Group();
  torso.position.set(0, 0.9, 0);
  body.add(torso);
  addPart(torso, shapes.sphere(20), LOWER, [0.47, 0.5, 0.42], [0, 0.32, 0.03]);
  addPart(torso, shapes.sphere(18), UPPER, [0.42, 0.36, 0.34], [0, 0.66, -0.02]);
  addPart(torso, shapes.box(), UPPER, [0.5, 0.06, 0.3], [0, 0.5, 0.18], null, { outline: 0 });
  addPart(torso, shapes.box(), cook ? 0x5a1f34 : 0x7a2620, [0.44, 0.035, 0.36], [0, 0.6, 0.02], null, { outline: 0 });
  if (cook) {
    // A bell skirt flaring below the belly, down to the boots.
    addPart(torso, shapes.taper(0.62, 18), LOWER, [0.5, 0.5, 0.46], [0, -0.06, 0.02], null, { outline: 0.03 });
  } else {
    addPart(torso, shapes.box(), PALETTE.denim, [0.3, 0.26, 0.06], [0, 0.48, 0.39], [-0.15, 0, 0], { outline: 0.025 });
    for (const side of [-1, 1]) {
      addPart(torso, shapes.box(), PALETTE.denim, [0.07, 0.4, 0.05], [side * 0.17, 0.7, 0.28], [-0.3, 0, 0], { outline: 0.02 });
      addPart(torso, shapes.cylinder(8), PALETTE.gold, [0.035, 0.02, 0.035], [side * 0.15, 0.56, 0.42], [Math.PI / 2, 0, 0], { outline: 0.01 });
    }
  }

  // A cook's apron over the overalls, tying Gristle to the Thanksgiving kitchen: a stained cream
  // skirt and bib that hug his round belly and chest (curved patches with an ink rim), shoulder
  // straps and a waist tie. Its pale shape gives him a strong, readable silhouette.
  const apron = new THREE.Group();
  torso.add(apron);
  const APRON = 0xefe6d2;
  const patch = (center, size, phiHalf, thetaFrom, thetaTo, color, inset) => {
    const geometry = new THREE.SphereGeometry(1, 22, 14, Math.PI / 2 - phiHalf, phiHalf * 2, thetaFrom, thetaTo - thetaFrom);
    const mesh = toonMesh(geometry, color, [size[0] - inset, size[1] - inset, size[2] - inset], { outline: 0 });
    mesh.position.set(center[0], center[1], center[2]);
    apron.add(mesh);
    return mesh;
  };
  // Skirt over the belly (belly: radius [0.47, 0.5, 0.42] at [0, 0.32, 0.03]) and bib over the chest.
  patch([0, 0.32, 0.03], [0.49, 0.52, 0.44], 0.8, 0.62, 2.42, PALETTE.ink, 0.004);
  patch([0, 0.32, 0.03], [0.49, 0.52, 0.44], 0.72, 0.7, 2.36, APRON, 0);
  patch([0, 0.66, -0.02], [0.435, 0.375, 0.355], 0.56, 0.78, 1.7, PALETTE.ink, 0.004);
  patch([0, 0.66, -0.02], [0.435, 0.375, 0.355], 0.48, 0.84, 1.66, APRON, 0);
  addPart(apron, shapes.torus(0.14), 0xd8cdb2, [0.44, 0.44, 0.39], [0, 0.56, 0.03], [Math.PI / 2, 0, 0], { outline: 0.012 });
  for (const side of [-1, 1]) addPart(apron, shapes.box(), 0xd8cdb2, [0.05, 0.3, 0.04], [side * 0.14, 0.86, 0.2], [-0.62, 0, 0], { outline: 0.012 });
  addPart(apron, shapes.sphere(8), PALETTE.barnRed, [0.09, 0.12, 0.025], [0.14, 0.3, 0.45], null, { outline: 0 });
  addPart(apron, shapes.sphere(8), 0xc27a3a, [0.065, 0.08, 0.025], [-0.12, 0.14, 0.44], null, { outline: 0 });

  // Arms on shoulder pivots; the right hand holds the carving knife, the left can hold a fork.
  const arms = [];
  let knife = null;
  let fork = null;
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.46, 0.72, 0);
    torso.add(shoulder);
    addPart(shoulder, shapes.capsule(), UPPER, [0.2, 0.42, 0.2], [0, -0.22, 0]);
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.46, 0);
    shoulder.add(elbow);
    addPart(elbow, shapes.capsule(), PALETTE.skin, [0.15, 0.34, 0.15], [0, -0.14, 0]);
    addPart(elbow, shapes.sphere(12), PALETTE.skin, [0.11, 0.11, 0.11], [0, -0.33, 0.02]);
    if (side === 1 && cook) {
      // Hettie's rolling pin: a fat pale-wood roller with turned handles, held like a club.
      knife = new THREE.Group();
      knife.position.set(0, -0.36, 0.06);
      elbow.add(knife);
      addPart(knife, shapes.cylinder(8), PALETTE.woodDark, [0.035, 0.16, 0.035], [0, 0, 0.04], [Math.PI / 2, 0, 0], { outline: 0.014 });
      addPart(knife, shapes.cylinder(14), 0xe0b77a, [0.085, 0.46, 0.085], [0, 0, 0.35], [Math.PI / 2, 0, 0], { outline: 0.02 });
      addPart(knife, shapes.cylinder(8), PALETTE.woodDark, [0.035, 0.14, 0.035], [0, 0, 0.64], [Math.PI / 2, 0, 0], { outline: 0.014 });
      addPart(knife, shapes.sphere(8), 0xf6f0e2, [0.05, 0.05, 0.14], [0.03, 0.06, 0.33], null, { outline: 0 });
    } else if (side === 1) {
      knife = new THREE.Group();
      knife.position.set(0, -0.36, 0.06);
      elbow.add(knife);
      addPart(knife, shapes.roundedBox(), PALETTE.woodDark, [0.05, 0.06, 0.18], [0, 0, 0.02], null, { outline: 0.018 });
      addPart(knife, shapes.box(), PALETTE.steel, [0.02, 0.11, 0.44], [0, 0.015, 0.32], null, { outline: 0.018 });
      addPart(knife, shapes.cone(4), PALETTE.steel, [0.035, 0.12, 0.012], [0, 0.03, 0.59], [Math.PI / 2, 0, Math.PI / 4], { outline: 0.014 });
      addPart(knife, shapes.box(), PALETTE.gold, [0.08, 0.08, 0.025], [0, 0, 0.1], null, { outline: 0.01 });
      // A bright glint on the blade (unlit white so it pops at thumbnail size).
      const glint = new THREE.Mesh(shapes.sphere(8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      glint.scale.set(0.05, 0.11, 0.02);
      glint.position.set(0.02, 0.07, 0.4);
      knife.add(glint);
    } else {
      // A dinner fork in the left hand, hidden until the caught "feast" pose asks for it.
      fork = new THREE.Group();
      fork.position.set(0, -0.36, 0.06);
      elbow.add(fork);
      addPart(fork, shapes.roundedBox(), PALETTE.woodDark, [0.045, 0.06, 0.16], [0, 0, 0.02], null, { outline: 0.015 });
      addPart(fork, shapes.box(), PALETTE.steel, [0.055, 0.03, 0.2], [0, 0.01, 0.26], null, { outline: 0.014 });
      for (const tine of [-1, 0, 1]) addPart(fork, shapes.box(), PALETTE.steel, [0.016, 0.03, 0.16], [tine * 0.03, 0.02, 0.44], null, { outline: 0.008 });
      fork.visible = false;
    }
    arms.push({ shoulder, elbow });
  }

  // Head: big nose, brows that tilt with his mood, beard, mouth that opens to shout, straw hat.
  const head = new THREE.Group();
  head.position.set(0, 1.0, 0);
  torso.add(head);
  addPart(head, shapes.sphere(18), PALETTE.skin, [0.25, 0.27, 0.25], [0, 0.16, 0]);
  addPart(head, shapes.sphere(12), 0xe2876a, [0.08, 0.075, 0.08], [0, 0.13, 0.26], null, { outline: 0.02 });
  if (cook) {
    // Rosy cheeks, a little chin, grey hair swept under the cap and a bun at the back.
    for (const side of [-1, 1]) addPart(head, shapes.sphere(10), 0xf08a8a, [0.06, 0.045, 0.03], [side * 0.15, 0.07, 0.205], null, { outline: 0 });
    addPart(head, shapes.sphere(14), 0xb8b0a8, [0.27, 0.13, 0.26], [0, 0.31, -0.03], null, { outline: 0.02 });
    addPart(head, shapes.sphere(12), 0xb8b0a8, [0.13, 0.13, 0.12], [0, 0.26, -0.27], null, { outline: 0.02 });
  } else {
    addPart(head, shapes.sphere(14), PALETTE.beard, [0.25, 0.17, 0.17], [0, -0.02, 0.1], null, { outline: 0.025 });
    // A big bushy moustache under the nose, with curled ends: reads as Gristle even at thumbnail size.
    addPart(head, shapes.capsule(), PALETTE.beard, [0.08, 0.2, 0.08], [0, 0.055, 0.25], [0, 0, Math.PI / 2], { outline: 0.016 });
    for (const side of [-1, 1]) addPart(head, shapes.sphere(10), PALETTE.beard, [0.07, 0.055, 0.06], [side * 0.15, 0.085, 0.235], [0, 0, side * 0.7], { outline: 0.012 });
  }
  const mouth = addPart(head, shapes.sphere(10), 0x4a1c14, [0.07, 0.025, 0.03], [0, 0.0, 0.24], null, { outline: 0 });
  const brows = [];
  for (const side of [-1, 1]) {
    addPart(head, shapes.sphere(10), PALETTE.white, [0.05, 0.055, 0.03], [side * 0.09, 0.22, 0.22], null, { outline: 0.012 });
    addPart(head, shapes.sphere(8), PALETTE.ink, [0.025, 0.03, 0.02], [side * 0.09, 0.22, 0.245], null, { outline: 0 });
    brows.push(addPart(head, shapes.box(), cook ? 0x8a7a6a : PALETTE.beard, [0.12, cook ? 0.025 : 0.035, 0.04], [side * 0.09, 0.29, 0.22], null, { outline: 0.01 }));
  }
  const hat = new THREE.Group();
  hat.position.set(0, 0.36, -0.01);
  hat.rotation.x = -0.08;
  head.add(hat);
  if (cook) {
    // A white mob cap with a frilled band and a red bow.
    addPart(hat, shapes.sphere(16), PALETTE.white, [0.27, 0.14, 0.27], [0, 0.02, -0.02], null, { outline: 0.022 });
    addPart(hat, shapes.torus(0.22), 0xf3ead8, [0.27, 0.27, 0.27], [0, -0.04, -0.02], [Math.PI / 2, 0, 0], { outline: 0.014 });
    addPart(hat, shapes.sphere(8), PALETTE.barnRed, [0.07, 0.05, 0.03], [0.16, 0.0, 0.2], null, { outline: 0.01 });
  } else {
    addPart(hat, shapes.cylinder(24), PALETTE.hay, [0.46, 0.035, 0.46], [0, 0, 0], null, { outline: 0.025 });
    addPart(hat, shapes.taper(0.85, 18), PALETTE.hay, [0.24, 0.2, 0.24], [0, 0.1, 0], null, { outline: 0.025 });
    addPart(hat, shapes.cylinder(18), PALETTE.barnRed, [0.245, 0.05, 0.245], [0, 0.04, 0], null, { outline: 0 });
  }

  let walkPhase = 0;
  let fall = 0;

  /**
   * Poses the farmer. `pose`: speed (m/s), action (walk|search|windup|lunge|throw|grab|hold|slip|
   * singed|stunned|shout|celebrate), actionT (0..1 through it), mood (calm|curious|angry),
   * armed (holds a knife), lookYaw (head sweep, radians) and time.
   */
  function update(dt, pose) {
    const speed = pose.speed ?? 0;
    const time = pose.time ?? 0;
    const action = pose.action ?? 'walk';
    const t = pose.actionT ?? 0;
    walkPhase += dt * (3 + speed * 2.4);
    const stride = Math.min(1.2, speed / 2.4);

    const swing = Math.sin(walkPhase) * 0.7 * stride;
    legs[0].rotation.x = swing;
    legs[1].rotation.x = -swing;
    body.position.y = Math.abs(Math.cos(walkPhase)) * 0.05 * stride;
    torso.rotation.z = Math.sin(walkPhase) * 0.05 * stride;

    // Arms swing with the stride by default; actions override the right (knife) arm or both.
    let leftArm = -swing * 0.8;
    let rightArm = swing * 0.8;
    let rightElbow = -0.35;
    let leftElbow = -0.25;
    let leanX = stride * 0.12;
    let headPitch = 0;
    let mouthOpen = 0;

    switch (action) {
      case 'windup':
        rightArm = -2.7 - Math.sin(time * 30) * 0.06;
        rightElbow = -0.6;
        leanX = -0.12;
        mouthOpen = 0.6;
        break;
      case 'lunge':
        // Anticipation then extension: coil back with the knife up, then throw the whole body forward.
        if (t < 0.32) {
          const ant = 1 - t / 0.32;
          rightArm = -2.2 - ant * 0.5;
          rightElbow = -0.5;
          leanX = -0.25 * ant;
          leftArm = -0.4;
        } else {
          const ext = (t - 0.32) / 0.68;
          rightArm = -1.9 + ext * 1.6;
          rightElbow = 0;
          leanX = 0.15 + ext * 0.4;
          leftArm = 0.6 * ext;
        }
        mouthOpen = 1;
        break;
      case 'throw':
        rightArm = -2.7 + Math.min(1, t * 3) * 2.2;
        rightElbow = -0.1;
        leanX = 0.3;
        mouthOpen = 1;
        break;
      case 'grab':
        rightArm = -1.4;
        leftArm = -1.4;
        rightElbow = -0.2;
        leftElbow = -0.2;
        leanX = 0.35;
        mouthOpen = 1;
        break;
      case 'hold':
        rightArm = -2.9;
        rightElbow = 0;
        leftArm = -0.4;
        leanX = -0.1;
        mouthOpen = 1;
        headPitch = -0.3;
        break;
      case 'search':
        leanX = 0.55 + Math.sin(time * 5) * 0.08;
        leftArm = -0.9;
        rightArm = -0.6;
        headPitch = 0.4;
        break;
      case 'shout':
        rightArm = -2.4;
        leftArm = -0.3;
        headPitch = -0.35;
        mouthOpen = 1;
        break;
      case 'celebrate':
        rightArm = -2.8 + Math.sin(time * 12) * 0.3;
        leftArm = -2.6 - Math.sin(time * 12) * 0.3;
        mouthOpen = 1;
        break;
      case 'feast':
        // Grinning over his prize: knife and fork raised, leaning back with glee.
        rightArm = -2.5 + Math.sin(time * 7) * 0.12;
        leftArm = -2.5 - Math.sin(time * 7) * 0.12;
        rightElbow = -0.25;
        leftElbow = -0.25;
        leanX = -0.12;
        mouthOpen = 1;
        break;
      case 'stunned':
        leftArm = Math.sin(time * 9) * 0.6;
        rightArm = -Math.sin(time * 9) * 0.6;
        torso.rotation.z = Math.sin(time * 6) * 0.15;
        mouthOpen = 0.5;
        break;
      default:
        break;
    }

    arms[0].shoulder.rotation.x += (leftArm - arms[0].shoulder.rotation.x) * Math.min(1, dt * 18);
    arms[1].shoulder.rotation.x += (rightArm - arms[1].shoulder.rotation.x) * Math.min(1, dt * 18);
    arms[0].elbow.rotation.x = leftElbow;
    arms[1].elbow.rotation.x = rightElbow;
    torso.rotation.x += (leanX - torso.rotation.x) * Math.min(1, dt * 12);
    head.rotation.x = headPitch;
    head.rotation.y = pose.lookYaw ?? 0;
    mouth.scale.set(0.07, 0.025 + mouthOpen * 0.06, 0.03);

    // Brows: level when calm, raised when curious, a hard V when angry, high and apart when gleeful.
    const mood = pose.mood ?? 'calm';
    const browTilt = mood === 'angry' ? 0.45 : mood === 'curious' ? -0.2 : mood === 'happy' ? -0.4 : 0;
    brows[0].rotation.z = -browTilt;
    brows[1].rotation.z = browTilt;
    brows[0].position.y = mood === 'curious' ? 0.33 : mood === 'happy' ? 0.35 : 0.29;
    brows[1].position.y = mood === 'curious' ? 0.31 : mood === 'happy' ? 0.35 : 0.29;

    if (knife) knife.visible = pose.armed !== false;
    if (fork) fork.visible = Boolean(pose.fork);

    // Falls: tip over backwards with his boots in the air, then get back up.
    const falling = action === 'slip' || action === 'singed';
    const targetFall = falling ? Math.min(1, t * 4) * (t < 0.8 ? 1 : (1 - t) * 5) : 0;
    fall += (targetFall - fall) * Math.min(1, dt * 14);
    body.rotation.x = -fall * 1.45;
    body.position.z = -fall * 0.5;
    body.position.y += fall * 0.25;
    if (falling) {
      legs[0].rotation.x = -0.9 + Math.sin(time * 18) * 0.5;
      legs[1].rotation.x = -0.6 - Math.sin(time * 18) * 0.5;
    }

    // Face-plant: flat on his front in the mud, limbs splayed (the comic escaped payoff).
    if (action === 'faceplant') {
      fall = 0;
      body.rotation.x = 1.45;
      body.position.set(0, 0.12, 0.5);
      legs[0].rotation.x = 0.7;
      legs[1].rotation.x = 0.4;
      arms[0].shoulder.rotation.x = -2.1;
      arms[1].shoulder.rotation.x = -2.1;
      head.rotation.x = -0.5;
      mouth.scale.set(0.07, 0.05, 0.03);
    }
  }

  return { root, update };
}
