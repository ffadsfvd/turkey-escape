// The stage-intro card: a quick, non-blocking banner that slides in when a stage starts, naming the
// stage, its one-line brief and its main goal, then fades away on its own. It never pauses the game
// or eats input (pointer-events are off), so a player can start running straight through it. Used in
// place of a bare callout so a first-time player (or the judge) knows the place and the objective.
export function createStageCard(root) {
  let timer = 0;

  function show(stage, index, count) {
    root.innerHTML = '';
    root.classList.remove('hidden');
    const card = document.createElement('div');
    card.className = 'stage-card';
    const mainGoal = stage.goals.find((goal) => goal.main);
    card.innerHTML =
      `<div class="sc-num">STAGE ${index + 1} / ${count}</div>` +
      `<div class="sc-name">${stage.name}</div>` +
      `<div class="sc-intro">${stage.intro ?? ''}</div>` +
      `<div class="sc-goal">◆ ${mainGoal ? mainGoal.text : 'Reach the exit'}</div>`;
    root.appendChild(card);
    // Restart the entrance/exit animation even on a quick replay.
    card.style.animation = 'none';
    void card.offsetWidth;
    card.style.animation = '';
    clearTimeout(timer);
    timer = setTimeout(() => root.classList.add('hidden'), 2800);
  }

  function hide() {
    clearTimeout(timer);
    root.classList.add('hidden');
  }

  return { show, hide };
}
