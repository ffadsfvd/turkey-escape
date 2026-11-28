// A small deterministic random generator (mulberry32), so a screenshot scene seeded by its URL
// lays out the same way every time and the game can scatter leaves and jitter without surprises.

/** A seeded generator: rng() gives a float in [0,1); the helpers draw from it. */
export function createRng(seed = 1) {
  let state = (seed >>> 0) || 1;
  const rng = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  rng.range = (lo, hi) => lo + (hi - lo) * rng();
  rng.int = (lo, hi) => Math.floor(rng.range(lo, hi + 1));
  rng.pick = (list) => list[Math.floor(rng() * list.length)];
  rng.chance = (probability) => rng() < probability;
  return rng;
}
