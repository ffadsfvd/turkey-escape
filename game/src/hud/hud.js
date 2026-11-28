// The heads-up display, driven entirely by the live game state and built once (only values change
// each frame). It shows, at a glance: the score with its close-call streak and lives; the five-stage
// route with the current stage lit, the metres to the exit and the dinner-bell countdown; Farmer
// Gristle's panel with a portrait, his state ladder (PATROL -> CORNERING) with the live state lit, a
// detection meter, the gap in metres and the hound's state; the goals checklist; the turkey's ability
// bar (each key with READY / RECHARGING / ACTIVE and the corn count); stamina and active power-ups; a
// minimap; flashing hazard warnings; a "NEXT" tip naming the coming danger and how to beat it; and the
// big centre callouts for real events.
import { createMinimap } from './minimap.js';

const FARMER_LADDER = ['PATROL', 'SUSPICIOUS', 'SEARCHING', 'CHASING', 'CORNERING'];
const ABILITIES = [
  { id: 'sprint', key: 'Shift', name: 'Sprint' },
  { id: 'flap', key: 'Space', name: 'Flap' },
  { id: 'dodge', key: 'J', name: 'Dodge' },
  { id: 'hide', key: 'E', name: 'Hide' },
  { id: 'corn', key: 'Q', name: 'Corn' },
];

function el(tag, className, parent, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  if (parent) parent.appendChild(node);
  return node;
}

/** A small cartoon portrait of Gristle (straw hat, angry brows, moustache) for the farmer panel. */
function farmerPortrait() {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const g = canvas.getContext('2d');
  g.fillStyle = '#f0b48a';
  g.beginPath(); g.arc(48, 56, 30, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#e2876a';
  g.beginPath(); g.arc(48, 60, 8, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#5a3a24'; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.moveTo(31, 42); g.lineTo(45, 49); g.moveTo(65, 42); g.lineTo(51, 49); g.stroke();
  g.fillStyle = '#fff';
  g.beginPath(); g.arc(40, 52, 5.5, 0, Math.PI * 2); g.arc(56, 52, 5.5, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#2b1a12';
  g.beginPath(); g.arc(41, 53, 2.6, 0, Math.PI * 2); g.arc(57, 53, 2.6, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#8a5a3a';
  g.beginPath(); g.ellipse(39, 69, 13, 6, 0.1, 0, Math.PI * 2); g.ellipse(57, 69, 13, 6, -0.1, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#e8c063'; g.strokeStyle = '#2b1a12'; g.lineWidth = 3;
  g.beginPath(); g.ellipse(48, 28, 36, 9, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(48, 22, 17, 12, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = '#a8322a'; g.fillRect(31, 26, 34, 4);
  return canvas;
}

export function createHud(root, options = {}) {
  const stages = options.stages ?? [];
  const save = options.save ?? { stars: {}, cleared: {} };
  const refs = {};

  const vignette = el('div', 'hud-vignette', null);
  root.insertBefore(vignette, root.firstChild);
  refs.vignette = vignette;

  // Score, lives, and a big round combo multiplier badge beside them.
  const scorePanel = root.querySelector('#hud-score-streak-lives');
  scorePanel.innerHTML = '';
  const scoreCol = el('div', 'hud-score-col', scorePanel);
  el('div', 'hud-cap', scoreCol, 'SCORE');
  refs.score = el('div', 'hud-score', scoreCol, '0');
  refs.hearts = el('div', 'hud-hearts', scoreCol);
  refs.combo = el('div', 'hud-combo', scorePanel);
  refs.comboX = el('div', 'hud-combo-x', refs.combo, '\u00d72');
  el('div', 'hud-combo-name', refs.combo, 'SIZZLE');

  // Centre: route strip, stage + exit, progress, dinner clock.
  const progressPanel = root.querySelector('#hud-stage-progress-to-exit');
  progressPanel.innerHTML = '';
  refs.routeStrip = el('div', 'hud-route', progressPanel);
  refs.routeStops = [];
  refs.stageName = el('div', 'hud-stage-name', progressPanel, '');
  refs.exitDist = el('div', 'hud-exit-dist', progressPanel, '');
  const progressBar = el('div', 'hud-bar', progressPanel);
  refs.progressFill = el('div', 'hud-bar-fill exit', progressBar);
  refs.dinnerClock = el('div', 'hud-dinner', progressPanel, '');

  // Farmer panel: portrait, name, state ladder, detection, gap, hound.
  const farmerPanel = root.querySelector('#hud-farmer-state-distance');
  farmerPanel.innerHTML = '';
  const farmerHead = el('div', 'hud-farmer-head', farmerPanel);
  const portrait = farmerPortrait();
  portrait.className = 'hud-portrait';
  farmerHead.appendChild(portrait);
  const farmerHeadText = el('div', 'hud-farmer-headtext', farmerHead);
  el('div', 'hud-cap', farmerHeadText, 'FARMER GRISTLE');
  refs.farmerDist = el('div', 'hud-farmer-dist', farmerHeadText, '');
  refs.ladder = el('div', 'hud-ladder', farmerPanel);
  refs.ladderRows = FARMER_LADDER.map((name) => el('span', 'hud-ladder-step', refs.ladder, name));
  const seenRow = el('div', 'hud-meter-row', farmerPanel);
  el('span', 'hud-cap', seenRow, 'SEEN');
  const seenBar = el('div', 'hud-bar', seenRow);
  refs.seenFill = el('div', 'hud-bar-fill seen', seenBar);
  refs.houndState = el('div', 'hud-hound-state', farmerPanel, '');
  // Hettie's line (R6), shown only on a stage where she keeps watch.
  refs.cookState = el('div', 'hud-hound-state', farmerPanel, '');

  // Goals checklist.
  const goalsPanel = root.querySelector('#hud-stage-goals-checklist');
  goalsPanel.innerHTML = '';
  el('div', 'hud-cap', goalsPanel, 'GOALS');
  refs.goalList = el('div', 'hud-goals', goalsPanel);
  refs.goalRows = [];

  // Ability bar (bottom): each key with its live state.
  const abilityPanel = root.querySelector('#hud-turkey-ability-bar');
  abilityPanel.innerHTML = '';
  refs.abilityChips = {};
  for (const ability of ABILITIES) {
    const chip = el('div', 'hud-ability', abilityPanel);
    el('span', 'hud-key', chip, ability.key);
    el('span', 'hud-ability-name', chip, ability.name);
    const state = el('span', 'hud-ability-state', chip, '');
    refs.abilityChips[ability.id] = { chip, state };
  }

  // Stamina + corn + hidden.
  const metersPanel = root.querySelector('#hud-stamina-hidden-meters');
  metersPanel.innerHTML = '';
  const stamRow = el('div', 'hud-meter-row', metersPanel);
  el('span', 'hud-cap', stamRow, 'STAMINA');
  const stamBar = el('div', 'hud-bar', stamRow);
  refs.stamFill = el('div', 'hud-bar-fill stamina', stamBar);
  refs.hidden = el('div', 'hud-hidden-badge', metersPanel, 'HIDDEN');

  const warningsHost = root.querySelector('#hud-hazard-warnings');
  const nextHost = root.querySelector('#hud-next-hazard-tip');
  const calloutHost = root.querySelector('#hud-live-callout');
  const powerupHost = root.querySelector('#hud-active-powerups');
  let powerupKey = '';
  const keyHints = root.querySelector('#hud-key-hints');
  keyHints.textContent = 'WASD / arrows move · mouse aims a corn throw';

  const minimapCanvas = root.querySelector('#hud-stage-minimap');
  let minimap = null;
  let lastWarnings = '';
  let lastNext = '';
  let calloutExpiry = 0;

  function setStage(stage, index = 0) {
    minimap = createMinimap(minimapCanvas, stage);
    refs.goalList.innerHTML = '';
    refs.goalRows = stage.goals.map((goal) => {
      const row = el('div', 'hud-goal', refs.goalList);
      const check = el('span', 'hud-goal-check', row, '○');
      const text = el('span', 'hud-goal-text', row, goal.text);
      const pts = el('span', 'hud-goal-pts', row, `+${goal.points}`);
      return { row, check, text, pts, goal };
    });
    // The five-stage route with the current stage lit and the stars earned on each.
    refs.routeStrip.innerHTML = '';
    refs.routeStops = stages.map((s, i) => {
      const stars = save.stars?.[s.id] ?? 0;
      const cleared = Boolean(save.cleared?.[s.id]);
      const stop = el('span', `hud-route-stop ${i === index ? 'current' : ''} ${cleared ? 'cleared' : ''}`, refs.routeStrip);
      el('span', 'hrs-dot', stop, String(i + 1));
      el('span', 'hrs-stars', stop, '★'.repeat(stars) + '·'.repeat(3 - stars));
      return stop;
    });
  }

  function setLives(max) {
    refs.hearts.innerHTML = '';
    refs.heartNodes = [];
    for (let index = 0; index < max; index += 1) refs.heartNodes.push(el('span', 'hud-heart', refs.hearts, '♥'));
  }

  function setAbility(id, text, cls) {
    const chip = refs.abilityChips[id];
    if (!chip) return;
    chip.state.textContent = text;
    chip.chip.dataset.state = cls;
  }

  function update(snapshot) {
    refs.score.textContent = String(Math.round(snapshot.score)).padStart(5, '0');
    // The close-call streak as a big round multiplier badge (SIZZLE x3), so the combo reads at
    // thumbnail size; it pops when it climbs.
    const combo = snapshot.streak > 1;
    refs.combo.classList.toggle('show', combo);
    if (combo) {
      const txt = `\u00d7${snapshot.streak}`;
      if (refs.comboX.textContent !== txt) {
        refs.comboX.textContent = txt;
        refs.combo.classList.remove('pop');
        void refs.combo.offsetWidth;
        refs.combo.classList.add('pop');
      }
    }
    if (refs.heartNodes) refs.heartNodes.forEach((node, index) => node.classList.toggle('empty', index >= snapshot.lives));

    refs.stageName.textContent = `${snapshot.stageName.toUpperCase()}`;
    refs.exitDist.textContent = `${Math.max(0, Math.round(snapshot.metresToExit))} m to ${snapshot.exitLabel}`;
    refs.progressFill.style.width = `${Math.round(snapshot.progress * 100)}%`;
    const left = Math.max(0, snapshot.dinnerLeft ?? 0);
    refs.dinnerClock.textContent = left <= 0 ? 'DINNER TIME! RUN!' : `DINNER BELL IN ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
    refs.dinnerClock.dataset.phase = String(snapshot.dinnerPhase ?? 0);

    // Farmer state ladder + detection + gap + hound.
    const lit = FARMER_LADDER.indexOf(snapshot.farmerState);
    refs.ladderRows.forEach((row, i) => {
      row.classList.toggle('lit', i === lit);
      row.classList.toggle('past', lit >= 0 && i < lit);
    });
    refs.farmerDist.textContent = `${Math.round(snapshot.farmerDistance)} m away · ${snapshot.farmerState}`;
    refs.seenFill.style.width = `${Math.round(snapshot.detection * 100)}%`;
    refs.seenFill.classList.toggle('full', snapshot.detection > 0.85);
    if (snapshot.hound) {
      refs.houndState.style.display = 'block';
      refs.houndState.textContent = `BISCUIT: ${snapshot.hound.chasing ? 'ON YOUR TAIL' : 'sniffing'}`;
      refs.houndState.dataset.on = snapshot.hound.chasing ? '1' : '0';
    } else {
      refs.houndState.style.display = 'none';
    }
    if (snapshot.cook) {
      const COOK_WORD = { PATROL: 'on her rounds', SUSPICIOUS: 'listening', SEARCH: 'searching', CHASE: 'AFTER YOU', CORNER: 'CORNERING', STUNNED: 'dazed', CAUGHT: 'got you' };
      refs.cookState.style.display = 'block';
      refs.cookState.textContent = `HETTIE: ${COOK_WORD[snapshot.cook.state] ?? 'on her rounds'}`;
      refs.cookState.dataset.on = snapshot.cook.chasing ? '1' : '0';
    } else {
      refs.cookState.style.display = 'none';
    }

    for (const entry of refs.goalRows) {
      const value = snapshot.goalState.get(entry.goal.id);
      if (!value) continue;
      entry.check.textContent = value.done ? '●' : value.failed ? '✕' : '○';
      entry.row.classList.toggle('done', value.done);
      entry.row.classList.toggle('failed', value.failed);
    }

    // Ability bar states.
    setAbility('sprint', snapshot.sprinting ? 'ACTIVE' : snapshot.stamina < 0.12 ? 'TIRED' : 'READY', snapshot.sprinting ? 'active' : snapshot.stamina < 0.12 ? 'tired' : 'ready');
    setAbility('flap', 'READY', 'ready');
    setAbility('dodge', snapshot.dodgeReady ? 'READY' : 'RECHARGING', snapshot.dodgeReady ? 'ready' : 'cool');
    setAbility('hide', snapshot.hidden ? 'HIDDEN' : 'READY', snapshot.hidden ? 'active' : 'ready');
    setAbility('corn', `x${snapshot.corn}`, snapshot.corn > 0 ? 'ready' : 'tired');

    refs.stamFill.style.width = `${Math.round(snapshot.stamina * 100)}%`;
    refs.stamFill.classList.toggle('low', snapshot.stamina < 0.25);
    refs.hidden.classList.toggle('show', snapshot.hidden);

    refs.vignette.style.opacity = String(Math.min(0.85, snapshot.detection));
    refs.vignette.classList.toggle('alarm', snapshot.detection > 0.9);

    const warningKey = snapshot.warnings.join('|');
    if (warningKey !== lastWarnings) {
      lastWarnings = warningKey;
      warningsHost.innerHTML = '';
      for (const warning of snapshot.warnings) el('div', `hud-warning ${warning.kind}`, warningsHost, warning.text);
    }

    // NEXT tip: name the coming danger and how to beat it.
    if ((snapshot.nextTip ?? '') !== lastNext) {
      lastNext = snapshot.nextTip ?? '';
      nextHost.innerHTML = lastNext ? `<span class="nh-cap">NEXT</span><span>${lastNext}</span>` : '';
    }

    const puList = snapshot.powerups ?? [];
    const puKey = puList.map((p) => p.def.id).join('|');
    if (puKey !== powerupKey) {
      powerupKey = puKey;
      powerupHost.innerHTML = '';
      refs.puFills = [];
      for (const p of puList) {
        const pill = el('div', 'hud-powerup', powerupHost);
        pill.style.setProperty('--pu', p.def.swatch);
        el('span', 'hud-pu-tag', pill, p.def.tag);
        const bar = el('div', 'hud-pu-bar', pill);
        refs.puFills.push(el('div', 'hud-pu-fill', bar));
      }
    }
    if (refs.puFills) puList.forEach((p, index) => { if (refs.puFills[index]) refs.puFills[index].style.width = `${Math.round(p.frac * 100)}%`; });

    if (calloutExpiry && performance.now() > calloutExpiry) {
      calloutHost.classList.remove('show');
      calloutExpiry = 0;
    }
    if (minimap) minimap.draw(snapshot);
  }

  /** Pops a big centre callout; kind tints it (good, bad, warn). */
  function callout(text, kind = 'good', ms = 1300) {
    calloutHost.textContent = text;
    calloutHost.className = `show ${kind}`;
    calloutHost.style.animation = 'none';
    void calloutHost.offsetWidth;
    calloutHost.style.animation = '';
    calloutExpiry = performance.now() + ms;
  }

  return { setStage, setLives, update, callout, refs };
}
