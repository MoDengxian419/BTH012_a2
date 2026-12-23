import { describe, it, expect, vi } from 'vitest'
import { FullscreenController } from '../src/js/ui/fullscreen.js'
import { createFullscreenFixture } from './helpers/domMocks.js'

function createController () {
  const fixture = createFullscreenFixture()
  fixture.document.fullscreenElement = null
  const controller = new FullscreenController({
    document: fixture.document,
    element: fixture.element,
    button: fixture.button
  })
  return { ...fixture, controller }
}

describe('FullscreenController', () => {
  describe('isFullscreen', () => {
    it('returns true when the document fullscreenElement is the game element', () => {
      const { controller, document, element } = createController()
      document.fullscreenElement = element

      expect(controller.isFullscreen()).toBe(true)
    })

    it('returns false when another element or null is fullscreen', () => {
      const { controller, document } = createController()

      expect(controller.isFullscreen()).toBe(false)

      document.fullscreenElement = { tagName: 'DIV' }
      expect(controller.isFullscreen()).toBe(false)
    })
  })

  describe('toggle', () => {
    it('requests fullscreen on the game element when not fullscreen', async () => {
      const { controller, element } = createController()

      await controller.toggle()

      expect(element.requestCalls).toBe(1)
    })

    it('exits fullscreen when already fullscreen', async () => {
      const { controller, document, element } = createController()
      document.fullscreenElement = element

      await controller.toggle()

      expect(document.exitCalls).toBe(1)
      expect(element.requestCalls).toBe(0)
    })

    it('catches a rejected fullscreen request without throwing', async () => {
      const { controller, element } = createController()
      const reject = vi.fn().mockRejectedValue(new Error('Not allowed'))
      element.requestFullscreen = reject

      await expect(controller.toggle()).resolves.toBeUndefined()
      expect(reject).toHaveBeenCalledTimes(1)
    })

    it('updates the button after a rejected request', async () => {
      const { controller, element, button } = createController()
      element.requestFullscreen = () => Promise.reject(new Error('Not allowed'))

      await controller.toggle()

      expect(button.textContent).toBe('Fullscreen')
      expect(button.getAttribute('aria-pressed')).toBe('false')
    })
  })

  describe('updateButton', () => {
    it('sets the label and aria-pressed for windowed mode', () => {
      const { controller, document, button } = createController()
      document.fullscreenElement = null

      controller.updateButton()

      expect(button.textContent).toBe('Fullscreen')
      expect(button.getAttribute('aria-pressed')).toBe('false')
      expect(button.classList.contains('is-active')).toBe(false)
    })

    it('sets the label and aria-pressed for fullscreen mode', () => {
      const { controller, document, element, button } = createController()
      document.fullscreenElement = element

      controller.updateButton()

      expect(button.textContent).toBe('Exit fullscreen')
      expect(button.getAttribute('aria-pressed')).toBe('true')
      expect(button.classList.contains('is-active')).toBe(true)
    })

    it('does nothing when no button is supplied', () => {
      const fixture = createFullscreenFixture()
      const controller = new FullscreenController({ document: fixture.document, element: fixture.element })
      expect(() => controller.updateButton()).not.toThrow()
    })
  })

  describe('events and destroy', () => {
    it('clicking the button calls toggle and requests fullscreen', () => {
      const { button, element } = createController()

      button.dispatchEvent('click')

      expect(element.requestCalls).toBe(1)
    })

    it('a fullscreenchange event updates the button state', () => {
      const { document, element, button } = createController()
      document.fullscreenElement = element

      document.dispatch('fullscreenchange')

      expect(button.textContent).toBe('Exit fullscreen')
      expect(button.getAttribute('aria-pressed')).toBe('true')
    })

    it('destroy removes the button click and fullscreenchange listeners', () => {
      const { controller, document, element, button } = createController()

      controller.destroy()
      button.dispatchEvent('click')
      document.fullscreenElement = element
      document.dispatch('fullscreenchange')

      expect(element.requestCalls).toBe(0)
      expect(button.textContent).toBe('Fullscreen')
    })
  })
})
