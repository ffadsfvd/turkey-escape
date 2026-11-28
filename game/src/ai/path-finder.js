// Grid A* for the farmer and his hound: a 0.5 m walk grid baked from the collision map for a body
// that cannot jump (so fences and hay bales send them the long way round), 8-way moves without
// cutting corners, and string-pulled paths so they walk straight lines between turns.

const SQRT2 = Math.SQRT2;

/** A binary min-heap of cell indices keyed by their f-score. */
function createHeap() {
  const items = [];
  const keys = [];
  return {
    size: () => items.length,
    push(item, key) {
      let index = items.length;
      items.push(item);
      keys.push(key);
      while (index > 0) {
        const up = (index - 1) >> 1;
        if (keys[up] <= keys[index]) break;
        [items[up], items[index]] = [items[index], items[up]];
        [keys[up], keys[index]] = [keys[index], keys[up]];
        index = up;
      }
    },
    pop() {
      const top = items[0];
      const lastItem = items.pop();
      const lastKey = keys.pop();
      if (items.length > 0) {
        items[0] = lastItem;
        keys[0] = lastKey;
        let index = 0;
        for (;;) {
          const left = index * 2 + 1;
          const right = left + 1;
          let least = index;
          if (left < items.length && keys[left] < keys[least]) least = left;
          if (right < items.length && keys[right] < keys[least]) least = right;
          if (least === index) break;
          [items[least], items[index]] = [items[index], items[least]];
          [keys[least], keys[index]] = [keys[index], keys[least]];
          index = least;
        }
      }
      return top;
    },
  };
}

export function createPathFinder(collision, radius, cellSize = 0.5) {
  const { minX, maxX, minZ, maxZ } = collision.bounds;
  const cols = Math.ceil((maxX - minX) / cellSize);
  const rows = Math.ceil((maxZ - minZ) / cellSize);
  const walkable = new Uint8Array(cols * rows);
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const x = minX + (col + 0.5) * cellSize;
      const z = minZ + (row + 0.5) * cellSize;
      walkable[row * cols + col] = collision.blocked(x, z, radius, 0) ? 0 : 1;
    }
  }

  const gScore = new Float32Array(cols * rows);
  const parent = new Int32Array(cols * rows);
  const stamp = new Uint32Array(cols * rows);
  const closed = new Uint32Array(cols * rows);
  let search = 0;

  const cellOf = (x, z) => {
    const col = Math.max(0, Math.min(cols - 1, Math.floor((x - minX) / cellSize)));
    const row = Math.max(0, Math.min(rows - 1, Math.floor((z - minZ) / cellSize)));
    return row * cols + col;
  };
  const centre = (index) => ({ x: minX + ((index % cols) + 0.5) * cellSize, z: minZ + (Math.floor(index / cols) + 0.5) * cellSize });

  /** The walkable cell nearest to (x, z), searching outward ring by ring. */
  function nearestWalkable(index) {
    if (walkable[index]) return index;
    const col = index % cols;
    const row = Math.floor(index / cols);
    for (let ring = 1; ring < 12; ring += 1) {
      for (let dr = -ring; dr <= ring; dr += 1) {
        for (let dc = -ring; dc <= ring; dc += 1) {
          if (Math.abs(dr) !== ring && Math.abs(dc) !== ring) continue;
          const r = row + dr;
          const c = col + dc;
          if (r < 0 || c < 0 || r >= rows || c >= cols) continue;
          if (walkable[r * cols + c]) return r * cols + c;
        }
      }
    }
    return -1;
  }

  /** Whether a straight walk between two cells crosses only walkable cells. */
  function clearLine(a, b) {
    const ax = a % cols;
    const az = Math.floor(a / cols);
    const bx = b % cols;
    const bz = Math.floor(b / cols);
    const steps = Math.max(Math.abs(bx - ax), Math.abs(bz - az)) * 2;
    for (let step = 0; step <= steps; step += 1) {
      const t = steps === 0 ? 0 : step / steps;
      const x = ax + (bx - ax) * t;
      const z = az + (bz - az) * t;
      for (const [ox, oz] of [[0.3, 0.3], [-0.3, 0.3], [0.3, -0.3], [-0.3, -0.3]]) {
        const c = Math.round(x + ox);
        const r = Math.round(z + oz);
        if (c < 0 || r < 0 || c >= cols || r >= rows || !walkable[r * cols + c]) return false;
      }
    }
    return true;
  }

  /**
   * A path of waypoints {x, z} from (fromX, fromZ) to the walkable point nearest (toX, toZ); an
   * empty list when there is no way.
   */
  function findPath(fromX, fromZ, toX, toZ, maxNodes = 6000) {
    const start = nearestWalkable(cellOf(fromX, fromZ));
    const goal = nearestWalkable(cellOf(toX, toZ));
    if (start < 0 || goal < 0) return [];
    if (start === goal) return [centre(goal)];
    search += 1;
    const gx = goal % cols;
    const gz = Math.floor(goal / cols);
    const heuristic = (index) => {
      const dx = Math.abs((index % cols) - gx);
      const dz = Math.abs(Math.floor(index / cols) - gz);
      return dx + dz + (SQRT2 - 2) * Math.min(dx, dz);
    };
    const open = createHeap();
    open.push(start, heuristic(start));
    stamp[start] = search;
    gScore[start] = 0;
    parent[start] = -1;
    let expanded = 0;
    let found = false;
    let bestIndex = start;
    let bestH = heuristic(start);
    while (open.size() > 0 && expanded < maxNodes) {
      const current = open.pop();
      if (current === goal) {
        found = true;
        break;
      }
      if (closed[current] === search) continue;
      closed[current] = search;
      expanded += 1;
      const h = heuristic(current);
      if (h < bestH) {
        bestH = h;
        bestIndex = current;
      }
      const col = current % cols;
      const row = Math.floor(current / cols);
      for (let dz = -1; dz <= 1; dz += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (dx === 0 && dz === 0) continue;
          const c = col + dx;
          const r = row + dz;
          if (c < 0 || r < 0 || c >= cols || r >= rows) continue;
          const next = r * cols + c;
          if (!walkable[next]) continue;
          if (dx !== 0 && dz !== 0 && (!walkable[row * cols + c] || !walkable[r * cols + col])) continue;
          const cost = gScore[current] + (dx !== 0 && dz !== 0 ? SQRT2 : 1);
          if (stamp[next] !== search || cost < gScore[next]) {
            stamp[next] = search;
            gScore[next] = cost;
            parent[next] = current;
            open.push(next, cost + heuristic(next));
          }
        }
      }
    }
    const end = found ? goal : bestIndex;
    const cells = [];
    for (let index = end; index !== -1; index = parent[index]) {
      cells.push(index);
      if (cells.length > 4000) break;
    }
    cells.reverse();
    // String pulling: keep only the cells where the straight line breaks.
    const pulled = [];
    let anchor = 0;
    for (let index = 2; index < cells.length; index += 1) {
      if (!clearLine(cells[anchor], cells[index])) {
        pulled.push(cells[index - 1]);
        anchor = index - 1;
      }
    }
    pulled.push(cells[cells.length - 1]);
    const points = pulled.map(centre);
    if (found) points[points.length - 1] = { x: toX, z: toZ };
    return points;
  }

  /** Whether the farmer could stand at (x, z). */
  function isWalkable(x, z) {
    return walkable[cellOf(x, z)] === 1;
  }

  return { findPath, isWalkable };
}
