import { describe, it, expect, vi } from 'vitest'
import { Game, LOSE_MESSAGE, WIN_MESSAGE } from '../src/js/game.js'
import { World } from '../src/js/models/world.js'
import { Location } from '../src/js/models/location.js'
import { createSeededRng } from '../src/js/random.js'
import { createEmberShard, createHealingHerb, createWardingCharm } from '../src/js/models/item.js'
import { createMirePool, createShadowWisp, createThornBramble } from '../src/js/models/hazard.js'

function createFixture (seed = 42) {
  const world = new World({ rng: createSeededRng(seed) })
  world.generate()
  for (const location of world) {
    location.items = []
    location.hazards = []
  }
  const renderer = { render: vi.fn() }
  const game = new Game({ world, renderer, seed })
  return { game, world, renderer }
}

function addShards (player, count = 3) {
  for (let i = 0; i < count; i++) {
    player.takeItem(createEmberShard())
  }
}

describe('Game', () => {
  describe('constructor', () => {
    it('starts in welcome status with no player and an empty log', () => {
      const game = new Game()

      expect(game.status).toBe('welcome')
      expect(game.player).toBeNull()
      expect(game.messages).toEqual([])
      expect(game.renderer).toBeNull()
    })

    it('stores injected world, renderer and seed dependencies', () => {
      const world = new World({ rng: createSeededRng(1) })
      const renderer = { render: vi.fn() }
      const game = new Game({ world, renderer, seed: 99 })

      expect(game.injectedWorld).toBe(world)
      expect(game.world).toBe(world)
      expect(game.renderer).toBe(renderer)
      expect(game.seed).toBe(99)
    })

    it('sets requiredShards to 3 and the log limit to 20', () => {
      const game = new Game()
      expect(game.requiredShards).toBe(3)
      expect(game.maxLogMessages).toBe(20)
    })
  })

  describe('start', () => {
    it('creates a world and player, sets status to playing and logs the objective', () => {
      const game = new Game()
      game.start(42)

      expect(game.status).toBe('playing')
      expect(game.world).toBeInstanceOf(World)
      expect(game.world.grid).toHaveLength(7)
      expect(game.player).not.toBeNull()
      expect(game.messages[0]).toContain('Objective')
      expect(game.messages[0]).toContain('3 Ember Shards')
    })

    it('creates a deterministic world for a given seed', () => {
      const first = new Game()
      const second = new Game()
      first.start(2026)
      second.start(2026)

      const terrain = (game) => [...game.world].map((location) => location.type).join(',')
      expect(terrain(first)).toBe(terrain(second))
    })

    it('places the player on the start tile with full health and an empty inventory', () => {
      const game = new Game()
      game.start(42)

      expect(game.player.row).toBe(game.world.getStartLocation().row)
      expect(game.player.col).toBe(game.world.getStartLocation().col)
      expect(game.player.health).toBe(6)
      expect(game.player.inventory).toEqual([])
    })

    it('renders the initial state through the renderer', () => {
      const game = new Game()
      const renderer = { render: vi.fn() }
      game.renderer = renderer
      game.start(42)

      expect(renderer.render).toHaveBeenCalledTimes(1)
      expect(renderer.render).toHaveBeenCalledWith(game.getState())
    })

    it('resets position, health, inventory and log when called again', () => {
      const { game, renderer } = createFixture()
      game.start()
      game.player.row = 2
      game.player.health = 1
      game.player.takeItem(createHealingHerb())
      game.log('Old message')

      game.start()
      renderer.render.mockClear()
      game.start()

      expect(game.player.row).toBe(6)
      expect(game.player.col).toBe(0)
      expect(game.player.health).toBe(6)
      expect(game.player.inventory).toEqual([])
      expect(game.messages).toHaveLength(2)
      expect(game.messages).not.toContain('Old message')
      expect(renderer.render).toHaveBeenCalledTimes(1)
    })
  })

  describe('handleCommand', () => {
    it('rejects commands when the status is not playing', () => {
      const { game, renderer } = createFixture()
      const result = game.handleCommand({ type: 'move', direction: 'right' })

      expect(result.handled).toBe(false)
      expect(renderer.render).not.toHaveBeenCalled()
    })

    it('rejects commands after the game has ended', () => {
      const { game, renderer } = createFixture()
      game.start()
      game.status = 'won'
      renderer.render.mockClear()

      const result = game.handleCommand({ type: 'pickUp' })

      expect(result.handled).toBe(false)
      expect(renderer.render).not.toHaveBeenCalled()
    })

    it('dispatches a move command and renders the updated state', () => {
      const { game, renderer } = createFixture()
      game.start()
      renderer.render.mockClear()

      const result = game.handleCommand({ type: 'move', direction: 'right' })

      expect(result.handled).toBe(true)
      expect(game.player.col).toBe(1)
      expect(renderer.render).toHaveBeenCalledTimes(1)
    })

    it('dispatches a pickUp command and renders the updated state', () => {
      const { game, world, renderer } = createFixture()
      game.start()
      world.getStartLocation().addItem(createHealingHerb())
      renderer.render.mockClear()

      const result = game.handleCommand({ type: 'pickUp' })

      expect(result.handled).toBe(true)
      expect(game.player.inventory.map((item) => item.name)).toEqual(['Healing Herb'])
      expect(result.message).toContain('Healing Herb')
      expect(renderer.render).toHaveBeenCalledTimes(1)
    })

    it('dispatches a useItem command with a 1-based slot', () => {
      const { game, renderer } = createFixture()
      game.start()
      game.player.health = 3
      game.player.takeItem(createHealingHerb())
      renderer.render.mockClear()

      const result = game.handleCommand({ type: 'useItem', slot: 1 })

      expect(result.handled).toBe(true)
      expect(game.player.health).toBe(5)
      expect(game.player.inventory).toEqual([])
      expect(renderer.render).toHaveBeenCalledTimes(1)
    })

    it('returns a failure result and logs a hint for an unknown command type', () => {
      const { game, renderer } = createFixture()
      game.start()

      const result = game.handleCommand({ type: 'dance' })

      expect(result.handled).toBe(false)
      expect(result.message).toContain('Unknown command')
      expect(game.messages[game.messages.length - 1]).toContain('Unknown command')
      expect(renderer.render).toHaveBeenCalledTimes(2)
    })

    it('logs an error for an invalid direction', () => {
      const { game } = createFixture()
      game.start()

      const result = game.handleCommand({ type: 'move', direction: 'sideways' })

      expect(result.handled).toBe(false)
      expect(result.message).toContain('Unknown direction')
      expect(game.messages[game.messages.length - 1]).toContain('Unknown direction')
    })

    it('logs an error for an invalid inventory slot', () => {
      const { game } = createFixture()
      game.start()

      const result = game.handleCommand({ type: 'useItem', slot: 0 })

      expect(result.handled).toBe(false)
      expect(result.message).toContain('Invalid inventory slot')
      expect(game.messages[game.messages.length - 1]).toContain('Invalid inventory slot')
    })

    it('logs the action and outcome messages once and renders once when entering the Beacon with three shards', () => {
      const { game, world, renderer } = createFixture()
      game.start()
      addShards(game.player, 3)
      game.player.row = 0
      game.player.col = 5
      renderer.render.mockClear()

      const result = game.handleCommand({ type: 'move', direction: 'right' })

      expect(result.handled).toBe(true)
      expect(game.status).toBe('won')
      expect(game.messages).toContain(WIN_MESSAGE)
      expect(result.message).toContain('Beacon')
      expect(renderer.render).toHaveBeenCalledTimes(1)
      expect(world.getBeaconLocation().type).toBe('beacon')
    })
  })

  describe('move', () => {
    it('moves the player one tile in each valid direction', () => {
      const { game } = createFixture()
      game.start()
      game.player.row = 3
      game.player.col = 3

      const cases = [
        ['up', 2, 3],
        ['down', 4, 3],
        ['left', 3, 2],
        ['right', 3, 4]
      ]

      for (const [direction, row, col] of cases) {
        game.player.row = 3
        game.player.col = 3
        const result = game.move(direction)
        expect(result.moved).toBe(true)
        expect(game.player.row).toBe(row)
        expect(game.player.col).toBe(col)
      }
    })

    it('blocks movement outside the map and returns moved false', () => {
      const { game } = createFixture()
      game.start()

      const result = game.move('down')

      expect(result.moved).toBe(false)
      expect(game.player.row).toBe(6)
      expect(game.player.col).toBe(0)
      expect(result.message).toContain('block')
    })

    it('does not trigger hazards when movement is blocked', () => {
      const { game, world } = createFixture()
      game.start()
      world.getLocation(5, 0).addHazard(createShadowWisp())
      game.player.health = 6

      const result = game.move('up')
      expect(result.moved).toBe(true)

      const blockedWorldTile = world.getLocation(0, 0)
      blockedWorldTile.addHazard(createShadowWisp())
      game.player.row = 0
      game.player.col = 0
      const blocked = game.move('up')

      expect(blocked.moved).toBe(false)
      expect(game.player.health).toBe(4)
    })

    it('triggers hazards when the player enters a hazardous tile', () => {
      const { game, world } = createFixture()
      game.start()
      world.getLocation(6, 1).addHazard(createThornBramble())

      const result = game.move('right')

      expect(result.moved).toBe(true)
      expect(game.player.health).toBe(5)
      expect(result.message).toContain('Thorn Bramble')
    })

    it('returns an empty message when entering a safe tile', () => {
      const { game } = createFixture()
      game.start()

      const result = game.move('right')

      expect(result.moved).toBe(true)
      expect(result.message).toBe('')
    })

    it('does not win at the Beacon with fewer than three shards and logs how many are missing', () => {
      const { game } = createFixture()
      game.start()
      game.player.row = 0
      game.player.col = 5

      const result = game.move('right')

      expect(result.moved).toBe(true)
      expect(game.status).toBe('playing')
      expect(result.message).toContain('still need 3')
    })

    it('wins when the player enters the Beacon carrying three shards', () => {
      const { game } = createFixture()
      game.start()
      addShards(game.player, 3)
      game.player.row = 0
      game.player.col = 5

      const result = game.move('right')

      expect(result.moved).toBe(true)
      expect(game.status).toBe('won')
      expect(result.message).toContain('Beacon')
    })

    it('ends the game as lost when hazard damage reduces health to zero', () => {
      const { game, world } = createFixture()
      game.start()
      game.player.health = 2
      world.getLocation(6, 1).addHazard(createShadowWisp())

      const result = game.move('right')

      expect(result.moved).toBe(true)
      expect(game.player.health).toBe(0)
      expect(game.status).toBe('lost')
      expect(result.message).toContain('Shadow Wisp')
    })

    it('allows a warded player to absorb a hazard hit on the entered tile', () => {
      const { game, world } = createFixture()
      game.start()
      game.player.health = 2
      game.player.activateWard()
      world.getLocation(6, 1).addHazard(createShadowWisp())

      const result = game.move('right')

      expect(result.moved).toBe(true)
      expect(game.player.health).toBe(2)
      expect(game.player.warded).toBe(false)
      expect(game.status).toBe('playing')
      expect(result.message).toContain('absorbs')
    })
  })

  describe('triggerHazards', () => {
    it('applies every hazard on the entered location in order and joins their messages', () => {
      const { game } = createFixture()
      game.start()
      const location = new Location({ row: 1, col: 1 })
      location.addHazard(createThornBramble())
      location.addHazard(createMirePool())

      const message = game.triggerHazards(location)

      expect(game.player.health).toBe(4)
      expect(message).toContain('Thorn Bramble')
      expect(message).toContain('Mire Pool')
      expect(message.indexOf('Thorn Bramble')).toBeLessThan(message.indexOf('Mire Pool'))
    })

    it('leaves health unchanged and consumes the ward when the player is warded', () => {
      const { game } = createFixture()
      game.start()
      game.player.activateWard()
      const location = new Location({ row: 1, col: 1 })
      location.addHazard(createThornBramble())

      const message = game.triggerHazards(location)

      expect(game.player.health).toBe(6)
      expect(game.player.warded).toBe(false)
      expect(message).toContain('absorbs')
    })

    it('returns an empty message for a location without hazards', () => {
      const { game } = createFixture()
      game.start()
      const location = new Location({ row: 1, col: 1 })

      expect(game.triggerHazards(location)).toBe('')
      expect(game.triggerHazards(null)).toBe('')
    })

    it('ends the game as lost when the total damage reduces health to zero', () => {
      const { game } = createFixture()
      game.start()
      game.player.health = 2
      const location = new Location({ row: 1, col: 1 })
      location.addHazard(createThornBramble())
      location.addHazard(createThornBramble())

      const message = game.triggerHazards(location)

      expect(game.player.health).toBe(0)
      expect(game.status).toBe('lost')
      expect(message).toContain('Thorn Bramble')
    })

    it('stops applying hazards after a lethal hit', () => {
      const { game } = createFixture()
      game.start()
      game.player.health = 1
      const location = new Location({ row: 1, col: 1 })
      const wisp = createShadowWisp()
      const bramble = createThornBramble()
      const brambleSpy = vi.spyOn(bramble, 'apply')
      location.addHazard(wisp)
      location.addHazard(bramble)

      const message = game.triggerHazards(location)

      expect(brambleSpy).not.toHaveBeenCalled()
      expect(message).toContain('Shadow Wisp')
      expect(message).not.toContain('Thorn Bramble')
    })
  })

  describe('pickUp', () => {
    it('moves the first item from the current location into the inventory and removes it from the location', () => {
      const { game, world } = createFixture()
      game.start()
      const start = world.getStartLocation()
      const herb = start.addItem(createHealingHerb())

      const result = game.pickUp()

      expect(result.pickedUp).toBe(true)
      expect(game.player.inventory).toEqual([herb])
      expect(start.items).toEqual([])
      expect(result.message).toBe('You pick up the Healing Herb.')
    })

    it('returns pickedUp false with a message when the tile has no items', () => {
      const { game } = createFixture()
      game.start()

      const result = game.pickUp()

      expect(result.pickedUp).toBe(false)
      expect(result.message).toContain('nothing to pick up')
      expect(game.player.inventory).toEqual([])
    })

    it('picks up only the first item when several are present', () => {
      const { game, world } = createFixture()
      game.start()
      const start = world.getStartLocation()
      start.addItem(createHealingHerb())
      start.addItem(createEmberShard())

      game.pickUp()

      expect(game.player.inventory.map((item) => item.name)).toEqual(['Healing Herb'])
      expect(start.items.map((item) => item.name)).toEqual(['Ember Shard'])
    })

    it('logs the picked-up item name through handleCommand', () => {
      const { game, world } = createFixture()
      game.start()
      world.getStartLocation().addItem(createEmberShard())

      game.handleCommand({ type: 'pickUp' })

      expect(game.messages[game.messages.length - 1]).toBe('You pick up the Ember Shard.')
    })
  })

  describe('useItemSlot', () => {
    it('uses the item in the given inventory slot and returns the result message', () => {
      const { game } = createFixture()
      game.start()
      game.player.health = 2
      game.player.takeItem(createHealingHerb())

      const result = game.useItemSlot(1)

      expect(result.used).toBe(true)
      expect(game.player.health).toBe(4)
      expect(result.message).toContain('2 HP')
    })

    it('removes a consumable item after a successful use', () => {
      const { game } = createFixture()
      game.start()
      game.player.takeItem(createWardingCharm())

      const result = game.useItemSlot(1)

      expect(result.used).toBe(true)
      expect(game.player.warded).toBe(true)
      expect(game.player.inventory).toEqual([])
    })

    it('returns a failure result for a slot beyond the inventory size', () => {
      const { game } = createFixture()
      game.start()

      const result = game.useItemSlot(5)

      expect(result.used).toBe(false)
      expect(result.message).toContain('no item in slot 5')
    })

    it('returns a failure result for a slot below 1 or a non-integer slot', () => {
      const { game } = createFixture()
      game.start()

      expect(game.useItemSlot(0).used).toBe(false)
      expect(game.useItemSlot(0).handled).toBe(false)
      expect(game.useItemSlot(-2).used).toBe(false)
      expect(game.useItemSlot(1.5).used).toBe(false)
      expect(game.useItemSlot('1')).toMatchObject({ used: false, handled: false })
    })

    it('returns a failure result when the selected item has no usable action', () => {
      const { game } = createFixture()
      game.start()
      game.player.takeItem(createEmberShard())

      const result = game.useItemSlot(1)

      expect(result.used).toBe(false)
      expect(result.message).toContain('Ember Shard')
      expect(result.message).toContain('no usable action')
      expect(game.player.inventory).toHaveLength(1)
    })

    it('logs the result message through handleCommand', () => {
      const { game } = createFixture()
      game.start()
      game.player.health = 2
      game.player.takeItem(createHealingHerb())

      game.handleCommand({ type: 'useItem', slot: 1 })

      expect(game.messages[game.messages.length - 1]).toContain('recover 2 HP')
    })
  })

  describe('checkWinCondition', () => {
    it('returns true and sets status won on the Beacon with three shards', () => {
      const { game } = createFixture()
      game.start()
      addShards(game.player, 3)
      game.player.row = 0
      game.player.col = 6

      expect(game.checkWinCondition()).toBe(true)
      expect(game.status).toBe('won')
    })

    it('returns false on the Beacon with fewer than three shards', () => {
      const { game } = createFixture()
      game.start()
      addShards(game.player, 2)
      game.player.row = 0
      game.player.col = 6

      expect(game.checkWinCondition()).toBe(false)
      expect(game.status).toBe('playing')
    })

    it('returns false with three shards away from the Beacon', () => {
      const { game } = createFixture()
      game.start()
      addShards(game.player, 3)

      expect(game.checkWinCondition()).toBe(false)
      expect(game.status).toBe('playing')
    })

    it('returns false before the game has started', () => {
      const game = new Game()
      expect(game.checkWinCondition()).toBe(false)
    })
  })

  describe('endGame', () => {
    it('sets status to won and appends the outcome message and renders', () => {
      const { game, renderer } = createFixture()
      game.start()
      renderer.render.mockClear()

      game.endGame('won')

      expect(game.status).toBe('won')
      expect(game.messages[game.messages.length - 1]).toBe(WIN_MESSAGE)
      expect(renderer.render).toHaveBeenCalledTimes(1)
    })

    it('sets status to lost and appends the loss message', () => {
      const { game } = createFixture()
      game.start()

      game.endGame('lost')

      expect(game.status).toBe('lost')
      expect(game.messages[game.messages.length - 1]).toBe(LOSE_MESSAGE)
    })

    it('appends the outcome message only once when called repeatedly', () => {
      const { game } = createFixture()
      game.start()

      game.endGame('won')
      game.endGame('won')

      expect(game.messages.filter((message) => message === WIN_MESSAGE)).toHaveLength(1)
    })

    it('does not switch an already decided outcome', () => {
      const { game } = createFixture()
      game.start()
      game.endGame('won')

      game.endGame('lost')

      expect(game.status).toBe('won')
      expect(game.messages).not.toContain(LOSE_MESSAGE)
    })

    it('ignores unknown statuses', () => {
      const { game } = createFixture()
      game.start()

      game.endGame('paused')

      expect(game.status).toBe('playing')
    })
  })

  describe('log / getState / render', () => {
    it('appends a message to the log', () => {
      const game = new Game()
      game.log('First')
      game.log('Second')

      expect(game.messages).toEqual(['First', 'Second'])
    })

    it('ignores empty messages', () => {
      const game = new Game()
      game.log('')
      game.log(null)
      game.log(undefined)

      expect(game.messages).toEqual([])
    })

    it('keeps only the most recent 20 messages', () => {
      const game = new Game()
      for (let i = 1; i <= 25; i++) {
        game.log(`Message ${i}`)
      }

      expect(game.messages).toHaveLength(20)
      expect(game.messages[0]).toBe('Message 6')
      expect(game.messages[19]).toBe('Message 25')
    })

    it('getState returns status, player, world and a copy of the messages', () => {
      const { game } = createFixture()
      game.start()
      const state = game.getState()

      expect(state.status).toBe('playing')
      expect(state.player).toBe(game.player)
      expect(state.world).toBe(game.world)
      expect(state.messages).toEqual(game.messages)
      expect(state.messages).not.toBe(game.messages)

      state.messages.push('Mutated outside')
      expect(game.messages).not.toContain('Mutated outside')
    })

    it('render forwards getState result to the renderer', () => {
      const { game, renderer } = createFixture()
      game.start()
      const state = game.getState()
      game.render()

      expect(renderer.render).toHaveBeenLastCalledWith(state)
    })

    it('render does nothing when no renderer is set', () => {
      const game = new Game()
      game.start(42)
      expect(() => game.render()).not.toThrow()
    })
  })
})
