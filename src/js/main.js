import { Game } from './game.js'
import { Renderer } from './ui/renderer.js'
import { InputController } from './ui/input.js'
import { FullscreenController } from './ui/fullscreen.js'

/**
 * Wire DOM elements, renderer, game and input controllers together.
 * @returns {{ game: Game, renderer: Renderer, input: InputController, fullscreen: FullscreenController }}
 */
export function bootstrap () {
  const get = (id) => document.getElementById(id)

  const elements = {
    app: get('app'),
    welcomeScreen: get('welcome-screen'),
    gameScreen: get('game-screen'),
    endOverlay: get('end-overlay'),
    board: get('board'),
    healthText: get('health-text'),
    healthBar: get('health-bar'),
    shardCount: get('shard-count'),
    wardBadge: get('ward-badge'),
    inventory: get('inventory'),
    log: get('log'),
    overlayTitle: get('overlay-title'),
    overlayMessage: get('overlay-message'),
    startButton: get('start-button'),
    playAgainButton: get('play-again-button'),
    fullscreenButton: get('fullscreen-button')
  }

  const renderer = new Renderer({ document, elements })
  const game = new Game({ renderer })

  const input = new InputController({
    window,
    controls: elements.app,
    onCommand: (command) => {
      game.handleCommand(command)
    }
  })

  const fullscreen = new FullscreenController({
    document,
    element: document.documentElement,
    button: elements.fullscreenButton
  })

  elements.startButton.addEventListener('click', () => {
    game.start(Date.now())
  })
  elements.playAgainButton.addEventListener('click', () => {
    game.start(Date.now())
  })

  renderer.render(game.getState())

  return { game, renderer, input, fullscreen }
}

if (typeof document !== 'undefined') {
  bootstrap()
}
