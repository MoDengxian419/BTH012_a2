import { describe, it, expect } from 'vitest'
import { Location } from '../src/js/models/location.js'
import { createHealingHerb, createEmberShard } from '../src/js/models/item.js'
import { createThornBramble } from '../src/js/models/hazard.js'

describe('Location', () => {
  describe('constructor', () => {
    it('stores row, column, terrain type, description and image', () => {
      const location = new Location({
        row: 2,
        col: 5,
        type: 'ruin',
        description: 'Old stones.',
        image: 'tile_ruin.jpg'
      })

      expect(location.row).toBe(2)
      expect(location.col).toBe(5)
      expect(location.type).toBe('ruin')
      expect(location.description).toBe('Old stones.')
      expect(location.image).toBe('tile_ruin.jpg')
    })

    it('defaults type to forest', () => {
      const location = new Location({ row: 0, col: 0 })
      expect(location.type).toBe('forest')
      expect(location.description).toBe('')
    })

    it('starts with empty item and hazard arrays when none are supplied', () => {
      const location = new Location({ row: 1, col: 1 })
      expect(location.items).toEqual([])
      expect(location.hazards).toEqual([])
    })

    it('copies supplied items and hazards', () => {
      const item = createEmberShard()
      const hazard = createThornBramble()
      const items = [item]
      const hazards = [hazard]
      const location = new Location({ row: 1, col: 1, items, hazards })

      expect(location.items).toEqual([item])
      expect(location.hazards).toEqual([hazard])
      expect(location.items).not.toBe(items)
      expect(location.hazards).not.toBe(hazards)
    })

    it('exposes a key built from row and column', () => {
      const location = new Location({ row: 3, col: 4 })
      expect(location.key).toBe('3,4')
    })
  })

  describe('addItem', () => {
    it('appends an item to the tile and returns that item', () => {
      const location = new Location({ row: 0, col: 0 })
      const herb = createHealingHerb()

      const result = location.addItem(herb)

      expect(result).toBe(herb)
      expect(location.items).toEqual([herb])
    })
  })

  describe('findItem', () => {
    it('finds an item by name case-insensitively', () => {
      const location = new Location({ row: 0, col: 0 })
      const herb = location.addItem(createHealingHerb())

      expect(location.findItem('healing herb')).toBe(herb)
      expect(location.findItem('HEALING HERB')).toBe(herb)
    })

    it('returns undefined when no item matches', () => {
      const location = new Location({ row: 0, col: 0 })
      expect(location.findItem('Ember Shard')).toBeUndefined()
    })
  })

  describe('removeItem', () => {
    it('removes and returns an item matched by name', () => {
      const location = new Location({ row: 0, col: 0 })
      const herb = location.addItem(createHealingHerb())
      location.addItem(createEmberShard())

      const removed = location.removeItem('healing herb')

      expect(removed).toBe(herb)
      expect(location.items).toHaveLength(1)
      expect(location.items[0].name).toBe('Ember Shard')
    })

    it('removes and returns an item matched by object reference', () => {
      const location = new Location({ row: 0, col: 0 })
      const shard = location.addItem(createEmberShard())
      const herb = location.addItem(createHealingHerb())

      const removed = location.removeItem(shard)

      expect(removed).toBe(shard)
      expect(location.items).toEqual([herb])
    })

    it('returns null and leaves the items unchanged when the item is absent', () => {
      const location = new Location({ row: 0, col: 0 })
      location.addItem(createHealingHerb())

      expect(location.removeItem('Ember Shard')).toBeNull()
      expect(location.removeItem(createEmberShard())).toBeNull()
      expect(location.items).toHaveLength(1)
    })
  })

  describe('addHazard / hasHazard', () => {
    it('appends a hazard and returns it', () => {
      const location = new Location({ row: 0, col: 0 })
      const hazard = createThornBramble()

      const result = location.addHazard(hazard)

      expect(result).toBe(hazard)
      expect(location.hazards).toEqual([hazard])
    })

    it('reports true when the tile contains a hazard', () => {
      const location = new Location({ row: 0, col: 0 })
      location.addHazard(createThornBramble())

      expect(location.hasHazard()).toBe(true)
    })

    it('reports false when the tile has no hazards', () => {
      const location = new Location({ row: 0, col: 0 })
      expect(location.hasHazard()).toBe(false)
    })
  })

  describe('describe', () => {
    it('includes the terrain description', () => {
      const location = new Location({ row: 0, col: 0, description: 'Mist drifts here.' })
      expect(location.describe()).toContain('Mist drifts here.')
    })

    it('lists the names of items and hazards present', () => {
      const location = new Location({ row: 0, col: 0, description: 'A quiet ruin.' })
      location.addItem(createEmberShard())
      location.addHazard(createThornBramble())

      const text = location.describe()

      expect(text).toContain('Items: Ember Shard.')
      expect(text).toContain('Hazards: Thorn Bramble.')
    })

    it('describes a tile with no items or hazards without listing either', () => {
      const location = new Location({ row: 0, col: 0, description: 'A quiet ruin.' })
      const text = location.describe()

      expect(text).toContain('A quiet ruin.')
      expect(text).toContain('Nothing lies here.')
      expect(text).not.toContain('Items:')
      expect(text).not.toContain('Hazards:')
    })

    it('falls back to a generic description when description is empty', () => {
      const location = new Location({ row: 0, col: 0, type: 'marsh' })
      expect(location.describe()).toContain('A marsh tile.')
    })
  })
})
