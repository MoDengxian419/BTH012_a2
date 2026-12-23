/**
 * Deterministic pseudo-random helpers.
 * A seeded generator makes the map reproducible in tests and gives every
 * real game a unique layout when seeded with Date.now().
 */

/**
 * Create a mulberry32 pseudo-random generator.
 *
 * @param {number} seed - The seed for the sequence.
 * @returns {() => number} Function returning floats in the range [0, 1).
 */
export function createSeededRng (seed) {
  let state = Number(seed) >>> 0

  return () => {
    state = (state + 0x6D2B79F5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Return a random integer between min and max, both inclusive.
 *
 * @param {() => number} rng - The random generator.
 * @param {number} min - Lowest allowed value.
 * @param {number} max - Highest allowed value.
 * @returns {number} The random integer.
 */
export function randomInt (rng, min, max) {
  return Math.floor(rng() * (max - min + 1)) + min
}

/**
 * Return a shuffled copy of an array using the Fisher-Yates algorithm.
 * The input array is never mutated.
 *
 * @param {Array} items - The array to shuffle.
 * @param {() => number} rng - The random generator.
 * @returns {Array} A new shuffled array.
 */
export function shuffle (items, rng) {
  const result = [...items]

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const temp = result[i]
    result[i] = result[j]
    result[j] = temp
  }

  return result
}
