# Infinite Bounce v0.1 — Final report

## Features
Playable chamber with real physics; 8 ball tiers + free merge UI; 11 pad slots with per-pad levels and inspection; 5 repeatable upgrades with bulk buy; critical hits; offline earnings (4 h, 50 %); stats (run vs lifetime); settings; versioned saves with export/import/backup/reset; PWA; mobile-first UI.

## Architecture
`core` (config, economy, actions, state, save, offline, rate, format) is pure TypeScript with no DOM; `physics` (Matter.js world + geometry) is DOM-free and runs headlessly; `render` (Canvas 2D) and `ui` (DOM) sit on top; `game.ts` wires them; `sim` reuses `core` + measured physics data for the economy simulator.

## Economy config
See GAME_DESIGN.md §4 and `src/core/config.ts`.

## Test results
* `npm run typecheck` — pass
* `npm test` — 7 files, 91 tests, pass (economy, actions/merge invariants incl. 5,000-step random play, saves, offline, physics stability at 20/35/50 balls, tunnelling, income-per-impact, no-resting-income, simulator)
* `npm run build` — pass (≈ 129 KB JS / 42 KB gzip, 7.8 KB CSS)
* Headless Chrome smoke test (`scripts/browser-check.ts`) at 390×844 @2x: 0 console errors, no page scroll on Machine screen, min touch target 52 px. Screenshots in `docs/screenshots/`.

## Performance results
* Headless physics (server CPU): 50 balls ≈ 3.9 ms CPU per simulated second; 0 escapes, 0 ball >1050 px/s, ≤ 1.2 % of ball-time near-stationary (6 pads).
* Headless Chrome (software rendering, desktop-class CPU): 60 fps at 20, 35 and 50 balls.
* 75/100/150 balls: `docs/bench-output.txt`. 100 balls is fine with 11 pads, piles up with 6.
* **Not verified on any physical phone.**

## Known issues / limitations
* Mid-game pacing is faster than the brief's targets and merge-first is far stronger than buy-only (GAME_DESIGN §4, §7).
* Offline rate is an EMA, so buying a big upgrade right before leaving is under-credited until the average catches up.
* Two tabs open at once can overwrite each other's saves (no cross-tab lock).
* Hit-rate beyond 50 balls in the simulator is extrapolated.
* Service worker uses a fixed cache name; bump it in `public/sw.js` if the shell file list changes.
* The GitHub repo could not be created from this environment (GitHub token invalid) — see delivery note.

## Next steps
Playtest on real phones (frame rate, battery, touch); settle merge-vs-many-balls balance and the prestige gate; then implement Cores/prestige, skill tree, boosts per GAME_DESIGN §8.
