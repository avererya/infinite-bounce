# Infinite Bounce — Economy (v0.2.1)

All numbers are **simulated** (perfect-reaction buyer on the re-measured physics hit-rate table, `src/core/measured.ts`), not player data. Regenerate with:
`npm run measure` (physics → hit table) · `npx tsx scripts/economy-report.ts --growth 1.15,1.2,1.25,1.3,1.35` (fresh-save checkpoints) · `npm run prestige-sim -- --hours 10` (multi-prestige) · `npx tsx scripts/search.ts` (parameter search).

## Why v0.2.0 was too fast
* Purchase costs grew far slower than income: ball ×1.4, pad ×4, pad level ×8 (income ×2 per level), regular upgrades ×1.9–2.2 with +25–30 %/level effects. Every tier-up multiplies a ball's income ×3 and every pad level ×2, so cheap tier-ups and cheap pad levels compounded into millions per second within 25 minutes (real-device playtest: $704M earned, $2.4M/s after 25 min).
* Merging cost `50 × 8^(T−1)` is a rounding error once income is millions per second.
* Head Start nodes (Starting Tier/Balls/Pad Level) multiply the *start* of every later run (see "Remaining concerns").

## Final configuration (`src/core/config.ts`)
| Item | v0.2.0 | v0.2.1 |
|---|---|---|
| Merge price | `50 × 8^(tier−1)` | **`ceil(250 × 1.35^runMergeCount × (1 − Merge Discount))`**, any tier |
| Ball price | `8 × 1.4^n` | `18 × 1.25^n` |
| Pad price (n-th extra) | `250 × 4^(n−1)` | `150 × 5.5^(n−1)` |
| Pad level price | `200 × 8^(L−1)` | `1500 × 25^(L−1)` |
| Ball Value | $3, ×1.9 | $300, ×6.5 |
| Pad Efficiency | $40, ×2 | $600, ×7.5 |
| Bounce Power | $100, ×2 | $90, ×4.5 |
| Crit Chance | $150, ×2.2 | $300, ×3.5 |
| Crit Multiplier | $250, ×2.2 | $600, ×4 |
| Tier value / pad level multiplier | ×3 / ×2 | unchanged (approved) |
| Income per hit, crit, offline, Core formula, +1 %/Core | — | unchanged |
| Pad kick / max speed | 450 / 1050 px/s | **320 / 850 px/s** (mean ball speed ≈ 40 % lower; no pile-ups at 50 balls) |
| Ceiling pads (slots 7, 8) | top wall | **mid left/right walls** (slot indexes and purchased levels unchanged) |
| First Rebirth threshold | $50B | **$7.5M** (first prestige ≈ 1h45m fresh) |

## Merge growth comparison (fresh save, balanced buyer; every strategy in `docs/economy-v0.2.1-sim.txt`)

| Growth | 1st merge | 20 balls | Tier 4 | Tier 5 | Tier 6 | Balls @ 60 / 120 min | Merges @ 120 min |
|---|---|---|---|---|---|---|---|
| 1.15 | 8m 17s | never (3–5 balls at 2 h) | 17m 41s | 23m 54s | 35m 47s | 3 / 5 | 64 |
| 1.20 | 8m 17s | never | 18m 33s | 26m 20s | 49m 57s | 6 / 5 | 53 |
| 1.25 | 8m 17s | never | 18m 53s | 28m 57s | 1h 04m | 13 / 13 | 41 |
| 1.30 | 8m 17s | 2h 35m | 20m 13s | 33m 55s | 1h 47m | 16 / 18 | 32 |
| **1.35** | 8m 17s | 57m | 23m 35s | 41m 21s | 2h 59m | 20 / 22 | 27 |

Low growth lets merging pay for itself so fast that inventories collapse to 3–6 balls; at 1.35 the player keeps 20+ balls at 60 minutes and the ball-first, pad-first, pad-level-first and merge-first buyers all reach the $7.5M first threshold within about 5 minutes of each other (1h 42m–1h 47m for balanced/pads/pad-levels). That fits "prefer the slower end of comparable results" and "do not force aggressive merging".
Base $250 (not $50): at $50 the first merge precedes the first pad; $250 gives 5–8 minutes (merge-first 5m 21s, balanced 8m 17s).

## Fresh-save results (balanced buyer, no permanent bonuses)
1st ball 47s · 1st pad 3m 53s · 1st merge 8m 17s (merge-first 5m 21s) · 10 balls 5m 55s · 20 balls 57m · Tier 4 23m 35s · Tier 5 41m 21s · first Rebirth ≈ 1h 45m.
At 25 min: $34.4K earned, $112/s, Tier 4, 4 pads, 8 merges, 4 pad upgrades, 9 regular upgrades (targets: $10–50K, $30–100/s, Tier 3, 4–6 pads, 5–12 merges, 5–15 pad upgrades, 8–15 regular upgrades). Two checkpoints rows per strategy at 5/15/25/30/60/120/240 min are in the sim file; at 2 h: $10.1M earned, $3.0K/s, 22 balls, Tier 5, 7 pads (levels 3), 27 merges.
Known misses vs the second target list: Tier 4/5 arrive a little before 30 / 60 minutes (23 / 41 min) and 20 balls arrives later (57 min) than 25–40 min; first merge is 8 min for the balanced buyer (4–6 target) because the buyer merges only after buying other categories. Tier 4/5 timing could be pushed back by raising merge growth to 1.4, at the cost of the first-prestige timing; recommend tuning after playtesting.

## Multi-prestige (balanced buyer, balanced skill policy, immediate Rebirth, threshold $7.5M)
| Prestige # | Run length | Start income |
|---|---|---|
| 1 | 1h 45m | $0.4/s |
| 2 | 1h 23m | $0.5/s |
| 5 | 46m | $0.9/s |
| 10 | 33m | $1.9/s |
| 25 | 16m | $8/s |
| 40 | 10m | $21/s |
| 60 | 4m 50s | $126/s |
| 100 | 65 s | $2.1K/s |
| 200 | 8 s | $85K/s |

Targets (2nd 60–90 min, 5th 30–60, 10th 20–40, 25th 10–25) are met through run ~40. After that the curve collapses (see below).

## Skill-tree completion (13,650 Cores)
Immediate-prestige, perfect-reaction player: 100 Cores after ~13.5 h active, 500 after ~22 h, **whole tree after ~24 h active**, with the last 13,000 Cores arriving in the final ~95 minutes. Active hours ÷ minutes per day:
| Play pattern | Days to full tree (active only) |
|---|---|
| 15 min/day | ~96 days |
| 30 min/day | ~48 days |
| 60 min/day | ~24 days |
Offline: after about 1 hour of play, max offline potential (income × 4 h × 50 %) already exceeds the $7.5M first threshold, so one overnight session can finish the first prestige. With Idle nodes (24 h, 100 %, ×1.5) offline can be worth many runs. Overnight play shortens these estimates (not simulated: the campaign simulator models continuous active play only).

## Remaining concerns / proposed targeted fixes (NOT implemented — design approval needed)
1. **Head Start compounds across runs.** Start income rises from $0.4/s (fresh) to $85K/s by prestige 200 because Starting Tier (×3 per tier), Starting Pad Level (×2 per level) and Starting Balls stack on top of the passive +1 %/Core and discounts. With only Head Start maxed (984 Cores) a run reaches the threshold in 3m 38s; with the whole tree in 5 s. Options: (a) cap Starting Tier at 2 and Starting Pad Level at 2, (b) make Head Start *replace* rather than add (start loadout only improves up to a level-appropriate value), (c) raise Head Start Core costs ×3–5 so it arrives after the Income branch.
2. **Fixed threshold + flat 5-Core reward** means every run pays 5 Cores regardless of how short, so Cores/min grows without bound. Approved design keeps this; if it is a problem, solution (b) from the v0.2.0 report (threshold scaling with prestige count) is the cleanest.
3. **Offline vs threshold:** overnight offline at max efficiency can exceed the first threshold; fine for the first run (meaningful away progress), but consider cap relative to threshold if farming becomes an issue.
4. Late-run purchase costs still run slightly ahead of income after ~2 h in a single run (income plateaus ~$3K/s at 2 h); this is intentional (prestige pressure) but means a player who never prestiges stalls.
5. The simulator is perfect-reaction and optimistic; real hit rates (75–100 balls) were measured only for a single 60 s run per cell. Not tested on a physical phone.
