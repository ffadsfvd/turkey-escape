// The ovens of the kitchen: each sits against a wall and, on its own clock, telegraphs with a
// brightening window, a door that drops open and hazard stripes pulsing on the floor lane, then
// blasts a flared jet of fire down that lane for a beat. The blast hurts the turkey but also singes
// the farmer if he is caught in it (the kitchen's lure goal). The lane is narrow at the door and wide
// at the end, the same shape as the flames drawn. A cartoon kitchen range that reads at a glance: a
// barn-red enamel body, a steel stovetop with burner grates, a rectangular oven window glowing
// orange in a drop-down door, a row of knobs and a temperature dial with a needle. Built here, not in
// the prop kit, because the oven is a hazard, not scenery.
import * as THREE from 'three';
import { PALETTE, addPart, shapes } from '../world/toon-kit.js';

const TELL = 1.2;
const BLAST = 1.0;
const LANE_LEN = 5.2;
const DIRS = { west: [-1, 0], east: [1, 0], north: [0, -1], south: [0, 1] };

function basic(color, opacity = 1) {
  return new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, side: THREE.DoubleSide });
}

let flameMap = null;

/**
 * A hand-drawn cartoon flame (an ink-edged red-orange tongue around a yellow one with a white-hot
 * core), drawn once to a canvas. The blast is built from billboards of it, so the fire reads as
 * comic fire from the high chase camera and from a low screenshot camera alike.
 */
function flameTexture() {
  if (flameMap) return flameMap;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 160;
  const g = canvas.getContext('2d');
  const tongue = (scale, lean) => {
    g.beginPath();
    g.moveTo(64 + lean * 40 * scale, 150 - 146 * scale);
    g.bezierCurveTo(64 + 34 * scale, 150 - 104 * scale, 64 + 58 * scale, 150 - 74 * scale, 64 + 52 * scale, 150 - 36 * scale);
    g.bezierCurveTo(64 + 46 * scale, 150 - 6 * scale, 64 + 20 * scale, 150, 64, 150);
    g.bezierCurveTo(64 - 20 * scale, 150, 64 - 46 * scale, 150 - 6 * scale, 64 - 52 * scale, 150 - 36 * scale);
    g.bezierCurveTo(64 - 58 * scale, 150 - 70 * scale, 64 - 30 * scale, 150 - 92 * scale, 64 - 14 * scale, 150 - 116 * scale);
    g.bezierCurveTo(64 - 6 * scale, 150 - 96 * scale, 64 + 2 * scale, 150 - 130 * scale, 64 + lean * 40 * scale, 150 - 146 * scale);
    g.closePath();
  };
  tongue(1, 0.25);
  const outer = g.createLinearGradient(0, 0, 0, 160);
  outer.addColorStop(0, '#e8401a');
  outer.addColorStop(1, '#ff8a1a');
  g.fillStyle = outer;
  g.fill();
  g.lineJoin = 'round';
  g.lineWidth = 7;
  g.strokeStyle = '#5a1a0a';
  g.stroke();
  tongue(0.66, 0.1);
  g.fillStyle = '#ffd23f';
  g.fill();
  tongue(0.34, 0);
  g.fillStyle = '#fff6c8';
  g.fill();
  flameMap = new THREE.CanvasTexture(canvas);
  flameMap.colorSpace = THREE.SRGBColorSpace;
  return flameMap;
}

/** Half the width of an oven's danger lane (a stage may widen it per oven). */
function halfWidthOf(prop) {
  return prop.laneHalfWidth ?? 1.5;
}

const DOOR_FRONT = 0.78;
const DOOR_HALF = 0.65;

/**
 * The lane's half-width at a distance `along` from the oven's centre: narrow at the door, flaring
 * to the full width at the end, the same shape as the fire jet drawn, so what burns is what shows.
 */
function laneHalfAt(halfWidth, along) {
  const t = Math.max(0, Math.min(1, (along - DOOR_FRONT) / (LANE_LEN - DOOR_FRONT)));
  return DOOR_HALF + (halfWidth - DOOR_HALF) * t;
}

let laneTexture = null;

/** Diagonal hazard stripes in hot orange for the floor lane (one shared texture). */
function laneMaterial() {
  if (!laneTexture) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const g = canvas.getContext('2d');
    g.fillStyle = 'rgba(255,120,30,0.55)';
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(255,214,90,0.95)';
    g.lineWidth = 22;
    for (let k = -128; k <= 256; k += 64) {
      g.beginPath();
      g.moveTo(k, 128);
      g.lineTo(k + 128, 0);
      g.stroke();
    }
    laneTexture = new THREE.CanvasTexture(canvas);
    laneTexture.colorSpace = THREE.SRGBColorSpace;
    laneTexture.wrapS = THREE.RepeatWrapping;
    laneTexture.wrapT = THREE.RepeatWrapping;
    laneTexture.repeat.set(0.5, 0.5);
  }
  return new THREE.MeshBasicMaterial({
    map: laneTexture,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
}

export function createOvens(stage, parent, collision) {
  const specs = (stage.props ?? []).filter((prop) => prop.type === 'oven');
  const ovens = specs.map((prop) => {
    const [dx, dz] = DIRS[prop.facing] ?? DIRS.west;
    const group = new THREE.Group();
    group.position.set(prop.x, 0, prop.z);

    // Barn-red enamel range body with a cream kick-panel, a steel stovetop and four burner grates.
    addPart(group, shapes.roundedBox(), 0xb2352a, [1.6, 2.1, 1.6], [0, 1.05, 0], null, { outline: 0.05 });
    addPart(group, shapes.box(), 0xede0c4, [1.64, 0.24, 1.64], [0, 0.22, 0], null, { outline: 0.02 });
    addPart(group, shapes.box(), 0xd4d8dd, [1.66, 0.12, 1.7], [0, 2.17, 0], null, { outline: 0.03 });
    addPart(group, shapes.box(), 0x9aa0a6, [1.5, 0.06, 1.54], [0, 2.25, 0], null, { outline: 0.02 });
    for (const [bx, bz] of [[-0.38, -0.3], [0.38, -0.3], [-0.38, 0.34], [0.38, 0.34]]) {
      addPart(group, shapes.cylinder(14), 0x332d27, [0.24, 0.035, 0.24], [bx, 2.28, bz], null, { outline: 0.02 });
      addPart(group, shapes.torus(0.3), PALETTE.ink, [0.15, 0.15, 0.12], [bx, 2.3, bz], [Math.PI / 2, 0, 0], { outline: 0.01 });
    }

    // Everything that faces the aisle lives on a face group, its local +z pointing outward.
    const face = new THREE.Group();
    face.rotation.y = Math.atan2(dx, dz);
    group.add(face);
    const FZ = 0.78;

    // A rear backsplash standing up behind the stovetop (away from the aisle).
    addPart(face, shapes.roundedBox(), 0x8c2a20, [1.46, 0.6, 0.16], [0, 2.52, -0.68], null, { outline: 0.03 });

    // Front control strip above the door: dark enamel, three knobs and a temperature dial + needle.
    addPart(face, shapes.box(), 0x2e2622, [1.46, 0.4, 0.1], [0, 1.78, FZ - 0.02], null, { outline: 0.03 });
    for (let index = 0; index < 3; index += 1) {
      addPart(face, shapes.cylinder(12), 0xd8dadd, [0.07, 0.05, 0.07], [-0.52 + index * 0.26, 1.82, FZ + 0.03], [Math.PI / 2, 0, 0], { outline: 0.014 });
      addPart(face, shapes.box(), PALETTE.ink, [0.014, 0.05, 0.014], [-0.52 + index * 0.26, 1.82, FZ + 0.07], [0, 0, 0.5 + index * 0.6], { outline: 0 });
    }
    addPart(face, shapes.cylinder(18), 0xf1ead9, [0.17, 0.04, 0.17], [0.5, 1.78, FZ + 0.02], [Math.PI / 2, 0, 0], { outline: 0.016 });
    const needle = new THREE.Group();
    needle.position.set(0.5, 1.78, FZ + 0.07);
    face.add(needle);
    addPart(needle, shapes.box(), PALETTE.barnRed, [0.02, 0.14, 0.02], [0, 0.06, 0], null, { outline: 0 });

    // A drop-down oven door hinged at the bottom, with a rectangular window onto the orange interior
    // and a chrome handle bar. The window glow brightens as the oven heats; the door tilts open and
    // the flames gush out on the blast.
    const doorPivot = new THREE.Group();
    doorPivot.position.set(0, 0.28, FZ);
    face.add(doorPivot);
    addPart(doorPivot, shapes.roundedBox(), 0xc23d30, [1.3, 1.28, 0.1], [0, 0.64, 0], null, { outline: 0.03 });
    addPart(doorPivot, shapes.box(), PALETTE.ink, [1.02, 0.84, 0.08], [0, 0.72, 0.045], null, { outline: 0.02 });
    const winDark = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.72), basic(0x1c0f08));
    winDark.position.set(0, 0.72, 0.1);
    doorPivot.add(winDark);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.64), basic(PALETTE.ovenGlow, 0.5));
    glow.position.set(0, 0.72, 0.11);
    doorPivot.add(glow);
    addPart(doorPivot, shapes.cylinder(10), 0x26251f, [0.045, 0.56, 0.045], [0, 1.22, 0.12], [0, 0, Math.PI / 2], { outline: 0.012 });
    for (const hx of [-0.5, 0.5]) addPart(doorPivot, shapes.box(), 0x26251f, [0.05, 0.14, 0.05], [hx, 1.15, 0.1], null, { outline: 0.01 });

    // The heat blast: a billowing stream of cartoon flames gushing out of the open door and growing
    // down the whole danger lane, over a soft glow, so the fire drawn matches the zone that burns.
    const blast = new THREE.Group();
    blast.position.set(0, 0, FZ + 0.1);
    const jetLen = LANE_LEN - FZ - 0.1;
    const glowJet = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.3, jetLen, 14, 1, true), basic(0xff8a2a, 0.3));
    glowJet.material.depthWrite = false;
    // The narrow end at the door, flaring out along the lane.
    glowJet.rotation.x = -Math.PI / 2;
    glowJet.position.set(0, 0.95, jetLen / 2);
    blast.add(glowJet);
    const flames = [];
    const FLAMES = 7;
    for (let index = 0; index < FLAMES; index += 1) {
      const t = index / (FLAMES - 1);
      const material = new THREE.SpriteMaterial({ map: flameTexture(), transparent: true, depthWrite: false });
      const flame = new THREE.Sprite(material);
      flame.center.set(0.5, 0.06);
      // Alternate the tongues across the lane, bigger and taller toward its open end.
      const across = (index % 3 - 1) * laneHalfAt(halfWidthOf(prop), FZ + t * jetLen) * 0.55;
      flame.position.set(across, 0.05, 0.25 + t * (jetLen - 0.6));
      const size = 1.05 + t * 1.35;
      flame.userData.base = { x: across, z: flame.position.z, size, phase: index * 1.7 };
      flame.scale.set(size * 0.8, size, 1);
      flame.renderOrder = 3;
      blast.add(flame);
      flames.push(flame);
    }
    const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20), basic(0xfff4c8, 0.95));
    mouth.position.set(0, 0.95, 0.05);
    blast.add(mouth);
    blast.visible = false;
    face.add(blast);

    // The danger lane painted on the floor: hazard stripes that pulse while the oven preheats (the
    // tell) and glow hot during the blast, so the player always sees where not to stand.
    const zoneShape = new THREE.Shape();
    const hw = halfWidthOf(prop);
    zoneShape.moveTo(-laneHalfAt(hw, FZ), -FZ);
    zoneShape.lineTo(laneHalfAt(hw, FZ), -FZ);
    zoneShape.lineTo(laneHalfAt(hw, LANE_LEN), -LANE_LEN);
    zoneShape.lineTo(-laneHalfAt(hw, LANE_LEN), -LANE_LEN);
    zoneShape.closePath();
    const zone = new THREE.Mesh(new THREE.ShapeGeometry(zoneShape), laneMaterial());
    // Shape (x, y) lies on the floor as (across, along): rotate it down and flip y onto the lane.
    zone.rotation.x = -Math.PI / 2;
    zone.position.set(0, 0.04, 0);
    zone.renderOrder = 1;
    zone.visible = false;
    face.add(zone);

    parent.add(group);
    collision.addBox(prop.x, prop.z, 1.6, 1.7, 2.2, { sight: true, tag: 'appliance' });

    const len = LANE_LEN;
    const halfWidth = halfWidthOf(prop);
    return { prop, dx, dz, glow, blast, glowJet, flames, mouth, zone, doorPivot, needle, len, halfWidth, phase: 'idle', doorOpen: 0 };
  });

  function phaseOf(oven, time) {
    const t = (time + (oven.prop.offset ?? 0)) % oven.prop.period;
    const left = oven.prop.period - t;
    if (left < BLAST) return { phase: 'blast', k: 1 - left / BLAST, left };
    if (left < BLAST + TELL) return { phase: 'tell', k: 1 - (left - BLAST) / TELL, left };
    return { phase: 'idle', k: 0, left };
  }

  function inZone(oven, x, z) {
    const rx = x - oven.prop.x;
    const rz = z - oven.prop.z;
    const along = rx * oven.dx + rz * oven.dz;
    const across = rx * -oven.dz + rz * oven.dx;
    return along > 0.4 && along < oven.len && Math.abs(across) < laneHalfAt(oven.halfWidth, along);
  }

  function update(dt, time) {
    for (const oven of ovens) {
      const { phase, k } = phaseOf(oven, time);
      oven.phase = phase;
      const hot = phase === 'blast';
      oven.glow.material.opacity = phase === 'idle' ? 0.38 : 0.5 + k * 0.5;
      // The temperature needle swings up as the oven heats toward a blast.
      const heat = phase === 'idle' ? 0 : phase === 'tell' ? k * 0.6 : 0.6 + k * 0.4;
      oven.needle.rotation.z = -heat * 1.9 + 0.95;
      // The door drops open as it preheats and gapes wide on the blast.
      const targetOpen = hot ? 1.5 : phase === 'tell' ? 0.25 + k * 0.5 : 0;
      oven.doorOpen += (targetOpen - oven.doorOpen) * Math.min(1, dt * 12);
      oven.doorPivot.rotation.x = oven.doorOpen;
      oven.blast.visible = hot;
      // The floor lane: a slow warning pulse through the tell, a hot glow through the blast.
      oven.zone.visible = phase !== 'idle';
      if (phase === 'tell') oven.zone.material.opacity = 0.25 + k * 0.35 + Math.sin(time * 14) * 0.15;
      else if (hot) oven.zone.material.opacity = 0.75;
      if (hot) {
        // The stream rolls out of the door in the first beat of the blast, then flickers.
        const reach = Math.min(1, k * 5);
        oven.glowJet.scale.set(0.8 + reach * 0.2, 0.6 + reach * 0.4, 0.8 + reach * 0.2);
        oven.glowJet.material.opacity = 0.24 + Math.random() * 0.1;
        oven.flames.forEach((flame, index) => {
          const base = flame.userData.base;
          const grow = Math.min(1, reach * 1.4 - (index / oven.flames.length) * 0.4);
          const lick = 0.88 + Math.sin(time * 26 + base.phase) * 0.08 + Math.random() * 0.08;
          const s = base.size * Math.max(0.05, grow) * lick;
          flame.scale.set(s * 0.8, s * (0.95 + Math.sin(time * 19 + base.phase) * 0.1), 1);
          flame.position.x = base.x + Math.sin(time * 13 + base.phase) * 0.1;
          flame.material.rotation = Math.sin(time * 11 + base.phase) * 0.12;
        });
        oven.mouth.material.opacity = 0.75 + Math.random() * 0.25;
      }
    }
  }

  return {
    update,
    get anyBlast() { return ovens.some((oven) => oven.phase === 'blast'); },
    get anyTell() { return ovens.some((oven) => oven.phase === 'tell'); },
    /**
     * The phase of the ovens within `r` metres of (x, z): 'blast' if any is blasting, 'tell' if any is
     * heating, else null. The HUD warns only about ovens the turkey can actually reach soon (the
     * kitchen's larder is a long way from the stoves).
     */
    phaseNear(x, z, r) {
      let phase = null;
      for (const oven of ovens) {
        if (Math.hypot(oven.prop.x - x, oven.prop.z - z) > r) continue;
        if (oven.phase === 'blast') return 'blast';
        if (oven.phase === 'tell') phase = 'tell';
      }
      return phase;
    },
    /** True when the point is inside a live heat blast. */
    blastingAt(x, z) {
      return ovens.some((oven) => oven.phase === 'blast' && inZone(oven, x, z));
    },
    /**
     * The risk-or-safe choice at the oven (R2). Returns, for the turkey at (x, z):
     *  - `prompt`: when a nearby oven is heating, { ttb } seconds until the blast, so the HUD can ask
     *    the player to WAIT (safe) or DASH THROUGH the lane for a bonus;
     *  - `bonus`: a one-off risk reward when the turkey threaded the lane during the tell and is clear
     *    of it as the blast fires (it really dashed through the gap). Waiting earns nothing but is safe.
     */
    sampleRisk(x, z, time) {
      let prompt = null;
      let bonus = 0;
      for (const oven of ovens) {
        const { phase, left } = phaseOf(oven, time);
        const inLane = inZone(oven, x, z);
        const midAlong = oven.len * 0.42;
        const mx = oven.prop.x + oven.dx * midAlong;
        const mz = oven.prop.z + oven.dz * midAlong;
        const near = Math.hypot(x - mx, z - mz) < oven.len * 0.72;
        if (phase === 'idle') {
          oven.risk = { armed: false, rewarded: false };
        } else {
          oven.risk ??= { armed: false, rewarded: false };
          if (phase === 'tell') {
            if (inLane) oven.risk.armed = true;
            if (near && !oven.risk.rewarded) {
              const ttb = Math.max(0, left - BLAST);
              if (!prompt || ttb < prompt.ttb) prompt = { ttb, armed: oven.risk.armed };
            }
          } else if (phase === 'blast') {
            if (inLane) oven.risk.rewarded = true;
            else if (oven.risk.armed && !oven.risk.rewarded) { bonus += 300; oven.risk.rewarded = true; }
          }
        }
      }
      return { prompt, bonus };
    },
  };
}
