# Changelog

## 0.4.1 — Core Drop

### Rebirth
* **Core Drop**: confirming a Rebirth now locks the base Core reward (formula and Core Rewards modifiers unchanged) and the selected chamber, then opens a small Plinko-style board. Position one Core ball in the central release area (drag, tap, arrow keys or ◀ ▶) and drop it; it falls through seven rows of pegs into **10% | 7% | 4% | 2% | 4% | 7% | 10%** slots. Bonus Cores = `ceil(base × bonus)`, added to the same Rebirth (available + lifetime Cores). Continue completes the Rebirth with the existing reset.
* **Skip Core Drop** takes the minimum +2% (same rounding). The base reward is never at risk; no fees, retries or purchases.
* The board is a real, isolated physics simulation (own Matter engine, fixed 300×420 logical board, fixed 120 Hz step). The slot is wherever the ball falls; nothing is weighted or pre-selected. Measured on 20,000 simulated drops: 2% 41.4 %, 4% 29.4 %, 7% 18.8 %, 10% 10.5 %, average bonus 4.39 % (`docs/coredrop-bench.md`).
* Rebirth screen and confirmation show the base reward, the bonus range and the potential total, and separate guaranteed vs. maximum Cores / passive bonus.

### Safety
* Persistent Rebirth transaction (`state.pendingRebirth`): awaiting → committed → resolved → settled. The drop seed is drawn at lock time and the release position is saved before the ball moves, so refreshing never re-rolls; reloads restore the exact step (a committed drop is replayed deterministically). Settlement is one mutation + one save write; repeated taps, stale screens and a second tab cannot settle twice.
* While a Rebirth is pending the finished machine is frozen: no live or offline income, purchases, merges, skill purchases, ability activations, Auto Merge or new Rebirths. Confirming a Rebirth ends active abilities (cooldowns start) and stops Auto Merge at the moment the reward is locked; cooldowns keep running in real time during Core Drop. Offline time during Core Drop is credited to neither machine.

### Statistics
* New Core Drop section (drops / skips, landings per bonus, average landing and actual bonus, bonus Cores, highest bonus). Rebirth history entries record base reward, bonus, bonus Cores and played / skipped / fallback; older entries are unchanged.

### Saves (schema 9 → 10)
* Adds zeroed Core Drop statistics; no pending Rebirth. Nothing else changes; nothing is awarded retroactively.

## 0.4.0 — Overdrive

### Auto Merge (Idle branch)
* New permanent node **Auto Merge** (`idle_automerge`, prerequisite Offline Efficiency only), 10 ranks: one automatic merge every 60 / 30 / 15 / 10 / 5 / 2 / 1 / 0.5 / 0.25 / 0.1 s for 10 / 25 / 50 / 100 / 250 / 500 / 1,000 / 2,500 / 5,000 / 10,000 Cores (19,435 total). The reserved Auto Buy and Smart Machine slots now follow Idle Mastery and stay unavailable.
* Uses the same merge transaction as the Merge button (`mergeTier`): highest affordable pair, price revalidated, same per-tier counters and statistics.
* Settings sheet (tap the chamber's Auto pill or the node inspector): on/off (default **off**), minimum balls to keep, maximum resulting tier (or unlimited), and a cash reserve that accepts `250K`, `1.5M`, `2e9`, `1e12` and shows a preview. Status line explains why it is waiting (off, minimum balls, no pairs, maximum tier, not enough cash, reserve).
* Runs only while the game is open: no offline merges, no catch-up of missed intervals. Settings persist across reloads and Rebirths.

### Bulk purchasing
* ×1 / ×5 / ×10 / MAX for Add Ball, Add Pad, Upgrade Pad and every regular upgrade (one shared selector on the machine screen and the Upgrades screen). Prices are the exact sum of the individual prices; if fewer are affordable or allowed (capacity, max rank, pad slots), the affordable part is bought and the label says how many (for example "Add 3 Balls"). Pad upgrades go to the lowest pad first, exactly like repeated single upgrades. A purchase is re-planned at the tap and refused if its count or price changed.

### Abilities (new "Overdrive" branch)
* A fifth skill-tree branch with a free hub and four independent ability nodes, 10 ranks each, 10 / 25 / 75 / 200 / 500 / 1,250 / 3,000 / 7,500 / 20,000 / 50,000 Cores (82,560 per ability).
  * **Overdrive**: income ×(2 + rank) for 25 + 5 × rank s, cooldown 300 s.
  * **Gravity Surge**: gravity +(0.45 + 0.05 × rank) of baseline for 18 + 2 × rank s, cooldown 180 s (validated with real physics: `docs/surge-bench.md`).
  * **Critical Frenzy**: every hit is a critical for 10 + 5 × rank s, cooldown 300 s.
  * **Merge Madness**: merges cost (73 + 2 × rank) % less for 25 + 5 × rank s, cooldown 300 s.
* Value and duration are fixed at activation. Timers use wall-clock time and survive reloads; moving the device clock backwards never lengthens an effect. Rebirth ends running effects and starts their full cooldown. Offline income is never boosted, and the saved offline rate excludes ability effects (`docs/v040-offline.md`).
* Compact ability strip under the chamber (icon, remaining time or cooldown ring, locked state opens the tree), an "OVERDRIVE" chamber glow, struck-through merge price during Merge Madness.

### Statistics
* Automatic merges and their spending, activations per ability, ability active time, Overdrive earnings and bonus, Frenzy criticals, Madness merges and savings (shown once non-zero).

### Saves (schema 8 → 9)
* Additive: `abilities` (all locked/ready), `automation.autoMerge` (off), `abilityClock`, `settings.bulk` (×1). Nothing existing changes.

### Ball price growth: 25 % → 20 % (approved)
* Ball price is now `ceil(10 × 1.20^paidPurchasesThisRun)` (`CONFIG.balls.costGrowth`). 25 / 22.5 / 20 / 17.5 / 15 % were simulated first; 20 % was the recommendation and Ryan approved it after the main v0.4.0 release (`docs/REPORT-v0.4.0.md` §13–15). Still $10 first price, per-run purchase counting and Ball Discount. Save compatibility: no migration needed, the counter is unchanged.

### Tooling
* `src/sim/headless.ts` (the real Game class headless with a fake clock), `scripts/surge-bench.ts` (regenerates `src/core/measured-surge.ts`), `scripts/v040-sim.ts --part growth|extended|campaigns|abilities|casual|offline`, `scripts/v040-check.ts` (headless browser). Cache `infinite-bounce-v0.4.0`, `package.json` 0.4.0.

## 0.3.3 — Tier-Based Merge Economy

### Merging
* **Merge prices are per source tier.** The global "successful merges this run" counter no longer prices anything. Each source tier has its own counter: merging two Standard balls raises only the next Standard price, never Copper's or Amethyst's. All counters reset on Rebirth. Run and lifetime merge totals are kept for statistics.
* **Formula** (`CONFIG.merge`, data-driven stages): `ceil(basePrice(tier) × countGrowth(tier)^mergesOfThatTierThisRun × (1 − Merge Discount))`, minimum $1. Base price $25 for Standard, ×14 per tier through Ruby → Plasma ($13.45M for Amethyst → Ruby, $188.24M for Ruby → Plasma), ×10 per tier for Ruby–Inferno, ×6 per tier from Frost up. Within-tier growth is 10 % (Standard–Inferno) and 5 % (Frost and above). Seven curves × eight growth settings were benchmarked (`docs/REPORT-v0.3.3.md`).
* **One-tap Merge** now picks the highest-tier pair the player can AFFORD, so unaffordable higher pairs never block cheaper ones. With nothing affordable it is disabled and shows the cheapest pair's price. A tap performs exactly the merge the button showed, revalidated at that moment.
* **Merge button**: still "Merge", plus a one-line pair indicator (source dots › result dot, "T1→2") at the same button size. The tooltip explains per-tier prices, Statistics lists merges and the next price per tier, and the first-merge tip mentions per-tier prices.
* One merge engine (`mergeOptions` / `planMerge` / `mergeTier` / `executeMerge` in `src/core/actions.ts`) is shared by the button, the simulator and the planned v0.4 Auto Merge.

### Saves (schema 7 → 8)
* v0.3.2 saves have no per-tier history, so every per-tier counter starts at 0 for the run in progress (one-time benefit; nothing is attributed to Standard). The old global counter is dropped. Everything else is kept unchanged: cash, balls, merge totals, chamber, pads, upgrades, Cores, threshold, collection, chamber statistics, history and settings.

### Tooling
* `scripts/v033-sim.ts` (prices / playtest / grid / fresh / extended / inventories / campaigns), `scripts/v033-check.ts` (headless browser), `src/sim/mergecurves.ts` (benchmark candidates). The simulator tracks merges and merge spending per source tier. `LEGACY_GLOBAL_MERGE` / `legacyMergeCost` keep the old formula for comparisons only.
* Cache `infinite-bounce-v0.3.3`, `package.json` 0.3.3. 369 tests.

## 0.3.2 — Upgrades & permanent progression

### Regular upgrades
* **Merge** first price **$50 → $25** (`ceil(25 × 1.45^successfulMergesThisRun)`, growth, Merge Discount order, highest-pair selection, counter semantics and tutorial unchanged).
* **Gravity replaces Bounce Power**: 10 ranks, +5 % of baseline gravity per rank (`1 + 0.05 × regular + 0.05 × permanent`, max ×1.75), `$400 × 3.5^rank`. Real gravitational acceleration; ball mass untouched; the minimum rebound speed follows the effective gravity (same bounce height). **Compatibility adjustment:** the energized pad kick scales with √(gravity multiplier) so a kick lifts a ball to the same height (without it The Tower lost up to 55 % income at ×1.75 with 100 balls: `docs/gravity-compat.md`). Benchmarks in `docs/gravity-bench.md`.
* **Double Hit** (new): +1 pp per rank, 50 ranks, `$150 × 3.5^rank`. An independent roll per qualifying collision that repeats the final payout (critical included); no extra collision, impulse or recursion. New statistics: run and lifetime Double Hit counts; hits/crits count the physical collision once; a "×2" marker appears on the floating payout.
* Upgrade cards show rank / maximum / current / next effect / price.

### Permanent progression
* **Gravity** replaces the permanent Bounce Power node (`eng_bounce`: same id, prerequisites, prices, five ranks, spent Cores); +5 % baseline gravity per rank, additive with the regular upgrade.
* **Starting Tier 12 → 20 ranks** (tier 21 Antimatter at rank 20). Ranks 1–12 unchanged; ranks 13–20 cost 4× the previous rank (2× / 3× / 4× compared in `docs/v032-prices.md`).
* **Starting Balls 10 → 49 ranks** (50 starting balls). Ranks 1–10 unchanged (`ceil(3 × 1.85^r)`); ranks 11–20 continue ×1.85, 21–31 ×2.0, 32–49 ×2.4 (three curves compared). The start never exceeds the ball capacity (50 base, +10 per Capacity rank); the Rebirth preview and confirmation show count and tier ("32 × Cosmic (tier 20)").
* Rebirth threshold ($5M, +2 %/Rebirth), Core reward formula, passive bonus `1 + 1 % × available Cores`, the 10 % confirmation, offline rules and the 4.25× tier scaling are unchanged.

### Numbers
* New `src/core/numeric.ts`: doubles stay (exact below 2^53, 2^-52 relative precision above, `MAX_AMOUNT` 1e300); spending is never free at any magnitude; saves reject NaN / ±Infinity / negative / non-numbers. **The 1e15 Core clamp in save sanitizing is removed**, legitimate Core balances (and Core rewards, lifetime statistics, history) now survive save/load unchanged. No big-number library.

### Saves (schema 6 → 7)
* Bounce Power level L → Gravity rank `min(10, ceil(L/2))`; the paid value of the unrepresented levels is refunded once as cash (not counted as earnings) and a one-time notice explains it. Double Hit ranks and statistics start at 0. Everything else is kept (`docs/REPORT-v0.3.2.md` §4, §14).

### Tooling
* `scripts/gravity-bench.ts`, `gravity-compat.ts`, `v032-sim.ts` (fresh / prices / access / campaigns / casual), `v032-check.ts` (browser). The `src/sim/doublehit.ts` prototype stays only for the v0.3.1 tests; the simulator uses the measured Gravity factor table (`src/core/measured-gravity.ts`) and the exact Double Hit expectation. Focus Core-spending policies (Tier / Balls / combined) in the prestige simulator. The ROI reference strategy no longer idles for an out-of-reach best-ratio item.
* Cache `infinite-bounce-v0.3.2`, `package.json` 0.3.2.

## 0.3.1 — Progression & physics refinement

### Tiers
* **Tier value ratio 3× → 4.25×** (`4.25^(tier-1)`, fractional values unrounded, derived from the tier number everywhere: payouts, collection, merge preview). Tier 25 ≈ 1.2e15. A tier-2 ball is 4.25 ball-1 hits, a merged ball is worth ~2.1× its two parents (was ~1.5×). Benchmark in `docs/merge-benchmark.md`.

### Physics: minimum bounce energy (`docs/rebound-experiments.md`)
* A landing on an **upward-facing surface** (floor, slope, active pad; |normal.y| ≥ 0.35) that rebounds below the minimum is raised to it: surface-normal speed ≥ `sqrt(2·g·10 %·chamber height)·|ny|^0.5`. Stronger rebounds, tangential motion and ball–ball outcomes are untouched; ordinary surfaces never pay; pad cooldowns unchanged; at most one correction per ball per surface per 0.1 s.
* **Lateral recovery failsafe**: after 4 consecutive floor rebounds with tangential speed < 30 px/s, a seeded sideways impulse of 40–90 px/s. Emergency recycling is kept but is now essentially never needed (0.49 → 0.00 recycles/ball/min in sparse machines).
* Selected fraction 10 % (5/10/12/15/20 % compared on all nine chambers). No upgrade, no price.

### Economy
* No price, threshold, Core or Rebirth formula changed. With 4.25× tiers and the minimum rebound the first Rebirth now arrives after ~44 min (v0.3.0: ~104 min) and the first merge after ~4.6 min; the spec targets (first merge 1–3 min, first Rebirth 90–120 min) are **not** met and need an owner decision — alternatives measured in `docs/targets.md`, nothing shipped.

### Simulators and tooling
* Casual simulator now uses the game's real saved-rate EMA for offline credit, reset on Rebirth, plus 5-minute and 2×30-minute profiles. Measurement tool takes physics tuning, chamber, gravity and tier options and reports dead-floor time, pile-ups, income and recycling.
* New scripts: `rebound-experiment`, `rebound-select`, `merge-benchmark`, `merge-pricing`, `bounce-replacement`, `targets`, `v031-check`. `src/sim/doublehit.ts` is an evaluation prototype only (not wired into the game).
* Bounce Power is unchanged in this release; a Gravity / Double Hit replacement is recommended in `docs/bounce-replacement.md`.

### Saves
* **Schema stays at version 6** (tier values are derived, nothing stored changes). v0.3.0 saves load and play unchanged; no offline double credit across the update (tested). Cache `infinite-bounce-v0.3.1`.

## 0.3.0 — Chamber expansion

### Chambers (data in `src/physics/chambers.ts`)
* **Nine chambers**, fully data-driven (outline, pad slots in purchase order, unlock count, description): The Box (default, unlocked from the start, 13 pads), The Funnel (the v0.2 chamber, 11 pads, after 1 Rebirth), The Bowl (3), The Hexagon (5), The Diamond (10), The Hourglass (15), The Tower (25), The Trapezoid (40), The Octagon (50). Unlocks count completed Rebirths and are permanent.
* **Selection is part of Rebirth**: a picker on the Rebirth screen (free, applies to the next run, no switching mid-run, locked chambers visible with their unlock requirement, NEW marker on chambers the coming Rebirth unlocks). Machine screen shows the current chamber's name.
* **Per-chamber statistics** (runs, play time, cash, hits, highest tier, peak balls, fastest Rebirth, highest Core reward) on the Stats screen.
* Existing saves are moved to **The Funnel** and keep the active run; The Box is available to them as soon as they Rebirth (`meta.chamberAccess`).

### Balls
* **25 ball tiers**, value `3^(tier-1)`, each with a name and a visual identity that does not depend on colour alone (pattern, rings, orbiting sparks, trail). Tier 25 (Infinity) cannot merge. Tiers 1–8 keep their v0.2 names.
* **Ball Collection** screen (More → Ball Collection): permanent discovery of every tier reached by merging or Starting Tier.

### Permanent upgrades
* **Starting Tier now has 12 ranks.** Ranks 1–3 keep 50 / 250 / 1,250 Cores; each later rank costs 4× the previous (rank 12 total ≈ 436.9M Cores). The 3× / 4× / 5× candidates are compared in `docs/prestige-sim.md` and `docs/ECONOMY.md`.

### Economy recalibration
* First Rebirth threshold base **$15M → $5M** (growth 1.02^n unchanged) and a **$10 new-game grant** (only for fresh saves; `CONFIG.newGame.startingCash`) because the Box starts roughly 3× slower than the Funnel. See `docs/ECONOMY.md` ("Deviations"). Ball $10×1.25^n, merge $50×1.45^n and first extra pad $100 are unchanged. Migrated players keep the threshold stored for their active run.

### Save version 5 → 6
* New `meta.discovered`, `meta.chamberAccess`, `meta.chamberStats`, run chamber id. Migration from any older version; pad levels are kept by slot index.

### Tooling / docs
* Per-chamber physics measurement (`npm run measure`, `docs/physics-measurements.txt`, `src/core/measured.ts` keyed by chamber), `npm run chamber-report` (`docs/chambers.md`), chamber-aware `prestige-sim` / `casual-sim`, `scripts/v030-check.ts` browser flows. 271 tests. Cache `infinite-bounce-v0.3.0`.

## 0.2.3 — Economy & Core refinement

### Core bonus (the central change)
* **Passive income bonus = `1 + 0.01 × AVAILABLE Cores`** (was lifetime Cores). Uncapped, no diminishing return. Spending Cores lowers it immediately; lifetime Cores are now a statistic only. Purchases already made are never refunded or recharged; no history is rewritten.
* **Core purchase confirmation** when a purchase costs strictly more than 10 % of available Cores (exactly 10 % proceeds without a prompt). The dialog shows rank change, cost, Cores before/after, share of balance, multiplier before/after, the exact passive reduction and when the effect applies. Confirmation is bound to the displayed rank and revalidated (funds, rank) when pressed, so duplicate taps and stale dialogs cannot double-buy. Unaffordable purchases are impossible.
* Rebirth screen and stats label the bonus as depending on available Cores.

### Early prices (data in `src/core/config.ts`)
* Ball `ceil(10 × 1.25^paid)` · merge `ceil(50 × 1.45^merges)` (tier-independent, resets on Rebirth) · first extra pad $100 (later pads ×6.5 as before). Other upgrade prices unchanged. Starting balls from Head Start are not paid purchases (counter resets on Rebirth).
* First Rebirth threshold moved $10M → **$15M** (growth 1.02^n unchanged) because the cheaper start roughly tenfolds early speed; balanced simulated player ≈ 98 min. A run in progress keeps its stored threshold.
* Merge button reads "Merge" with the exact price; highest-tier eligible pair is still chosen automatically.
* One-time dismissible first-merge tutorial (persisted in the save across Rebirths; existing veterans never see it).

### Save version 4 → 5
* New `flags` (merge tutorial). Direct migration from v4 and older; veterans with merges recorded are marked as having seen the tutorial.

### Bounce Power
* Measured, retained unchanged. Harmful with few pads, marginal (+4–8 %) with 11. Recommendation in `docs/bounce-power.md`.

### Tooling
* `npm run bounce-bench`, rewritten `prestige-sim` (spend × Rebirth policy matrix) and `casual-sim` (patient / cautious). Cache `infinite-bounce-v0.2.3`.

## 0.2.2 — Machine refinement and long-term balance

### Machine
* **Pad layout rebuilt, bottom-up, 11 slots, no ceiling pads.** Purchase order: 1 bottom centre · 2 lowest right angled · 3 lowest left angled · 4 upper right angled · 5 upper left angled · 6 lowest right vertical · 7 lowest left vertical · 8 middle right · 9 middle left · 10 upper right · 11 upper left. Adjacent pads sit 4 px apart (never overlapping), every inactive slot shows its outline, Head Start "Starting Pads" fills the same order. Saves keep pad levels by slot index, so existing pads simply occupy the first N slots of the new order with their levels intact (no charge, no refund).
* **Physics:** pad kick 320 → 300, max speed 850 → 800 (gravity unchanged). The "moderate" 250 / 800 candidate piled up (up to ~40–50 % stationary balls with the new geometry) so it was tuned back toward the old values; see `docs/physics-comparison.txt`. New cross-pad payout cooldown (0.05 s) so a ball touching two adjacent pads at a seam cannot be paid twice. Hit-rate table (`src/core/measured.ts`) re-measured on the new geometry.

### Economy (re-calibrated after the geometry change, `docs/ECONOMY.md`)
* The new geometry (more, better-placed pads, fewer ceiling losses) roughly doubled-to-tripled early hit rates: 25-minute income would have been $246/s and $70K earned (v0.2.1 target band: $10–50K, $30–100/s). Prices were raised modestly to bring it back: ball `24 × 1.3^n` (was 18 × 1.25^n), pad `150 × 6.5^(n−1)` (was 150 × 5.5^(n−1)), Ball Value upgrade base 300 → 450, Pad Efficiency 600 → 900. Tier ×3, pad level ×2, merge pricing and every upgrade effect unchanged. Fresh save at 25 min: ≈ $22K earned, ≈ $90/s, 3 pads, 7 merges.

### Rebirth
* **Growing threshold:** requirement for Rebirth #n+1 is `ceil(10,000,000 × 1.02^n)` run earnings (was a fixed $7.5M). The first Rebirth moved to $10M because the new geometry roughly doubles early hit rates (see Economy below); first Rebirth ≈ 95 min for the balanced simulated player. Reward formula unchanged: `floor(5 × sqrt(runEarnings / currentThreshold) × (1 + 0.1 × Core Rewards rank))`; passive bonus `1 + 0.01 × lifetimeCores`. No caps, cooldowns or minimum-time penalties.
* The active run's threshold is stored in the save (`meta.currentThreshold`); a threshold change never moves the goalposts mid-run, and the new schedule applies from the next Rebirth. History entries record the threshold they were made under.
* Rebirth screen shows run earnings, this requirement, reward, unspent Cores before/after, lifetime Cores before/after, passive bonus before/after, run duration, Rebirth number and the next requirement. The confirmation states what resets / what is kept and the next threshold.

### Skill tree
* Explicit per-rank prices are supported (`costs: []` on a node). **Starting Tier 50 / 250 / 1,250 Cores (1,550 total), Starting Pad Level 75 / 375 / 1,875 (2,325 total)**; effects and max ranks unchanged.
* Rank price growth for formula-priced nodes 1.5 → 1.85 (early ranks stay cheap; whole tree 13.65K → 67.4K Cores) so completion takes months instead of weeks. Reasoning and simulation in `docs/ECONOMY.md`.
* Inspector additionally shows total Cores remaining to max; root-label overlap fixed (branch spacing 96 → 112).
* **Save version 3 → 4.** Purchased ranks are kept, nothing is charged retroactively, no Core balance can go negative. Historical spending is stored per node (`meta.nodeSpent`) and was rebuilt from the OLD price formula for v3 saves, so repricing never rewrites what a player actually paid. Imported/edited values are clamped to plausible price bounds.

### Stats / UI
* Statistics render run and lifetime values from one snapshot; lifetime can never display below the current run. Stats show the current run's Rebirth requirement. Header investigated for blur (no filter / backdrop-filter / mask / transform / opacity on any ancestor; verified at 2× DPR) — not reproducible; the solid header from 0.2.1 stays.

### Tooling
* `npm run prestige-sim` now compares configurations A–D and threshold growth 1.00–1.03; new `npm run casual-sim`, `scripts/physics-compare.ts`, richer `npm run measure` / `npm run bench` (bounce height, ceiling hits, stationary share).
* Cache name `infinite-bounce-v0.2.2`.

## 0.2.1 — Economy rebalance and cumulative merge costs

### Merging
* **Merge price now depends on merges completed this run, not on tier:** `ceil(250 × 1.35^runMergeCount × (1 − Merge Discount))`. Merging two Tier 1 balls costs the same as two Tier 5 balls at the same point in a run. Failed merges never advance the counter; Rebirth resets it; lifetime merge stats are kept; the permanent Merge Discount applies.
* One-tap Merge still merges the highest-tier pair (no lower-tier fallback needed); button shows selected tier, resulting tier, cost and affordability. Stats screen shows the next merge cost.
* Save version 2 → 3: adds `runMergeCount`, migrated from `run.merges` (0 if missing). Nothing is charged retroactively.

### Economy (`docs/ECONOMY.md`)
* Ball, pad, pad-level and regular-upgrade prices raised and scaled steeper; tier ×3 and pad level ×2 unchanged. First Rebirth threshold $50B → $7.5M. Fresh-save first Rebirth ≈ 1h45m; 25-min earnings ≈ $26K instead of $704M.

### Physics / pads
* Slower, more gravity-driven motion: pad kick 450 → 320, max speed 1050 → 850.
* Ceiling pads (slots 8–9) moved to the mid side walls; purchased pad levels are preserved. Hit-rate table re-measured.

### Fixes / tooling
* Stats: lifetime totals can never be below current-run totals (healed on load; all earning paths verified to record both).
* New `scripts/economy-report.ts`, rewritten `scripts/search.ts`, simulator now merges as a purchase category and samples richer checkpoints.
* Cache name `infinite-bounce-v0.2.1`.

## 0.2.0 — Rebirth

### New systems
* **Rebirth (prestige):** available when *run* earnings reach `PRESTIGE.threshold` ($50B, `src/core/config.ts`). Reward `floor(5 × sqrt(runEarnings / threshold) × (1 + Core Rewards))`. No cooldown, no rising threshold. Atomic, persisted immediately, bound to the displayed prestige count so repeated taps or stale dialogs cannot double-award.
* **Cores:** permanent currency. Every *lifetime* Core earned gives +1 % additive global income (`1 + 0.01 × lifetimeCoresEarned`); spending Cores never lowers it.
* **Skill tree** (`src/core/skillconfig.ts`, data-driven): free Rebirth root plus Income / Head Start / Engineering / Idle chains, 3 reserved (not purchasable) automation nodes. Rank price `ceil(base × 1.5^rank)`. Permanent, no refunds. Unlocks after the first Rebirth.
* **Offline:** base 50 % efficiency / 4 h, upgradeable to 100 % / 24 h, Idle Mastery up to ×1.5. Offline cash counts toward run earnings.
* **Ball capacity** 50 → up to 100; discounts have a $1 minimum price (nothing can become free).
* **Navigation:** Machine · Upgrades · Skills · Rebirth · More (Statistics, Settings). New prestige statistics and a bounded history (50 runs).

### Economy / physics
* One authoritative income formula (`hitMultiplier` / `hitValue` in `economy.ts`) shared by the game, tests and simulators.
* Physics tuned so 75–100 balls stay lively (ball restitution 0.92→0.96, shorter rest-kick / stuck / low-energy windows). 100 balls at 3 pads: slow fraction 60 % → ~4 %. Measured table regenerated (75/100 balls added); first upgrade now ~33 s instead of ~28 s.

### Saves
* `saveVersion` 2; v0.1/v0.1.1 saves migrate losslessly (empty meta; a run already over the threshold is immediately eligible; no retroactive Cores). Import validates ranks, prerequisites and Core accounting.

### Tooling / tests
* `npm run prestige-sim` (multi-prestige campaigns, writes `docs/prestige-sim.md/.json`), `npm run check:v02` (browser flows: pan/zoom/pinch, confirm, duplicate taps, migration, header regression on every screen).
* 145 unit tests (prestige, currency, tree, offline, migration, 50/75/100-ball physics).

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
