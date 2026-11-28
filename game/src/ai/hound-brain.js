// Biscuit the hound, a second pursuer with a nose rather than eyes: he trots a route sniffing, and
// when he smells the turkey (close and not hidden) or hears Gristle give chase he gallops in, barking,
// to help corner it. A thrown corn cob distracts him into a munch. He is faster than the farmer but
// slower than a sprinting turkey, so he is beaten by stamina and cover. On contact he grabs, like the
// farmer. A lighter cousin of the farmer brain, with no knife and a simpler set of states.
export function createHoundBrain(spec, collision, pathFinder, model) {
  const brain = { x: spec.x, z: spec.z, facing: spec.facing ?? 0, state: 'ROAM', speed: 0, action: 'sniff' };
  const smell = spec.smell ?? 8.5;
  const gallop = spec.speed ?? 5.0;
  const trot = gallop * 0.42;

  let vx = 0;
  let vz = 0;
  let patrolIndex = 0;
  let path = [];
  let pathIndex = 0;
  let repathTimer = 0;
  let goalX = 0;
  let goalZ = 0;
  let lastKnown = null;
  let barkCooldown = 0;
  let loseTimer = 0;
  let distractTimer = 0;
  let distractPoint = null;

  function reset() {
    brain.x = spec.x;
    brain.z = spec.z;
    brain.facing = spec.facing ?? 0;
    brain.state = 'ROAM';
    vx = vz = 0;
    patrolIndex = 0;
    path = [];
    lastKnown = null;
    barkCooldown = 0;
    loseTimer = 0;
    distractTimer = 0;
    distractPoint = null;
  }

  function repath(gx, gz, interval) {
    path = pathFinder.findPath(brain.x, brain.z, gx, gz);
    pathIndex = 0;
    goalX = gx;
    goalZ = gz;
    repathTimer = interval;
  }

  function moveToward(gx, gz, speed, dt, interval) {
    repathTimer -= dt;
    if (repathTimer <= 0 || Math.hypot(gx - goalX, gz - goalZ) > 1.5) repath(gx, gz, interval);
    let target = path[pathIndex];
    while (target && Math.hypot(target.x - brain.x, target.z - brain.z) < 0.3) target = path[++pathIndex];
    if (!target) { vx = vz = 0; return Math.hypot(gx - brain.x, gz - brain.z); }
    const dx = target.x - brain.x;
    const dz = target.z - brain.z;
    const d = Math.hypot(dx, dz) || 1;
    vx = (dx / d) * speed;
    vz = (dz / d) * speed;
    brain.x += vx * dt;
    brain.z += vz * dt;
    collision.resolve(brain, 0.34, 0);
    const want = Math.atan2(vx, vz);
    let diff = want - brain.facing;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    brain.facing += diff * Math.min(1, dt * 12);
    return Math.hypot(gx - brain.x, gz - brain.z);
  }

  function senses(turkey) {
    if (turkey.hidden) return false;
    const d = Math.hypot(turkey.x - brain.x, turkey.z - brain.z);
    return d < smell + (turkey.noise > 0.4 ? 5 : 0);
  }

  function update(dt, world) {
    const events = {};
    const turkey = world.turkey;
    const time = world.time;
    if (barkCooldown > 0) barkCooldown -= dt;
    brain.distance = Math.hypot(turkey.x - brain.x, turkey.z - brain.z);

    // A fresh corn cob nearby wins over the hunt.
    if (!distractPoint) {
      for (const decoy of world.decoys ?? []) {
        if (decoy.life > 0 && Math.hypot(decoy.x - brain.x, decoy.z - brain.z) < 9) {
          distractPoint = { x: decoy.x, z: decoy.z };
          distractTimer = 3.2;
          brain.state = 'DISTRACTED';
          break;
        }
      }
    }

    const sensing = senses(turkey);
    if (sensing) { lastKnown = { x: turkey.x, z: turkey.z }; loseTimer = 0; }
    else loseTimer += dt;

    switch (brain.state) {
      case 'DISTRACTED': {
        distractTimer -= dt;
        const left = moveToward(distractPoint.x, distractPoint.z, trot * 1.4, dt, 0.4);
        brain.action = left < 1 ? 'munch' : 'gallop';
        if (distractTimer <= 0) { distractPoint = null; brain.state = 'ROAM'; }
        break;
      }
      case 'ROAM': {
        brain.action = 'sniff';
        const point = spec.patrol[patrolIndex];
        const left = moveToward(point[0], point[1], trot, dt, 0.5);
        if (left < 0.9) patrolIndex = (patrolIndex + 1) % spec.patrol.length;
        if (sensing || world.farmerChasing) {
          brain.state = 'CHASE';
          if (barkCooldown <= 0) { events.bark = true; barkCooldown = 2; }
        }
        break;
      }
      case 'CHASE': {
        const aim = sensing ? turkey : (lastKnown ?? (world.farmerChasing ? turkey : null));
        if (!aim) { brain.state = 'ROAM'; break; }
        moveToward(aim.x, aim.z, gallop, dt, 0.25);
        brain.action = 'gallop';
        if (barkCooldown <= 0 && brain.distance < 7) { events.bark = true; barkCooldown = 1.8; }
        if (brain.distance < 1.3 && !turkey.invulnerable) events.grab = true;
        if (!sensing && !world.farmerChasing && loseTimer > 3) brain.state = 'ROAM';
        break;
      }
      default:
        brain.state = 'ROAM';
        break;
    }

    brain.speed = Math.hypot(vx, vz);
    place(dt, time);
    return events;
  }

  function place(dt, time) {
    model.root.position.set(brain.x, 0, brain.z);
    model.root.rotation.y = brain.facing;
    model.update(dt, { speed: brain.speed, time, action: brain.action });
  }

  function poseForShot(descriptor, time) {
    brain.x = descriptor.x;
    brain.z = descriptor.z;
    brain.facing = descriptor.facing ?? 0;
    brain.action = descriptor.action ?? 'sniff';
    brain.speed = descriptor.speed ?? 0;
    place(1 / 60, time);
  }

  reset();
  return {
    brain,
    reset,
    update,
    poseForShot,
    get position() { return { x: brain.x, z: brain.z }; },
  };
}
