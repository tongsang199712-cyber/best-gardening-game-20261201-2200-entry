# best-gardening-game-20261201-2200-entry

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/tongsang199712-cyber/best-gardening-game-20261201-2200-entry/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/tongsang199712-cyber/best-gardening-game-20261201-2200-entry/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Sunpatch Garden** — an original gardening game that plays offline in a
desktop browser. Twelve beds, three seasons of six days, and one watering
can. Plant five crops that each pay off on their own schedule — radishes in
two days, pumpkins in six — keep the soil wet (dry beds stop growing, rain
waters everything for free), harvest into the basket, and sell at the day's
prices: every crop sells for **double in its own season**, so what you plant
in spring is a real decision about summer and autumn. Tomatoes fruit twice.
The year ends with a garden rank (S–D) against a 320-coin goal.

Everything on screen — the beds with crops at four stages of growth, the
watering can in hand at the cursor, the seed pouch and harvest basket, the
18-day season calendar with its weather forecast — is drawn by the game's
own code, with synthesized WebAudio sound effects and no network request.

**Play it:** https://tongsang199712-cyber.github.io/best-gardening-game-20261201-2200-entry/game/?v=1

## Run it

```sh
node serve.ts   # then open http://localhost:8080 in a desktop browser
```

## Controls

| Input | Action |
|---|---|
| Mouse | Click a tool, a seed card, then a bed to use it |
| `1` / `2` / `3` | Watering can / seed bag / harvest basket |
| `Space` or `Enter` | End the day (or start / restart) |
| BUY on a seed card | Stock one more seed of that crop |
| Sell all | Sell the whole basket at today's prices |

## Layout

- `main.ts` — the hand-in program (Node 22): copies `game/` and
  `screenshots/` to the output and writes `dossier.json` with the vendored
  library in `vendor/makefun-game.ts` (the kit's copy, unchanged).
- `game/` — the playable game, static files only:
  - `src/config.js` — crops, seasons, layout, palette
  - `src/garden.js` — state and rules: planting, watering, growth, the day
  - `src/weather.js` — the year's forecast, rolled once from the seed
  - `src/plants.js` — how every crop looks at every growth stage
  - `src/render.js` — calendar, panels, beds, cursor tools, screens
  - `src/input.js` — mouse and keyboard, resolved against the renderer's hits
  - `src/sound.js` — synthesized WebAudio effects
  - `src/shots.js` — the staged scenes behind `?shot=start|play|rain|end`
  - `src/main.js` — boot and the fixed-step loop
- `screenshots/` — four real renders of the game (title, a summer morning,
  autumn rain, the year-end summary), taken by `selftest.mjs`, which also
  plays the whole loop end to end in headless Chromium (25 checks).
