/**
 * Renderer turns a Game state snapshot into DOM updates.
 * It only toggles CSS classes and sets text; no inline styles are written.
 */

export const INVENTORY_SLOTS = 6
export const TOTAL_SHARDS = 3

export class Renderer {
  constructor ({ document, elements } = {}) {
    this.document = document
    this.elements = elements ?? {}
    this.lastHealth = null
  }

  /**
   * Render the complete view for the current game status.
   *
   * @param {{ status: string, player: object|null, world: object|null, messages: string[] }} state - Game snapshot.
   */
  render (state) {
    const { status, player, world, messages } = state
    const isWelcome = status === 'welcome'
    const isEnded = status === 'won' || status === 'lost'

    this.toggleHidden(this.elements.welcomeScreen, !isWelcome)
    this.toggleHidden(this.elements.gameScreen, isWelcome)
    this.toggleHidden(this.elements.endOverlay, !isEnded)

    if (isWelcome) {
      this.lastHealth = null
      return
    }

    this.renderBoard(world, player)
    this.renderHud(player)
    this.renderInventory(player)
    this.renderLog(messages ?? [])

    if (isEnded) {
      this.renderEndOverlay(status)
    }
  }

  /**
   * Render one tile per location in row-major order using world's iterator.
   *
   * @param {object} world - The world to draw.
   * @param {object|null} player - The player whose position and shards are highlighted.
   */
  renderBoard (world, player) {
    const board = this.elements.board
    if (!board || !world) {
      return
    }

    board.replaceChildren()

    for (const location of world) {
      const tile = this.document.createElement('div')
      tile.classList.add('tile', `tile--${location.type}`)
      tile.dataset.row = String(location.row)
      tile.dataset.col = String(location.col)
      tile.setAttribute('role', 'gridcell')
      tile.setAttribute('aria-label', location.describe())

      const item = location.items[0]
      if (item) {
        tile.classList.add('has-item', `tile--item-${item.kind}`)
      }

      const hazard = location.hazards[0]
      if (hazard) {
        tile.classList.add('has-hazard', `tile--hazard-${hazard.kind}`)
      }

      const isPlayerHere = Boolean(player) && player.row === location.row && player.col === location.col
      if (isPlayerHere) {
        tile.classList.add('is-player')
        const marker = this.document.createElement('span')
        marker.classList.add('tile__player')
        marker.setAttribute('aria-label', 'Ranger')
        tile.appendChild(marker)
      }

      if (location.type === 'beacon' && player && player.getShardCount() >= TOTAL_SHARDS) {
        tile.classList.add('is-ready')
      }

      board.appendChild(tile)
    }
  }

  /**
   * Update health pips/text, the shard counter and the ward badge.
   *
   * @param {object} player - The current player.
   */
  renderHud (player) {
    if (!player) {
      return
    }

    if (this.elements.healthText) {
      this.elements.healthText.textContent = `${player.health} / ${player.maxHealth}`
    }

    if (this.elements.healthBar) {
      const bar = this.elements.healthBar
      bar.replaceChildren()
      for (let i = 0; i < player.maxHealth; i++) {
        const pip = this.document.createElement('span')
        pip.classList.add('pip')
        if (i < player.health) {
          pip.classList.add('pip--full')
        }
        bar.appendChild(pip)
      }
      bar.classList.toggle('is-critical', player.health <= 2)
    }

    if (this.elements.shardCount) {
      this.elements.shardCount.textContent = `${player.getShardCount()} / ${TOTAL_SHARDS}`
    }

    if (this.elements.wardBadge) {
      this.elements.wardBadge.classList.toggle('is-hidden', !player.warded)
    }

    const tookDamage = this.lastHealth !== null && player.health < this.lastHealth
    if (this.elements.gameScreen) {
      this.elements.gameScreen.classList.toggle('is-hurt', tookDamage)
    }
    this.lastHealth = player.health
  }

  /**
   * Render fixed inventory slots; empty slots are disabled and usable items
   * carry the data attributes used by InputController.
   *
   * @param {object} player - The current player.
   */
  renderInventory (player) {
    const inventory = this.elements.inventory
    if (!inventory) {
      return
    }

    inventory.replaceChildren()

    for (let i = 0; i < INVENTORY_SLOTS; i++) {
      const item = player?.inventory?.[i]
      const slot = this.document.createElement('button')
      slot.type = 'button'
      slot.classList.add('inventory__slot')
      slot.dataset.slot = String(i + 1)

      if (item) {
        slot.classList.add('is-filled')
        if (item.actions.size > 0) {
          slot.classList.add('is-usable')
          slot.dataset.command = 'useItem'
          slot.setAttribute('aria-label', `Use ${item.name} (slot ${i + 1})`)
        } else {
          slot.classList.add('is-quest')
          slot.setAttribute('aria-label', `${item.name}, quest item (slot ${i + 1})`)
        }
        slot.textContent = `${i + 1} · ${item.name}`
      } else {
        slot.classList.add('is-empty')
        slot.disabled = true
        slot.textContent = `${i + 1} · empty`
      }

      inventory.appendChild(slot)
    }
  }

  /**
   * Replace the log entries with the recent messages.
   *
   * @param {string[]} messages - Messages to display, oldest first.
   */
  renderLog (messages) {
    const log = this.elements.log
    if (!log) {
      return
    }

    log.replaceChildren()

    for (const message of messages) {
      const entry = this.document.createElement('p')
      entry.classList.add('log__entry')
      entry.textContent = message
      log.appendChild(entry)
    }
  }

  /**
   * Fill and style the end overlay for a won or lost game.
   *
   * @param {'won'|'lost'} status - The final status.
   */
  renderEndOverlay (status) {
    const overlay = this.elements.endOverlay
    if (overlay) {
      overlay.classList.toggle('overlay--won', status === 'won')
      overlay.classList.toggle('overlay--lost', status === 'lost')
    }

    if (this.elements.overlayTitle) {
      this.elements.overlayTitle.textContent = status === 'won'
        ? 'The Beacon Burns Again!'
        : 'The Gloom Takes You'
    }

    if (this.elements.overlayMessage) {
      this.elements.overlayMessage.textContent = status === 'won'
        ? 'Light spills across Emberwood. The forest is safe once more.'
        : 'Your lantern fades before the Beacon is lit. Rise and try again, ranger.'
    }
  }

  /**
   * Toggle the shared hidden class on an element.
   *
   * @param {object|null} element - The element to toggle.
   * @param {boolean} hidden - Whether the element should be hidden.
   */
  toggleHidden (element, hidden) {
    if (element) {
      element.classList.toggle('is-hidden', hidden)
    }
  }
}
