// Keyboard and mouse input for the game: it holds which keys are down (so the turkey keeps running
// while a key is held), which were pressed this frame (for one-shot actions), and the mouse for the
// menus. The game reads it each frame and calls endFrame() to clear the one-shot sets.

const MOVE = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
};

export function createInput(targetElement) {
  const held = new Set();
  const justPressed = new Set();
  const justReleased = new Set();
  const mouse = { x: 0, y: 0, ndcX: 0, ndcY: 0, down: false, clicked: false };
  let enabled = true;

  const onKeyDown = (event) => {
    if (!enabled) return;
    if (event.repeat) return;
    held.add(event.code);
    justPressed.add(event.code);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(event.code)) event.preventDefault();
  };
  const onKeyUp = (event) => {
    held.delete(event.code);
    justReleased.add(event.code);
  };
  const onBlur = () => held.clear();
  const setMouse = (event) => {
    const rect = targetElement.getBoundingClientRect();
    mouse.x = event.clientX - rect.left;
    mouse.y = event.clientY - rect.top;
    mouse.ndcX = (mouse.x / rect.width) * 2 - 1;
    mouse.ndcY = -(mouse.y / rect.height) * 2 + 1;
  };
  const onMouseMove = (event) => setMouse(event);
  const onMouseDown = (event) => { if (event.button === 0) { setMouse(event); mouse.down = true; mouse.clicked = true; } };
  const onMouseUp = (event) => { if (event.button === 0) mouse.down = false; };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  const anyDown = (codes) => codes.some((code) => held.has(code));

  return {
    mouse,
    isDown: (code) => held.has(code),
    pressed: (code) => justPressed.has(code),
    released: (code) => justReleased.has(code),
    /** The move axis from WASD/arrows, each component -1..1 (not yet normalized). */
    moveAxis() {
      return {
        x: (anyDown(MOVE.right) ? 1 : 0) - (anyDown(MOVE.left) ? 1 : 0),
        z: (anyDown(MOVE.down) ? 1 : 0) - (anyDown(MOVE.up) ? 1 : 0),
      };
    },
    sprintHeld: () => held.has('ShiftLeft') || held.has('ShiftRight'),
    anyKey: () => justPressed.size > 0,
    setEnabled(value) { enabled = value; if (!value) held.clear(); },
    endFrame() {
      justPressed.clear();
      justReleased.clear();
      mouse.clicked = false;
    },
    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
    },
  };
}
