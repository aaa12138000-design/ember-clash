// Ember Clash — a tiny seeded random number generator (mulberry32) plus the
// helpers the game uses. Everything that must be repeatable — the CPU brain,
// particles, the screenshot poses — draws from an Rng created with a fixed
// seed, so the same seed always plays the same match.

export function makeRng(seed) {
  let a = seed >>> 0;
  return {
    next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    range(min, max) {
      return min + this.next() * (max - min);
    },
    int(min, max) {
      return Math.floor(this.range(min, max + 1));
    },
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    },
    chance(p) {
      return this.next() < p;
    },
  };
}

// A fixed-seed convenience RNG for cosmetic effects that never touch the
// simulation, so the game stays fully deterministic.
export const liveRng = makeRng(0xC10C4);
