// Keyboard and mouse input, nothing else. Arrows or WASD thrust the ship, E scans, P pauses,
// Space or a click confirms. A click on a planet or an anomaly locks it as the scan target
// so the pilot can see the route to it. The game reads actions once per frame.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SCAN = 4;
export const ACTION_MUTE = 8;

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  Space: 'confirm', Enter: 'confirm',
  KeyP: 'pause', Escape: 'pause',
  KeyE: 'scan',
  KeyM: 'mute',
};

export function createInput(canvas) {
  const held = { left: false, right: false, up: false, down: false };
  let actions = 0;
  let click = null;

  function clearHeld() {
    held.left = false;
    held.right = false;
    held.up = false;
    held.down = false;
  }

  function keyDown(event) {
    const name = KEYMAP[event.code];
    if (name === undefined) return;
    event.preventDefault();
    if (name === 'confirm') { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (name === 'pause') { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (name === 'scan') { if (!event.repeat) actions |= ACTION_SCAN; }
    else if (name === 'mute') { if (!event.repeat) actions |= ACTION_MUTE; }
    else held[name] = true;
  }

  function keyUp(event) {
    const name = KEYMAP[event.code];
    if (name !== undefined && held[name] !== undefined) held[name] = false;
  }

  function pointerDown(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    canvas.focus({ preventScroll: true });
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    click = { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
    actions |= ACTION_CONFIRM;
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  window.addEventListener('blur', clearHeld);
  canvas.addEventListener('pointerdown', pointerDown);

  function direction() {
    return {
      x: (held.right ? 1 : 0) - (held.left ? 1 : 0),
      y: (held.down ? 1 : 0) - (held.up ? 1 : 0),
    };
  }

  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  function takeClick() {
    const taken = click;
    click = null;
    return taken;
  }

  return { direction, takeActions, takeClick };
}
