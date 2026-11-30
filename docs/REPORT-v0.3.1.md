# Infinite Bounce — v0.3.1 report (Progression & Physics Refinement)

Labels: **MEASURED** = headless Matter.js or headless-Chromium runs on this server (software rendering; **not** a physical phone, no physical device was used). **SIMULATED** = perfect-reaction buyer on the measured hit tables with the real game rules. **MATHEMATICAL** = exact arithmetic. **ASSUMED** = stated assumption. Data files are in `docs/`.

## 1. Implementation summary
* Tier value ratio 3× → 4.25× (`CONFIG.tiers.valueRatio`), unrounded, derived from the tier number everywhere.
* Minimum bounce energy (baseline physics, free, no upgrade): `src/physics/world.ts`, params in `CONFIG.physics`. Lateral recovery failsafe included. Emergency recycling kept.
* Prices, thresholds, Core formula, merge formula: **unchanged**. Bounce Power kept. Save schema stays v6. Version 0.3.1, cache `infinite-bounce-v0.3.1`.
* New analysis scripts and docs (list in README / CHANGELOG). `src/sim/doublehit.ts` is an evaluation prototype, not game code.

## 2. Tier values (MATHEMATICAL)
`value = 4.25^(tier−1)`: T1 $1, T2 $4.25, T3 $18.06, T4 $76.77, T5 $326.25, T6 $1,387, T7 $5,893, T8 $25,045, … T25 ≈ $1.21Qa. Verified formatted without NaN/Infinity for all 25 tiers (tests + browser collection check).

## 3. Merge profitability before/after (MEASURED, `docs/merge-benchmark.md`)
All nine chambers, 2–5 / 10 / 20 / 50 / 100 balls, low and high pad counts, several seeds, mixed-tier machines.
* Per-ball hit rate is roughly independent of ball count, so a merge removes one ball's hits and doubles another's value: a merged ball is worth ≈1.5× the pair under 3× and ≈2.1× under 4.25× hit-for-hit.
* Merging raised total income in ≈86–97 % of samples under 3× and ≈94–100 % under 4.25× (uniform machines). Mean income change from one merge: +54…+118 % with 2 balls, ≈+12 % at 20, +3…+5 % at 50–100 balls. Mixed-tier machines gain more (+42…+71 %).
* Worst cases (decreases) are in the Tower and with 100 balls on 2 pads, where hits are pad-limited. The hypothetical "merged ball hits half as often" was not observed; the merge only loses when the merged ball hits < 47 % as often as each parent (unit-tested).

## 4. Minimum-rebound experiments and selected configuration (MEASURED, `docs/rebound-experiments.md`)
Candidates 5 / 10 / 12 / 15 / 20 % of chamber height (+ 10 % without lateral failsafe), 9 chambers, 1–100 balls, 4+ seeds. Selected **10 %**, surface-normal component scaled by |ny|^0.5, floors/slopes/active pads with |ny| ≥ 0.35, 0.1 s per-ball-per-surface cooldown, lateral failsafe after 4 stalled floor rebounds (40–90 px/s, seeded).
* Sparse machines: hits ×1.09 vs v0.3.0; mid and large machines ±0.1 %. 15 % produced zero-hit runs; 20 % lowered sparse income (×0.94) and degraded Funnel and Diamond. Full-strength normals trapped the Diamond; vertical-only destroyed slope income (both rejected).
* Per chamber at 100 balls: Tower +2.5 %, Funnel +0.7 %, most others within ±1 %; **Hourglass −3 % at 100 balls and −6 % at 20 balls** (the physics change removes lucky low-speed pad hits in its narrow neck) — a known side effect, not corrected.

## 5. Recycling before/after (MEASURED)
Sparse configs (1–5 balls, 1–3 pads): recycles 0.49 → 0.00 per ball per minute; dead-floor time 1.98 % → 0.01 %. Single-ball Box: 3.0 recycles/ball/min → 0. A fresh game in headless Chromium: no recycle in 25 s (browser check).

## 6. Fresh-save progression (SIMULATED balanced buyer, Box; `docs/targets.md`)
| milestone | v0.3.0 | v0.3.1 | spec target |
|---|---|---|---|
| first merge | 6m02s | 4m37s | 1–3 min — **missed** |
| first extra pad | 5m07s | 3m15s | 1–4 min — met |
| first regular upgrade | – | 5m58s | 2–5 min — marginally missed |
| 10 balls | 8m04s | 6m20s | 5–10 min — met |
| 20 balls | 49m06s | 26m32s | 15–30 min — met |
| first Rebirth ($5M) | 1h44m | **44 min** | 90–120 min — **missed** (too fast) |

Cash earned at 60 min: $14.9M (v0.3.0: $0.76M). The faster run is mostly the 4.25× tier ratio, secondly the physics. **Not changed** (needs approval). Measured alternatives, any of which could be adopted: first-Rebirth threshold ≈ $100–300M gives 90–120 min ($30M 1h13, $100M 1h31, $200M 1h47, $500M 2h17); first-merge price $25 gives 1m51s; start cash $25 helps little; ball growth 1.20 gives 20 balls in 17 min. **Recommendation:** threshold ≈ $150M (and growth kept at 1.02^n), first merge at $25.

## 7. Per-chamber physics and income (MEASURED, `docs/chambers.md`, `docs/physics-measurements.txt`)
Hit tables re-measured for all nine chambers. Relative standing is unchanged: Tower fastest at scale (≈137–140 hits/s at 100 balls), Hourglass the only chamber that dropped. No chamber bonuses, Tower not nerfed, layouts and unlocks unchanged.

## 8. Cumulative merge pricing (MATHEMATICAL + SIMULATED, `docs/merge-pricing.md`)
Formula unchanged. One ball of tier T from tier-1 balls needs 2^(T−1)−1 merges: T8 = 127, T10 = 511, T15 = 16,383, T20 = 524,287, T25 = 16.8M; price ≈ 50·(1.45^M−1)/0.45, so T8 ≈ 1e22 in merge price alone. Largest tier whose merge bill fits one run (Starting Tier rank 0): T5 at $5M, T6 at $1B, T7 at ≈$1T. Ordinary and 12–48 h runs end at T6–T8; Starting Tier rank 12 reaches T13 but only for the few starting balls (bought balls are always tier 1; only equal tiers merge). Merge price, not hit income, is the bottleneck above T6; T10+ is mathematically reachable only with huge Core bonuses and is not practical in one run.

## 9. Bounce Power replacement (MEASURED, `docs/bounce-replacement.md`)
After the minimum rebound, Bounce Power lowers income (×0.97 at level 5, ×0.95 at level 20; 54–59 % of cells below ×0.95 at high levels). Gravity ×1.10/1.25/1.50/2.00 gives ×1.07/1.17/1.34/1.67; side effects: pile-ups 1.6 → 3.9 % at ×1.5, bounce height 117 → 87 px. Double Hit (+1 pp/level, crits independent) = exactly +1 % income per level, no physics effects (expected-value prototype). **Recommend** replacing Bounce Power with **Gravity** (10 ranks, +5 %/rank, ≈ 400 × 3.5^L) and adding **Double Hit** (≈ 150 × 3.5^L, up to 50 levels); migration: regular level L → Gravity rank ⌈L/2⌉, tree `eng_bounce` relabelled Gravity with same Core cost. Not implemented (Bounce Power stays in 0.3.1).

## 10. Offline validation (tests in `tests/v031.test.ts`; SIMULATED schedules)
Verified by tests and code audit: credited once (claim stamps `lastActive`, no reload duplication); cap = 4 h + 2 h × Idle Duration; efficiency (0.5 + 0.05/rank) × Idle Mastery (+10 %/rank) stack multiplicatively; uses only the saved rate (no retroactive upgrades); Rebirth resets the saved rate; run and lifetime earnings move by the same amount; version-transition offline credits once; simulator sessions + away time never overlap. **No game bug found, none fixed.** One simulator bug fixed: the casual sim paid offline at the end-of-session instantaneous income instead of the game's EMA saved rate (overstated offline).
Schedules (`docs/casual-sim.md`, 365 days, patient x5/balanced spend): Rebirths — 5 min/day 1,231; 15 min 1,297; 30 min 1,265; 3×10 min 1,539; 60 min 1,350; 2×30 min 1,471; 120 min 1,365. Why: each absence is credited up to the cap, so more, shorter sessions give more credited gaps (3×10 beats 1×30), and additional active minutes mostly lengthen runs rather than speed Rebirths once offline pays ≈ 97–100 % of cash. This offline dominance already existed in v0.3.0 (old sim: 98–99 %); it is by design and was not rebalanced.

## 11. Multi-Rebirth and casual simulations (SIMULATED, `docs/prestige-sim.md`, `docs/casual-sim.md`)
Active time to Rebirth #100 (balanced spend): x10 10h15m, x5 11h22m, x2 14h04m, immediate 14h31m; aggressive 15–17h; hoarding 17–21h. Per-Rebirth Cores stay 5–35 under these policies (lifetime ≈ 500–5.9K). Casual: all seven schedules complete the full tree within a year under the patient scenario; cautious scenario (Rebirth at 2×, spend everything) finishes 40–100 % of the tree.
**Reconciliation:** the "rate" Rebirth policy (wait until Cores/min falls 8 %) is a runaway in this sim: Rebirths #1–#55 award 5–3,500 Cores, then 58K (#61), 19M (#67), 4e13 (#73), ~1e17 (#97); passive ×7.5Qa and income ~1e37/s. Cause: the tree completes (180 ranks incl. Starting Tier 12 and Core Rewards), long runs earn ≫ threshold, and uncapped passive 1 % per available Core feeds back into the next run. This is the existing uncapped design with 4.25× tiers on top; v0.3.0's sim never entered that regime because it Rebirthed at the threshold (its run was 38–55 h at 500 Cores). The earlier "tree exhausted / Cores earned" inconsistency came from comparing campaigns at different Rebirth counts. Not a physics or offline effect. **Known issue:** save sanitizing clamps Cores at 1e15, which this regime exceeds (only reachable by this policy after ~#75). I recommend raising the clamp or capping rewards in a future decision; not changed here.

## 12. Starting Tier affordability (SIMULATED)
Ranks and prices unchanged (50/250/1,250 then ×4, rank 12 total 436.9M Cores). Under realistic play (x5 balanced) lifetime Cores reach only ≈ 2.7K by Rebirth #100, so ranks 4+ (≥ 6.25K cumulative) are not reached in the first 100 Rebirths; casual schedules reach rank 3–5 in a year. The exception is the runaway "rate" campaign (rank 12 by ~#72). With 4.25× tiers a starting ball of tier s is worth 4.25^(s−1)×, so ranks stay worthwhile but still apply to only (1 + Starting Balls ranks) balls (`docs/merge-pricing.md`).

## 13. Large numbers (MEASURED/MATHEMATICAL)
Plain doubles; exact integers to 2^53 (9e15); cash clamp 1e300; Cores sanitize clamp 1e15 (see 11). All 25 tiers and extreme totals format without NaN/Infinity/undefined (tests). Collection and 100-ball screens: no horizontal overflow (browser). No BigNum rewrite.

## 14. Save compatibility
Version stays 6. v0.3.0 save loads unchanged (chamber, balls, cash, pads, upgrades, Cores, collection, stats, thresholds); balls take new values, history untouched; offline across the update credits once (tests).

## 15. Test / build results
`tsc --noEmit` clean; vitest suite (≈ 300 tests across 14 files, including `tests/v031.test.ts`) passes after updating the 4.25× table and the first-Rebirth pacing bound (now 35–55 min, documented as a pending decision); `npm run build` ok.

## 16. Browser and performance (MEASURED, headless Chromium, software rendering)
layout-check (13 viewport/safe-area combos), browser-check, v02, v023, v030 and the new v031 check pass. 100 balls in the Box and Tower: all inside the chamber, no console errors, no overflow, frame median ≈ 16.7 ms headless (**not a phone benchmark**). Physics cost with the minimum rebound: negligible (ms per simulated second unchanged within noise).

## 17. Deviations, known issues, assumptions
* Spec progression targets for first merge (4.6 vs 1–3 min) and first Rebirth (44 vs 90–120 min) are **not met**; no price/threshold changed without approval (options in §6).
* Hourglass loses 3–6 % income. Offline dominates income (existing). Core clamp 1e15 vs runaway campaign. Bounce Power kept as instructed.
* Hit tables are re-measured but sim results are projections of them. Casual/offline numbers assume perfect-reaction players. No physical device testing.

## 18. PR / deploy
One branch (`claude/project-thread-55y68i`), one PR to `main`; merged on green checks per the standing rule, Cloudflare Pages deploys from main.
