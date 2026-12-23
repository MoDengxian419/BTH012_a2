/**
 * The player character: position, health, inventory and ward state.
 */
export class Player {
  constructor ({ row = 0, col = 0, health = 6, maxHealth = 6, inventory = [], warded = false } = {}) {
    this.row = row
    this.col = col
    this.health = health
    this.maxHealth = maxHealth
    this.inventory = [...inventory]
    this.warded = warded
  }

  /**
   * Move to a tile when it exists in the world. Hazards are not applied here;
   * the Game decides what happens when the player enters a location.
   *
   * @param {number} row - Target row.
   * @param {number} col - Target column.
   * @param {object} world - The world to move inside.
   * @returns {boolean} True when the player moved.
   */
  moveTo (row, col, world) {
    if (!world || !world.isInside(row, col)) {
      return false
    }
    this.row = row
    this.col = col
    return true
  }

  /**
   * @param {object} item - The item to collect.
   * @returns {boolean} True when the item was added.
   */
  takeItem (item) {
    if (!item) {
      return false
    }
    this.inventory.push(item)
    return true
  }

  /**
   * @param {string} name - Item name, case-insensitive.
   * @returns {object|undefined} The matching inventory item.
   */
  findItem (name) {
    const target = String(name ?? '').toLowerCase()
    return this.inventory.find((item) => item.name.toLowerCase() === target)
  }

  /**
   * Remove an item from the inventory by reference or name.
   *
   * @param {object|string} itemOrName - The item or its name.
   * @returns {object|null} The removed item, or null when absent.
   */
  removeItem (itemOrName) {
    const index = typeof itemOrName === 'string'
      ? this.inventory.findIndex((item) => item.name.toLowerCase() === itemOrName.toLowerCase())
      : this.inventory.indexOf(itemOrName)

    if (index === -1) {
      return null
    }

    return this.inventory.splice(index, 1)[0]
  }

  /**
   * Use an inventory item. A consumable item is removed only when its action
   * succeeds.
   *
   * @param {object|string} itemOrName - The item or its name.
   * @param {string} actionName - The action to invoke.
   * @param {object} game - The game passed to the action function.
   * @returns {{ success: boolean, message: string }} The outcome.
   */
  useItem (itemOrName, actionName, game) {
    const item = typeof itemOrName === 'string'
      ? this.findItem(itemOrName)
      : this.inventory.includes(itemOrName) ? itemOrName : undefined

    if (!item) {
      return { success: false, message: 'You do not have that item.' }
    }

    const result = item.use(actionName, this, game)

    if (result.success && item.consumable) {
      this.removeItem(item)
    }

    return result
  }

  /**
   * @param {number} amount - Hit points to restore.
   * @returns {number} Hit points actually restored.
   */
  heal (amount) {
    const before = this.health
    const value = Number.isFinite(amount) ? Math.max(0, amount) : 0
    this.health = Math.min(this.maxHealth, this.health + value)
    return this.health - before
  }

  /**
   * @param {number} amount - Damage to apply.
   * @returns {number} Damage actually taken (health never drops below zero).
   */
  takeDamage (amount) {
    const before = this.health
    const value = Number.isFinite(amount) ? Math.max(0, amount) : 0
    this.health = Math.max(0, this.health - value)
    return before - this.health
  }

  /**
   * Activate the ward so the next hazard hit is absorbed.
   */
  activateWard () {
    this.warded = true
  }

  /**
   * @returns {boolean} True when an active ward was consumed.
   */
  consumeWard () {
    if (!this.warded) {
      return false
    }
    this.warded = false
    return true
  }

  /**
   * @returns {boolean} True while health is above zero.
   */
  isAlive () {
    return this.health > 0
  }

  /**
   * @returns {number} Number of Ember Shards in the inventory.
   */
  getShardCount () {
    return this.inventory.filter((item) => item.kind === 'shard').length
  }
}
