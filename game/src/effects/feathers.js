// Comic-beat particles drawn in code: a burst of feathers in the turkey's autumn colours when it is
// hit, caught or flaps hard, and little dust puffs when the farmer slips or the turkey lands. A fixed
// pool of textured sprites is reused, so a burst never allocates mid-run.
import * as THREE from 'three';
import { PALETTE } from '../world/toon-kit.js';

function featherTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const g = canvas.getContext('2d');
  g.translate(32, 32);
  g.fillStyle = '#ffffff';
  g.strokeStyle = 'rgba(40,24,18,0.9)';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(0, -26);
  g.quadraticCurveTo(16, 0, 0, 26);
  g.quadraticCurveTo(-16, 0, 0, -26);
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(0, -22);
  g.lineTo(0, 22);
  g.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function puffTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const g = canvas.getContext('2d');
  const gradient = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  gradient.addColorStop(0, 'rgba(255,255,255,0.9)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gradient;
  g.beginPath();
  g.arc(32, 32, 30, 0, Math.PI * 2);
  g.fill();
  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

const FEATHER_COLORS = [PALETTE.tailBand2, PALETTE.tailBand1, PALETTE.turkeyBreast, PALETTE.tailTip, PALETTE.wattle];

export function createFeatherSystem(scene, poolSize = 72) {
  const featherMap = featherTexture();
  const puffMap = puffTexture();
  const pool = [];
  for (let index = 0; index < poolSize; index += 1) {
    const material = new THREE.SpriteMaterial({ map: featherMap, transparent: true, depthWrite: false, rotation: 0 });
    const sprite = new THREE.Sprite(material);
    sprite.visible = false;
    sprite.renderOrder = 15;
    scene.add(sprite);
    pool.push({ sprite, life: 0, maxLife: 1, velocity: new THREE.Vector3(), spin: 0, kind: 'feather' });
  }
  let cursor = 0;

  function take() {
    const particle = pool[cursor];
    cursor = (cursor + 1) % pool.length;
    return particle;
  }

  /**
   * A burst of `count` feathers from (x, y, z), thrown outward and up. `random` may be a seeded
   * generator, so a screenshot scene scatters the same feathers every time.
   */
  function burst(x, y, z, count = 10, speed = 3.2, random = Math.random) {
    for (let index = 0; index < count; index += 1) {
      const particle = take();
      const angle = random() * Math.PI * 2;
      const up = 1.5 + random() * speed;
      particle.kind = 'feather';
      particle.sprite.material.map = featherMap;
      particle.sprite.material.color.setHex(FEATHER_COLORS[Math.floor(random() * FEATHER_COLORS.length)]);
      particle.sprite.material.opacity = 1;
      particle.sprite.position.set(x, y, z);
      const outward = 1 + random() * speed;
      particle.velocity.set(Math.cos(angle) * outward, up, Math.sin(angle) * outward);
      particle.spin = (random() - 0.5) * 10;
      particle.life = 0;
      particle.maxLife = 1.1 + random() * 0.7;
      const scale = 0.28 + random() * 0.18;
      particle.sprite.scale.set(scale, scale, scale);
      particle.sprite.visible = true;
    }
  }

  /** A low dust puff, for slips and landings. */
  function puff(x, y, z, count = 6) {
    for (let index = 0; index < count; index += 1) {
      const particle = take();
      const angle = Math.random() * Math.PI * 2;
      particle.kind = 'puff';
      particle.sprite.material.map = puffMap;
      particle.sprite.material.color.setHex(0xd8c7a0);
      particle.sprite.material.opacity = 0.8;
      particle.sprite.position.set(x, y + 0.1, z);
      const outward = 0.6 + Math.random() * 1.6;
      particle.velocity.set(Math.cos(angle) * outward, 0.4 + Math.random() * 0.6, Math.sin(angle) * outward);
      particle.spin = 0;
      particle.life = 0;
      particle.maxLife = 0.5 + Math.random() * 0.3;
      const scale = 0.5 + Math.random() * 0.5;
      particle.sprite.scale.set(scale, scale, scale);
      particle.sprite.visible = true;
    }
  }

  function update(dt) {
    for (const particle of pool) {
      if (!particle.sprite.visible) continue;
      particle.life += dt;
      const fraction = particle.life / particle.maxLife;
      if (fraction >= 1) { particle.sprite.visible = false; continue; }
      if (particle.kind === 'feather') {
        particle.velocity.y -= 5.5 * dt;
        particle.velocity.x *= 0.98;
        particle.velocity.z *= 0.98;
        particle.sprite.material.rotation += particle.spin * dt;
        particle.sprite.material.opacity = 1 - fraction * fraction;
      } else {
        particle.velocity.multiplyScalar(0.92);
        particle.sprite.material.opacity = 0.8 * (1 - fraction);
        const grow = 1 + fraction;
        particle.sprite.scale.setScalar(0.5 * grow);
      }
      particle.sprite.position.addScaledVector(particle.velocity, dt);
      if (particle.sprite.position.y < 0.05) {
        particle.sprite.position.y = 0.05;
        particle.velocity.y *= -0.3;
        particle.velocity.x *= 0.6;
        particle.velocity.z *= 0.6;
      }
    }
  }

  /** Hides every particle at once (a fresh stage, or recomposing a screenshot scene). */
  function clear() {
    for (const particle of pool) particle.sprite.visible = false;
  }

  return { burst, puff, update, clear };
}
