/**
 * Controls window mode / fullscreen mode through the browser Fullscreen API
 * and keeps the toggle button label in sync with the current state.
 */
export class FullscreenController {
  constructor ({ document, element, button } = {}) {
    this.document = document
    this.element = element
    this.button = button
    this.boundToggle = () => {
      this.toggle()
    }
    this.boundChange = () => {
      this.updateButton()
    }

    if (this.button && typeof this.button.addEventListener === 'function') {
      this.button.addEventListener('click', this.boundToggle)
    }
    if (this.document && typeof this.document.addEventListener === 'function') {
      this.document.addEventListener('fullscreenchange', this.boundChange)
    }

    this.updateButton()
  }

  /**
   * @returns {boolean} True when the game element is the fullscreen element.
   */
  isFullscreen () {
    return Boolean(this.document) && this.document.fullscreenElement === this.element
  }

  /**
   * Enter fullscreen when windowed, exit fullscreen when fullscreen.
   * Rejected requests are caught so the UI never throws.
   *
   * @returns {Promise<void>} Resolves when the toggle attempt has finished.
   */
  async toggle () {
    try {
      if (this.isFullscreen()) {
        if (this.document && typeof this.document.exitFullscreen === 'function') {
          await this.document.exitFullscreen()
        }
      } else if (this.element && typeof this.element.requestFullscreen === 'function') {
        await this.element.requestFullscreen()
      }
    } catch {
      // Browsers may reject fullscreen requests (e.g. not triggered by a gesture).
    } finally {
      this.updateButton()
    }
  }

  /**
   * Update the button label and aria-pressed attribute for the current state.
   */
  updateButton () {
    if (!this.button) {
      return
    }

    const active = this.isFullscreen()
    this.button.textContent = active ? 'Exit fullscreen' : 'Fullscreen'
    this.button.setAttribute('aria-pressed', String(active))
    this.button.classList.toggle('is-active', active)
  }

  /**
   * Remove the listeners registered by this controller.
   */
  destroy () {
    if (this.button && typeof this.button.removeEventListener === 'function') {
      this.button.removeEventListener('click', this.boundToggle)
    }
    if (this.document && typeof this.document.removeEventListener === 'function') {
      this.document.removeEventListener('fullscreenchange', this.boundChange)
    }
  }
}
