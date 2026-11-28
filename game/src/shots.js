// Deterministic screenshot scenes reachable by a URL query (?shot=cover, ?shot=stealth, ?shot=end,
// ?shot=title). Each composes a real game state through the game's own systems: it loads the actual
// stage, places the real turkey and farmer, runs the real ovens, knives, farmer sight cone and HUD,
// then freezes for the capture. tools/take-screenshots.mjs opens these and photographs them.

import { createRng } from './core/rng.js';

/** Hettie (the larder's second seeker) is not part of these compositions: step her out of frame. */
function hideCook(r) {
  if (r.cookModel) { r.cookModel.root.visible = false; r.cook.brain.sightCone.visible = false; r.cookHidden = true; }
}

function cover(game) {
  const s = game.shot;
  s.loadStage(3);
  s.hideMenus();
  s.showHud(true);
  const r = s.current;
  hideCook(r);

  // A low, close comic-action moment, characters filling the frame: Wattles huge on the left running
  // at the camera with a panicked face and his fan up, feathers flying; the oven in the middle mid-
  // blast with its door open and a jet of cartoon fire; Gristle on the right, large, apron and face
  // readable, the knife raised and his "!" up, shouting; Biscuit barking in front; a thrown carving
  // knife big in mid-air between them; the laid dinner table and the kitchen dressing behind.
  const tx = -4.4;
  const tz = -41.0;
  s.poseTurkey({ x: tx, z: tz, facing: 2.7, panic: 1, speed: 6, corn: 3 });
  for (let i = 0; i < 8; i += 1) s.models.turkeyModel.update(1 / 60, { speed: 6, time: s.time, panic: 1, lookYaw: 0.45 });
  r.tc.state.feet = 0.3;
  s.placeTurkey();
  const fx = -9.0;
  const fz = -40.6;
  s.poseFarmer({ x: fx, z: fz, facing: Math.atan2(tx - fx, tz - fz), state: 'CHASE', mood: 'angry', action: 'windup', detection: 1, distance: Math.hypot(tx - fx, tz - fz), actionT: 0.7, speed: 0 });
  s.models.farmerBubble.show('alert', 999);
  s.models.farmerSpeech.say('Into the oven, bird!', 999, 0.62, { side: 'right', style: 'shout' });
  s.updateFarmerBubbles(0.3);
  // Biscuit barks at the turkey's heels, front and centre.
  if (r.hound) {
    r.hound.poseForShot({ x: -5.9, z: -41.9, facing: 1.4, action: 'bark', speed: 3 }, s.time);
    if (r.houndBubble) { r.houndBubble.say('ARF!', 999, 0.6); r.houndBubble.update(0.3, s.time); }
  }
  // Hettie (R6) has chased him out of her larder and closes in from the other side, rolling pin up:
  // Wattles is caught between the farmer and his wife, the oven and the knife. (Her HUD line stays
  // folded away so Gristle's panel and shout keep their room.)
  if (r.cook) {
    r.cookModel.root.visible = true;
    const hx = -4.7;
    const hz = -34.8;
    r.cook.poseForShot({ x: hx, z: hz, facing: Math.atan2(tx - hx, tz - hz), state: 'CHASE', mood: 'angry', action: 'windup', detection: 1, distance: Math.hypot(tx - hx, tz - hz), actionT: 0.6, speed: 0, coneOpacity: 0 }, s.time);
    r.cook.brain.sightCone.visible = false;
  }

  // The west-wall oven blasts east across the aisle; step its clock so the door is open and the jet
  // of fire is mid-blast (t chosen to land inside a blast beat).
  const t = 1.8;
  for (let step = 12; step >= 0; step -= 1) r.ovens.update(1 / 60, t - step / 60);
  r.pots.update(1 / 60, t);
  // Keep the near rolling pot (the z=-39.6 lane) out of the hero frame so nothing crowds the knife.
  if (r.pots.groups[1]) r.pots.groups[1].visible = false;
  s.setTime(t);

  // A carving knife flying blade-first through the gap between Wattles and the oven at head height,
  // small and clearly a knife (thin silver blade, bright edge, wooden handle), its streak trailing
  // back toward Gristle; placed so the oven window and flames stay fully visible behind it (Q1).
  r.knives.poseForShot({ x: -5.5, y: 1.5, z: -41.1, dirX: 1, dirZ: -0.07, scale: 1.2, spin: 0.1 });

  // Flying feathers off the turkey for comic panic (seeded, so the scene is deterministic).
  s.feathers.clear();
  s.feathers.burst(tx, 1.6, tz + 0.3, 10, 3.6, createRng(3));
  for (let i = 0; i < 7; i += 1) s.feathers.update(1 / 60);

  // Hide corn pickups near the camera so none floats in the foreground.
  for (const corn of r.built.corn) if (Math.hypot(corn.x + 2.6, corn.z + 44.6) < 6) corn.group.visible = false;

  const sc = r.scoring;
  sc.pickCorn(); sc.pickCorn(); sc.pickCorn();
  sc.bump('knivesDodged', 2);
  sc.bump('potsHopped', 3);
  sc.bump('powerups');
  sc.closeCall(160); sc.closeCall(160); sc.closeCall(160);
  s.setLives(2);

  s.activatePower('dash');
  s.poseAura(0xffd23f, tx, tz);
  // A low camera, angled so the oven shows its front and all three characters read large.
  s.cameraRig.frame([-2.6, 2.1, -44.6], [-7.8, 1.5, -38.2]);
  s.focusLight(-7, -39);
  s.refreshHud();
  // Leave the minimap out of the cover so the dressed Thanksgiving kitchen gets the space (R1); it
  // stays in play. (This shot page never transitions to play, so hiding it here is safe.)
  const minimap = document.getElementById('hud-stage-minimap');
  if (minimap) minimap.style.display = 'none';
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
  hideCook(s.current);
  const center = escaped ? { x: 0, z: -26 } : { x: 0, z: -9 };
  s.endTableau(escaped, center);
  // Brighten the lit scene behind the panel so the shot reads warm, not dark, at thumbnail size. The
  // escaped finale is the moonlit treeline, so lift it further (keep a touch of night-blue).
  s.view.renderer.toneMappingExposure = escaped ? 1.5 : 1.3;
  s.view.sun.intensity += escaped ? 0.6 : 0.25;
  if (escaped) { s.view.scene.fog.near += 14; s.view.scene.fog.far += 24; }
  s.render();
  const sampleLog = (n, fn, events) => {
    const samples = [];
    for (let t = 0; t <= n; t += 1) samples.push({ t, gap: fn(t) });
    return { samples, events };
  };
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
      rank: 'Ghost of the Feast',
      badgeTotal: 9,
      summary: 'Free at last! Gristle goes hungry this year.',
      breakdown: [
        { label: 'Goals cleared', value: 3040 },
        { label: 'Corn pecked', value: 240 },
        { label: 'Close calls (x5)', value: 1260 },
        { label: 'Beat the dinner bell', value: 950 },
      ],
      reason: '',
      unlock: 'Buckle hat',
      badges: ['Beat the Bell', 'Blade Dancer', 'Daredevil'],
      runLog: sampleLog(30, (t) => Math.max(2.2, 7 + Math.sin(t * 0.5) * 3 + t * 0.05), [
        { t: 4, type: 'spotted' }, { t: 8, type: 'knife' }, { t: 12, type: 'close' },
        { t: 16, type: 'hidden' }, { t: 21, type: 'knife' }, { t: 26, type: 'close' },
      ]),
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
      rank: 'One for the Platter',
      badgeTotal: 9,
      summary: 'Cornered by the stove, 3 m from the back door.',
      breakdown: [
        { label: 'Goals cleared', value: 1600 },
        { label: 'Corn pecked', value: 180 },
        { label: 'Close calls (x4)', value: 900 },
        { label: 'Time bonus', value: 500 },
      ],
      reason: 'Cornered by the stove, 3 m from the back door.',
      badges: ['Daredevil', 'Blade Dancer'],
      runLog: sampleLog(34, (t) => Math.max(0.5, 9 - t * 0.18 + Math.sin(t * 0.7) * 2.4), [
        { t: 5, type: 'spotted' }, { t: 9, type: 'close' }, { t: 14, type: 'knife' },
        { t: 18, type: 'hidden' }, { t: 24, type: 'close' }, { t: 30, type: 'hit' }, { t: 34, type: 'hit' },
      ]),
      hasNext: true,
    });
  }
}

function title(game) {
  const s = game.shot;
  // The farmyard at golden hour makes a warm, rich title backdrop: the red barn, autumn trees,
  // haystacks and pumpkins behind the whole cast, under a low sun and soft clouds.
  s.loadStage(0);
  s.hideMenus();
  s.showHud(false);
  s.goldenSky(0.72, 0.16);
  // The cast large in the open centre of the free area, clear of the menu, every prop behind them:
  // Wattles proud up front and fully visible, Farmer Gristle beside him with the knife raised,
  // Biscuit the hound alert on his other side (the farmyard has no hound of its own, so one is posed).
  // The low camera stands past the hay cart, so no cut-off bale fills the corner (Q2).
  const tx = 5.2;
  const tz = -12.0;
  s.poseTurkey({ x: tx, z: tz, facing: -0.5, speed: 0 });
  s.models.turkeyModel.update(1 / 60, { speed: 0, time: s.time, celebrating: true });
  s.models.turkeyModel.update(1 / 60, { speed: 0, time: s.time + 0.1, celebrating: true });
  const fx = 4.7;
  const fz = -14.7;
  s.poseFarmer({ x: fx, z: fz, facing: -0.8, state: 'CHASE', mood: 'angry', action: 'windup', detection: 1, distance: 3, actionT: 0.7, speed: 0 });
  const hound = s.spawnHound();
  hound.poseForShot({ x: 8.3, z: -12.9, facing: Math.atan2(tx - 8.3, tz + 12.9), action: 'gallop', speed: 3 }, s.time);
  s.feathers.clear();
  s.feathers.burst(tx, 1.3, tz - 0.3, 5, 2.6, createRng(5));
  for (let i = 0; i < 5; i += 1) s.feathers.update(1 / 60);
  s.cameraRig.frame([1.5, 2.2, -8.0], [6.2, 1.2, -17.2]);
  s.focusLight(tx, tz);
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

  // A low, close stealth beat, characters big: Wattles crouched at the near edge of a corn clump
  // (hidden but peeking, green-ringed and tagged), Gristle close behind sweeping his bright sight
  // cone with a "?", Biscuit sniffing to the side, and two short routes north out of the corn - a
  // safe long way and a risky short way past the rake - so the choice reads at a glance.
  s.poseTurkey({ x: 1.3, z: -14.2, facing: 0.5, hidden: true, speed: 0, corn: 4 });
  const fx = 3.4;
  const fz = -20.2;
  s.poseFarmer({ x: fx, z: fz, facing: Math.atan2(1.8 - fx, -15 - fz), state: 'SEARCH', mood: 'curious', action: 'search', detection: 0.4, distance: Math.hypot(1.3 - fx, -14.2 - fz), lookYaw: 0.35, speed: 0, coneOpacity: 0.62 });
  s.models.farmerBubble.show('question', 999, 1.7);
  s.models.farmerBubble.update(0.3, s.time);
  // Biscuit stands on the safe long way, cutting it off, barking.
  r.hound.poseForShot({ x: -2.6, z: -17.6, facing: Math.atan2(1.3 + 2.6, -14.2 + 17.6), action: 'bark', speed: 0 }, s.time);
  if (r.houndBubble) { r.houndBubble.say('WOOF!', 999, 0.72, { side: 'left' }); r.houndBubble.update(0.3, s.time); }

  // Two routes north out of the corn: the safe long way west past hiding spots (Biscuit is there),
  // and the risky short way east straight past the rake (and under Gristle's cone).
  s.routeArrows([[-0.2, -16.4], [-1.9, -19.0], [-3.4, -21.8]], 0x8ef0a0);
  s.routeArrows([[2.7, -16.4], [3.0, -19.0], [3.4, -21.8]], 0xff6a52);
  s.routeLabel('SAFE', 0x8ef0a0, -4.0, -21.2);
  s.routeLabel('RISKY', 0xff6a52, 4.2, -20.6);
  // A small HIDDEN tag beside the turkey (not over it), so the hero reads as the hidden one.
  s.routeLabel('HIDDEN', 0x8ef0a0, -1.4, -13.4, 0.62);

  const sc = r.scoring;
  sc.pickCorn(); sc.pickCorn();
  sc.bump('hiddenPasses', 1);
  s.setLives(3);

  // A soft green highlight ring marks the hidden turkey so it reads at thumbnail size.
  s.poseAura(0x8ef0a0, 1.3, -14.2);
  s.cameraRig.frame([4.9, 4.7, -8.2], [0.4, 1.2, -17.4]);
  s.focusLight(1.4, -18);
  s.refreshHud();
  s.setPhase('shot');
}

const SHOTS = { cover, play: cover, stealth, cornfield, end, caught, title };

/** Composes the named shot (default: the title screen). */
export function applyShot(game, name) {
  (SHOTS[name] ?? title)(game);
}
