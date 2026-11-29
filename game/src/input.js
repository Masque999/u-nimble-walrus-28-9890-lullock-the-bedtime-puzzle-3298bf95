// Input, kept slow and forgiving. Arrow keys or A/D turn the chosen ring; 1, 2
// and 3 choose a ring; clicking a ring chooses it; dragging around the circle
// turns it by the angle the pointer sweeps, so a tired hand can steer with the
// mouse alone. Space or Enter confirms on the title screen, R begins again
// after the breathing cue, M quiets the hum. Nothing here hurries the player:
// key turns ease in and out, and a drag never jumps the ring.

import { FIELD, RINGS } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_RESTART = 2;
export const ACTION_MUTE = 4;

export function createInput(canvas) {
  let heldLeft = false;
  let heldRight = false;
  let actions = 0;
  let dragAngle = null;
  let dragRing = -1;
  let dragDelta = 0;

  function canvasAngle(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * FIELD.width;
    const y = ((event.clientY - rect.top) / rect.height) * FIELD.height;
    return { angle: Math.atan2(y - FIELD.centreY, x - FIELD.centreX), radius: Math.hypot(x - FIELD.centreX, y - FIELD.centreY) };
  }

  function nearestRing(radius) {
    let best = 0;
    let bestGap = Infinity;
    RINGS.forEach((spec, index) => {
      const gap = Math.abs(spec.radius - radius);
      if (gap < bestGap) {
        bestGap = gap;
        best = index;
      }
    });
    return best;
  }

  function angleGap(a, b) {
    let gap = (a - b) % (Math.PI * 2);
    if (gap > Math.PI) gap -= Math.PI * 2;
    if (gap <= -Math.PI) gap += Math.PI * 2;
    return gap;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') heldLeft = true;
    else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') heldRight = true;
    else if (event.key === ' ' || event.key === 'Enter') actions |= ACTION_CONFIRM;
    else if (event.key === 'r' || event.key === 'R') actions |= ACTION_RESTART;
    else if (event.key === 'm' || event.key === 'M') actions |= ACTION_MUTE;
    else if (event.key === '1' || event.key === '2' || event.key === '3') selectRing(Number(event.key) - 1);
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === ' ') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') heldLeft = false;
    else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') heldRight = false;
  });

  // The main loop asks which ring the keys chose since its last read.
  let chosenRing = -1;
  function selectRing(index) {
    chosenRing = index;
  }

  canvas.addEventListener('pointerdown', (event) => {
    const { angle, radius } = canvasAngle(event);
    dragRing = nearestRing(radius);
    dragAngle = angle;
    dragDelta = 0;
    chosenRing = dragRing;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (dragAngle === null) return;
    const { angle } = canvasAngle(event);
    const delta = angleGap(angle, dragAngle);
    dragAngle = angle;
    dragDelta += delta;
  });
  canvas.addEventListener('pointerup', (event) => {
    if (dragAngle === null) return;
    dragAngle = null;
    // A click without a drag is a confirmation on the title screen.
    if (Math.abs(dragDelta) < 0.02) actions |= ACTION_CONFIRM;
    dragRing = -1;
  });

  /** -1, 0 or 1: which way the held keys want the ring to turn. */
  function direction() {
    if (heldLeft && !heldRight) return -1;
    if (heldRight && !heldLeft) return 1;
    return 0;
  }

  /** The ring the pointer or the number keys chose since the last read, or -1. */
  function takeChosenRing() {
    const ring = chosenRing;
    chosenRing = -1;
    return ring;
  }

  /** The angle the pointer swept since the last read, for the dragged ring. */
  function takeDrag() {
    const delta = dragDelta;
    dragDelta = 0;
    return { ring: dragRing, delta };
  }

  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  return { direction, takeActions, takeChosenRing, takeDrag };
}
