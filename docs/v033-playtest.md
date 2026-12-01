# Reproducing the reported progression problem (v0.3.2 global vs v0.3.3 tier pricing)

Reconstructed machine: The Funnel, cash $2.22M, run earnings $50.18M, 23/50 balls (20 Standard, 1 Copper, 1 Gold, 1 Amethyst), 7 pads (levels 3/3/2/2/2/2/2), next ball $3.34M, income $171.49K/s (model, calibrated with 253 available Cores). The 35 run merges are the unique merge history of this inventory from 58 Standard balls (1 start + 57 bought): Standard 19, Copper 9, Gold 4, Emerald 2, Sapphire 1. Old next merge = 25 × 1.45^35 = $11.11M (report: $11.11M). **Reconstruction = ASSUMPTION** for tier mix, pad levels and upgrades; cash, income, ball price and merge count match the report.

## Next-merge prices (MATHEMATICAL)

| merge | v0.3.2 global | v0.3.3, counters as if the run had been played on v0.3.3 | v0.3.3 right after the save migration (counters 0) |
|---|---|---|---|
| Standard + Standard → Copper | $11.11M | $153 | $25 |
| Copper + Copper → Gold | $11.11M | $826 | $350 |
| Gold + Gold → Emerald | $11.11M | $7.17K | $4.9K |
| Emerald + Emerald → Sapphire | $11.11M | $83.01K | $68.6K |
| Sapphire + Sapphire → Amethyst | $11.11M | $1.06M | $960.4K |
| Amethyst + Amethyst → Ruby | $11.11M | $13.45M | $13.45M |

v0.3.3 Merge button on this machine: {"kind":"ready","tier":1,"cost":153} (two Standard balls; the Amethyst pair is not present). With a second Amethyst ball it would still offer the highest AFFORDABLE pair.

## Consolidating every pair below Amethyst (merge-only, no other purchases; SIMULATED, 1 s steps, income accrues while waiting)

| pricing | merges | total merge cost | time | result inventory | balls (capacity freed) | income before → after |
|---|---|---|---|---|---|---|
| v0.3.2 global (merge #36 onward) | 19 | $28.72B | 36h 25m | 1×T2, 1×T4, 1×T5, 1×T6 | 4 (19) | $171.49K/s → $232.33K/s |
| v0.3.3 (as if played on v0.3.3) | 19 | $114.24K | 0s | 1×T2, 1×T4, 1×T5, 1×T6 | 4 (19) | $171.49K/s → $232.33K/s |
| v0.3.3 (just migrated, counters 0) | 19 | $87.36K | 0s | 1×T2, 1×T4, 1×T5, 1×T6 | 4 (19) | $171.49K/s → $232.33K/s |

## Is buying more Standard balls useful? (MATHEMATICAL on the model)

One more Standard ball on its own changes model income by -0.22 % (its $1/hit is outweighed by slightly more crowding), so a Standard ball is only worth something as merge material.
Turning the next 32 purchased Standard balls into one more Amethyst ball (31 merges): balls $16.85B; merges $2.48T on v0.3.2 vs $1.28M on v0.3.3. The extra Amethyst adds $165.43K/s. On v0.3.2 the merges cost 147× the balls; on v0.3.3 they cost 0.0076 % of the balls, so the ball price, not the merge price, decides how many Standard balls to buy.

## The next 60 minutes from this machine (SIMULATED, v0.3.3 rules, counters as if played on v0.3.3)

| strategy | earned in 60 min | income at 60 min | balls | top tier | merges by source tier (T1…T7) | merge spend |
|---|---|---|---|---|---|---|
| balanced | $182.26B | $103.04M/s | 6 | T7 | 28 / 14 / 7 / 3 / 1 / 1 / 0 | $14.89M |
| merge | $112.59B | $60.66M/s | 6 | T7 | 28 / 14 / 7 / 3 / 1 / 1 / 0 | $14.89M |
| balls | $36.67B | $23.16M/s | 9 | T6 | 24 / 12 / 6 / 3 / 1 / 0 / 0 | $1.42M |
| pads | $92.95B | $52.75M/s | 9 | T7 | 26 / 13 / 7 / 3 / 1 / 1 / 0 | $14.88M |
| padlevels | $106.97B | $58.77M/s | 9 | T7 | 25 / 13 / 7 / 3 / 1 / 1 / 0 | $14.88M |
| roi | $38.92B | $16.5M/s | 4 | T5 | 10 / 5 / 3 / 1 / 0 / 0 / 0 | $114.24K |

