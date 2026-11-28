// The ovens of the kitchen: each sits against a wall and, on its own clock, telegraphs with a
// brightening window, a door that drops open and hazard stripes pulsing on the floor lane, then
// blasts a flared jet of fire down that lane for a beat. The blast hurts the turkey but also singes
// the farmer if he is caught in it (the kitchen's lure goal). The lane is narrow at the door and wide
// at the end, the same shape as the flames drawn. A cartoon oven that reads at a glance: a cream
// enamel body, a big glowing round window, a row of knobs and a temperature dial with a needle, a
// drop-down door. Built here, not in the prop kit, because the oven is a hazard, not scenery.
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

    // Cream enamel body with a steel stovetop and burners.
    addPart(group, shapes.roundedBox(), 0xdccdb0, [1.5, 2.2, 1.6], [0, 1.1, 0], null, { outline: 0.05 });
    addPart(group, shapes.box(), 0xb9a988, [1.58, 0.14, 1.68], [0, 2.17, 0], null, { outline: 0.03 });
    addPart(group, shapes.box(), 0x9a948c, [1.42, 0.08, 1.52], [0, 2.26, 0], null, { outline: 0.02 });
    for (const [bx, bz] of [[-0.35, -0.3], [0.35, -0.3], [-0.35, 0.3], [0.35, 0.3]]) {
      addPart(group, shapes.torus(0.3), PALETTE.ink, [0.14, 0.14, 0.14], [bx, 2.32, bz], [Math.PI / 2, 0, 0], { outline: 0.01 });
    }

    // Everything that faces the aisle lives on a face group, its local +z pointing outward.
    const face = new THREE.Group();
    face.rotation.y = Math.atan2(dx, dz);
    group.add(face);
    const FZ = 0.78;

    // A big round window, dark glass over an orange glow, in an ink frame.
    const winDark = new THREE.Mesh(new THREE.CircleGeometry(0.42, 22), basic(0x231610));
    winDark.position.set(0, 0.98, FZ + 0.005);
    face.add(winDark);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.35, 22), basic(PALETTE.ovenGlow, 0.5));
    glow.position.set(0, 0.98, FZ + 0.012);
    face.add(glow);
    addPart(face, shapes.torus(0.14), PALETTE.ink, [0.5, 0.5, 0.26], [0, 0.98, FZ], null, { outline: 0 });

    // Control panel across the top with three knobs and a temperature dial with a needle.
    addPart(face, shapes.box(), 0xb7a684, [1.3, 0.34, 0.12], [0, 1.78, FZ - 0.02], null, { outline: 0.025 });
    for (let index = 0; index < 3; index += 1) {
      addPart(face, shapes.cylinder(10), PALETTE.ink, [0.055, 0.05, 0.055], [-0.5 + index * 0.26, 1.78, FZ + 0.03], [Math.PI / 2, 0, 0], { outline: 0.012 });
      addPart(face, shapes.box(), PALETTE.cream, [0.012, 0.05, 0.012], [-0.5 + index * 0.26, 1.78, FZ + 0.06], [0, 0, index], { outline: 0 });
    }
    addPart(face, shapes.cylinder(16), 0xf1ead9, [0.15, 0.04, 0.15], [0.46, 1.78, FZ + 0.02], [Math.PI / 2, 0, 0], { outline: 0.015 });
    const needle = new THREE.Group();
    needle.position.set(0.46, 1.78, FZ + 0.06);
    face.add(needle);
    addPart(needle, shapes.box(), PALETTE.barnRed, [0.018, 0.12, 0.018], [0, 0.05, 0], null, { outline: 0 });

    // A drop-down door hinged at the bottom, covering the window when shut.
    const doorPivot = new THREE.Group();
    doorPivot.position.set(0, 0.42, FZ);
    face.add(doorPivot);
    addPart(doorPivot, shapes.roundedBox(), 0xcfc0a0, [1.16, 1.12, 0.1], [0, 0.56, 0.02], null, { outline: 0.03 });
    addPart(doorPivot, shapes.box(), PALETTE.ink, [0.9, 0.08, 0.06], [0, 1.0, 0.08], null, { outline: 0.012 });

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
    if (left < BLAST) return { phase: 'blast', k: 1 - left / BLAST };
    if (left < BLAST + TELL) return { phase: 'tell', k: 1 - (left - BLAST) / TELL };
    return { phase: 'idle', k: 0 };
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
    /** True when the point is inside a live heat blast. */
    blastingAt(x, z) {
      return ovens.some((oven) => oven.phase === 'blast' && inZone(oven, x, z));
    },
  };
}
