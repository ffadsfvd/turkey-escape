// Deterministic screenshot scenes reachable by a URL query (?shot=cover, ?shot=stealth, ?shot=end,
// ?shot=title). Each composes a real game state through the game's own systems: it loads the actual
// stage, places the real turkey and farmer, runs the real ovens, knives, farmer sight cone and HUD,
// then freezes for the capture. tools/take-screenshots.mjs opens these and photographs them.

function cover(game) {
  const s = game.shot;
  s.loadStage(3);
  s.hideMenus();
  s.showHud(true);
  const r = s.current;

  // A dramatic low 3/4 at the laid Thanksgiving table: the EMPTY roasting platter fills the
  // foreground (Wattles just bolted off it), Gristle lunges from the table with his "!" and raised
  // knife, a thrown knife trails at the fleeing turkey, the oven blasts left, the back door and the
  // "ROAST TURKEY" chalkboard are ahead. It reads as "a turkey fleeing the dinner table" at a glance.
  const tx = 1.6;
  const tz = -34.8;
  s.poseTurkey({ x: tx, z: tz, facing: 2.6, sprinting: true, panic: 1, speed: 6, corn: 3 });
  const fx = -3.3;
  const fz = -30.4;
  s.poseFarmer({ x: fx, z: fz, facing: Math.atan2(tx - fx, tz - fz), state: 'CHASE', mood: 'angry', action: 'windup', detection: 1, distance: Math.hypot(tx - fx, tz - fz), actionT: 0.7, speed: 0 });
  s.models.farmerBubble.show('alert', 999);
  s.models.farmerBubble.update(0.3, s.time);

  // The left-wall oven blasts east across the aisle (time chosen so it is mid-blast).
  s.setTime(1.8);
  r.ovens.update(1 / 60, 1.8);
  r.pots.update(1 / 60, 1.8);

  // A carving knife big in mid-air, trailing, flying at the turkey; enlarged so it reads shrunk.
  const kx1 = 1.2;
  const kz1 = -32.6;
  const kdx = 1.9 - kx1;
  const kdz = -34.2 - kz1;
  const kd = Math.hypot(kdx, kdz);
  r.knives.throwKnife(kx1, kz1, kdx / kd, kdz / kd);
  r.knives.update(1 / 600, { x: tx, z: tz, feet: 0, invulnerable: true });
  r.knives.setShotScale(2.4);

  // Flying feathers off the turkey for comic panic.
  s.feathers.burst(tx - 0.1, 1.2, tz - 0.5, 12, 3.4);
  for (let i = 0; i < 7; i += 1) s.feathers.update(1 / 60);

  const sc = r.scoring;
  sc.pickCorn(); sc.pickCorn(); sc.pickCorn();
  sc.bump('knivesDodged', 2);
  sc.bump('potsHopped', 2);
  sc.bump('powerups');
  sc.closeCall(160); sc.closeCall(160); sc.closeCall(160);
  s.setLives(2);

  s.activatePower('dash');
  s.poseAura(0xffd23f, tx, tz);
  // A low 3/4 at the dinner table: empty platter foreground, turkey fleeing, oven left, door ahead.
  s.cameraRig.frame([5.3, 5.8, -24.3], [-0.4, 1.15, -35.0]);
  s.focusLight(-6, -36);
  s.refreshHud();
  s.callout('KNIFE DODGED  +480', 'good', 999999);
  s.setPhase('shot');
}

function stealth(game) {
  const s = game.shot;
  s.loadStage(0);
  s.hideMenus();
  s.showHud(true);
  const r = s.current;

  s.poseTurkey({ x: -6, z: -12.6, facing: 0.6, hidden: true, speed: 0, corn: 4 });
  const fx = -0.6;
  const fz = -15.2;
  s.poseFarmer({ x: fx, z: fz, facing: Math.atan2(-6 - fx, -12.6 - fz), state: 'SEARCH', mood: 'curious', action: 'search', detection: 0.42, distance: Math.hypot(-6 - fx, -12.6 - fz), lookYaw: 0.5, speed: 0 });
  s.models.farmerBubble.show('question', 999);
  s.models.farmerBubble.update(0.3, s.time);

  const sc = r.scoring;
  sc.pickCorn(); sc.pickCorn();
  sc.bump('hiddenPasses', 1);
  s.setLives(3);

  s.cameraRig.setOffset(6.5, 8.5, 9.5);
  s.cameraRig.setLookAhead(1.5);
  s.cameraRig.follow(-3.2, -13.4, 0.016, { snap: true });
  s.focusLight(-3.2, -13.4);
  s.refreshHud();
  s.callout('HIDDEN', 'good', 999999);
  s.setPhase('shot');
}

function end(game) {
  endShot(game, true);
}

function caught(game) {
  endShot(game, false);
}

/** Composes an end-screen shot: the comic tableau on the left, the result panel on the right. */
function endShot(game, escaped) {
  const s = game.shot;
  // A warm, lit backdrop for the payoff: the treeline finale on an escape, the kitchen on a catch.
  s.loadStage(escaped ? 4 : 3);
  s.hideMenus();
  s.showHud(false);
  const center = escaped ? { x: 0, z: -26 } : { x: 0, z: -9 };
  s.endTableau(escaped, center);
  s.render();
  if (escaped) {
    s.endScreenSample({
      escaped: true,
      stageName: 'The Treeline',
      stageIndex: 4,
      stageCount: 5,
      score: 5490,
      best: 5490,
      isBest: true,
      stars: 3,
      summary: 'Free at last! Gristle goes hungry this year.',
      breakdown: [
        { label: 'Goals cleared', value: 3040 },
        { label: 'Corn pecked', value: 240 },
        { label: 'Close calls (x5)', value: 1260 },
        { label: 'Time bonus', value: 950 },
      ],
      reason: '',
      unlock: 'Buckle hat',
      hasNext: false,
    });
  } else {
    s.endScreenSample({
      escaped: false,
      stageName: 'The Kitchen',
      stageIndex: 3,
      stageCount: 5,
      score: 3180,
      best: 4260,
      isBest: false,
      stars: 1,
      summary: 'Cornered by the stove, 3 m from the back door.',
      breakdown: [
        { label: 'Goals cleared', value: 1600 },
        { label: 'Corn pecked', value: 180 },
        { label: 'Close calls (x4)', value: 900 },
        { label: 'Time bonus', value: 500 },
      ],
      reason: 'Cornered by the stove, 3 m from the back door.',
      hasNext: true,
    });
  }
}

function title(game) {
  const s = game.shot;
  // The cornfield backdrop (warm dusk) carries a hound, so the whole cast can pose for the title.
  s.loadStage(1);
  s.hideMenus();
  s.showHud(false);
  const r = s.current;
  // A posed, frozen cast on the right of the frame (the panel sits on the left): Wattles proud,
  // Farmer Gristle lunging with the raised knife, Biscuit the hound alert beside them.
  s.poseTurkey({ x: 2.0, z: -9.5, facing: -0.4, speed: 0 });
  s.models.turkeyModel.update(1 / 60, { speed: 0, time: s.time, celebrating: true });
  s.models.turkeyModel.update(1 / 60, { speed: 0, time: s.time + 0.1, celebrating: true });
  const fx = 4.6;
  const fz = -11.4;
  s.poseFarmer({ x: fx, z: fz, facing: Math.atan2(2.0 - fx, -9.5 - fz), state: 'CHASE', mood: 'angry', action: 'windup', detection: 1, distance: 3, actionT: 0.7, speed: 0 });
  r.hound.poseForShot({ x: -0.8, z: -11.2, facing: Math.atan2(2.0 - (-0.8), -9.5 - (-11.2)), action: 'gallop', speed: 3 }, s.time);
  s.feathers.burst(2.0, 1.3, -9.8, 7, 2.6);
  for (let i = 0; i < 5; i += 1) s.feathers.update(1 / 60);
  s.cameraRig.frame([-4.6, 3.5, 3.2], [3.0, 1.35, -11.2]);
  s.focusLight(2.0, -10.6);
  s.render();
  s.seedDemoSave();
  s.showTitlePanel();
  s.setPhase('shot');
}

function cornfield(game) {
  const s = game.shot;
  s.loadStage(1);
  s.hideMenus();
  s.showHud(true);
  const r = s.current;

  s.poseTurkey({ x: 2, z: -14.2, facing: 2.3, hidden: true, speed: 0, corn: 4 });
  const fx = 6.3;
  const fz = -18.6;
  s.poseFarmer({ x: fx, z: fz, facing: Math.atan2(2 - fx, -14.2 - fz), state: 'SEARCH', mood: 'curious', action: 'search', detection: 0.42, distance: Math.hypot(2 - fx, -14.2 - fz), lookYaw: 0.4, speed: 0, coneOpacity: 0.5 });
  s.models.farmerBubble.show('question', 999, 1.8);
  s.models.farmerBubble.update(0.3, s.time);
  r.hound.poseForShot({ x: -1.8, z: -17.2, facing: Math.atan2(2 - (-1.8), -14.2 - (-17.2)), action: 'sniff', speed: 0 }, s.time);

  const sc = r.scoring;
  sc.pickCorn(); sc.pickCorn();
  sc.bump('hiddenPasses', 1);
  s.setLives(3);

  // A soft green highlight ring marks the hidden turkey so it reads at thumbnail size.
  s.poseAura(0x8ef0a0, 2, -14.2);
  s.cameraRig.setOffset(4.6, 7.2, 8.2);
  s.cameraRig.setLookAhead(1.3);
  s.cameraRig.follow(2.8, -15.9, 0.016, { snap: true });
  s.focusLight(2.6, -15.6);
  s.refreshHud();
  s.callout('HIDDEN', 'good', 999999);
  s.setPhase('shot');
}

const SHOTS = { cover, play: cover, stealth, cornfield, end, caught, title };

/** Composes the named shot (default: the title screen). */
export function applyShot(game, name) {
  (SHOTS[name] ?? title)(game);
}
