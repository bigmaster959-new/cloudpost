// Keyboard and touch input. Held keys are polled each frame; presses are
// queued so pause / mute / start never get lost between frames.
export const keys = new Set();
export const presses = [];
export const touch = { active: false, dx: 0, dy: 0, boost: false, id: null, startX: 0, startY: 0 };

const GAME_KEYS = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space',
  'KeyA', 'KeyD', 'KeyW', 'KeyS', 'ShiftLeft', 'ShiftRight',
]);

export function installInput(canvas, boostButton) {
  window.addEventListener('keydown', (e) => {
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (!e.repeat) presses.push(e.code);
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    if (boostButton && x > boostButton.x && y > boostButton.y) {
      touch.boost = true;
      return;
    }
    touch.active = true; touch.id = e.pointerId;
    touch.startX = e.clientX; touch.startY = e.clientY;
    touch.dx = 0; touch.dy = 0;
    presses.push('PointerStart');
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!touch.active || e.pointerId !== touch.id) return;
    const rect = canvas.getBoundingClientRect();
    touch.dx = (e.clientX - touch.startX) / rect.width * 2.4;
    touch.dy = (e.clientY - touch.startY) / rect.height * 2.4;
  });
  const end = (e) => {
    if (e.pointerId === touch.id) { touch.active = false; touch.dx = 0; touch.dy = 0; }
    touch.boost = false;
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
}

export function axis() {
  let x = 0, y = 0;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
  if (keys.has('ArrowUp') || keys.has('KeyW')) y -= 1;
  if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1;
  if (touch.active) {
    x += Math.max(-1, Math.min(1, touch.dx));
    y += Math.max(-1, Math.min(1, touch.dy));
  }
  return { x, y };
}

export function boosting() {
  return keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('Space') || touch.boost;
}

export function drainPresses() {
  const out = presses.slice();
  presses.length = 0;
  return out;
}
