# Infinite Bounce v0.3.2 — consolidated report

Labels: **MEASURED** = physics/browser runs, **SIMULATED** = economy simulator on the measured hit tables (perfect-reaction buyers, not player data), **MATHEMATICAL** = closed-form. No physical phone was used; every browser check is headless Chrome (software rendering). Detail tables live in `docs/v032-*.md` and `docs/gravity-*.md`.

## 1. Implementation summary
Merge price $25, Gravity (replaces Bounce Power), Double Hit, Starting Tier 20 ranks, Starting Balls 49 ranks, numeric-architecture fixes (no 1e15 Core clamp, purchases never free, NaN/Infinity rejected on load), save schema v6→v7, UI updates, 46 new tests. Physics, 4.25× tier scaling, chambers, Core bonus `1 + 0.01 × available`, offline rules, Rebirth reward, $5M threshold/2% growth and the Tower are unchanged. No new tiers/chambers/automation, no Ball Production Tier.

## 2. Merge pricing
First merge $25, growth 1.45 (was $50). SIMULATED balanced buyer: first merge 1m51s (v0.3.1: 4m37s). Ablation (`docs/v032-ablation.md`): the cheaper merge alone moves first Rebirth 42→35 min and $-at-60-min $17.2M→$39.5M.

## 3. Gravity: config and benchmarks
10 ranks, +5% each (max ×1.5 regular), $400 × 3.5^rank. Kick scales with √gravity and minimum-rebound speed follows effective gravity. MEASURED (`docs/gravity-bench.md`): at ×1.75 the mean hit-rate factor is ×1.55 (×1.25 with 100 balls on all pads); per chamber ×1.37 (Hourglass) to ×1.79 (Hexagon). The first design (kick unchanged) cost the Tower up to 55% income at ×1.75 with 100 balls (`gravity-bench-kick-unchanged.md`); the √g kick removed that (`gravity-compat.md`: worst cell ×1.05, none below ×1.00). Small dips below ×0.95 occur only in noisy 1-ball low-gravity cells (Hourglass, Box).

## 4. Permanent Gravity stacking and migration
`eng_bounce` is now Gravity: 5 ranks, additive, max +25%; total max ×1.75. Bounce Power level L → Gravity rank `min(10, ceil(L/2))`; the list-price difference is refunded once as **cash, not earnings** (MATHEMATICAL):

| old level | rank | refund |
|---|---|---|
| 1 | 1 | $0 |
| 4 | 2 | $8.72K |
| 6 | 3 | $206.8K |
| 10 | 5 | $87.47M |
| 15 | 8 | $161.57B |
| 20 | 10 | $298.14T |

Refunds at high levels are large because Bounce Power cost 4.5× per level; this is a deliberate "never lose paid value" choice and is flagged as a known issue (§17). A one-time notice explains the change.

## 5. Double Hit
+1 percentage point per rank, 50 ranks (max 50%), $150 × 3.5^rank. Independent roll after the crit roll, doubles the payout once, no recursion, counted once in hits/crits, tracked separately in stats. Expected income factor is `1 + p` (up to ×1.5 at max). Ablation: alone it changes first Rebirth ~0 min (42→42) because it is unaffordable early; it matters mid/late.

## 6. Starting Tier prices
Ranks 1–12 unchanged. Ranks 13–20 at 2×/3×/4× growth compared (`v032-prices.md`); ×4 selected. SIMULATED: under extended-run play all three reach rank 20 at about Rebirth #85–86 (≈16h20m active), so the growth choice barely matters for attainability; ×4 keeps late ranks a real sink.

## 7. Starting Balls prices
Ranks 1–10 unchanged (3, 6, 11, 19, 36, 66, 121, 223, 412, 762). Selected "staged": ×1.85 to rank 20, ×2.0 to 31, ×2.4 to 49; rank 49 ≈ 5.12e15, cumulative 8.77e15 (< 2^53). Capacity rules (ball-count cap per chamber) respected. Curve choice matters little under extended-run play (rank 49 at ≈ #100–115).

## 8. Rationale for advanced pricing
Keep the early curve untouched, steepen only the tail so that the 1000-ball-class tiers are a late-campaign goal, and keep every price an exactly representable double.

## 9. Practical paths to advanced tiers
MATHEMATICAL (`v032-access.md`): 31 merges cost $5.59M without discount ($2.79M with 50% Merge Discount); merge time is trivial once Starting Tier is high. Cheapest permanent Core investment by target tier:

| target | tier rank | balls rank | Cores |
|---|---|---|---|
| T10 | 5 | 15 | 62.5K |
| T15 | 10 | 15 | 27.3M |
| T20 | 14 | 31 | 8.46B |
| T25 | 19 | 31 | 7.16T |

SIMULATED: bounded strategies (5×/10× rewards, balanced spending) stay at tier rank 0–1 through 1000 Rebirths (top ball T6–T7); casual players reach tier rank 4–5 by day 365. Only extended-run play reaches T25 (see §12).

## 10. Starting inventory and capacity validation
Covered by tests (`tests/v032.test.ts`): every Starting Balls rank yields a legal loadout within chamber capacity; high Starting Tier loadouts respect it; loadout UI shows "N × Name (tier T) balls".

## 11. Fresh-save progression (SIMULATED, balanced buyer, The Box)
First merge 1m51s; first extra pad 3m0s; first regular upgrade 6m9s; first Gravity 8m43s; 10 balls 9m10s; 20 balls 24m53s; Tier 4 at 7m2s, Tier 5 at 16m2s, Tier 6 at 49m49s; first Rebirth eligibility 33 min (v0.3.1 measured 44 min). Earned at 5/15/30/45/60/120 min: $664, $65.98K, $3.93M, $16.35M, $99.94M, $1.35B. Ablation at 60 min (balanced): none $17.2M, +merge $39.5M, +Gravity $26.3M, +Double Hit $18.0M, all $89.6M. Note "none" is not identical to v0.3.1 (the old simulated buyer wasted money on Bounce Power).

## 12. Multi-Rebirth and casual simulations (SIMULATED)
Full tables: `docs/v032-campaigns.md`, `docs/v032-casual.md`. At Rebirth #100:

| strategy | active time to #100 | lifetime Cores | tier / balls rank | top ball |
|---|---|---|---|---|
| immediate, balanced | 11h39m | 500 | 0 / 4 | T6 |
| 5× reward, balanced | 8h18m | 2.73K | 1 / 6 | T6 |
| 10× reward, balanced | 7h23m | 5.87K | 1 / 7 | T6 |
| Tier+Balls focus, 5×, aggressive | 10h18m | 2.54K | 2 / 9 | T7 |
| extended-run, balanced | 13h54m | ~4e31 | 20 / 49 | T25 |

**Notable finding.** The extended-run ("rate") buyer maxes the entire tree (227 ranks, tier rank 20, balls rank 49, T25 start) by about Rebirth #50 (~14 active hours), with Cores beyond 1e30 and income around 1e69/s. This is the existing uncapped Core design plus the new content, not a new bug; it removes late progression decisions. Per the instructions I did not nerf it. Options if desired: a Core-bonus soft cap, rank costs that scale with lifetime Cores. Core hoarding (never spending) is the worst strategy and stalls.

Casual (5× reward, balanced spending), day 30/90/365 — e.g. 15 min/day: 478 / 913 / 1364 Rebirths, 22.7K / 88K / 262K lifetime Cores, tier rank 2/3/5, balls rank 10/13/15; offline share of cash 97–99%. Optimizers (120 min/day) end with fewer Cores than casual players because they spend longer per run; the casual-vs-active gap is small. These are not player data.

## 13. Numeric architecture findings
The old 1e15 Core clamp is gone. Doubles are kept (no big-number library): exact integers to 2^53 ≈ 9.007e15; above that spacing grows (table below). `subtractAmount` steps one ulp down when plain subtraction would leave the balance unchanged, so a purchase is never free; `addAmount` clamps at 1e300; NaN/±Infinity/non-number values are rejected on load and fall back to the backup/healed value. Largest priced item ≈ 5e15, so every price is exact. MATHEMATICAL:

| balance | spacing below | balance − 1 ≠ balance | spend 1 lowers balance |
|---|---|---|---|
| 1e15 | 0.125 | yes | yes |
| 2^53 | 1 | yes | yes |
| 1e17 | 16 | no | yes (precision rule) |
| 1e30 | 1.41e14 | no | yes |
| 1e100 | 1.94e84 | no | yes |

Past ~9e15, tiny amounts are lost to rounding when added; this is inherent to doubles and invisible at that scale, and affects display only through the existing suffix formatter.

## 14. Save compatibility
Schema v6→v7 via `MIGRATIONS[6]` (Gravity rank, refund, doubleHit 0, one-time notice, merge counter preserved). Corrupt and backup recovery tested. Cores above 1e15 now persist; consistency check heals tiny available-vs-lifetime rounding mismatches.

## 15. Automated test and build results
Vitest: 345 passing (46 new in `tests/v032.test.ts`); `tsc` clean; production build clean. Re-run before the PR (see PR description).

## 16. Browser and performance (MEASURED, headless Chrome, software rendering)
63 UI checks pass (`scripts/v032-check.ts`). Frame median 16.7 ms with 100 balls at Gravity ×1.75 in Box, Tower and Diamond. This is **not** phone performance; no physical device was tested.

## 17. Deviations, known issues, unverified assumptions
- Gravity max effective ×1.75 is a hit-rate gain of ~×1.55 mean, more than the nominal +75% suggests for some chambers; Hourglass gains least.
- Large Bounce Power migration refunds (§4) are big but cash-only.
- Extended-run maxes the tree (§12); not changed by design.
- Hit-rate/economy results assume perfect-reaction buyers and the measured tables; real players will be slower.
- Amounts clamp at 1e300; the largest simulated Core total (about 6e32 after 1000 Rebirths) is far below it.
- No physical-phone testing; header blur untouched as instructed.

## 18. PR and deployment status
See the PR description and the final thread message.
