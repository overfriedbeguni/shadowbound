# SHADOWBOUND

A 2D dark fantasy platformer built with Phaser 3. The sun has gone silent; you carry the last
lantern through a dying forest. **This delivery is Stage 1 of the plan: one complete, playable
level of World 1 (Forgotten Forest) with its mini-boss, plus the menus, save system and audio.**
Worlds 2 to 4 are not built (see Limitations).

## Run it

ES modules need a web server (opening `index.html` directly will not work).

```bash
cd SHADOWBOUND
python3 -m http.server 8000      # or: npx serve .
# open http://localhost:8000
```

Phaser 3.90 is vendored in `vendor/phaser.min.js`; there is nothing to install and no network access at runtime.

## Controls

| Key | Action |
|---|---|
| A / D, arrows | Move |
| Space | Jump (hold for full height) |
| J | Sword |
| K | Light bolt (12 energy) |
| Q | Light pulse (35 energy) |
| F | Light shield (20 energy) |
| R (hold) | Light reveal, drains energy while held |
| Shift | Light dash (unlocked in the level, 8 energy) |
| E | Interact (tablets, lever) |
| Esc | Pause |

## What is implemented

- **Light vs Shadow**: an energy bar (with cost ticks) fuels bolt, pulse, shield, reveal and dash.
  Energy regenerates slowly, a sword hit returns a little, Light Fragments raise the maximum, and
  regeneration is halved in dark zones. A darkness layer is cut out by your lantern, shrines and
  glowing plants; the lantern shrinks as energy runs low.
- **Hidden stone**: platforms that only exist while light touches them (hold R, or pulse to reveal
  briefly). One crosses the pit in the dark zone; one leads to a secret treasure at the start.
- **Dark zones**: walkers and wraiths inside them move faster, hit harder and see further until a pulse burns the shadow off.
- **Shades fear no blade**: Flying Wraiths ignore the sword and only take light damage.
- **Movement**: acceleration, coyote time, jump buffering, variable jump height, fast fall, dash with
  invulnerability (and double jump logic, which no pickup unlocks yet).
- **Combat**: windup/active/recover sword with hit stop, knockback, i-frames, enemy state machines,
  telegraphed attacks.
- **Enemies**: Shadow Walker (patrol, chase, windup, strike, recover) and Flying Wraith (hover, telegraph, dive, recover).
- **Boss, the Gloomwarden**: slam (telegraphed landing marker and ground waves), charge (stuns itself on the wall,
  exposing its core), and in phase 2 a shadow-orb volley. It can only be hurt during its stun/recovery windows.
  It has a health bar, a phase change and a dissolve death.
- **Level**: 160 columns, hand-placed from `js/data/levels.js`: tutorial tablets, a broken bridge pit,
  raised ruins, a dark-zone gap, a lever and gate puzzle, the Light Dash unlock, a dash-only gap, then the arena.
  Three checkpoints, 2 Light Fragments plus one from the boss, hearts, energy orbs and coins (20 coins grant a heart container).
- **Save**: LocalStorage, validated on load (corrupt data falls back to a fresh profile). Saves at checkpoints, on ability unlock and on level completion. Continue, New Game with overwrite confirmation, Level Select.
- **UI**: main menu, pause, settings (master/music/effects volume, mute), level select, credits, game over, victory.
- **Art**: all sprites, tiles, backgrounds and the logo are drawn procedurally in code with one palette, a shared
  outline and a fixed light direction. A custom 5x7 pixel font is generated at boot.
- **Audio**: all sound effects, music (menu, forest, boss) and ambience are synthesised with Web Audio. No audio files.

## Testing done

Run in headless Chromium (software rendering) with scripted input and state inspection:
menu navigation, new game, continue, pause/resume, settings persistence, level select, corrupt-save recovery,
sword/bolt/pulse/shield, wraith sword immunity, reveal platforms and their collision, lever and gate,
checkpoint save, dash unlock and dash, tablets, pit respawn, death, retry from checkpoint, the full boss
fight (all attack states observed, killed with real sword hits), the exit beam, level completion and save.
No console errors in these runs.

## Limitations (please read)

- Only **World 1, level 1-1** exists. Worlds 2 to 4, multiple endings, the Dark Knight and Shadow Beast, and
  moving platforms/lava are not implemented. Level Select shows them as sealed.
- **Double jump** and **wall jump**: double jump is coded but nothing unlocks it yet; wall jump is not implemented.
- **Key rebinding** is not implemented; controls are listed in Settings.
- Coins are not spendable; they only grant heart containers.
- The pixel art is code-drawn rather than hand-painted. It is consistent, but a human pixel artist would improve it.
- I could not listen to the audio or judge game feel at a real frame rate (the test browser ran at about 15 to 30 fps),
  so jump arcs, gap widths and difficulty are tuned from the numbers in `js/config/constants.js`, not from play. Expect to adjust them.
- Tested on desktop Chromium only. No touch controls.

## Layout

```
index.html  style.css  vendor/phaser.min.js
js/main.js
js/config/constants.js      all tuning values
js/data/levels.js           hand-authored level data
js/scenes/                  Boot, Menu, LevelSelect, Settings, Credits, Game, UI, Pause, GameOver/Victory
js/entities/                Player, Enemy, ShadowWalker, FlyingWraith, Gloomwarden
js/systems/                 SaveManager, AudioManager, CombatSystem, Effects, TextureFactory
js/art/                     procedural sprite, tile, background and UI drawing
js/ui/                      MenuList, Backdrop
```
