// The end-of-run screen for both outcomes: a big ESCAPED! or CAUGHT! headline, a medal and earned
// stars, a line saying what happened on a catch, the score breakdown with the best score, and the
// buttons (Next stage / Retry / Quit). Enter always fires the main button.
import { attachMenuNav } from './menu-nav.js';

function button(label, parent, onClick, primary) {
  const node = document.createElement('button');
  node.className = primary ? 'menu-btn primary' : 'menu-btn';
  node.textContent = label;
  node.addEventListener('click', onClick);
  parent.appendChild(node);
  return node;
}

export function createEndScreen(root, options) {
  const { audio, onNext, onRestart, onQuit } = options;
  let nav = null;

  function show(result) {
    root.innerHTML = '';
    root.classList.remove('hidden');
    const panel = document.createElement('div');
    panel.className = `end-panel ${result.escaped ? 'win' : 'lose'}`;
    root.appendChild(panel);

    const headline = document.createElement('h1');
    headline.className = 'end-headline';
    headline.textContent = result.escaped ? 'ESCAPED!' : 'CAUGHT!';
    panel.appendChild(headline);

    const medal = document.createElement('div');
    medal.className = 'end-medal';
    medal.textContent = result.escaped ? ['🥉', '🥈', '🥇'][Math.max(0, result.stars - 1)] ?? '🏅' : '🍗';
    panel.appendChild(medal);

    const stars = document.createElement('div');
    stars.className = 'end-stars';
    stars.textContent = '★★★'.slice(0, result.stars).padEnd(3, '☆');
    panel.appendChild(stars);

    const summary = document.createElement('p');
    summary.className = 'end-summary';
    summary.textContent = result.summary ?? (result.escaped
      ? `${result.stageName} cleared.`
      : result.reason ?? 'Gristle got you.');
    panel.appendChild(summary);

    // A per-goal checklist: which of the stage's goals this run met, ticked green.
    if (result.goals && result.goals.length) {
      const goalsWrap = document.createElement('div');
      goalsWrap.className = 'end-goals';
      for (const goal of result.goals) {
        const row = document.createElement('div');
        row.className = `end-goal ${goal.done ? 'done' : goal.failed ? 'failed' : 'miss'}`;
        const mark = goal.done ? '✓' : goal.failed ? '✕' : '○';
        row.innerHTML = `<span class="eg-check">${mark}</span><span class="eg-text">${goal.text}</span><span class="eg-pts">+${goal.points}</span>`;
        goalsWrap.appendChild(row);
      }
      panel.appendChild(goalsWrap);
    }

    const table = document.createElement('div');
    table.className = 'end-breakdown';
    for (const row of result.breakdown) {
      const line = document.createElement('div');
      line.className = 'end-row';
      line.innerHTML = `<span>${row.label}</span><span>${row.value}</span>`;
      table.appendChild(line);
    }
    const totalRow = document.createElement('div');
    totalRow.className = 'end-row total';
    totalRow.innerHTML = `<span>Score</span><span>${result.score}</span>`;
    table.appendChild(totalRow);
    const bestRow = document.createElement('div');
    bestRow.className = 'end-row best';
    bestRow.innerHTML = `<span>${result.isBest ? 'New best!' : 'Best'}</span><span>${result.best}</span>`;
    table.appendChild(bestRow);
    panel.appendChild(table);

    const buttonsHost = document.createElement('div');
    buttonsHost.className = 'end-buttons';
    panel.appendChild(buttonsHost);

    const buttons = [];
    if (result.escaped && result.hasNext) {
      buttons.push(button('Next stage', buttonsHost, onNext, true));
      buttons.push(button('Replay', buttonsHost, onRestart));
    } else if (result.escaped) {
      buttons.push(button('Play again', buttonsHost, onRestart, true));
    } else {
      buttons.push(button('Retry', buttonsHost, onRestart, true));
    }
    buttons.push(button('Title', buttonsHost, onQuit));

    nav?.detach();
    nav = attachMenuNav(buttons, audio);
    audio.play(result.escaped ? 'escaped' : 'caught');
  }

  function hide() {
    root.classList.add('hidden');
    nav?.detach();
    nav = null;
  }

  return { show, hide };
}
