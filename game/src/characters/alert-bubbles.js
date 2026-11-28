// Comic bubbles over a character's head: the farmer's red "!" when he spots the turkey, a yellow "?"
// when he hears or searches, short icon shouts ("YOWCH!", "WOOF!", "Zzz"), and speech bubbles sized
// to a spoken line that can sit beside the head (so Gristle can wear a "!" and shout at once). Each
// is a sprite with a canvas-drawn bubble that pops in with an overshoot and wobbles while it is up.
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

const speechCache = new Map();

/**
 * A spoken-line speech bubble sized to the text, cached by the line and tail spot, with its
 * width/height ratio and where the tail tip sits across the width (0..1). `tail` places the tail
 * base across the bubble; `slant` leans the tip left (+) or right (-) of the base, in pixels.
 */
function speechTexture(text, tail = 0.5, slant = 0, style = 'plain') {
  const key = `${text}|${tail}|${slant}|${style}`;
  let entry = speechCache.get(key);
  if (entry) return entry;
  const fontSize = 62;
  const padX = 34;
  const padY = 26;
  const tailLen = 42;
  const measure = document.createElement('canvas').getContext('2d');
  const font = `800 ${fontSize}px "Trebuchet MS", "Segoe UI", sans-serif`;
  measure.font = font;
  const textWidth = Math.ceil(measure.measureText(text).width);
  const canvas = document.createElement('canvas');
  canvas.width = textWidth + padX * 2 + 16;
  canvas.height = fontSize + padY * 2 + tailLen + 16;
  const g = canvas.getContext('2d');
  const bw = canvas.width - 16;
  const bh = fontSize + padY * 2;
  const x0 = 8;
  const y0 = 8;
  const r = 32;
  const baseX = Math.max(x0 + r + 26, Math.min(x0 + bw - r - 26, canvas.width * tail));
  const tipX = baseX - slant;
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(x0 + r, y0);
  g.lineTo(x0 + bw - r, y0);
  g.quadraticCurveTo(x0 + bw, y0, x0 + bw, y0 + r);
  g.lineTo(x0 + bw, y0 + bh - r);
  g.quadraticCurveTo(x0 + bw, y0 + bh, x0 + bw - r, y0 + bh);
  g.lineTo(baseX + 26, y0 + bh);
  g.lineTo(tipX, y0 + bh + tailLen);
  g.lineTo(baseX - 26, y0 + bh);
  g.lineTo(x0 + r, y0 + bh);
  g.quadraticCurveTo(x0, y0 + bh, x0, y0 + bh - r);
  g.lineTo(x0, y0 + r);
  g.quadraticCurveTo(x0, y0, x0 + r, y0);
  g.closePath();
  // A shout (Gristle on the hunt) gets a hot yellow fill and red ink; plain lines are white.
  const shout = style === 'shout';
  g.fillStyle = shout ? '#fff3c4' : '#ffffff';
  g.fill();
  g.lineWidth = shout ? 13 : 11;
  g.strokeStyle = shout ? '#a8231b' : '#2b1a12';
  g.stroke();
  g.fillStyle = shout ? '#b8261c' : '#2b1a12';
  g.font = font;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, x0 + bw / 2, y0 + bh / 2 + 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  entry = { texture, aspect: canvas.width / canvas.height, tipFrac: tipX / canvas.width };
  speechCache.set(key, entry);
  return entry;
}

/** Shared pop-in, wobble and fade timing for every bubble: returns the scale factor, 0 when gone. */
function bubbleEnvelope(age, hold) {
  const pop = age < 0.25 ? 1 + Math.sin((age / 0.25) * Math.PI) * 0.45 : 1;
  const fade = hold < 0 ? Math.max(0, 1 + hold * 6) : 1;
  return pop * fade;
}

/** Where a side-anchored speech bubble puts its tail: the bubble grows away from the speaker. */
const SPEECH_SIDES = {
  center: { tail: 0.5, slant: 0 },
  right: { tail: 0.16, slant: 30 },
  left: { tail: 0.84, slant: -30 },
};

/**
 * One bubble slot above a character; show(kind) pops an icon bubble in, say(text) a speech bubble,
 * hide() lets it shrink away. A speech bubble can sit to one side of the head (its tail tip stays
 * on the speaker), so a character can wear a "!" and shout a line at the same time.
 */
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
  let speechAspect = 0;
  let speechSide = 'center';
  let maxWidthMul = 3.4;

  function show(next, seconds = 1.6, scaleMul = 1) {
    if (next !== kind) {
      kind = next;
      age = 0;
      material.map = bubbleTexture(next);
      material.needsUpdate = true;
    }
    speechAspect = 0;
    sprite.center.set(0.5, 0);
    base = (BUBBLES[next].wide ? size * 1.15 : size) * scaleMul;
    hold = seconds;
    sprite.visible = true;
  }

  /**
   * Pops a spoken line (arbitrary short text) as a speech bubble sized to the words. Options: side
   * (center | left | right of the head), style (plain | shout) and maxWidth (in bubble heights).
   */
  function say(text, seconds = 2, scaleMul = 1, options = {}) {
    speechSide = SPEECH_SIDES[options.side] ? options.side : 'center';
    const side = SPEECH_SIDES[speechSide];
    const entry = speechTexture(text, side.tail, side.slant, options.style ?? 'plain');
    kind = `say:${text}`;
    age = 0;
    material.map = entry.texture;
    material.needsUpdate = true;
    speechAspect = entry.aspect;
    maxWidthMul = options.maxWidth ?? 3.4;
    // Anchor the sprite at the tail tip, so the tail always points at the speaker.
    sprite.center.set(entry.tipFrac, 0);
    base = size * 1.2 * scaleMul;
    hold = seconds;
    sprite.visible = true;
  }

  function hide() {
    hold = Math.min(hold, 0);
  }

  /** Slides an icon bubble sideways (0.5 = centred over the head, 1 = all to the left of it). */
  function setAnchorX(value) {
    if (speechAspect === 0) sprite.center.x = value;
  }

  function update(dt, time) {
    if (!sprite.visible) return;
    age += dt;
    hold -= dt;
    const s = base * bubbleEnvelope(age, hold);
    if (s <= 0) {
      sprite.visible = false;
      kind = null;
      return;
    }
    if (speechAspect > 0) {
      // Keep the bubble height to the text size, but cap the width so long lines never balloon.
      let w = s * speechAspect;
      let h = s;
      const maxW = s * maxWidthMul;
      if (w > maxW) { h *= maxW / w; w = maxW; }
      sprite.scale.set(w, h, 1);
    } else {
      const wide = kind && BUBBLES[kind] && BUBBLES[kind].wide ? 2 : 1;
      sprite.scale.set(s * wide, s, 1);
    }
    sprite.position.y = height + Math.sin(time * 6) * 0.05;
    material.rotation = Math.sin(time * 5) * 0.06;
  }

  return { sprite, show, say, update, hide, setAnchorX, get kind() { return kind; }, get side() { return speechSide; } };
}
