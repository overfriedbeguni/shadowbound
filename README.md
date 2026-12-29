# SHADOWBOUND (PC version)

A 2D dark fantasy platformer built with Phaser 3. The sun has gone silent; you carry the last lantern
through a dying world.

**Playable now:** World 1 (Forgotten Forest, level 1-1 with the Gloomwarden) and World 2
(The Burning Depths, level 2-1 "The Ember Mines" with the Furnace King). Worlds 3 and 4 are not built yet.

## Run it

ES modules need a web server (opening `index.html` directly will not work).

```bash
cd SHADOWBOUND
python3 -m http.server 8000      # or: npx serve .
# open http://localhost:8000
```

Phaser 3.90 is vendored in `vendor/phaser.min.js`; nothing to install, no network needed at runtime.

## Controls (all rebindable)

Open **Settings > Customise Controls** (also from the pause menu). Every action has two slots and each slot
accepts **any key or any mouse button**. Enter or click a slot to rebind it, Backspace clears it, and a binding that is
already used elsewhere is moved to the new action. Bindings are saved in your browser.

| Action | Default keys | Default mouse |
|---|---|---|
| Move | A / D, arrows | |
| Jump | Space, Up | |
| Sword | J | Left click |
| Light bolt (12 energy) | K | Right click |
| Light pulse (35) | Q | |
| Light shield (20) | F | |
| Reveal (hold) | R | |
| Light dash (8) | Left Shift | |
| Interact | E | |
| Pause | Esc | |

Mouse combat: a left-click sword swing turns you toward the cursor, and a **right-click light bolt is aimed at the
cursor** (a crosshair follows the mouse). Bolts fired from the keyboard still fly straight ahead.
Esc always pauses, whatever you bind.

## World 2: The Burning Depths

- **Look:** basalt tiles with glowing cracks, animated lava with a glow and rising sparks, a cavern with mining scaffolds,
  gears and rail trestles in the background, lit braziers, hanging stalactites, ember smoke.
- **Lava:** touching it costs 3 half-hearts and sends you back to the last safe ground. Dashing over it is safe.
- **Moving platforms:** carry you; crumbling platforms fall shortly after you land and return later.
- **Fire vents:** fixed timing with a glowing warning before each blast.
- **Timed bridge:** a lever wakes a hidden bridge for 7 seconds with a countdown bar.
- **New enemies:** *Ember Knight* (its shield blocks sword and bolt from the front; pierce it with a pulse, strike from behind, or punish its swing)
  and *Molten Brute* (slow, rears up, then a quake plus two lava waves; hit it while it recovers).
- **Ember Wing relic:** unlocks double jump, needed for the vertical shaft.
- **Boss, the Furnace King:** eruption (fire columns under marked spots), sweep (telegraphed arm plus a lava wave), and molten boulders
  that leave burning patches. It is only vulnerable while recovering from eruption or sweep; at half health it enrages with more columns and boulders.
- **Progression:** clearing 1-1 unlocks World 2. After 2-1 the victory screen offers Level Select and the Main Menu.

## World 1 features (unchanged)

Light energy and Light vs Shadow (reveal hidden stone, dark zones that empower enemies), Shadow Walker and Flying Wraith,
the Gloomwarden boss, lever and gate puzzle, Light Dash unlock, checkpoints, LocalStorage saves, pause/settings/level select,
procedural pixel art, and Web Audio music and effects (new depths music, furnace boss music, lava and vent sounds).

## Testing done

Scripted headless-Chromium tests for: rebinding by keyboard and mouse (including conflict moves and persistence), mouse sword facing and aimed bolts,
keyboard bolts, pause and resume, lava damage and respawn, moving-platform carrying, crumbling platforms, fire-vent damage, Ember Knight blocking
(front sword blocked, rear sword and pulse land), the timed lever bridge, the Ember Wing unlock and double jump, the Furnace King fight
(all attack states observed, killed with real sword hits), the exit beam, level completion, World 2 unlock and the Next Level button, and a World 1
regression (boss, completion, save). No console errors in these runs.

## Limitations

- World 2 has **one level**. Worlds 3 and 4, multiple endings and wall jump are not built.
- Difficulty, timing windows, gap widths and jump reach were tuned from the numbers, not from long play sessions at full frame rate
  (the test browser ran at about 15 to 30 fps). Expect to adjust them. Constants live in `js/config/constants.js` and `js/data/levels.js`.
- Audio could not be listened to in the test environment.
- Gamepad support is not included. Menus are not rebindable (arrows/W S, Enter, Esc).
- The art is code-drawn: consistent, but a human pixel artist would improve it.

## Layout

```
index.html  style.css  vendor/phaser.min.js
js/config/constants.js      tuning and default bindings
js/data/levels.js, themes.js
js/scenes/                  Boot, Menu, LevelSelect, Settings, Controls, Credits, Game, UI, Pause, GameOver/Victory
js/entities/                Player, Enemy, ShadowWalker, FlyingWraith, EmberKnight, MoltenBrute, FireVent, Gloomwarden, FurnaceKing
js/systems/                 InputManager, SaveManager, AudioManager, CombatSystem, Effects, TextureFactory
js/art/                     procedural art: characters, world, depths, ui
js/ui/                      MenuList, Backdrop, BackButton
```
