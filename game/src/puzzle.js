// The puzzle itself: three rings around a sleeping moon. Each ring carries stars at
// fixed offsets; the sky carries pale marks placed so that exactly one angle lines
// every star up with its mark. Turn a ring slowly until its stars rest on the
// marks and it settles: a soft chime, a firefly drifts home, the room dims a
// little and the hum quiets. There is no score, no timer and no fail state; a
// settled ring simply stays settled, and the session ends in a breathing cue.
//
// Angles are radians around the centre, measured from east, turning clockwise
// as they grow (canvas y grows downward). A ring's angle starts away from its
// solution so the first turn is always a real one.

import { ALIGN_TOLERANCE, BREATH, DIM_BREATH, DIM_PER_RING, FIREFLIES, NEAR_TOLERANCE, RINGS, SKY_STARS } from './config.js';
import { range } from './random.js';

const TAU = Math.PI * 2;

/** The shortest signed distance between two angles, in (-PI, PI]. */
export function angleGap(a, b) {
  let gap = (a - b) % TAU;
  if (gap > Math.PI) gap -= TAU;
  if (gap <= -Math.PI) gap += TAU;
  return gap;
}

function makeRing(spec, index, random) {
  const offsets = [];
  const spread = TAU / spec.stars;
  for (let i = 0; i < spec.stars; i += 1) {
    // Evenly spaced, each nudged a little so the pattern reads as a constellation.
    offsets.push(i * spread + range(random, -0.14, 0.14));
  }
  const solution = spec.solution;
  const marks = offsets.map((offset) => solution + offset);
  return {
    index,
    radius: spec.radius,
    width: spec.width,
    speed: spec.speed,
    offsets,
    marks,
    solution,
    // Start a good turn away from the solution, in a different direction per ring.
    angle: solution + (index % 2 === 0 ? 1.35 : -1.7),
    settled: false,
    settleGlow: 0,
  };
}

/** A fresh puzzle from a seeded stream. */
export function createPuzzle(random) {
  const rings = RINGS.map((spec, index) => makeRing(spec, index, random));
  const skyStars = [];
  for (let i = 0; i < SKY_STARS; i += 1) {
    skyStars.push({
      x: range(random, 24, 1256),
      y: range(random, 20, 700),
      size: range(random, 0.8, 2.2),
      twinkle: range(random, 0, TAU),
      speed: range(random, 0.4, 1.1),
    });
  }
  const fireflies = [];
  for (let i = 0; i < FIREFLIES; i += 1) {
    fireflies.push({
      x: range(random, 80, 1200),
      y: range(random, 80, 640),
      drift: range(random, 4, 11),
      phase: range(random, 0, TAU),
      size: range(random, 1.6, 3.0),
      home: -1,
    });
  }
  return {
    rings,
    skyStars,
    fireflies,
    selected: 1,
    settledCount: 0,
    // 0 while playing, then the breathing cue's elapsed seconds once all rings settle.
    breathTime: -1,
    breathsDone: 0,
  };
}

/** How far a ring's stars sit from their marks, worst star first, in radians. */
export function ringGap(ring) {
  let worst = 0;
  for (let i = 0; i < ring.offsets.length; i += 1) {
    const gap = Math.abs(angleGap(ring.angle + ring.offsets[i], ring.marks[i]));
    if (gap > worst) worst = gap;
  }
  return worst;
}

/** True while any star is close enough that its mark should glow in welcome. */
export function ringNear(ring) {
  return ringGap(ring) < NEAR_TOLERANCE;
}

/** How dark the scene is, 0 (wide awake) to 1 (nearly asleep). */
export function dimLevel(puzzle) {
  let dim = puzzle.settledCount * DIM_PER_RING;
  if (puzzle.breathTime >= 0) dim += DIM_BREATH;
  return Math.min(dim, 0.66);
}

/** True once every ring has settled and the breathing cue has begun. */
export function isBreathing(puzzle) {
  return puzzle.breathTime >= 0;
}

/** True once the last breath has run its course. */
export function isFinished(puzzle) {
  return puzzle.breathsDone >= BREATH.count;
}

/**
 * Turn the selected ring by `amount` radians (already eased by the caller), then
 * settle any ring whose stars now rest on their marks. Returns the rings that
 * settled on this step, so the caller can chime once for each.
 */
export function stepPuzzle(puzzle, step, selected, amount) {
  const settledNow = [];
  if (puzzle.breathTime >= 0) {
    puzzle.breathTime += step;
    const breathLength = BREATH.inhale + BREATH.hold + BREATH.exhale;
    puzzle.breathsDone = Math.min(BREATH.count, Math.floor(puzzle.breathTime / breathLength));
    return settledNow;
  }
  const ring = puzzle.rings[selected];
  if (ring && !ring.settled) {
    ring.angle += amount;
    if (ringGap(ring) <= ALIGN_TOLERANCE) {
      ring.angle = ring.solution;
      ring.settled = true;
      ring.settleGlow = 1;
      puzzle.settledCount += 1;
      settledNow.push(ring.index);
      const fly = puzzle.fireflies.find((f) => f.home < 0);
      if (fly) fly.home = ring.index;
    }
  }
  for (const r of puzzle.rings) {
    if (r.settleGlow > 0) r.settleGlow = Math.max(0, r.settleGlow - step * 0.25);
  }
  if (puzzle.settledCount === puzzle.rings.length) puzzle.breathTime = 0;
  return settledNow;
}

/** Which breath the cue is on, and where inside it: 0..1 through inhale, hold, exhale. */
export function breathPhase(puzzle) {
  const length = BREATH.inhale + BREATH.hold + BREATH.exhale;
  const into = puzzle.breathTime % length;
  if (into < BREATH.inhale) return { kind: 'in', t: into / BREATH.inhale, breath: puzzle.breathsDone + 1 };
  if (into < BREATH.inhale + BREATH.hold) return { kind: 'hold', t: (into - BREATH.inhale) / BREATH.hold, breath: puzzle.breathsDone + 1 };
  return { kind: 'out', t: (into - BREATH.inhale - BREATH.hold) / BREATH.exhale, breath: puzzle.breathsDone + 1 };
}

/** Start over: fresh rings, fresh sky, the moon awake again. */
export function resetPuzzle(puzzle, random) {
  const fresh = createPuzzle(random);
  puzzle.rings = fresh.rings;
  puzzle.skyStars = fresh.skyStars;
  puzzle.fireflies = fresh.fireflies;
  puzzle.selected = 1;
  puzzle.settledCount = 0;
  puzzle.breathTime = -1;
  puzzle.breathsDone = 0;
}
