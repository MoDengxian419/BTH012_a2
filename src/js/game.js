import { World } from './models/world.js'
import { Player } from './models/player.js'
import { createSeededRng } from './random.js'

export const WIN_MESSAGE = 'Victory! The Beacon blazes again and light returns to Emberwood.'
export const LOSE_MESSAGE = 'Defeat. The Gloom swallows Emberwood as your lantern fades.'

const DIRECTION_DELTAS = {
  up: [-1, 0],
  down: [1, 0],
  left: [0, -1],
  right: [0, 1]
}

/**
 * Controls the state and flow of the game: welcome, playing, won and lost.
 * Models hold the data; the renderer is injected so the game can be tested
 * with a stub instead of a real DOM.
 */
export class Game {
  constructor ({ world = null, renderer = null, seed = null } = {}) {
    this.injectedWorld = world
    this.world = world
    this.renderer = renderer
    this.seed = seed
    this.status = 'welcome'
    this.player = null
    this.messages = []
    this.requiredShards = 3
    this.maxLogMessages = 20
    this.outcomeLogged = false
  }

  /**
   * Start or restart the game with a new (or given) seed.
   *
   * @param {number} seed - The seed for the pseudo-random map.
   */
  start (seed = this.seed ?? Date.now()) {
    this.seed = seed
    this.outcomeLogged = false
    this.messages = []
    this.status = 'playing'

    if (this.injectedWorld) {
      this.world = this.injectedWorld
      if (!this.world.grid || this.world.grid.length === 0) {
        this.world.generate()
      }
    } else {
      this.world = new World({ rng: createSeededRng(seed) })
      this.world.generate()
    }

    const startLocation = this.world.getStartLocation()
    this.player = new Player({ row: startLocation.row, col: startLocation.col })

    this.log('Objective: collect 3 Ember Shards and carry them to the Beacon in the north-east corner.')
    this.log(`You wake in the south-west clearing with ${this.player.health} HP. Find the shards, survive the forest, relight the Beacon.`)
    this.render()
  }

  /**
   * Build a render-ready snapshot of the current state.
   *
   * @returns {{ status: string, player: object|null, world: object|null, messages: string[] }} A snapshot.
   */
  getState () {
    return {
      status: this.status,
      player: this.player,
      world: this.world,
      messages: [...this.messages]
    }
  }

  /**
   * Append a message to the narration log, keeping only the newest entries.
   *
   * @param {string} message - The message to append.
   */
  log (message) {
    if (!message) {
      return
    }
    this.messages.push(message)
    if (this.messages.length > this.maxLogMessages) {
      this.messages.splice(0, this.messages.length - this.maxLogMessages)
    }
  }

  /**
   * Pass the current state to the renderer.
   */
  render () {
    if (this.renderer && typeof this.renderer.render === 'function') {
      this.renderer.render(this.getState())
    }
  }

  /**
   * Dispatch a command object from the input layer.
   *
   * @param {{ type: string, direction?: string, slot?: number }} command - The command to process.
   * @returns {{ handled: boolean, message: string }} What happened.
   */
  handleCommand (command = {}) {
    if (this.status !== 'playing') {
      return { handled: false, message: 'The game is not active. Press Start or Play Again.' }
    }

    let handled = true
    let result

    switch (command.type) {
      case 'move':
        result = this.move(command.direction)
        break
      case 'pickUp':
        result = this.pickUp()
        break
      case 'useItem':
        result = this.useItemSlot(command.slot)
        break
      default:
        handled = false
        result = { message: 'Unknown command. Use arrow keys or WASD to move, E to pick up and 1-6 to use an item.' }
    }

    if (result.handled === false) {
      handled = false
    }

    const message = result.message ?? ''
    this.log(message)

    if (this.status === 'won' || this.status === 'lost') {
      this.endGame(this.status)
    } else {
      this.render()
    }

    return { handled, message }
  }

  /**
   * Move the player one tile in a direction and resolve everything that
   * happens on the entered tile (hazards and Beacon check).
   *
   * @param {string} direction - 'up', 'down', 'left' or 'right'.
   * @returns {{ moved: boolean, handled?: boolean, message: string }} The movement outcome.
   */
  move (direction) {
    if (!Object.prototype.hasOwnProperty.call(DIRECTION_DELTAS, direction)) {
      return { moved: false, handled: false, message: `Unknown direction "${direction}".` }
    }

    const [dRow, dCol] = DIRECTION_DELTAS[direction]
    const targetRow = this.player.row + dRow
    const targetCol = this.player.col + dCol

    if (!this.player.moveTo(targetRow, targetCol, this.world)) {
      return { moved: false, message: 'The thick trees block your way.' }
    }

    const location = this.world.getLocation(targetRow, targetCol)
    const parts = []
    const hazardMessage = this.triggerHazards(location)
    if (hazardMessage) {
      parts.push(hazardMessage)
    }

    if (this.player.isAlive()) {
      if (this.checkWinCondition()) {
        parts.push('You set the three Ember Shards into the Beacon and it roars to life.')
      } else if (location === this.world.getBeaconLocation()) {
        const missing = this.requiredShards - this.player.getShardCount()
        parts.push(`The Beacon is dark. You still need ${missing} more Ember Shard(s).`)
      }
    }

    return { moved: true, message: parts.join(' ') }
  }

  /**
   * Apply every hazard on a location in order. Sets status to 'lost' when
   * the player's health reaches zero.
   *
   * @param {object} location - The entered location.
   * @returns {string} The joined hazard messages, or an empty string.
   */
  triggerHazards (location) {
    if (!location || !Array.isArray(location.hazards) || location.hazards.length === 0) {
      return ''
    }

    const messages = []
    for (const hazard of location.hazards) {
      const result = hazard.apply(this.player)
      messages.push(result.message)
      if (!this.player.isAlive()) {
        this.status = 'lost'
        break
      }
    }
    return messages.join(' ')
  }

  /**
   * Pick up the first item on the player's current tile.
   *
   * @returns {{ pickedUp: boolean, message: string }} The pickup outcome.
   */
  pickUp () {
    const location = this.world.getLocation(this.player.row, this.player.col)
    const item = location?.items?.[0]

    if (!item) {
      return { pickedUp: false, message: 'There is nothing to pick up here.' }
    }

    location.removeItem(item)
    this.player.takeItem(item)
    return { pickedUp: true, message: `You pick up the ${item.name}.` }
  }

  /**
   * Use the item in a 1-based inventory slot with its primary action.
   *
   * @param {number} slot - The 1-based inventory slot.
   * @returns {{ used: boolean, handled?: boolean, message: string }} The use outcome.
   */
  useItemSlot (slot) {
    if (!Number.isInteger(slot) || slot < 1) {
      return { used: false, handled: false, message: `Invalid inventory slot "${slot}".` }
    }

    const item = this.player.inventory[slot - 1]
    if (!item) {
      return { used: false, message: `There is no item in slot ${slot}.` }
    }

    const actionName = item.actions.keys().next().value
    if (!actionName) {
      return { used: false, message: `${item.name} has no usable action.` }
    }

    const result = this.player.useItem(item, actionName, this)
    return { used: result.success, message: result.message }
  }

  /**
   * Check whether the player has won: standing on the Beacon with enough shards.
   * Sets status to 'won' when the condition is met.
   *
   * @returns {boolean} True when the player has won.
   */
  checkWinCondition () {
    const beacon = this.world?.getBeaconLocation?.()
    if (!beacon || !this.player) {
      return false
    }

    const onBeacon = this.player.row === beacon.row && this.player.col === beacon.col
    if (onBeacon && this.player.getShardCount() >= this.requiredShards) {
      this.status = 'won'
      return true
    }
    return false
  }

  /**
   * Finish the game: fix the final status, log the outcome once and render.
   *
   * @param {'won'|'lost'} status - The final status.
   */
  endGame (status) {
    if (status !== 'won' && status !== 'lost') {
      return
    }
    if ((this.status === 'won' || this.status === 'lost') && this.status !== status) {
      return
    }

    this.status = status
    if (!this.outcomeLogged) {
      this.outcomeLogged = true
      this.log(status === 'won' ? WIN_MESSAGE : LOSE_MESSAGE)
    }
    this.render()
  }
}
