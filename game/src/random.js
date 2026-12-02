// Verdania — a tiny seeded random generator (mulberry32). Weather and the
// staged screenshot scenes must come out the same every run, so nothing in
// the game calls Math.random for anything that shapes the garden.

export function makeRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
