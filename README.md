# SHOVE THE SHELTER — cover you can push, but pushing it away leaves you exposed

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/wuyuzun1212-ui/tactics-entry/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/wuyuzun1212-ui/tactics-entry/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Cover you can push — but pushing it away leaves you exposed.**

A turn-based tactics game in a sun-bleached ceramic courtyard. Your four
defenders hold the tiles against raiders, and the only real cover is a row of
chunky stone blocks. A block between you and a crossbow stops the bolt dead.
But blocks can be **shoved**: slide one into a raider and it crushes and pins
him — yet the lane it was guarding is now open, and the crossbow's telegraphed
shot lands on whoever was sheltering behind it. Every turn is that one
question: **shove, shelter, or strike?**

Enemy intent is always visible and always honest. Arrows show who each raider
will hit next and for how much; `COVER BLOCKS SHOT` means a stone is doing its
job. Hover a glowing block and the forecast prices the whole tradeoff before
you commit: crush damage, pin, and exactly who gets exposed.

## How to play

- **3 courtyards** (Courtyard of First Tiles → The Teal Channels → Kiln Roof),
  unlocked in order, each settled with turns vs par, defenders standing, and
  1–3 stars. Clear the courtyard to win; lose every defender and it falls.
- **4 defenders**, each with a distinct move/range/ability:
  - **Mara the Mason** — shoves blocks up to 3 tiles, crush 4 + pin.
  - **Sela the Tilethrower** — range 3, +2 damage against pinned raiders.
  - **Pip the Courier** — move 5, and may move 2 more after acting.
  - **Odo the Warden** — spear for 4; adjacent allies take −1 damage (guard).
- **4 raider kinds**: Raider (melee), Crossbow (range 4, hits for 4, stopped
  by cover), Skirmisher (fast javelins, range 2), Brute (hits for 5,
  unpinnable — crushed blocks only bruise him for half).
- Each defender may **move once and act once** per turn, in any order: attack,
  shove an adjacent block, or wait. Shoving into a raider crushes and pins him
  (he cannot move next turn); shoving into a wall, water channel, or another
  block stops the stone. **Undo** takes back a move any time before acting.
- Turn order is shown on the rail; the forecast box always names who is in
  most danger when you end the turn.

## Controls

- **Mouse:** click a defender to select; teal tiles are moves, red brackets
  are attacks, a glowing block can be shoved. Hover anything to preview its
  forecast. Clicking the selected defender makes her wait.
- **Keyboard:** arrows/WASD move the cursor, Enter confirms, Tab cycles
  defenders, Space waits, E ends the turn, U undoes a move, R restarts,
  1–3 switch courtyard.

## Architecture

Single-page game, no build step, no assets, no network. Open
`game/index.html` in a desktop browser and it plays offline. All art is
Canvas-drawn (ceramic tiles, teal water channels, terracotta roof-walls,
big-faced figures with hats and weapons) and all sound is synthesized with
WebAudio.

Source is split into one-job modules under `game/src/`:

| File | Job |
| --- | --- |
| `data.js` | Unit tables (4 defenders, 4 raider kinds), 3 hand-designed courtyards |
| `state.js` | Game state, courtyard setup, save (unlocks/stars), floats/particles |
| `rules.js` | BFS movement, supercover line-of-sight, shove simulation, damage, enemy-intent simulation, exposure forecast |
| `audio.js` | Synthesized WebAudio sound effects |
| `ai.js` | Enemy phase execution (recomputes the telegraphed plan), damage, win/lose settlement |
| `render.js` | Board, tiles, water, roofs, stone blocks, figures, intent arrows, previews |
| `ui.js` | Title bar, turn-order rail, unit card, forecast box, buttons, settlement panel |
| `input.js` | Mouse/keyboard, selection, move/attack/shove/wait, undo, hover preview |
| `boot.js` | Main loop, animation easing, headless-verification handle |

The intent arrows are not decoration: `rules.js` simulates the entire enemy
phase on clones to draw them, and `ai.js` executes by recomputing the same
deterministic plan per raider — so if you change nothing, exactly what the
arrows promised happens.

## Entry packaging

`main.ts` (Node 22+, standard library only) copies `game/` and
`screenshots/` to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes the dossier
via `vendor/makefun-game.ts`. Screenshots are real, unedited renders of the
game captured headlessly during one continuous playthrough of courtyard 1.
