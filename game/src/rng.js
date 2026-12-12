// rng.js — deterministic seeded randomness, so every level seed rebuilds
// the exact same maze on every machine and every run.

export function makeSeededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

export function randomInt(random, low, highExclusive) {
  return low + Math.floor(random() * (highExclusive - low));
}

export function shuffledCopy(random, items) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const held = copy[i];
    copy[i] = copy[j];
    copy[j] = held;
  }
  return copy;
}

export function pickOne(random, items) {
  return items[Math.floor(random() * items.length)];
}
