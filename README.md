# Infinite Bounce

A mobile-first, physics-based incremental idle game. Balls bounce around an industrial chamber; every time one strikes an active bounce pad you earn cash. Reinvest in more balls, more pads, higher-tier balls, pad levels and upgrades. **No ads, no microtransactions, no accounts, no backend.**

Status: **v0.4.1** — nine chambers, 25 ball tiers, Rebirth/Core skill tree, tier-based merge prices, Auto Merge, bulk purchasing, four active abilities and the Core Drop Rebirth bonus. Design in [GAME_DESIGN.md](GAME_DESIGN.md), changes in [CHANGELOG.md](CHANGELOG.md), full v0.2.3 + v0.3 report in [docs/REPORT.md](docs/REPORT.md), latest reports [docs/REPORT-v0.4.0.md](docs/REPORT-v0.4.0.md) and [docs/REPORT-core-drop.md](docs/REPORT-core-drop.md).

## Stack

TypeScript · Vite · Matter.js (physics) · Canvas 2D (rendering) · vanilla DOM UI · hand-written PWA (manifest + service worker) · localStorage saves · Vitest.

## Quick start

```bash
npm install
npm run dev          # http://localhost:5173 (open on a phone via your LAN IP to test touch)
npm test             # 411 automated tests
npm run typecheck    # tsc --noEmit
npm run build        # type-check + production build into dist/
npm run preview      # serve dist/ locally (service worker only registers in production builds)
```

Dev/analysis tools:

| Command | What it does |
|---|---|
| `npm run sim [-- --minutes 120]` | Headless **economy simulator**: runs 6 purchasing strategies against the measured physics hit-rate model and prints pacing milestones and income curves. |
| `npm run compare [-- --base 50 --growth 8]` | Compares the free-merge (v0.1) economy against the current merge-cost config at 5/15/30/60 min for five strategies. |
| `npm run measure [-- --seconds 150]` | Runs the **real physics headlessly** for a grid of ball/pad counts and regenerates `src/core/measured.ts` (hit rates the simulator relies on). Re-run after changing physics or geometry. |
| `npm run bench` | Physics CPU cost + stability at 20…150 balls (headless). |
| `npm run icons` | Regenerates PNG icons in `public/icons/` (pure Node, no deps). |
| `npm run build && npx tsx scripts/layout-check.ts [--shots]` | Header-visibility / layout checks in headless Chrome across 7 portrait viewports, with and without simulated notch safe areas. Exits non-zero on failure. |
| `npx tsx scripts/browser-check.ts` | Puppeteer smoke test in headless Chrome against `npm run preview` (needs `puppeteer-core`, already a devDependency, and a Chrome at `$CHROME_PATH` or `/usr/bin/google-chrome`). |

## v0.2 commands
* `npm run prestige-sim [-- --quick]` — multi-prestige campaign simulator: configurations A–D, buyer / skill / Rebirth policies, threshold-growth sweep (writes `docs/prestige-sim.md/.json`; ~15 min).
* `npm run casual-sim [-- --days 180]` — daily-session (15 / 30 / 60 / 120 min per day) simulation with real offline rules (writes `docs/casual-sim.md`).
* `npx tsx scripts/physics-compare.ts '{"padKick":300,"maxSpeed":800}' [pads] [seconds]` — physics candidate comparison across 1–100 balls.
* `npx tsx scripts/coredrop-bench.ts [--quick]` — Core Drop physics + economy benchmark (writes `docs/coredrop-bench.md/.json`). `scripts/coredrop-tune.ts` is the board search tool.
* `npm run build && npx tsx scripts/coredrop-check.ts [--shots]` — Core Drop browser flows and layout (headless Chromium).
* `npm run build && npm run check:v02` — browser flows for the Skill Tree, Rebirth and migration (headless Chrome).

## v0.3 commands
* `npm run measure` — measures every chamber's hit-rate table with the real physics (regenerates `src/core/measured.ts` and `docs/physics-measurements.txt`).
* `npm run chamber-report` — writes `docs/chambers.md`.
* v0.3.1 analyses (each writes into `docs/`): `npx tsx scripts/rebound-experiment.ts`, `rebound-select.ts`, `merge-benchmark.ts`, `merge-pricing.ts`, `bounce-replacement.ts`, `targets.ts`; browser check `npm run build && npx tsx scripts/v031-check.ts`.
* v0.3.2: `npx tsx scripts/gravity-bench.ts` (regenerates `src/core/measured-gravity.ts`), `gravity-compat.ts`, `v032-sim.ts --part fresh|prices|access|campaigns|casual`, browser check `npm run build && npx tsx scripts/v032-check.ts`.
* v0.3.3: `npx tsx scripts/v033-sim.ts --part prices|playtest|grid|fresh|extended|inventories|campaigns` (writes `docs/v033-*.md`; merge price candidates live in `src/sim/mergecurves.ts`), browser check `npm run build && npx tsx scripts/v033-check.ts [--shots]`. Merge prices are configured in `CONFIG.merge.stages`.
* `npm run build && npx tsx scripts/v030-check.ts` — chamber picker, collection, Starting Tier and large-number browser flows (headless Chrome; set `CHROME_PATH`).

## v0.4 commands
* `npx tsx scripts/surge-bench.ts` — Gravity Surge physics benchmark (regenerates `src/core/measured-surge.ts`, writes `docs/surge-bench.md`).
* `npx tsx scripts/v040-sim.ts --part growth|extended|campaigns|abilities|casual|offline` — v0.4.0 studies (ball growth rates, campaigns with and without abilities / Auto Merge, ability usage policies, casual 30/90/365 days, headless offline-rate protection); each writes `docs/v040-<part>.md/.json`.
* `npm run build && npx tsx scripts/v040-check.ts` — headless-browser checks for the ability strip, bulk buttons, Auto Merge, the tree and a 100-ball performance run (writes `docs/v040-browser.md`, screenshots in `docs/screenshots/v040-*.png`).

## Deploying to Cloudflare Pages

**Git integration (recommended)** — Workers & Pages → Create → Pages → Connect to Git → choose the repo:

| Setting | Value |
|---|---|
| Framework preset | Vite (or None) |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | *(blank)* |
| Production branch | `main` |
| Environment variable | `NODE_VERSION` = `22` |

The build uses relative asset paths (`base: './'`), so it works on `*.pages.dev` and custom domains with no changes. `public/_headers` sets sensible cache headers (immutable hashed assets; `no-cache` for `index.html`, `sw.js`, and the manifest so updates roll out promptly).

**Direct upload** (no Git):

```bash
npm run build
npx wrangler pages deploy dist --project-name infinite-bounce
```

After deploying, open the site on a phone and use *Add to Home Screen* to install the PWA.

## Project layout

```
src/
  core/        config.ts (ALL balance), economy.ts, actions.ts, state.ts, save.ts, offline.ts,
               rate.ts, format.ts, measured.ts (generated)
  physics/     chambers.ts (nine chamber definitions), geometry.ts (Funnel aliases), world.ts (Matter.js), rng.ts
  render/      renderer.ts (Canvas 2D)
  ui/          ui.ts, styles.css
  sim/         simulator.ts, hitmodel.ts, measure.ts   (headless economy tooling)
  game.ts      wires state + physics + renderer, frame loop, autosave, offline claim
  main.ts      bootstrap, service worker, lifecycle events
scripts/       measure, sim, bench, icons, browser-check (+ dev tuning helpers)
tests/         vitest suites
public/        manifest, service worker, icons, _headers
```

## Controls

* **Add Ball / Add Pad / Merge / Upgrade Pad** buttons along the bottom of the Machine screen.
* **Tap a pad (or an empty slot)** in the chamber to inspect it: level, multiplier, next multiplier, upgrade cost.
* **Merge** is one tap: it merges the highest-tier matching pair you can afford (cost shown on the button, e.g. `Merge T3→T4 · $3.2K`). It is disabled with the cheapest cost shown when you can't afford any pair, and says `need 2 alike` when no pair exists. One press = exactly one merge.
* **Upgrades** tab: repeatable upgrades with ×1 / ×10 / ×100 / Max purchasing.
* **Settings**: effects toggles, FPS overlay, save export/import, and a confirmed full reset.

See [CHANGELOG.md](CHANGELOG.md) for release notes and [GAME_DESIGN.md](GAME_DESIGN.md) for design decisions, economy tables, measured results, and the roadmap.
