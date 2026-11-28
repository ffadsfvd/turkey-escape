// Farmer Gristle's mind: a state machine the player can read and play against. He PATROLS a route,
// turns SUSPICIOUS at a noise ("?"), SEARCHES the last place he saw or heard the turkey and peers
// into hiding spots, CHASES on sight ("!"), tries to CORNER the turkey against the exit, and lunges
// or throws the carving knife with a wind-up the player can dodge. Sight is a cone broken by walls;
// running makes noise he can hear; a thrown corn cob pulls him the wrong way. He drives his model's
// pose and owns the sight-cone marker drawn on the ground.
import * as THREE from 'three';
import { markerMaterial } from '../world/toon-kit.js';

const STATE_LABEL = {
  PATROL: 'PATROL',
  SUSPICIOUS: 'SUSPICIOUS',
  SEARCH: 'SEARCHING',
  CHASE: 'CHASING',
  CORNER: 'CORNERING',
  STUNNED: 'DAZED',
  CAUGHT: 'GOTCHA',
};

function buildSightCone(range, halfAngle) {
  const segments = 24;
  const positions = [0, 0.05, 0];
  for (let index = 0; index <= segments; index += 1) {
    const angle = -halfAngle + (2 * halfAngle * index) / segments;
    positions.push(Math.sin(angle) * range, 0.05, Math.cos(angle) * range);
  }
  const indices = [];
  for (let index = 1; index <= segments; index += 1) indices.push(0, index, index + 1);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  const material = markerMaterial(0xffe08a, 0.16);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = 2;
  return mesh;
}

export function createFarmerBrain(stage, collision, pathFinder, model, hidingSpots) {
  const config = stage.farmer;
  const remembers = stage.remembers ?? false;
  const cone = buildSightCone(config.sight.range, config.sight.halfAngle);
  const root = new THREE.Group();
  root.add(cone);

  const brain = {
    x: config.x, z: config.z, facing: config.facing ?? 0,
    state: 'PATROL', mood: 'calm',
    detection: 0, distance: 99, speed: 0,
    sightCone: root,
    action: 'walk', armed: true, fork: false, speedMul: 1,
  };

  let vx = 0;
  let vz = 0;
  let patrolIndex = 0;
  let lastKnown = null;
  let lostTimer = 0;
  let stateTimer = 0;
  let lookYaw = 0;
  let path = [];
  let pathIndex = 0;
  let repathTimer = 0;
  let pathGoalX = 0;
  let pathGoalZ = 0;
  let throwCooldown = 1.5;
  let lungeCooldown = 0;
  let attackTimer = 0;
  let attackKind = null; // 'windup' | 'lunge' | 'throw'
  let stunTimer = 0;
  let stunKind = null;
  let caught = false;
  let celebrating = false;
  let checkedSpot = null;
  let announced = false;
  let prevHidden = false;

  function reset() {
    brain.x = config.x;
    brain.z = config.z;
    brain.facing = config.facing ?? 0;
    brain.state = 'PATROL';
    brain.mood = 'calm';
    brain.detection = 0;
    vx = vz = 0;
    patrolIndex = 0;
    lastKnown = null;
    lostTimer = 0;
    stateTimer = 0;
    path = [];
    pathIndex = 0;
    repathTimer = 0;
    throwCooldown = 1.5;
    lungeCooldown = 0;
    attackTimer = 0;
    attackKind = null;
    stunTimer = 0;
    stunKind = null;
    caught = false;
    prevHidden = false;
    celebrating = false;
    checkedSpot = null;
    announced = false;
  }

  function forwardDot(tx, tz, dist) {
    const fx = Math.sin(brain.facing);
    const fz = Math.cos(brain.facing);
    return (fx * (tx - brain.x) + fz * (tz - brain.z)) / (dist || 1);
  }

  function canSee(turkey) {
    if (turkey.hidden) return false;
    const dx = turkey.x - brain.x;
    const dz = turkey.z - brain.z;
    const dist = Math.hypot(dx, dz);
    if (dist > config.sight.range) return false;
    const dot = (Math.sin(brain.facing) * dx + Math.cos(brain.facing) * dz) / (dist || 1);
    const angle = Math.acos(Math.max(-1, Math.min(1, dot)));
    if (angle > config.sight.halfAngle && dist > 2.6) return false;
    if (collision.sightBlocked(brain.x, brain.z, turkey.x, turkey.z)) return false;
    return true;
  }

  function repath(gx, gz) {
    path = pathFinder.findPath(brain.x, brain.z, gx, gz);
    pathIndex = 0;
    pathGoalX = gx;
    pathGoalZ = gz;
    repathTimer = brain.state === 'CHASE' || brain.state === 'CORNER' ? 0.22 : 0.5;
  }

  function moveToward(gx, gz, speed, dt) {
    repathTimer -= dt;
    if (repathTimer <= 0 || Math.hypot(gx - pathGoalX, gz - pathGoalZ) > 1.4) repath(gx, gz);
    if (!path.length) { vx = vz = 0; return Math.hypot(gx - brain.x, gz - brain.z); }
    let target = path[pathIndex];
    while (target && Math.hypot(target.x - brain.x, target.z - brain.z) < 0.35) {
      pathIndex += 1;
      target = path[pathIndex];
    }
    if (!target) { vx = vz = 0; return Math.hypot(gx - brain.x, gz - brain.z); }
    const dx = target.x - brain.x;
    const dz = target.z - brain.z;
    const d = Math.hypot(dx, dz) || 1;
    vx = (dx / d) * speed;
    vz = (dz / d) * speed;
    brain.x += vx * dt;
    brain.z += vz * dt;
    collision.resolve(brain, 0.5, 0);
    return Math.hypot(gx - brain.x, gz - brain.z);
  }

  function faceVelocity(dt) {
    if (Math.hypot(vx, vz) > 0.1) {
      const want = Math.atan2(vx, vz);
      let diff = want - brain.facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      brain.facing += diff * Math.min(1, dt * 10);
    }
  }

  function faceToward(tx, tz, dt, rate = 6) {
    const want = Math.atan2(tx - brain.x, tz - brain.z);
    let diff = want - brain.facing;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    brain.facing += diff * Math.min(1, dt * rate);
  }

  function nearestHidingSpot() {
    let best = null;
    let bestDist = Infinity;
    for (const spot of hidingSpots) {
      const d = Math.hypot(spot.x - brain.x, spot.z - brain.z);
      if (d < 3.2 && d < bestDist) { bestDist = d; best = spot; }
    }
    return best;
  }

  function stun(kind) {
    if (stunTimer > 0 || caught) return;
    stunKind = kind;
    stunTimer = kind === 'singed' ? 2.4 : kind === 'stunned' ? 1.3 : 2.0;
    brain.state = 'STUNNED';
    brain.mood = 'calm';
    vx = vz = 0;
    attackKind = null;
  }

  function alertTo(x, z) {
    lastKnown = { x, z };
    brain.detection = 1;
    if (!caught && stunTimer <= 0) {
      if (brain.state !== 'CHASE' && brain.state !== 'CORNER') brain.state = 'CHASE';
      stateTimer = 0;
    }
  }

  function update(dt, world) {
    const events = {};
    const turkey = world.turkey;
    const time = world.time;
    brain.distance = Math.hypot(turkey.x - brain.x, turkey.z - brain.z);
    stateTimer += dt;
    if (throwCooldown > 0) throwCooldown -= dt;
    if (lungeCooldown > 0) lungeCooldown -= dt;
    lookYaw *= 0.9;

    if (caught || celebrating) {
      brain.action = celebrating ? 'celebrate' : 'hold';
      brain.state = 'CAUGHT';
      faceToward(turkey.x, turkey.z, dt, 8);
      place(dt, world, time, { speed: 0 });
      return events;
    }

    if (stunTimer > 0) {
      stunTimer -= dt;
      const duration = stunKind === 'singed' ? 2.4 : stunKind === 'stunned' ? 1.3 : 2.0;
      brain.action = stunKind;
      brain.actionT = 1 - stunTimer / duration;
      brain.speed = 0;
      if (stunTimer <= 0) {
        brain.state = 'SEARCH';
        stateTimer = 0;
        brain.mood = 'curious';
        if (lastKnown) repath(lastKnown.x, lastKnown.z);
      }
      place(dt, world, time, { speed: 0 });
      return events;
    }

    const seeing = canSee(turkey);

    // Seen meter and hearing.
    if (seeing) {
      const closeness = 1 - brain.distance / config.sight.range;
      const rate = 1.3 + closeness * 2.2 + (turkey.speed > 3 ? 0.8 : 0);
      brain.detection = Math.min(1, brain.detection + dt * rate);
      lastKnown = { x: turkey.x, z: turkey.z };
      lostTimer = 0;
    } else {
      brain.detection = Math.max(0, brain.detection - dt * 0.55);
      lostTimer += dt;
    }

    // Smarter on Normal and Hard: if the turkey ducks into cover while Gristle is already onto it, he
    // fixes that spot in mind and commits to checking it, instead of wandering off (P3).
    if (remembers && turkey.hidden && !prevHidden && (brain.detection > 0.3 || lostTimer < 0.5)) {
      lastKnown = { x: turkey.x, z: turkey.z };
      brain.detection = Math.max(brain.detection, 0.5);
      if (brain.state === 'PATROL' || brain.state === 'SUSPICIOUS') { brain.state = 'SEARCH'; stateTimer = 0; }
      repath(lastKnown.x, lastKnown.z);
    }
    prevHidden = turkey.hidden;

    // A corn decoy he can hear pulls his attention; otherwise loud running does.
    let heardPoint = null;
    let heardStrength = 0;
    for (const decoy of world.decoys ?? []) {
      const d = Math.hypot(decoy.x - brain.x, decoy.z - brain.z);
      if (d < 16 && decoy.life > 0) {
        const strength = (1 - d / 16) + 0.3;
        if (strength > heardStrength) { heardStrength = strength; heardPoint = { x: decoy.x, z: decoy.z, decoy: true }; }
      }
    }
    if (turkey.noise > 0.35) {
      const d = brain.distance;
      const hearRange = 15 * turkey.noise;
      if (d < hearRange) {
        const strength = (1 - d / hearRange);
        if (strength > heardStrength && !seeing) { heardStrength = strength; heardPoint = { x: turkey.x, z: turkey.z }; }
      }
    }

    // Spotting takes over everything below.
    if (brain.detection >= 1 && brain.state !== 'CHASE' && brain.state !== 'CORNER') {
      brain.state = 'CHASE';
      stateTimer = 0;
      events.alert = true;
      events.shout = true;
    }

    const chaseSpeed = config.speeds.chase * (brain.speedMul ?? 1);
    const nearExit = Math.hypot(turkey.x - world.exit.x, turkey.z - world.exit.z) < world.exit.w * 2.4 + 6;

    switch (brain.state) {
      case 'PATROL': {
        brain.mood = seeing ? 'curious' : 'calm';
        brain.action = 'walk';
        const point = config.patrol[patrolIndex];
        const left = moveToward(point[0], point[1], config.speeds.patrol, dt);
        if (left < 0.8) patrolIndex = (patrolIndex + 1) % config.patrol.length;
        faceVelocity(dt);
        if (heardPoint && heardStrength > 0.15) {
          lastKnown = heardPoint;
          brain.state = 'SUSPICIOUS';
          stateTimer = 0;
          events.question = true;
        } else if (seeing && brain.detection > 0.3) {
          lastKnown = { x: turkey.x, z: turkey.z };
          brain.state = 'SUSPICIOUS';
          stateTimer = 0;
          events.question = true;
        }
        break;
      }
      case 'SUSPICIOUS': {
        brain.mood = 'curious';
        brain.action = 'search';
        vx = vz = 0;
        if (lastKnown) faceToward(lastKnown.x, lastKnown.z, dt, 4);
        lookYaw = Math.sin(time * 4) * 0.5;
        if (heardPoint && heardStrength > 0.15) lastKnown = heardPoint;
        if (stateTimer > 1.3) { brain.state = 'SEARCH'; stateTimer = 0; if (lastKnown) repath(lastKnown.x, lastKnown.z); }
        if (!seeing && brain.detection < 0.05 && !heardPoint && stateTimer > 1.0) brain.state = 'PATROL';
        break;
      }
      case 'SEARCH': {
        brain.mood = 'curious';
        if (heardPoint && heardStrength > 0.2) lastKnown = heardPoint;
        const goal = lastKnown ?? { x: brain.x, z: brain.z };
        const left = moveToward(goal.x, goal.z, config.speeds.search, dt);
        brain.action = Math.hypot(vx, vz) > 0.3 ? 'walk' : 'search';
        faceVelocity(dt);
        if (left < 1.4) {
          lookYaw = Math.sin(time * 3.5) * 0.8;
          const spot = nearestHidingSpot();
          if (spot && spot !== checkedSpot && Math.hypot(spot.x - brain.x, spot.z - brain.z) < 2.2) {
            checkedSpot = spot;
            events.checkSpot = { x: spot.x, z: spot.z, r: spot.r };
          }
          if (stateTimer > 1.8) { brain.state = 'PATROL'; stateTimer = 0; lastKnown = null; checkedSpot = null; }
        }
        if (stateTimer > 5) { brain.state = 'PATROL'; stateTimer = 0; lastKnown = null; checkedSpot = null; }
        break;
      }
      case 'CHASE':
      case 'CORNER': {
        brain.mood = 'angry';
        if (!announced) { announced = true; }
        checkedSpot = null;
        // Decide goal: corner the exit when the turkey is near it, else run the turkey down.
        let goalX = turkey.x;
        let goalZ = turkey.z;
        if (nearExit && brain.distance > 3) {
          brain.state = 'CORNER';
          const ex = world.exit.x;
          const ez = world.exit.z;
          goalX = ex + (turkey.x - ex) * 0.45;
          goalZ = ez + (turkey.z - ez) * 0.45;
          if (!events.cornered && stateTimer < 0.05) events.cornered = true;
        } else if (brain.state === 'CORNER' && !nearExit) {
          brain.state = 'CHASE';
        }
        const aimX = seeing ? turkey.x : (lastKnown?.x ?? turkey.x);
        const aimZ = seeing ? turkey.z : (lastKnown?.z ?? turkey.z);

        // Attacks.
        const canThrow = config.throws && seeing && throwCooldown <= 0 && brain.distance > 3.2 && brain.distance < config.sight.range - 1
          && !collision.sightBlocked(brain.x, brain.z, turkey.x, turkey.z);
        if (attackKind) {
          attackTimer -= dt;
          vx = vz = 0;
          if (attackKind === 'windup') {
            brain.action = 'windup';
            brain.actionT = Math.max(0, Math.min(1, 1 - attackTimer / 0.55));
            faceToward(turkey.x, turkey.z, dt, 7);
            if (attackTimer <= 0) {
              // Release: throw the knife, leading the turkey a little.
              attackKind = 'throw';
              attackTimer = 0.35;
              const lead = 0.18;
              const tx = turkey.x + (turkey.vx ?? 0) * lead;
              const tz = turkey.z + (turkey.vz ?? 0) * lead;
              const dx = tx - brain.x;
              const dz = tz - brain.z;
              const d = Math.hypot(dx, dz) || 1;
              events.threwKnife = { x: brain.x + (dx / d) * 1.0, z: brain.z + (dz / d) * 1.0, dirX: dx / d, dirZ: dz / d };
              throwCooldown = config.throwCooldown ?? 3.2;
            }
          } else if (attackKind === 'lunge') {
            brain.action = 'lunge';
            brain.actionT = Math.max(0, Math.min(1, 1 - attackTimer / 0.26));
            const fx = Math.sin(brain.facing);
            const fz = Math.cos(brain.facing);
            vx = fx * chaseSpeed * 1.5;
            vz = fz * chaseSpeed * 1.5;
            brain.x += vx * dt;
            brain.z += vz * dt;
            collision.resolve(brain, 0.5, 0);
            if (brain.distance < config.lungeReach && forwardDot(turkey.x, turkey.z, brain.distance) > 0.2
              && !turkey.invulnerable && !events.grab) {
              events.grab = true;
            }
            if (attackTimer <= 0) { attackKind = null; lungeCooldown = 1.1; brain.actionT = undefined; }
          } else {
            brain.action = 'throw';
            brain.actionT = Math.max(0, Math.min(1, 1 - attackTimer / 0.35));
            if (attackTimer <= 0) { attackKind = null; brain.actionT = undefined; }
          }
          break;
        }
        if (canThrow) {
          attackKind = 'windup';
          attackTimer = 0.55;
          brain.action = 'windup';
          events.windup = true;
          break;
        }
        if (brain.distance < config.lungeReach + 0.5 && lungeCooldown <= 0) {
          attackKind = 'windup';
          attackTimer = 0.26;
          brain.action = 'windup';
          // A short wind-up then the lunge.
          attackKind = 'lunge';
          attackTimer = 0.26;
          break;
        }

        const left = moveToward(goalX, goalZ, chaseSpeed, dt);
        brain.action = 'walk';
        faceVelocity(dt);
        if (!seeing) {
          if (lostTimer > 2.6 && left < 1.5) { brain.state = 'SEARCH'; stateTimer = 0; }
        }
        break;
      }
      default:
        brain.state = 'PATROL';
        break;
    }

    brain.speed = Math.hypot(vx, vz);
    place(dt, world, time, { speed: brain.speed });
    return events;
  }

  function place(dt, world, time, pose) {
    model.root.position.set(brain.x, 0, brain.z);
    model.root.rotation.y = brain.facing;
    root.position.set(brain.x, 0, brain.z);
    root.rotation.y = brain.facing;
    // Tint and reveal the sight cone by state.
    const chasing = brain.state === 'CHASE' || brain.state === 'CORNER';
    const searching = brain.state === 'SUSPICIOUS' || brain.state === 'SEARCH';
    cone.material.color.setHex(chasing ? 0xff5a46 : searching ? 0xffd23f : 0xffe08a);
    cone.material.opacity = brain.state === 'STUNNED' || caught ? 0.04 : chasing ? 0.26 : searching ? 0.2 : 0.12;
    const actionT = brain.actionT ?? Math.min(1, stateTimer);
    model.update(dt, {
      speed: pose.speed,
      time,
      action: brain.action,
      actionT,
      mood: brain.mood,
      armed: brain.armed,
      fork: brain.fork,
      lookYaw,
    });
  }

  reset();

  return {
    brain,
    reset,
    update,
    stun,
    alertTo,
    disarm() { brain.armed = false; },
    rearm() { brain.armed = true; },
    setCaught() { caught = true; brain.action = 'hold'; },
    celebrate() { celebrating = true; },
    /** Places and poses the farmer for a screenshot scene, reusing the real cone tinting. */
    poseForShot(descriptor, time) {
      brain.x = descriptor.x;
      brain.z = descriptor.z;
      brain.facing = descriptor.facing ?? 0;
      brain.state = descriptor.state ?? 'PATROL';
      brain.mood = descriptor.mood ?? 'calm';
      brain.action = descriptor.action ?? 'walk';
      brain.detection = descriptor.detection ?? 0;
      brain.distance = descriptor.distance ?? 9;
      brain.actionT = descriptor.actionT ?? 0.5;
      brain.fork = Boolean(descriptor.fork);
      lookYaw = descriptor.lookYaw ?? 0;
      // Run the pose a few frames so the eased limbs settle into it (a raised knife is fully up).
      for (let step = 0; step < 14; step += 1) place(1 / 60, {}, time, { speed: descriptor.speed ?? 0 });
      // A screenshot can ask for a brighter sight cone so it reads clearly on the ground.
      if (descriptor.coneOpacity !== undefined) cone.material.opacity = descriptor.coneOpacity;
    },
    get stateLabel() { return STATE_LABEL[brain.state] ?? brain.state; },
    get position() { return { x: brain.x, z: brain.z }; },
  };
}
