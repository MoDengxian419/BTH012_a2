import { describe, it, expect, vi } from 'vitest'
import { Player } from '../src/js/models/player.js'
import {
  Item,
  createEmberShard,
  createHealingHerb,
  createWardingCharm
} from '../src/js/models/item.js'

describe('Player', () => {
  describe('constructor', () => {
    it('starts with the given position, health, inventory and no ward', () => {
      const shard = createEmberShard()
      const player = new Player({ row: 2, col: 3, health: 4, maxHealth: 6, inventory: [shard] })

      expect(player.row).toBe(2)
      expect(player.col).toBe(3)
      expect(player.health).toBe(4)
      expect(player.maxHealth).toBe(6)
      expect(player.inventory).toEqual([shard])
      expect(player.warded).toBe(false)
    })

    it('uses the default values when called without arguments', () => {
      const player = new Player()

      expect(player.row).toBe(0)
      expect(player.col).toBe(0)
      expect(player.health).toBe(6)
      expect(player.maxHealth).toBe(6)
      expect(player.inventory).toEqual([])
      expect(player.warded).toBe(false)
    })

    it('copies the supplied inventory array', () => {
      const inventory = [createEmberShard()]
      const player = new Player({ inventory })

      expect(player.inventory).not.toBe(inventory)
      expect(player.inventory).toEqual(inventory)
    })
  })

  describe('moveTo', () => {
    const world = { isInside: (row, col) => row >= 0 && row < 3 && col >= 0 && col < 3 }

    it('moves the player to a valid location and returns true', () => {
      const player = new Player({ row: 0, col: 0 })
      const moved = player.moveTo(1, 2, world)

      expect(moved).toBe(true)
      expect(player.row).toBe(1)
      expect(player.col).toBe(2)
    })

    it('rejects a position outside the world and keeps the previous position', () => {
      const player = new Player({ row: 1, col: 1 })
      const moved = player.moveTo(-1, 1, world)

      expect(moved).toBe(false)
      expect(player.row).toBe(1)
      expect(player.col).toBe(1)
    })

    it('rejects a move when no world is supplied', () => {
      const player = new Player({ row: 1, col: 1 })
      expect(player.moveTo(2, 2, null)).toBe(false)
      expect(player.row).toBe(1)
    })

    it('only changes coordinates and does not apply hazards', () => {
      const player = new Player({ row: 0, col: 0 })
      const worldWithHazard = {
        isInside: () => true,
        getLocation: () => ({ hazards: [{ apply: vi.fn() }] })
      }

      player.moveTo(2, 2, worldWithHazard)

      expect(player.health).toBe(6)
      expect(player.row).toBe(2)
      expect(player.col).toBe(2)
    })
  })

  describe('takeItem', () => {
    it('adds an item to the inventory and returns true', () => {
      const player = new Player()
      const item = createHealingHerb()

      expect(player.takeItem(item)).toBe(true)
      expect(player.inventory).toEqual([item])
    })

    it('returns false and does not change the inventory for a missing item', () => {
      const player = new Player()
      expect(player.takeItem(null)).toBe(false)
      expect(player.takeItem(undefined)).toBe(false)
      expect(player.inventory).toEqual([])
    })
  })

  describe('findItem', () => {
    it('finds an inventory item by name case-insensitively', () => {
      const player = new Player()
      const herb = createHealingHerb()
      player.takeItem(herb)

      expect(player.findItem('healing herb')).toBe(herb)
      expect(player.findItem('HEALING HERB')).toBe(herb)
    })

    it('returns undefined when the item is not in the inventory', () => {
      const player = new Player()
      expect(player.findItem('Ember Shard')).toBeUndefined()
    })

    it('returns undefined for an empty or missing name', () => {
      const player = new Player()
      player.takeItem(createEmberShard())
      expect(player.findItem(undefined)).toBeUndefined()
    })
  })

  describe('removeItem', () => {
    it('removes and returns an item by name', () => {
      const player = new Player()
      const herb = createHealingHerb()
      player.takeItem(herb)
      player.takeItem(createEmberShard())

      const removed = player.removeItem('Healing Herb')

      expect(removed).toBe(herb)
      expect(player.inventory).toHaveLength(1)
      expect(player.inventory[0].name).toBe('Ember Shard')
    })

    it('removes and returns an item by reference', () => {
      const player = new Player()
      const shard = createEmberShard()
      player.takeItem(shard)
      const herb = createHealingHerb()
      player.takeItem(herb)

      expect(player.removeItem(shard)).toBe(shard)
      expect(player.inventory).toEqual([herb])
    })

    it('returns null when the item is not in the inventory', () => {
      const player = new Player()
      player.takeItem(createHealingHerb())

      expect(player.removeItem('Ember Shard')).toBeNull()
      expect(player.removeItem(createEmberShard())).toBeNull()
      expect(player.inventory).toHaveLength(1)
    })
  })

  describe('useItem', () => {
    it('invokes the item action and returns the success result and message', () => {
      const player = new Player()
      const playerHeal = vi.spyOn(player, 'heal').mockReturnValue(2)
      const herb = createHealingHerb()
      player.takeItem(herb)

      const result = player.useItem(herb, 'eat', {})

      expect(result.success).toBe(true)
      expect(playerHeal).toHaveBeenCalledWith(2)
      expect(result.message).toContain('2 HP')
    })

    it('consumes a consumable item after a successful use', () => {
      const player = new Player()
      vi.spyOn(player, 'heal').mockReturnValue(2)
      player.takeItem(createHealingHerb())

      player.useItem('Healing Herb', 'eat', {})

      expect(player.inventory).toHaveLength(0)
    })

    it('keeps a consumable item when the action fails', () => {
      const player = new Player()
      const herb = createHealingHerb()
      player.takeItem(herb)

      const result = player.useItem(herb, 'throw', {})

      expect(result.success).toBe(false)
      expect(player.inventory).toEqual([herb])
    })

    it('keeps non-consumable items after use', () => {
      const player = new Player()
      const shard = new Item({
        name: 'Ember Shard',
        kind: 'shard',
        actions: new Map([['inspect', () => 'It glows warmly.']])
      })
      player.takeItem(shard)

      const result = player.useItem(shard, 'inspect', {})

      expect(result.success).toBe(true)
      expect(player.inventory).toEqual([shard])
    })

    it('removes a consumable charm and activates the ward on use', () => {
      const player = new Player()
      player.takeItem(createWardingCharm())

      const result = player.useItem('Warding Charm', 'ward', {})

      expect(result.success).toBe(true)
      expect(player.warded).toBe(true)
      expect(player.inventory).toHaveLength(0)
    })

    it('returns a failure result when the item is not in the inventory', () => {
      const player = new Player()
      const result = player.useItem('Healing Herb', 'eat', {})

      expect(result).toEqual({ success: false, message: 'You do not have that item.' })
    })

    it('returns a failure result when the action name is unknown', () => {
      const player = new Player()
      const herb = createHealingHerb()
      player.takeItem(herb)

      const result = player.useItem(herb, 'sing', {})

      expect(result.success).toBe(false)
      expect(player.inventory).toEqual([herb])
    })
  })

  describe('heal', () => {
    it('restores health and returns the amount healed', () => {
      const player = new Player({ health: 3, maxHealth: 6 })
      expect(player.heal(2)).toBe(2)
      expect(player.health).toBe(5)
    })

    it('does not heal above maxHealth', () => {
      const player = new Player({ health: 5, maxHealth: 6 })
      expect(player.heal(4)).toBe(1)
      expect(player.health).toBe(6)
    })

    it('returns zero when already at full health', () => {
      const player = new Player({ health: 6, maxHealth: 6 })
      expect(player.heal(2)).toBe(0)
      expect(player.health).toBe(6)
    })

    it('ignores negative or non-finite amounts', () => {
      const player = new Player({ health: 4 })
      expect(player.heal(-3)).toBe(0)
      expect(player.heal(Number.NaN)).toBe(0)
      expect(player.health).toBe(4)
    })
  })

  describe('takeDamage', () => {
    it('subtracts damage from health and returns the damage taken', () => {
      const player = new Player({ health: 6 })
      expect(player.takeDamage(2)).toBe(2)
      expect(player.health).toBe(4)
    })

    it('never reduces health below zero', () => {
      const player = new Player({ health: 2 })
      expect(player.takeDamage(5)).toBe(2)
      expect(player.health).toBe(0)
    })

    it('returns the actual damage taken when damage exceeds remaining health', () => {
      const player = new Player({ health: 1 })
      const taken = player.takeDamage(4)

      expect(taken).toBe(1)
      expect(player.isAlive()).toBe(false)
    })

    it('ignores negative amounts', () => {
      const player = new Player({ health: 4 })
      expect(player.takeDamage(-2)).toBe(0)
      expect(player.health).toBe(4)
    })
  })

  describe('ward methods', () => {
    it('activateWard sets the ward flag', () => {
      const player = new Player()
      player.activateWard()
      expect(player.warded).toBe(true)
    })

    it('consumeWard returns true and clears the ward when active', () => {
      const player = new Player({ warded: true })
      expect(player.consumeWard()).toBe(true)
      expect(player.warded).toBe(false)
    })

    it('consumeWard returns false when no ward is active', () => {
      const player = new Player()
      expect(player.consumeWard()).toBe(false)
      expect(player.warded).toBe(false)
    })
  })

  describe('isAlive', () => {
    it('returns true while health is above zero', () => {
      expect(new Player({ health: 1 }).isAlive()).toBe(true)
      expect(new Player({ health: 6 }).isAlive()).toBe(true)
    })

    it('returns false when health is zero', () => {
      expect(new Player({ health: 0 }).isAlive()).toBe(false)
    })
  })

  describe('getShardCount', () => {
    it('counts only inventory items of kind shard', () => {
      const player = new Player()
      player.takeItem(createEmberShard())
      player.takeItem(createEmberShard())
      player.takeItem(createHealingHerb())
      player.takeItem(createWardingCharm())

      expect(player.getShardCount()).toBe(2)
    })

    it('returns zero when the inventory has no shards', () => {
      const player = new Player()
      player.takeItem(createHealingHerb())

      expect(player.getShardCount()).toBe(0)
    })
  })
})
