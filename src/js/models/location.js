/**
 * A single tile of the game world. A location owns its terrain data and
 * the items and hazards placed on it.
 */
export class Location {
  constructor ({ row, col, type = 'forest', description = '', image = '', items = [], hazards = [] } = {}) {
    this.row = row
    this.col = col
    this.type = type
    this.description = description
    this.image = image
    this.items = [...items]
    this.hazards = [...hazards]
  }

  /**
   * @returns {string} The unique coordinate key of this tile.
   */
  get key () {
    return `${this.row},${this.col}`
  }

  /**
   * @param {object} item - The item to add.
   * @returns {object} The added item.
   */
  addItem (item) {
    this.items.push(item)
    return item
  }

  /**
   * @param {string} name - Item name, case-insensitive.
   * @returns {object|undefined} The matching item.
   */
  findItem (name) {
    const target = String(name ?? '').toLowerCase()
    return this.items.find((item) => item.name.toLowerCase() === target)
  }

  /**
   * Remove an item by object reference or by name.
   *
   * @param {object|string} itemOrName - The item or its name.
   * @returns {object|null} The removed item, or null when nothing matched.
   */
  removeItem (itemOrName) {
    const index = typeof itemOrName === 'string'
      ? this.items.findIndex((item) => item.name.toLowerCase() === itemOrName.toLowerCase())
      : this.items.indexOf(itemOrName)

    if (index === -1) {
      return null
    }

    return this.items.splice(index, 1)[0]
  }

  /**
   * @param {object} hazard - The hazard to add.
   * @returns {object} The added hazard.
   */
  addHazard (hazard) {
    this.hazards.push(hazard)
    return hazard
  }

  /**
   * @returns {boolean} True when at least one hazard is placed here.
   */
  hasHazard () {
    return this.hazards.length > 0
  }

  /**
   * @returns {string} The terrain description followed by a summary of contents.
   */
  describe () {
    const base = this.description || `A ${this.type} tile.`
    const parts = []

    if (this.items.length > 0) {
      parts.push(`Items: ${this.items.map((item) => item.name).join(', ')}.`)
    }
    if (this.hazards.length > 0) {
      parts.push(`Hazards: ${this.hazards.map((hazard) => hazard.name).join(', ')}.`)
    }

    if (parts.length === 0) {
      return `${base} Nothing lies here.`
    }
    return `${base} ${parts.join(' ')}`
  }
}
