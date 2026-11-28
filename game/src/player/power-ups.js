// Timed power-ups Wattles can grab mid-run, the Phase-2 depth layer on top of the corn decoys. The
// Golden Corn gives a burst of speed with no stamina drain; the Feather Cloak hides the turkey from
// Gristle's eyes (and Biscuit's nose) for a few seconds. Each is a glowing pickup the stage places;
// this manager tracks which are active and how long is left. The game applies the effects (a speed
// multiplier, a stealth flag) and the HUD reads the active list straight from here.

/** The power-up catalogue: id, display name, HUD tag, colours, duration and the pickup look. */
export const POWERUPS = {
  dash: {
    id: 'dash',
    name: 'Golden Corn',
    tag: 'DASH',
    duration: 6,
    color: 0xffd23f,
    glow: 0xfff3b0,
    swatch: '#ffd23f',
    blurb: 'GOLDEN CORN — GO!',
    shape: 'cob',
  },
  cloak: {
    id: 'cloak',
    name: 'Feather Cloak',
    tag: 'CLOAK',
    duration: 5,
    color: 0x9a6ad0,
    glow: 0xd6bcff,
    swatch: '#b98cf0',
    blurb: 'CLOAK — VANISHED!',
    shape: 'feather',
  },
};

export function createPowerUps() {
  // id -> seconds remaining.
  const active = new Map();

  return {
    /** Starts (or refreshes) a power-up; returns its definition for the pickup feedback. */
    activate(id) {
      const def = POWERUPS[id];
      if (!def) return null;
      active.set(id, def.duration);
      return def;
    },
    update(dt) {
      for (const [id, left] of active) {
        const next = left - dt;
        if (next <= 0) active.delete(id);
        else active.set(id, next);
      }
    },
    has(id) { return active.has(id); },
    clear() { active.clear(); },
    /** Movement multiplier from the dash. */
    get speedScale() { return active.has('dash') ? 1.65 : 1; },
    /** The dash pins stamina so a sprint never runs dry mid-burst. */
    get holdsStamina() { return active.has('dash'); },
    /** The cloak keeps Gristle and Biscuit from seeing or smelling the turkey. */
    get cloaked() { return active.has('cloak'); },
    get any() { return active.size > 0; },
    /** The strongest active colour, for the ground aura under the turkey. */
    get auraColor() {
      if (active.has('dash')) return POWERUPS.dash.color;
      if (active.has('cloak')) return POWERUPS.cloak.color;
      return 0xffffff;
    },
    /** The active power-ups with their remaining fraction, for the HUD panel. */
    list() {
      return [...active.entries()].map(([id, left]) => ({
        def: POWERUPS[id],
        left,
        frac: Math.max(0, Math.min(1, left / POWERUPS[id].duration)),
      }));
    },
  };
}
