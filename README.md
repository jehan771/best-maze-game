# Lanterndeep

[![make.fun competition](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/jehan771/best-maze-game/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/jehan771/best-maze-game/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

A maze game about a lantern keeper hunting a glowing gate. Every level is
a fresh seeded maze: corridors you have walked turn warm parchment, the
rest stays cold in fog, and the side minimap fills in exactly where your
lantern has been — while the golden EXIT gate is always marked, worth
hunting for. The run is timed against par and every move is counted.

## How it plays

- **Walk** with WASD or the arrow keys (held keys keep walking), or
  **click a corridor** and the keeper paths there.
- **Level 1** is a plain maze with gems hiding in dead ends (+150 each).
- **Level 2** adds a **brass key** and a **locked door** on the short
  route to the gate, plus spike traps.
- **Level 3** adds **moon portals** that fold the route in on itself and
  **wall-bombs** (SPACE, facing a wall) that blast a one-use shortcut.
- **Levels 4–5** grow the maze and stack more traps: a wrong turn costs
  score (-300) and five seconds on the clock, so shortcuts are a gamble.
- Finishing under par earns up to three stars; score banks across levels.

All art is drawn in canvas code and every sound is generated with
WebAudio — no image, font or audio files, and the game makes no network
requests. Open `game/index.html` in desktop Chrome and play.

## Layout

- `game/` — the static game (`index.html`, `style.css`, `src/` modules,
  one job each: maze generation, levels, pathfinding, state/rules,
  rendering, HUD/minimap, input, sound, particles, autopilot).
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to
  the output directory and writes `dossier.json` with `buildDossier`
  from `vendor/makefun-game.ts`.
- `screenshots/` — real renders of the game, cover first.
