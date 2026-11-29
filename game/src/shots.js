// The screenshot scenes behind ?shot=start|play|dim|breath. Each one sets a real
// puzzle to a real moment of a session — the title, a ring settling, the room
// nearly dark, the breathing cue — and hands back the screen to draw and the
// fixed moment to draw it at, so the same seed always gives the same frame.
// Nothing here is staged art: every frame is the app's own code, mid-session.

import { SCREEN_BREATH, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** The fixed moment, in seconds, each scene is painted at. */
export const SHOT_TIME = 12.5;

function settle(puzzle, index) {
  const ring = puzzle.rings[index];
  ring.angle = ring.solution;
  ring.settled = true;
  ring.settleGlow = 0.6;
  puzzle.settledCount += 1;
}

/**
 * Set `puzzle` to the named scene (start, play, dim or breath; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, puzzle) {
  if (name === 'play') {
    settle(puzzle, 0);
    // The middle ring, half turned toward its marks, still searching.
    puzzle.rings[1].angle = puzzle.rings[1].solution - 0.55;
    puzzle.selected = 1;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'dim') {
    settle(puzzle, 0);
    settle(puzzle, 1);
    // The far ring almost home: its stars nearly touch their marks, glowing.
    puzzle.rings[2].angle = puzzle.rings[2].solution - 0.14;
    puzzle.selected = 2;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'breath') {
    settle(puzzle, 0);
    settle(puzzle, 1);
    settle(puzzle, 2);
    // Halfway through the first slow breath in.
    puzzle.breathTime = 2.5;
    puzzle.breathsDone = 0;
    return { screen: SCREEN_BREATH };
  }
  puzzle.selected = 1;
  return { screen: SCREEN_TITLE };
}
