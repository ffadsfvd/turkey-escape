// Saves and loads progress through localStorage: the best score and stars for each stage, the
// running star total, which hats are unlocked and worn, and the sound settings. Everything degrades
// gracefully: a missing or broken save just starts a fresh run.
import { TURKEY_HATS } from '../characters/turkey-hats.js';

const KEY = 'unbasted.save.v2';

function emptySave() {
  return {
    best: {},
    stars: {},
    cleared: {},
    hat: 'none',
    plumage: 'classic',
    settings: { volume: 0.7, muted: false, difficulty: 'normal' },
  };
}

/** Reads the save, filling any missing field with a default. */
export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptySave();
    const parsed = JSON.parse(raw);
    return { ...emptySave(), ...parsed, settings: { ...emptySave().settings, ...(parsed.settings ?? {}) } };
  } catch {
    return emptySave();
  }
}

/** Writes the save; a storage error (private mode, full disk) is swallowed so play continues. */
export function writeSave(save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    /* ignore: progress just will not persist */
  }
}

/** The total stars earned across every stage. */
export function totalStars(save) {
  return Object.values(save.stars).reduce((sum, count) => sum + count, 0);
}

/** The hats unlocked at the current star total, newest first on the wardrobe. */
export function unlockedHats(save) {
  const have = totalStars(save);
  return TURKEY_HATS.filter((hat) => hat.stars <= have);
}

/**
 * Folds a finished run into the save: keeps the better score and star count for the stage, marks it
 * cleared when escaped, and returns whether this run set a new best.
 */
export function recordRun(save, stageId, score, stars, escaped) {
  const previousBest = save.best[stageId] ?? 0;
  const isBest = score > previousBest;
  if (isBest) save.best[stageId] = score;
  save.stars[stageId] = Math.max(save.stars[stageId] ?? 0, stars);
  if (escaped) save.cleared[stageId] = true;
  writeSave(save);
  return isBest;
}
