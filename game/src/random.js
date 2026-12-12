// random.js — seeded randomness. One seed builds the whole pass:
// regions, terrain, gear, quest and enemy intents all draw from it,
// so a seed number fully names a run and can be shared or replayed.

// Hash any integer seed into a 32-bit state (splitmix-style avalanche).
export function hashSeed(seed) {
  let h = (seed >>> 0) || 1;
  h = Math.imul(h ^ (h >>> 16), 0x21f0aaad);
  h = Math.imul(h ^ (h >>> 15), 0x735a2d97);
  return (h ^ (h >>> 15)) >>> 0;
}

// mulberry32: small, fast, deterministic PRNG stream.
export function makeRng(seed) {
  let state = hashSeed(seed);
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    // Integer in [lo, hi] inclusive.
    int(lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    chance(p) { return next() < p; },
    shuffle(list) {
      const a = [...list];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
  };
}

// A separate stream for combat rolls, so fighting never reshapes the map.
export function combatRng(seed) {
  return makeRng((seed ^ 0x9e3779b9) >>> 0);
}
