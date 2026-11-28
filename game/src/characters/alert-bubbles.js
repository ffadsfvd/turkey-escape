// Comic bubbles over a character's head: the farmer's red "!" when he spots the turkey, a yellow "?"
// when he hears or searches, and short shouts ("GOTCHA!", "HEY!", "Hmph.", "Zzz"). Each is a sprite
// with a canvas-drawn bubble that pops in with an overshoot and wobbles while it is up.
import * as THREE from 'three';

const BUBBLES = {
  alert: { text: '!', fill: '#e0372b', ink: '#ffffff', wide: false },
  double: { text: '!!', fill: '#e0372b', ink: '#ffffff', wide: false },
  question: { text: '?', fill: '#ffd23f', ink: '#2b1a12', wide: false },
  gotcha: { text: 'GOTCHA!', fill: '#ffffff', ink: '#c42a20', wide: true },
  hey: { text: 'HEY!', fill: '#ffffff', ink: '#c42a20', wide: true },
  hmph: { text: 'Hmph.', fill: '#f6e7c8', ink: '#2b1a12', wide: true },
  ouch: { text: 'YOWCH!', fill: '#ffb347', ink: '#2b1a12', wide: true },
  whoa: { text: 'WHOA!', fill: '#ffffff', ink: '#2b1a12', wide: true },
  sleep: { text: 'Zzz', fill: '#e8f0ff', ink: '#3b4a7a', wide: true },
  woof: { text: 'WOOF!', fill: '#ffffff', ink: '#6e4326', wide: true },
  yum: { text: 'Corn!', fill: '#fff2b0', ink: '#6e4326', wide: true },
};

const textureCache = new Map();

function bubbleTexture(kind) {
  let texture = textureCache.get(kind);
  if (texture) return texture;
  const spec = BUBBLES[kind];
  const canvas = document.createElement('canvas');
  canvas.width = spec.wide ? 512 : 256;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  const w = canvas.width;
  const pad = 22;
  g.lineJoin = 'round';
  g.beginPath();
  const r = 70;
  const bottom = 196;
  g.moveTo(pad + r, pad);
  g.lineTo(w - pad - r, pad);
  g.quadraticCurveTo(w - pad, pad, w - pad, pad + r);
  g.lineTo(w - pad, bottom - r);
  g.quadraticCurveTo(w - pad, bottom, w - pad - r, bottom);
  g.lineTo(w / 2 + 26, bottom);
  g.lineTo(w / 2, 244);
  g.lineTo(w / 2 - 26, bottom);
  g.lineTo(pad + r, bottom);
  g.quadraticCurveTo(pad, bottom, pad, bottom - r);
  g.lineTo(pad, pad + r);
  g.quadraticCurveTo(pad, pad, pad + r, pad);
  g.closePath();
  g.fillStyle = spec.fill;
  g.fill();
  g.lineWidth = 16;
  g.strokeStyle = '#2b1a12';
  g.stroke();
  g.fillStyle = spec.ink;
  g.font = `900 ${spec.wide ? 104 : 150}px "Arial Black", "Segoe UI Black", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(spec.text, w / 2, 112);
  texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  textureCache.set(kind, texture);
  return texture;
}

/** One bubble slot above a character; show(kind) pops a bubble in, hide() lets it shrink away. */
export function createAlertBubble(height = 2.6, size = 0.95) {
  const material = new THREE.SpriteMaterial({ map: bubbleTexture('alert'), depthTest: false, transparent: true });
  const sprite = new THREE.Sprite(material);
  sprite.renderOrder = 20;
  sprite.center.set(0.5, 0);
  sprite.visible = false;
  let kind = null;
  let age = 0;
  let hold = 0;
  let base = size;

  function show(next, seconds = 1.6, scaleMul = 1) {
    if (next !== kind) {
      kind = next;
      age = 0;
      material.map = bubbleTexture(next);
      material.needsUpdate = true;
    }
    base = (BUBBLES[next].wide ? size * 1.15 : size) * scaleMul;
    hold = seconds;
    sprite.visible = true;
  }

  function hide() {
    hold = Math.min(hold, 0);
  }

  function update(dt, time) {
    if (!sprite.visible) return;
    age += dt;
    hold -= dt;
    const pop = age < 0.25 ? 1 + Math.sin((age / 0.25) * Math.PI) * 0.45 : 1;
    const fade = hold < 0 ? Math.max(0, 1 + hold * 6) : 1;
    if (fade <= 0) {
      sprite.visible = false;
      kind = null;
      return;
    }
    const wide = kind && BUBBLES[kind].wide ? 2 : 1;
    const s = base * pop * fade;
    sprite.scale.set(s * wide, s, 1);
    sprite.position.y = height + Math.sin(time * 6) * 0.05;
    material.rotation = Math.sin(time * 5) * 0.06;
  }

  return { sprite, show, hide, update, get kind() { return kind; } };
}
