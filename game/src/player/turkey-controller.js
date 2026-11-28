// Wattles' movement and abilities, driven by held and tapped keys: run, sprint with a stamina bar,
// a flapping hop (plus one extra flap in the air) that clears low fences and bales, a quick dodge
// roll with brief invulnerability, hiding in haystacks and under tables, and throwing a corn cob as
// a decoy. It resolves against the stage collision, tracks how much noise it is making for the
// farmer's ears, and poses the turkey model every frame. The game reads the events it returns.
const RADIUS = 0.42;
const WALK = 4.7;
const SPRINT = 7.6;
const ACCEL = 42;
const JUMP_VELOCITY = 6.0;
const GRAVITY = 13;
const DODGE_TIME = 0.26;
const DODGE_SPEED = 11.5;
const DODGE_COOLDOWN = 0.8;

export function createTurkeyController(stageData, model) {
  const { collision, hidingSpots } = stageData;
  const state = {
    x: 0, z: 0, facing: Math.PI,
    vx: 0, vz: 0, feet: 0, vy: 0,
    airborne: false, rising: false, flapsLeft: 0,
    sprinting: false, dodging: false, dodgeTime: 0, dodgeCooldown: 0,
    hidden: false, hideSpot: null,
    stunned: 0, celebrating: false, caught: false,
    stamina: 1, staminaDelay: 0,
    corn: 3, maxCorn: 5,
    panic: 0, speed: 0, noise: 0,
    spottedFlash: 0,
  };

  function reset(spawn) {
    state.x = spawn.x;
    state.z = spawn.z;
    state.facing = spawn.facing ?? Math.PI;
    state.vx = state.vz = state.vy = 0;
    state.feet = 0;
    state.airborne = state.rising = state.dodging = state.hidden = state.caught = state.celebrating = false;
    state.hideSpot = null;
    state.stunned = 0;
    state.dodgeTime = 0;
    state.dodgeCooldown = 0;
    state.stamina = 1;
    state.corn = 3;
    state.panic = 0;
    state.noise = 0;
  }

  function nearestSpot() {
    let best = null;
    let bestDist = Infinity;
    for (const spot of hidingSpots) {
      const d = Math.hypot(spot.x - state.x, spot.z - state.z);
      if (d < spot.r + 0.9 && d < bestDist) { bestDist = d; best = spot; }
    }
    return best;
  }

  function stun(seconds, knockX = 0, knockZ = 0) {
    if (state.stunned > 0) return;
    state.stunned = seconds;
    state.hidden = false;
    state.hideSpot = null;
    state.vx = knockX;
    state.vz = knockZ;
    state.airborne = false;
    state.feet = 0;
  }

  function addCorn(amount = 1) {
    state.corn = Math.min(state.maxCorn, state.corn + amount);
  }

  /** Throws a corn cob toward a ground point (mouse aim), clamped to throw range; null if it cannot. */
  function throwCornAt(targetX, targetZ) {
    if (state.corn <= 0 || state.airborne || state.hidden || state.stunned > 0 || state.caught || state.celebrating) return null;
    state.corn -= 1;
    const dx = targetX - state.x;
    const dz = targetZ - state.z;
    const d = Math.hypot(dx, dz) || 1;
    const dist = Math.max(2, Math.min(8, d));
    state.facing = Math.atan2(dx, dz);
    return { x: state.x + (dx / d) * dist, z: state.z + (dz / d) * dist };
  }

  function update(dt, input, world) {
    const events = { footstep: false, jumped: false, landed: false, dodged: false, hid: false, unhid: false, threwCorn: null };
    const time = world.time;
    const allowInput = world.allowInput !== false && !state.caught;

    if (state.dodgeCooldown > 0) state.dodgeCooldown -= dt;
    if (state.staminaDelay > 0) state.staminaDelay -= dt;

    if (state.caught) {
      model.update(dt, { speed: 0, time, caught: true, panic: 1 });
      return events;
    }

    if (state.celebrating) {
      model.update(dt, { speed: 0, time, celebrating: true });
      return events;
    }

    if (state.stunned > 0) {
      state.stunned -= dt;
      state.x += state.vx * dt;
      state.z += state.vz * dt;
      state.vx *= 0.86;
      state.vz *= 0.86;
      collision.resolve(state, RADIUS, 0);
      model.update(dt, { speed: 0, time, stunned: true, panic: 1 });
      state.speed = 0;
      return events;
    }

    const axis = allowInput ? input.moveAxis() : { x: 0, z: 0 };
    const moving = axis.x !== 0 || axis.z !== 0;
    let length = Math.hypot(axis.x, axis.z) || 1;
    const dirX = axis.x / length;
    const dirZ = axis.z / length;

    // Hiding: toggle with E near a spot; any movement key breaks cover.
    if (allowInput && input.pressed('KeyE')) {
      if (state.hidden) {
        state.hidden = false;
        state.hideSpot = null;
        events.unhid = true;
      } else {
        const spot = nearestSpot();
        if (spot) {
          state.hidden = true;
          state.hideSpot = spot;
          state.x = spot.x;
          state.z = spot.z;
          state.vx = state.vz = 0;
          events.hid = true;
        }
      }
    }
    if (state.hidden && moving) {
      state.hidden = false;
      state.hideSpot = null;
      events.unhid = true;
    }
    if (world.revealHide && state.hidden) {
      state.hidden = false;
      state.hideSpot = null;
      events.unhid = true;
    }

    if (state.hidden) {
      state.speed = 0;
      state.noise = 0;
      state.sprinting = false;
      state.stamina = Math.min(1, state.stamina + dt * 0.3);
      model.update(dt, { speed: 0, time, hidden: true });
      return events;
    }

    // Throw a corn decoy forward.
    if (allowInput && input.pressed('KeyQ') && state.corn > 0 && !state.airborne) {
      state.corn -= 1;
      const throwX = state.x + Math.sin(state.facing) * 6.5;
      const throwZ = state.z + Math.cos(state.facing) * 6.5;
      events.threwCorn = { x: throwX, z: throwZ };
    }

    // Dodge roll (J, or C beside WASD so a mouse hand never has to leave the mouse).
    if (allowInput && (input.pressed('KeyJ') || input.pressed('KeyC')) && state.dodgeCooldown <= 0 && state.stamina > 0.2 && !state.airborne) {
      state.dodging = true;
      state.dodgeTime = DODGE_TIME;
      state.dodgeCooldown = DODGE_COOLDOWN;
      state.stamina = Math.max(0, state.stamina - 0.25);
      state.staminaDelay = 0.5;
      const dx = moving ? dirX : Math.sin(state.facing);
      const dz = moving ? dirZ : Math.cos(state.facing);
      state.vx = dx * DODGE_SPEED;
      state.vz = dz * DODGE_SPEED;
      events.dodged = true;
    }

    // Flap / jump, with one extra mid-air flap.
    if (allowInput && input.pressed('Space')) {
      if (!state.airborne) {
        state.airborne = true;
        state.rising = true;
        state.vy = JUMP_VELOCITY;
        state.flapsLeft = 1;
        events.jumped = true;
      } else if (state.flapsLeft > 0 && state.vy < 1.5) {
        state.vy = JUMP_VELOCITY * 0.78;
        state.flapsLeft -= 1;
        events.jumped = true;
      }
    }

    if (state.dodging) {
      state.dodgeTime -= dt;
      if (state.dodgeTime <= 0) state.dodging = false;
      state.vx *= 0.9;
      state.vz *= 0.9;
    } else {
      // Normal acceleration toward the input direction.
      state.sprinting = allowInput && input.sprintHeld() && moving && state.stamina > 0.02;
      const targetSpeed = moving ? (state.sprinting ? SPRINT : WALK) * (world.speedScale ?? 1) : 0;
      const targetVx = dirX * targetSpeed;
      const targetVz = dirZ * targetSpeed;
      const ease = Math.min(1, dt * ACCEL / Math.max(4, targetSpeed || WALK));
      state.vx += (targetVx - state.vx) * ease;
      state.vz += (targetVz - state.vz) * ease;
      if (!moving) { state.vx *= 0.8; state.vz *= 0.8; }
    }

    if (state.sprinting) {
      state.stamina = Math.max(0, state.stamina - dt * 0.3);
      state.staminaDelay = 0.4;
    } else if (state.staminaDelay <= 0) {
      state.stamina = Math.min(1, state.stamina + dt * 0.34);
    }

    // Vertical flap arc.
    if (state.airborne) {
      state.vy -= GRAVITY * dt;
      state.feet += state.vy * dt;
      state.rising = state.vy > 0;
      if (state.feet <= 0) {
        state.feet = 0;
        state.airborne = false;
        state.rising = false;
        state.vy = 0;
        events.landed = true;
      }
    }

    state.x += state.vx * dt;
    state.z += state.vz * dt;
    collision.resolve(state, RADIUS, state.feet);

    // Safety unstick: if a move key is held but the turkey covers almost no ground for 2 s (wedged in
    // geometry), hop it to the nearest free spot so it can never be trapped (P1).
    if (moving && !state.airborne && !state.dodging && !state.hidden) {
      const progressed = Math.hypot(state.x - (state._lastX ?? state.x), state.z - (state._lastZ ?? state.z));
      state._stuckTimer = progressed < 0.035 ? (state._stuckTimer ?? 0) + dt : 0;
      if (state._stuckTimer > 2) {
        const free = collision.findFree(state.x, state.z, RADIUS, 0);
        if (free) { state.x = free.x; state.z = free.z; state.vx = 0; state.vz = 0; }
        state._stuckTimer = 0;
      }
    } else {
      state._stuckTimer = 0;
    }
    state._lastX = state.x;
    state._lastZ = state.z;

    if (moving && !state.airborne) {
      state.facing = Math.atan2(dirX, dirZ);
    } else if ((state.vx || state.vz) && state.dodging) {
      state.facing = Math.atan2(state.vx, state.vz);
    }

    state.speed = Math.hypot(state.vx, state.vz);
    // Noise the farmer can hear: running is loud, sprinting louder, standing silent.
    const moveNoise = state.speed / SPRINT;
    state.noise = state.airborne ? moveNoise * 0.4 : (state.sprinting ? 1 : moveNoise * 0.6);

    // Footstep cadence.
    if (!state.airborne && state.speed > 1.5) {
      state._stepPhase = (state._stepPhase ?? 0) + dt * state.speed;
      if (state._stepPhase > 2.6) { state._stepPhase = 0; events.footstep = true; }
    }

    // Panic eases toward whatever the game asks for (farmer near / spotted).
    state.panic += ((world.panicTarget ?? 0) - state.panic) * Math.min(1, dt * 4);
    if (state.spottedFlash > 0) state.spottedFlash -= dt;

    // Where to glance: the signed bearing to the threat (the farmer), relative to facing.
    let lookYaw = 0;
    if (world.threat) {
      let r = Math.atan2(world.threat.x - state.x, world.threat.z - state.z) - state.facing;
      while (r > Math.PI) r -= Math.PI * 2;
      while (r < -Math.PI) r += Math.PI * 2;
      lookYaw = Math.max(-1.1, Math.min(1.1, r)) * Math.max(0.35, state.panic);
    }

    model.update(dt, {
      speed: state.speed,
      time,
      sprinting: state.sprinting,
      airborne: state.airborne,
      rising: state.rising,
      panic: state.panic,
      dodging: state.dodging,
      stunned: false,
      hidden: false,
      lookYaw,
    });

    return events;
  }

  return {
    state,
    reset,
    update,
    stun,
    addCorn,
    throwCornAt,
    celebrate() { state.celebrating = true; },
    setCaught() { state.caught = true; },
    get position() { return { x: state.x, z: state.z }; },
  };
}
