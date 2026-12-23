# Emberwood: The Last Beacon

A browser-based grid adventure game built with vanilla JavaScript (ES modules), HTML5, CSS and Vitest for BTH012 Assignment 2.

The forest of Emberwood has fallen dark. You are its last ranger: recover **three Ember Shards** from the 7 × 7 forest, survive the hazards, and carry them to the **Beacon** in the north-east corner to relight it.

**Play online:** <https://modengxian419.github.io/BTH012_a2/>

![Welcome screen](docs/screenshots/welcome.jpg)
![Game screen](docs/screenshots/game.jpg)

## Gameplay

- **Map:** 7 × 7 grid of terrain tiles (clearing, forest, marsh, ruin and Beacon). Every game uses a new seed and a pseudo-random generator, so the layout of items and hazards changes each run.
- **Objective:** collect all three Ember Shards and stand on the Beacon tile. Reaching the Beacon with fewer shards only tells you how many are missing.
- **Health:** start with 6 HP. Hazards trigger when you step onto their tile and reduce health (never below 0). Reaching 0 HP ends the game in defeat.
- **Items:**
  - **Ember Shard** — quest item, three are needed at the Beacon (no action).
  - **Healing Herb** — use to restore 2 HP (capped at max health), consumable.
  - **Warding Charm** — use to activate a ward that absorbs the next hazard hit completely, consumable.
- **Hazards:** Thorn Bramble (1 damage), Mire Pool (1 damage), Shadow Wisp (2 damage).
- **Controls:**

| Input | Action |
| --- | --- |
| Arrow keys or `W` `A` `S` `D` | Move one tile up / left / down / right |
| `E` or **Pick up** button | Pick up the first item on the current tile |
| `1`–`6` or click / tap an inventory slot | Use that item's primary action |
| **Fullscreen** button | Toggle window / fullscreen mode |
| **Start** / **Play Again** buttons | Start or restart a game |

![Victory overlay](docs/screenshots/victory.jpg)

## Features (rubric coverage)

- **HTML5 / DOM screens:** welcome screen, game screen with HUD / board / inventory / journal / controls, end overlay and a persistent fullscreen button. The DOM is built from state by `Renderer` (no inline styles or script-injected styling).
- **Graphics:** 12 AI-generated images (5 terrain tiles, ranger, 3 items, 3 hazards) stored under `assets/images/` and displayed through CSS classes.
- **CSS:** four stylesheets (`base`, `layout`, `board`, `animations`) with CSS variables, CSS Grid board, responsive layout for desktop and mobile.
- **CSS animations:** `ember-rise`, `screen-fade`, `beacon-pulse`, `token-float`, `player-bob`, `hit-shake` and `critical-throb` (with `prefers-reduced-motion` support).
- **Classes and ES modules:** `Game`, `Player`, `World`, `Location`, `Item`, `Hazard`, `Renderer`, `InputController`, `FullscreenController` in separate ES modules.
- **Generators / iterators:** `World.prototype.locations()` is a generator and `World[Symbol.iterator]()` makes the world iterable in `for...of`; `Renderer.renderBoard` uses it to draw tiles.
- **Arrow functions and closures:** seeded RNG closure (`createSeededRng`), item action map functions, factory functions (`createEmberShard` etc.), bound event handlers in `InputController` and `FullscreenController`.
- **Mocks for Web APIs:** `Renderer`, `InputController` and `FullscreenController` accept injected `document` / `window` / elements; tests use hand-written DOM, window, event and Fullscreen API mocks in `test/helpers/domMocks.js` (no jsdom or extra packages).

## Project structure

```text
index.html
styles/
  base.css          variables, reset, buttons, panels
  layout.css        screens, HUD, sidebar, inventory, controls, overlay, responsive
  board.css         grid board, terrain tiles, item/hazard/player tokens
  animations.css    keyframes and animation assignments
assets/images/      AI-generated tiles and sprites (optimised JPG)
src/js/
  main.js           bootstrap: DOM lookup, wiring buttons and controllers
  random.js         seeded PRNG (mulberry32), randomInt, shuffle
  game.js           Game class: state flow, command dispatch, win/loss
  models/
    item.js         Item class + Ember Shard / Healing Herb / Warding Charm factories
    hazard.js       Hazard class + hazard factories
    location.js     Location class (tile data, items, hazards)
    player.js       Player class (position, health, inventory, ward)
    world.js        World class (grid generation, neighbours, generator/iterator)
  ui/
    renderer.js     Renderer class: DOM updates from state via CSS classes
    input.js        InputController: keyboard + touch/click commands
    fullscreen.js   FullscreenController: Fullscreen API toggle
scripts/serve.js    tiny Node static server for local preview
test/               10 Vitest spec files + helpers/domMocks.js
docs/               design document, screenshots, walkthrough script
.github/workflows/static.yml   GitHub Pages deployment workflow
```

## Run locally

```bash
npm install
npm start        # serves the game at http://localhost:3000
npm run tests    # Vitest single run (236 tests)
npm run lint     # ESLint (0 errors, 0 warnings)
```

`npm test` is an alias for the same single Vitest run.

## Testing

236 tests across 10 spec files:

| Spec file | Focus |
| --- | --- |
| `test/game.test.js` | Game state flow, command dispatch, movement, hazards, win/loss, pickups, item slots, log |
| `test/player.test.js` | Position/health/inventory, item use and consumption, ward, shards |
| `test/world.test.js` | Grid generation, fixed start/Beacon, seeded placement rules, neighbours, iteration |
| `test/location.test.js` | Tile data, add/find/remove items and hazards, descriptions |
| `test/item.test.js` | Item metadata, action map, use, action factories |
| `test/hazard.test.js` | Damage, health floor, ward absorption, hazard factories |
| `test/random.test.js` | Seeded determinism, integer ranges, non-mutating shuffle |
| `test/renderer.test.js` | Mock DOM rendering of screens, board, HUD, inventory, log, overlay |
| `test/input.test.js` | Keyboard mapping, button datasets, event forwarding, listener cleanup |
| `test/fullscreen.test.js` | Mock Fullscreen API enter/exit, rejected requests, button state, cleanup |

Web API dependencies are mocked with the helpers in `test/helpers/domMocks.js` (fake elements with `classList`, `dataset`, listeners and `closest`, fake window, fake document, fake Fullscreen API).

## Deployment

Pushing to `main` runs `.github/workflows/static.yml`, which uploads the repository as a Pages artifact and deploys it with GitHub Actions. The live game is available at:

<https://modengxian419.github.io/BTH012_a2/>

## Notes

- The illustrations were generated with an AI image tool (WorkBuddy ImageGen) and resized/compressed to JPG for fast loading.
- The design plan for Part A is in [`docs/design-document.pdf`](docs/design-document.pdf). The video walkthrough script (covering the final implementation and the small changes from the plan) is in [`docs/walkthrough-script.md`](docs/walkthrough-script.md).
