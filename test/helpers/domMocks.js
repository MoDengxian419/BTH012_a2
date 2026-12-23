/**
 * Minimal hand-written DOM, window and event mocks for unit tests.
 * No jsdom or other extra packages are needed.
 */

export function createClassList (initial = []) {
  const classes = new Set(initial)

  return {
    add (...names) {
      names.forEach((name) => classes.add(name))
    },
    remove (...names) {
      names.forEach((name) => classes.delete(name))
    },
    contains (name) {
      return classes.has(name)
    },
    toggle (name, force) {
      if (force === undefined) {
        if (classes.has(name)) {
          classes.delete(name)
          return false
        }
        classes.add(name)
        return true
      }
      if (force) {
        classes.add(name)
        return true
      }
      classes.delete(name)
      return false
    },
    values () {
      return [...classes]
    }
  }
}

export function createMockElement (tagName = 'div', options = {}) {
  const listeners = new Map()

  const element = {
    tagName: tagName.toUpperCase(),
    id: options.id ?? '',
    children: [],
    parentNode: null,
    dataset: { ...(options.dataset ?? {}) },
    classList: createClassList(options.classes ?? []),
    textContent: options.textContent ?? '',
    disabled: false,
    attributes: {},
    listeners,
    appendChild (child) {
      if (child && typeof child === 'object') {
        child.parentNode = this
        this.children.push(child)
      }
      return child
    },
    append (...nodes) {
      nodes.forEach((node) => this.appendChild(node))
    },
    replaceChildren (...nodes) {
      this.children = []
      this.append(...nodes)
    },
    setAttribute (name, value) {
      this.attributes[name] = String(value)
    },
    getAttribute (name) {
      return Object.prototype.hasOwnProperty.call(this.attributes, name) ? this.attributes[name] : null
    },
    addEventListener (type, handler) {
      if (!listeners.has(type)) {
        listeners.set(type, [])
      }
      listeners.get(type).push(handler)
    },
    removeEventListener (type, handler) {
      const handlers = listeners.get(type) ?? []
      listeners.set(type, handlers.filter((listener) => listener !== handler))
    },
    dispatchEvent (type, event = {}) {
      const handlers = listeners.get(type) ?? []
      handlers.slice().forEach((handler) => handler(event))
    },
    closest (selector) {
      if (selector === '[data-command]') {
        let node = this
        while (node) {
          if (node.dataset && typeof node.dataset.command === 'string' && node.dataset.command !== '') {
            return node
          }
          node = node.parentNode
        }
      }
      return null
    }
  }

  return element
}

export function createMockDocument () {
  const document = {
    createElement (tagName) {
      return createMockElement(tagName)
    }
  }
  return document
}

export function createMockWindow () {
  const listeners = new Map()

  return {
    listeners,
    addEventListener (type, handler) {
      if (!listeners.has(type)) {
        listeners.set(type, [])
      }
      listeners.get(type).push(handler)
    },
    removeEventListener (type, handler) {
      const handlers = listeners.get(type) ?? []
      listeners.set(type, handlers.filter((listener) => listener !== handler))
    },
    dispatchEvent (type, event = {}) {
      const handlers = listeners.get(type) ?? []
      handlers.slice().forEach((handler) => handler(event))
    }
  }
}

export function createKeyEvent (key, overrides = {}) {
  return {
    key,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    preventDefault () {
      this.defaultPrevented = true
    },
    defaultPrevented: false,
    ...overrides
  }
}

/**
 * Create a controllable Element-like object for Fullscreen API tests.
 */
export function createFullscreenFixture () {
  const element = {
    requestCalls: 0,
    requestFullscreen () {
      element.requestCalls += 1
      return Promise.resolve()
    }
  }
  const document = {
    fullscreenElement: null,
    exitCalls: 0,
    listeners: new Map(),
    exitFullscreen () {
      document.exitCalls += 1
      document.fullscreenElement = null
      return Promise.resolve()
    },
    addEventListener (type, handler) {
      if (!document.listeners.has(type)) {
        document.listeners.set(type, [])
      }
      document.listeners.get(type).push(handler)
    },
    removeEventListener (type, handler) {
      const handlers = document.listeners.get(type) ?? []
      document.listeners.set(type, handlers.filter((listener) => listener !== handler))
    },
    dispatch (type) {
      const handlers = document.listeners.get(type) ?? []
      handlers.slice().forEach((handler) => handler())
    }
  }
  const button = createMockElement('button', { textContent: 'Fullscreen' })

  return { element, document, button }
}

export function createRendererFixture () {
  const document = createMockDocument()
  const elements = {
    welcomeScreen: createMockElement('section', { classes: ['screen--welcome'] }),
    gameScreen: createMockElement('section', { classes: ['screen--game', 'is-hidden'] }),
    endOverlay: createMockElement('div', { classes: ['overlay', 'is-hidden'] }),
    board: createMockElement('div', { classes: ['board'] }),
    healthText: createMockElement('span'),
    healthBar: createMockElement('div'),
    shardCount: createMockElement('span'),
    wardBadge: createMockElement('div', { classes: ['badge', 'is-hidden'] }),
    inventory: createMockElement('div'),
    log: createMockElement('div'),
    overlayTitle: createMockElement('h2'),
    overlayMessage: createMockElement('p')
  }
  return { document, elements }
}
