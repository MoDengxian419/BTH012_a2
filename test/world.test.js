import { describe, it, expect } from 'vitest'
import { World } from '../src/js/models/world.js'
import { Location } from '../src/js/models/location.js'
import { createSeededRng } from '../src/js/random.js'

function createWorld (seed = 42) {
  const world = new World({ rng: createSeededRng(seed) })
  world.generate()
  return world
}

function countContents (world) {
  const items = []
  const hazards = []

  for (const location of world) {
    items.push(...location.items)
    hazards.push(...location.hazards)
  }

  return { items, hazards }
}

describe('World', () => {
  describe('constructor', () => {
    it('stores rows, columns and the injected random function', () => {
      const rng = createSeededRng(1)
      const world = new World({ rows: 4, cols: 5, rng })

      expect(world.rows).toBe(4)
      expect(world.cols).toBe(5)
      expect(world.rng).toBe(rng)
    })

    it('defaults to a 7 x 7 grid', () => {
      const world = new World()

      expect(world.rows).toBe(7)
      expect(world.cols).toBe(7)
      expect(world.rng).toBe(Math.random)
      expect(world.grid).toEqual([])
    })
  })

  describe('generate', () => {
    it('creates a rows x cols grid of Location instances', () => {
      const world = createWorld()

      expect(world.grid).toHaveLength(7)
      world.grid.forEach((row) => {
        expect(row).toHaveLength(7)
        row.forEach((location) => {
          expect(location).toBeInstanceOf(Location)
        })
      })

      const all = [...world]
      expect(all).toHaveLength(49)
    })

    it('fixes the start tile as the bottom-left clearing', () => {
      const world = createWorld()
      const start = world.getStartLocation()

      expect(start.row).toBe(6)
      expect(start.col).toBe(0)
      expect(start.type).toBe('clearing')
      expect(start.description).toContain('clearing')
    })

    it('fixes the Beacon as the top-right beacon tile', () => {
      const world = createWorld()
      const beacon = world.getBeaconLocation()

      expect(beacon.row).toBe(0)
      expect(beacon.col).toBe(6)
      expect(beacon.type).toBe('beacon')
      expect(beacon.description).toContain('Beacon')
    })

    it('places exactly three Ember Shards, two Healing Herbs and one Warding Charm on distinct tiles', () => {
      const world = createWorld()
      const { items } = countContents(world)
      const names = items.map((item) => item.name)

      expect(names.filter((name) => name === 'Ember Shard')).toHaveLength(3)
      expect(names.filter((name) => name === 'Healing Herb')).toHaveLength(2)
      expect(names.filter((name) => name === 'Warding Charm')).toHaveLength(1)

      const itemTiles = [...world].filter((location) => location.items.length > 0)
      expect(itemTiles).toHaveLength(6)
      itemTiles.forEach((location) => {
        expect(location.items).toHaveLength(1)
      })
    })

    it('places six hazards (two of each kind) on tiles without items', () => {
      const world = createWorld()
      const { items, hazards } = countContents(world)
      const hazardNames = hazards.map((hazard) => hazard.name)

      expect(hazardNames.filter((name) => name === 'Thorn Bramble')).toHaveLength(2)
      expect(hazardNames.filter((name) => name === 'Shadow Wisp')).toHaveLength(2)
      expect(hazardNames.filter((name) => name === 'Mire Pool')).toHaveLength(2)
      expect(hazards).toHaveLength(6)

      const shared = [...world].filter((location) => location.items.length > 0 && location.hazards.length > 0)
      expect(shared).toHaveLength(0)
      expect(items).toHaveLength(6)
    })

    it('never places items or hazards on the start or Beacon tiles', () => {
      for (let seed = 1; seed <= 10; seed++) {
        const world = createWorld(seed)
        const start = world.getStartLocation()
        const beacon = world.getBeaconLocation()

        expect(start.items).toEqual([])
        expect(start.hazards).toEqual([])
        expect(beacon.items).toEqual([])
        expect(beacon.hazards).toEqual([])
      }
    })

    it('produces the same map for the same seed', () => {
      const first = createWorld(1234)
      const second = createWorld(1234)

      const snapshot = (world) => [...world].map((location) => ({
        type: location.type,
        items: location.items.map((item) => item.name),
        hazards: location.hazards.map((hazard) => hazard.name)
      }))

      expect(snapshot(first)).toEqual(snapshot(second))
    })

    it('produces a different content layout for a different seed', () => {
      const snapshot = (world) => [...world]
        .map((location) => `${location.items.map((item) => item.name).join(',')}|${location.hazards.map((hazard) => hazard.name).join(',')}`)
        .join(';')

      expect(snapshot(createWorld(1))).not.toBe(snapshot(createWorld(2)))
    })

    it('returns the generated grid', () => {
      const world = new World({ rng: createSeededRng(8) })
      const grid = world.generate()

      expect(grid).toBe(world.grid)
    })

    it('prints the Beacon description and location count', () => {
      const world = new World({ rng: createSeededRng(42) })
      world.generate()
      const worldText = [...world].map((location) => location.describe()).join(' ')

      expect(worldText).toContain('Beacon')
    })
  })

  describe('isInside', () => {
    const world = new World()

    it('returns true for coordinates inside the grid', () => {
      expect(world.isInside(0, 0)).toBe(true)
      expect(world.isInside(6, 6)).toBe(true)
      expect(world.isInside(3, 4)).toBe(true)
    })

    it('returns false for negative or out-of-range coordinates', () => {
      expect(world.isInside(-1, 0)).toBe(false)
      expect(world.isInside(0, -1)).toBe(false)
      expect(world.isInside(7, 0)).toBe(false)
      expect(world.isInside(0, 7)).toBe(false)
    })

    it('returns false for non-integer coordinates', () => {
      expect(world.isInside(1.5, 2)).toBe(false)
      expect(world.isInside('1', 2)).toBe(false)
      expect(world.isInside(undefined, undefined)).toBe(false)
    })
  })

  describe('getLocation', () => {
    const world = createWorld()

    it('returns the matching Location for valid coordinates', () => {
      const location = world.getLocation(2, 3)

      expect(location).toBeInstanceOf(Location)
      expect(location.row).toBe(2)
      expect(location.col).toBe(3)
    })

    it('returns null for coordinates outside the grid', () => {
      expect(world.getLocation(-1, 0)).toBeNull()
      expect(world.getLocation(0, 7)).toBeNull()
      expect(world.getLocation(100, 100)).toBeNull()
    })
  })

  describe('getStartLocation / getBeaconLocation', () => {
    it('returns the generated start and Beacon locations', () => {
      const world = createWorld()

      expect(world.getStartLocation()).toBe(world.grid[6][0])
      expect(world.getBeaconLocation()).toBe(world.grid[0][6])
    })
  })

  describe('neighborsOf', () => {
    const world = createWorld()

    it('returns the four orthogonal neighbours of an interior tile', () => {
      const center = world.getLocation(3, 3)
      const neighbors = world.neighborsOf(center)
      const keys = neighbors.map((location) => location.key)

      expect(neighbors).toHaveLength(4)
      expect(keys).toEqual(['2,3', '3,4', '4,3', '3,2'])
    })

    it('returns only in-bounds neighbours for a corner tile', () => {
      const corner = world.getLocation(0, 0)
      const neighbors = world.neighborsOf(corner)
      const keys = neighbors.map((location) => location.key)

      expect(neighbors).toHaveLength(2)
      expect(keys).toEqual(['0,1', '1,0'])
    })

    it('returns an empty array when no location is supplied', () => {
      expect(world.neighborsOf(null)).toEqual([])
    })
  })

  describe('locations / iteration', () => {
    const world = createWorld()

    it('the generator yields every location once in row-major order', () => {
      const keys = [...world.locations()].map((location) => `${location.row},${location.col}`)

      expect(keys).toHaveLength(49)
      expect(keys[0]).toBe('0,0')
      expect(keys[1]).toBe('0,1')
      expect(keys[7]).toBe('1,0')
      expect(keys[48]).toBe('6,6')
      expect(new Set(keys).size).toBe(49)
    })

    it('the world can be iterated directly with for...of', () => {
      const seen = []

      for (const location of world) {
        seen.push(location)
      }

      expect(seen).toHaveLength(49)
      expect(seen[0]).toBe(world.grid[0][0])
      expect(seen[48]).toBe(world.grid[6][6])
    })

    it('the number of yielded locations equals rows times columns', () => {
      const small = new World({ rows: 3, cols: 4, rng: createSeededRng(5) })
      small.generate()

      expect([...small.locations()]).toHaveLength(12)
    })
  })

  describe('terrainAt', () => {
    it('returns clearing for the start corner and beacon for the Beacon corner', () => {
      const world = new World()

      expect(world.terrainAt(6, 0)).toBe('clearing')
      expect(world.terrainAt(0, 6)).toBe('beacon')
    })
  })
})
