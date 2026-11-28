// Paints each stage's ground into a canvas texture: autumn grass with tufts, fallen leaves and a worn
// dirt track from the start to the exit for the farm stages; warm checker tiles with grout for the
// kitchen. One texture per stage, stretched over the stage bounds.
import * as THREE from 'three';

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A canvas texture covering `bounds`, painted for the stage's theme, plus the canvas for the minimap. */
export function paintGround(stage) {
  const { minX, maxX, minZ, maxZ } = stage.bounds;
  const width = maxX - minX;
  const depth = maxZ - minZ;
  const scale = Math.min(32, 4096 / Math.max(width, depth));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(depth * scale);
  const g = canvas.getContext('2d');
  const random = seeded(stage.id.length * 7919 + width * 31 + depth);
  const toPx = (x, z) => [(x - minX) * scale, (z - minZ) * scale];

  if (stage.theme === 'kitchen' || stage.theme === 'house') {
    const tile = 1.25 * scale;
    for (let row = 0; row * tile < canvas.height; row += 1) {
      for (let col = 0; col * tile < canvas.width; col += 1) {
        const even = (row + col) % 2 === 0;
        const base = stage.theme === 'kitchen' ? (even ? [233, 214, 177] : [201, 116, 74]) : even ? [176, 122, 76] : [156, 104, 62];
        const jitter = (random() - 0.5) * 14;
        g.fillStyle = `rgb(${base[0] + jitter},${base[1] + jitter},${base[2] + jitter})`;
        g.fillRect(col * tile, row * tile, tile, tile);
      }
    }
    g.strokeStyle = 'rgba(90,50,30,0.35)';
    g.lineWidth = Math.max(1, scale * 0.06);
    for (let x = 0; x <= canvas.width; x += tile) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, canvas.height);
      g.stroke();
    }
    for (let y = 0; y <= canvas.height; y += tile) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(canvas.width, y);
      g.stroke();
    }
  } else {
    const night = stage.theme === 'night';
    const gradient = g.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, night ? '#2d3350' : '#a3a340');
    gradient.addColorStop(1, night ? '#333a58' : '#b2ab48');
    g.fillStyle = gradient;
    g.fillRect(0, 0, canvas.width, canvas.height);
    // Grass tufts in two greens and a straw yellow (cool and dim at night).
    const tufts = Math.round(width * depth * 2.2);
    for (let index = 0; index < tufts; index += 1) {
      const x = random() * canvas.width;
      const y = random() * canvas.height;
      const tone = random();
      if (night) {
        g.fillStyle = tone < 0.5 ? 'rgba(60,72,104,0.55)' : tone < 0.82 ? 'rgba(74,86,120,0.5)' : 'rgba(96,104,70,0.4)';
      } else {
        g.fillStyle = tone < 0.45 ? 'rgba(122,134,48,0.55)' : tone < 0.8 ? 'rgba(190,182,84,0.5)' : 'rgba(214,170,80,0.45)';
      }
      g.beginPath();
      g.ellipse(x, y, scale * (0.12 + random() * 0.25), scale * (0.06 + random() * 0.12), random() * 3, 0, Math.PI * 2);
      g.fill();
    }
    // A worn dirt track from the start to the exit, wandering a little.
    const track = [];
    const steps = 14;
    for (let index = 0; index <= steps; index += 1) {
      const t = index / steps;
      const x = stage.start.x + (stage.exit.x - stage.start.x) * t + Math.sin(t * 5.5 + 1) * 3.2 * Math.sin(t * Math.PI);
      const z = stage.start.z + (stage.exit.z - stage.start.z) * t;
      track.push(toPx(x, z));
    }
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const trackTones = night
      ? [[3.6, 'rgba(70,60,80,0.55)'], [2.6, 'rgba(96,84,104,0.8)'], [1.2, 'rgba(120,108,128,0.7)']]
      : [[3.6, 'rgba(160,118,66,0.55)'], [2.6, 'rgba(185,138,82,0.9)'], [1.2, 'rgba(201,156,98,0.8)']];
    for (const [widthM, color] of trackTones) {
      g.strokeStyle = color;
      g.lineWidth = widthM * scale;
      g.beginPath();
      g.moveTo(track[0][0], track[0][1]);
      for (let index = 1; index < track.length; index += 1) g.lineTo(track[index][0], track[index][1]);
      g.stroke();
    }
    // Fallen leaves in the autumn palette (muted at night).
    const leaves = Math.round(width * depth * 0.5);
    const leafColors = night ? ['#6a4a3a', '#5a5a6a', '#7a5a4a', '#4a5a5a'] : ['#d9622b', '#e8a33a', '#c2452d', '#f2c14e'];
    for (let index = 0; index < leaves; index += 1) {
      g.fillStyle = leafColors[Math.floor(random() * leafColors.length)];
      g.beginPath();
      g.ellipse(random() * canvas.width, random() * canvas.height, scale * 0.12, scale * 0.07, random() * 3, 0, Math.PI * 2);
      g.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { texture, canvas, scale };
}
