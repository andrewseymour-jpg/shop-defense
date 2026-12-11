# Shop Defense: notes for working on the code

A cartoon tower-defense game for grades 7 to 12 shop classes. Students mill and assemble wood defenses in a timed build phase, then raiders attack the fort.

- Plain JavaScript, no build step, no dependencies. Every file adds to the global `window.SD` namespace and is loaded in order by `index.html`.
- When you change a file, bump its `?v=` number in `index.html` so school browsers don't use a stale copy.
- Players have a wide range of reading levels: keep in-game text short and plain. No emoji in the UI. Imperial units.
- Fun first, sneaky learning. Students may take "the hard way" (skip steps, wrong order): allow it, and let quality show the result.
- Art is drawn in code (no image files), outlined cartoon style: two-tone faces and a dark outline (`SD.Iso.OL`). Draw objects once into cached sprites (`SD.Iso.sprite`) and copy them each frame.
- The canvas is 960 x 540 and scaled by CSS. Isometric tiles: x runs down-right, y down-left. `SD.Iso.toScreen(x, y, z)`.
- Files: `iso.js` (projection, boxes, sprites), `art.js` (station, fort and character art), `fx.js` (particles, floating words, sounds), `closeup.js` (blueprint cards shown when a defense fails), `board.js` (wood, boards and quality, fasteners, tool store, round settings), `ui.js` (fastener bin, round summary, tool store), `game.js` (shop, fort, HUD, loop).
- Stations are `ST` in `game.js`. What sits at a station comes from `tool(k)`: `kind` is `hand` (you stand there), `held` (power tool you hold), `fed` (table saw: you feed it with a push stick) or `machine` (runs by itself). Power tools need glasses; loud ones ear muffs. A station with `own` only appears once that upgrade is bought.
- Store items are `SD.UPGRADES` in `board.js`: `sec` (shelf), `round` (in stock from), `need` (buy first), `skill: [step, n, words]` for automation, which unlocks after the student has done that step themselves (`G.mastery`).
- Board quality: `Board.evaluate()` in `board.js`. A defense's strength is the average of its boards, capped at the weakest + 20. Each fault has words in `SD.FAULTS` and a problem/fix drawing in `closeup.js`.
- Dust: each station has `dust` (0 to 1.2). Hand tools make a little, machines more. `collected(k)` says where it goes (shop vac, collector bin). A machine at 1 clogs; planing with dust at 0.5 presses chips into the board.
- Saves: `localStorage` key `sd_save_v1` (round, coins, upgrades, seen close-ups, best, mastery). Give new fields a default in `load()` so old saves still load.
- Test with Playwright: `SD.Game` has test hooks (`state`, `teleport`, `bump`, `own`, `carry`, `setRound`, `guide`). Start a new game, play a round, check the console for errors and look at screenshots.
- Plan: stage 1 the full shop (done), stage 2 the siege (all defenses, enemy types, five scenarios, endless), stage 3 the hook (streaks, daily challenge, badges, tool book), stage 4 two players on one Chromebook, stage 5 online (Supabase saves, class leaderboard, teacher view, networked co-op). The design doc is a Claude Doc: "Woodshop defense game: design doc".
