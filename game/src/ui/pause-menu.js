// The pause menu: resume, restart the stage, quit to the title, and a sound toggle. It appears over
// a frozen game and takes keyboard and mouse like the other menus.
import { attachMenuNav } from './menu-nav.js';

function button(label, parent, onClick) {
  const node = document.createElement('button');
  node.className = 'menu-btn';
  node.textContent = label;
  node.addEventListener('click', onClick);
  parent.appendChild(node);
  return node;
}

export function createPauseMenu(root, options) {
  const { audio, save, onResume, onRestart, onQuit } = options;
  root.innerHTML = '';
  const panel = document.createElement('div');
  panel.className = 'pause-panel';
  root.appendChild(panel);
  const title = document.createElement('h2');
  title.textContent = 'Paused';
  panel.appendChild(title);
  const menu = document.createElement('div');
  menu.className = 'pause-menu';
  panel.appendChild(menu);

  let nav = null;
  const soundLabel = () => `Sound: ${audio.isMuted() ? 'Off' : 'On'}`;

  const resume = button('Resume', menu, onResume);
  const restart = button('Restart stage', menu, onRestart);
  const sound = button(soundLabel(), menu, () => {
    audio.setMuted(!audio.isMuted());
    save.settings.muted = audio.isMuted();
    sound.textContent = soundLabel();
  });
  const quit = button('Quit to title', menu, onQuit);

  return {
    show() {
      root.classList.remove('hidden');
      sound.textContent = soundLabel();
      nav = attachMenuNav([resume, restart, sound, quit], audio);
    },
    hide() {
      root.classList.add('hidden');
      nav?.detach();
      nav = null;
    },
  };
}
