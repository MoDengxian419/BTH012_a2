const KEY_DIRECTIONS = {
  arrowup: 'up',
  w: 'up',
  arrowdown: 'down',
  s: 'down',
  arrowleft: 'left',
  a: 'left',
  arrowright: 'right',
  d: 'right'
}

const VALID_DIRECTIONS = ['up', 'down', 'left', 'right']

/**
 * Translates keyboard and touch/click events into game command objects and
 * forwards them through the injected onCommand callback.
 */
export class InputController {
  constructor ({ window = null, controls = null, onCommand = () => {} } = {}) {
    this.window = window
    this.controls = controls
    this.onCommand = onCommand
    this.boundKeyDown = (event) => this.handleKeyDown(event)
    this.boundClick = (event) => this.handleClick(event)

    if (this.window && typeof this.window.addEventListener === 'function') {
      this.window.addEventListener('keydown', this.boundKeyDown)
    }
    if (this.controls && typeof this.controls.addEventListener === 'function') {
      this.controls.addEventListener('click', this.boundClick)
    }
  }

  /**
   * Map a keyboard key to a game command.
   *
   * @param {string} key - The KeyboardEvent.key value.
   * @returns {{ type: string, direction?: string, slot?: number } | null} The command or null.
   */
  mapKey (key) {
    if (typeof key !== 'string') {
      return null
    }

    const normalized = key.toLowerCase()
    if (Object.prototype.hasOwnProperty.call(KEY_DIRECTIONS, normalized)) {
      return { type: 'move', direction: KEY_DIRECTIONS[normalized] }
    }
    if (normalized === 'e') {
      return { type: 'pickUp' }
    }
    if (/^[1-9]$/.test(normalized)) {
      return { type: 'useItem', slot: Number(normalized) }
    }
    return null
  }

  /**
   * Map a control button's data attributes to a game command.
   *
   * @param {object} dataset - The button's dataset (data-command, data-direction, data-slot).
   * @returns {{ type: string, direction?: string, slot?: number } | null} The command or null.
   */
  mapButton (dataset) {
    if (!dataset || typeof dataset !== 'object') {
      return null
    }

    if (dataset.command === 'move' && VALID_DIRECTIONS.includes(dataset.direction)) {
      return { type: 'move', direction: dataset.direction }
    }
    if (dataset.command === 'pickUp') {
      return { type: 'pickUp' }
    }
    if (dataset.command === 'useItem') {
      const slot = Number(dataset.slot)
      if (Number.isInteger(slot) && slot >= 1 && slot <= 9) {
        return { type: 'useItem', slot }
      }
    }
    return null
  }

  /**
   * Handle a keydown event: map the key, prevent default for game keys and
   * forward the command.
   *
   * @param {object} event - A KeyboardEvent-like object.
   */
  handleKeyDown (event) {
    if (!event || event.ctrlKey || event.metaKey || event.altKey) {
      return
    }

    const command = this.mapKey(event.key)
    if (!command) {
      return
    }

    if (typeof event.preventDefault === 'function') {
      event.preventDefault()
    }
    this.onCommand(command)
  }

  /**
   * Handle a delegated click on a control or inventory button.
   *
   * @param {object} event - A MouseEvent-like object.
   */
  handleClick (event) {
    const target = event?.target
    const button = target && typeof target.closest === 'function'
      ? target.closest('[data-command]')
      : null

    if (!button || button.disabled) {
      return
    }

    const command = this.mapButton(button.dataset)
    if (command) {
      this.onCommand(command)
    }
  }

  /**
   * Remove the listeners registered by this controller.
   */
  destroy () {
    if (this.window && typeof this.window.removeEventListener === 'function') {
      this.window.removeEventListener('keydown', this.boundKeyDown)
    }
    if (this.controls && typeof this.controls.removeEventListener === 'function') {
      this.controls.removeEventListener('click', this.boundClick)
    }
  }
}
