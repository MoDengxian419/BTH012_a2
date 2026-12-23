import { describe, it, expect, vi } from 'vitest'
import { InputController } from '../src/js/ui/input.js'
import { createMockElement, createMockWindow, createKeyEvent } from './helpers/domMocks.js'

function createFixture () {
  const window = createMockWindow()
  const controls = createMockElement('div')
  const onCommand = vi.fn()
  const controller = new InputController({ window, controls, onCommand })
  return { window, controls, onCommand, controller }
}

describe('InputController', () => {
  describe('mapKey', () => {
    const { controller } = createFixture()

    it('maps ArrowUp, ArrowDown, ArrowLeft and ArrowRight to the matching move commands', () => {
      expect(controller.mapKey('ArrowUp')).toEqual({ type: 'move', direction: 'up' })
      expect(controller.mapKey('ArrowDown')).toEqual({ type: 'move', direction: 'down' })
      expect(controller.mapKey('ArrowLeft')).toEqual({ type: 'move', direction: 'left' })
      expect(controller.mapKey('ArrowRight')).toEqual({ type: 'move', direction: 'right' })
    })

    it('maps W, A, S and D case-insensitively to moves', () => {
      expect(controller.mapKey('w')).toEqual({ type: 'move', direction: 'up' })
      expect(controller.mapKey('A')).toEqual({ type: 'move', direction: 'left' })
      expect(controller.mapKey('s')).toEqual({ type: 'move', direction: 'down' })
      expect(controller.mapKey('D')).toEqual({ type: 'move', direction: 'right' })
    })

    it('maps E to pickUp', () => {
      expect(controller.mapKey('e')).toEqual({ type: 'pickUp' })
      expect(controller.mapKey('E')).toEqual({ type: 'pickUp' })
    })

    it('maps digits 1 to 9 to useItem with the matching slot', () => {
      for (let slot = 1; slot <= 9; slot++) {
        expect(controller.mapKey(String(slot))).toEqual({ type: 'useItem', slot })
      }
    })

    it('returns null for unknown keys and non-strings', () => {
      expect(controller.mapKey('0')).toBeNull()
      expect(controller.mapKey('q')).toBeNull()
      expect(controller.mapKey('Enter')).toBeNull()
      expect(controller.mapKey(null)).toBeNull()
      expect(controller.mapKey(undefined)).toBeNull()
      expect(controller.mapKey(5)).toBeNull()
    })
  })

  describe('mapButton', () => {
    const { controller } = createFixture()

    it('maps move direction buttons to move commands', () => {
      expect(controller.mapButton({ command: 'move', direction: 'up' })).toEqual({ type: 'move', direction: 'up' })
      expect(controller.mapButton({ command: 'move', direction: 'left' })).toEqual({ type: 'move', direction: 'left' })
    })

    it('maps the pickup button to pickUp', () => {
      expect(controller.mapButton({ command: 'pickUp' })).toEqual({ type: 'pickUp' })
    })

    it('maps an inventory slot button to useItem with its numeric slot', () => {
      expect(controller.mapButton({ command: 'useItem', slot: '3' })).toEqual({ type: 'useItem', slot: 3 })
    })

    it('returns null for missing or unknown data', () => {
      expect(controller.mapButton(null)).toBeNull()
      expect(controller.mapButton({})).toBeNull()
      expect(controller.mapButton({ command: 'move', direction: 'diagonal' })).toBeNull()
      expect(controller.mapButton({ command: 'useItem', slot: '0' })).toBeNull()
      expect(controller.mapButton({ command: 'useItem', slot: 'abc' })).toBeNull()
      expect(controller.mapButton({ command: 'fly' })).toBeNull()
    })
  })

  describe('handleKeyDown', () => {
    it('forwards the mapped command and calls preventDefault for game keys', () => {
      const { controller, onCommand } = createFixture()
      const event = createKeyEvent('ArrowUp')

      controller.handleKeyDown(event)

      expect(onCommand).toHaveBeenCalledWith({ type: 'move', direction: 'up' })
      expect(event.defaultPrevented).toBe(true)
    })

    it('maps letter, pickup and digit keys', () => {
      const { controller, onCommand } = createFixture()

      controller.handleKeyDown(createKeyEvent('d'))
      controller.handleKeyDown(createKeyEvent('E'))
      controller.handleKeyDown(createKeyEvent('4'))

      expect(onCommand).toHaveBeenNthCalledWith(1, { type: 'move', direction: 'right' })
      expect(onCommand).toHaveBeenNthCalledWith(2, { type: 'pickUp' })
      expect(onCommand).toHaveBeenNthCalledWith(3, { type: 'useItem', slot: 4 })
    })

    it('ignores unknown keys without calling preventDefault', () => {
      const { controller, onCommand } = createFixture()
      const event = createKeyEvent('q')

      controller.handleKeyDown(event)

      expect(onCommand).not.toHaveBeenCalled()
      expect(event.defaultPrevented).toBe(false)
    })

    it('ignores keys pressed with ctrl, meta or alt', () => {
      const { controller, onCommand } = createFixture()

      controller.handleKeyDown(createKeyEvent('ArrowUp', { ctrlKey: true }))
      controller.handleKeyDown(createKeyEvent('e', { metaKey: true }))
      controller.handleKeyDown(createKeyEvent('1', { altKey: true }))

      expect(onCommand).not.toHaveBeenCalled()
    })

    it('ignores missing events', () => {
      const { controller, onCommand } = createFixture()
      expect(() => controller.handleKeyDown(null)).not.toThrow()
      expect(onCommand).not.toHaveBeenCalled()
    })
  })

  describe('handleClick', () => {
    it('forwards the command of the nearest button with data-command', () => {
      const { controller, onCommand } = createFixture()
      const button = createMockElement('button', { dataset: { command: 'move', direction: 'left' } })

      controller.handleClick({ target: button })

      expect(onCommand).toHaveBeenCalledWith({ type: 'move', direction: 'left' })
    })

    it('resolves nested targets through closest()', () => {
      const { controller, onCommand } = createFixture()
      const wrapper = createMockElement('div', { dataset: { command: 'pickUp' } })
      const child = createMockElement('span')
      wrapper.appendChild(child)

      controller.handleClick({ target: child })

      expect(onCommand).toHaveBeenCalledWith({ type: 'pickUp' })
    })

    it('maps inventory slot clicks to useItem commands', () => {
      const { controller, onCommand } = createFixture()
      const slot = createMockElement('button', { dataset: { command: 'useItem', slot: '2' } })

      controller.handleClick({ target: slot })

      expect(onCommand).toHaveBeenCalledWith({ type: 'useItem', slot: 2 })
    })

    it('ignores clicks outside a control button', () => {
      const { controller, onCommand } = createFixture()
      const background = createMockElement('div')

      controller.handleClick({ target: background })
      controller.handleClick({ target: null })

      expect(onCommand).not.toHaveBeenCalled()
    })

    it('ignores disabled buttons', () => {
      const { controller, onCommand } = createFixture()
      const button = createMockElement('button', { dataset: { command: 'useItem', slot: '1' } })
      button.disabled = true

      controller.handleClick({ target: button })

      expect(onCommand).not.toHaveBeenCalled()
    })

    it('ignores buttons whose dataset cannot be mapped', () => {
      const { controller, onCommand } = createFixture()
      const button = createMockElement('button', { dataset: { command: 'unknown' } })

      controller.handleClick({ target: button })

      expect(onCommand).not.toHaveBeenCalled()
    })
  })

  describe('event wiring and destroy', () => {
    it('listens to window keydown and forwards commands through dispatchEvent', () => {
      const { window, onCommand, controller } = createFixture()

      window.dispatchEvent('keydown', createKeyEvent('ArrowDown'))

      expect(onCommand).toHaveBeenCalledWith({ type: 'move', direction: 'down' })
      expect(controller.window).toBe(window)
    })

    it('listens to clicks on the controls container', () => {
      const { controls, onCommand } = createFixture()
      const button = createMockElement('button', { dataset: { command: 'move', direction: 'down' } })

      controls.dispatchEvent('click', { target: button })

      expect(onCommand).toHaveBeenCalledWith({ type: 'move', direction: 'down' })
    })

    it('removes the keydown and click listeners on destroy', () => {
      const { window, controls, onCommand, controller } = createFixture()
      const button = createMockElement('button', { dataset: { command: 'pickUp' } })

      controller.destroy()
      window.dispatchEvent('keydown', createKeyEvent('ArrowUp'))
      controls.dispatchEvent('click', { target: button })

      expect(onCommand).not.toHaveBeenCalled()
    })

    it('can be constructed without window or controls', () => {
      const controller = new InputController({})
      expect(() => controller.handleKeyDown(createKeyEvent('ArrowUp'))).not.toThrow()
      expect(() => controller.destroy()).not.toThrow()
    })
  })
})
