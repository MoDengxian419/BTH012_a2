import { describe, it, expect, vi } from 'vitest'
import {
  Hazard,
  createMirePool,
  createShadowWisp,
  createThornBramble
} from '../src/js/models/hazard.js'

describe('Hazard', () => {
  describe('constructor', () => {
    it('stores name, description and damage', () => {
      const hazard = new Hazard({ name: 'Spike Trap', description: 'Sharp spikes', damage: 3 })

      expect(hazard.name).toBe('Spike Trap')
      expect(hazard.description).toBe('Sharp spikes')
      expect(hazard.damage).toBe(3)
    })

    it('defaults damage to 1 when no damage is supplied', () => {
      const hazard = new Hazard({ name: 'Nettle' })
      expect(hazard.damage).toBe(1)
      expect(hazard.description).toBe('')
      expect(hazard.kind).toBe('generic')
    })
  })

  describe('apply', () => {
    it('reduces the player health by its damage and reports the damage taken', () => {
      const player = {
        health: 6,
        consumeWard: vi.fn().mockReturnValue(false),
        takeDamage: vi.fn().mockReturnValue(2)
      }
      const hazard = new Hazard({ name: 'Shadow Wisp', damage: 2 })

      const result = hazard.apply(player)

      expect(player.takeDamage).toHaveBeenCalledWith(2)
      expect(result.damageTaken).toBe(2)
      expect(result.absorbed).toBe(false)
    })

    it('returns a message naming the hazard and the damage dealt', () => {
      const player = { consumeWard: () => false, takeDamage: () => 1 }
      const hazard = new Hazard({ name: 'Thorn Bramble', damage: 1 })

      const result = hazard.apply(player)

      expect(result.message).toContain('Thorn Bramble')
      expect(result.message).toContain('1')
    })

    it('absorbs the hit, reports zero damage and consumes the ward when the player is warded', () => {
      const player = {
        consumeWard: vi.fn().mockReturnValue(true),
        takeDamage: vi.fn()
      }
      const hazard = new Hazard({ name: 'Mire Pool', damage: 1 })

      const result = hazard.apply(player)

      expect(player.consumeWard).toHaveBeenCalledTimes(1)
      expect(player.takeDamage).not.toHaveBeenCalled()
      expect(result.damageTaken).toBe(0)
      expect(result.absorbed).toBe(true)
    })

    it('reports the absorption in its message', () => {
      const player = { consumeWard: () => true, takeDamage: () => 0 }
      const result = new Hazard({ name: 'Shadow Wisp', damage: 2 }).apply(player)

      expect(result.message).toContain('absorbs')
      expect(result.message).toContain('Shadow Wisp')
    })

    it('returns the actual damage taken when the hit is larger than remaining health', () => {
      const player = { consumeWard: () => false, takeDamage: (amount) => Math.min(amount, 1) }
      const result = new Hazard({ name: 'Shadow Wisp', damage: 2 }).apply(player)

      expect(result.damageTaken).toBe(1)
      expect(result.message).toContain('1 damage')
    })

    it('leaves the ward state untouched when the player is not warded', () => {
      let wardCalls = 0
      const player = {
        health: 4,
        consumeWard: () => {
          wardCalls += 1
          return false
        },
        takeDamage () {
          this.health -= 1
          return 1
        }
      }

      new Hazard({ name: 'Thorn Bramble', damage: 1 }).apply(player)

      expect(wardCalls).toBe(1)
      expect(player.health).toBe(3)
    })
  })

  describe('hazard factories', () => {
    it('creates two Thorn Brambles dealing 1 damage each', () => {
      const first = createThornBramble()
      const second = createThornBramble()

      expect(first.name).toBe('Thorn Bramble')
      expect(first.damage).toBe(1)
      expect(first.kind).toBe('bramble')
      expect(second).not.toBe(first)
    })

    it('creates Shadow Wisps dealing 2 damage', () => {
      const wisp = createShadowWisp()
      expect(wisp.name).toBe('Shadow Wisp')
      expect(wisp.damage).toBe(2)
      expect(wisp.kind).toBe('wisp')
    })

    it('creates Mire Pools dealing 1 damage', () => {
      const mire = createMirePool()
      expect(mire.name).toBe('Mire Pool')
      expect(mire.damage).toBe(1)
      expect(mire.kind).toBe('mire')
    })
  })
})
