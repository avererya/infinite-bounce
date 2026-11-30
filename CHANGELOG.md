# Changelog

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
