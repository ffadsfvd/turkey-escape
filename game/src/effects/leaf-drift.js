// Ambient autumn leaves drifting across the outdoor stages, so the farmyard, cornfield and treeline
// feel alive: a small fixed pool of textured leaf sprites that fall and sway around the camera focus
// and wrap back to the top, tinted to the stage theme and hidden indoors. Purely decorative; it is
// ticked only in live play and on the title (never in the frozen screenshot scenes), so the composed
// shots stay clean and deterministic.
import * as THREE from 'three';
import { PALETTE } from '../world/toon-kit.js';

function leafTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const g = canvas.getContext('2d');
  g.translate(32, 32);
  g.rotate(-0.5);
  // A simple pointed-oval autumn leaf: two curves meeting at tip and base, a midrib and side veins.
  g.fillStyle = '#ffffff';
  g.strokeStyle = 'rgba(40,24,18,0.8)';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(0, -26);
  g.quadraticCurveTo(20, -4, 0, 26);
  g.quadraticCurveTo(-20, -4, 0, -26);
  g.closePath();
  g.fill();
  g.stroke();
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, 22);
  g.lineTo(0, -22);
  for (const y of [-10, 0, 10]) {
    g.moveTo(0, y);
    g.lineTo(11, y - 8);
    g.moveTo(0, y);
    g.lineTo(-11, y - 8);
  }
  g.stroke();
  // A little stem past the base.
  g.beginPath();
  g.moveTo(0, 26);
  g.lineTo(0, 31);
  g.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const THEME_TINTS = {
  farm: [PALETTE.maple, PALETTE.amber, PALETTE.pumpkin, PALETTE.barnRed, PALETTE.olive],
  night: [0x6a4a66, 0x7a5a4a, 0x5a6a8a, 0x8a5a3a],
};

/** Creates the drifting-leaf layer. `count` sprites share one texture; it starts hidden. */
export function createLeafDrift(scene, count = 16) {
  const map = leafTexture();
  const group = new THREE.Group();
  group.visible = false;
  group.renderOrder = 12;
  scene.add(group);
  const leaves = [];
  for (let index = 0; index < count; index += 1) {
    const material = new THREE.SpriteMaterial({ map, transparent: true, opacity: 0.82, depthWrite: false });
    const sprite = new THREE.Sprite(material);
    const scale = 0.22 + Math.random() * 0.16;
    sprite.scale.set(scale, scale, scale);
    group.add(sprite);
    leaves.push({
      sprite,
      x: (Math.random() - 0.5) * 34,
      y: Math.random() * 11,
      z: (Math.random() - 0.5) * 34,
      fall: 0.55 + Math.random() * 0.6,
      swayAmp: 0.4 + Math.random() * 0.9,
      swayFreq: 0.4 + Math.random() * 0.8,
      phase: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 1.8,
    });
  }
  let outdoor = false;
  let shown = false;

  function applyVisible() {
    group.visible = outdoor && shown;
  }

  /** Sets the theme: tints the leaves for 'farm'/'night', marks them off indoors ('kitchen'). */
  function setTheme(theme) {
    outdoor = theme === 'farm' || theme === 'night';
    applyVisible();
    if (!outdoor) return;
    const tints = THEME_TINTS[theme] ?? THEME_TINTS.farm;
    leaves.forEach((leaf, index) => leaf.sprite.material.color.setHex(tints[index % tints.length]));
  }

  /** Shows or hides the layer; the game shows it only in live play/title, never in a frozen shot. */
  function setShown(on) {
    shown = on;
    applyVisible();
  }

  /** Drifts the leaves around the focus point (the turkey / camera target); no-op when hidden. */
  function update(dt, focusX, focusZ, time) {
    if (!group.visible) return;
    for (const leaf of leaves) {
      leaf.y -= leaf.fall * dt;
      leaf.phase += leaf.swayFreq * dt;
      if (leaf.y < -0.2) {
        // Respawn above, re-scattered across a box around the focus.
        leaf.y = 9 + Math.random() * 3;
        leaf.x = (Math.random() - 0.5) * 34;
        leaf.z = (Math.random() - 0.5) * 34;
      }
      const sway = Math.sin(leaf.phase) * leaf.swayAmp;
      leaf.sprite.position.set(focusX + leaf.x + sway, leaf.y, focusZ + leaf.z + Math.cos(leaf.phase) * 0.4);
      leaf.sprite.material.rotation = leaf.phase * leaf.spin;
    }
  }

  return { setTheme, setShown, update, get root() { return group; } };
}
