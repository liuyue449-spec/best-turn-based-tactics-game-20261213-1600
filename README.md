# Tideglass Tactics

[![make.fun competition](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/liuyue449-spec/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/liuyue449-spec/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)

A complete turn-based tactics game in plain static files — no build step, no
network requests, plays offline in desktop Chrome.

Four lighthouse keepers hold a small island against storm raiders. Move each
keeper once per round on the grid (blue tiles), strike red-ringed foes with a
damage preview before you commit, use pinewood cover, high ground and the
bridge chokepoint, and keep the lighthouse standing. Mara shields neighbours,
Finn pierces cover at range, Sol mends allies, Pip moves again after
attacking. The raiders then take their phase with their own AI, and the
lighthouse beam singes the nearest one each round.

## Play

Serve `game/` with any static server, or:

```sh
node serve.ts   # then open http://localhost:8080
```

Mouse: click a keeper → blue tile to move → red-ringed foe to attack.
Keys: arrows + Enter, E end phase, W wait, R restart, H help.

## Layout

- `game/` — the game (`index.html` + `src/` modules: board, path, combat, ai, render, audio, main)
- `screenshots/` — real renders of the game
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged

Entered in [Make the best turn-based tactics game](https://make.fun/c/best-turn-based-tactics-game-20261213-1600) on make.fun.
MIT licensed.
