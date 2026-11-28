// The stage's solid shapes on the ground plane (x, z): circles and axis-aligned boxes, each with a
// height. A body clears a shape when its feet are above that height, which is how the turkey flaps
// over fences and hay bales that stop the farmer. Shapes marked `sight` also block line of sight.

export function createCollisionMap(bounds) {
  const shapes = [];
  const cell = 4;
  const buckets = new Map();

  function bucketKeys(minX, minZ, maxX, maxZ, visit) {
    const x0 = Math.floor(minX / cell);
    const x1 = Math.floor(maxX / cell);
    const z0 = Math.floor(minZ / cell);
    const z1 = Math.floor(maxZ / cell);
    for (let x = x0; x <= x1; x += 1) for (let z = z0; z <= z1; z += 1) visit(`${x},${z}`);
  }

  function insert(shape) {
    shapes.push(shape);
    const r = shape.kind === 'circle' ? shape.r : 0;
    const hw = shape.kind === 'box' ? shape.hw : r;
    const hd = shape.kind === 'box' ? shape.hd : r;
    bucketKeys(shape.x - hw, shape.z - hd, shape.x + hw, shape.z + hd, (key) => {
      let list = buckets.get(key);
      if (!list) buckets.set(key, (list = []));
      list.push(shape);
    });
    return shape;
  }

  /** A round solid (tree trunk, haystack, well). */
  function addCircle(x, z, r, h, options = {}) {
    return insert({ kind: 'circle', x, z, r, h, sight: options.sight ?? h > 1.2, tag: options.tag ?? 'solid' });
  }

  /** A box solid, centred at (x, z), `w` wide on x and `d` deep on z. */
  function addBox(x, z, w, d, h, options = {}) {
    return insert({ kind: 'box', x, z, hw: w / 2, hd: d / 2, h, sight: options.sight ?? h > 1.2, tag: options.tag ?? 'solid' });
  }

  const nearby = [];
  function query(x, z, radius) {
    nearby.length = 0;
    const seen = new Set();
    bucketKeys(x - radius, z - radius, x + radius, z + radius, (key) => {
      const list = buckets.get(key);
      if (!list) return;
      for (const shape of list) {
        if (!seen.has(shape)) {
          seen.add(shape);
          nearby.push(shape);
        }
      }
    });
    return nearby;
  }

  /**
   * Pushes a round body at `body.x, body.z` out of every shape taller than its feet, and inside the
   * stage bounds. Returns true when it touched something.
   */
  function resolve(body, radius, feet = 0) {
    let touched = false;
    for (let pass = 0; pass < 2; pass += 1) {
      const list = query(body.x, body.z, radius + 0.5);
      for (const shape of list) {
        if (shape.h <= feet + 0.02) continue;
        if (shape.kind === 'circle') {
          const dx = body.x - shape.x;
          const dz = body.z - shape.z;
          const reach = radius + shape.r;
          const distSq = dx * dx + dz * dz;
          if (distSq < reach * reach) {
            const dist = Math.sqrt(distSq) || 0.0001;
            const push = reach - dist;
            body.x += (dx / dist) * push;
            body.z += (dz / dist) * push;
            touched = true;
          }
        } else {
          const cx = Math.max(shape.x - shape.hw, Math.min(shape.x + shape.hw, body.x));
          const cz = Math.max(shape.z - shape.hd, Math.min(shape.z + shape.hd, body.z));
          const dx = body.x - cx;
          const dz = body.z - cz;
          const distSq = dx * dx + dz * dz;
          if (distSq < radius * radius) {
            if (distSq > 1e-8) {
              const dist = Math.sqrt(distSq);
              const push = radius - dist;
              body.x += (dx / dist) * push;
              body.z += (dz / dist) * push;
            } else {
              // Centre inside the box: leave by the nearest face.
              const left = body.x - (shape.x - shape.hw);
              const right = shape.x + shape.hw - body.x;
              const top = body.z - (shape.z - shape.hd);
              const bottom = shape.z + shape.hd - body.z;
              const least = Math.min(left, right, top, bottom);
              if (least === left) body.x = shape.x - shape.hw - radius;
              else if (least === right) body.x = shape.x + shape.hw + radius;
              else if (least === top) body.z = shape.z - shape.hd - radius;
              else body.z = shape.z + shape.hd + radius;
            }
            touched = true;
          }
        }
      }
    }
    const minX = bounds.minX + radius;
    const maxX = bounds.maxX - radius;
    const minZ = bounds.minZ + radius;
    const maxZ = bounds.maxZ - radius;
    if (body.x < minX || body.x > maxX || body.z < minZ || body.z > maxZ) touched = true;
    body.x = Math.max(minX, Math.min(maxX, body.x));
    body.z = Math.max(minZ, Math.min(maxZ, body.z));
    return touched;
  }

  /** Whether a round body of `radius` standing at (x, z) with its feet at `feet` overlaps a shape. */
  function blocked(x, z, radius, feet = 0) {
    if (x < bounds.minX + radius || x > bounds.maxX - radius || z < bounds.minZ + radius || z > bounds.maxZ - radius) return true;
    const list = query(x, z, radius + 0.5);
    for (const shape of list) {
      if (shape.h <= feet + 0.02) continue;
      if (shape.kind === 'circle') {
        const dx = x - shape.x;
        const dz = z - shape.z;
        const reach = radius + shape.r;
        if (dx * dx + dz * dz < reach * reach) return true;
      } else {
        const cx = Math.max(shape.x - shape.hw, Math.min(shape.x + shape.hw, x));
        const cz = Math.max(shape.z - shape.hd, Math.min(shape.z + shape.hd, z));
        const dx = x - cx;
        const dz = z - cz;
        if (dx * dx + dz * dz < radius * radius) return true;
      }
    }
    return false;
  }

  /** Distance along a ray to the first sight-blocking shape, at most `max`. */
  function rayDistance(x, z, dirX, dirZ, max) {
    let best = max;
    const list = query(x + (dirX * max) / 2, z + (dirZ * max) / 2, max / 2 + 1);
    for (const shape of list) {
      if (!shape.sight) continue;
      const hit = shape.kind === 'circle' ? rayCircle(x, z, dirX, dirZ, shape) : rayBox(x, z, dirX, dirZ, shape);
      if (hit !== null && hit < best) best = hit;
    }
    return best;
  }

  /** Whether a sight-blocking shape stands between two points. */
  function sightBlocked(x1, z1, x2, z2) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const length = Math.hypot(dx, dz);
    if (length < 0.001) return false;
    return rayDistance(x1, z1, dx / length, dz / length, length) < length - 0.05;
  }

  /** The shapes tagged `tag` (hiding spots, ovens, counters), for systems that need them. */
  function tagged(tag) {
    return shapes.filter((shape) => shape.tag === tag);
  }

  return { bounds, shapes, addCircle, addBox, resolve, blocked, rayDistance, sightBlocked, tagged };
}

function rayCircle(x, z, dirX, dirZ, shape) {
  const ox = x - shape.x;
  const oz = z - shape.z;
  const b = ox * dirX + oz * dirZ;
  const c = ox * ox + oz * oz - shape.r * shape.r;
  if (c < 0) return 0;
  const disc = b * b - c;
  if (disc < 0) return null;
  const t = -b - Math.sqrt(disc);
  return t >= 0 ? t : null;
}

function rayBox(x, z, dirX, dirZ, shape) {
  let tMin = -Infinity;
  let tMax = Infinity;
  const axes = [
    [x, dirX, shape.x - shape.hw, shape.x + shape.hw],
    [z, dirZ, shape.z - shape.hd, shape.z + shape.hd],
  ];
  for (const [origin, dir, lo, hi] of axes) {
    if (Math.abs(dir) < 1e-9) {
      if (origin < lo || origin > hi) return null;
    } else {
      let t1 = (lo - origin) / dir;
      let t2 = (hi - origin) / dir;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return null;
    }
  }
  if (tMax < 0) return null;
  return Math.max(0, tMin);
}
