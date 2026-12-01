# Infinite Bounce v0.3.3 — Tier-Based Merge Economy: consolidated report

Labels used throughout: **MEASURED** = headless-browser runs and automated tests; **SIMULATED** = the economy simulator (perfect-reaction buyers on the measured per-chamber hit tables, real game rules for prices, merges, Rebirth, Cores, offline); **MATHEMATICAL** = closed-form price arithmetic; **ASSUMPTION** = an input I chose where no data exists. No physical phone was used: every browser result is headless Chromium with software rendering. Simulated players are not real players and react instantly.

Detail tables: `docs/v033-prices.md`, `v033-grid.md`, `v033-playtest.md`, `v033-fresh.md`, `v033-extended.md`, `v033-inventories.md`, `v033-campaigns-selected.md`, `v033-campaigns-u14.md`, `v033-v032-baseline.md` (the same simulator run on the v0.3.2 code for side-by-side numbers).

## 1. Implementation summary

* **Global counter removed from pricing.** `state.runMergeCount` is gone. Each source tier has its own successful-merge counter (`state.tierMergeCounts[tier − 1]`, 24 entries). A merge increments only its source tier's counter; merging one tier never changes another tier's price. All counters reset on Rebirth. Run and lifetime merge totals (`run.merges`, `lifetime.merges`) are unchanged and still drive statistics.
* **Centralized, data-driven pricing** in `CONFIG.merge`: `firstPrice` plus a list of `stages` (`fromTier`, `baseGrowth`, `countGrowth`). Rebalancing means editing that list; nothing else hardcodes a merge price. `src/core/economy.ts` exposes `mergeBasePrice`, `mergeCountGrowth`, `mergeCost(tier, count, discount)` and `priceMerge(state, tier)`.
* **One merge engine for the button, the simulator and future Auto Merge** (`src/core/actions.ts`): `mergeOptions` (every pair with its price), `planMerge` (selection), `mergeTier(state, tier, expectedCost?)` (the only transaction path: revalidates pair, price, affordability), `executeMerge(state, plan)` and `mergeBest`. No merge logic lives in UI code.
* **Selection rule:** the highest-tier matching pair the player can afford; unaffordable higher pairs never block a cheaper one; if nothing is affordable the button is disabled and shows the cheapest pair's price. Maximum-tier balls never merge.
* **Merge button:** label stays "Merge"; a one-line pair indicator (two source-colour dots › result-colour dot and "T1→2") sits between the label and the price. The button keeps exactly its v0.3.2 size (§17). The tooltip / accessible label names the tiers and explains that each tier has its own price; Statistics lists, per tier, this run's merges and the next price. The first-merge tip is kept and now mentions per-tier prices.
* **Tap = what was shown:** a tap executes the plan the button displayed, revalidated at that moment; if the pair or price changed in between, nothing is charged and the button redraws.
* **Save schema 7 → 8** (§14). App version 0.3.3, service-worker cache `infinite-bounce-v0.3.3`.
* Untouched as instructed: 4.25× ball income scaling, 25 tiers, ball prices, purchased balls are Standard, Starting Tier/Balls, Capacity, Gravity, Double Hit, crits, pads and pad upgrades, minimum rebound physics, chamber layouts, Rebirth threshold ($5M, +2 %), Core reward, 1 % per available Core, permanent upgrade prices, offline rules, Core spending confirmation, and the header (no header CSS or markup changed). Nothing from the scope exclusions was added.

## 2. Selected merge pricing formula

```
basePrice(1)     = 25
basePrice(t + 1) = basePrice(t) × baseGrowth(stage of t)
mergePrice(t)    = max($1, ceil(basePrice(t) × countGrowth(t)^k × (1 − Merge Discount)))
k = successful merges of SOURCE tier t this run (reset by Rebirth)
```

| stage (source tiers) | baseGrowth | countGrowth |
|---|---|---|
| T1 Standard – T6 Amethyst | 14× | 10 % |
| T7 Ruby – T12 Inferno | 10× | 10 % |
| T13 Frost – T24 Eternal | 6× | 5 % |

Config id in the benchmark tables: **S14-10-6 @ 10/10/5 %**. The 14× stage reproduces the brief's primary table exactly up to Ruby → Plasma ($188,238,400).

## 3. Base prices, all 24 mergeable tiers (MATHEMATICAL, first merge of the run, no discount)

| source → result | first merge | 5th | 10th | 20th | −50 % Merge Discount (first) |
|---|---|---|---|---|---|
| T1 Standard → Copper | $25 | $37 | $59 | $153 | $13 |
| T2 Copper → Gold | $350 | $513 | $826 | $2.14K | $175 |
| T3 Gold → Emerald | $4.9K | $7.17K | $11.55K | $29.97K | $2.45K |
| T4 Emerald → Sapphire | $68.6K | $100.44K | $161.76K | $419.55K | $34.3K |
| T5 Sapphire → Amethyst | $960.4K | $1.41M | $2.26M | $5.87M | $480.2K |
| T6 Amethyst → Ruby | $13.45M | $19.69M | $31.7M | $82.23M | $6.72M |
| T7 Ruby → Plasma | $188.24M | $275.6M | $443.86M | $1.15B | $94.12M |
| T8 Plasma → Diamond | $1.88B | $2.76B | $4.44B | $11.51B | $941.19M |
| T9 Diamond → Obsidian | $18.82B | $27.56B | $44.39B | $115.12B | $9.41B |
| T10 Obsidian → Titanium | $188.24B | $275.6B | $443.86B | $1.15T | $94.12B |
| T11 Titanium → Inferno | $1.88T | $2.76T | $4.44T | $11.51T | $941.19B |
| T12 Inferno → Frost | $18.82T | $27.56T | $44.39T | $115.12T | $9.41T |
| T13 Frost → Toxic | $188.24T | $228.8T | $292.02T | $475.67T | $94.12T |
| T14 Toxic → Electric | $1.13Qa | $1.37Qa | $1.75Qa | $2.85Qa | $564.72T |
| T15 Electric → Solar | $6.78Qa | $8.24Qa | $10.51Qa | $17.12Qa | $3.39Qa |
| T16 Solar → Lunar | $40.66Qa | $49.42Qa | $63.08Qa | $102.74Qa | $20.33Qa |
| T17 Lunar → Nebula | $243.96Qa | $296.53Qa | $378.46Qa | $616.47Qa | $121.98Qa |
| T18 Nebula → Quantum | $1.46Qi | $1.78Qi | $2.27Qi | $3.7Qi | $731.87Qa |
| T19 Quantum → Cosmic | $8.78Qi | $10.68Qi | $13.62Qi | $22.19Qi | $4.39Qi |
| T20 Cosmic → Antimatter | $52.69Qi | $64.05Qi | $81.75Qi | $133.16Qi | $26.35Qi |
| T21 Antimatter → Singularity | $316.17Qi | $384.3Qi | $490.48Qi | $798.94Qi | $158.08Qi |
| T22 Singularity → Celestial | $1.9Sx | $2.31Sx | $2.94Sx | $4.79Sx | $948.5Qi |
| T23 Celestial → Eternal | $11.38Sx | $13.83Sx | $17.66Sx | $28.76Sx | $5.69Sx |
| T24 Eternal → Infinity | $68.29Sx | $83.01Sx | $105.94Sx | $172.57Sx | $34.15Sx |

Full table with every candidate curve side by side: `docs/v033-prices.md`.

## 4. Within-tier growth rates

10 % per merge for Standard through Inferno, 5 % from Frost up. The 50th Standard merge of a run costs $2.67K, the 100th $313K (MATHEMATICAL). Why 10 % and not lower for Standard: within a run the number of Standard merges is limited by ball prices (`10 × 1.25^n`), not by merge prices. Standard merge k consumes balls ≈ 2k − 1 and 2k; the merge costs less than 5 % of that ball pair from the 10th merge on, and less than 1e-7 of it from the 50th (table in `docs/v033-prices.md`). Growth between 5 % and 25 % therefore barely changes anything for Standard (grid: 33 → 36 min to first Rebirth eligibility, §5), so the middle of the requested 5–15 % band was taken. Why 5 % above T13: the only way to own many balls of those tiers is a large starting inventory, which merges the same tier 16–25 times in a row (50 Antimatter = 25 Antimatter merges). At 10 % the last of those costs 9.8× the first, at 5 % 3.2×.

## 5. Alternatives tested

Base curves: 10×, 12×, 14×, 16× every tier; staged 14/12/8×, 14/10/6× (selected), 14/8/4.25×. Within-tier growth: 5, 10, 15, 20, 25 % uniform, plus 10/10/5, 5/5/5 and 15/10/5 % by tier band.

Fresh save, The Box, balanced buyer, 2 h (SIMULATED, `docs/v033-grid.md`):

| curve @ growth | first Rebirth eligibility | earned 60 min | earned 120 min | first Tier 6 |
|---|---|---|---|---|
| v0.3.2 global (reference, same simulator) | 33 min | $89.59M | $1.26B | 50m48s |
| 10× @ 10 % | 28 min | $666.99M | $18.43B | 23m20s |
| 12× @ 10 % | 31 min | $383.59M | $16.67B | 27m16s |
| **14× (all staged variants) @ 10 %** | **34 min** | **$227.47M** | **$14.9B** | **32m2s** |
| 14× @ 25 % | 36 min | $166.35M | $13.07B | 38m0s |
| 16× @ 10 % | 36 min | $159.33M | $12.45B | 39m9s |

A fresh run tops out at Tier 7 in two hours, so the staged curves differ from uniform 14× only from T8 up. They are separated by the advanced-inventory tests (§10, §11).

## 6. Rationale

1. First Standard merge $25 and repeated Standard merges cheap in every scenario measured (§9).
2. Amethyst → Ruby $13.45M, above the ~$10M target. 10× and 12× put it at $2.5M and $6.2M; 16× at $26M slowed the first Rebirth to 36 min for no clear benefit.
3. Advanced merges keep meaningful absolute prices: every base price still rises by 6× or more per tier (more than the 4.25× ball value) up to $68 sextillion for Eternal → Infinity.
4. Permanent progression keeps its value: with no spare Cores at all, every representative inventory folds to its top tier within 1h08m–1h56m (§10). Uniform 14× makes the same Infinity fold take 83 h; staged 14/12/8× takes 2h34m; 14/8/4.25× takes 1h36m with near-free late merges.
5. No new bottleneck: no tier's price depends on other tiers' merges, so the v0.3.2 failure mode (an $11M Standard merge after 35 unrelated merges) cannot recur.

It is not the fastest configuration (10× is), as the brief asked.

## 7. Old vs new prices (MATHEMATICAL)

| merge | v0.3.2 (after 35 run merges) | v0.3.3 (as if this run were played on v0.3.3) | v0.3.3 right after migration |
|---|---|---|---|
| Standard → Copper | $11.11M | $153 | $25 |
| Copper → Gold | $11.11M | $826 | $350 |
| Gold → Emerald | $11.11M | $7.17K | $4.9K |
| Emerald → Sapphire | $11.11M | $83.01K | $68.6K |
| Sapphire → Amethyst | $11.11M | $1.06M | $960.4K |
| Amethyst → Ruby | $11.11M | $13.45M | $13.45M |

Folding a starting inventory (no discount): 16 Sapphire → Diamond costs $2.35B (v0.3.2: $14.58K), 32 Cosmic → Infinity $1.04e23 (v0.3.2: $5.59M). Advanced merges are now real purchases instead of rounding errors.

## 8. Reproduction of the reported problem

The machine is reconstructed (ASSUMPTION for the tier mix, pad levels, upgrades and the Core count used to hit the income): The Funnel, $2.22M cash, $50.18M run earnings, 23/50 balls (20 Standard, 1 Copper, 1 Gold, 1 Amethyst), 7 pads, next ball $3.34M (matches `10 × 1.25^57`), income $171.48K/s, 35 run merges (old next merge `25 × 1.45^35` = $11.11M, matching the report). The 35 merges are the unique history of that inventory: Standard 19, Copper 9, Gold 4, Emerald 2, Sapphire 1.

SIMULATED, merging every pair below Amethyst and buying nothing else (`docs/v033-playtest.md`):

| pricing | merges | merge bill | time | result | balls (freed) | income |
|---|---|---|---|---|---|---|
| v0.3.2 global | 19 | $28.72B | 36h25m | Copper, Emerald, Sapphire, Amethyst | 4 (19) | $171K → $232K/s |
| v0.3.3 | 19 | $114.24K | instant | same | 4 (19) | $171K → $232K/s |

The next 60 minutes from that machine (SIMULATED, every buyer). v0.3.2 numbers come from the v0.3.2 code:

| buyer | v0.3.2 earned / income at 60 min / balls | v0.3.3 earned / income at 60 min / balls |
|---|---|---|
| balanced | $9.99B / $5.87M/s / 36 | $182.26B / $103.04M/s / 6 |
| merge-first | $6.12B / $3.31M/s / 35 | $112.59B / $60.66M/s / 6 |
| balls-first | $7.04B / $2.89M/s / 38 | $36.67B / $23.16M/s / 9 |
| pads-first | $9.58B / $5.47M/s / 36 | $92.95B / $52.75M/s / 9 |
| pad levels | $10.83B / $5.65M/s / 37 | $106.97B / $58.77M/s / 9 |

Is buying more Standard balls more useful? A lone extra Standard ball changes model income by −0.22 % (crowding outweighs its $1/hit), so Standard balls matter only as merge material. Turning the next 32 purchased balls into one more Amethyst costs $16.85B in balls plus **$2.48T** in merges on v0.3.2 (147× the balls) and **$1.28M** on v0.3.3 (0.008 % of the balls). On v0.3.3 the ball price decides how many Standard balls are worth buying; the merge price no longer does.

## 9. Lower-tier consolidation affordability

* In the reported machine, all 19 lower-tier merges cost $114K in total, against $2.22M cash (§8).
* Extended single runs (8 h, no Rebirth; `docs/v033-extended.md`): the balanced and merge-first buyers make 48 Standard / 24 Copper / 12 Gold / 6 / 3 / 1 merges. At the end the next Standard merge costs $2.43K, while the next ball costs $20.1B and income is $29.7M/s. Even at 25 % growth the next Standard merge is $1.12M, under 0.04 s of income.
* Worst case in one run (MATHEMATICAL): 150 Standard merges require about 300 purchased balls. The next ball would then cost $1.18e30 while the 151st Standard merge costs $40.4M. Hundreds or thousands of cumulative merges only happen across Rebirths, and those reset the counters. Repeated Standard merges cannot recreate the old frustration under this formula.

## 10. Advanced-tier affordability (`docs/v033-inventories.md`)

Highest tier, merge counts and bills are MATHEMATICAL; times are SIMULATED with the merge-first buyer from the start of the run in The Box. Machine profiles are ASSUMPTIONS that bracket real players. **bare** = only the Starting Tier/Balls ranks, 0 unspent Cores. **cores** = plus unspent Cores equal to what those ranks cost. **income** = plus the income branch maxed. **discount** = plus Merge Discount maxed (−50 %).

| inventory | top tier | merges | merge bill (no discount) | most expensive merge | Core price of the ranks | bare: time / longest wait | cores | income | discount |
|---|---|---|---|---|---|---|---|---|---|
| 16 × T5 Sapphire | T9 Diamond | 15 | $2.35B | $1.88B | 42.5K | 1h08m / 3m45s | 12m57s | 17s | 9s |
| 16 × T10 Obsidian | T14 Toxic | 15 | $238.7T | $188.2T | 6.86M | 1h20m / 3m16s | 8m6s | 9s | 5s |
| 32 × T15 Electric | T20 Cosmic | 31 | $13.38Qi | $8.78Qi | 8.46B | 1h48m / 2m10s | 4s | 1s | 1s |
| 32 × T20 Cosmic | T25 Infinity | 31 | $104.07Sx | $68.29Sx | 7.16T | 1h56m / 2m4s | 1s | 1s | 1s |
| 50 × T21 Antimatter | T25 Infinity (×3) | 46 | $338Sx | $75.29Sx | 8.8Qa | 1h28m / 18m5s | 1s | 1s | 1s |

Reading:
* **Cores dominate everything advanced.** One unspent Core adds 1 % income with no cap. A player who could afford the Starting Tier ranks for T15+ usually holds Core balances whose bonus reaches 1e8× and more, and against that any reasonable merge price is instant. This is the existing uncapped Core design, which the brief said to keep; merge pricing cannot gate it without prices of 1e28+ that would strand bare players for days.
* **Permanent income upgrades** cut every fold to seconds. **Merge Discount** halves the bill and roughly halves the time; it is never needed to finish.
* **Bottleneck?** None for the selected curve: the worst bare case is under 2 h with the longest single wait about 18 min. Uniform 14× is a bottleneck (bare Infinity fold 83 h, longest wait 15 h; 32 Electric 9h25m).

## 11. Practical paths toward Infinity

* **Infinity path (32 Cosmic):** Starting Tier rank 19 + Starting Balls rank 31 = 7.16T Cores (unchanged). Then 31 merges (16 Cosmic, 8 Antimatter, 4 Singularity, 2 Celestial, 1 Eternal) costing $1.04e23, with $68.29Sx for the final Eternal → Infinity. With no spare Cores this is about 2 h of a run (SIMULATED); with Core balances typical of players at that rank it is immediate.
* **Multi-Rebirth reality (SIMULATED, `docs/v033-campaigns-selected.md`):** bounded strategies (immediate, 5×, 10× rewards, Tier+Balls focus) reach Starting Tier rank 0–2 and top balls T6–T7 by Rebirth #100. Infinity is out of reach for them, exactly as in v0.3.2. The extended-run optimizer reaches T10 at #12, T15 at #16, T20 at #18 and T25 at #20 (27h41m active). The uniform 14× curve gives the same campaign within 20 minutes (`docs/v033-campaigns-u14.md`), because Core growth, not merge price, sets that pace.
* Conclusion: Infinity is a real late-game goal that needs the expensive permanent ranks. It is not trivial for a player without spare Cores, and once the ranks are bought the merges never make them pointless.

## 12. Fresh-save progression (SIMULATED, `docs/v033-fresh.md` vs `docs/v033-v032-baseline.md`)

The Box (v0.3.2 → v0.3.3):

| milestone | balanced | merge-first | balls-first | pads-first | ROI reference |
|---|---|---|---|---|---|
| first Standard merge | 1m51s → 1m51s | 1m3s → 1m3s | 4m5s → 4m5s | 4m46s → 4m46s | 1m17s → 1m17s |
| first Copper merge (v0.3.3) | 8m45s | 6m22s | 14m26s | 12m6s | 5m6s |
| first Gold merge (v0.3.3) | 16m6s | 21m4s | 33m30s | 26m46s | 11m55s |
| first extra pad | 3m0s → 3m0s | 12m18s → 13m38s | 11m4s → 10m42s | 3m30s → 3m30s | 3m21s → 3m25s |
| first regular upgrade | 6m9s → 5m48s | 17m44s → 14m25s | 14m37s → 12m35s | 7m9s → 7m7s | 4m52s → 6m19s |
| 10 balls | 9m10s → **never** | 12m13s → never | 3m52s → 3m52s | 4m37s → 4m37s | 10m30s → never |
| 20 balls | 24m57s → **never** | 50m19s → never | 29m0s → never | 27m2s → never | 18m1s → never |
| Tier 4 / 5 | 7m2s / 16m0s → 16m6s / 23m1s | 4m59s / 19m21s → 21m4s / 35m8s | 11m21s / 25m31s → 33m30s / 1h49m | 9m9s / 17m12s → 26m46s / 1h36m | 5m44s / 11m37s → 11m55s / 22m18s |
| Tier 6 / 7 | 50m48s / — → 32m2s / 59m39s | 1h13m / — → 49m34s / 1h14m | 1h21m / — → — / — | 54m1s / — → — / — | 42m0s / — → — / — |
| first Rebirth eligibility | 33m → 34m | 1h3m → 51m | 53m → 1h2m | 35m → 48m | 29m → 50m |
| earned 5 / 15 / 30 min | $664 / $66.9K / $3.86M → $652 / $15.6K / $2.42M | | | | |
| earned 45 / 60 / 120 min | $15.2M / $89.6M / $1.26B → $51.5M / $227.5M / $14.9B | $0.88M / $4.09M / $306M → $1.65M / $20.6M / $3.7B | $2.18M / $9.3M / $385M → $0.69M / $4.39M / $114M | $12.0M / $63.7M / $1.12B → $3.94M / $12.6M / $199M | $27.1M / $96.7M / $716M → $3.93M / $8.98M / $42.9M |
| merges at 120 min (T1/T2/T3/T4/T5/T6) | 41 total → 42/21/10/5/2/1 | 38 → 40/20/10/5/2/1 | 37 → 32/15/7/1/0/0 | 41 → 33/16/8/1/0/0 | 39 → 11/5/2/1/0/0 |
| merge spend at 120 min (v0.3.3) | $16.0M | $16.0M | $131K | $143K | $81.5K |

The Funnel and The Tower show the same pattern (`docs/v033-fresh.md`). Balanced first-Rebirth eligibility moves 22 → 20 min (Funnel) and 20 → 21 min (Tower); 2 h earnings are $2.54B → $55B (Funnel). The first merge stays within the 1–3 min target in every chamber for balanced and merge-first players (Box 1m51s, Funnel 2m7s, Tower 2m45s for balanced).

Strategy assessment:
* No single category dominates. The mixed even-spend buyer beats every single-focus buyer, merge-only included ($14.9B vs $3.7B at 2 h).
* The spread is much wider than before: 2 h earnings range 130× (v0.3.2: 3.3×). Buyers that rarely merge up (the simulated balls/pads/pad-level buyers keep about 9 balls at T4–T5) fall far behind. Merging up is now the main income lever, as the brief intended, so neglecting it is punished hard.
* Early Tier 4/5 arrive later for focused buyers. The cheap merge means they buy something else first, and a Gold merge now costs $4.9K instead of the old run price. Tier 6/7 arrive much earlier for buyers that merge.

## 13. Multi-Rebirth and extended-run results (SIMULATED)

At Rebirth #100 (balanced purchases, best chamber, aggressive Core spending in every v0.3.3 row), v0.3.2 → v0.3.3 active time: 5× reward 11h24m → 6h53m and Tier+Balls focus 10h18m → 7h13m (same policies). For immediate and 10× rewards v0.3.2 only has balanced-spending rows (11h39m and 7h23m); v0.3.3 aggressive gives 10h40m and 5h42m. Tier/balls ranks and top balls are unchanged (T6–T7). Cores per Rebirth stay at the threshold reward for these policies, so the gains come from shorter runs.

**Extended-run optimizer:** it still completes the whole tree (tier rank 20, balls rank 49, T25 starts). On v0.3.3 its first run lasts 26h43m: income keeps compounding, so its Cores-per-minute rule waits much longer before Rebirth. It then maxes the tree by Rebirth #20 (27h41m active). On v0.3.2 that took about 18h and many more Rebirths. Lifetime Cores at #100: 8.2e32 (v0.3.2 aggressive: 1.2e30). The late-game issue flagged in v0.3.2 remains, and per the brief it was not addressed here.

## 14. Save migration

* Schema 7 → 8 (`MIGRATIONS[7]` in `src/core/save.ts`). v7 saves only hold the global `runMergeCount`, and per-tier history was never recorded, so every per-tier counter starts at 0 for the run in progress. Nothing is attributed to Standard and nothing is invented. That is the one-time benefit the brief allowed. The global counter is dropped.
* Preserved and covered by tests: cash, ball inventory and tiers, run and lifetime merge totals, chamber, pad ownership and levels, regular upgrades, permanent ranks and Core accounting, available and lifetime Cores, current Rebirth threshold, collection, chamber statistics, earnings history, settings and tutorial flag. No refund and no recalculation.
* Runs exactly once: migrations are keyed by the stored schema version, and a migrated save is written back as v8. Tested in Vitest and in the browser (load v7, persist, reload: counters stay, totals stay).
* Older schemas (v1–v6) still migrate through every step to v8. Corrupt counters (negative, NaN, Infinity, fractional, wrong type or length, above 1e9) are sanitized to whole numbers in [0, 1e9].

## 15. Numerical safety

* All 24 prices are finite and increasing. Base prices up to T15 are exact integers below 2^53. Above that a price is the nearest double, always rounded up by `ceil`. The largest base price is $6.83e22.
* Counters: a price overflows to `Infinity` only past about 7,100–14,500 merges of one tier (MATHEMATICAL), where it is simply never affordable. It is never NaN, never free, and never saved (prices are not stored). Saves clamp counters to whole numbers ≤ 1e9. JavaScript integers are exact far beyond that, so there is no counter overflow.
* Merge Discount multiplies before `ceil`, never below $1. Tested at counter 300 on the Eternal tier.
* Affordability is an exact `cash >= price` comparison. One ulp short is refused. At huge balances a small merge still lowers cash by at least one representable step, using the v0.3.2 `subtractAmount` rule.
* Save/reload after folding 32 Cosmic balls to Infinity at $1e299 contains no NaN, Infinity or null (tested in Vitest and in the browser).
* Formatting: every price at counters 0, 1, 50 and 500 formats with suffixes and no NaN.
* No new caps were introduced. Limitation: amounts are still clamped at the existing `MAX_AMOUNT` (1e300). Merge prices stay far below it unless a single tier is merged thousands of times in one run.

## 16. Automated tests and build (MEASURED)

* Vitest: **369 passing** (baseline 345). New or rewritten: `tests/merge.test.ts` (tier pricing, independent counters, selection, fallback, stale plans, rapid presses, max tier, huge counters) and `tests/v033.test.ts` (selected table, playtest scenario, v7 → v8 migration, numerical safety, advanced inventories, Rebirth/Core/offline unchanged). Tests that encoded the old global price were updated to the new rules. Two simulator guards were re-pinned with the reason written in the test: "10 balls within 12 min" and "strategies within 5×". They now assert the v0.3.3 behaviour (§12, §18).
* `tsc --noEmit` clean; `npm run build` clean.

## 17. Browser results (MEASURED, headless Chromium, not a phone)

* `scripts/v033-check.ts`: **38/38 checks pass**. Covered: label stays "Merge"; $25 first merge charged exactly; only the source tier's counter moves; fallback to the Standard pair while the Amethyst pair is unaffordable; Amethyst selected and charged $13.45M once affordable; disabled button showing the cheapest pair (Emerald $68.6K over a heavily merged Standard pair); 12 rapid taps with cash for 2 merges make exactly 2; Infinity balls cannot merge; v7 save migration and reload; huge prices with no NaN or Infinity in UI or save; Statistics per-tier rows; first-merge tip; no console errors.
* Layout at 320×568, 360×640, 375×667, 390×844, 412×915, 430×932 and 768×1024: the Merge button has the same height as the other three actions (58 px at ≤ 375 wide, 56 px above). That is identical to v0.3.2, measured on both builds, and the chamber canvas height is unchanged. The pair indicator and price fit inside the button with no horizontal overflow. Screenshots: `docs/screenshots/v033-*.png`.
* `scripts/layout-check.ts` (header visibility, 7 viewports with and without notch): all pass. The header CSS and markup were not touched.
* `scripts/v032-check.ts`: all pass after two expectation updates (v6 saves now arrive with per-tier counters at 0; the 32 Cosmic fold needs real cash now).
* **Not tested:** physical iOS or Android devices, real touch latency, GPU rendering, Safari.

## 18. Deviations, known issues, unverified assumptions

* **Ball count trends low (main design concern).** With cheap merges, simulated buyers merge pairs as soon as they form. The balanced buyer never holds 10 balls in the first 2 h (v0.3.2: 10 at 9 min, 20 at 25 min), and machines run with about 3–9 balls of high tier. Income still rises a lot, but the chamber looks emptier. The cause is ball prices (`10 × 1.25^n`), which were out of scope: freed capacity is cheap to create but expensive to refill. Real players may hold balls longer than an instant-reaction simulator. Options for later, not implemented: slower ball price growth, ball prices based on balls owned rather than bought, or a capacity-linked bonus.
* **Stronger mid-run economy.** First Rebirth eligibility is unchanged (34 vs 33 min, Box balanced), but late-run income is about 11× higher at 2 h. Rebirth Core rewards at the threshold are unchanged; longer runs earn more Cores (√ earnings).
* **Strategy spread** widened from 3.3× to about 130× (§12). The mixed buyer is still best.
* **Cores make advanced merges instant** for anyone holding meaningful Core balances (§10). This comes from the uncapped Core design, which was kept as instructed.
* The `merge` simulator strategy and the `balls`/`pads` merge rules are unchanged behaviour models from earlier versions. Their "merge only with 10+ balls" rule is why focused buyers stall at 9 balls.
* The playtest reconstruction (tier mix, pad levels, upgrades, Core count) is an ASSUMPTION chosen to match the reported cash, income, ball price and merge count.
* All economy numbers come from the measured hit tables and perfect-reaction buyers. They are not player data.
* Migration gives every in-progress v0.3.2 run fresh per-tier counters, the allowed one-time benefit.
* The v0.3.2 comparison numbers come from the same simulator run on the v0.3.2 commit (`docs/v033-v032-baseline.md`). They differ slightly from `docs/v032-fresh.md`, which used a 4 h horizon.

## 19. PR and deployment status

See the PR description. One branch (`claude/project-thread-97966o`), one PR into `main`. Under the project's standing rule it is merged automatically once checks are green, and Cloudflare Pages deploys `main` through its Git integration (build `npm run build`, output `dist`).
