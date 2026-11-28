// The end-of-run screen for both outcomes: a big ESCAPED! or CAUGHT! headline, a medal and earned
// stars, a line saying what happened on a catch, the score breakdown with the best score, and the
// buttons (Next stage / Retry / Quit). Enter always fires the main button.
import { attachMenuNav } from './menu-nav.js';

// The run's events coloured on the "what happened" chart.
const EVENT_COLORS = { spotted: '#ff5a46', hit: '#c42a20', knife: '#ffd23f', close: '#7cf08a', hidden: '#6bd0e0' };

/** Draws the farmer's gap over the run, with a danger band and coloured marks for the key beats. */
function drawRunChart(canvas, runLog) {
  const g = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const samples = runLog.samples ?? [];
  const events = runLog.events ?? [];
  const maxT = Math.max(1, ...samples.map((s) => s.t), ...events.map((e) => e.t));
  const maxGap = Math.max(6, ...samples.map((s) => s.gap));
  g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(20, 10, 4, 0.42)';
  g.fillRect(0, 0, w, h);
  // Danger band: the farmer within 2 m.
  const dangerY = h - (2 / maxGap) * h;
  g.fillStyle = 'rgba(255,90,70,0.22)';
  g.fillRect(0, dangerY, w, h - dangerY);
  // The gap line (higher = safer).
  if (samples.length > 1) {
    g.strokeStyle = '#ffd27a';
    g.lineWidth = 3.5;
    g.lineJoin = 'round';
    g.beginPath();
    samples.forEach((s, i) => {
      const x = (s.t / maxT) * w;
      const y = h - Math.min(1, s.gap / maxGap) * (h - 6) - 3;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    });
    g.stroke();
  }
  // Event marks along the top.
  for (const e of events) {
    const x = Math.max(7, Math.min(w - 7, (e.t / maxT) * w));
    g.fillStyle = EVENT_COLORS[e.type] ?? '#fff';
    g.beginPath();
    g.arc(x, 12, 6, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.6)';
    g.lineWidth = 2;
    g.stroke();
  }
}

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

    // The score, big and bold — the headline number of the run.
    const scoreBig = document.createElement('div');
    scoreBig.className = 'end-score-big';
    scoreBig.innerHTML = `<span class="esb-cap">SCORE</span><span class="esb-num">${result.score}</span>`;
    panel.appendChild(scoreBig);

    const table = document.createElement('div');
    table.className = 'end-breakdown';
    for (const row of result.breakdown) {
      const line = document.createElement('div');
      line.className = 'end-row';
      line.innerHTML = `<span>${row.label}</span><span>${row.value}</span>`;
      table.appendChild(line);
    }
    const bestRow = document.createElement('div');
    bestRow.className = 'end-row best';
    bestRow.innerHTML = `<span>${result.isBest ? 'New best!' : 'Best'}</span><span>${result.best}</span>`;
    table.appendChild(bestRow);
    if (result.unlock) {
      const unlockRow = document.createElement('div');
      unlockRow.className = 'end-row unlock';
      unlockRow.innerHTML = `<span>New hat unlocked!</span><span>${result.unlock}</span>`;
      table.appendChild(unlockRow);
    }
    panel.appendChild(table);

    // The "what happened" chart: the farmer's gap over the run with marks for the key beats.
    if (result.runLog && ((result.runLog.samples && result.runLog.samples.length) || (result.runLog.events && result.runLog.events.length))) {
      const chart = document.createElement('div');
      chart.className = 'end-chart';
      const cap = document.createElement('div');
      cap.className = 'end-chart-cap';
      cap.textContent = 'WHAT HAPPENED · the farmer\u2019s gap';
      chart.appendChild(cap);
      const canvas = document.createElement('canvas');
      canvas.width = 580;
      canvas.height = 100;
      canvas.className = 'end-chart-canvas';
      chart.appendChild(canvas);
      const legend = document.createElement('div');
      legend.className = 'end-chart-legend';
      // Legend classes carry an lg- prefix: a bare "hidden" class would hit the global hide rule.
      legend.innerHTML = '<span class="lg lg-spotted">● spotted</span><span class="lg lg-knife">● knife</span><span class="lg lg-close">● close call</span><span class="lg lg-hidden">● hidden</span><span class="lg lg-hit">● hit</span>';
      chart.appendChild(legend);
      panel.appendChild(chart);
      drawRunChart(canvas, result.runLog);
    }

    // Badges earned this run, named in our own words.
    if (result.badges && result.badges.length) {
      const badges = document.createElement('div');
      badges.className = 'end-badges';
      for (const name of result.badges) {
        const chip = document.createElement('span');
        chip.className = 'end-badge';
        chip.textContent = name;
        badges.appendChild(chip);
      }
      panel.appendChild(badges);
    }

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
