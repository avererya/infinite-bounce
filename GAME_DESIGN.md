# Infinite Bounce — Game Design

Living design document: confirmed decisions, implementation decisions/deviations, economy, measurements, and the future roadmap.

## 1. Pillars

1. Satisfying physics — it should be pleasant to just watch dozens of balls.
2. Reliable cash — every payout is a real, visible impact.
3. Meaningful progression — frequent early upgrades, long-term depth.
4. Mobile usability — portrait, thumb-reachable, large targets.
5. Save reliability — never lose progress; never double-pay offline.
6. No monetization of any kind.

## 2. Confirmed decisions (from the v0.1 brief)

* Balls are permanent assets; purchase cost scales with **balls purchased this run**; merging never lowers the count or resets cost scaling.
* Merging is voluntary, same-tier pair → next tier, frees a capacity slot. **Costs cash since v0.1.1** (§4). **No auto-merge.** One tap = one merge.
* Tier value = 3× previous (Standard $1 … Plasma $2,187). Ball sizes are identical across tiers.
* Capacity 50 (config), architecture tested to 100+ (see §6).
* Pad multipliers 1/2/4/8/16× and beyond (×2 per level). "Upgrade Pad" targets lowest level, ties → lowest slot index.
* Cash/hit = ball × pad × regular × permanent × boost × crit (permanent & boost = 1 in v0.1; hook is `getModifiers()` in `core/economy.ts`).
* Crit: 5 % chance, 2× payout, both upgradeable; crits only affect income, never physics.
* Offline: 4 h cap, 50 % of the saved representative rate, computed mathematically, persisted immediately.
* Regular upgrades will reset on prestige; individual pad levels and global Pad Efficiency are separate multiplicative systems.

## 3. Implementation decisions & deviations

| Topic | Decision | Why |
|---|---|---|
| Pad slots | **11** slots (brief: ~10–12). Activation order: bottom → lower diagonals → low walls → high walls → mid walls → upper diagonals. | Fits the chamber without crowding; the open centre stays unobstructed. |
| Starter pad | Bottom pad is wider (104 px vs 56 px). | A single 56 px pad gave ~0.28 hits/s for one ball, making the first minute sluggish. |
| Energized bounce | On a paid impact the ball gets an extra velocity kick along the pad's inward normal with ±8° jitter, scaled by √(Gravity multiplier) since v0.3.2 (it was Bounce Power before), then the global speed clamp. | Pads must "provide energized bounces" and sustain motion against inelastic ball-ball collisions. |
| Resting contact | A slow ball resting on a pad is popped (**unpaid**) every 0.5 s. Its fall back onto the pad is a normal paid impact if fast enough (≥ 60 px/s). | Without it, 50 balls pile up on few pads and stop circulating (measured: 50 balls / 5 pads → 54 % of ball-time nearly stationary; with it → 3 %). Income still requires a genuine impact; the cooldown (0.12 s per ball-pad pair) bounds it. |
| Recycling | Ball slower than 40 px/s for 1.6 s, slower than 120 px/s for 5 s, or outside the chamber → teleported to the dispenser. | Spec: recycle stuck / low-momentum / escaped balls. |
| Merge button (v0.1.1) | One tap merges the highest-tier affordable pair; fallback to lower tiers; disabled otherwise. No menu, no confirmation. | Brief §3 of v0.1.1. |
| Merge cost (v0.1.1) | `50 × 8^(T−1)` rather than the proposed `50 × 3^(T−1)`. | With ×3 the cost is a rounding error by the time tier-5+ merges happen (income is millions/s); ×8 keeps late merges a real purchase decision while T1→T2 stays $50. |
| Max tier | Config `tiers.maxTier = 8`. Value/name/colour generation already supports more. | Spec lists eight tiers; raising the constant is all that is needed to extend. |
| Representative rate | Bias-corrected EMA (τ = 60 s) of per-second income, persisted. Needs ≥ 30 s of sampled play before offline pays. | Stable vs. spikes; new saves earn nothing offline until they have history. |
| Offline trigger | On load and on tab-visible, `now − lastActive`; under 30 s ignored; negative time ignored and `lastActive` reset. `lastActive` is stamped in the same mutation as the award and saved immediately. | Prevents double claims across refreshes. |
| Persistent contact | Payout needs: ball–pad collision *start*, approach speed ≥ 60 px/s into the pad, and the per-pair cooldown. | Matches "no duplicate income from persistent contacts". |
| UI framework | None (vanilla DOM). | "Lightweight framework if appropriate" — five screens don't need one; bundle is 42 KB gzip including Matter.js. |
| PWA | Hand-written manifest + service worker (cache-first shell, network-first navigation). | Avoids a plugin dependency; tiny and auditable. |
| Number format | K M B T Qa Qi Sx Sp Oc No Dc, then scientific. | |
| Save format | JSON envelope `{v, savedAt, state}`; export = `IB1.<checksum>.<base64>`. Migrations table exists (`MIGRATIONS`), v1 only so far. Previous good save kept as a backup slot. | |

## 4. Economy

All values live in `src/core/config.ts`.

### Formulas
* Ball cost: `24 × 1.3^(ballsPurchasedThisRun)` (v0.2.2)
* Merge cost (any tier, v0.2.1): `ceil(250 × 1.35^runMergeCount × (1 − Merge Discount))` → $250, $338, $456, … (`CONFIG.merge`); counter resets on Rebirth. See `docs/ECONOMY.md` for the full v0.2.1 economy and simulation results (the numbers below are the superseded v0.1.1 economy).
* Pad cost (n-th additional pad): `150 × 6.5^(n−1)` (v0.2.2)
* Pad upgrade (level L→L+1): `1500 × 25^(L−1)` (v0.2.1); pad multiplier `2^(L−1)`
* Regular upgrade cost at level L: `baseCost × growth^L`

| Upgrade | Base cost | Growth | Effect per level | Cap |
|---|---|---|---|---|
| Ball Value | $3 | 1.9 | +30 % (additive: 1 + 0.30·L) | none |
| Pad Efficiency | $40 | 2.0 | +25 % | none |
| Gravity (v0.3.2; was Bounce Power) | $400 | 3.5 | +5 % of baseline gravity | rank 10 (+5 permanent ranks → max ×1.75) |
| Double Hit (v0.3.2) | $150 | 3.5 | +1 pp chance to pay a hit twice | rank 50 (50 %) |
| Critical Chance | $150 | 2.2 | +2 % (starts 5 %) | level 35 / 75 % |
| Critical Multiplier | $250 | 2.2 | +0.2× (starts 2×) | none |

### How the numbers were chosen
1. `scripts/measure.ts` runs the real physics and records total paid hits/second for 1…50 balls × 1…11 pads (150 s runs) and the share of hits per pad slot → `src/core/measured.ts` (sample: 1 ball/1 pad ≈ 0.4 hits/s; 50 balls/1 pad ≈ 20; 50 balls/11 pads ≈ 44).
2. `src/sim/simulator.ts` converts a game state into expected $/s from that table (`hits × mean ball value × Σ share·padMult × regular × crit`) and plays strategies second by second.
3. Costs were tuned by hand and by a throw-away random search against pacing targets; the final values were chosen by reading the simulator output, not just the search score.

### v0.1.1 merge-cost comparison (`npm run compare`, full output in `docs/compare-output.txt`)

Income $/s (cumulative earned) — free merging (v0.1) → `50×8^(T−1)` (v0.1.1):

| Strategy | 5 min | 15 min | 30 min | 60 min |
|---|---|---|---|---|
| merge-first | 43 (4.5K) → 5.7 (967) | 3.3K (504K) → 78 (18K) | 2.1M (279M) → 31.9K (5.0M) | 71M (54.8B) → 43.7M (21.1B) |
| balls-first | 7.2 → 7.2 | 264 → 264 | 19.8K → 19.8K | 290K → 290K |
| pads-first | 82 → 82 | 14K → 14K | 104K → 104K | 566K → 566K |
| pad-levels-first | 268 → 268 | 30K → 30K | 208K → 208K | 911K → 911K |
| balanced | 342 (11.5K) → 187 (9.8K) | 5.3M (588M) → 2.5M (275M) | 39M (20.4B) → 38M (17.1B) | 126M (180B) → 126M (169B) |

Run-earnings gates ($1M / $100M / $1B / $10B): balanced 8/12/17/25 min → 9/14/18/27 min; merge-first 17/28/34/45 → 27/38/45/55 min. Merge-first vs balls-first income ratio: 6×/12×/106×/245× → 0.8×/0.3×/1.6×/150× at 5/15/30/60 min.

**Reading:** the merge cost removes merge-first's lead through the first 30 minutes (merge-first now pays for each tier-up and falls behind a balanced player), and a balanced player is only mildly slowed (≈ 1 minute at each gate) — merging is still clearly worth buying. **It does not remove merge's compounding advantage in the long run:** by 60 minutes any strategy that keeps merging is ~150× ahead of one that never merges, because tier value is ×3 per merge and income is already in the millions per second when high-tier merges happen, so even 8×-growth costs are small. The "never merge" strategies reach 46–49 balls and keep growing, so many-ball play is viable but slower. Further rebalancing (steeper ball-value/tier structure, capacity-linked bonuses) would need the 3× tier progression changed, which was not approved. Note the gates above still arrive before the 30–60 min prestige target for a perfect-reaction balanced player: a $1B first-prestige gate ≈ 18 min, $10B ≈ 27 min, $100B ≈ 50 min in the simulator.

### Strategies simulated
`balls` (buy balls, merge only when full) · `merge` (merge immediately) · `pads` (new pads first) · `padlevels` (upgrade pads first) · `balanced` (even spend across categories, merges once ≥ 10 balls, now paying the merge cost) · `roi` (greedy income-gain per cost; a reference, myopic: it never buys pads).

### Results with free merging (v0.1 baseline; 120 simulated minutes, perfect-reaction players)

| Milestone (typical "balanced" player) | Target | Simulated |
|---|---|---|
| First affordable upgrade | 5–15 s | ≈ 8 s available (cheapest upgrade $3); the strategy itself first buys a ball at 20 s |
| First extra ball | 15–30 s | 20 s |
| First extra pad | 1–2 min | 2 min 7 s |
| First merge | 2–3 min | 3 min 54 s (merging is *possible* from ~80 s when $50 is spare; this strategy waits for 10 balls) |
| Tier 4 ball | 10–20 min | 11 min |
| First prestige gate ($1M run earnings) | 30–60 min | **8–9 min** ← faster than target |

Strategy comparison, income at 60 min: balls ≈ $290K/s · pads ≈ $566K/s · padlevels ≈ $911K/s · balanced ≈ $35M/s · merge ≈ $71M/s.

**v0.1 assessment (free merging; superseded by the v0.1.1 comparison above):** early pacing (first ~12 minutes) matches the targets. After that, growth is faster than the brief's targets (the $1M gate arrives in ≈ 9–24 minutes depending on strategy; $1B in ≈ 35 minutes for the balanced strategy) and **merging is a very strong lever** — a merge-first strategy ends up 2–3 orders of magnitude ahead of one that only buys balls. All five upgrade categories and pad levels are purchased by every strategy (none is irrelevant), and the many-balls playstyle remains functional (it reaches 49–50 balls and keeps growing), but it is much slower. This is the main balance question to settle with real play-testing; see §7.

Caveats: the simulator assumes instant purchases and the measured average hit model (no ball-specific luck); real play will be slower. Hit-rate beyond 50 balls is extrapolated linearly (optimistic) — capacity is 50 so it is unused.

## 5. Physics notes
* World 400×620 logical px, hexagonal chamber, thick static wall bodies (60 px) so fast balls cannot tunnel; pads are thin static rectangles protruding 3 px.
* Fixed 120 Hz step (accumulator, max 8 steps/frame, backlog dropped instead of spiralling), gravity 700 px/s², ball radius 8, pad kick 300, speed clamp 800 px/s (v0.2.2; comparison in `docs/physics-comparison.txt`), cross-pad payout cooldown 0.05 s.
* Ball restitution 0.92 ± 0.03, walls 0.8, pads 0.95. Matter velocities are px per 1/60 s.
* Trails are ring buffers recorded once per frame; glow uses cached per-tier sprites with additive blending (no per-frame `shadowBlur` on balls).

## 6. Performance (see README/final report for caveats)
Headless physics cost (this server's CPU, `npm run bench`): 50 balls ≈ 3.9 ms of CPU per *simulated second* (≈ 0.065 ms per 60 Hz frame). 75 balls fine; **100 balls with only 6 pads begins to pile up** (62 % slow), with 11 pads 100 balls stay lively (6 % slow) but 150 balls do not. Raising capacity beyond ~75–100 will need more pads/energy or a larger chamber. **Not tested on physical phones.**

## 7. Open questions / next balance steps
* Slow the post-12-minute curve and/or raise the prestige threshold so the first prestige lands at 30–60 min. Simulator data for the balanced strategy: $100M run earnings at ≈ 18 min, $1B at ≈ 35 min, $10B at ≈ 48 min (perfect-reaction player; real players will be slower). A first-prestige gate somewhere in $1B–$10B would hit the 30–60 min target; confirm with play-testing before implementing.
* Decide how strong merge-first should be relative to many-balls. Options: steeper ball cost growth, a per-tier hit-efficiency tweak, or capacity/“ball synergy” nodes in the skill tree.
* Early game: the lone starter ball earns ≈ $0.4/s, so the first upgrade is affordable at ≈ 8 s only if the player buys the $3 Ball Value upgrade first.

## 8. Roadmap (documented only — NOT implemented)

### Prestige & Cores, skill tree (implemented in v0.2.0)
See CHANGELOG 0.2.0 and docs/REPORT.md for the full spec: threshold `PRESTIGE.threshold` ($50B), `cores = floor(5·sqrt(run/threshold)·(1+Core Rewards))`, +1 % income per lifetime Core, data-driven tree in `src/core/skillconfig.ts` (Income / Head Start / Engineering / Idle, reserved automation nodes). Resets: cash, balls, pads, levels, regular upgrades, run stats, rate history. Keeps: Cores, ranks, lifetime stats, history, settings. Known runaway: see REPORT §7.

### Permanent skill tree — remaining roadmap
Automation nodes (auto-merge, auto-buy, smart machine) are reserved and visible but not purchasable; they remain future work.

### Active boosts (free, no ads)
Overdrive (2× income), Hyper Bounce (more bounce energy), Jackpot (higher crit chance); cooldown-based.

### Expansion ideas
Additional chamber shapes/sizes, specialised pads, collectible machines, special ball types, equipment collections, achievements, further prestige layers, expanded tree branches.

## v0.2.2 — pads, thresholds and permanent pricing
* **Pad slots (11, bottom-up, no ceiling pads):** 1 bottom centre · 2 lowest right angled · 3 lowest left angled · 4 upper right angled · 5 upper left angled · 6 lowest right vertical · 7 lowest left vertical · 8 middle right · 9 middle left · 10 upper right · 11 upper left (`src/physics/geometry.ts`). Starting Pads (Head Start) activates the same order. Existing saves keep `padLevels[i]` for slot `i`, i.e. the N pads they own occupy the first N slots of the new order with their levels.
* **Rebirth threshold:** `ceil(10,000,000 × 1.02^completedRebirths)`, stored in `meta.currentThreshold` for the active run. Reward `floor(5 × sqrt(runEarnings / currentThreshold) × (1 + 0.1 × Core Rewards rank))`; passive `1 + 0.01 × lifetimeCores`.
* **Permanent pricing:** nodes may carry explicit per-rank prices (`costs`); otherwise `ceil(base × 1.85^rank)`. Starting Tier 50/250/1,250, Starting Pad Level 75/375/1,875. `meta.nodeSpent` records what was actually paid per node (v3 saves were back-filled with the old 1.5 formula).
* Open design concerns with data: `docs/ECONOMY.md` ("Remaining concerns").

## v0.2.3 — available-Core bonus, confirmations and early prices
* Passive bonus `1 + 0.01 × available Cores` (uncapped). Spending Cores lowers it immediately; lifetime Cores are only a statistic. Purchases > 10 % of available Cores ask for confirmation (exactly 10 % does not).
* Prices: ball `ceil(10×1.25^paid)`, merge `ceil(50×1.45^merges)`, first extra pad $100. First Rebirth threshold $15M, growth 1.02^n.
* Core spending vs Rebirth timing is a real trade-off; see `docs/REPORT-v0.2.3.md` and `docs/prestige-sim.md`.

## v0.3 — chambers, 25 tiers, Starting Tier ranks
* **Chambers** are data (`src/physics/chambers.ts`): outline points in the 400×620 world, pad slots `(edge, start, length)` in purchase order (right half mirrored to the left, bottom-up), unlock count, description. A new chamber = one `ChamberDef`. Unlocks (completed Rebirths): Box 0, Funnel 1, Bowl 3, Hexagon 5, Diamond 10, Hourglass 15, Tower 25, Trapezoid 40, Octagon 50. The chamber is chosen on the Rebirth screen and fixed for the run.
* **Tiers:** 25, value `3^(tier-1)`; table-driven names/looks (`TIER_TABLE`). The top tier cannot merge. Discovery is permanent (`meta.discovered`).
* **Starting Tier:** 12 ranks; ranks 1–3 = 50 / 250 / 1,250 Cores; ranks 4–12 ×4 each.
* **Economy:** threshold `ceil(5,000,000 × 1.02^n)`, fresh saves start with $10, other prices as v0.2.3. Reward and passive formulas unchanged.
* Per-chamber measured hit tables drive the simulators (`src/core/measured.ts`). Full data: `docs/chambers.md`, `docs/REPORT.md`.


## v0.3.1 — 4.25× tiers and minimum bounce energy
* **Tier value** `4.25^(tier-1)` (`CONFIG.tiers.valueRatio`), never rounded. Only the formula changed; the merge price, ball price and thresholds are as in v0.3.0.
* **Minimum rebound** (`src/physics/world.ts`, `CONFIG.physics.minRebound*`, `trapStreak`, `trapImpulse*`): applied after the pad kick for landings on upward-facing surfaces; scaled by `|ny|^0.5` so slopes keep their character; lateral recovery failsafe for balls bouncing in place. It is baseline physics: free and not upgradeable.
* Data and rationale: `docs/rebound-experiments.md`, `docs/merge-benchmark.md`, `docs/merge-pricing.md`, `docs/bounce-replacement.md`, `docs/targets.md`, `docs/REPORT-v0.3.1.md`.


## v0.3.2 — Upgrades and permanent progression
* **Merge** starts at $25 (`CONFIG.merge.baseCost`), same 1.45 growth. **Gravity** replaces Bounce Power (`CONFIG.upgrades.gravity`, permanent node `eng_bounce`), **Double Hit** is new (`CONFIG.upgrades.doubleHit`; roll in `Game.onPadHit`, payout in `recordHit`, expectation `1 + p` in `economy.ts`). Starting Tier has 20 ranks, Starting Balls 49 (`src/core/skillconfig.ts`).
* Numbers: `src/core/numeric.ts` (precision rule, `MAX_AMOUNT`, save sanitizing without a 1e15 clamp). Schema 7 migration in `src/core/save.ts` (`MIGRATIONS[6]`).
* Data and rationale: `docs/gravity-bench.md`, `docs/gravity-compat.md`, `docs/progression-v0.3.2.md`, `docs/v032-*.md`, `docs/REPORT-v0.3.2.md`.

## v0.3.3 — Tier-Based Merge Economy
* **Merge price per source tier** (`CONFIG.merge`): `ceil(basePrice(t) × countGrowth(t)^k × (1 − Merge Discount))`, k = successful merges of tier t this run (`state.tierMergeCounts`, reset on Rebirth). Base $25, ×14 per tier for Standard–Amethyst, ×10 for Ruby–Inferno, ×6 from Frost up; growth 10 % per merge (5 % from Frost up). Supersedes the v0.2.1–v0.3.2 global counter (`LEGACY_GLOBAL_MERGE`, analysis only).
* **Merge button**: highest affordable pair, otherwise disabled with the cheapest pair's price; pair indicator "●● › ● T1→2". Shared engine `planMerge` / `mergeTier` / `executeMerge` for the UI, the simulator and future Auto Merge.
* Rationale, benchmarks and known issues (simulated machines hold fewer balls; wider strategy spread): `docs/REPORT-v0.3.3.md`.

## v0.4.0 — Overdrive
* **Auto Merge** (`idle_automerge`, `CONFIG.autoMerge`): a foreground-only timer in `Game` (`stepAutoMergeTimer` / `autoMergeOnce` in `src/core/actions.ts`) that calls the shared `mergeTier`. Missed intervals are never banked; nothing runs offline. Player settings live in `state.automation.autoMerge` (enabled, minBalls, maxTier with 0 = unlimited, reserve).
* **Bulk purchasing** (`planBulk` / `executeBulk`): walks the real per-unit prices against the balance, buys the affordable prefix, re-plans at execution and refuses stale plans.
* **Abilities** (`CONFIG` `ABILITIES`, `src/core/abilities.ts`): wall-clock `activeUntil` / `cooldownUntil` per ability, snapshot of value and duration at activation, `abilityClock` guard against backwards clock changes, `endAbilitiesForRebirth` at the Rebirth lock. `activeEffects(state, now)` feeds `economy.ts`; without `now` there are no effects (offline, baseline and simulator default). The RateTracker records a baseline stream (Overdrive divided out, Frenzy crits replaced by the normal crit expectation, Surge seconds skipped) so the saved offline rate never includes abilities.
* **Tree**: fifth branch "Overdrive" with a free hub (`od_hub`) and four independent nodes; hubs are always owned and never purchasable.
* Data and rationale: `docs/surge-bench.md`, `docs/v040-*.md`, `docs/REPORT-v0.4.0.md`. The Active boosts roadmap item above is now implemented in this form (Hyper Bounce → Gravity Surge, Jackpot → Critical Frenzy, plus Merge Madness).
* **Ball price growth 1.25 → 1.20** (`CONFIG.balls.costGrowth`), approved after the v0.4.0 release based on `docs/v040-growth.md`: price `ceil(10 × 1.2^paid)`, the first purchases cost $10 / $12 / $15 / $18.
