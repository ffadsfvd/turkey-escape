// The heads-up display, driven entirely by the live game state: score with its close-call streak and
// the lives left, the stage and the metres to the exit, the farmer's state and distance with a
// "spotted" meter, the goals checklist ticked as they are met, the stamina and corn and a HIDDEN
// badge, flashing hazard warnings, and the big centre callouts for real events (SPOTTED!, CLOSE CALL,
// KNIFE DODGED, ESCAPED!). The panels are built once and only their values change each frame.
import { createMinimap } from './minimap.js';

function el(tag, className, parent, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  if (parent) parent.appendChild(node);
  return node;
}

export function createHud(root) {
  const refs = {};

  const vignette = el('div', 'hud-vignette', null);
  root.insertBefore(vignette, root.firstChild);
  refs.vignette = vignette;

  const scorePanel = root.querySelector('#hud-score-streak-lives');
  scorePanel.innerHTML = '';
  el('div', 'hud-cap', scorePanel, 'SCORE');
  refs.score = el('div', 'hud-score', scorePanel, '0');
  refs.streak = el('div', 'hud-streak', scorePanel, '');
  refs.hearts = el('div', 'hud-hearts', scorePanel);

  const progressPanel = root.querySelector('#hud-stage-progress-to-exit');
  progressPanel.innerHTML = '';
  refs.stageName = el('div', 'hud-stage-name', progressPanel, '');
  refs.exitDist = el('div', 'hud-exit-dist', progressPanel, '');
  const progressBar = el('div', 'hud-bar', progressPanel);
  refs.progressFill = el('div', 'hud-bar-fill exit', progressBar);
  refs.dinnerClock = el('div', 'hud-dinner', progressPanel, '');

  const farmerPanel = root.querySelector('#hud-farmer-state-distance');
  farmerPanel.innerHTML = '';
  el('div', 'hud-cap', farmerPanel, 'FARMER GRISTLE');
  refs.farmerState = el('div', 'hud-farmer-state', farmerPanel, 'PATROL');
  refs.farmerDist = el('div', 'hud-farmer-dist', farmerPanel, '');
  const seenBar = el('div', 'hud-bar', farmerPanel);
  refs.seenFill = el('div', 'hud-bar-fill seen', seenBar);

  const goalsPanel = root.querySelector('#hud-stage-goals-checklist');
  goalsPanel.innerHTML = '';
  el('div', 'hud-cap', goalsPanel, 'GOALS');
  refs.goalList = el('div', 'hud-goals', goalsPanel);
  refs.goalRows = [];

  const metersPanel = root.querySelector('#hud-stamina-hidden-meters');
  metersPanel.innerHTML = '';
  const stamRow = el('div', 'hud-meter-row', metersPanel);
  el('span', 'hud-cap', stamRow, 'STAMINA');
  const stamBar = el('div', 'hud-bar', stamRow);
  refs.stamFill = el('div', 'hud-bar-fill stamina', stamBar);
  const cornRow = el('div', 'hud-meter-row', metersPanel);
  el('span', 'hud-cap', cornRow, 'CORN');
  refs.corn = el('span', 'hud-corn', cornRow, '');
  refs.hidden = el('div', 'hud-hidden-badge', metersPanel, 'HIDDEN');

  const warningsHost = root.querySelector('#hud-hazard-warnings');
  const calloutHost = root.querySelector('#hud-live-callout');
  const powerupHost = root.querySelector('#hud-active-powerups');
  let powerupKey = '';
  const keyHints = root.querySelector('#hud-key-hints');
  keyHints.textContent = 'WASD / arrows move · Shift sprint · Space flap · J dodge · E hide · Q or click corn · Esc pause';

  const minimapCanvas = root.querySelector('#hud-stage-minimap');
  let minimap = null;
  let lastWarnings = '';
  let calloutExpiry = 0;

  function setStage(stage) {
    minimap = createMinimap(minimapCanvas, stage);
    refs.goalList.innerHTML = '';
    refs.goalRows = stage.goals.map((goal) => {
      const row = el('div', 'hud-goal', refs.goalList);
      const check = el('span', 'hud-goal-check', row, '○');
      const text = el('span', 'hud-goal-text', row, goal.text);
      const pts = el('span', 'hud-goal-pts', row, `+${goal.points}`);
      return { row, check, text, pts, goal };
    });
  }

  function setLives(max) {
    refs.hearts.innerHTML = '';
    refs.heartNodes = [];
    for (let index = 0; index < max; index += 1) refs.heartNodes.push(el('span', 'hud-heart', refs.hearts, '♥'));
  }

  function update(snapshot) {
    refs.score.textContent = String(Math.round(snapshot.score)).padStart(5, '0');
    refs.streak.textContent = snapshot.streak > 1 ? `CLOSE-CALL STREAK x${snapshot.streak}` : '';
    if (refs.heartNodes) refs.heartNodes.forEach((node, index) => node.classList.toggle('empty', index >= snapshot.lives));

    refs.stageName.textContent = `STAGE ${snapshot.stageIndex + 1}/${snapshot.stageCount} · ${snapshot.stageName.toUpperCase()}`;
    refs.exitDist.textContent = `${Math.max(0, Math.round(snapshot.metresToExit))} m to ${snapshot.exitLabel}`;
    refs.progressFill.style.width = `${Math.round(snapshot.progress * 100)}%`;
    if (refs.dinnerClock) {
      const left = Math.max(0, snapshot.dinnerLeft ?? 0);
      const mm = Math.floor(left / 60);
      const ss = Math.floor(left % 60);
      refs.dinnerClock.textContent = left <= 0 ? 'DINNER TIME! RUN!' : `DINNER BELL IN ${mm}:${String(ss).padStart(2, '0')}`;
      refs.dinnerClock.dataset.phase = String(snapshot.dinnerPhase ?? 0);
    }

    refs.farmerState.textContent = snapshot.farmerState;
    refs.farmerState.dataset.state = snapshot.farmerMode;
    refs.farmerDist.textContent = `${Math.round(snapshot.farmerDistance)} m away`;
    refs.seenFill.style.width = `${Math.round(snapshot.detection * 100)}%`;
    refs.seenFill.classList.toggle('full', snapshot.detection > 0.85);

    for (const entry of refs.goalRows) {
      const value = snapshot.goalState.get(entry.goal.id);
      if (!value) continue;
      entry.check.textContent = value.done ? '●' : value.failed ? '✕' : '○';
      entry.row.classList.toggle('done', value.done);
      entry.row.classList.toggle('failed', value.failed);
    }

    refs.stamFill.style.width = `${Math.round(snapshot.stamina * 100)}%`;
    refs.stamFill.classList.toggle('low', snapshot.stamina < 0.25);
    refs.corn.textContent = '🌽'.repeat(snapshot.corn) || '—';
    refs.hidden.classList.toggle('show', snapshot.hidden);

    // Danger vignette: red edges fade in as the farmer notices and lock in on a full chase.
    refs.vignette.style.opacity = String(Math.min(0.85, snapshot.detection));
    refs.vignette.classList.toggle('alarm', snapshot.detection > 0.9);

    const warningKey = snapshot.warnings.join('|');
    if (warningKey !== lastWarnings) {
      lastWarnings = warningKey;
      warningsHost.innerHTML = '';
      for (const warning of snapshot.warnings) el('div', `hud-warning ${warning.kind}`, warningsHost, warning.text);
    }

    // Active power-ups: a pill per effect with a draining timer bar.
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
