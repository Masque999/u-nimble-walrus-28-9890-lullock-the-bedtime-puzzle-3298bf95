// Lullock tuning: every number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size. Everything here is slow on purpose: nothing in a
// bedtime puzzle should ever move fast.

export const FIELD = { width: 1280, height: 720, centreX: 640, centreY: 360 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Three rings, near to far. Each ring's stars sit at fixed offsets around it; the
 *  pale marks on the sky are placed so that one slow turn lines them all up. */
export const RINGS = [
  { radius: 118, stars: 3, solution: 0.62, speed: 0.55, width: 3 },
  { radius: 188, stars: 4, solution: -1.15, speed: 0.45, width: 3 },
  { radius: 258, stars: 5, solution: 2.35, speed: 0.36, width: 3 },
];

/** How close, in radians, every star must sit to its mark before a ring settles. */
export const ALIGN_TOLERANCE = 0.09;
/** How close a star must be before its mark starts to glow in welcome. */
export const NEAR_TOLERANCE = 0.45;

/** How far the scene dims with each settled ring, as a fraction of full dark. */
export const DIM_PER_RING = 0.16;
/** The extra dim that falls once the breathing cue begins. */
export const DIM_BREATH = 0.18;

/** One slow breath: seconds in, seconds held, seconds out. Three breaths close a session. */
export const BREATH = { inhale: 5, hold: 2, exhale: 6, count: 3 };

/** Fireflies that drift across the sky, purely for company; they never affect play. */
export const FIREFLIES = 14;

/** Stars scattered in the sky, placed by the seeded random so every visit matches. */
export const SKY_STARS = 90;

export const PALETTE = {
  skyTop: '#1d2440',
  skyBottom: '#0b0e1e',
  skyTopDim: '#12162c',
  skyBottomDim: '#05060f',
  moon: '#f4ead2',
  moonGlow: '#e8d9a8',
  ring: '#8d97b8',
  ringSelected: '#d9c98f',
  ringSettled: '#7fae8a',
  star: '#ffe9a8',
  mark: '#5a6486',
  markNear: '#cfd6ee',
  text: '#e9e4d4',
  muted: '#9aa1bd',
  breath: '#cdd3ea',
  veil: '#04060f',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
