// Difficulty: Easy, Normal (the default) and Hard scale how hard every stage hunts, at load time, so
// the farm looks the same but plays tougher. Each level multiplies the farmer's chase, search and
// patrol speed, his sight range, his knife cadence and lunge reach, the hound's speed, and the
// dinner-clock speed-up, and switches on Gristle's memory of where he last saw the turkey hide.
// Normal is clearly tougher than the unscaled base the game shipped with; Easy is a gentle learner's
// pace; Hard is relentless. A stage's own base tuning still rises from the farmyard to the treeline,
// so stage one stays the gentle start on every level.

export const DIFFICULTIES = ['easy', 'normal', 'hard'];
export const DIFFICULTY_LABEL = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };

const TUNING = {
  easy: { chase: 0.93, search: 0.95, patrol: 1.0, sight: 0.9, throwCd: 1.35, hound: 0.92, lunge: 0.95, dinner: [1, 1.07, 1.16, 1.28], memory: false },
  normal: { chase: 1.04, search: 1.05, patrol: 1.03, sight: 1.04, throwCd: 0.95, hound: 1.03, lunge: 1.04, dinner: [1, 1.12, 1.25, 1.38], memory: true },
  hard: { chase: 1.13, search: 1.14, patrol: 1.08, sight: 1.18, throwCd: 0.64, hound: 1.11, lunge: 1.12, dinner: [1, 1.2, 1.38, 1.55], memory: true },
};

/** The current difficulty id from the save, defaulting to Normal. */
export function difficultyOf(save) {
  const id = save?.settings?.difficulty;
  return TUNING[id] ? id : 'normal';
}

/** The dinner-clock speed-up multipliers [calm, prep, rush, bell] for a difficulty. */
export function dinnerMul(difficulty) {
  return (TUNING[difficulty] ?? TUNING.normal).dinner;
}

/**
 * A difficulty-scaled shallow clone of a stage: the farmer and hound sub-configs are deep-copied and
 * scaled, so the shared stage definition is never mutated. Everything else (props, hazards, goals) is
 * passed through unchanged.
 */
export function scaleStage(stage, difficulty) {
  const t = TUNING[difficulty] ?? TUNING.normal;
  // The farmer and, where a stage has her, Hettie (a second human seeker) scale alike.
  const seeker = (spec) => (spec
    ? {
      ...spec,
      speeds: {
        patrol: spec.speeds.patrol * t.patrol,
        search: spec.speeds.search * t.search,
        chase: spec.speeds.chase * t.chase,
      },
      sight: { range: spec.sight.range * t.sight, halfAngle: spec.sight.halfAngle },
      throwCooldown: (spec.throwCooldown ?? 3.2) * t.throwCd,
      lungeReach: (spec.lungeReach ?? 2.4) * t.lunge,
    }
    : spec);
  const farmer = seeker(stage.farmer);
  const cook = seeker(stage.cook);
  const hound = stage.hound ? { ...stage.hound, speed: stage.hound.speed * t.hound } : stage.hound;
  return { ...stage, farmer, cook, hound, difficulty, remembers: t.memory };
}
