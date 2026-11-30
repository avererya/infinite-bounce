# Infinite Bounce v0.2.1 — Economy rebalance report

Details and tables: `docs/ECONOMY.md`, `docs/economy-v0.2.1-sim.txt`, `docs/prestige-sim.md`. The v0.2.0 Rebirth report is `docs/REPORT-v0.2.0.md`. All simulation numbers are simulated from the re-measured physics hit table (perfect-reaction buyer), not player data.

## Previous vs revised configuration
See the table in `docs/ECONOMY.md`. Headline: merge price `50 × 8^(tier−1)` → **`ceil(250 × 1.35^runMergeCount × (1 − Merge Discount))`**; ball `8×1.4^n` → `18×1.25^n`; pad `250×4^n` → `150×5.5^n`; pad level `200×8^L` → `1500×25^L`; regular upgrades repriced ($300–600 base, ×3.5–7.5); tier ×3 and pad level ×2 unchanged; pad kick 450 → 320, max speed 1050 → 850; ceiling pads moved to the mid side walls; threshold $50B → $7.5M.

## Why it was fast
Cheap, slowly scaling purchases against ×3 tier / ×2 pad-level income multipliers (income reached $2.4M/s by minute 25), merge cost negligible, and a $50B threshold calibrated on the old economy.

## Lifetime vs current-run earnings
Not an accounting bug: every income path (`recordHit`, offline `addCash`) updates run and lifetime in one step (test added). The reported $0.9M gap was ~0.4 s of income at $2.4M/s between the header (run) and Stats screen refreshes. Saves now also force lifetime ≥ run on load.

## Milestones (fresh save, balanced buyer)
1st ball 47 s · 1st pad 3m 53s · 1st merge 8m 17s · 10 balls 5m 55s · 20 balls 57m · Tier 4 23m · Tier 5 41m · first Rebirth ≈ 1h 45m. At 25 min: $34K earned, $112/s, Tier 4, 4 pads. Targets and misses are in ECONOMY.md.

## Merge growth choice
1.15–1.25 collapses inventories to 3–13 balls; 1.30 and 1.35 keep 16–22 balls at 1–2 h. **1.35 chosen** (slowest, most inventory, all strategies reach the first threshold within 5 minutes of each other).

## Multi-prestige and skill-tree completion
Balanced/balanced/immediate: #2 1h 23m (target 60–90 ✓), #5 46m (30–60 ✓), #10 33m (20–40 ✓), #25 16m (10–25 ✓), #40 10m, **#60 4m 50s, #100 65 s, #200 8 s** (collapse). Whole tree (13,650 Cores) after ~24 h of continuous optimal play, with 13,000 of those Cores in the last ~95 minutes. At 15 / 30 / 60 min per day: ~96 / ~48 / ~24 days active-only; overnight offline shortens that (a first overnight can finish the first run: offline potential after 1 h of play ≈ $11M > threshold).

## Remaining balance concerns (needs your decision — nothing extra implemented)
Runaway after prestige ~50 is caused by **Head Start compounding** (Starting Tier ×3/tier + Pad Level ×2/level + Starting Balls multiply on top of the +1 %/Core bonus and discounts; start income $0.4/s → $85K/s by prestige 200; Head Start alone cuts a run to 3m 38s for just 984 Cores), plus the **flat 5-Core reward at a fixed threshold** (every run pays 5 Cores however short). Proposed targeted fixes: cap Starting Tier/Pad Level at 2; reprice Head Start ×3–5; threshold scaling with prestige count (needs approval). Details in ECONOMY.md.

## Physics / pads
Pad kick 320 and max speed 850 cut mean ball speed by ~40 % while keeping 50 balls circulating (kick 250 piled up: 54 % of balls nearly stationary with 1 pad). Ceiling slots 7–8 moved to mid left/right walls; indexes unchanged so purchased levels persist. Hit table regenerated (`npm run measure`); 75/100-ball cells use a running maximum because pile-ups on 1–3 pads made raw rows non-monotonic. **I could not find the original slower-physics/ceiling-pad spec; I applied the reading above and asked for exact targets (decision card in thread).**

## Save migration
Save v3: `runMergeCount` from `run.merges` (0 if missing/invalid); v1 saves chain 1→2→3. Cash, balls, pads, Cores and skills untouched; nothing charged retroactively; large cash balances kept. Prestige resets the counter; lifetime merges preserved.

## Tests
`tsc --noEmit` clean; **154 vitest tests pass** (new: tests/merge.test.ts covering initial/cumulative pricing, tier-independent price, deduction, failed merges, highest-tier selection, Merge Discount, Rebirth reset, lifetime stats, overflow; save migration v1/v2→v3, persistence, corrupted counter; earnings accounting; sim pacing/determinism). Production build OK (161 KB / 52 KB gzip). Headless Chrome: `browser-check` (0 console errors, 60 fps at 20/35/50 balls, merge button $250 → $338 after one tap), `layout-check` (all configurations pass), `v02-check` (Rebirth, reload, corrupted save all pass). Not tested on a physical phone. PWA cache `infinite-bounce-v0.2.1` (version test enforces consistency).
