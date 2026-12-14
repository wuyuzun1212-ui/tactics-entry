# SHOVE THE SHELTER — Is One Turn Worth 4 HP? 6 courtyards, 4 defenders, 5 raider kinds, crush & pin, 2 medals

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/wuyuzun1212-ui/tactics-entry/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/wuyuzun1212-ui/tactics-entry/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Is one turn worth 4 HP?** Push the cover to Pip and both are out in 3 turns — Mara pays 4 HP. Hold, and both are out in 4, untouched. Two challenge medals judge the choice: **Speed Medal** (both out in ≤3 turns) and **Perfect Rescue** (both out, nobody damaged).

A turn-based tactics game in a sun-bleached ceramic courtyard. The first
courtyard is a single question, not a skirmish: Mara stands in the green
shadow of the only stone block, Pip (4 HP, hurt ankle — move 3 here, no
swift step; one bolt downs him) has to cross the red bolt lanes to the gold
gate, and the bolt-sentry is out of reach. Shove the block east — the water
channel stops it where Pip needs the shadow — and both are out in 3 turns,
but Mara takes the bolt (−4). Hold, and the pair hop shadow to shadow down
the south side: both out in 4, nobody hit. Red tiles are bolt lanes, green tiles are cover
shadow, and the shove preview paints the flip before you commit: a cyan
dashed route from the rescued teammate's feet to the first newly-shadowed
tile they can reach, who gets exposed, and exactly what it costs.

After the rescue, hold-the-courtyard battles open up — and after those,
three mirrored **Remix** courtyards run the same shelter the other way:
**6 courtyards, 4 defenders, 5 raider kinds, crush & pin, 2 medals**,
and every block is load-bearing. A block between you and
a crossbow stops the bolt dead — but blocks can be **shoved**: slide one
into a raider and it crushes and pins him, yet the lane it was guarding is
now open. Enemy intent is always visible and always honest; arrows show who
each raider will hit next and for how much, and hovering a glowing block
prices the whole tradeoff before you commit.

## How to play

- **6 courtyards** (One Block, Two People → The Teal Channels → Kiln Roof,
  then the same three mirrored as Remix 4–6), unlocked in order. The first is a rescue: get both Mara and Pip through
  the gold gate (anybody down loses). Winning it settles with a **PUSH vs
  HOLD comparison** — the same cropped board twice, both routes solved live
  from the real rules (push: both out in 3, Mara −4 HP; hold: both out in
  4, no damage), with the route you actually took marked. The other two
  courtyards are cleared by defeating every raider and settled with turns
  vs par and 1–3 stars.
- **4 defenders**, each with a distinct move/range/ability:
  - **Mara the Mason** — shoves blocks up to 3 tiles, crush 4 + pin.
  - **Sela the Tilethrower** — range 3, +2 damage against pinned raiders.
  - **Pip the Courier** — move 5, and may move 2 more after acting
    (courtyard 1 only: hurt ankle, move 3, no swift step).
  - **Odo the Warden** — spear for 4; adjacent allies take −1 damage (guard).
- **5 raider kinds**: Bolt-Sentry (never moves, range 7 — its red lanes and
  green cover-shadow are painted on the board), Raider (melee), Crossbow
  (range 4, hits for 3, stopped by cover), Skirmisher (fast javelins,
  range 2), Brute (hits for 5, unpinnable — crushed blocks only bruise him
  for half).
- Each defender may **move once and act once** per turn, in any order: attack,
  shove an adjacent block, or wait. Shoving into a raider crushes and pins him
  (he cannot move next turn); shoving into a wall, water channel, or another
  block stops the stone. **Undo** takes back a move any time before acting.
- Turn order is shown on the rail; the forecast box always names who is in
  most danger when you end the turn.

## Controls

- **Mouse:** click a defender to select; gold dots are moves, red tiles are
  bolt lanes, green tiles are cover shadow, red brackets are attacks, a
  glowing block can be shoved. Hover anything to preview its forecast.
  Clicking the selected defender makes her wait.
- **Keyboard:** arrows/WASD move the cursor, Enter confirms, Tab cycles
  defenders, Space waits, E ends the turn, U undoes a move, R restarts,
  1–6 switch courtyard.

## Architecture

Single-page game, no build step, no assets, no network. Open
`game/index.html` in a desktop browser and it plays offline. All art is
Canvas-drawn (ceramic tiles, teal water channels, terracotta roof-walls,
big-faced figures with hats and weapons) and all sound is synthesized with
WebAudio.

Source is split into one-job modules under `game/src/`:

| File | Job |
| --- | --- |
| `data.js` | Unit tables (4 defenders, 5 raider kinds), 3 hand-designed courtyards + 3 mirrored Remix courtyards |
| `state.js` | Game state, courtyard setup, save (unlocks/stars), floats/particles |
| `rules.js` | BFS movement, supercover line-of-sight, shove simulation, damage, enemy-intent simulation, bolt-lane/cover-shadow zones, exposure forecast |
| `audio.js` | Synthesized WebAudio sound effects |
| `ai.js` | Enemy phase execution (recomputes the telegraphed plan), damage, win/lose settlement |
| `render.js` | Board, tiles, water, roofs, stone blocks, figures, intent arrows, previews, settlement strike line (the bolt drawn to the body it found, HP arithmetic overhead) |
| `ui.js` | Title bar, turn-order rail, unit card, forecast box, buttons, settlement panel |
| `compare.js` | Courtyard-1 PUSH vs HOLD settlement: A* route solver over the real rules + same-crop comparison boards |
| `input.js` | Mouse/keyboard, selection, move/attack/shove/wait, undo, hover preview |
| `boot.js` | Main loop, animation easing, headless-verification handle |

The intent arrows are not decoration: `rules.js` simulates the entire enemy
phase on clones to draw them, and `ai.js` executes by recomputing the same
deterministic plan per raider — so if you change nothing, exactly what the
arrows promised happens.

## Entry packaging

`main.ts` (Node 22+, standard library only) copies `game/` and
`screenshots/` to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes the dossier
via `vendor/makefun-game.ts`. Screenshots are real renders of the game captured headlessly, in order:
preview the tradeoff (courtyard 1) → crush + Sela's pinned-prey chain
(courtyard 2, full frame) → Remix shove preview (courtyard 5) → both out
(the PUSH vs HOLD comparison settlement, Mara −4 HP).
