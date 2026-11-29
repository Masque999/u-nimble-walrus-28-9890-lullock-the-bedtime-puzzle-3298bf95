// Boot and the one loop: input is read every frame, the puzzle advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The session moves through four screens — title, play,
// the breathing cue, and sleep well — and a held key turns its ring gently: the
// turn eases in over half a second and never rushes, because nothing in this
// game is allowed to hurry.
//
// ?seed=N fixes the sky and the star pattern. ?shot=start|play|dim|breath (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.

import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createPuzzle, dimLevel, isBreathing, isFinished, resetPuzzle, stepPuzzle } from './puzzle.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_BREATH, SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createLullaby } from './audio.js';
import { SHOT_TIME, stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;
/** Seconds for a held key's turn to ease from still to its full gentle speed. */
const EASE_IN = 0.6;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const puzzle = createPuzzle(createRandom(seed));
const renderer = createRenderer(canvas);
const lullaby = createLullaby();

function runShot(name) {
  const scene = stageShot(name, puzzle);
  let painted = 0;
  function paint() {
    renderer.draw(puzzle, scene.screen, SHOT_TIME);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let keyHeldTime = 0;
  let lastDirection = 0;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startSession() {
    lullaby.ensure();
    screen = SCREEN_PLAY;
    announce('Playing. Turn a ring until its stars rest on the pale marks.');
  }

  function restart() {
    resetPuzzle(puzzle, createRandom(Math.floor(Math.random() * 4294967296)));
    screen = SCREEN_TITLE;
    announce('Lullock. Press Space or click to begin.');
  }

  function handleActions() {
    const actions = input.takeActions();
    const chosen = input.takeChosenRing();
    if (chosen >= 0 && chosen < puzzle.rings.length) puzzle.selected = chosen;
    if (actions & ACTION_MUTE) {
      const muted = lullaby.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM) {
      lullaby.ensure();
      if (screen === SCREEN_TITLE) startSession();
    } else if (actions & ACTION_RESTART && (screen === SCREEN_END || screen === SCREEN_BREATH)) {
      restart();
    }
  }

  function step() {
    // A held key eases the turn in, so the ring never lurches.
    const direction = input.direction();
    if (direction !== 0 && direction === lastDirection) keyHeldTime += STEP;
    else if (direction !== 0) keyHeldTime = STEP;
    else keyHeldTime = 0;
    lastDirection = direction;
    const ease = Math.min(1, keyHeldTime / EASE_IN);
    const ring = puzzle.rings[puzzle.selected];
    const keyTurn = ring && !ring.settled ? direction * ring.speed * ease * STEP : 0;
    const drag = input.takeDrag();
    let dragTurn = 0;
    if (drag.ring >= 0 && drag.ring === puzzle.selected && drag.delta !== 0) {
      const dragged = puzzle.rings[drag.ring];
      if (dragged && !dragged.settled) dragTurn = drag.delta;
    }
    const settled = stepPuzzle(puzzle, STEP, puzzle.selected, keyTurn + dragTurn);
    if (settled.length > 0) {
      lullaby.chime();
      const left = puzzle.rings.length - puzzle.settledCount;
      announce(left === 0 ? 'All rings settled. Breathe in…' : `A ring settles. ${left} to go. The room dims a little.`);
    }
    lullaby.setDim(dimLevel(puzzle));
    if (isBreathing(puzzle) && screen === SCREEN_PLAY) {
      screen = SCREEN_BREATH;
      announce('The puzzle is done. Breathe in… and out.');
    } else if (isFinished(puzzle) && screen === SCREEN_BREATH) {
      screen = SCREEN_END;
      announce('Sleep well.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP) {
      if (screen !== SCREEN_TITLE) step();
      accumulator -= STEP;
    }
    renderer.draw(puzzle, screen, now / 1000);
  }

  // Leaving the tab simply lets the night wait; nothing here can be lost.
  announce('Lullock. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
