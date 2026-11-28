// The game itself: it owns the renderer, the state machine (title, playing, paused, ending, end),
// and the stage lifecycle, and wires the turkey controller, the farmer brain, the hazards, scoring,
// the HUD, the menus, audio and effects together each frame. updatePlaying reads the controller and
// brain, resolves their events into hits, close calls, slips, dodges and goals, drives the camera and
// the key light, and refreshes the HUD; the shot API composes the deterministic screenshot scenes.
import * as THREE from 'three';
// Gameplay systems first, so the dossier's source outline leads with the game's depth.
import { STAGES, stageAt, catalogFacts } from '../stages/stage-catalog.js';
import { difficultyOf, dinnerMul, scaleStage } from './difficulty.js';
import { createFarmerBrain } from '../ai/farmer-brain.js';
import { createHoundBrain } from '../ai/hound-brain.js';
import { createTurkeyController } from '../player/turkey-controller.js';
import { createPowerUps } from '../player/power-ups.js';
import { createTurkeyModel } from '../characters/turkey-model.js';
import { createFarmerModel } from '../characters/farmer-model.js';
import { createHoundModel } from '../characters/hound-model.js';
import { createOvens } from '../hazards/oven.js';
import { createRollingPots } from '../hazards/rolling-pots.js';
import { createKnives } from '../hazards/carving-knife.js';
import { createGroundHazards } from '../hazards/ground-hazards.js';
import { createScoring } from './scoring.js';
import { createHud } from '../hud/hud.js';
import { buildStage } from '../world/stage-builder.js';
import { createTitleScreen } from '../ui/title-screen.js';
import { createPauseMenu } from '../ui/pause-menu.js';
import { createEndScreen } from '../ui/end-screen.js';
import { createStageCard } from '../ui/stage-card.js';
import { createFeatherSystem } from '../effects/feathers.js';
import { createSkidMarks } from '../effects/skid-marks.js';
import { createLeafDrift } from '../effects/leaf-drift.js';
import { createAlertBubble } from '../characters/alert-bubbles.js';
// Core utilities last.
import { createRenderer } from './renderer.js';
import { createCameraRig } from './camera-rig.js';
import { createInput } from './input.js';
import { createAudio } from '../audio/audio.js';
import { loadSave, writeSave, recordRun, totalStars } from '../save/save.js';
import { TURKEY_HATS } from '../characters/turkey-hats.js';
import { PALETTE, addPart, shapes, markerMaterial } from '../world/toon-kit.js';

const MAX_LIVES = 3;
const FARMER_MODE = { PATROL: 'patrol', SUSPICIOUS: 'search', SEARCH: 'search', CHASE: 'chase', CORNER: 'chase', STUNNED: 'dazed', CAUGHT: 'chase' };

// Short spoken lines Gristle shouts, matched to his AI state (my own words, for comic character).
const GRISTLE_LINES = {
  spot: ["There's my dinner!", 'Gotcha now!', 'Get over here!', 'Supper time, bird!'],
  search: ["Where'd it get to?", 'Come out, bird...', "I know you're close.", 'Hidin\u2019, are ye?'],
  chase: ['Get back here!', "You're for the pot!", 'Run all ye like!', "C'mere, you!", 'Into the oven, bird!'],
  corner: ['Nowhere to run!', 'End of the line!', 'Dead end, bird!'],
  slip: ['Whoa\u2014!', 'Confound it!', 'Me back!'],
  singe: ['YEOW! Hot!', 'Me overalls!'],
  lose: ["Where'd it go...", 'Slippery bird.', "Lost \u2019im. Blast."],
  gotcha: ['Dinner is served!', 'Gotcha, bird!'],
};
const HOUND_LINES = ['WOOF!', 'ARF! ARF!', 'RUFF!', 'BARK!'];
// Hettie Gristle's lines (R6): the farmer's wife guards her larder with a rolling pin.
const HETTIE_LINES = {
  spot: ['Turkey in my larder!', 'Gristle! It\u2019s HERE!', 'Not my larder, bird!', 'Shoo! Stop!'],
  search: ['I heard you, dumpling...', 'Come out, now...', 'Where\u2019s that bird?'],
  chase: ['Come back here!', 'You\u2019re for the stuffing!', 'Mind my pies!'],
  corner: ['Got you now!', 'Nowhere to run, dear!'],
  lose: ['Hmph. Slippery thing.', 'Lost it. Drat.'],
};
const pickLine = (arr) => arr[Math.floor(Math.random() * arr.length)];

// The NEXT line's terrain tip while nothing hunts the turkey: the nearest floor hazard or bale stack
// a few strides ahead on the way to the exit, and how to beat it.
const TERRAIN_TIPS = {
  haywall: 'Bales \u2014 go round, hop the low ones, or flap twice',
  potLane: 'Rolling pots \u2014 time a flap (Space) to hop them',
  cans: 'Rolling cans \u2014 time a flap (Space) to hop them',
  mud: 'Mud slows you \u2014 go round, or lure Gristle in to skid',
  slick: 'Slick floor \u2014 lead Gristle over it to skid',
  rake: 'Rake \u2014 step round it, or flap (Space) over',
};
function terrainTip(stage, hayWalls, x, z) {
  const ex = stage.exit.x - x;
  const ez = stage.exit.z - z;
  const len = Math.hypot(ex, ez) || 1;
  const ahead = (px, pz) => ((px - x) * ex + (pz - z) * ez) / len > -0.5;
  let best = null;
  let bestGap = 3;
  for (const hazard of stage.hazards ?? []) {
    let gap = Infinity;
    let px = hazard.x;
    if (hazard.type === 'mud' || hazard.type === 'slick') gap = Math.hypot(x - hazard.x, z - hazard.z) - hazard.r;
    else if (hazard.type === 'rake') gap = Math.hypot(x - hazard.x, z - hazard.z) - 0.7;
    else if (hazard.type === 'potLane') {
      px = x;
      if (x > Math.min(hazard.fromX, hazard.toX) - 1 && x < Math.max(hazard.fromX, hazard.toX) + 1) gap = Math.abs(z - hazard.z);
    }
    if (gap < bestGap && ahead(px, hazard.z)) { bestGap = gap; best = hazard.type; }
  }
  for (const wall of hayWalls) {
    const px = Math.max(wall.x - wall.hw, Math.min(wall.x + wall.hw, x));
    const pz = Math.max(wall.z - wall.hd, Math.min(wall.z + wall.hd, z));
    const gap = Math.hypot(x - px, z - pz);
    if (gap < bestGap && ahead(px, pz)) { bestGap = gap; best = 'haywall'; }
  }
  if (best === 'potLane' && stage.id === 'farmhouse') best = 'cans';
  return best ? TERRAIN_TIPS[best] : null;
}

export function createGame(canvas) {
  const view = createRenderer(canvas);
  const { scene, camera } = view;
  const cameraRig = createCameraRig(camera);
  const raycaster = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const groundHit = new THREE.Vector3();
  const input = createInput(canvas);
  const save = loadSave();
  const audio = createAudio(save.settings);
  const facts = catalogFacts();

  const turkeyModel = createTurkeyModel();
  const farmerModel = createFarmerModel();
  scene.add(turkeyModel.root);
  scene.add(farmerModel.root);
  const turkeyBubble = createAlertBubble(2.3, 0.85);
  const farmerBubble = createAlertBubble(2.95, 1.0);
  // Gristle's spoken lines get their own slot beside his head, so a "!" and a shout can share a beat.
  const farmerSpeech = createAlertBubble(2.55, 0.95);
  farmerSpeech.sprite.renderOrder = 19;
  turkeyModel.root.add(turkeyBubble.sprite);
  farmerModel.root.add(farmerBubble.sprite);
  farmerModel.root.add(farmerSpeech.sprite);
  const feathers = createFeatherSystem(scene);
  const skidMarks = createSkidMarks(scene);
  const leafDrift = createLeafDrift(scene);
  const powerups = createPowerUps();
  // A glowing ground ring under the turkey while any power-up is active, tinted to the effect.
  const auraRing = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.86, 30), markerMaterial(0xffffff, 0.5));
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.07;
  auraRing.visible = false;
  auraRing.renderOrder = 1;
  scene.add(auraRing);

  // A roasting platter for the CAUGHT end-screen tableau: Wattles plonked on the tray, outraged.
  const endPlatter = new THREE.Group();
  addPart(endPlatter, shapes.cylinder(24), 0xd7dbdf, [1.05, 0.08, 0.72], [0, 0.1, 0], null, { outline: 0.03 });
  addPart(endPlatter, shapes.torus(0.12), 0xc2c7cc, [1.02, 1.02, 0.7], [0, 0.14, 0], [Math.PI / 2, 0, 0], { outline: 0.02 });
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    addPart(endPlatter, shapes.sphere(6), PALETTE.olive, [0.08, 0.05, 0.08], [Math.sin(a) * 0.82, 0.16, Math.cos(a) * 0.52], null, { outline: 0 });
  }
  endPlatter.visible = false;
  scene.add(endPlatter);

  const hudRoot = document.getElementById('hud-root');
  const hud = createHud(hudRoot, { stages: STAGES, save });
  const titleScreen = createTitleScreen(document.getElementById('title-screen'), {
    audio, save, facts, stages: STAGES,
    onStart: (index) => startRun(index),
    onEquip: (id) => { save.hat = id; writeSave(save); turkeyModel.setHat(id); },
    onEquipPlumage: (id) => { save.plumage = id; writeSave(save); turkeyModel.setPlumage(id); },
  });
  const pauseMenu = createPauseMenu(document.getElementById('pause-menu'), {
    audio, save,
    onResume: () => resume(),
    onRestart: () => { pauseMenu.hide(); startStage(current.index); },
    onQuit: () => { pauseMenu.hide(); goToTitle(); },
  });
  const endScreen = createEndScreen(document.getElementById('end-screen'), {
    audio,
    onNext: () => { endScreen.hide(); startStage(Math.min(STAGES.length - 1, current.index + 1)); },
    onRestart: () => { endScreen.hide(); startStage(current.index); },
    onQuit: () => { endScreen.hide(); goToTitle(); },
  });
  const stageCard = createStageCard(document.getElementById('stage-card'));

  let phase = 'title';
  let time = 0;
  let current = null;
  let scriptedInput = null;
  let lives = MAX_LIVES;
  let grace = 0;
  let endingTimer = 0;
  let endingEscaped = false;
  let endingReason = '';
  const decoys = [];
  const thrownCorn = [];
  let prevFarmerDist = 99;
  let closeCallCooldown = 0;
  let singeCooldown = 0;
  let ovenRiskPrompt = null;
  let houndNipCooldown = 0;
  let houndSayCooldown = 0;
  let featherLossTimer = 0;
  let pendingReveal = false;
  const hidePass = { armed: false };
  let farmerSnapshot = { chasing: false, distance: 99, detection: 0 };
  let farmerSayCooldown = 0;
  let wasHunting = false;
  let chaseShoutTimer = 0;
  let cookSayCooldown = 0;
  let cookWasHunting = false;
  let dinnerPhase = 0;
  // A recording of the run for the end-screen "what happened" chart: the farmer's gap over time and
  // marks for the key beats (spotted, hit, close call, knife dodged, hidden).
  const runLog = { samples: [], events: [] };
  let runSampleTimer = 0;

  function disposeStage(runtime) {
    if (!runtime) return;
    scene.remove(runtime.built.root);
    runtime.built.groundTexture?.dispose();
    runtime.knives.clear();
  }

  function loadStage(index) {
    disposeStage(current);
    const stage = scaleStage(stageAt(index), difficultyOf(save));
    const built = buildStage(stage);
    scene.add(built.root);
    view.setTheme(stage.theme);
    leafDrift.setTheme(stage.theme);

    const tc = createTurkeyController({ collision: built.collision, hidingSpots: built.hidingSpots }, turkeyModel);
    tc.reset(stage.start);
    const farmer = createFarmerBrain(stage, built.collision, built.pathFinder, farmerModel, built.hidingSpots);
    built.root.add(farmer.brain.sightCone);
    const ovens = createOvens(stage, built.root, built.collision);
    const pots = createRollingPots(stage, built.root);
    const ground = createGroundHazards(stage, built.root, built.collision);
    const knives = createKnives(built.root, built.collision);
    const scoring = createScoring(stage);
    turkeyModel.setHat(save.hat);
    turkeyModel.setPlumage(save.plumage);

    let hound = null;
    let houndBubble = null;
    if (stage.hound) {
      const houndModel = createHoundModel();
      built.root.add(houndModel.root);
      houndBubble = createAlertBubble(1.6, 0.8);
      houndModel.root.add(houndBubble.sprite);
      hound = createHoundBrain(stage.hound, built.collision, built.pathFinder, houndModel);
    }

    // Hettie Gristle, the farmer's wife (R6), where the stage gives her a beat (the kitchen's larder):
    // a second human seeker running the same farmer brain - patrol, "?", search, "!" chase, corner -
    // with her own sight cone and lines, slower than Gristle and armed with a rolling pin (no throws).
    let cook = null;
    let cookModel = null;
    let cookBubble = null;
    let cookSpeech = null;
    if (stage.cook) {
      cookModel = createFarmerModel({ variant: 'cook' });
      built.root.add(cookModel.root);
      cookBubble = createAlertBubble(2.95, 0.95);
      cookSpeech = createAlertBubble(2.55, 0.9);
      cookSpeech.sprite.renderOrder = 19;
      cookModel.root.add(cookBubble.sprite);
      cookModel.root.add(cookSpeech.sprite);
      cook = createFarmerBrain({ ...stage, farmer: stage.cook }, built.collision, built.pathFinder, cookModel, built.hidingSpots);
      built.root.add(cook.brain.sightCone);
    }

    const initialDist = Math.hypot(stage.start.x - stage.exit.x, stage.start.z - stage.exit.z);
    current = { index, stage, built, tc, farmer, ovens, pots, ground, knives, scoring, initialDist, hound, houndBubble, cook, cookModel, cookBubble, cookSpeech };
    cameraRig.setCollision(built.collision);
    lives = MAX_LIVES;
    grace = 0;
    decoys.length = 0;
    thrownCorn.length = 0;
    prevFarmerDist = 99;
    closeCallCooldown = 0;
    singeCooldown = 0;
    ovenRiskPrompt = null;
    pendingReveal = false;
    hidePass.armed = false;
    powerups.clear();
    auraRing.visible = false;
    farmerBubble.sprite.visible = false;
    farmerSpeech.sprite.visible = false;
    turkeyBubble.sprite.visible = false;
    skidMarks.clear();
    featherLossTimer = 0;
    farmerSnapshot = { chasing: false, distance: 99, detection: 0 };
    farmerSayCooldown = 0;
    wasHunting = false;
    chaseShoutTimer = 0;
    cookSayCooldown = 0;
    cookWasHunting = false;
    dinnerPhase = 0;
    runLog.samples.length = 0;
    runLog.events.length = 0;
    runSampleTimer = 0;

    placeTurkey();
    farmer.update(1 / 60, farmerWorld());
    if (cook) cook.update(1 / 60, farmerWorld());
    hud.setStage(stage, index);
    hud.setLives(MAX_LIVES);
    return current;
  }

  function startStage(index) {
    loadStage(index);
    // Start the chase camera already behind the turkey, not swooping across the map from the last view.
    cameraRig.setOffset(0, 9.5, 12.5);
    cameraRig.setLookAhead(5.5);
    cameraRig.follow(current.tc.state.x, current.tc.state.z, 0.016, { snap: true });
    titleScreen.hide();
    pauseMenu.hide();
    endScreen.hide();
    hudRoot.classList.remove('hidden');
    audio.resume();
    audio.startMusic();
    input.setEnabled(true);
    phase = 'playing';
    time = 0;
    stageCard.show(current.stage, current.index, STAGES.length);
  }

  function startRun(index) {
    startStage(index);
  }

  function goToTitle() {
    phase = 'title';
    input.setEnabled(false);
    audio.ovenRoar(false);
    stageCard.hide();
    hudRoot.classList.add('hidden');
    if (!current) loadStage(0);
    setupTitleView();
    titleScreen.refreshStars();
    titleScreen.show();
  }

  function setupTitleView() {
    const stage = current.stage;
    current.tc.reset(stage.start);
    current.tc.state.x = stage.start.x + 2;
    current.tc.state.z = stage.start.z - 2;
    current.tc.state.facing = 2.5;
    current.farmer.brain.x = stage.start.x - 3;
    current.farmer.brain.z = stage.start.z - 7;
    placeTurkey();
    cameraRig.setOffset(3, 6.5, 11);
    cameraRig.setLookAhead(3);
    cameraRig.follow(stage.start.x, stage.start.z - 3, 0.016, { snap: true });
    view.focusLight(stage.start.x, stage.start.z);
  }

  function placeTurkey() {
    const s = current.tc.state;
    turkeyModel.root.position.set(s.x, s.feet, s.z);
    turkeyModel.root.rotation.y = s.facing;
  }

  function farmerWorld() {
    const s = current.tc.state;
    const cloaked = powerups.cloaked;
    return {
      time,
      exit: current.stage.exit,
      decoys,
      turkey: {
        x: s.x, z: s.z, feet: s.feet, hidden: s.hidden || cloaked, noise: cloaked ? 0 : s.noise,
        speed: s.speed, vx: s.vx, vz: s.vz,
        invulnerable: grace > 0 || s.dodging || cloaked, dodging: s.dodging,
      },
    };
  }

  function nearestLandmark(x, z) {
    let best = null;
    let bestDist = Infinity;
    for (const mark of current.built.landmarks) {
      const d = Math.hypot(mark.x - x, mark.z - z);
      if (d < bestDist) { bestDist = d; best = mark; }
    }
    return best?.name ?? 'the yard';
  }

  function hitTurkey(reason, knockX = 0, knockZ = 0) {
    const s = current.tc.state;
    if (grace > 0 || s.dodging || s.hidden || phase !== 'playing') return;
    lives -= 1;
    logEvent('hit');
    grace = 1.5;
    current.scoring.bump('hits');
    current.scoring.breakStreak();
    feathers.burst(s.x, 0.9, s.z, 12, 3.5);
    audio.play('hit');
    cameraRig.addShake(0.8);
    turkeyBubble.show('ouch', 1);
    current.tc.stun(0.5, knockX, knockZ);
    if (lives <= 0) finishRun(false, reason);
    else hud.callout('OUCH!  -1', 'bad', 1100);
  }

  function handleGrab(by = current.farmer, who = null) {
    const s = current.tc.state;
    if (grace > 0 || s.dodging || s.hidden || phase !== 'playing') return;
    lives -= 1;
    logEvent('hit');
    current.scoring.breakStreak();
    feathers.burst(s.x, 0.9, s.z, 16, 4);
    audio.play('hit');
    cameraRig.addShake(1);
    if (lives <= 0) {
      const landmark = nearestLandmark(s.x, s.z);
      const metres = Math.round(Math.hypot(s.x - current.stage.exit.x, s.z - current.stage.exit.z));
      finishRun(false, who ? `${who}\u2019s rolling pin got you by ${landmark}, ${metres} m from ${current.stage.exit.label}.` : `Grabbed by ${landmark}, ${metres} m from ${current.stage.exit.label}.`);
    } else {
      grace = 1.8;
      const away = Math.atan2(s.x - by.brain.x, s.z - by.brain.z);
      current.tc.stun(0.5, Math.sin(away) * 5, Math.cos(away) * 5);
      by.stun('stunned');
      turkeyBubble.show('whoa', 1.2);
      hud.callout(who ? `BONKED BY ${who.toUpperCase()}!  -1` : 'WRIGGLED FREE!  -1', 'warn', 1200);
    }
  }

  function finishRun(escaped, reason) {
    if (phase === 'ending' || phase === 'end') return;
    phase = 'ending';
    auraRing.visible = false;
    endingEscaped = escaped;
    endingReason = reason ?? '';
    endingTimer = escaped ? 1.5 : 1.8;
    input.setEnabled(false);
    audio.ovenRoar(false);
    const s = current.tc.state;
    if (escaped) {
      current.scoring.markEscaped();
      // Comic payoff: strike the night's menu off the kitchen chalkboard.
      current.built.dynamics?.chalkboard?.crossOut();
      current.tc.celebrate();
      feathers.burst(s.x, 1.2, s.z, 20, 5);
      hud.callout('ESCAPED!', 'good', 1600);
    } else {
      current.tc.setCaught();
      current.farmer.celebrate();
      farmerSpeech.say(pickLine(GRISTLE_LINES.gotcha), 2.6, 1, { side: 'right', style: 'shout' });
      cameraRig.addShake(1.2);
      hud.callout('CAUGHT!', 'bad', 1600);
    }
  }

  /**
   * Poses a comic end-of-run tableau around a clear point and frames it into the left of the screen,
   * so it reads beside the end-screen panel (which sits on the right). On an escape, Wattles bounds
   * away and Gristle lies face down in the mud; on a catch, Wattles sits outraged on the roasting
   * platter while Gristle grins over him with knife and fork.
   */
  function endTableau(escaped, center) {
    const cx = center.x;
    const cz = center.z;
    const tcs = current.tc.state;
    // The tableau is Gristle's moment: Hettie (if this stage has her) steps out of the frame.
    if (current.cookModel) { current.cookModel.root.visible = false; current.cook.brain.sightCone.visible = false; }
    if (escaped) {
      endPlatter.visible = false;
      tcs.x = cx + 1.0; tcs.z = cz - 0.9; tcs.facing = 2.5; tcs.feet = 0.5;
      turkeyModel.update(1 / 60, { speed: 7, time, sprinting: true, celebrating: true, lookYaw: -0.5 });
      placeTurkey();
      current.farmer.poseForShot({ x: cx - 1.9, z: cz + 1.2, facing: 0.5, state: 'STUNNED', mood: 'calm', action: 'faceplant', speed: 0 }, time);
      feathers.burst(cx + 1.0, 1.5, cz - 0.9, 10, 3);
      for (let i = 0; i < 4; i += 1) feathers.update(1 / 60);
    } else {
      endPlatter.position.set(cx + 0.6, 0, cz + 0.1);
      endPlatter.visible = true;
      tcs.x = cx + 0.6; tcs.z = cz + 0.1; tcs.facing = 1.2; tcs.feet = 0.2;
      turkeyModel.update(1 / 60, { speed: 0, time, panic: 1, lookYaw: -0.7 });
      placeTurkey();
      current.farmer.poseForShot({ x: cx - 1.7, z: cz - 0.2, facing: 0.7, state: 'CAUGHT', mood: 'happy', action: 'feast', fork: true, speed: 0 }, time);
      farmerBubble.sprite.visible = false;
      farmerSpeech.say('Dinner is served!', 9, 0.9);
      farmerSpeech.update(0.3, time);
    }
    cameraRig.frame([cx + 6.4, 3.3, cz + 6.4], [cx + 2.6, 1.15, cz - 0.4]);
    view.focusLight(cx, cz);
  }

  function showEndScreen() {
    phase = 'end';
    const stage = current.stage;
    const score = Math.round(current.scoring.score);
    const stars = current.scoring.stars();
    const prevStars = totalStars(save);
    const isBest = recordRun(save, stage.id, score, stars, endingEscaped);
    // A hat unlocks when the escape pushes the star total past its threshold.
    let unlock = null;
    if (endingEscaped) {
      const newStars = totalStars(save);
      const gained = TURKEY_HATS.find((hat) => hat.stars > prevStars && hat.stars <= newStars);
      if (gained) unlock = gained.name;
      save.hat = save.hat; // hats unlock purely by star total; selection persists
      writeSave(save);
    }
    // Pose the comic payoff behind the panel, around a clear open spot picked per stage (endScene),
    // so no pose ever intersects a fence, wall or prop (P2).
    endTableau(endingEscaped, current.stage.endScene ?? { x: stage.start.x, z: stage.start.z });
    hudRoot.classList.add('hidden');
    // Badges earned this run, with our own names.
    const st = current.scoring.stats;
    const badgeDefs = [
      { name: 'Ghost', when: endingEscaped && st.spotted === 0 },
      { name: 'Untouched', when: endingEscaped && st.hits === 0 },
      { name: 'Daredevil', when: current.scoring.closeCalls >= 5 },
      { name: 'Beat the Bell', when: current.scoring.beatDinner },
      { name: 'Gristle Flambé', when: st.farmerSinged > 0 },
      { name: 'Flame Threader', when: (st.ovenDashes ?? 0) > 0 },
      { name: 'Blade Dancer', when: st.knivesDodged >= 3 },
      { name: 'Banana Peel', when: st.farmerSlips > 0 },
      { name: 'Forager', when: st.corn >= 5 },
    ];
    const badges = badgeDefs.filter((b) => b.when).map((b) => b.name);
    // A rank title of our own, from how the run went (R4).
    const RANKS_WIN = ['Plucky Runner', 'Scraped By', 'Slippery Bird', 'Ghost of the Feast'];
    const rank = endingEscaped ? (RANKS_WIN[stars] ?? RANKS_WIN[RANKS_WIN.length - 1]) : 'One for the Platter';
    endScreen.show({
      escaped: endingEscaped,
      stageName: stage.name,
      stageIndex: current.index,
      stageCount: STAGES.length,
      score,
      best: save.best[stage.id] ?? score,
      isBest,
      stars,
      rank,
      badgeTotal: badgeDefs.length,
      breakdown: current.scoring.breakdown(),
      goals: current.scoring.goals.map((goal) => ({ text: goal.text, points: goal.points, done: goal.done, failed: goal.failed, main: Boolean(goal.main) })),
      reason: endingReason,
      unlock,
      badges,
      runLog: { samples: runLog.samples.slice(), events: runLog.events.slice() },
      hasNext: current.index < STAGES.length - 1,
    });
    titleScreen.refreshStars();
  }

  function pause() {
    if (phase !== 'playing') return;
    phase = 'paused';
    input.setEnabled(false);
    pauseMenu.show();
  }

  function resume() {
    if (phase !== 'paused') return;
    pauseMenu.hide();
    // Drop any key press still queued from the pause itself (a slow frame can leave the Esc that
    // opened the menu unread), so it cannot re-open the menu the moment play resumes.
    input.endFrame();
    input.setEnabled(true);
    phase = 'playing';
  }

  function spawnThrownCorn(x, z) {
    const group = new THREE.Group();
    addPart(group, shapes.capsule(), PALETTE.gold, [0.11, 0.15, 0.11], [0, 0.2, 0], null, { outline: 0.02 });
    group.position.set(x, 0, z);
    current.built.root.add(group);
    thrownCorn.push({ group, life: 5 });
  }

  /** Throws a corn decoy: a noise point the farmer and hound investigate, plus a short-lived cob. */
  function doThrow(point) {
    audio.play('throwCorn');
    decoys.push({ x: point.x, z: point.z, life: 5 });
    spawnThrownCorn(point.x, point.z);
  }

  /** Projects the mouse onto the ground plane, for aiming a corn throw. */
  function groundPointFromMouse(mouse) {
    raycaster.setFromCamera({ x: mouse.ndcX, y: mouse.ndcY }, camera);
    return raycaster.ray.intersectPlane(groundPlane, groundHit) ? { x: groundHit.x, z: groundHit.z } : null;
  }

  /** Gristle shouts a short line matched to his state, with a cooldown so he is not a chatterbox. */
  function farmerSay(key, seconds = 1.9) {
    if (farmerSayCooldown > 0) return;
    const hot = key === 'spot' || key === 'chase' || key === 'corner';
    farmerSpeech.say(pickLine(GRISTLE_LINES[key]), seconds, 1, { side: 'right', style: hot ? 'shout' : 'plain' });
    farmerSayCooldown = seconds + 0.3;
  }

  /** Hettie's line for her state (her bubble opens to the left so it never collides with Gristle's). */
  function cookSay(key, seconds = 1.8) {
    if (!current?.cookSpeech || cookSayCooldown > 0) return;
    const hot = key === 'spot' || key === 'chase' || key === 'corner';
    current.cookSpeech.say(pickLine(HETTIE_LINES[key]), seconds, 0.95, { side: 'left', style: hot ? 'shout' : 'plain' });
    cookSayCooldown = seconds + 0.5;
  }

  /** Records a beat on the run timeline for the end-screen chart. */
  function logEvent(type) {
    if (current && runLog.events.length < 48) runLog.events.push({ t: current.scoring.time, type });
  }

  function updatePlaying(dt) {
    const stage = current.stage;
    const { tc, farmer, ovens, pots, ground, knives, scoring } = current;
    const s = tc.state;
    const control = scriptedInput ?? input;
    scoring.tick(dt);
    if (grace > 0) grace -= dt;
    if (closeCallCooldown > 0) closeCallCooldown -= dt;
    if (singeCooldown > 0) singeCooldown -= dt;
    if (houndNipCooldown > 0) houndNipCooldown -= dt;
    if (houndSayCooldown > 0) houndSayCooldown -= dt;
    if (farmerSayCooldown > 0) farmerSayCooldown -= dt;
    if (chaseShoutTimer > 0) chaseShoutTimer -= dt;

    // Dinner clock: Gristle winds up in stages as the dinner bell nears, then boils over at the bell.
    const dinnerFrac = 1 - scoring.dinnerLeft / scoring.dinnerTotal;
    const phaseWant = dinnerFrac >= 1 ? 3 : dinnerFrac >= 0.8 ? 2 : dinnerFrac >= 0.55 ? 1 : 0;
    const DINNER_MUL = dinnerMul(current.stage.difficulty);
    if (phaseWant > dinnerPhase) {
      dinnerPhase = phaseWant;
      const lines = [null,
        { text: 'DINNER PREP \u2014 he quickens', kind: 'warn' },
        { text: 'DINNER RUSH \u2014 Gristle speeds up!', kind: 'bad' },
        { text: "DINNER TIME \u2014 he's frantic!", kind: 'bad' },
      ];
      hud.callout(lines[phaseWant].text, lines[phaseWant].kind, 1500);
      audio.play(phaseWant >= 2 ? 'alert' : 'question');
    }
    farmer.brain.speedMul = DINNER_MUL[dinnerPhase];

    // Panic eases up when the farmer is close and hunting.
    const panicTarget = farmerSnapshot.chasing ? Math.max(0, 1 - farmerSnapshot.distance / 8) : farmerSnapshot.detection * 0.5;
    const speedScale = ground.turkeySpeedScale(s.x, s.z) * powerups.speedScale;
    const turkeyEvents = tc.update(dt, control, { time, allowInput: phase === 'playing', speedScale, panicTarget, revealHide: pendingReveal, threat: { x: farmer.brain.x, z: farmer.brain.z } });
    pendingReveal = false;
    powerups.update(dt);
    if (powerups.holdsStamina) s.stamina = 1;
    placeTurkey();

    if (turkeyEvents.footstep) audio.play('step');
    if (turkeyEvents.jumped) { audio.play('flap'); feathers.burst(s.x, 0.95, s.z, 3, 2.2); }
    if (turkeyEvents.dodged) audio.play('dodge');
    if (turkeyEvents.hid) { audio.play('hide'); turkeyBubble.hide(); logEvent('hidden'); }
    if (turkeyEvents.threwCorn) doThrow(turkeyEvents.threwCorn);
    if (control.mouse.clicked) {
      const point = groundPointFromMouse(control.mouse);
      if (point) {
        const thrown = tc.throwCornAt(point.x, point.z);
        if (thrown) doThrow(thrown);
      }
    }

    for (let index = decoys.length - 1; index >= 0; index -= 1) {
      decoys[index].life -= dt;
      if (decoys[index].life <= 0) decoys.splice(index, 1);
    }
    for (let index = thrownCorn.length - 1; index >= 0; index -= 1) {
      const corn = thrownCorn[index];
      corn.life -= dt;
      corn.group.position.y = 0.2 + Math.max(0, corn.life - 4) * 2;
      if (corn.life <= 0) { current.built.root.remove(corn.group); thrownCorn.splice(index, 1); }
    }

    // Farmer AI.
    const farmerEvents = farmer.update(dt, farmerWorld());
    if (farmerEvents.alert) {
      audio.play('alert');
      farmerSay('spot', 1.7);
      scoring.bump('spotted');
      logEvent('spotted');
      hud.callout('SPOTTED!', 'bad', 1100);
      s.spottedFlash = 0.5;
      // With a hound in the stage, Gristle whistles it in to help run the turkey down.
      if (current.hound) { audio.play('whistle'); if (houndSayCooldown <= 0) { current.houndBubble.say(pickLine(HOUND_LINES), 1.1); houndSayCooldown = 2.2; } }
    }
    if (farmerEvents.shout) audio.play('shout');
    if (farmerEvents.question) { audio.play('question'); farmerSay('search', 1.8); }
    if (farmerEvents.windup) audio.play('shout');
    if (farmerEvents.cornered) { farmerSay('corner', 1.6); hud.callout('CORNERED!', 'warn', 1000); }
    if (farmerEvents.threwKnife) { knives.throwKnife(farmerEvents.threwKnife.x, farmerEvents.threwKnife.z, farmerEvents.threwKnife.dirX, farmerEvents.threwKnife.dirZ); audio.play('knifeWhoosh'); }
    if (farmerEvents.checkSpot) {
      if (s.hidden && Math.hypot(s.x - farmerEvents.checkSpot.x, s.z - farmerEvents.checkSpot.z) < farmerEvents.checkSpot.r + 0.6) {
        pendingReveal = true;
        farmer.alertTo(s.x, s.z);
        hud.callout('FOUND!', 'bad', 1000);
      }
    }
    if (farmerEvents.grab) handleGrab();

    // Hettie, the second human seeker (R6): the same readable states as Gristle, her own lines.
    if (current.cook) {
      const cook = current.cook;
      cook.brain.speedMul = DINNER_MUL[dinnerPhase];
      const cookEvents = cook.update(dt, farmerWorld());
      if (cookSayCooldown > 0) cookSayCooldown -= dt;
      if (cookEvents.alert) {
        audio.play('alert');
        current.cookBubble.show('alert', 1.4);
        cookSay('spot', 1.6);
        scoring.bump('spotted');
        logEvent('spotted');
        hud.callout('HETTIE SPOTTED YOU!', 'bad', 1100);
        s.spottedFlash = 0.5;
      }
      if (cookEvents.question) { audio.play('question'); current.cookBubble.show('question', 1.6); cookSay('search', 1.8); }
      if (cookEvents.windup) audio.play('shout');
      if (cookEvents.cornered) cookSay('corner', 1.5);
      if (cookEvents.checkSpot && s.hidden && Math.hypot(s.x - cookEvents.checkSpot.x, s.z - cookEvents.checkSpot.z) < cookEvents.checkSpot.r + 0.6) {
        pendingReveal = true;
        cook.alertTo(s.x, s.z);
        hud.callout('FOUND!', 'bad', 1000);
      }
      if (cookEvents.grab) handleGrab(cook, 'Hettie');
      const cookHunting = cook.brain.state === 'CHASE' || cook.brain.state === 'CORNER';
      if (cookHunting && cookSayCooldown <= 0 && Math.random() < dt * 0.4) cookSay('chase', 1.5);
      if (cookWasHunting && !cookHunting && cook.brain.state !== 'STUNNED') cookSay('lose', 1.6);
      cookWasHunting = cookHunting;
    }

    // The hound, when the stage has one: he helps corner and grabs on contact.
    const farmerChasing = farmer.brain.state === 'CHASE' || farmer.brain.state === 'CORNER';
    if (current.hound) {
      const houndEvents = current.hound.update(dt, {
        time,
        turkey: { x: s.x, z: s.z, hidden: s.hidden || powerups.cloaked, noise: powerups.cloaked ? 0 : s.noise, invulnerable: grace > 0 || s.dodging || powerups.cloaked, dodging: s.dodging },
        farmerChasing,
        decoys,
      });
      if (houndEvents.bark) { audio.play('bark'); if (houndSayCooldown <= 0) { current.houndBubble.say(pickLine(HOUND_LINES), 1.1); houndSayCooldown = 2.2; } }
      // The hound harasses: a nip trips the turkey (a brief stumble that lets Gristle close in), but
      // only the farmer actually catches you, so two pursuers stay fair.
      if (houndEvents.grab && houndNipCooldown <= 0 && grace <= 0 && !s.dodging && !s.hidden) {
        houndNipCooldown = 1.3;
        const away = Math.atan2(s.x - current.hound.brain.x, s.z - current.hound.brain.z);
        current.tc.stun(0.32, Math.sin(away) * 3, Math.cos(away) * 3);
        feathers.puff(s.x, 0.3, s.z, 6);
        scoring.breakStreak();
        audio.play('bark');
        hud.callout('NIPPED!', 'warn', 700);
      }
      current.houndBubble.update(dt, time);
    }

    // Hazards.
    ovens.update(dt, time);
    pots.update(dt, time);
    const turkeyHazardState = { x: s.x, z: s.z, feet: s.feet, invulnerable: grace > 0 || s.dodging };
    const groundEvents = ground.update(dt, time, {
      turkey: turkeyHazardState,
      farmer: { x: farmer.brain.x, z: farmer.brain.z },
      farmerSpeed: farmer.brain.speed,
    });
    if (groundEvents.farmerSlipped) {
      farmer.stun('slip');
      scoring.bump('farmerSlips');
      feathers.puff(farmer.brain.x, 0.2, farmer.brain.z, 8);
      skidMarks.spawn(farmer.brain.x, farmer.brain.z, farmer.brain.facing);
      audio.play('slip');
      farmerSay('slip', 1.4);
      hud.callout('HE SLIPPED!', 'good', 1100);
    }
    if (groundEvents.turkeyBonk) { hitTurkey('Knocked silly by a rake.', groundEvents.turkeyBonk.knockX, groundEvents.turkeyBonk.knockZ); turkeyBubble.show('ouch', 1); }

    // Oven blasts.
    audio.ovenRoar(ovens.phaseNear(s.x, s.z, 22) === 'blast');
    if (ovens.blastingAt(s.x, s.z)) hitTurkey('Roasted by the oven blast.');
    if (singeCooldown <= 0 && ovens.blastingAt(farmer.brain.x, farmer.brain.z)) {
      farmer.stun('singed');
      scoring.bump('farmerSinged');
      feathers.puff(farmer.brain.x, 0.3, farmer.brain.z, 10);
      singeCooldown = 3;
      farmerSay('singe', 1.5);
      hud.callout('ROASTED HIM!', 'good', 1200);
    }
    // The risk-or-safe choice at the oven (R2): dashing through the lane in the gap pays a bonus.
    const risk = ovens.sampleRisk(s.x, s.z, time);
    ovenRiskPrompt = risk.prompt;
    if (risk.bonus > 0) {
      scoring.bump('ovenDashes');
      const pts = scoring.closeCall(risk.bonus);
      hud.callout(`THREADED THE BLAST  +${pts}`, 'good', 1200);
      audio.play('closeCall');
      logEvent('close');
      cameraRig.addShake(0.25);
    }

    // Rolling pots.
    const potEvent = pots.sample(turkeyHazardState);
    if (potEvent?.hit) hitTurkey('Flattened by a rolling pot.', potEvent.knockX, potEvent.knockZ);
    else if (potEvent?.hopped) { scoring.bump('potsHopped'); hud.callout('HOP!', 'good', 700); }

    // Knives.
    for (const event of knives.update(dt, turkeyHazardState)) {
      if (event.type === 'hit') hitTurkey('Pinned by the carving knife.');
      else if (event.type === 'thunk') audio.play('knifeThud');
      else if (event.type === 'nearMiss' && closeCallCooldown <= 0) {
        scoring.bump('knivesDodged');
        const pts = scoring.closeCall(160);
        hud.callout(`KNIFE DODGED  +${pts}`, 'good', 1100);
        audio.play('closeCall');
        logEvent('knife');
        cameraRig.addShake(0.3);
        closeCallCooldown = 0.8;
      }
    }

    // Corn pickups.
    for (const corn of current.built.corn) {
      if (!corn.taken && Math.hypot(s.x - corn.x, s.z - corn.z) < 0.95) {
        corn.taken = true;
        corn.group.visible = false;
        scoring.pickCorn();
        tc.addCorn(1);
        audio.play('pickup');
      }
    }

    // Power-up pickups: bob and spin, and grant their effect on contact.
    for (const pu of current.built.powerUps) {
      if (pu.taken) {
        if (pu.group.visible) pu.group.visible = false;
        continue;
      }
      pu.bob.rotation.y += dt * 2.2;
      pu.bob.position.y = 0.95 + Math.sin(time * 3 + pu.x) * 0.12;
      if (Math.hypot(s.x - pu.x, s.z - pu.z) < 1.1) {
        pu.taken = true;
        pu.group.visible = false;
        const def = powerups.activate(pu.type);
        scoring.bump('powerups');
        audio.play('powerup');
        feathers.burst(pu.x, 1.0, pu.z, 14, 3.8);
        hud.callout(def.blurb, 'good', 1300);
      }
    }

    // Power-up aura: a pulsing ground ring under the turkey while an effect is live.
    if (powerups.any) {
      auraRing.visible = true;
      auraRing.position.set(s.x, 0.07, s.z);
      auraRing.material.color.setHex(powerups.auraColor);
      auraRing.material.opacity = 0.42 + Math.sin(time * 10) * 0.16;
      const pulse = 1 + Math.sin(time * 8) * 0.09;
      auraRing.scale.set(pulse, pulse, pulse);
    } else {
      auraRing.visible = false;
    }

    // Close call when the farmer nearly had the turkey and it slipped away.
    const dist = farmer.brain.distance;
    const chasing = farmer.brain.state === 'CHASE' || farmer.brain.state === 'CORNER';
    if (chasing && !(grace > 0) && dist < 2.4 && dist > prevFarmerDist + 0.001 && closeCallCooldown <= 0) {
      const pts = scoring.closeCall(140);
      hud.callout(`CLOSE CALL  +${pts}`, 'good', 1000);
      audio.play('closeCall');
      logEvent('close');
      closeCallCooldown = 1.6;
    }
    prevFarmerDist = dist;

    // Comic panic: the turkey sheds a feather or two when sprinting with the farmer right behind.
    if (featherLossTimer > 0) featherLossTimer -= dt;
    if (s.sprinting && chasing && dist < 6 && featherLossTimer <= 0) {
      feathers.burst(s.x, 0.85, s.z, 2, 1.6);
      featherLossTimer = 0.33;
    }

    // Sneaking past while hidden.
    if (s.hidden) {
      if (!chasing && dist < 4.2) hidePass.armed = true;
      if (hidePass.armed && dist > 7 && !chasing) {
        scoring.bump('hiddenPasses');
        const pts = scoring.closeCall(120);
        hud.callout(`SNUCK PAST  +${pts}`, 'good', 1100);
        hidePass.armed = false;
      }
    } else {
      hidePass.armed = false;
    }

    // Reached the exit.
    const exitDist = Math.hypot(s.x - stage.exit.x, s.z - stage.exit.z);
    if (exitDist < stage.exit.w * 0.6) { finishRun(true); }

    farmerSnapshot = { chasing, distance: dist, detection: farmer.brain.detection };

    // Gristle shouts now and then while hunting, and grumbles when he loses the turkey.
    if (chasing && chaseShoutTimer <= 0) { farmerSay('chase', 1.5); chaseShoutTimer = 3.4 + Math.random() * 2; }
    if (wasHunting && !chasing && farmer.brain.state !== 'STUNNED') farmerSay('lose', 1.7);
    wasHunting = chasing;

    // Sample the farmer's gap for the end-screen "what happened" chart.
    runSampleTimer -= dt;
    if (runSampleTimer <= 0) {
      if (runLog.samples.length < 260) runLog.samples.push({ t: scoring.time, gap: Math.min(30, dist) });
      runSampleTimer = 0.2;
    }

    // Camera and light.
    cameraRig.setOffset(0, 9.5, 12.5);
    cameraRig.setLookAhead(5.5);
    cameraRig.follow(s.x, s.z, dt, { pull: chasing ? 0.12 : 0, leadX: s.vx * 0.15 });
    view.focusLight(s.x, s.z);

    updateHud();
    if (control.pressed('Escape') || control.pressed('KeyP')) pause();
  }

  function updateEnding(dt) {
    const s = current.tc.state;
    current.tc.update(dt, input, { time, allowInput: false });
    placeTurkey();
    current.farmer.update(dt, farmerWorld());
    if (current.hound) {
      current.hound.update(dt, { time, turkey: { x: s.x, z: s.z, hidden: true, noise: 0, invulnerable: true, dodging: false }, farmerChasing: false, decoys: [] });
      current.houndBubble.update(dt, time);
    }
    cameraRig.follow(s.x, s.z, dt, { pull: 0.2 });
    view.focusLight(s.x, s.z);
    endingTimer -= dt;
    if (endingTimer <= 0) showEndScreen();
  }

  function updateTitle(dt) {
    const stage = current.stage;
    current.tc.update(dt, input, { time, allowInput: false });
    placeTurkey();
    current.farmer.update(dt, {
      time, exit: stage.exit, decoys: [],
      turkey: { x: stage.start.x, z: stage.start.z, feet: 0, hidden: true, noise: 0, speed: 0, vx: 0, vz: 0, invulnerable: true, dodging: false },
    });
    cameraRig.follow(stage.start.x, stage.start.z - 3, dt);
    view.focusLight(stage.start.x, stage.start.z);
  }

  function updateHud() {
    const { scoring, farmer, tc, stage, built } = current;
    const s = tc.state;
    const metresToExit = Math.hypot(s.x - stage.exit.x, s.z - stage.exit.z);
    const goalState = new Map();
    for (const goal of scoring.goals) goalState.set(goal.id, { done: goal.done, failed: goal.failed });
    const warnings = [];
    const ovenPhase = current.ovens.phaseNear(s.x, s.z, 18);
    if (ovenPhase === 'blast') warnings.push({ text: 'OVEN HOT', kind: 'bad' });
    else if (ovenPhase === 'tell') warnings.push({ text: 'OVEN WARMING', kind: 'warn' });
    if (ovenRiskPrompt) warnings.push({ text: `BLAST IN ${Math.ceil(ovenRiskPrompt.ttb)}`, kind: 'warn' });
    if (current.knives.anyActive || (current.stage.farmer.throws && farmer.brain.action === 'windup')) warnings.push({ text: 'KNIFE!', kind: 'bad' });
    if (farmer.brain.state === 'CORNER') warnings.push({ text: 'CORNERED', kind: 'bad' });

    // The NEXT tip: name the coming danger and how to beat it.
    let nextTip;
    const cookChasing = current.cook && (current.cook.brain.state === 'CHASE' || current.cook.brain.state === 'CORNER');
    if (ovenRiskPrompt) nextTip = `Oven blast in ${Math.ceil(ovenRiskPrompt.ttb)}s \u2014 WAIT or DASH THROUGH (RISKY +300)`;
    else if (current.knives.anyActive || (stage.farmer.throws && farmer.brain.action === 'windup')) nextTip = 'Carving knife \u2014 dodge (J) or flap (Space)';
    else if (ovenPhase === 'blast') nextTip = 'Oven blast \u2014 stay out of the flames';
    else if (ovenPhase === 'tell') nextTip = 'Oven heating \u2014 it is about to blast';
    else if (farmer.brain.state === 'CORNER') nextTip = 'Cornered \u2014 juke past or throw corn (Q)';
    else if (cookChasing) nextTip = 'Hettie and her rolling pin \u2014 outrun her, she is slower';
    else if (current.hound && current.hound.brain.state === 'CHASE') nextTip = 'Hound on your tail \u2014 lose him in cover';
    else if (farmer.brain.state === 'CHASE') nextTip = 'Chased \u2014 sprint (Shift), flap (Space) over obstacles';
    else if (farmer.brain.state === 'SEARCH' || farmer.brain.state === 'SUSPICIOUS') nextTip = 'He is searching \u2014 hide (E) or slip away';
    else {
      current.hayWalls ??= current.built.collision.tagged('haywall');
      nextTip = terrainTip(stage, current.hayWalls, s.x, s.z) ?? `Make for ${stage.exit.label} \u2014 peck corn, mind the dangers`;
    }
    hud.update({
      score: scoring.score,
      streak: scoring.streak,
      lives,
      stageIndex: current.index,
      stageCount: STAGES.length,
      stageName: stage.name,
      exitLabel: stage.exit.label,
      metresToExit,
      progress: Math.max(0, Math.min(1, 1 - metresToExit / current.initialDist)),
      dinnerLeft: Math.max(0, scoring.dinnerLeft),
      dinnerPhase,
      farmerState: farmer.stateLabel,
      farmerMode: FARMER_MODE[farmer.brain.state] ?? 'patrol',
      farmerDistance: farmer.brain.distance,
      detection: farmer.brain.detection,
      stamina: s.stamina,
      corn: s.corn,
      hidden: s.hidden,
      sprinting: s.sprinting,
      dodgeReady: s.dodgeCooldown <= 0,
      nextTip,
      goalState,
      warnings,
      powerups: powerups.list(),
      turkey: { x: s.x, z: s.z, hidden: s.hidden },
      farmer: { x: farmer.brain.x, z: farmer.brain.z, facing: farmer.brain.facing, chasing: farmer.brain.state === 'CHASE' || farmer.brain.state === 'CORNER', searching: farmer.brain.state === 'SEARCH' || farmer.brain.state === 'SUSPICIOUS' },
      hound: current.hound ? { x: current.hound.brain.x, z: current.hound.brain.z, chasing: current.hound.brain.state === 'CHASE' } : null,
      cook: current.cook && !current.cookHidden ? { x: current.cook.brain.x, z: current.cook.brain.z, state: current.cook.brain.state, chasing: current.cook.brain.state === 'CHASE' || current.cook.brain.state === 'CORNER' } : null,
      cornPickups: built.corn,
      powerPickups: built.powerUps,
    });
  }

  let last = performance.now();
  /**
   * Ticks Gristle's two bubbles; while he is speaking, his "!" or "?" steps aside to the other side
   * of his head from the speech bubble, so both read.
   */
  function updateFarmerBubbles(dt) {
    const speaking = farmerSpeech.sprite.visible;
    farmerBubble.setAnchorX(!speaking ? 0.5 : farmerSpeech.side === 'left' ? -0.04 : 1.04);
    farmerBubble.update(dt, time);
    farmerSpeech.update(dt, time);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    time += dt;
    if (phase === 'playing') updatePlaying(dt);
    else if (phase === 'ending') updateEnding(dt);
    else if (phase === 'title') updateTitle(dt);
    if (phase === 'title' || phase === 'paused' || phase === 'end') auraRing.visible = false;
    // Ambient leaves drift only in the live scenes, never in a frozen screenshot ('shot').
    const leavesLive = phase === 'playing' || phase === 'title' || phase === 'ending';
    leafDrift.setShown(leavesLive);
    if (leavesLive && current) leafDrift.update(dt, current.tc.state.x, current.tc.state.z, time);
    if (phase !== 'paused' && phase !== 'end') {
      feathers.update(dt);
      skidMarks.update(dt);
      turkeyBubble.update(dt, time);
      updateFarmerBubbles(dt);
      if (current?.cookBubble) { current.cookBubble.update(dt, time); current.cookSpeech.update(dt, time); }
    }
    view.render();
    input.endFrame();
  }

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    view.resize(width, height);
  }

  function startLoop() {
    last = performance.now();
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  window.addEventListener('keydown', (event) => {
    if ((event.code === 'Escape' || event.code === 'KeyP')) {
      if (phase === 'playing') pause();
      else if (phase === 'paused') resume();
    }
  });
  window.addEventListener('pointerdown', () => audio.resume(), { once: true });
  // Pause when the tab is hidden (another tab, a minimised window) or the window loses focus (an
  // alt-tab), so a run never plays on unseen, and keep the browser's context menu from popping over
  // the game on a stray right-click mid-run.
  document.addEventListener('visibilitychange', () => { if (document.hidden && phase === 'playing') pause(); });
  window.addEventListener('blur', () => { if (phase === 'playing') pause(); });
  window.addEventListener('contextmenu', (event) => { if (phase === 'playing' || phase === 'paused') event.preventDefault(); });

  function buildFakeInput(spec) {
    const down = new Set(spec.down ?? []);
    const press = new Set(spec.press ?? []);
    return {
      moveAxis: () => spec.axis ?? { x: 0, z: 0 },
      sprintHeld: () => Boolean(spec.sprint),
      isDown: (code) => down.has(code),
      pressed: (code) => press.has(code),
      released: () => false,
      mouse: { x: 0, y: 0, ndcX: 0, ndcY: 0, down: false, clicked: false },
    };
  }

  function poseTurkey(desc) {
    const s = current.tc.state;
    s.x = desc.x;
    s.z = desc.z;
    s.facing = desc.facing ?? Math.PI;
    s.feet = desc.feet ?? 0;
    s.hidden = Boolean(desc.hidden);
    s.sprinting = Boolean(desc.sprinting);
    s.speed = desc.speed ?? 0;
    if (desc.corn !== undefined) s.corn = desc.corn;
    for (let index = 0; index < 8; index += 1) {
      turkeyModel.update(1 / 60, {
        speed: desc.speed ?? 0, time, sprinting: Boolean(desc.sprinting),
        airborne: Boolean(desc.airborne), rising: Boolean(desc.rising),
        panic: desc.panic ?? 0, dodging: Boolean(desc.dodging), hidden: Boolean(desc.hidden),
      });
    }
    placeTurkey();
  }

  return {
    startLoop,
    resize,
    goToTitle,
    get phase() { return phase; },
    // Shot API (used by shots.js for the deterministic screenshot scenes).
    shot: {
      view, cameraRig, hud, scene, audio, input,
      models: { turkeyModel, farmerModel, turkeyBubble, farmerBubble, farmerSpeech },
      updateFarmerBubbles: (dt) => updateFarmerBubbles(dt),
      feathers,
      loadStage,
      startStage: (index) => startStage(index),
      poseTurkey,
      poseFarmer: (desc) => current.farmer.poseForShot(desc, time),
      endTableau: (escaped, center) => endTableau(escaped, center),
      activatePower: (id) => powerups.activate(id),
      poseAura: (hex, x, z) => {
        auraRing.visible = true;
        auraRing.position.set(x, 0.07, z);
        auraRing.material.color.setHex(hex);
        auraRing.material.opacity = 0.5;
        auraRing.scale.set(1, 1, 1);
      },
      /** Spawns a posed hound model in the current scene (for stages without one, e.g. the title). */
      spawnHound: () => {
        const houndModel = createHoundModel();
        current.built.root.add(houndModel.root);
        const bubble = createAlertBubble(1.6, 0.8);
        houndModel.root.add(bubble.sprite);
        return {
          bubble,
          poseForShot: (desc, t) => {
            houndModel.root.position.set(desc.x, 0, desc.z);
            houndModel.root.rotation.y = desc.facing ?? 0;
            houndModel.update(1 / 60, { speed: desc.speed ?? 0, time: t, action: desc.action ?? 'sniff' });
          },
        };
      },
      /** Paints a warm golden-hour sky (low sun, soft clouds) as the scene background for a shot. */
      goldenSky: (sunX = 0.66, sunY = 0.46) => {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 320;
        const g = canvas.getContext('2d');
        const grad = g.createLinearGradient(0, 0, 0, 320);
        grad.addColorStop(0, '#53639e');
        grad.addColorStop(0.34, '#9f7fb0');
        grad.addColorStop(0.58, '#e89f6e');
        grad.addColorStop(0.8, '#f6c477');
        grad.addColorStop(1, '#f7dca0');
        g.fillStyle = grad;
        g.fillRect(0, 0, 512, 320);
        const sx = sunX * 512;
        const sy = sunY * 320;
        const glow = g.createRadialGradient(sx, sy, 6, sx, sy, 170);
        glow.addColorStop(0, 'rgba(255,246,214,0.95)');
        glow.addColorStop(0.3, 'rgba(255,214,130,0.55)');
        glow.addColorStop(1, 'rgba(255,214,130,0)');
        g.fillStyle = glow;
        g.fillRect(0, 0, 512, 320);
        g.fillStyle = '#fff6da';
        g.beginPath();
        g.arc(sx, sy, 28, 0, Math.PI * 2);
        g.fill();
        const cloud = (cx, cy, s, alpha) => {
          g.fillStyle = `rgba(255,230,198,${alpha})`;
          for (const [ox, oy, r] of [[-42, 6, 22], [-16, -6, 28], [14, -2, 26], [40, 8, 20], [-2, 12, 34]]) {
            g.beginPath();
            g.ellipse(cx + ox * s / 28, cy + oy * s / 28, r * s / 28, r * 0.6 * s / 28, 0, 0, Math.PI * 2);
            g.fill();
          }
        };
        cloud(140, 66, 32, 0.5);
        cloud(330, 40, 28, 0.42);
        cloud(452, 104, 24, 0.4);
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        scene.background = texture;
      },
      /** Draws a dotted arrow route along a polyline on the ground (shot decoration for route choices). */
      routeArrows: (points, hex) => {
        const group = new THREE.Group();
        for (let i = 0; i < points.length - 1; i += 1) {
          const [x1, z1] = points[i];
          const [x2, z2] = points[i + 1];
          const ang = Math.atan2(x2 - x1, z2 - z1);
          const steps = 4;
          for (let k = 0; k < steps; k += 1) {
            const t = (k + 0.5) / steps;
            const chevron = new THREE.Group();
            chevron.position.set(x1 + (x2 - x1) * t, 0.09, z1 + (z2 - z1) * t);
            chevron.rotation.y = ang;
            const cone = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.55, 3), markerMaterial(hex, 0.82));
            cone.rotation.x = -Math.PI / 2;
            chevron.add(cone);
            group.add(chevron);
          }
        }
        current.built.root.add(group);
        return group;
      },
      /** A flat ground label (e.g. SAFE / RISKY) for the route-choice shot; `scale` sizes it. */
      routeLabel: (text, hex, x, z, scale = 1) => {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 96;
        const g = canvas.getContext('2d');
        g.fillStyle = `#${hex.toString(16).padStart(6, '0')}`;
        g.strokeStyle = '#2b1a12';
        g.lineWidth = 10;
        g.font = '900 64px "Arial Black", "Segoe UI Black", sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.strokeText(text, 128, 52);
        g.fillText(text, 128, 52);
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
        sprite.scale.set(2.6 * scale, 0.98 * scale, 1);
        sprite.position.set(x, 1.6, z);
        sprite.renderOrder = 22;
        current.built.root.add(sprite);
        return sprite;
      },
      get current() { return current; },
      get lives() { return lives; },
      get time() { return time; },
      setTime(value) { time = value; },
      setLives(value) { lives = value; },
      placeTurkey,
      setPhase(value) { phase = value; },
      callout: (text, kind, ms) => hud.callout(text, kind, ms),
      refreshHud: () => updateHud(),
      showHud: (on) => hudRoot.classList.toggle('hidden', !on),
      hideMenus: () => { titleScreen.hide(); pauseMenu.hide(); endScreen.hide(); },
      showTitle: () => { if (!current) loadStage(0); setupTitleView(); titleScreen.show(); },
      showTitlePanel: () => titleScreen.show(),
      /** Seeds a representative run of progress so the title shot shows stars on the route map. */
      seedDemoSave: () => {
        save.stars = { farmyard: 3, cornfield: 2, farmhouse: 2, kitchen: 1 };
        save.cleared = { farmyard: true, cornfield: true, farmhouse: true, kitchen: true };
        save.best = { farmyard: 5240, cornfield: 4680, farmhouse: 4120, kitchen: 3360 };
        titleScreen.refreshStars();
      },
      endScreenSample: (result) => { hudRoot.classList.add('hidden'); endScreen.show(result); phase = 'end'; },
      /** Runs the real game loop for a span with scripted input, then freezes for the capture. */
      simulate(seconds, frameFn) {
        const dt = 1 / 60;
        const steps = Math.round(seconds / dt);
        phase = 'playing';
        for (let i = 0; i < steps; i += 1) {
          scriptedInput = buildFakeInput(frameFn ? frameFn(i) : {});
          time += dt;
          updatePlaying(dt);
          feathers.update(dt);
          turkeyBubble.update(dt, time);
          updateFarmerBubbles(dt);
          if (phase !== 'playing') break;
        }
        scriptedInput = null;
        if (phase === 'playing') phase = 'shot';
      },
      render: () => view.render(),
      focusLight: (x, z) => view.focusLight(x, z),
    },
  };
}
