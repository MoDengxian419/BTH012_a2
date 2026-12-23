import { describe, it, expect } from 'vitest'
import { createSeededRng, randomInt, shuffle } from '../src/js/random.js'

describe('random', () => {
  describe('createSeededRng', () => {
    it('returns the same sequence for the same seed', () => {
      const first = createSeededRng(42)
      const second = createSeededRng(42)
      const firstValues = [first(), first(), first(), first()]
      const secondValues = [second(), second(), second(), second()]

      expect(firstValues).toEqual(secondValues)
    })

    it('returns numbers in the range [0, 1)', () => {
      const rng = createSeededRng(7)
      for (let i = 0; i < 50; i++) {
        const value = rng()
        expect(value).toBeGreaterThanOrEqual(0)
        expect(value).toBeLessThan(1)
      }
    })

    it('returns different sequences for different seeds', () => {
      const first = createSeededRng(1)()
      const second = createSeededRng(2)()
      expect(first).not.toBe(second)
    })
  })

  describe('randomInt', () => {
    it('returns integers within the inclusive range', () => {
      const rng = createSeededRng(99)
      for (let i = 0; i < 100; i++) {
        const value = randomInt(rng, 3, 7)
        expect(Number.isInteger(value)).toBe(true)
        expect(value).toBeGreaterThanOrEqual(3)
        expect(value).toBeLessThanOrEqual(7)
      }
    })

    it('returns the minimum when the generator returns 0', () => {
      expect(randomInt(() => 0, 4, 9)).toBe(4)
    })

    it('handles a range of a single value', () => {
      expect(randomInt(() => 0.5, 6, 6)).toBe(6)
    })
  })

  describe('shuffle', () => {
    it('returns a new array with the same elements', () => {
      const input = [1, 2, 3, 4, 5]
      const result = shuffle(input, createSeededRng(3))

      expect(result).not.toBe(input)
      expect([...result].sort((a, b) => a - b)).toEqual(input)
    })

    it('does not mutate the input array', () => {
      const input = ['a', 'b', 'c', 'd']
      const copy = [...input]
      shuffle(input, createSeededRng(11))

      expect(input).toEqual(copy)
    })

    it('is deterministic for a seeded generator', () => {
      const input = [1, 2, 3, 4, 5, 6, 7]
      const first = shuffle(input, createSeededRng(123))
      const second = shuffle(input, createSeededRng(123))

      expect(first).toEqual(second)
    })

    it('returns an empty array for empty input', () => {
      expect(shuffle([], createSeededRng(1))).toEqual([])
    })
  })
})
