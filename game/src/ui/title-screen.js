// The title screen: the game's name big over the farm scene, a feature line counted from the real
// stage data, and a compact menu on one side (New run, Stage select, How to play, Sound). The 3D
// cast behind it is set up by the game; this builds only the overlay and its menus.
import { attachMenuNav } from './menu-nav.js';
import { totalStars, writeSave } from '../save/save.js';
import { TURKEY_HATS } from '../characters/turkey-hats.js';
import { TURKEY_PLUMAGE } from '../characters/turkey-plumage.js';
import { DIFFICULTIES, DIFFICULTY_LABEL, difficultyOf } from '../core/difficulty.js';

function button(label, parent, onClick) {
  const node = document.createElement('button');
  node.className = 'menu-btn';
  node.textContent = label;
  node.addEventListener('click', onClick);
  parent.appendChild(node);
  return node;
}

export function createTitleScreen(root, options) {
  const { audio, save, facts, stages, onStart, onEquip, onEquipPlumage } = options;
  root.innerHTML = '';
  const panel = document.createElement('div');
  panel.className = 'title-panel';
  root.appendChild(panel);

  // A small crossed fork-and-knife emblem above the wordmark, so the logo reads as a dinner mark.
  const mark = document.createElement('div');
  mark.className = 'title-mark';
  mark.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true">'
    + '<circle cx="24" cy="24" r="21" fill="#e8731c" stroke="#2b1a12" stroke-width="3"/>'
    + '<g fill="none" stroke="#f6e7c8" stroke-linecap="round" stroke-linejoin="round">'
    + '<path d="M15 34 L30 17" stroke-width="4.2"/>'
    + '<path d="M33 34 L22 19" stroke-width="3"/>'
    + '<path d="M18 15 L22 19 M21 13.5 L23.4 18 M24 13.5 L24.6 18" stroke-width="2.2"/>'
    + '</g></svg>';
  panel.appendChild(mark);

  const wordmark = document.createElement('h1');
  wordmark.className = 'title-wordmark';
  wordmark.innerHTML = 'UN<span>BASTED</span>';
  panel.appendChild(wordmark);

  const tagline = document.createElement('p');
  tagline.className = 'title-tagline';
  tagline.textContent = 'One turkey. One farmer. One very bad idea for dinner.';
  panel.appendChild(tagline);

  const features = document.createElement('p');
  features.className = 'title-features';
  // Two deliberate lines (the cast, then the systems), so the line never wraps at an odd point.
  features.textContent = `${facts.stages}\u00a0stages · ${facts.wife ? 'farmer,\u00a0wife\u00a0+\u00a0hound' : 'farmer\u00a0+\u00a0hound'}\u00a0AI`;
  features.appendChild(document.createElement('br'));
  features.appendChild(document.createTextNode(`dinner\u00a0clock · ${facts.goals}\u00a0goals · ${TURKEY_HATS.length}\u00a0hats`));
  panel.appendChild(features);

  const menu = document.createElement('div');
  menu.className = 'title-menu';
  panel.appendChild(menu);

  const sub = document.createElement('div');
  sub.className = 'title-sub hidden';
  panel.appendChild(sub);

  const starLine = document.createElement('p');
  starLine.className = 'title-stars';
  // The star total now rides in the route head (below) to avoid crowding the taller feature line; this
  // element is kept only so refreshStars has something to write to without special-casing.

  // A route map of the five stages, farmyard to treeline, with the stars earned on each — the whole
  // game at a glance. It spans the foot of the screen, below the posed cast, and refreshes with stars.
  const routeHost = document.createElement('div');
  routeHost.className = 'title-route';
  root.appendChild(routeHost);

  function renderRoute() {
    // Each stage's signature danger, so the route reads as "harder from the farmyard to the kitchen".
    const DANGER = {
      farmyard: { icon: '🥾', name: 'mud' },
      cornfield: { icon: '🌽', name: 'corn maze' },
      farmhouse: { icon: '🐕', name: 'the hound' },
      kitchen: { icon: '🔪', name: 'knife & oven' },
      treeline: { icon: '🌙', name: 'moonlit run' },
    };
    const track = stages.map((stage, index) => {
      const stars = save.stars[stage.id] ?? 0;
      const cleared = Boolean(save.cleared[stage.id]);
      const locked = index > 0 && !save.cleared[stages[index - 1].id];
      const shortName = stage.name.replace(/^The\s+/i, '');
      const starRow = `${'★'.repeat(stars)}${'·'.repeat(3 - stars)}`;
      const danger = DANGER[stage.id] ?? { icon: '•', name: '' };
      // Danger pips rise with the stage number (1 of 5 ... 5 of 5); they heat from amber to barn-red.
      const hue = 46 - index * 9;
      const pips = Array.from({ length: stages.length }, (_, p) => `<span class="rs-pip ${p <= index ? 'on' : ''}"></span>`).join('');
      return `<div class="route-stop ${cleared ? 'cleared' : ''} ${locked ? 'locked' : ''}" style="--pip: hsl(${hue} 85% 52%)">
        <span class="rs-stars">${starRow}</span>
        <span class="rs-dot">${index + 1}</span>
        <span class="rs-name">${shortName}</span>
        <span class="rs-ico" title="${danger.name}">${danger.icon}</span>
        <span class="rs-pips" aria-label="danger ${index + 1} of ${stages.length}">${pips}</span>
      </div>`;
    }).join('<span class="route-link"></span>');
    routeHost.innerHTML = `<span class="route-head">THE RUN · danger rises stage 1 → ${stages.length} · ★ ${totalStars(save)} earned</span><div class="route-track">${track}</div>`;
  }
  renderRoute();

  let nav = null;
  function setNav(buttons) {
    nav?.detach();
    nav = attachMenuNav(buttons, audio);
  }

  function showMain() {
    sub.classList.add('hidden');
    menu.classList.remove('hidden');
    setNav(mainButtons);
  }

  function showStages() {
    menu.classList.add('hidden');
    sub.classList.remove('hidden');
    sub.innerHTML = '<h2>Stage select</h2>';
    const buttons = stages.map((stage, index) => {
      const cleared = save.cleared[stage.id];
      const best = save.best[stage.id] ?? 0;
      const stars = save.stars[stage.id] ?? 0;
      const locked = index > 0 && !save.cleared[stages[index - 1].id];
      const label = locked
        ? `${index + 1}. ??? (clear ${stages[index - 1].name})`
        : `${index + 1}. ${stage.name}  ${'★'.repeat(stars)}${'·'.repeat(3 - stars)}  best ${best}`;
      const node = button(label, sub, () => { if (!locked) onStart(index); });
      node.disabled = locked;
      return node;
    });
    const back = button('Back', sub, showMain);
    setNav([...buttons, back]);
  }

  function showHowTo() {
    menu.classList.add('hidden');
    sub.classList.remove('hidden');
    sub.innerHTML = `
      <h2>How to play</h2>
      <p>You are Wattles. Reach the glowing exit of each stage without being caught by Farmer Gristle.</p>
      <ul class="howto">
        <li><b>WASD</b> or <b>arrows</b> — run</li>
        <li><b>Shift</b> — sprint (drains stamina)</li>
        <li><b>Space</b> — flap over fences and pots (tap again for a second flap)</li>
        <li><b>J</b> or <b>C</b> — dodge roll (brief invulnerability, beats the knife)</li>
        <li><b>E</b> — hide in hay, corn, pumpkins, sacks or under the table</li>
        <li><b>Q</b> — throw a corn cob to send Gristle (and his hound) the wrong way</li>
        <li><b>Esc / P</b> — pause</li>
      </ul>
      <p>Grab a glowing <b>Golden Corn</b> for a speed burst, or a <b>Feather Cloak</b> to vanish from sight.</p>
      <p>Watch his cone of sight and his mood: <b>?</b> means he heard you, <b>!</b> means he has seen you.</p>`;
    const back = button('Back', sub, showMain);
    setNav([back]);
  }

  function showWardrobe() {
    menu.classList.add('hidden');
    sub.classList.remove('hidden');
    const have = totalStars(save);
    sub.innerHTML = `<h2>Wardrobe</h2><p>Earn stars to dress Wattles up. You have ${have} ★.</p>`;

    const hatHead = document.createElement('h3');
    hatHead.className = 'ward-head';
    hatHead.textContent = 'Hats';
    sub.appendChild(hatHead);
    const hatButtons = TURKEY_HATS.map((hat) => {
      const unlocked = have >= hat.stars;
      const equipped = save.hat === hat.id;
      const label = unlocked
        ? `${equipped ? '● ' : '○ '}${hat.name}`
        : `${hat.name} — needs ${hat.stars} ★`;
      const node = button(label, sub, () => { if (unlocked) { onEquip(hat.id); showWardrobe(); } });
      node.disabled = !unlocked;
      return node;
    });

    const plumeHead = document.createElement('h3');
    plumeHead.className = 'ward-head';
    plumeHead.textContent = 'Plumage';
    sub.appendChild(plumeHead);
    const plumeButtons = TURKEY_PLUMAGE.map((scheme) => {
      const unlocked = have >= scheme.stars;
      const equipped = save.plumage === scheme.id;
      const label = unlocked
        ? `${equipped ? '● ' : '○ '}${scheme.name}`
        : `${scheme.name} — needs ${scheme.stars} ★`;
      const node = button(label, sub, () => { if (unlocked) { onEquipPlumage(scheme.id); showWardrobe(); } });
      node.disabled = !unlocked;
      return node;
    });

    const back = button('Back', sub, showMain);
    setNav([...hatButtons, ...plumeButtons, back]);
  }

  function showSettings() {
    menu.classList.add('hidden');
    sub.classList.remove('hidden');
    sub.innerHTML = '<h2>Settings</h2>';
    const diffBtn = button('', sub, () => {
      const order = DIFFICULTIES;
      const now = difficultyOf(save);
      const next = order[(order.indexOf(now) + 1) % order.length];
      save.settings.difficulty = next;
      writeSave(save);
      diffBtn.textContent = `Difficulty: ${DIFFICULTY_LABEL[next]}`;
      audio.play('uiClick');
    });
    diffBtn.textContent = `Difficulty: ${DIFFICULTY_LABEL[difficultyOf(save)]}`;
    const diffHint = document.createElement('p');
    diffHint.className = 'settings-hint';
    diffHint.textContent = 'Normal is the default. Easy eases the chase; Hard makes Gristle faster, sharper-eyed and quicker with the knife.';
    sub.appendChild(diffHint);
    const soundBtn = button('', sub, () => {
      audio.setMuted(!audio.isMuted());
      save.settings.muted = audio.isMuted();
      writeSave(save);
      soundBtn.textContent = `Sound: ${audio.isMuted() ? 'Off' : 'On'}`;
    });
    soundBtn.textContent = `Sound: ${audio.isMuted() ? 'Off' : 'On'}`;
    const volBtn = button('', sub, () => {
      const steps = [1, 0.75, 0.5, 0.25];
      const current = audio.getVolume();
      const next = steps.find((step) => step < current - 0.001) ?? 1;
      audio.setVolume(next);
      if (audio.isMuted()) { audio.setMuted(false); save.settings.muted = false; soundBtn.textContent = 'Sound: On'; }
      save.settings.volume = next;
      writeSave(save);
      volBtn.textContent = `Volume: ${Math.round(audio.getVolume() * 100)}%`;
      audio.play('uiClick');
    });
    volBtn.textContent = `Volume: ${Math.round(audio.getVolume() * 100)}%`;
    const back = button('Back', sub, showMain);
    setNav([diffBtn, soundBtn, volBtn, back]);
  }

  function showChallenges() {
    menu.classList.add('hidden');
    sub.classList.remove('hidden');
    const have = totalStars(save);
    const cleared = stages.filter((stage) => save.cleared[stage.id]).length;
    const bestMax = Math.max(0, ...Object.values(save.best ?? {}));
    const anyThreeStar = Object.values(save.stars ?? {}).some((count) => count >= 3);
    const list = [
      { text: `Escape all ${stages.length} stages`, done: cleared >= stages.length },
      { text: 'Clear a stage with 3 stars', done: anyThreeStar },
      { text: 'Break 4,000 in one stage', done: bestMax >= 4000 },
      { text: 'Earn 10 stars', done: have >= 10 },
      { text: 'Unlock a hat and a feather colour', done: have >= 3 },
      { text: 'Collect all 15 stars', done: have >= 15 },
    ];
    const doneCount = list.filter((entry) => entry.done).length;
    sub.innerHTML = `<h2>Challenges</h2><p>${doneCount} / ${list.length} done · keep replaying for stars.</p>`;
    for (const entry of list) {
      const row = document.createElement('div');
      row.className = `challenge-row ${entry.done ? 'done' : ''}`;
      row.innerHTML = `<span class="ch-check">${entry.done ? '✓' : '○'}</span><span>${entry.text}</span>`;
      sub.appendChild(row);
    }
    const back = button('Back', sub, showMain);
    setNav([back]);
  }

  /** The furthest stage the player may jump straight into: the first not-yet-cleared one. */
  function furthestUnlocked() {
    let index = 0;
    for (let i = 1; i < stages.length; i += 1) {
      if (save.cleared[stages[i - 1].id]) index = i; else break;
    }
    return index;
  }

  const newRun = button('New run', menu, () => onStart(0));
  const continueRun = button('Continue', menu, () => onStart(furthestUnlocked()));
  const stageSelect = button('Stage select', menu, showStages);
  const wardrobe = button('Wardrobe', menu, showWardrobe);
  const challenges = button('Challenges', menu, showChallenges);
  const howTo = button('How to play', menu, showHowTo);
  const settings = button('Settings', menu, showSettings);
  const mainButtons = [newRun, continueRun, stageSelect, wardrobe, challenges, howTo, settings];

  return {
    show() {
      root.classList.remove('hidden');
      showMain();
    },
    hide() {
      root.classList.add('hidden');
      nav?.detach();
      nav = null;
    },
    refreshStars() {
      starLine.textContent = `★ ${totalStars(save)} stars earned`;
      renderRoute();
    },
  };
}
