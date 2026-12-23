import { Location } from './location.js'
import {
  createEmberShard,
  createHealingHerb,
  createWardingCharm
} from './item.js'
import {
  createMirePool,
  createShadowWisp,
  createThornBramble
} from './hazard.js'
import { randomInt, shuffle } from '../random.js'

const TERRAIN_POOL = ['forest', 'forest', 'forest', 'marsh', 'marsh', 'ruin', 'ruin']

const TERRAIN_DESCRIPTIONS = {
  clearing: 'A moonlit clearing where your journey begins.',
  forest: 'Dense forest canopy filters the moonlight.',
  marsh: 'Mist drifts over dark, shallow water.',
  ruin: 'Moss-covered stones of an older age crumble here.',
  beacon: 'The ancient Beacon waits on a circle of weathered stone.'
}

// Ordered placements: three shards, two herbs and one charm, then six hazards.
// Each factory is an arrow function closed over the item/hazard definition.
const ITEM_PLACEMENTS = [
  createEmberShard, createEmberShard, createEmberShard,
  createHealingHerb, createHealingHerb, createWardingCharm
]

const HAZARD_PLACEMENTS = [
  createThornBramble, createThornBramble,
  createShadowWisp, createShadowWisp,
  createMirePool, createMirePool
]

/**
 * The game world: a two-dimensional grid of Location objects.
 * The random function is injected so tests can use a seeded generator and
 * reproduce the exact same map.
 */
export class World {
  constructor ({ rows = 7, cols = 7, rng = Math.random } = {}) {
    this.rows = rows
    this.cols = cols
    this.rng = rng
    this.grid = []
  }

  /**
   * Generate the terrain grid, fix the start and Beacon tiles and place
   * items and hazards on distinct random tiles.
   *
   * @returns {Array<Array<object>>} The generated grid of locations.
   */
  generate () {
    this.grid = []

    for (let row = 0; row < this.rows; row++) {
      const rowLocations = []
      for (let col = 0; col < this.cols; col++) {
        const type = this.terrainAt(row, col)
        rowLocations.push(new Location({
          row,
          col,
          type,
          description: TERRAIN_DESCRIPTIONS[type]
        }))
      }
      this.grid.push(rowLocations)
    }

    const candidates = []
    for (const location of this.locations()) {
      if (location.key === this.getStartLocation().key) {
        continue
      }
      if (location.key === this.getBeaconLocation().key) {
        continue
      }
      candidates.push(location)
    }

    const shuffled = shuffle(candidates, this.rng)
    let cursor = 0

    for (const createItem of ITEM_PLACEMENTS) {
      const location = shuffled[cursor++]
      if (!location) {
        break
      }
      location.addItem(createItem())
    }

    for (const createHazard of HAZARD_PLACEMENTS) {
      const location = shuffled[cursor++]
      if (!location) {
        break
      }
      location.addHazard(createHazard())
    }

    return this.grid
  }

  /**
   * Pick the terrain type for a tile. Start and Beacon are fixed.
   *
   * @param {number} row - The row index.
   * @param {number} col - The column index.
   * @returns {string} The terrain type.
   */
  terrainAt (row, col) {
    if (row === this.rows - 1 && col === 0) {
      return 'clearing'
    }
    if (row === 0 && col === this.cols - 1) {
      return 'beacon'
    }
    return TERRAIN_POOL[randomInt(this.rng, 0, TERRAIN_POOL.length - 1)]
  }

  /**
   * @param {number} row - Row index.
   * @param {number} col - Column index.
   * @returns {boolean} True when the coordinates are inside the grid.
   */
  isInside (row, col) {
    return Number.isInteger(row) && Number.isInteger(col) &&
      row >= 0 && row < this.rows && col >= 0 && col < this.cols
  }

  /**
   * @param {number} row - Row index.
   * @param {number} col - Column index.
   * @returns {object|null} The location, or null when outside the grid.
   */
  getLocation (row, col) {
    if (!this.isInside(row, col)) {
      return null
    }
    return this.grid[row]?.[col] ?? null
  }

  /**
   * @returns {object} The bottom-left clearing where the player starts.
   */
  getStartLocation () {
    return this.getLocation(this.rows - 1, 0)
  }

  /**
   * @returns {object} The top-right Beacon location.
   */
  getBeaconLocation () {
    return this.getLocation(0, this.cols - 1)
  }

  /**
   * @param {object} location - A tile.
   * @returns {Array<object>} The existing orthogonal neighbours in the order up, right, down, left.
   */
  neighborsOf (location) {
    if (!location) {
      return []
    }
    const offsets = [[-1, 0], [0, 1], [1, 0], [0, -1]]
    return offsets
      .map(([dRow, dCol]) => this.getLocation(location.row + dRow, location.col + dCol))
      .filter((neighbor) => neighbor !== null)
  }

  /**
   * Generator yielding every location once in row-major order.
   *
   * @yields {object} The next Location.
   */
  * locations () {
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        const location = this.getLocation(row, col)
        if (location) {
          yield location
        }
      }
    }
  }

  /**
   * Make the world iterable with for...of.
   *
   * @returns {Generator<object>} Iterator over all locations.
   */
  [Symbol.iterator] () {
    return this.locations()
  }
}
