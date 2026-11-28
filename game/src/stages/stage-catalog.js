// The run's stages in order, from the farmyard to the kitchen, each harder than the last: the
// farmer sees further, runs faster and starts throwing the carving knife; the hound joins in;
// hazards grow from mud and rakes to ovens and rolling pots.
import { FARMYARD_STAGE } from './farmyard.js';
import { CORNFIELD_STAGE } from './cornfield.js';
import { FARMHOUSE_STAGE } from './farmhouse.js';
import { KITCHEN_STAGE } from './kitchen.js';
import { TREELINE_STAGE } from './treeline.js';

export const STAGES = [FARMYARD_STAGE, CORNFIELD_STAGE, FARMHOUSE_STAGE, KITCHEN_STAGE, TREELINE_STAGE];

/** The stage at `index` (0-based), clamped to the list. */
export function stageAt(index) {
  return STAGES[Math.max(0, Math.min(STAGES.length - 1, index))];
}

/** The 0-based index of the stage with this id, or -1. */
export function stageIndexOf(id) {
  return STAGES.findIndex((stage) => stage.id === id);
}

/** Counts shown on the title screen, worked out from the stage data itself. */
export function catalogFacts() {
  let goals = 0;
  let hidingSpots = 0;
  const hazardKinds = new Set();
  const powerupKinds = new Set();
  for (const stage of STAGES) {
    goals += stage.goals.length;
    for (const prop of stage.props) if (['haystack', 'pumpkins', 'table', 'sacks', 'cornpatch', 'corn'].includes(prop.type)) hidingSpots += 1;
    for (const hazard of stage.hazards) hazardKinds.add(hazard.type);
    for (const prop of stage.props) if (prop.type === 'oven') hazardKinds.add('oven');
    for (const spec of stage.powerups ?? []) powerupKinds.add(spec[2]);
  }
  return { stages: STAGES.length, goals, hidingSpots, hazardKinds: hazardKinds.size + 1, powerups: powerupKinds.size, wife: STAGES.some((stage) => Boolean(stage.cook)) };
}
