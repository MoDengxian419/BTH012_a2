/**
 * An item the player can collect and, optionally, use for an action.
 * Actions are arrow functions stored in a Map; each action receives the
 * player and the game and returns a message string.
 */
export class Item {
  constructor ({ name, description = '', kind = 'misc', actions = new Map(), consumable = false } = {}) {
    this.name = name
    this.description = description
    this.kind = kind
    this.consumable = consumable

    if (actions instanceof Map) {
      this.actions = new Map(actions)
    } else {
      this.actions = new Map(Object.entries(actions ?? {}))
    }
  }

  /**
   * @param {string} actionName - The action to look for.
   * @returns {boolean} True when the action exists.
   */
  hasAction (actionName) {
    return this.actions.has(actionName)
  }

  /**
   * Register or replace an action.
   *
   * @param {string} actionName - The action name.
   * @param {(player: object, game: object) => string} actionFn - The action implementation.
   * @returns {Item} This item, for chaining.
   */
  addAction (actionName, actionFn) {
    this.actions.set(actionName, actionFn)
    return this
  }

  /**
   * Invoke a named action on this item.
   *
   * @param {string} actionName - The action to invoke.
   * @param {object} player - The player using the item.
   * @param {object} game - The current game.
   * @returns {{ success: boolean, message: string }} The outcome and narration.
   */
  use (actionName, player, game) {
    if (!this.hasAction(actionName)) {
      return {
        success: false,
        message: `${this.name} cannot do "${actionName}".`
      }
    }

    const action = this.actions.get(actionName)
    const message = action(player, game)
    return { success: true, message }
  }
}

/**
 * @returns {Item} The quest item required to light the Beacon.
 */
export function createEmberShard () {
  return new Item({
    name: 'Ember Shard',
    description: 'A warm crystal shard humming with forgotten fire. Three are needed to wake the Beacon.',
    kind: 'shard'
  })
}

/**
 * @returns {Item} A consumable herb that restores 2 HP.
 */
export function createHealingHerb () {
  return new Item({
    name: 'Healing Herb',
    description: 'A fragrant sprig that restores 2 HP when eaten.',
    kind: 'heal',
    consumable: true,
    actions: new Map([
      ['eat', (player) => {
        const healed = player.heal(2)
        if (healed > 0) {
          return `You eat the Healing Herb and recover ${healed} HP.`
        }
        return 'You eat the Healing Herb, but your health is already full.'
      }]
    ])
  })
}

/**
 * @returns {Item} A consumable charm that absorbs the next hazard hit.
 */
export function createWardingCharm () {
  return new Item({
    name: 'Warding Charm',
    description: 'A bronze amulet that absorbs the next hazard hit completely.',
    kind: 'ward',
    consumable: true,
    actions: new Map([
      ['ward', (player) => {
        player.activateWard()
        return 'You activate the Warding Charm. The next hazard will be absorbed.'
      }]
    ])
  })
}
