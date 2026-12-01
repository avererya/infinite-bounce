# Infinite Bounce v0.4.0 — Overdrive: consolidated report

Labels used throughout:

* **MEASURED**: automated tests, the real Game class run headlessly (`src/sim/headless.ts`), the headless Matter.js benchmark and headless Chromium. None of it ran on a physical phone.
* **SIMULATED**: the economy simulator (scripted buyers on the measured per-chamber hit tables, real game rules for prices, merges, Rebirth, Cores and offline income).
* **MATHEMATICAL**: closed-form arithmetic on the configured tables.
* **PROJECTION**: extrapolation from a simulation.
* **ASSUMPTION**: a modelling choice that is not verified.

Detail files:

* `docs/surge-bench.md` (Gravity Surge physics)
* `docs/v040-offline.md` (offline protection)
* `docs/v040-growth.md` and `docs/v040-extended.md` (ball growth)
* `docs/v040-campaigns.md` (multi-Rebirth)
* `docs/v040-abilities.md` (ability policies)
* `docs/v040-casual.md` (30/90/365 days)
* `docs/v040-browser.md` (browser and performance)
* Screenshots: `docs/screenshots/v040-*.png`

## 1. Implementation summary

* **Auto Merge**: a new node in the Idle branch with 10 ranks, from 60 s down to 0.1 s per merge. It costs 19,435 Cores to max and needs only Offline Efficiency. It has a settings sheet (on/off, minimum balls, maximum resulting tier, cash reserve) and a status line. It runs only while the game is open and never catches up missed intervals.
* **Bulk purchasing**: ×1 / ×5 / ×10 / MAX for balls, pads, pad upgrades and every regular upgrade. Prices are exact cumulative sums with partial fulfilment, and every purchase is re-planned and revalidated when the player taps.
* **Four abilities**: Overdrive, Gravity Surge, Critical Frenzy and Merge Madness, all at the spec's rank tables, durations and cooldowns. They use wall-clock timers with snapshots, survive reloads, are safe against clock changes, and Rebirth ends them.
* **New fifth skill-tree branch "Overdrive"**: a free hub with four independent ability nodes, at 82,560 Cores each.
* **Machine-screen ability strip**: four buttons plus a compact bulk selector in one 46 px row.
* **Offline protection**: the saved offline rate is fed a baseline income stream that excludes all ability effects. This was MEASURED with the real Game class.
* **Statistics**: new run and lifetime counters, listed in §18.
* **Save schema 8 → 9**: an additive migration, described in §20.
* **Ball growth investigation**: five growth rates simulated, a recommendation made (§14), and 20 % later shipped after approval.
* **Unchanged, as instructed**:
  * 25 tiers, 4.25× scaling and Standard-only purchases
  * The tier-based merge prices
  * Chambers, physics, Gravity, Double Hit and crits
  * Starting Tier (20) and Starting Balls (49), and Capacity
  * Every existing permanent price
  * The $5M threshold with +2 % per Rebirth, and the Core reward
  * The 1 % per available Core bonus and the 10 % confirmation
  * Offline caps, efficiency and mastery
* **Not implemented, as instructed**: Auto Buy, Smart Machine, Auto Rebirth, offline automation, automatic ability activation, new tiers or chambers, achievements, currencies, ads and microtransactions.

## 2. Auto Merge configuration and behaviour

| rank | interval | Core cost | cumulative |
|---|---|---|---|
| 1 | 60 s | 10 | 10 |
| 2 | 30 s | 25 | 35 |
| 3 | 15 s | 50 | 85 |
| 4 | 10 s | 100 | 185 |
| 5 | 5 s | 250 | 435 |
| 6 | 2 s | 500 | 935 |
| 7 | 1 s | 1,000 | 1,935 |
| 8 | 0.5 s | 2,500 | 4,435 |
| 9 | 0.25 s | 5,000 | 9,435 |
| 10 | 0.1 s | 10,000 | **19,435** |

* **Node and layout**: `idle_automerge` (`CONFIG.autoMerge`, `src/core/skillconfig.ts`). Its only prerequisite is Offline Efficiency rank 1. It sits on its own spur next to Offline Efficiency, so it does not need Offline Duration or Idle Mastery. The existing Idle chain (Efficiency → Duration → Mastery) and its prerequisites are unchanged. The two reserved slots (Auto Buy, Smart Machine) now follow Idle Mastery and stay unavailable.
* **One timer**: a single timer that higher ranks replace. Each interval allows at most one successful merge. The timer is advanced by real frame time inside the frame loop, so it stops whenever the loop stops (hidden tab or paused game). When an attempt fails, the timer simply waits for the next interval. Missed intervals are never banked: a long frame triggers at most one attempt (tested).
* **Same transaction as the Merge button**: every merge goes through `mergeTier` (`src/core/actions.ts`). That covers pair revalidation, the current per-tier price including Merge Discount and Merge Madness, affordability, the per-tier counter, run and lifetime merge statistics, and collection discovery. Auto Merge only adds its own restrictions, then picks the highest-tier affordable eligible pair and falls back to cheaper eligible pairs.
* **Manual merges** ignore all automation restrictions (tested).
* **No race conditions**: the game is single-threaded and the frame loop runs Auto Merge, ability expiry and UI purchases one after another. A manual tap is revalidated against the state at the moment of the tap (§4).
* **Offline**: there are no offline merges. Claiming offline income never runs Auto Merge (tested).
* **Rebirth and reload**: ranks, settings and the enabled flag persist. The execution timer resets.

## 3. Auto Merge settings and UI

* **Opening the settings**: tap the **AUTO** pill in the chamber's top-left corner, or "Auto Merge settings…" in the node inspector. The pill appears once the node is owned and reads `AUTO OFF`, `AUTO 0.1s` or a short wait reason. Its border and text both change with the state, so colour is not the only signal.
* **Enabled**: defaults to **off** when first unlocked.
* **Minimum balls**: 1 to the current ball capacity, default 1. Auto Merge never merges below this number and waits when the inventory is already at or below it.
* **Maximum resulting tier**: Unlimited (the default), or a tier shown with its name and number, for example "Gold (T3)". Gold allows Standard → Copper and Copper → Gold but never Gold → Emerald (tested).
* **Cash reserve**: accepts `750K`, `2.5B`, `1e12`, `1.5e3`, `1,000,000` and similar (`parseAmount` in `src/core/format.ts`).
  * Rejected inputs: negative, NaN, Infinity, empty, unknown suffixes and ambiguous forms such as `1e3K`.
  * A preview shows the interpreted amount ("Keeps $2.5B untouched"), and Apply stays disabled for invalid input.
  * With $1M cash and a $750K reserve, Auto Merge may spend at most $250K (tested).
* **Status reasons**: Disabled, No matching pairs, Insufficient cash, Cash reserve restriction, Minimum ball count reached, Maximum tier restriction, and Waiting for next interval. The status only appears in the sheet and in the pill, with no toasts, so it never floods notifications.

## 4. Bulk purchase behaviour and transaction safety

* **Selector**: one shared `settings.bulk` (×1 default, ×5, ×10, MAX), shown on the machine screen strip and on the Upgrades screen. It is persisted.
* **Planner (`planBulk`)**:
  * It walks the real per-unit price function (`priceBallAt`, `pricePadAt`, the upgrade and pad-level price functions) against a copy of the balance, subtracting with the existing safe `subtractAmount`. It is never a multiplication of the next price.
  * It stops at the first unaffordable unit, at ball capacity, at chamber pad slots, at max rank, or at `CONFIG.bulk.maxUnits` (10,000).
  * Because prices grow geometrically, even $1e300 plans finish quickly and never reach that limit (tested).
* **Partial fulfilment**:
  * With ×10 selected and cash for 4, the button reads "Add 4 Balls" with the exact total (browser check: "Add 4 Balls · $59", and the tap charged exactly $59).
  * With nothing affordable, the button is disabled and shows the next single price.
* **Pad upgrades**: units are planned one at a time on the lowest-level pad. The result is identical to pressing Upgrade Pad repeatedly (tested against a loop of `upgradeLowestPad`).
* **Discounts**: Ball Discount and the other existing discounts apply to every unit. Purchase counters advance per unit.
* **Execution (`executeBulk`)**:
  * It re-plans at the tap and buys only if the unit count and total still match what was displayed. Otherwise nothing is charged and the button redraws (tested, and in the browser).
  * Each unit is charged through the existing safe spend path, so there are no negative balances, no free purchases at large magnitudes, no capacity overflow, no duplicate charges and no invalid ranks.

## 5. Final Overdrive configuration

Income ×(2 + rank) for 25 + 5 × rank seconds, with a 300 s cooldown after the effect. Rank 1 is ×3 for 30 s; rank 10 is ×12 for 75 s. This is exactly the spec.

* **Scope**: it multiplies the live pad payout at the end of the existing chain (tier value, Ball Value, pad level, Pad Efficiency, crit, Double Hit, permanent income, available-Core bonus, Critical Frenzy). It does not touch starting cash, refunds, offline income or Core rewards.
* **Rebirth credit**: live Overdrive earnings count toward run earnings, so they count toward eligibility and the Core reward.
* **Visuals**: an amber double stroke pulses on the chamber outline, with one extra canvas stroke and no blur or particles. A "⚡ ×N income" badge shows in the chamber, and the button counts down.
* **Statistics**: "Earned during Overdrive" and "… of which Overdrive bonus". The bonus is computed exactly per payout as `payout × (1 − 1/multiplier)`, so the whole Overdrive income is never labelled as bonus.

## 6. Final Gravity Surge configuration and physics benchmarks

* **Configuration**: +(0.45 + 0.05 × rank) of baseline gravity, so +50 % at rank 1 and +95 % at rank 10. It lasts 18 + 2 × rank seconds (20 s to 38 s), with a 180 s cooldown. This is exactly the spec.
* **Combination**: the bonus is added to the regular + permanent sum relative to baseline (`1 + 0.05·regular + 0.05·permanent + surge`) and never multiplies it. Ranges:
  * Fresh machine: ×1.50 to ×1.95.
  * Maximum Gravity: ×2.25 to ×2.70.

**MEASURED benchmark** (`scripts/surge-bench.ts`, headless Matter.js):

* **Setup**:
  * All nine chambers.
  * 1 / 10 / 20 / 50 / 100 balls with low and high pad counts (9 cells).
  * Fresh, regular-5 and maximum Gravity, each with Surge ranks 1, 5 and 10.
  * 4 seeds × 40 s per cell after a warm-up.
* **Income** (qualifying hits per second, mean over chambers):
  * Fresh machine: **×1.34 (r1) to ×1.65 (r10)**.
  * At maximum Gravity: **×1.20 to ×1.36**.
  * Every chamber's mean is above ×1.10 in every case.
* **Cells below ×1.00**: 1 to 2 of 81 per case. Every one is a 1-ball / 1-pad Hourglass or Bowl machine (×0.76 to ×0.91), where a single ball's trajectory dominates and the 4-seed noise is large. No cell with 10 or more balls is below ×1.0.
* **Diagnostics from ×1.00 to ×2.70 combined gravity**:

  | measure | ×1.00 | ×2.70 |
  |---|---|---|
  | pad hits/s | 31.3 | 52.3 |
  | mean speed | 328 px/s | 367 px/s |
  | bounce height | 85 px | 47 px |
  | side-pad share | 25.7 % | 21.4 % |
  | pile-up | 7.5 % | 6.4 % |
  | stationary balls | 3.9 % | 2.0 % |
  | recycling | 0.051 /ball/min | 0.000 /ball/min |
  | escapes | 0 | 0 |
  | physics cost | 6.1 ms per simulated second | 7.3 ms per simulated second |

* **Minimum rebound**: it keeps working during and after the Surge. Boosts scale with gravity (15 → 34 per ball per minute). A transition test (control, then Surge, then after) shows the after-phase matching the control.
* **Decision**: the spec configuration is kept. No artificial income multiplier was added; the simulator uses the measured ratio table (`src/core/measured-surge.ts`).

## 7. Final Critical Frenzy configuration

* **Configuration**: the effective crit chance is **exactly 100 %** for 10 + 5 × rank seconds (15 s to 60 s), with a 300 s cooldown. It replaces the chance rather than adding to it, and the normal chance returns when it ends.
* **What does not change**: crit power (the existing multiplier) applies unchanged. Double Hit rolls independently, and a critical Double Hit repeats the critical payout. Overdrive stacks. Collision and payout cooldowns are unchanged. There are no new crit tiers (tested).
* **Statistic**: "Critical hits during Critical Frenzy".

## 8. Final Merge Madness configuration

* **Configuration**: a merge discount of (73 + 2 × rank) %, from 75 % at rank 1 to 93 % at rank 10. It lasts 25 + 5 × rank seconds (30 s to 75 s), with a 300 s cooldown.
* **Formula**: `max(1, ceil(raw × (1 − permanent) × (1 − ability)))`, with one final ceil on the unrounded tier price. For $1M, 50 % and 75 %, the price is $125K (tested).
* **Scope**:
  * It applies to manual and automatic merges, keeps per-tier counters and selection rules, and respects the Auto Merge reserve and restrictions.
  * It never makes a merge free and never discounts balls, pads or upgrades.
* **Display**: the Merge button shows the struck-through original price next to the discounted price.
* **Expiry**: if Madness ends between display and tap, the shown price no longer matches and nothing is charged (tested).
* **Statistics**: "Merges during Merge Madness" and "Saved by Merge Madness" (the exact difference from the undiscounted price).

## 9. Ability stacking and timing behaviour

* **Timer state**: each ability stores `startedAt`, `activeUntil = start + duration` and `cooldownUntil = activeUntil + cooldown`, plus the value and duration snapshotted at activation. Upgrading a rank during an effect changes only the next activation (tested).
* **Stacking rules**:
  * Different abilities run at the same time.
  * An ability cannot re-activate while active or on cooldown (tested).
* **Wall-clock time**: effect and cooldown time both pass while the game is closed. A player who returns early gets the remainder of the effect live, and offline income for the closed period is never boosted.
* **Clock changes**: `abilityClock` stores the highest time seen. If the clock moves backwards, timers are shifted back by the same amount, so the remaining time can only shrink. Timestamps further ahead than duration + cooldown are capped, and invalid or NaN values are reset (tested).
* **Rebirth**: `endAbilitiesForRebirth` ends running effects and starts their **full** cooldown from that moment. Cooldowns already running are kept (tested, and checked in the browser: 299.6 s left after a Rebirth during Overdrive).
* **Core Drop**: this is meant to be called at the Rebirth lock step of the parallel Core Drop Rebirth flow (§25).
* **Maximum stacked live multiplier** (MATHEMATICAL with the measured Surge ratio): rank-10 Overdrive (×12) × Frenzy (×2.31 on the reference machine) × Surge (×1.37) = **×38**.

## 10. Overdrive skill-tree layout and pricing

* **Layout**: a free **hub** node (`od_hub`) on the diagonal between Income and Head Start. It is always owned and never purchasable, like the Rebirth core. The four ability nodes fan out from it at 0°, 30°, 60° and 90°. Each needs only the hub, so no ability needs another.
* **Pricing**: 10 / 25 / 75 / 200 / 500 / 1,250 / 3,000 / 7,500 / 20,000 / 50,000 Cores per ability. That is 82,560 each and 330,240 for all four, or **349,675 Cores** together with Auto Merge (MATHEMATICAL, and tested). The pricing structure is unchanged.
* **Presentation**:
  * The branch label is "Overdrive" in amber.
  * No node circles overlap at the default zoom (30 nodes, browser check), and node centres are at least 100 tree units apart (test).
  * Existing branches are untouched and pan and zoom still work.
* **Inspector**: shows current and maximum rank, current and next effect, duration, cooldown, next price and remaining cost to max. The existing Core spending confirmation applies:
  * 10 of 120 Cores (8.3 %) buys directly.
  * 25 of 110 Cores (22.7 %) asks for confirmation.
* **Price assessment** (SIMULATED, §16 and §17): rank 1 is affordable soon after the first Rebirths. Ranks 8 to 10 are far-future goals: 82,560 Cores is about 11× the lifetime Cores a campaign holds at Rebirth #250. The spec's intent of "meaningful early unlocks and ambitious late-game goals" is met, and nothing indicates a substantial problem, so prices are unchanged.

## 11. Ability interface screenshots and mobile layout results

**Chosen layout**: a single 46 px row, `#abil-bar`, directly under the chamber and above the purchase buttons. It holds:

* Four ability buttons with an icon, a short name or timer, and a conic cooldown ring.
* A compact ×1 / ×5 / ×10 / MAX selector on the right.

**Button states**: locked is muted with a lock glyph, and tapping it opens the tree at that node. Ready shows "GO". Active is filled and shows the remaining seconds. Cooldown is dimmed with a ring and the remaining time. Every state has its own text, not only a colour, and an accessible name such as "Overdrive: active, 39 seconds left". Activation fires on a click, so a scroll gesture does not trigger it.

**Effect on chamber size** (MEASURED, headless Chromium, emulated touch phones; not physical devices):

| viewport | chamber v0.3.3 | chamber v0.4.0 | change | ability button width | overflow |
|---|---|---|---|---|---|
| 320×568 | 343 px | 297 px | −13.4 % | 43 px | no |
| 360×640 | 413 px | 367 px | −11.1 % | 53 px | no |
| 375×667 | 440 px | 394 px | −10.5 % | 51 px | no |
| 390×844 | 608 px | 562 px | −7.6 % | 55 px | no |
| 393×852 | 616 px | 570 px | −7.5 % | 55 px | no |
| 414×896 | 659 px | 613 px | −7.0 % | 61 px | no |
| 430×932 | 694 px | 648 px | −6.6 % | 65 px | no |

The header, navigation, cash and income display, purchase buttons and Merge button are unchanged (the header blur was not investigated, as instructed).

Screenshots:

* `docs/screenshots/v040-machine-320.png`
* `docs/screenshots/v040-machine-390.png`
* `docs/screenshots/v040-abilities-active.png`
* `docs/screenshots/v040-bulk-max.png`
* `docs/screenshots/v040-automerge-panel.png`
* `docs/screenshots/v040-tree.png`
* `docs/screenshots/v040-perf-100.png`

## 12. Offline income protection

* **Architecture**: `RateTracker.tick(dt, earned, baseline, exclude)` keeps two streams.
  * The HUD rate uses real earnings.
  * The EMA that becomes the saved offline rate receives the **baseline** stream, built in three ways:
    * Overdrive is divided out of each payout.
    * Every Critical Frenzy hit is replaced by the payout the same hit would have had under the normal crit expectation (`expectedCritFactor`).
    * Seconds with Gravity Surge active, plus 3 s of settling, are left out entirely because a collision-rate change cannot be separated hit by hit.
  * Merges completed during Merge Madness are real, permanent machine improvements and do count. Offline income is computed from the saved rate only, with no ability term.
* **Validation** (MEASURED, `docs/v040-offline.md`):
  * The real Game class runs with real physics at 60 Hz on a fake clock.
  * 3 chambers × 3 seeds × 5 cases. Each run plays 30 s, activates the abilities, then plays 90 s more, then reads the saved rate.
  * Live earnings vary a lot between cases: all abilities earned ×19 to ×24 the no-ability case.
  * The saved offline rate stayed at **×0.89 to ×1.07** of the no-ability machine in every case. Overdrive alone gives ×1.00 exactly.
  * The remaining spread is ordinary physics noise once a trajectory differs.
* **Conclusion**: an equivalent permanent machine claims comparable offline earnings whether or not abilities were active when it was saved.
* **Unchanged**: offline caps, efficiency, mastery and the eligibility rules.

## 13. Ball purchase growth comparison

SIMULATED (`docs/v040-growth.md` for 120 min runs and `docs/v040-extended.md` for 8 h runs):

* **Rates compared**: 25 / 22.5 / 20 / 17.5 / 15 % growth with $10 first price, Ball Discount and per-run purchase counting kept.
* **Coverage**: The Box, Funnel and Tower; buyers balanced / balls / merge / pads / ROI with Auto Merge off; Auto Merge with minimum 1 / 10 / 20 / 30, plus a Tier 6 limit and a 60 s-of-income reserve.
* **Fresh save** (mean of three chambers):

  | variant | metric | 25 % | 22.5 % | 20 % | 17.5 % | 15 % |
  |---|---|---|---|---|---|---|
  | balanced | avg balls | 4.2 | 4.4 | 4.5 | 5.1 | 4.8 |
  | balanced | income at 2 h | ×1.00 | ×1.22 | ×1.42 | ×2.83 | ×8.81 |
  | balanced | income at 8 h | ×1.00 | ×1.08 | ×1.63 | ×6.65 | ×6.95 |
  | balanced | first Rebirth eligibility | 24.3 m | 23.6 m | 22.3 m | 21.8 m | 20.3 m |
  | pads | income at 2 h | ×1.00 | ×2.02 | ×2.70 | ×3.71 | ×8.01 |
  | ROI | income at 2 h | ×1.00 | ×1.03 | ×1.00 | ×7.26 | ×3.08 |

* **Rebirth #5 machine with Auto Merge rank 3** (a buyer that never merges by hand):

  | variant | metric | 25 % | 22.5 % | 20 % | 17.5 % | 15 % |
  |---|---|---|---|---|---|---|
  | AM min 1 | avg balls | 4.7 | 4.9 | 5.9 | 6.7 | 8.9 |
  | AM min 20 | avg balls | 19.9 | 20.0 | 20.2 | 20.7 | 21.9 |
  | AM min 20 | first Rebirth | 21.9 m | 18.9 m | 16.3 m | 14.5 m | 12.8 m |
  | AM min 30 | avg balls | 28.9 | 29.2 | 29.4 | 29.8 | 30.6 |
  | AM min 30 | first Rebirth | 33.0 m | 27.4 m | 23.4 m | 19.2 m | 16.1 m |
  | AM min 10 + 60 s reserve | avg balls | 31.1 | 36.5 | 44.0 | 51.6 | 55.1 |

* **Long-term** (campaign, Rebirth at 5× the minimum reward, hours of active play to #250): 10.0 / 9.4 / 8.8 / 8.5 / 8.2 h without new features, and 8.9 / 8.3 / 7.7 / 7.6 / 7.2 h with Auto Merge and abilities. Lifetime Cores at #250 are flat (7.8K to 8.1K).
* **First Tier 7** (Box, fresh, balanced): 59.6 m at 25 %, 40.3 m at 20 % and 33.8 m at 15 %. Tier 8 appears within 2 h only at 15 %.

## 14. Recommended ball purchase growth rate (NOT implemented)

**Recommendation: 20 %.** Approved by Ryan after the first v0.4.0 release and shipped in a follow-up PR (`CONFIG.balls.costGrowth` 1.25 → 1.20). All other numbers in this report were simulated at 25 % growth unless a table says otherwise.

* **Gain**: it is the lowest rate whose gains are steady rather than threshold jumps.
  * Income is ×1.0 to ×2.7 at 2 h and ×1.1 to ×5.1 at 8 h, depending on the buyer.
  * The first Rebirth comes about 2 min earlier on a fresh save.
  * Reaching #250 takes about 12 % fewer active hours.
* **Biggest beneficiaries**: players who keep a large machine with the new Auto Merge minimum ball setting. With minimum 30, the first Rebirth drops from 33 to 23 minutes, so a populated machine costs much less progress.
* **Why not lower**: at 17.5 % and 15 % several buyers jump ×3 to ×15 in income because cheap balls let them reach an extra tier hours earlier (Tier 8 appears inside 2 h at 15 %). That makes advanced tiers too easy, which is the risk the spec named.
* **Why not 22.5 %**: it is safe but changes little (×1.03 to ×1.2 for most buyers).
* **Approval**: given. The change is one line: `CONFIG.balls.costGrowth` 1.25 → 1.20. The one existing test that pinned the old 25 % behaviour ("never holds 10 balls in 2 h") was relaxed; the existing ball-price test now expects $10 / $12 / ceil(10 × 1.2⁴).

## 15. Machine population findings

* **Price growth is not the main population lever** (SIMULATED). Without Auto Merge, every buyer that merges whenever it can averages **4 to 5 balls** at every growth rate. The balls-first and pads-first buyers average about 9. Even at 15 % growth they spend more than 10 balls in only 0 to 23 % of the time, and never more than 20. Cheap tier-1 merges convert new balls into fewer, higher balls almost immediately.
* **The Auto Merge minimum ball count is the effective lever**: minimum 20 holds about 20 balls and minimum 30 about 29 to 30. It costs income per run at 25 % (first Rebirth 33 min instead of 12 min with minimum 1), and a cheaper growth rate recovers most of that (§14).
* **A cash reserve inflates the population** (31 balls at 25 %, 55 at 15 %) because merges are throttled while balls keep being bought. That costs income (×0.4 to ×0.9) and is not a recommended setting.
* **Capacity is never reached** in 2 h or 8 h runs by any scripted buyer (the "time to capacity" columns are empty).
* **Assumption**: these are scripted buyers that merge greedily. A real player who likes a busy machine can now keep one with Auto Merge's minimum ball setting, which did not exist before.

## 16. Fresh-save and multi-Rebirth progression results

SIMULATED (`docs/v040-campaigns.md`): continuous active play with a balanced buyer that keeps merging by hand, aggressive Core spending on the cheapest available node, and chamber "best". Abilities are used "immediately whenever ready". Auto Merge uses minimum 1 with no limits.

**Rebirth at 5× the minimum reward** (cumulative active hours):

| mode | #1 | #10 | #25 | #50 | #100 | #250 | #500 |
|---|---|---|---|---|---|---|---|
| none | 0.9 | 2.7 | 4.2 | 5.4 | 6.9 | 10.0 | 14.3 |
| Auto Merge only | 0.9 | 2.7 | 4.2 | 5.4 | 6.7 | 9.3 | 13.9 |
| abilities only | 0.9 | 2.7 | 3.9 | 5.1 | 6.4 | 9.4 | 13.8 |
| both | 0.9 | 2.7 | 4.0 | 5.0 | 6.2 | 8.9 | 13.5 |

**Rebirth as soon as eligible**: #100 takes 10.7 → 10.2 h, #250 takes 18.2 → 16.7 h and #500 takes 31.3 → 27.2 h with both features.

**At #500 the campaign owns**:

* Ability ranks summing to 20 (of 40).
* Auto Merge rank 6.
* About 600 ability activations and 1,700 automatic merges over the campaign.

**Interpretation**: the new features shorten long campaigns by about 6 to 13 %. They help, but they are not mandatory. Early progression up to #10 is unchanged because nothing new is affordable before the first Cores.

**Casual (30 / 90 / 365 days)**: see the table below, from `docs/v040-casual.md`.

Daily sessions with the rest of each day offline under the real offline rule. The saved rate excludes abilities. Each player uses a balanced buyer, Rebirths at 5× the minimum reward and spends Cores in a balanced way. In every mode the ability and Auto Merge nodes are bought; the "no … use" rows never press them or switch Auto Merge on.

| player | mode | day 30: Rebirths · lifetime Cores | day 90 | day 365 | offline share of earnings |
|---|---|---|---|---|---|
| 15 min/day | no ability or Auto Merge use | 709 · 34.65K | 994 · 90.87K | 1,379 · 234.5K | 99 % |
| 15 min/day | Auto Merge, abilities every 10 min | 783 · 44.41K | 1,030 · 98.88K | 1,430 · 197.25K | 99 % |
| 15 min/day | Auto Merge, abilities every 30 s | 796 · 39.89K | 1,076 · 83.46K | 1,446 · 150.84K | 98 % |
| 30 min/day | no ability or Auto Merge use | 845 · 39.39K | 1,048 · 76.47K | 1,373 · 160.38K | 99 % |
| 30 min/day | Auto Merge, abilities every 10 min | 877 · 45.52K | 1,090 · 80.92K | 1,441 · 135.72K | 98 % |
| 30 min/day | Auto Merge, abilities every 30 s | 900 · 46.35K | 1,127 · 74.46K | 1,473 · 121.86K | 97 % |
| 60 min/day (2 sessions) | no ability or Auto Merge use | 972 · 54.2K | 1,163 · 86.53K | 1,547 · 133.2K | 97 % |
| 60 min/day (2 sessions) | Auto Merge, abilities every 10 min | 985 · 53.61K | 1,210 · 83.94K | 1,552 · 117.13K | 95 % |
| 60 min/day (2 sessions) | Auto Merge, abilities every 30 s | 1,034 · 55.52K | 1,253 · 83.14K | 1,554 · 105.73K | 93 % |

**What the casual table shows:**

* For casual players, more than 93 % of earnings are offline, and offline income is never boosted. The new features add only **+1 to +12 % more Rebirths** by day 30 and +0 to +5 % by day 365, so idle players are not left behind.
* By day 365 every profile owns about 28 to 32 of the 40 ability ranks and Auto Merge rank 8 to 10. That is a PROJECTION from the simulator.
* **Lifetime Cores on day 365 are lower** with more active use, even though there are more Rebirths. A plausible cause is that faster, more frequent Rebirths at a lower reward each change how the balanced Core spender splits its Cores. This hypothesis is unverified and listed in §25.

## 17. Active versus idle gameplay comparisons

SIMULATED (`docs/v040-abilities.md`).

**A fixed machine over 60 min** (no purchases, 50 mixed balls, The Box, 7 pads):

| policy | rank 1 | rank 5 | rank 10 |
|---|---|---|---|
| occasional (every 10 min) | ×1.24 | ×2.25 | ×4.60 |
| engaged (every 30 s) | ×1.39 | ×2.84 | ×4.17 |
| immediately whenever ready | ×1.29 | ×2.29 | ×4.42 |

**Average over one effect + cooldown cycle** (MATHEMATICAL with the measured Surge ratio):

| ability | rank 1 | rank 10 |
|---|---|---|
| Overdrive | ×1.18 | ×3.20 |
| Critical Frenzy | ×1.06 | ×1.22 |
| Gravity Surge | ×1.02 | ×1.07 |

The occasional player beats the engaged one at rank 10. Checking every 10 minutes activates everything at once, and Overdrive and Frenzy multiply each other.

**On a growing machine over 60 min** (real campaign states after Rebirth #25 / #100 / #250):

| policy | rank-1 abilities | rank-10 abilities |
|---|---|---|
| occasional | ×1.24 to ×1.35 | ×6 to ×29 |
| engaged | ×1.6 to ×2.4 | ×8 to ×39 |
| all four together | ×1.6 to ×2.1 | ×14 to ×77 |

Abilities compound with purchases.

**Merge Madness has little cash value**:

* Its savings are $0.1M to $175M per hour, against Overdrive bonuses of $0.3T to $3.7Qa. Merge prices are small next to late income.
* The "reserve Madness for expensive merges" policy (planned merge costing at least 3 minutes of income) **never triggered**: no simulated merge ever cost that much.
* This is a design finding, not a bug. Madness is most useful early in a run and for players who hold cash. Ryan may want to revisit its role later, and nothing was changed.

**Opportunity cost** (rank 1 of all four abilities costs 40 Cores):

| after Rebirth | available Cores | 40 Cores as share | passive bonus effect |
|---|---|---|---|
| #25 | 20 | 200 % | not affordable |
| #100 | 55 | 73 % | ×1.55 → ×1.15 |
| #250 | 188 | 21 % | ×2.88 → ×2.48 |

* Even at rank 1, an engaged player's Overdrive (×1.18 average) beats that lost passive bonus, but an idle player would lose income by buying abilities they never press.
* **Active play is rewarded, not required**: the campaign without any new feature reaches #500 in 14.3 h against 13.5 h with both.
* **No degenerate strategy or numerical failure** was found. Large stacked multipliers (×38 live) are bounded by durations and cooldowns. The Core economy was not changed.

## 18. New statistics

Run and lifetime values, each shown only once it is non-zero, to avoid crowding the screen:

* Automatic merges
* Auto Merge spending
* Activations per ability (×4)
* Total ability active time
* Earned during Overdrive, and "… of which Overdrive bonus" (exact difference from the unboosted payout)
* Critical hits during Critical Frenzy
* Merges during Merge Madness
* Saved by Merge Madness

Automatic merges also count in the existing merge totals. **No Gravity Surge income figure is shown**, because it cannot be measured reliably per hit (§12). Existing statistics and history are unchanged.

## 19. Numerical safety findings

* All new spending goes through the existing `spend` and `subtractAmount` path. Bulk plans are bounded to 10,000 units and are fast at $1e300 (tested).
* Ability multipliers are finite constants, so payouts keep the existing `MAX_AMOUNT` clamp. Madness keeps the $1 minimum.
* Reserve inputs reject NaN, ±Infinity, negative and ambiguous values. Saves reject invalid automation and ability values (tested).
* **No numerical failure** was found in any simulation (to #500, and in 8 h runs).

## 20. Save migration results

* **Schema 8 → 9** (`MIGRATIONS[8]` in `src/core/save.ts`) is additive. It adds:
  * `abilities`: all ranks 0, ready, no history.
  * `automation.autoMerge`: off, minimum 1, unlimited tier, $0 reserve.
  * `abilityClock`.
  * `settings.bulk`: ×1.
  * Zeroed new statistics.
* **Preserved**: everything else, including cash, machine, chamber, balls and tiers, pads, upgrades, permanent ranks, Cores, Core spending, collection, statistics, per-tier merge counters, threshold, history, offline data and settings (tested with a v8 save).
* No ability activations or automatic merges are invented.
* Ability timers and Auto Merge settings survive save and reload (tested and in the browser).
* Corrupt values are sanitized: a negative or NaN reserve becomes $0, an out-of-range minimum is clamped, an unknown tier means unlimited, and bad timestamps are reset to ready.
* **Coordination**: if the parallel Core Drop release merges first, this release takes schema 10 on top of it (§25, §26).

## 21. Automated test results

MEASURED: **411 tests pass** (17 files). That is 369 from v0.3.3 plus 42 new in `tests/v040.test.ts`, covering:

* Auto Merge: unlock, all ten intervals, enable and disable, highest pair, fallback, minimum balls, maximum tier, reserve, manual bypass, Madness, no duplicates, no catch-up, no offline merges, Rebirth and reload persistence.
* Bulk purchasing: exact sums, partial fulfilment, MAX, capacity, pad slots, max ranks, lowest-pad-first, discounts, $1e300, stale plans, shown price equal to charged price.
* Abilities: locks, rank tables, activation, expiry, cooldown, simultaneity, no self-stack, no early reactivation, snapshot on rank-up, reload during effect and cooldown, Rebirth during effect and cooldown, backwards clock, Overdrive payout, Frenzy chance, Double Hit, Surge additivity, Madness pricing, expiry during a transaction.
* Offline exclusion, with the real Game class headless.
* Save migration and sanitizing, and `parseAmount`.

Five existing tests were adjusted only for the new schema number, the newly real Auto Merge node and the fifth branch in the whole-tree cost band.

## 22. Build and type-check results

MEASURED:

* `npm run typecheck` (`tsc --noEmit`) is clean.
* `npm run build` succeeds: JS bundle 217.5 kB (70.0 kB gzip).
* Service-worker cache `infinite-bounce-v0.4.0`, package version 0.4.0.

## 23. Browser and performance results

MEASURED in headless Chromium with software rendering and emulated touch viewports (`scripts/v040-check.ts`, `docs/v040-browser.md`). **This is not physical iOS or Android testing, and no device test was performed.**

* All 7 viewports pass with no overflow (§11).
* Bulk labels and charges, the stale-plan refusal, ability states, reload and Rebirth timing, the Auto Merge sheet, status and persistence, the tree, the inspector and the Core confirmation all pass, with no console errors.
* **Stress run**: 100 balls, Auto Merge rank 10, all four abilities active (Gravity Surge rank 10 on top of maximum Gravity), and MAX bulk purchases, at 390×844 for 15 s.

  | frames | median frame | p95 frame | frames > 50 ms | auto merges | recycles (escape recoveries) | invalid balances | JS heap |
  |---|---|---|---|---|---|---|---|
  | 901 | 16.7 ms | 17.8 ms | 0 | 105 | 0 | none | 3.7 MB |

  The run is capped at the 60 Hz display rate.
* **Physics cost** (headless Node): 6.1 ms per simulated second at ×1.0 gravity and 7.3 ms at ×2.70 (§6).

## 24. Deviations from the requested design

1. **Overdrive hub node**: the fifth branch has a free, always-owned hub node so the four abilities can fan out independently, the same pattern as the Rebirth core. It costs nothing and cannot be bought.
2. **Auto Merge spur**: Auto Merge sits on its own spur from Offline Efficiency, and the reserved Auto Buy and Smart Machine slots moved to follow Idle Mastery. No existing node, prerequisite or price changed.
3. **When abilities and Auto Merge become available**: they unlock only once the skill tree is available, after the first Rebirth, because they cost Cores. Before that the ability buttons show as locked.
4. **Label wording**: bulk labels read "Add N Balls" and "Add N Pads" (the existing button wording) rather than "Buy N Balls".
5. **Gravity Surge income**: it is excluded from the offline EMA by skipping those seconds rather than correcting each hit (documented in §12). No Gravity Surge income statistic is shown.

## 25. Known issues and unverified assumptions

* **No physical-device testing.** All layout and performance figures are headless.
* **Simulated players are scripted.** They react perfectly to prices, and the ability policies are models of human behaviour (ASSUMPTION).
* **Merge Madness** has little economic value in the simulations (§17). This is a design note and nothing was changed.
* **The hand-made "intermediate" and "late" profiles** in `src/sim/v040sim.ts` turned out unrealistic, for example Rebirth-eligible within seconds. The ability study therefore uses real campaign snapshots (#25, #100, #250) instead, and the growth study uses fresh and early profiles only.
* **Lifetime Cores in the casual simulation**: on day 365, more active ability use gives more Rebirths but fewer lifetime Cores (§16). The cause is not analysed.
* **Gravity Surge cells below ×1.0** exist only for 1-ball / 1-pad Hourglass and Bowl machines, which is noise-dominated (§6).
* **Core Drop coordination**: a parallel Core Drop thread is changing the Rebirth flow and save schema. Before merging, main and open PRs are checked. If Core Drop merged first, this branch rebases on it, takes schema 10, and calls `endAbilitiesForRebirth` and the Auto Merge timer reset from its Rebirth lock step.

## 26. PR and deployment status

* **Branch**: `claude/project-thread-iky183`, delivered as one PR to `main`. Under the standing rule it is merged automatically once the checks are green, and Cloudflare Pages deploys `main` through the existing Git integration.
* **Core Drop**: when this PR was opened, `main` was still at v0.3.3 and the parallel Core Drop work had no open PR. This release therefore takes **save schema 9**. The Core Drop release rebases on it, takes schema 10 with an additive migration, and calls `endAbilitiesForRebirth` and the Auto Merge timer reset from its Rebirth lock step. Its thread has been told about the fields this release adds.
