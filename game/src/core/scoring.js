// The run's score, streak and goals. It tracks the stage's stats (corn pecked, slips caused, knives
// dodged, times spotted and so on), ticks each goal's checklist entry live, banks points for close
// calls with a rising streak multiplier, and at the exit adds a time bonus and works out the star
// rating. The HUD reads all of this straight from here.
const CORN_POINTS = 60;

export function createScoring(stage) {
  const stats = { corn: 0, farmerSlips: 0, hiddenPasses: 0, spotted: 0, knivesDodged: 0, farmerSinged: 0, potsHopped: 0, hits: 0 };
  const goals = stage.goals.map((goal) => ({ ...goal, done: false, failed: false, awarded: false }));
  let goalPoints = 0;
  let closeCallPoints = 0;
  let closeCalls = 0;
  let streak = 0;
  let streakTimer = 0;
  let time = 0;
  let timeBonus = 0;
  let escaped = false;
  let beatDinner = false;

  function progressFor(goal) {
    if (goal.main) return escaped ? 1 : 0;
    if (goal.never) return goal.failed ? 0 : 1;
    return Math.min(1, (stats[goal.stat] ?? 0) / goal.target);
  }

  function refreshGoals() {
    for (const goal of goals) {
      if (goal.never) {
        goal.failed = (stats[goal.stat] ?? 0) > 0;
        goal.done = escaped && !goal.failed;
      } else if (goal.main) {
        goal.done = escaped;
      } else {
        goal.done = (stats[goal.stat] ?? 0) >= goal.target;
      }
      if (goal.done && !goal.awarded) {
        goal.awarded = true;
        goalPoints += goal.points;
      }
    }
  }

  return {
    stats,
    goals,
    get score() { return goalPoints + closeCallPoints + stats.corn * CORN_POINTS + timeBonus; },
    get streak() { return streak; },
    get closeCalls() { return closeCalls; },
    get time() { return time; },
    tick(dt) {
      time += dt;
      if (streakTimer > 0) { streakTimer -= dt; if (streakTimer <= 0) streak = 0; }
    },
    bump(stat, amount = 1) {
      stats[stat] = (stats[stat] ?? 0) + amount;
      refreshGoals();
    },
    pickCorn() {
      stats.corn += 1;
      refreshGoals();
    },
    /** Banks a close call and bumps the streak multiplier; returns the points earned. */
    closeCall(base, _label) {
      streak += 1;
      streakTimer = 4;
      closeCalls += 1;
      const earned = Math.round(base * (1 + 0.3 * (streak - 1)));
      closeCallPoints += earned;
      return earned;
    },
    breakStreak() {
      streak = 0;
      streakTimer = 0;
    },
    markEscaped() {
      escaped = true;
      beatDinner = time < stage.par;
      timeBonus = Math.max(0, Math.round((stage.par - time) * 12));
      refreshGoals();
    },
    progressFor,
    get beatDinner() { return beatDinner; },
    /** The dinner countdown: seconds left before the bell, and the total, for the HUD clock. */
    get dinnerTotal() { return stage.par; },
    get dinnerLeft() { return stage.par - time; },
    stars() {
      const score = this.score;
      let count = stage.stars.reduce((total, threshold) => total + (score >= threshold ? 1 : 0), 0);
      if (beatDinner) count = Math.min(3, count + 1);
      return count;
    },
    breakdown() {
      return [
        { label: 'Goals cleared', value: goalPoints },
        { label: 'Corn pecked', value: stats.corn * CORN_POINTS },
        { label: `Close calls (x${closeCalls})`, value: closeCallPoints },
        { label: beatDinner ? 'Beat the dinner bell' : 'Time bonus', value: timeBonus },
      ];
    },
  };
}
