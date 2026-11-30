# Changelog

## 0.2.1 — Economy rebalance and cumulative merge costs

### Merging
* **Merge price now depends on merges completed this run, not on tier:** `ceil(250 × 1.35^runMergeCount × (1 − Merge Discount))`. Merging two Tier 1 balls costs the same as two Tier 5 balls at the same point in a run. Failed merges never advance the counter; Rebirth resets it; lifetime merge stats are kept; the permanent Merge Discount applies.
* One-tap Merge still merges the highest-tier pair (no lower-tier fallback needed); button shows selected tier, resulting tier, cost and affordability. Stats screen shows the next merge cost.
* Save version 2 → 3: adds `runMergeCount`, migrated from `run.merges` (0 if missing). Nothing is charged retroactively.

### Economy (`docs/ECONOMY.md`)
* Ball, pad, pad-level and regular-upgrade prices raised and scaled steeper; tier ×3 and pad level ×2 unchanged. First Rebirth threshold $50B → $7.5M. Fresh-save first Rebirth ≈ 1h45m; 25-min earnings ≈ $26K instead of $704M.

### Physics / pads
* Slower, more gravity-driven motion: pad kick 450 → 320, max speed 1050 → 850.
* Ceiling pads (slots 8–9) moved to the mid side walls; purchased pad levels are preserved. Hit-rate table re-measured.

### Fixes / tooling
* Stats: lifetime totals can never be below current-run totals (healed on load; all earning paths verified to record both).
* New `scripts/economy-report.ts`, rewritten `scripts/search.ts`, simulator now merges as a purchase category and samples richer checkpoints.
* Cache name `infinite-bounce-v0.2.1`.

## 0.2.0 — Rebirth

### New systems
* **Rebirth (prestige):** available when *run* earnings reach `PRESTIGE.threshold` ($50B, `src/core/config.ts`). Reward `floor(5 × sqrt(runEarnings / threshold) × (1 + Core Rewards))`. No cooldown, no rising threshold. Atomic, persisted immediately, bound to the displayed prestige count so repeated taps or stale dialogs cannot double-award.
* **Cores:** permanent currency. Every *lifetime* Core earned gives +1 % additive global income (`1 + 0.01 × lifetimeCoresEarned`); spending Cores never lowers it.
* **Skill tree** (`src/core/skillconfig.ts`, data-driven): free Rebirth root plus Income / Head Start / Engineering / Idle chains, 3 reserved (not purchasable) automation nodes. Rank price `ceil(base × 1.5^rank)`. Permanent, no refunds. Unlocks after the first Rebirth.
* **Offline:** base 50 % efficiency / 4 h, upgradeable to 100 % / 24 h, Idle Mastery up to ×1.5. Offline cash counts toward run earnings.
* **Ball capacity** 50 → up to 100; discounts have a $1 minimum price (nothing can become free).
* **Navigation:** Machine · Upgrades · Skills · Rebirth · More (Statistics, Settings). New prestige statistics and a bounded history (50 runs).

### Economy / physics
* One authoritative income formula (`hitMultiplier` / `hitValue` in `economy.ts`) shared by the game, tests and simulators.
* Physics tuned so 75–100 balls stay lively (ball restitution 0.92→0.96, shorter rest-kick / stuck / low-energy windows). 100 balls at 3 pads: slow fraction 60 % → ~4 %. Measured table regenerated (75/100 balls added); first upgrade now ~33 s instead of ~28 s.

### Saves
* `saveVersion` 2; v0.1/v0.1.1 saves migrate losslessly (empty meta; a run already over the threshold is immediately eligible; no retroactive Cores). Import validates ranks, prerequisites and Core accounting.

### Tooling / tests
* `npm run prestige-sim` (multi-prestige campaigns, writes `docs/prestige-sim.md/.json`), `npm run check:v02` (browser flows: pan/zoom/pinch, confirm, duplicate taps, migration, header regression on every screen).
* 145 unit tests (prestige, currency, tree, offline, migration, 50/75/100-ball physics).

## 0.1.1 — Layout and merge improvements

### Layout / visual
* Header is now a solid opaque panel (no gradient), cash text no longer has a glow `text-shadow`, and the header sits on its own stacking layer.
* Extra top spacing `clamp(12px, 2.4vh, 24px)` plus the safe-area inset; chamber keeps its world scale on common phone sizes (width-limited) and shrinks ≤ ~1 % on short screens.
* Canvas is sized in whole CSS pixels (v0.1 produced fractional sizes such as 390×622.5, which the browser resamples → soft chamber/dispenser).
* The pad-inspect sheet no longer puts a 45 % black overlay over the whole screen (it dimmed the header and chamber).
* iOS standalone status bar style `black-translucent` → `black` (content no longer extends under the status bar); app container uses `100dvh`.

### Merging
* **Merging now costs cash:** `mergeCost(T) = 50 × 8^(T−1)` (configurable under `CONFIG.merge`; `baseCost: 0` restores free merging). T1→T2 $50 … T7→T8 ≈ $13.1M.
* **One-tap smart Merge button** replaces the merge sheet: merges the highest-tier *affordable* matching pair, falls back to lower tiers, shows `T→T+1` and cost, disables itself (showing the cheapest cost, or "need 2 alike") when it can't act. One press = one merge; no auto-merging.
* Merge success effect: expanding ring, sparks and a floating tier name.
* Merge pricing is not retroactive; v0.1 saves load unchanged (save format/version untouched).

### Tooling / tests
* `npm run compare` (v0.1 vs new economy at 5/15/30/60 min), `scripts/layout-check.ts` (7 viewports × safe-area variants).
* Fixed a simulator bug where the "balanced" strategy kept state between runs.
* 108 automated tests (17 new/updated for merge pricing, smart selection, rapid presses, v0.1 save compatibility, version/service-worker consistency).

### PWA
* Cache name bumped to `infinite-bounce-v0.1.1`; the page now reloads once when a new service worker takes control so a stale build is never left running.

## 0.1.0 — Initial playable release

### Gameplay
* Industrial chamber with angled lower walls, a ball dispenser at the top and 11 pre-defined pad slots; one active pad (wider "starter" pad on the bottom) at the start.
* Real Matter.js physics at a fixed 120 Hz step: gravity, wall/pad/ball-ball collisions, controlled variation (per-ball restitution, pad-kick angle jitter), speed clamp, automatic recycling of stuck / low-energy / escaped balls through the dispenser.
* Income per qualifying pad impact = ball base × pad multiplier × regular multiplier × permanent (1) × boost (1) × crit. Per-ball-per-pad cooldown and minimum approach speed stop resting contacts from paying.
* Eight ball tiers (Standard → Plasma, ×3 value each), data-driven and extensible; free voluntary merging with a merge sheet.
* Pads: buy next slot, per-pad levels (×2 per level, unbounded), "Upgrade Pad" button (lowest level, ties by slot order), per-pad inspection.
* Five repeatable upgrades: Ball Value, Pad Efficiency, Bounce Power (capped), Critical Chance (capped), Critical Multiplier; ×1/×10/×100/Max.
* Offline earnings: 4 h cap, 50 % efficiency, stable EMA-based income rate, welcome-back summary, claim-once guarantees.

### Platform
* Mobile-first portrait UI with safe-area handling, ≥52 px touch targets, no scrolling on the main screen.
* PWA manifest, icons and service worker (offline-capable shell).
* Versioned saves with validation, backup slot, export/import (checksummed), autosave (5 s + on hide/close), confirmed reset.

### Tooling
* Headless physics measurement → generated hit-rate model → headless economy simulator with 6 strategies.
* 91 automated tests (economy, actions, saves, offline, physics stability, simulator).
* Physics benchmark and headless-Chrome smoke test scripts.

### Not included (by design)
Prestige / Cores, skill tree, boosts, achievements, additional chambers or pad types. See GAME_DESIGN.md.
