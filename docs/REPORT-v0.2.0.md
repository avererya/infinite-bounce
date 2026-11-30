# Infinite Bounce v0.2.0 "Rebirth" — Report (superseded by REPORT.md for economy numbers)

Previous v0.1.1 report: see git history (`docs/REPORT.md` at 362dbcf). Full simulator tables: `docs/prestige-sim.md` / `.json`. All sim numbers are **simulated** (perfect-reaction buyer on the measured hit-rate table), not player data, and nothing was tested on a physical phone.

## 1. Feature summary
Rebirth (prestige) with Cores, a data-driven branching permanent skill tree (SVG, pan/zoom/pinch, bottom-sheet inspector), Head Start / Engineering / Income / Idle branches, upgradeable offline earnings, ball capacity up to 100, discounts with a $1 floor, a 5-slot nav (Machine, Upgrades, Skills, Rebirth, More→Stats/Settings), prestige stats and history, v1→v2 save migration, multi-prestige campaign simulator.

## 2. Final threshold and formula
* Eligible when **run** earnings ≥ `PRESTIGE.threshold` = **$50,000,000,000** (`src/core/config.ts`).
* `cores = floor(5 × sqrt(runEarnings / threshold) × (1 + 0.1 × Core Rewards ranks))`; `PRESTIGE.rewardScale = 5`, `PRESTIGE.incomeBonusPerCore = 0.01`.
* Passive bonus `1 + 0.01 × lifetimeCoresEarned` (spending never lowers it).
* **Why $50B, not the proposed $1M:** the v0.1.1 simulator reached $1M in ~9 minutes. With the measured physics (re-measured for 75/100 balls) and the first-prestige target of 30–60 min for a balanced buyer: threshold → balanced / merge-first first prestige: $1B 17m/45m, $10B 25m/55m, $30B 33m/63m, **$50B 38m/~69m**, $100B 47m/77m, $1T 1h51m. Ball-, pad- and pad-level-first buyers need 3–4 h at $50B (they are far weaker players in this economy). Only `threshold` changed; `rewardScale` stayed at 5 so the first prestige always pays 5 Cores. No other parameter was silently changed (physics tuning is listed in section 11).
* Note: another thread is slowing the base economy (first prestige target 90–120 min); it will recalibrate `PRESTIGE.threshold` against that curve using `simulateCampaign`.

## 3. Final tree configuration (`src/core/skillconfig.ts`)
Root *Rebirth Core* (free, automatic). Rank price `ceil(base × 1.5^rank)`. Each node needs ≥1 rank of the preceding node.
* **Income (green):** Ball Value +20 %/rank ×10 → Pad Income +15 % ×10 → Crit Chance +1 % ×10 (cap 100 % total) → Crit Power +0.25× ×10 → Global Income +25 % ×10 → Core Rewards +10 % ×10.
* **Head Start (blue, next-run):** Starting Cash +$100 ×10 → Starting Balls +1 ×10 → Starting Pads +1 ×5 → Starting Tier +1 ×3 → Starting Pad Level +1 ×3 → Free Upgrade Levels +1 ×5 (all clamped to capacity / 11 slots / max tier / max level).
* **Engineering (gold):** Ball Capacity +10 ×5 (→100) → Ball Discount 3 % ×10 → Pad Discount 3 % ×10 → Bounce Power +5 % ×5 (clamped, `maxBouncePower` 2.5) → Merge Discount 5 % ×10 → Upgrade Discount 3 % ×10 (all discounts ≤90 %, min price $1).
* **Idle (purple):** Offline Efficiency +5 % ×10 (50→100 %) → Offline Duration +2 h ×10 (4→24 h) → Idle Mastery +10 % ×5 (offline-only ×1.5) → reserved, not purchasable: Automatic Merging, Automatic Purchasing, Smart Machine.
* Within a category ranks add; Ball Value, Pad Income, Global Income and the Core bonus multiply with each other.

## 4. Core cost per branch (to max, `totalNodeCost`)
Income 6,490 · Head Start 984 · Engineering 5,580 · Idle 597 · **whole tree 13,650 Cores** (reserved nodes excluded). With 5 Cores per minimum prestige, a casual player (a prestige or two a day) needs weeks to months; an optimiser who prestiges every few minutes needs hours (see §6/§7).

## 5. Save migration
`saveVersion` 1→2: `MIGRATIONS[1]` adds an empty `meta`. Nothing is reset or charged; no retroactive Cores; a v0.1.x run whose `run.cashEarned` already exceeds the threshold is immediately eligible (not auto-prestiged). `sanitizeMeta` validates untrusted saves/imports: ranks only if prestiged, prerequisites enforced in tree order, unknown/reserved nodes dropped, `lifetimeCoresSpent` derived from ranks, unspent Cores capped at earned−spent, bounded history, loaded balls clamped to capacity. Corrupted saves fall back to the backup/new game (tested in the browser too).

## 6. Simulation results (`npm run prestige-sim -- --hours 10`)
Balanced buyer, balanced skill policy, **immediate** prestige: #1 at 38m (5 Cores), #5 at 2h10m (run 17m), #10 at 3h21m (12m), #25 at 5h22m (6m), #50 at 7h04m (2m49s), 1097 prestiges and 17.9K Cores at 10 h (all 171 affordable ranks bought, runs shrink to ~2 s).
Prestige policies (balanced/balanced, 10 h): immediate 17.9K Cores · ×2 min-reward 329K · ×5 min-reward 1.53M · "rate" (prestige once Cores/min drops 8 %) only 106 Cores (the policy is too eager to wait; it never gets runs short).
Purchase strategies (immediate): balanced 1098 prestiges · merge-first 11 · balls-first 2 · pads-first 3 · pad-levels-first 3.
Skill policies (balanced purchase, immediate): income-only 56.7K Cores/3011 prestiges, balanced 17.9K, head-start-only 165, engineering-only 115, idle-only 110 (income-first is the strongest because it feeds Core Rewards and the passive bonus).
Time to first threshold under permanent progress: no skills 38m · max Head Start 5m14s · whole tree maxed 10 s · maxed tree + 1M lifetime Cores 2 s.
Snapshots at prestige 1/5/10/25/50 and 1 h/5 h/10 h are in `docs/prestige-sim.md` (duration, Cores, Cores/min, multiplier, ranks, starting income, active income, offline potential). **The 24 h snapshot was not produced**: the immediate-policy campaigns blow up numerically (>1e30 income) and a 24 h run didn't finish in reasonable time; everything beyond 10 h is extrapolation and long-term balance is **not proven**.

## 7. Balance concerns (runaway analysis — please read)
1. **Short-run prestige farming is the dominant strategy once the tree is bought out.** Cores/min rises from 0.13 (#1) to ~1.8K because the per-prestige 5-Core floor is paid for ~2-second runs. There are no cooldowns/rising thresholds by design (spec), so this is expected, but it means the "weeks to months" tree is bought in hours by an optimising player, then the passive +1 %/Core grows without bound (17.9K Cores = ×179, 1.5M Cores = ×15.3K).
2. **Head Start + tree maxed** makes a run take ~10 s; combined with lifetime Cores 2 s. Starting Tier + Starting Balls is a large part of that (11 tier-4 balls and 6 lvl-4 pads at start).
3. **Core Rewards + lifetime bonus** is a positive feedback loop (more Cores → more income → bigger run → more Cores/prestige); with sqrt reward it is polynomial rather than exponential in prestige count, but at 1-minute runs it is still very fast.
4. **Max offline** (24 h × 100 % × 1.5) pays 36 "income-hours"; offline potential in the tables is the *maximum* and is far above what active play earns early.
5. Many balls vs merging: merge-first is still ~15× behind balanced in the early game, and ball-/pad-first never finish within 3 h at this threshold; discounts cannot make anything free ($1 floor).
**Proposed fixes (not implemented, need design approval):** (a) a soft reward floor/minimum-run-time scaling (e.g. Cores × min(1, runSeconds/300)); (b) make the threshold scale with lifetime Cores or prestige count (spec forbids by default); (c) diminishing returns on the passive bonus (e.g. 1 + 0.01×C^0.9); (d) cap Core Rewards at +50 %; (e) offline ceiling relative to active income.

## 8. Test results
* `npm test`: **145 tests pass** (35 new in `tests/prestige.test.ts`: eligibility, reward, resets/preservation, atomicity and duplicate-award guard, stale confirmation, Head Start semantics, Core accounting, prerequisites, pricing 1,2,3,4,6,8,12,18,26,39, reserved nodes, crit cap, capacity 100, discount floor, offline, migration incl. over-threshold run, corrupted/tampered metas; physics stability now includes 75 and 100 balls).
* `npm run typecheck` and `npm run build` clean.
* `scripts/v02-check.ts`: **all 57 browser checks pass** (5 viewports 320×568…768×1024 × every screen: header/nav intact; tree locked/unlocked; mouse-drag pan, wheel zoom, CDP two-finger pinch, reset view; node inspector + buy; ineligible/eligible Rebirth, cancel, confirmation, 5 rapid confirm taps → one award, reload persistence; corrupted save).
* `scripts/layout-check.ts`: all 14 viewport/safe-area configs pass with the 5-button nav. `scripts/browser-check.ts`: no console errors. Headless Chrome only; **not a physical phone**.
* One existing test threshold was loosened (first upgrade ≤30 s → ≤40 s) because the re-tuned physics lowers early hit rates slightly (first upgrade ~33 s).

## 9. Physics / render performance (`npm run bench`, this server CPU, physics only)
| balls | 6 pads ms/sim-s | 11 pads ms/sim-s | slow % (6 pads) |
|---|---|---|---|
| 50 | 3.9 | 3.5 | 0.7 |
| 75 | 6.1 | 5.8 | 1.4 |
| 100 | 11.6 (0.19 ms/frame) | 9.1 | 3.1 |
| 150 (unsupported) | 39.6 | 22.0 | 43 |
Real ball-ball collisions are kept; no ball escapes at any count. Physics tuning for 100-ball liveliness: restitution 0.96, rest-kick every 0.25 s at 260, stuck 1.0 s, low-energy 3 s. Render FPS in headless software Chrome is not representative of phones; 100-ball render on a real phone is **unmeasured**.

## 10. Known limitations
* 24 h campaign snapshots missing (see §6); campaign model assumes a perfect-reaction buyer and the stationary hit-rate table.
* Skill-tree node labels close to the root can overlap edges at the default zoom.
* No automation, active boosts, equipment, extra chambers, achievements (out of scope).
* Merge-first/ball-first/pad-first strategies are far weaker than balanced (carried over from v0.1.1).

## 11. Decisions and deviations
* Threshold $50B instead of the proposed $1M (see §2).
* Physics constants retuned (needed for 100 balls) and the measured table regenerated, affecting early pacing slightly.
* Passive Core bonus and everything else as specified; reserved automation nodes visible but not purchasable.
* Prestige sim runs one-factor-at-a-time around the balanced baseline by default (`--full` runs the full 100-campaign cross product, very slow).
* Coordination: the economy-rebalance thread will rebase on v0.2 and recalibrate; its `runMergeCount` must be reset in `performPrestige` and `mergeCostMultiplier` plugs into `getModifiers()` (v0.2 uses `priceMerge()` with the Merge Discount node).

## 12. Next steps
Decide on the farming mitigations in §7; recalibrate the threshold after the slower economy lands; real-device testing (header blur, 100-ball render); then automation nodes and active boosts.
