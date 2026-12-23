import { describe, it, expect, vi } from 'vitest'
import {
  Item,
  createEmberShard,
  createHealingHerb,
  createWardingCharm
} from '../src/js/models/item.js'

describe('Item', () => {
  describe('constructor', () => {
    it('stores name, description, kind and consumable flag', () => {
      const item = new Item({
        name: 'Test Charm',
        description: 'A test item',
        kind: 'ward',
        consumable: true
      })

      expect(item.name).toBe('Test Charm')
      expect(item.description).toBe('A test item')
      expect(item.kind).toBe('ward')
      expect(item.consumable).toBe(true)
    })

    it('defaults kind to misc and consumable to false', () => {
      const item = new Item({ name: 'Plain Item' })

      expect(item.kind).toBe('misc')
      expect(item.consumable).toBe(false)
      expect(item.description).toBe('')
    })

    it('initialises an empty action map when none is supplied', () => {
      const item = new Item({ name: 'Plain Item' })

      expect(item.actions).toBeInstanceOf(Map)
      expect(item.actions.size).toBe(0)
    })

    it('stores supplied actions in the action map', () => {
      const open = () => 'Opened!'
      const item = new Item({ name: 'Key', actions: new Map([['open', open]]) })

      expect(item.hasAction('open')).toBe(true)
      expect(item.actions.get('open')).toBe(open)
    })

    it('accepts a plain object of actions', () => {
      const item = new Item({ name: 'Key', actions: { open: () => 'Opened!' } })

      expect(item.hasAction('open')).toBe(true)
    })
  })

  describe('hasAction', () => {
    it('returns true for a registered action name', () => {
      const item = new Item({ name: 'Key', actions: new Map([['open', () => 'Opened!']]) })
      expect(item.hasAction('open')).toBe(true)
    })

    it('returns false for an unknown action name', () => {
      const item = new Item({ name: 'Key' })
      expect(item.hasAction('open')).toBe(false)
    })
  })

  describe('addAction', () => {
    it('registers a new action and returns the item for chaining', () => {
      const item = new Item({ name: 'Key' })
      const result = item.addAction('open', () => 'Opened!')

      expect(result).toBe(item)
      expect(item.hasAction('open')).toBe(true)
    })

    it('replaces an existing action with the same name', () => {
      const item = new Item({ name: 'Key', actions: new Map([['open', () => 'Old']]) })
      item.addAction('open', () => 'New')

      const player = {}
      expect(item.use('open', player, {}).message).toBe('New')
    })
  })

  describe('use', () => {
    it('invokes the matching action with the player and game and returns its message', () => {
      const action = vi.fn().mockReturnValue('The key turns.')
      const player = { name: 'Ranger' }
      const game = { status: 'playing' }
      const item = new Item({ name: 'Key', actions: new Map([['open', action]]) })

      const result = item.use('open', player, game)

      expect(action).toHaveBeenCalledWith(player, game)
      expect(result).toEqual({ success: true, message: 'The key turns.' })
    })

    it('returns a failure result with a message when the action is unknown', () => {
      const item = new Item({ name: 'Key' })
      const result = item.use('open', {}, {})

      expect(result.success).toBe(false)
      expect(result.message).toContain('Key')
      expect(result.message).toContain('open')
    })

    it('does not call any action function when the name is unknown', () => {
      const action = vi.fn()
      const item = new Item({ name: 'Key', actions: new Map([['open', action]]) })

      item.use('burn', {}, {})

      expect(action).not.toHaveBeenCalled()
    })
  })

  describe('item factories', () => {
    it('creates an Ember Shard with kind shard and no actions', () => {
      const shard = createEmberShard()

      expect(shard.name).toBe('Ember Shard')
      expect(shard.kind).toBe('shard')
      expect(shard.actions.size).toBe(0)
      expect(shard.consumable).toBe(false)
    })

    it('creates a Healing Herb whose eat action heals 2 HP', () => {
      const herb = createHealingHerb()
      const player = { heal: vi.fn().mockReturnValue(2) }

      const result = herb.use('eat', player, {})

      expect(player.heal).toHaveBeenCalledWith(2)
      expect(result.success).toBe(true)
      expect(result.message).toContain('2 HP')
      expect(herb.consumable).toBe(true)
    })

    it('reports when the Healing Herb heals nothing at full health', () => {
      const herb = createHealingHerb()
      const player = { heal: vi.fn().mockReturnValue(0) }

      const result = herb.use('eat', player, {})

      expect(result.success).toBe(true)
      expect(result.message).toContain('already full')
    })

    it('creates a Warding Charm whose ward action activates the ward', () => {
      const charm = createWardingCharm()
      const player = { activateWard: vi.fn() }

      const result = charm.use('ward', player, {})

      expect(player.activateWard).toHaveBeenCalledTimes(1)
      expect(result.success).toBe(true)
      expect(result.message).toContain('Warding Charm')
      expect(charm.consumable).toBe(true)
    })
  })
})
