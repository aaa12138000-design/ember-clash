// Seeded randomness (mulberry32). The same seed always yields the same
// sequence, so the CPU's decisions and the scripted screenshot scenes replay
// exactly, frame for frame.

/** A function that returns the next pseudo-random number in [0, 1). */
export function makeRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** A whole number between min and max, inclusive, drawn from a seeded rng. */
export function intBetween(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** One element of a list, chosen by a seeded rng. */
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
