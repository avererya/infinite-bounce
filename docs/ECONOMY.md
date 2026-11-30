# Infinite Bounce — Economy, v0.3 addendum

Newest section first; the v0.2.2 text below is kept for history. Everything is SIMULATED on measured per-chamber hit tables unless marked MEASURED. Full details: `REPORT.md`, `chambers.md`, `prestige-sim.md`, `casual-sim.md`, `economy-v0.3-sim.txt`.

## v0.3 calibration (The Box)
* The Box is the default and slowest chamber (≈ 0.3–0.5× Funnel hits at ≤ 20 balls). New-game grant $10 (fresh saves only), first threshold base $5M (`PRESTIGE.threshold`), growth 1.02^n, prices $10×1.25^n / $50×1.45^n / $100 unchanged.
* Balanced fresh buyer in the Box: first pad 5m, first merge 6m, 10 balls 8m, 20 balls 49m, $5M at 1h 44m (v0.2.3 Funnel: 2m / 3m / 4m / 28m / ≈ 98 min).
* Per-chamber time to $5M: Tower 57m · Funnel 1h01 · Hourglass 1h08 · Diamond 1h09 · Hexagon 1h22 · Trapezoid 1h30 · Bowl 1h39 · Octagon 1h43 · Box 1h44.
* Starting Tier: 12 ranks, 50 / 250 / 1,250 then ×4 (rank 12 total 436.9M; 3× = 36.9M, 5× = 3.05B). Not reachable in the simulated horizon under any variant.
* Whole tree (excluding Starting Tier 4–12) costs 67.44K Cores and is exhausted after ≈ 70–90 simulated Rebirths for an active balanced player → a larger Core sink is recommended (candidate expansions with prices are in `REPORT.md` §14).

## Deviations (documented, not silent)
$10 grant and $5M threshold are additions; first pad / first merge targets are missed in the Box; Tower out-earns other chambers by 1.5–2× (kept; widening to 260 px recommended); offline cash still counts as run earnings in the casual simulation (recommend review).

## Large numbers
Plain Numbers; cash clamp 1e300, Core cap 1e15, exact integers to 2^53, suffix formatting K…Vg then scientific; see `REPORT.md` §19.

---

# Infinite Bounce — Economy (v0.2.2)

Everything here is **simulated** (perfect-reaction buyer, measured physics hit-rate table `src/core/measured.ts`) unless stated otherwise. Nothing is player data; real players are slower and less efficient. The previous economy document is `docs/ECONOMY-v0.2.1.md`.

Regenerate: `npm run measure` (physics → hit table, `docs/physics-measurements.txt`) · `npx tsx scripts/economy-report.ts` (fresh-save checkpoints, `docs/economy-v0.2.2-sim.txt`) · `npm run prestige-sim` (configurations A–D, growth sweep → `docs/prestige-sim.md/.json`) · `npm run casual-sim` (daily-session players → `docs/casual-sim.md`) · `npx tsx scripts/physics-compare.ts '<json>'` (`docs/physics-comparison.txt`).

## 1. What was measured, simulated, extrapolated
| Kind | Where | Notes |
|---|---|---|
| Measured (headless physics) | `docs/physics-measurements.txt`, `docs/physics-comparison.txt`, `docs/bench-output.txt` | Matter.js at 120 Hz on this server's CPU. Not a phone benchmark. |
| Simulated economy | `docs/economy-v0.2.2-sim.txt`, `docs/prestige-sim.md`, `docs/casual-sim.md` | Uses the measured hit table + the real game rules (`incomeRate`, shared purchase/prestige/offline code). |
| Extrapolation | Rebirth #100/#200, days 90–180 | Far beyond anything a person has played; labelled as such. |
| Playtest | none this version | The only real-device data is the 25-minute v0.2.0 session already in `docs/REPORT-v0.2.0.md`. |

## 2. Physics (moderate candidate vs current, 6 pads, 40 s per row)
| Config | 20 balls | 50 balls | 75 balls | 100 balls |
|---|---|---|---|---|
| 250 / 800 | 22.4 hits/s, 0.5 % stationary | 52.7, 0.9 % | 76.2, 2.1 % | **34.8 hits/s, 43.7 % stationary, 0.5 recycles/ball/min** |
| **300 / 800 (shipped)** | 21.5, 0.5 % | 51.4, 0.8 % | 74.7, 1.4 % | 94.1, 2.5 % |
| 320 / 850 (v0.2.1) | 21.2, 0.3 % | 50.9, 0.7 % | 72.7, 1.3 % | 92.8, 1.9 % |

Mean speed at 50 balls: 355 / 387 / 412 px/s; ceiling hits per ball per minute at 50 balls: 1.0 / 1.7 / 3.1. 250 / 800 is the calmest but piles up at 100 balls, so it was tuned toward the old values: 300 / 800 keeps lower speeds and roughly half the ceiling impacts of 320 / 850 without pileups. Physics cost ≈ 4.6 ms of CPU per simulated second at 50 balls (≈ 0.08 ms per 60 Hz frame), 10.7 ms at 100 balls. With only 1–2 pads, 75–100 balls still pile up (`docs/physics-measurements.txt`); with ≥ 3 pads 75 balls are fine and 100 balls need ≥ 4. Capacity above 50 only comes from the Engineering branch, which is a late purchase.

## 3. Re-calibration after the geometry change
The new bottom-up layout puts pads where balls actually land. With 6 pads a ball now scores ≈ 1.0–1.2 hits/s (v0.2.1 geometry: ≈ 0.4–0.6 with a few pads). With the v0.2.1 prices the balanced buyer then earned **$70K and $246/s at 25 min** (target band $10–50K, $30–100/s) and reached $7.5M at 74 min (target 90–120). Raised prices only where the early game compounds:

| Item | v0.2.1 | v0.2.2 |
|---|---|---|
| Ball cost | 18 × 1.25^n | **24 × 1.3^n** |
| Pad cost (n-th extra pad) | 150 × 5.5^(n−1) | **150 × 6.5^(n−1)** |
| Ball Value upgrade base | 300 | **450** |
| Pad Efficiency upgrade base | 600 | **900** |
| First Rebirth threshold | $7.5M (fixed) | **$10M × 1.02^completed** |
| Tier ×3, pad level ×2, merge 250 × 1.35^n, other upgrades | unchanged | unchanged |

Fresh save, balanced buyer (`docs/economy-v0.2.2-sim.txt`): 25 min ≈ $22K earned, ≈ $90/s, Tier 4 at 24.5 min, 3 pads, 7 merges; first pad 4m 25s, first merge 8m 31s; $5M at 75 min, $10M at 95 min. Known misses: 3 pads at 25 min (guideline 4–6); the balanced buyer holds only 10–16 balls for the first 4 hours because merging consumes balls ("20 balls" is never reached in 240 min; it was already late, 57 min, in v0.2.1) — a buyer that merges less would have more balls; and merge-first / balls-first strategies reach $10M at 126 / 116 min (slower than the balanced buyer, as before).

## 4. Growing Rebirth threshold
`threshold(n) = ceil(10,000,000 × growth^n)`, n = completed Rebirths, growth 1.02 (`PRESTIGE.thresholdGrowth`). Reward unchanged (`floor(5·sqrt(run/threshold)·(1+0.1·rank))`), passive bonus `1 + 0.01·lifetimeCores`, no caps, cooldowns or minimum-time penalties.

Balanced buyer / balanced skills / immediate Rebirth, run length at Rebirth #n (config D = shipped):

| Growth | #1 | #2 | #5 | #10 | #25 | #50 | #100 | #200 | threshold at #100 / #200 |
|---|---|---|---|---|---|---|---|---|---|
| 1.00 | 1h34m | 1h15m | 47m | 33m | 18m | 9m | 3m | 2m | $10M / $10M |
| 1.01 | 1h34m | 1h16m | 48m | 34m | 19m | 10m | 5m | 3m | $26.8M / $72.4M |
| 1.015 | 1h34m | 1h16m | 48m | 34m | 20m | 11m | 5m | 4m | $43.7M / $193.5M |
| **1.02** | 1h34m | 1h16m | 49m | 35m | 20m | 11m | 6m | 5m | $71.0M / $514.6M |
| 1.025 | 1h34m | 1h16m | 49m | 35m | 21m | 12m | 7m | 7m | $115M / $1.36B |
| 1.03 | 1h34m | 1h16m | 49m | 36m | 21m | 13m | 8m | 10m | $187M / $3.59B |

Targets for the balanced simulated player (shipped config): #1 95m (90–120 ✓), #2 76m (60–90 ✓), #5 49m (30–60 ✓), #10 35m (20–40 ✓), #25 20m (10–25 ✓). 2 % is shipped because it meets all targets, keeps #100/#200 in single-digit minutes instead of 1–2 minutes (growth 1.00) and does not create a threshold wall (even at 3 % the run lengths stay ≤ 10 minutes). Growth of 3 % makes the late game noticeably slower if play-testing shows it is still too fast.

## 5. Configurations A–D (balanced, immediate; `docs/prestige-sim.md` for every strategy/skill/policy)
A = old Head Start prices + fixed threshold · B = new Head Start prices · C = growing threshold only · D = both (shipped).

| Config | #1 | #2 | #5 | #10 | #25 | #50 | #60 | #100 | #200 |
|---|---|---|---|---|---|---|---|---|---|
| A | 1h35m | 1h16m | 47m | 33m | 18m | 7m | 5m | 1m | 0m |
| B | 1h35m | 1h16m | 47m | 33m | 18m | 9m | 6m | 3m | 2m |
| C | 1h35m | 1h16m | 49m | 35m | 20m | 9m | 6m | 3m | 1m |
| **D** | 1h35m | 1h16m | 49m | 35m | 20m | 11m | 9m | 6m | 5m |

(The tiny differences up to #25 are because Head Start repricing only matters once Cores have bought those nodes, and the threshold only grows 2 % per Rebirth.) Other buyers under D: merge-first 2h05m → 37m at #100, balls-first 1h52m → 23m, pads-first 1h37m → 7m, pad-level-first 1h36m → 8m — no buyer strategy runs away.

## 6. Permanent tree pricing
| Branch | v0.2.1 | v0.2.2 |
|---|---|---|
| Income | 6.49K | 31.45K |
| Head Start | 984 | 6.82K |
| Engineering | 5.58K | 26.7K |
| Idle | 597 | 2.46K |
| **Whole tree** | **13.65K** | **67.44K** |

* Starting Tier ranks **50 / 250 / 1,250** (1,550 total), Starting Pad Level **75 / 375 / 1,875** (2,325 total): explicit `costs[]` per rank, effects and max ranks unchanged.
* All other nodes: `ceil(base × 1.85^rank)` (was 1.5). Early ranks stay cheap; the tail takes the time.
* Head Start evaluation (time to the first Rebirth threshold with one node maxed plus earlier nodes at rank 1; no skills = 1h 35m): Starting Cash 1h28m (556 Cores) · Starting Balls 1h15m (1.66K) · Starting Pads 1h13m (128) · **Starting Tier 33m (1.56K)** · **Starting Pad Level 43m (2.38K)** · Free Upgrades 38m (744). Tier and Pad Level are by far the strongest Head Start effects, hence the explicit steeper prices; Balls / Pads / Free Upgrades / Cash are fine on the formula and Starting Cash stays accessible (first rank 1 Core).
* Historical accounting: `meta.nodeSpent[node]` stores what was really paid. v3 saves were back-filled with the OLD formula (1.5 growth) at migration; later ranks are charged the new prices. Nothing is charged or refunded retroactively.

## 7. Casual-play simulation (`docs/casual-sim.md`)
One session per day of 15 / 30 / 60 / 120 minutes (perfect-reaction balanced buyer), then away: offline pays exactly the real rule (`saved rate × min(away, cap) × efficiency × Idle Mastery`, no offline purchases or Rebirth; saved rate modelled as income at the end of the session). Rebirth policy x2 (cautious, Rebirth at 2× the minimum reward) and x5 (patient). Tree is 67.4K Cores.

Tree completion % by day (x2 / x5):
| Profile | day 14 | day 30 | day 60 | day 90 | day 180 |
|---|---|---|---|---|---|
| Casual 15 min | 0.3 % / 0.9 % | 2.7 % / 75.5 % | 36.7 % / 100 % | 59.7 % / 100 % | 90.6 % / 100 % |
| Regular 30 min | 0.5 % / 9.6 % | 15.0 % / 81.2 % | 40.4 % / 100 % | 50.6 % / 100 % | 75.5 % / 100 % |
| Engaged 60 min | 2.0 % / 42.3 % | 20.4 % / 75.5 % | 31.8 % / 100 % | 38.5 % / 100 % | 53.6 % / 100 % |
| Optimizer 120 min | 9.6 % / 50.6 % | 19.6 % / 69.9 % | 27.7 % / 81.2 % | 31.8 % / 100 % | 42.3 % / 100 % |

Aspirational target "≈ 3–6 months to complete": the cautious casual player finishes near day 190 (inside the target); the patient policy finishes in 30–90 days for every profile (faster than the target). Offline cash is 85–99 % of all cash from day 14 on, i.e. the economy is dominated by the offline payout after the early game. The x2 rows where more play time yields fewer Cores are an artefact of the policy (an engaged player cashing out at 2× over and over earns 10 Cores per run, while a casual player's one huge offline-assisted run pays far more) — a smarter player waits, which is the x5 column.

## 8. Remaining concerns (data above; NOT fixed — design decision needed)
1. **The Core economy is exponential in practice.** Reward ∝ sqrt(run earnings), but run earnings explode once the permanent multipliers, the passive bonus and offline payouts compound. A Cores-per-minute optimizer ("rate" policy: Rebirth when Cores/min falls 8 % below its best) reaches 1-minute runs by #50 and ~950K lifetime Cores by #100 (the tree costs 67K). Raising the threshold growth to 3 %, 4 %, 5 % only moves tree completion from ≈ 34 active hours to ≈ 35–38 active hours (`rate` sweep, 150 Rebirths), so the threshold is not the lever that fixes this; neither is the tree price (each doubling of tree cost adds roughly a week for the patient casual player). Candidate levers that need your approval: a sub-square-root reward exponent, tying the threshold growth to lifetime Cores rather than Rebirth count, a smaller Core Rewards / Idle Mastery multiplier, or a lower offline cap.
2. Patient casual players finish the tree in 1–2 months (target 3–6 months).
3. 3 pads at 25 min (guideline 4–6); 100 balls with 1–2 pads still pile up (capacity above 50 is a late purchase).
4. All sim players are perfect and continuously reactive; offline saved-rate is approximated by the income at the end of the session.

---
## v0.2.3 addendum
Prices, threshold ($15M) and the available-Core bonus are described in `docs/REPORT-v0.2.3.md`; simulations in `docs/economy-v0.2.3-sim.txt`, `docs/prestige-sim.md`, `docs/casual-sim.md`. The v0.2.2 text above is kept for history (`docs/ECONOMY-v0.2.2.md`).
