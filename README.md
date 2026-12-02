# makefun-gardening-game-verdania

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Mochiku444/makefun-gardening-game-verdania/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Mochiku444/makefun-gardening-game-verdania/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Verdania — The Seasonkeeper's Garden.** A complete, original four-season
gardening game that plays offline in a desktop browser from its own files.
Keep 24 beds through spring, summer, autumn and winter: buy seeds, plant,
water with the can in your gardener's hand, sleep so watered crops grow
overnight while the soil slowly dries, harvest at maturity, and sell from
your basket — in-season crops pay a 50% bonus, so what you plant now is a
real choice against what the season rewards. Six crops on different
schedules (2-day Cloud Turnips to the 6-day Sugar Pumpkin and the
winter-only Frostberry), a seed shop and harvest inventory always on
screen, the season's calendar always on screen, garden goals, levels that
unlock new seeds, rain and snow that water the beds for free, and a pastel
sage-and-blush garden drawn entirely in code. Keyboard and mouse (WASD /
arrows + Enter, tools on 1–4, Q/E seeds, N sleep, M mute), synthesized
Web Audio sound, Low/Medium/High graphics presets in the lobby, and
progress saved in the browser.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — or serve `game/` with any static file
server and open `game/index.html`. To hand the entry in as the grader
does: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Layout

- `main.ts` — the entrypoint: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` with the vendored library.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `game/` — the playable game (static, offline, no build step):
  `src/crops.js` the crop catalogue, `src/seasons.js` the calendar and
  weather, `src/garden.js` beds/soil/economy/goals, `src/render.js` the
  beds, crops and gardener, `src/ui.js` shop, inventory, calendar and
  tool panels, `src/audio.js` synthesized sound, `src/input.js`,
  `src/shots.js` the deterministic screenshot scenes, `src/main.js` the
  loop and screens.
- `screenshots/` — real renders of the game (cover first).

---

Entered on [make.fun](https://make.fun/?ref=mfynr895&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards
