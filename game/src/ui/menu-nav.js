// Keyboard and mouse navigation shared by the menus: the arrow keys (or W/S) move the highlight over
// a list of buttons, Enter or Space activates the highlighted one, and the mouse highlights and
// clicks as usual. Enter always fires the first button, so the main action is one key away.
export function attachMenuNav(buttons, audio) {
  let index = buttons.findIndex((button) => !button.disabled);
  if (index < 0) index = 0;

  function highlight() {
    buttons.forEach((button, i) => button.classList.toggle('sel', i === index && !button.disabled));
    buttons[index]?.scrollIntoView({ block: 'nearest' });
  }

  function move(delta) {
    for (let step = 0; step < buttons.length; step += 1) {
      index = (index + delta + buttons.length) % buttons.length;
      if (!buttons[index].disabled) break;
    }
    audio?.play('uiMove');
    highlight();
  }

  function activate() {
    const button = buttons[index];
    if (button && !button.disabled) button.click();
  }

  const onKey = (event) => {
    if (event.code === 'ArrowDown' || event.code === 'KeyS') { move(1); event.preventDefault(); }
    else if (event.code === 'ArrowUp' || event.code === 'KeyW') { move(-1); event.preventDefault(); }
    else if (event.code === 'Enter' || event.code === 'Space') { activate(); event.preventDefault(); }
  };

  buttons.forEach((button, i) => {
    button.addEventListener('mousemove', () => {
      if (index !== i && !button.disabled) { index = i; audio?.play('uiMove'); highlight(); }
    });
    button.addEventListener('click', () => audio?.play('uiClick'));
  });

  window.addEventListener('keydown', onKey);
  highlight();

  return {
    highlight,
    detach() { window.removeEventListener('keydown', onKey); },
  };
}
