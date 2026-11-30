# Changelog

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
