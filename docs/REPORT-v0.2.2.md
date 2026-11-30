# Infinite Bounce v0.2.2 — Machine refinement and long-term balance

Previous reports: `docs/REPORT-v0.2.1.md`, `docs/REPORT-v0.2.0.md`. Economy detail and every table: `docs/ECONOMY.md`.

**Labels used below:** *measured* = headless physics on this server; *simulated* = economy simulator on the measured table with a perfect-reaction buyer; *extrapolated* = beyond what a person would play; *playtest* = none this version.

## 1. Summary
* New bottom-up 11-slot pad layout (no ceiling pads), physics 300 / 800, re-measured hit table, prices re-calibrated, growing Rebirth threshold ($10M × 1.02^n), Head Start Tier / Pad Level repriced (explicit per-rank prices), steeper late-rank tree pricing, save v4 with historical Core accounting, Rebirth / skill-tree / stats UI updates, new simulations.
* 177 tests pass (was 157), `tsc` clean, production build, layout checks (7 viewports × safe areas), browser smoke and v0.2 flow checks pass in headless Chromium.

## 2. Physics candidate comparison (measured)
250 / 800 (moderate candidate) vs 300 / 800 vs 320 / 850 (v0.2.1), 6 pads: calmest at ≤ 75 balls but **43.7 % stationary at 100 balls** and 35 hits/s instead of 94. 300 / 800 shipped: lower speed (387 vs 412 px/s at 50 balls) and about half the ceiling impacts (1.7 vs 3.1 per ball per minute) of 320 / 850, no pileups up to 100 balls with 6 pads. Gravity unchanged. Table in `docs/ECONOMY.md` §2, raw `docs/physics-comparison.txt`. 1/5/10/20/35/50/75/100-ball metrics (speed, hits/s, hits/ball/s, bounce height, ceiling frequency, stationary %, recycles, ms per simulated second) are in `docs/physics-measurements.txt`. Render performance in a real browser was only smoke-tested headless (software rendering) — not a phone benchmark.

## 3. Pad geometry
Slots, in purchase order: 1 bottom centre · 2 lowest right angled · 3 lowest left angled · 4 upper right angled · 5 upper left angled · 6 lowest right vertical · 7 lowest left vertical · 8 middle right · 9 middle left · 10 upper right · 11 upper left. Pads on a wall are 4 px apart and 4 px from corners (no touching, no overlapping collision surfaces: SAT test over all 55 pairs); a 0.05 s cross-pad cooldown guarantees no duplicate boundary payouts; every inactive slot is drawn as an outline; Starting Pads follows the same order (verified by tests). **Migration mapping:** pad levels are stored by slot index, so a save with N pads keeps `padLevels[0..N-1]` and those pads now occupy the first N slots of the new order (no charge, no refund, levels intact). The only visible change for existing players is *where* pads sit.

## 4. Re-measurement and recalibration (simulated)
The geometry multiplied early hit rates, so the v0.2.1 prices gave $70K / $246/s at 25 minutes and a 74-minute first Rebirth. Prices moved modestly (ball 24 × 1.3^n, pad 150 × 6.5^(n−1), Ball Value base 450, Pad Efficiency base 900). Fresh save at 25 min: ≈ $22K, ≈ $90/s, Tier 4, 3 pads, 7 merges. Misses: 3 pads (guideline 4–6); balanced buyer never reaches 20 balls within 4 h.

## 5. Head Start repricing
Starting Tier 50 / 250 / 1,250 (1,550 total), Starting Pad Level 75 / 375 / 1,875 (2,325 total), per-rank `costs[]` supported by the data model. Effects and max ranks unchanged. Evaluation of Starting Balls / Pads / Free Upgrades (`docs/ECONOMY.md` §6): Starting Balls and Starting Pads each shorten the first run by about 20 % (1h35m → 1h15m / 1h13m) for 1.66K / 128 Cores and Starting Cash by about 7 %, so they stay formula-priced; the Free Upgrades row (38m, 744 Cores) is cumulative and includes rank-1 Tier and Pad Level, so it is not a clean single-node number. Starting Cash stays the cheapest node (1 Core first rank). Head Start branch total 984 → 6,820 Cores; whole tree 13.65K → 67.4K Cores.

## 6. Growing threshold and rewards
`ceil(10,000,000 × 1.02^completedRebirths)`; reward `floor(5 × sqrt(run / currentThreshold) × (1 + 0.1 × Core Rewards rank))`; passive `1 + 0.01 × lifetimeCores`; no caps / cooldowns / minimum times. Growth 1.00 / 1.01 / 1.015 / 1.02 / 1.025 / 1.03 evaluated (`docs/ECONOMY.md` §4). Targets met for the simulated balanced player under config D: #1 95 min, #2 76, #5 49, #10 35, #25 20. Configs A–D, all buyers, skill policies and Rebirth policies: `docs/prestige-sim.md` (Rebirths #1, 2, 5, 10, 25, 50, 60, 100, 200).

## 7. UI
* **Rebirth screen:** run earnings, this requirement, reward, unspent Cores now / after, lifetime Cores now / after, passive bonus now / after, run duration, Rebirth number, next requirement, progress to the next Core, next-run loadout. **Confirmation** lists what resets and what is kept and shows next threshold and Cores before/after. Summary shows the next requirement; Rebirth history rows show the threshold of that run.
* **Skill tree inspector:** rank / max, current effect, next effect, next-rank price, remaining Cores to max, prerequisites (✓/✗), INSTANT vs NEXT RUN timing. Root label overlap fixed by widening branch spacing 96 → 112 (rank labels of the first node used to touch the Rebirth Core ring). Pan / pinch / wheel zoom verified unchanged.
* **Header blur:** not reproducible. No ancestor of the label has filter, backdrop-filter, mask, transform or opacity (checked via computed styles); screenshot at 2× DPR is crisp; header is a solid colour. Kept as is.
* **Stats:** current-run and lifetime tables are built from one copied snapshot and lifetime is clamped to never be below the run.

## 8. Simulations
* Multi-prestige A–D (`docs/prestige-sim.md/.json`): see `docs/ECONOMY.md` §4–5; shipped config D hits every #1–#25 target. 
* Casual daily-session profiles (`docs/casual-sim.md`, §7 of the economy doc): cautious casual ≈ 6 months to finish the tree (inside the aspirational 3–6 months); patient players of every profile finish in 1–3 months.
* **Open concern (needs a design decision, not changed):** a Cores-per-minute optimizer reaches 1-minute runs by Rebirth #50 and ~950K lifetime Cores by #100 against a 67K-Core tree; raising threshold growth to 3–5 % barely moves that (34 → 35–38 active hours to complete the tree). Details and candidate levers: `docs/ECONOMY.md` §8.

## 9. Save compatibility
Save v3 → v4. Purchased ranks kept; no retroactive charges; Cores never go negative; `meta.nodeSpent` rebuilt from the OLD price formula (1.5 growth) so historical spending is exact; `meta.currentThreshold` preserved for the active run (7.5M for migrated v3 runs; the new schedule applies after the next Rebirth; fresh saves use the new config immediately); history entries get a `threshold` field (old entries default to $7.5M). Imported / hand-edited values are clamped to plausible price bounds. Tests in `tests/v022.test.ts` (18 + 2 pricing).

## 10. Tests and checks
`npm test` 177 passing: pad geometry (slot order, no overlap, inside edges, no ceiling), thresholds, rewards, persistence of the active threshold, Head Start prices and totals, nodeSpent accounting, v3 → v4 migration (ranks / Cores / history / threshold), tampered nodeSpent. `npm run build`, `scripts/layout-check.ts` (7 viewports × notch / no notch), `scripts/browser-check.ts`, `scripts/v02-check.ts` (skill tree pan / zoom / buy, Rebirth confirmation, double-tap safety, reload persistence) all pass in headless Chromium. Physics benchmark: `docs/bench-output.txt`.

## 11. Limits, honestly
* No real-device or player data this version; all economy numbers are simulated for a perfect player. Headless Chromium on a server CPU is not a phone benchmark.
* The Core economy's late-game exponential (see §8) is unresolved and flagged.
* Not implemented, by scope: automation, boosts, achievements, equipment, extra chambers / tiers / currencies, accounts, cloud saves, ads, purchases.
