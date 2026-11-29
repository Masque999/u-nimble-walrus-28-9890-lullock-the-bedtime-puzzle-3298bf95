// A tiny seeded random (mulberry32): the same seed always deals the same sky, the
// same star offsets and the same firefly paths, so a screenshot can be restaged
// exactly and a player who shares a seed shares a puzzle.

export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number in [min, max) from the seeded stream. */
export function range(random, min, max) {
  return min + random() * (max - min);
}
