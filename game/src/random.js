// A tiny seeded random source (mulberry32): the same seed always grows the
// same year, which is what makes the screenshot scenes reproducible.

export function createRandom(seed) {
  let state = seed >>> 0;
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    /** An integer in [0, n). */
    int(n) {
      return Math.floor(next() * n);
    },
    /** One item of the list, by the stream. */
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
  };
}
