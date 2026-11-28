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

  s.poseTurkey({ x: 0.3, z: -21, facing: Math.PI, sprinting: false, panic: 1, speed: 4.6, corn: 3 });
  const fx = -3.4;
  const fz = -17.8;
  s.poseFarmer({ x: fx, z: fz, facing: Math.atan2(0.3 - fx, -21 - fz), state: 'CHASE', mood: 'angry', action: 'windup', detection: 1, distance: Math.hypot(0.3 - fx, -21 - fz), actionT: 0.7, speed: 0 });
  s.models.farmerBubble.show('alert', 999);
  s.models.farmerBubble.update(0.3, s.time);

  s.setTime(4.2);
  r.ovens.update(1 / 60, 4.2);
  r.pots.update(1 / 60, 4.2);

  r.knives.throwKnife(-0.2, -23.5, 0.3, 0.95);
  for (let i = 0; i < 3; i += 1) r.knives.update(1 / 60, { x: 0.3, z: -21, feet: 0, invulnerable: true });

  s.feathers.burst(0.4, 1.1, -22.2, 10, 3);
  for (let i = 0; i < 8; i += 1) s.feathers.update(1 / 60);

  const sc = r.scoring;
  sc.pickCorn(); sc.pickCorn(); sc.pickCorn();
  sc.bump('knivesDodged', 2);
  sc.bump('potsHopped', 2);
  sc.bump('powerups');
  sc.closeCall(160); sc.closeCall(160); sc.closeCall(160);
  s.setLives(2);

  s.cameraRig.setOffset(0, 5.6, 8.0);
  s.cameraRig.setLookAhead(5.5);
  s.cameraRig.follow(-0.4, -20.5, 0.016, { snap: true });
  s.focusLight(-0.4, -22);
  s.activatePower('dash');
  s.poseAura(0xffd23f, 0.3, -21);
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
  const s = game.shot;
  s.loadStage(4);
  s.hideMenus();
  s.showHud(false);
  s.poseTurkey({ x: 0, z: -53.5, facing: Math.PI, speed: 0 });
  s.models.turkeyModel.update(1 / 60, { speed: 0, time: s.time, celebrating: true });
  s.models.turkeyModel.update(1 / 60, { speed: 0, time: s.time + 0.1, celebrating: true });
  s.cameraRig.setOffset(0, 6.5, 8.5);
  s.cameraRig.setLookAhead(3);
  s.cameraRig.follow(0, -53.5, 0.016, { snap: true });
  s.focusLight(0, -53.5);
  s.render();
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
    goals: [
      { text: 'Reach the treeline', points: 1200, done: true, failed: false, main: true },
      { text: 'Dodge 3 carving knives', points: 450, done: true, failed: false },
      { text: 'Grab 4 corn on the run', points: 240, done: true, failed: false },
      { text: 'Make Gristle skid over', points: 400, done: true, failed: false },
      { text: 'Grab the golden corn', points: 250, done: true, failed: false },
      { text: 'Lose no lives', points: 500, done: true, failed: false },
    ],
    breakdown: [
      { label: 'Goals cleared', value: 3040 },
      { label: 'Corn pecked', value: 240 },
      { label: 'Close calls (x5)', value: 1260 },
      { label: 'Time bonus', value: 950 },
    ],
    reason: '',
    hasNext: false,
  });
}

function title(game) {
  const s = game.shot;
  s.loadStage(0);
  s.hideMenus();
  s.showHud(false);
  s.showTitle();
  s.setPhase('title');
}

function cornfield(game) {
  const s = game.shot;
  s.loadStage(1);
  s.hideMenus();
  s.showHud(true);
  const r = s.current;

  s.poseTurkey({ x: 2, z: -14, facing: 2.3, hidden: true, speed: 0, corn: 4 });
  const fx = 6.5;
  const fz = -19;
  s.poseFarmer({ x: fx, z: fz, facing: Math.atan2(2 - fx, -14 - fz), state: 'SEARCH', mood: 'curious', action: 'search', detection: 0.4, distance: Math.hypot(2 - fx, -14 - fz), lookYaw: 0.4, speed: 0 });
  s.models.farmerBubble.show('question', 999);
  s.models.farmerBubble.update(0.3, s.time);
  r.hound.poseForShot({ x: -2.5, z: -17.5, facing: Math.atan2(2 - (-2.5), -14 - (-17.5)), action: 'sniff', speed: 0 }, s.time);

  const sc = r.scoring;
  sc.pickCorn(); sc.pickCorn();
  sc.bump('hiddenPasses', 1);
  s.setLives(3);

  s.cameraRig.setOffset(5.5, 8.5, 10.5);
  s.cameraRig.setLookAhead(1.5);
  s.cameraRig.follow(1.4, -16.2, 0.016, { snap: true });
  s.focusLight(1.4, -16.2);
  s.refreshHud();
  s.callout('HIDDEN', 'good', 999999);
  s.setPhase('shot');
}

const SHOTS = { cover, play: cover, stealth, cornfield, end, title };

/** Composes the named shot (default: the title screen). */
export function applyShot(game, name) {
  (SHOTS[name] ?? title)(game);
}
