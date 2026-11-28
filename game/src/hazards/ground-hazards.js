// The hazards on the floor: mud puddles that slow the turkey to a slog and send the farmer skidding
// onto his back, butter slicks in the kitchen that do the same, and rakes lying tines-up that swing
// their handle into whoever treads on them. Each frame the game samples these against the turkey and
// farmer and reacts to the events they return (a slip lets the turkey dash past; a bonk costs a life).
import { buildMud, buildRake, buildSlick } from '../world/farm-props.js';

export function createGroundHazards(stage, parent, collision) {
  const hazards = stage.hazards ?? [];
  const slows = [];
  for (const hazard of hazards) {
    if (hazard.type === 'mud') { buildMud(hazard, parent); slows.push({ ...hazard, slick: false }); }
    if (hazard.type === 'slick') {
      buildSlick({ x: hazard.x, z: hazard.z, r: hazard.r }, parent);
      slows.push({ ...hazard, slick: true });
    }
  }
  const rakes = hazards.filter((hazard) => hazard.type === 'rake').map((hazard) => ({
    zone: hazard,
    handle: buildRake(hazard, parent),
    ready: true,
    rearm: 0,
    swing: 0,
  }));

  let farmerWasOut = true;
  let slipCooldown = 0;

  /** The speed multiplier for the turkey standing at (x, z): mud is thick, slicks are normal. */
  function turkeySpeedScale(x, z) {
    for (const zone of slows) {
      if (!zone.slick && Math.hypot(x - zone.x, z - zone.z) < zone.r) return 0.55;
    }
    return 1;
  }

  function update(dt, time, world) {
    const events = { farmerSlipped: false, turkeyBonk: null };
    if (slipCooldown > 0) slipCooldown -= dt;

    // Farmer slips when he strides into mud or butter.
    const farmer = world.farmer;
    let farmerIn = false;
    for (const zone of slows) {
      if (Math.hypot(farmer.x - zone.x, farmer.z - zone.z) < zone.r) { farmerIn = true; break; }
    }
    if (farmerIn && farmerWasOut && world.farmerSpeed > 2.5 && slipCooldown <= 0) {
      events.farmerSlipped = true;
      slipCooldown = 3.5;
    }
    farmerWasOut = !farmerIn;

    // Rakes: animate the swing and bonk the turkey that steps on one.
    const turkey = world.turkey;
    for (const rake of rakes) {
      if (rake.swing > 0) {
        rake.swing = Math.max(0, rake.swing - dt * 3);
        rake.handle.rotation.x = -rake.swing * 2.4;
      }
      if (!rake.ready) {
        rake.rearm -= dt;
        if (rake.rearm <= 0) rake.ready = true;
        continue;
      }
      if (Math.hypot(turkey.x - rake.zone.x, turkey.z - rake.zone.z) < 0.7 && turkey.feet < 0.4 && !turkey.invulnerable) {
        rake.ready = false;
        rake.rearm = 4;
        rake.swing = 1;
        const dirX = turkey.x - rake.zone.x;
        const dirZ = turkey.z - rake.zone.z;
        const len = Math.hypot(dirX, dirZ) || 1;
        events.turkeyBonk = { knockX: (dirX / len) * 3.5, knockZ: (dirZ / len) * 3.5 };
      }
    }
    return events;
  }

  return { update, turkeySpeedScale };
}
