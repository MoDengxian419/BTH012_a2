import { describe, it, expect } from 'vitest'
import { Renderer, INVENTORY_SLOTS } from '../src/js/ui/renderer.js'
import { Player } from '../src/js/models/player.js'
import { World } from '../src/js/models/world.js'
import { createSeededRng } from '../src/js/random.js'
import { createEmberShard, createHealingHerb } from '../src/js/models/item.js'
import { createThornBramble } from '../src/js/models/hazard.js'
import { createRendererFixture } from './helpers/domMocks.js'

function createWorld () {
  const world = new World({ rng: createSeededRng(42) })
  world.generate()
  for (const location of world) {
    location.items = []
    location.hazards = []
  }
  return world
}

function createRenderer () {
  const fixture = createRendererFixture()
  const renderer = new Renderer({ document: fixture.document, elements: fixture.elements })
  return { renderer, ...fixture }
}

function findTile (board, row, col) {
  return board.children.find((tile) => tile.dataset.row === String(row) && tile.dataset.col === String(col))
}

function collectElements (node, result = []) {
  result.push(node)
  for (const child of node.children ?? []) {
    collectElements(child, result)
  }
  return result
}

describe('Renderer', () => {
  describe('render', () => {
    it('shows the welcome screen in welcome status', () => {
      const { renderer, elements } = createRenderer()

      renderer.render({ status: 'welcome', player: null, world: null, messages: [] })

      expect(elements.welcomeScreen.classList.contains('is-hidden')).toBe(false)
      expect(elements.gameScreen.classList.contains('is-hidden')).toBe(true)
      expect(elements.endOverlay.classList.contains('is-hidden')).toBe(true)
      expect(elements.board.children).toHaveLength(0)
    })

    it('shows the game screen while playing', () => {
      const { renderer, elements } = createRenderer()
      const world = createWorld()
      const player = new Player({ row: 6, col: 0 })

      renderer.render({ status: 'playing', player, world, messages: [] })

      expect(elements.welcomeScreen.classList.contains('is-hidden')).toBe(true)
      expect(elements.gameScreen.classList.contains('is-hidden')).toBe(false)
      expect(elements.endOverlay.classList.contains('is-hidden')).toBe(true)
    })

    it('shows the end overlay in won or lost status', () => {
      const { renderer, elements } = createRenderer()
      const world = createWorld()
      const player = new Player({ row: 6, col: 0 })

      renderer.render({ status: 'won', player, world, messages: [] })
      expect(elements.endOverlay.classList.contains('is-hidden')).toBe(false)
      expect(elements.gameScreen.classList.contains('is-hidden')).toBe(false)

      renderer.render({ status: 'lost', player, world, messages: [] })
      expect(elements.endOverlay.classList.contains('is-hidden')).toBe(false)
      expect(elements.endOverlay.classList.contains('overlay--lost')).toBe(true)
    })

    it('handles missing elements gracefully', () => {
      const fixture = createRendererFixture()
      const renderer = new Renderer({ document: fixture.document, elements: {} })

      expect(() => renderer.render({ status: 'welcome', player: null, world: null, messages: [] })).not.toThrow()
    })
  })

  describe('renderBoard', () => {
    it('creates one tile element per location in row-major order', () => {
      const { renderer, elements } = createRenderer()
      const world = createWorld()

      renderer.renderBoard(world, new Player({ row: 6, col: 0 }))

      expect(elements.board.children).toHaveLength(49)
      expect(elements.board.children[0].dataset.row).toBe('0')
      expect(elements.board.children[0].dataset.col).toBe('0')
      expect(elements.board.children[1].dataset.col).toBe('1')
      expect(elements.board.children[48].dataset.row).toBe('6')
      expect(elements.board.children[48].dataset.col).toBe('6')
    })

    it('adds the terrain class for each tile type', () => {
      const { renderer, elements } = createRenderer()
      const world = createWorld()

      renderer.renderBoard(world, new Player({ row: 6, col: 0 }))

      const startTile = findTile(elements.board, 6, 0)
      const beaconTile = findTile(elements.board, 0, 6)
      expect(startTile.classList.contains('tile--clearing')).toBe(true)
      expect(beaconTile.classList.contains('tile--beacon')).toBe(true)

      for (const tile of elements.board.children) {
        const location = world.getLocation(Number(tile.dataset.row), Number(tile.dataset.col))
        expect(tile.classList.contains(`tile--${location.type}`)).toBe(true)
      }
    })

    it('marks item, hazard and player classes on the right tiles', () => {
      const { renderer, elements } = createRenderer()
      const world = createWorld()
      world.getLocation(6, 0).addItem(createHealingHerb())
      world.getLocation(6, 1).addHazard(createThornBramble())
      const player = new Player({ row: 6, col: 0 })

      renderer.renderBoard(world, player)

      const startTile = findTile(elements.board, 6, 0)
      const hazardTile = findTile(elements.board, 6, 1)

      expect(startTile.classList.contains('has-item')).toBe(true)
      expect(startTile.classList.contains('tile--item-heal')).toBe(true)
      expect(startTile.classList.contains('is-player')).toBe(true)
      expect(startTile.children).toHaveLength(1)
      expect(startTile.children[0].classList.contains('tile__player')).toBe(true)

      expect(hazardTile.classList.contains('has-hazard')).toBe(true)
      expect(hazardTile.classList.contains('tile--hazard-bramble')).toBe(true)
      expect(hazardTile.classList.contains('is-player')).toBe(false)
    })

    it('marks the Beacon tile as ready when the player carries three shards', () => {
      const { renderer, elements } = createRenderer()
      const world = createWorld()
      const player = new Player({ row: 6, col: 0 })
      for (let i = 0; i < 3; i++) {
        player.takeItem(createEmberShard())
      }

      renderer.renderBoard(world, player)
      expect(findTile(elements.board, 0, 6).classList.contains('is-ready')).toBe(true)

      renderer.renderBoard(world, new Player({ row: 6, col: 0 }))
      expect(findTile(elements.board, 0, 6).classList.contains('is-ready')).toBe(false)
    })

    it('gives tiles an accessible label from the location description', () => {
      const { renderer, elements } = createRenderer()
      const world = createWorld()
      world.getLocation(3, 3).addItem(createEmberShard())

      renderer.renderBoard(world, new Player({ row: 6, col: 0 }))

      const tile = findTile(elements.board, 3, 3)
      expect(tile.getAttribute('aria-label')).toContain('Ember Shard')
      expect(tile.getAttribute('role')).toBe('gridcell')
    })

    it('never sets inline styles on created elements', () => {
      const { renderer, elements } = createRenderer()
      const world = createWorld()
      world.getLocation(6, 0).addItem(createHealingHerb())
      world.getLocation(0, 6).addHazard(createThornBramble())
      const player = new Player({ row: 6, col: 0 })
      player.takeItem(createEmberShard())

      renderer.render({ status: 'playing', player, world, messages: ['Hello'] })

      for (const element of collectElements(elements.board)) {
        expect(element.attributes.style).toBeUndefined()
        expect(element.style).toBeUndefined()
      }
      for (const slot of elements.inventory.children) {
        expect(slot.attributes.style).toBeUndefined()
        expect(slot.style).toBeUndefined()
      }
    })

    it('does nothing when no world is supplied', () => {
      const { renderer, elements } = createRenderer()
      renderer.renderBoard(null, null)
      expect(elements.board.children).toHaveLength(0)
    })
  })

  describe('renderHud', () => {
    it('writes health as current/max and renders one pip per max health point', () => {
      const { renderer, elements } = createRenderer()
      const player = new Player({ health: 3, maxHealth: 6 })

      renderer.renderHud(player)

      expect(elements.healthText.textContent).toBe('3 / 6')
      expect(elements.healthBar.children).toHaveLength(6)
      expect(elements.healthBar.children.filter((pip) => pip.classList.contains('pip--full'))).toHaveLength(3)
    })

    it('marks the health bar critical at two or fewer hit points', () => {
      const { renderer, elements } = createRenderer()

      renderer.renderHud(new Player({ health: 2 }))
      expect(elements.healthBar.classList.contains('is-critical')).toBe(true)

      renderer.renderHud(new Player({ health: 4 }))
      expect(elements.healthBar.classList.contains('is-critical')).toBe(false)
    })

    it('shows the shard count out of three', () => {
      const { renderer, elements } = createRenderer()
      const player = new Player()
      player.takeItem(createEmberShard())

      renderer.renderHud(player)

      expect(elements.shardCount.textContent).toBe('1 / 3')
    })

    it('shows or hides the ward indicator', () => {
      const { renderer, elements } = createRenderer()

      renderer.renderHud(new Player({ warded: false }))
      expect(elements.wardBadge.classList.contains('is-hidden')).toBe(true)

      renderer.renderHud(new Player({ warded: true }))
      expect(elements.wardBadge.classList.contains('is-hidden')).toBe(false)
    })

    it('marks the game screen as hurt only when health decreased', () => {
      const { renderer, elements } = createRenderer()
      const world = createWorld()
      const player = new Player({ health: 6 })
      renderer.render({ status: 'playing', player, world, messages: [] })
      expect(elements.gameScreen.classList.contains('is-hurt')).toBe(false)

      player.health = 4
      renderer.render({ status: 'playing', player, world, messages: [] })
      expect(elements.gameScreen.classList.contains('is-hurt')).toBe(true)

      renderer.render({ status: 'playing', player, world, messages: [] })
      expect(elements.gameScreen.classList.contains('is-hurt')).toBe(false)
    })

    it('does nothing when no player is supplied', () => {
      const { renderer, elements } = createRenderer()
      expect(() => renderer.renderHud(null)).not.toThrow()
      expect(elements.healthText.textContent).toBe('')
    })
  })

  describe('renderInventory', () => {
    it('renders one slot button per inventory position using the slot count constant', () => {
      const { renderer, elements } = createRenderer()
      const player = new Player()
      player.takeItem(createHealingHerb())

      renderer.renderInventory(player)

      expect(elements.inventory.children).toHaveLength(INVENTORY_SLOTS)
      expect(elements.inventory.children[0].dataset.slot).toBe('1')
      expect(elements.inventory.children[0].textContent).toContain('Healing Herb')
    })

    it('marks usable items and gives them the data attributes used by InputController', () => {
      const { renderer, elements } = createRenderer()
      const player = new Player()
      player.takeItem(createHealingHerb())

      renderer.renderInventory(player)

      const slot = elements.inventory.children[0]
      expect(slot.classList.contains('is-filled')).toBe(true)
      expect(slot.classList.contains('is-usable')).toBe(true)
      expect(slot.dataset.command).toBe('useItem')
      expect(slot.disabled).toBe(false)
      expect(slot.type).toBe('button')
    })

    it('marks quest items without usable actions as quest items without a command', () => {
      const { renderer, elements } = createRenderer()
      const player = new Player()
      player.takeItem(createEmberShard())

      renderer.renderInventory(player)

      const slot = elements.inventory.children[0]
      expect(slot.classList.contains('is-quest')).toBe(true)
      expect(slot.dataset.command).toBeUndefined()
      expect(slot.textContent).toContain('1 · Ember Shard')
    })

    it('renders empty slots as disabled', () => {
      const { renderer, elements } = createRenderer()

      renderer.renderInventory(new Player())

      expect(elements.inventory.children).toHaveLength(INVENTORY_SLOTS)
      for (const slot of elements.inventory.children) {
        expect(slot.classList.contains('is-empty')).toBe(true)
        expect(slot.disabled).toBe(true)
        expect(slot.textContent).toContain('empty')
      }
    })

    it('clears previous slots before rendering', () => {
      const { renderer, elements } = createRenderer()
      const player = new Player()
      player.takeItem(createHealingHerb())

      renderer.renderInventory(player)
      renderer.renderInventory(player)

      expect(elements.inventory.children).toHaveLength(INVENTORY_SLOTS)
    })

    it('does nothing when no inventory element exists', () => {
      const fixture = createRendererFixture()
      const renderer = new Renderer({ document: fixture.document, elements: {} })
      expect(() => renderer.renderInventory(new Player())).not.toThrow()
    })
  })

  describe('renderLog', () => {
    it('replaces the log list with the messages', () => {
      const { renderer, elements } = createRenderer()

      renderer.renderLog(['First', 'Second'])

      expect(elements.log.children).toHaveLength(2)
      expect(elements.log.children[0].textContent).toBe('First')
      expect(elements.log.children[1].textContent).toBe('Second')
      expect(elements.log.children[0].classList.contains('log__entry')).toBe(true)
    })

    it('clears old entries when rendering fewer messages', () => {
      const { renderer, elements } = createRenderer()

      renderer.renderLog(['A', 'B', 'C'])
      renderer.renderLog(['D'])

      expect(elements.log.children).toHaveLength(1)
      expect(elements.log.children[0].textContent).toBe('D')
    })
  })

  describe('renderEndOverlay', () => {
    it('shows the win title and message for won', () => {
      const { renderer, elements } = createRenderer()

      renderer.renderEndOverlay('won')

      expect(elements.overlayTitle.textContent).toContain('Beacon')
      expect(elements.overlayMessage.textContent).toContain('Light')
      expect(elements.endOverlay.classList.contains('overlay--won')).toBe(true)
      expect(elements.endOverlay.classList.contains('overlay--lost')).toBe(false)
    })

    it('shows the loss title and message for lost', () => {
      const { renderer, elements } = createRenderer()

      renderer.renderEndOverlay('lost')

      expect(elements.overlayTitle.textContent).toBe('The Gloom Takes You')
      expect(elements.overlayMessage.textContent).toContain('try again')
      expect(elements.endOverlay.classList.contains('overlay--lost')).toBe(true)
      expect(elements.endOverlay.classList.contains('overlay--won')).toBe(false)
    })
  })
})
