# Assignment 2 Part B — Video Walkthrough Script

**Game:** Emberwood: The Last Beacon  
**Target length:** 15–18 minutes (requirement: 10–20 minutes, normal speed). If you reach 19 minutes, skip the optional demo or shorten Challenges/Reflection.  
**Required order:** Introduction → Game Logic → Code Structure → Test and Code Walkthrough (start with the `Game` tests) → Challenges and Overcoming Them → Learning and Reflection.

---

## Before recording (中文准备清单)

1. 先确认 GitHub Pages 可访问：`https://modengxian419.github.io/BTH012_a2/`，并在视频里打开或提及。
2. 用 VS Code 打开项目根目录 `bth012-a2`，关闭无关标签/通知；字号调大，终端保持可见。
3. 预先按顺序打开这些文件（录制时直接切标签）：
   `src/js/game.js` → `test/game.test.js` → `test/player.test.js` → `test/world.test.js` → `test/location.test.js` → `test/item.test.js` → `test/hazard.test.js` → `test/random.test.js` → `test/renderer.test.js` → `test/input.test.js` → `test/fullscreen.test.js` → `src/js/models/world.js` → `src/js/models/player.js` → `src/js/models/item.js` → `src/js/models/hazard.js` → `src/js/models/location.js` → `src/js/random.js` → `src/js/ui/renderer.js` → `src/js/ui/input.js` → `src/js/ui/fullscreen.js` → `src/js/main.js` → `index.html` → `styles/animations.css` → `test/helpers/domMocks.js` → 终端。
4. 录屏开头先报 **你的姓名和课程 ID**（Canvas Studio 要求），再进入正题。
5. 语气自然，边指代码边解释；需要演示时可在终端运行 `npm run tests`、`npm run lint`，浏览器提前开好游戏页面，现场演示一小段操作。
6. 录完检查时长是否在 10–20 分钟、声音是否清楚，再上传 Canvas。

---

## 0:00–1:00 — Introduction

**Show:** Welcome screen or README, then VS Code with the project tree.

**Say:**
"Hi, my name is [your name], course BTH012. This is my walkthrough for Assignment 2: a browser game called **Emberwood: The Last Beacon**.

It is a turn-based grid adventure game written in vanilla JavaScript with ES modules, HTML5 DOM, CSS and Vitest. You play a ranger in a dark forest. Your objective is to find **three Ember Shards** hidden on a 7 by 7 map and carry them to the ancient Beacon in the north-east corner, while surviving hazards that drain your 6 HP.

The game is published with GitHub Pages from my public repository, and the full test suite has **236 tests in 10 spec files**. I will follow the required order: the game and how it is played, the code structure, the tests starting with the `Game` class and linking them to the implementation, then the challenges I ran into and what I learned."

---

## 1:00–2:45 — Game Logic

**Show:** the running game (browser or `npm start` at `http://localhost:3000`): welcome screen, start, move a couple of tiles, show the HUD/log.

**Say:**
"Here is how the game is played. The welcome screen explains the objective and controls. When I press **Begin the Journey**, the game creates a seeded 7 by 7 world. The player starts in the south-west clearing with 6 HP and an empty inventory. The Beacon is fixed in the north-east corner.

Every new game uses the current time as a seed for a pseudo-random generator, so each run gives a different placement of 3 Ember Shards, 2 Healing Herbs, 1 Warding Charm and 6 hazards: 2 Thorn Brambles for 1 damage, 2 Shadow Wisps for 2 damage and 2 Mire Pools for 1 damage.

I move with the arrow keys or W-A-S-D. Walking onto a hazard triggers it immediately. Press **E** to pick up the item on the current tile. Items have actions stored in a map: a Healing Herb heals 2 HP and a Warding Charm activates a ward that absorbs the next hazard completely. Both are consumable. Ember Shards are quest items and have no action. Pressing 1 to 6, or clicking or tapping the inventory slot, uses that item.

The journal on the right narrates every action. When I step on the Beacon with all three shards, the game ends in victory and shows the end overlay; with fewer shards it tells me how many are missing. If HP reaches zero, it ends in defeat. **Play Again** resets the game with a new seed. The Fullscreen button uses the Fullscreen API to switch between window and fullscreen mode, and the same controls are available as on-screen buttons for touch or mouse."

---

## 2:45–5:30 — Code Structure (file by file)

**Show:** project tree in VS Code; open `index.html`, CSS files briefly, then the JS files.

**Say:**
"The project is split by responsibility.

In the root, `index.html` holds the static screens: the welcome screen, the game screen with HUD, board, inventory, journal and controls, and the end overlay. There are no inline styles in the HTML. Styling lives in four CSS files under `styles/`: `base.css` for variables, reset and shared components, `layout.css` for the screens and responsive layout, `board.css` for the grid board, terrain tiles and token positions, and `animations.css` for every keyframe and animation assignment. Graphics are 12 AI-generated images in `assets/images`: five terrain tiles, the ranger sprite, three item icons and three hazard icons.

Under `src/js`, the folder `models/` contains the five domain classes. `item.js` defines `Item` with a `Map` of actions and factory functions for the three items. `hazard.js` defines `Hazard.apply`. `location.js` is one map tile with items and hazards. `player.js` holds position, health, inventory and ward state. `world.js` generates the grid and provides neighbours plus a generator and iterator over all locations.

`src/js/random.js` has a closure-based seeded generator — mulberry32 — plus `randomInt` and a non-mutating Fisher-Yates `shuffle`.

`src/js/game.js` is the `Game` class: it owns status, player, world and message log. `src/js/ui/` contains `renderer.js`, `input.js` and `fullscreen.js`. The renderer only reads a state snapshot and changes DOM text and CSS classes; it never writes inline styles. `InputController` translates keyboard and touch events into command objects, and `FullscreenController` wraps the Fullscreen API. `src/js/main.js` acts as the composition root: it looks up DOM elements, creates the renderer, game and controllers, and wires the Start and Play Again buttons.

For local preview there is a tiny static server in `scripts/serve.js`. The `.github/workflows/static.yml` workflow publishes the folder to GitHub Pages whenever `main` is pushed.

Now an example of how a player command flows. When I press the right arrow, the keydown listener in `InputController` calls `mapKey('ArrowRight')`, which returns `{ type: 'move', direction: 'right' }`. That object is passed to `game.handleCommand`. `handleCommand` checks that the game is playing, dispatches to `move('right')`, which asks `player.moveTo` to validate and move, applies any hazard through `triggerHazards`, checks whether the player reached the Beacon with three shards, and then logs the message. Finally `handleCommand` either calls `endGame` — which logs the win or loss message once and renders — or simply calls `render()`. `Renderer.render` receives `game.getState()` and calls `renderBoard`, `renderHud`, `renderInventory` and `renderLog`. A click on the D-pad or an inventory slot goes through `handleClick`, which reads the button's `data-command` attributes and emits the same command objects."

---

## 5:30–11:00 — Test and Code Walkthrough (start with Game)

**Show:** `test/game.test.js` first, then switch to `src/js/game.js`.

**Say:**
"I will start with the tests for the `Game` class, because they describe the core behaviour, then connect them to the code.

In `test/game.test.js` I create a deterministic fixture: a real `World` with a seeded generator, cleared of items and hazards so each test controls its scenario, and a stub renderer created with `vi.fn()`. That stub lets me assert when and how often the game renders without touching the DOM.

The first tests cover the state machine. The constructor starts in `welcome` with no player, an empty log, three required shards and a log limit of 20. `start(seed)` creates a seeded world and a player on the start tile with 6 HP and an empty inventory, sets status to `playing`, logs the objective and renders once. Calling `start` again resets position, health, inventory and log — that is the Play Again path.

`handleCommand` is the central dispatcher. It must reject commands outside the playing state without rendering. In `playing`, it dispatches move, pickUp and useItem, logs the message and renders the updated state. An unknown command type returns `handled: false` and logs a hint, and an invalid direction or slot is logged as an error. The last test in that group walks into the Beacon with three shards and expects the status to become `won`, the win message to be logged once, and the renderer to be called exactly once.

Next, the `move` tests. Each direction changes row or column by one. A move outside the map is blocked with a message and the position is unchanged. Entering a tile with a hazard calls `triggerHazards` and reduces health, while entering the Beacon with three shards sets status to `won`. With fewer shards the game stays in `playing` and the message tells the player how many shards are still missing. If hazard damage reaches zero health, the status becomes `lost`. A warded player absorbs the hit and the ward is consumed.

`triggerHazards` loops over all hazards on the entered location in order and joins their messages. It stops as soon as the player dies — I test that the second hazard's `apply` is not called after a lethal first hit. I also test that it returns an empty string for a safe tile.

The remaining groups cover pickup, item slots, win checking, ending the game and the log. `pickUp` removes the first item from the location and adds it to the inventory, and returns `pickedUp: false` when the tile is empty. `useItemSlot` uses a 1-based slot: slot 1 with a Healing Herb heals and consumes it; slot 5 with no item fails; slot 0 or 1.5 is rejected as an invalid slot; and an Ember Shard, which has no actions, reports that it has no usable action. `checkWinCondition` is true only on the Beacon with at least three shards — and it sets the status to `won`. `endGame` logs the outcome message only once even if called twice, and it cannot switch an already decided win into a loss. `log` keeps only the newest 20 messages, and `getState` returns a copy of the message array so the renderer cannot mutate the game log.

Now switching to `src/js/game.js` — this is where those behaviours come from. At the top, `DIRECTION_DELTAS` maps direction names to row and column offsets. `handleCommand` validates the state first, uses a `switch` to dispatch, logs the message, and checks whether the status became `won` or `lost`. If so it calls `endGame`; otherwise it renders.

The `move` method looks up the delta, asks `player.moveTo` to validate the target against the world, then calls `triggerHazards` on the entered location. If the player is alive it calls `checkWinCondition`; if that is true the status is set to `won` and a narration line is added. If the player is on the Beacon without enough shards, it computes `requiredShards - getShardCount()` and adds the hint. Notice that `move` itself does not log or render — `handleCommand` owns logging and rendering, so a normal turn renders exactly once.

`triggerHazards` iterates the location's hazards, calls `hazard.apply(player)` and collects messages. When health reaches zero it sets the status to `lost` and breaks, which explains the test that the later hazard is not applied.

`endGame` has two responsibilities worth pointing out: it guards against changing an already decided outcome, and uses the `outcomeLogged` flag so the win or loss message is appended once, even if the method is called again. That flag is reset in `start`.

`checkWinCondition` compares the player's coordinates with the Beacon from the world and calls `player.getShardCount()`. `pickUp` removes the first item from the current location and gives it to the player. `useItemSlot` resolves the 1-based slot to an inventory item, gets the first key from the item's `actions` map using `keys().next().value`, and delegates to `Player.useItem`."

### Player, Item, Hazard, Location (11:00–12:50)

**Show:** `test/player.test.js` and `src/js/models/player.js`, then briefly `item.js`, `hazard.js`, `location.js`.

**Say:**
"The `Player` tests cover the rules used by `Game`. `moveTo` rejects anything outside the world without changing coordinates. `takeDamage` never drops below zero and returns the damage actually taken — a hit of 4 on 1 HP returns 1. `heal` is capped at max health and returns only what was actually restored. `useItem` consumes an item only when its action succeeds, and it invokes `removeItem` only for consumable items.

In `src/js/models/player.js` these rules are small and explicit: `Math.max(0, health - amount)` for damage, `Math.min(maxHealth, health + amount)` for healing, and a `warded` boolean with `activateWard` and `consumeWard`. Keeping these calculations here means `Hazard` does not need to know about health limits or wards.

The `Item` tests check the action map: `use` calls the registered arrow function with the player and game and wraps its message, and an unknown action returns a failure without calling anything. `addAction` returns the item so calls can be chained. The factories use closures over the action logic: for example, the Healing Herb action calls `player.heal(2)` and returns the message, and the Warding Charm action calls `player.activateWard()`.

`Hazard.apply` first calls `player.consumeWard()`. If a ward was active, it returns zero damage and an absorbed message; otherwise it calls `player.takeDamage(this.damage)`. The tests cover the normal hit, the absorbed hit, the zero health floor and a hit larger than the remaining health.

`Location` is mostly a container with clear ownership: `items` and `hazards` arrays are copied in the constructor, `addItem`, `findItem`, `removeItem`, `addHazard` and `hasHazard` manage contents, and `describe()` builds the accessible label used by the renderer and the legend text. Tests verify case-insensitive lookup and that removing a missing item returns null without changing the array."

### World, Random, and the UI with mocks (12:50–15:10)

**Show:** `test/world.test.js`, `test/random.test.js`, `test/renderer.test.js`, `test/input.test.js`, `test/fullscreen.test.js`.

**Say:**
"For `World`, the key tests are about the seeded generator and placement rules. `generate` creates 49 `Location` objects, fixes the start as a bottom-left clearing and the Beacon as top-right. It places exactly 3 shards, 2 herbs and 1 charm on six distinct tiles and six hazards — two of each kind — on tiles without items. It never places anything on the start or Beacon tiles. The same seed gives the same map and a different seed changes the layout. `locations()` is a generator and the class defines `Symbol.iterator`, so the tests verify that spread and `for...of` yield all 49 locations in row-major order. `neighborsOf` returns four neighbours in the middle and two at a corner.

In `world.js`, generation builds the terrain first by calling `terrainAt`, which fixes the two special tiles and draws the rest from a terrain pool using `randomInt`. Then it collects all other locations, shuffles a copy with the seeded generator, and places items and hazards in sequence from the shuffled list. Because every placement uses the next tile in the shuffled list, items and hazards can never share a tile, and the generator and `Symbol.iterator` are what `Renderer` uses to draw the board.

`random.test.js` verifies that `createSeededRng` returns the same sequence for the same seed, values are in range zero to one, and different seeds diverge; `shuffle` returns a new array and does not mutate its input.

The UI classes are tested with hand-written mocks instead of jsdom, because the course restrictions only allow the template packages. `test/helpers/domMocks.js` provides a fake document, fake elements with `classList`, `dataset`, `textContent`, attributes, listeners and a simple `closest('[data-command]')`, a fake window and a fake Fullscreen API. This is how `Renderer`, `InputController` and `FullscreenController` are tested without a browser.

For `Renderer`, the tests check that `render` shows the right screen for welcome, playing, won and lost; that `renderBoard` creates 49 tiles in row-major order with terrain classes, item and hazard classes and a player marker on the player's tile; that the Beacon gets `is-ready` only when the player has three shards; that the HUD renders six health pips, the shard count and the ward badge; and that inventory slots are disabled when empty, carry `data-command="useItem"` when usable and are marked as quest items otherwise. One test walks the whole tree and asserts that no created element ever gets a `style` attribute — this protects the rule that all styling is in CSS.

The `InputController` tests verify the key mapping: arrows and W-A-S-D become move commands, E becomes pickUp, digits 1–9 become useItem slots. They verify `preventDefault` is called only for recognised game keys, that modified keys like Ctrl+Arrow are ignored, that clicks resolve the nearest `[data-command]` button through `closest`, and that `destroy` removes both listeners. `FullscreenController` is tested against a mock document and element for entering, exiting, rejected fullscreen requests, button labels and the fullscreenchange event.

Finally, a quick mention of the CSS animations: `styles/animations.css` defines seven keyframes — embers rising on the welcome screen, screen and overlay fade, beacon pulse, item float, player bob, hit shake on damage and a low-health throb. The renderer only toggles classes like `is-hurt` and `is-critical`, so the animations are driven by state through CSS rather than scripted style changes."

---

## 15:10–16:30 — Demo (optional, 30–60 s)

**Show:** terminal + browser.

**Say / Do:**
- Run `npm run tests` → 236 passed in 10 files; `npm run lint` → clean.
- In the browser: start, move, pick up a shard, open fullscreen briefly, show a hazard hit and the journal.
- "I also checked the full playthrough end to end in a browser: collecting all three shards and reaching the Beacon shows the victory overlay, and Play Again resets to the start tile with 6 HP and zero shards."

---

## 16:30–17:40 — Challenges and Overcoming Them

**Say:**
"A few things changed from my Part A design and needed problem solving.

First, in the plan I said the HUD would update a single health bar class, but when I built it I used six pips generated from the player's `maxHealth`, so health is visible per point, plus an `is-critical` class that drives a pulse animation at low health. The tests were updated to check pip count and critical state.

Second, the end-of-game flow was trickier than expected. `checkWinCondition` sets status to `won` and `triggerHazards` sets it to `lost`, so if `endGame` both logged and rendered we got either duplicated outcome messages or rendering twice. I made the action methods only mutate state and return narration, and gave `handleCommand` the single job of logging, calling `endGame` when needed and rendering. `endGame` then uses an `outcomeLogged` flag and ignores attempts to flip a decided outcome. That also makes the tests much clearer.

Third, I had a CSS animation bug on the player marker: the float animation used `translateY`, which overrode the `translate(-50%, -50%)` used to center the marker. I fixed it with a dedicated `player-bob` keyframe that keeps the centering transform.

Fourth, the generated images were several megabytes each, far too heavy for GitHub Pages. I resized and compressed them to 512-pixel tiles and 256-pixel sprites as JPG, bringing the whole art set down to a few hundred kilobytes.

Fifth, testing DOM code without jsdom pushed me to keep the renderer simple and write a small set of hand-made mocks. It was more work up front, but it also forced a cleaner boundary: the renderer only needs a document with `createElement`, elements with `classList`, `dataset` and `textContent`, and the controllers only need `addEventListener` and simple event objects.

Finally, publishing to GitHub Pages required the Actions workflow to run from `main`, and the game uses relative paths throughout so it works both at localhost root and under the `/BTH012_a2/` sub-path."

---

## 17:40–18:30 — Learning and Reflection

**Say:**
"To reflect: the biggest lesson was how much dependency injection and pure logic help testing. The domain classes have no DOM code, so 236 tests run in under a second, and the game can be driven by a fake renderer. Writing the seeded generator first made every generation test deterministic, and it also gives players a fresh map each run.

I was also surprised by how much of the visual state can be handled with CSS classes alone — the hurt shake, the low-health throb and the pulsing Beacon need no JavaScript timers. The trade-off is that the renderer still rebuilds the board on every turn; for a 7 by 7 grid that is perfectly fine and keeps the code simple.

If I did this again, I would probably split `Renderer.renderBoard` into smaller helpers earlier so the tests read even more clearly, and I would add more advanced gameplay such as a small puzzle or a boss hazard at the Beacon, plus sound effects or saved progress in localStorage. Even so, I am happy with the result: a complete, tested, responsive game with a clear separation between models, game flow and UI. Thank you."
