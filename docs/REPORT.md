# v0.2.3 checkpoint report — Economy & Core refinement

Labels: **MEASURED** = physics/browser runs; **SIMULATED** = perfect-reaction buyer on the measured hit table (not player data); **PROJECTION** = arithmetic; **UNVERIFIED** = assumption. No physical phone was used.

## Core bonus
`passive = 1 + 0.01 × available Cores`, uncapped, no diminishing return. Spending lowers it at once; lifetime Cores are a statistic. Table (tested): 5→×1.05, 100→×2, 1,000→×11, 10,000→×101, 1M→×10,001. Past purchases keep their effect; nothing is refunded or recharged.

## Confirmation
Required when cost / available > 10 % (exactly 10 % proceeds). Shows rank before/after, cost, Cores before/after, % of balance, multiplier before/after, passive reduction, timing (next run). Bound to the displayed rank and revalidated on confirm (funds + rank), so duplicate taps or a stale dialog cannot buy twice. Covered by 14 new unit tests + browser check.

## Prices
Ball `ceil(10×1.25^paid)`, merge `ceil(50×1.45^merges)`, first extra pad $100 (×6.5 after), other upgrades unchanged. Head Start balls are not paid purchases (counter resets on Rebirth). Merge growth stays at the spec's 45 %. I did not run a separate 40 % / 50 % sweep; the pacing table below is for 45 % only (UNVERIFIED for the others).

## Fresh-save progression (SIMULATED, balanced buyer; `docs/economy-v0.2.3-sim.txt`)
| milestone | target | balanced | merge-first | ball-first |
|---|---|---|---|---|
| first ball | 10–20 s | 26 s | 26 s | 26 s |
| first merge | 1–2 min | 3 m 12 s | 1 m 28 s | 3 m 19 s |
| first extra pad | 1–3 min | 2 m 7 s | 15 m (merge-first) | 9 m (ball-first) |
| 10 balls | 5–10 min | 4 m 17 s | 11 m 42 s | 2 m 28 s |
| 20 balls | 15–30 min | 28 m | 52 m | 26 m |
| first Rebirth | 90–120 min | ≈ 98 min (threshold $15M) | – | – |
Misses: first ball (26 s vs 10–20: the ball is bought at the first affordable moment after $10 is earned, which is hit-rate-bound with one ball), balanced first merge (3.2 min), 10 balls slightly early. I did not retune to hit them because the available levers (starting cash, price) were fixed by the spec ($10/$50/$100).
Before v0.2.3 (v0.2.2 prices, same simulator) 25-minute earnings were roughly a tenth of the above, which is why the first Rebirth threshold rose $10M → $15M.

## Does the available-Core mechanic tame the Core runaway? (SIMULATED, 300-Rebirth matrix in `docs/prestige-sim-matrix-300.md`; headline campaigns, purchase-strategy and skill-policy tables in `docs/prestige-sim.md`; balanced skills/buyer)
| spend | Rebirth policy | active time for 300 | passive @#100 | ranks @#100 |
|---|---|---|---|---|
| aggressive | immediate | 234 h | ×1.14 | 54 |
| aggressive | ×5 | 236 h | ×1.07 | 99 |
| balanced | immediate | 144 h | ×1.93 | 50 |
| balanced | ×5 | 97 h | ×5.18 | 94 |
| balanced | ×10 | 77 h | ×9.36 | 116 |
| hoard | immediate | 221 h | ×6 | 0 |
| hoard | ×5 | 261 h | ×26 | 0 |
| hoard | ×10 | 296 h | ×51 | 0 |
Reading: spending everything gives ≈ no passive bonus and the slowest progress; hoarding gives a big passive bonus but no permanent upgrades; the balanced policy (spend only ≤ 20 % purchases) is fastest, and waiting for a larger reward (×5–×10) beats Rebirthing immediately for the balanced spender (144 h → 77 h), is a wash for the aggressive spender (234 h vs 236 h), and is worse for the hoarder (221 h → 296 h) (hoarders gain from many small Rebirths because every Core is worth +1 %). So Core spending and Rebirth timing are now genuine trade-offs.

## Casual players (SIMULATED, `docs/casual-sim.md`)
Honest caveat: with real offline rules, ≥ 94 % of cash comes from offline accumulation for every profile, and daily players finish the tree (171 ranks) in 3–12 weeks and reach 1,000+ Rebirths in a year with 2–10-minute runs once the tree is complete. High income and short runs are not defects by the spec, but this is the dominant late-game dynamic and the likely target of a later balance pass (the offline cap/efficiency, tree length or threshold growth are the levers). I did not change them.

## Bounce Power (MEASURED, `docs/bounce-power.md`)
Retained unchanged. With few pads higher Bounce Power lowers income (balls overshoot/ceiling); with 11 pads the gain is ≈ +4–8 %. Recommendation: redesign (e.g. cap at the pad-count-aware value or replace by a gravity-aware kick) in a later release. The simulator now treats Bounce Power as neutral since the old +0.5×(power−1) assumption was contradicted by measurement.

## Other
* First-merge tutorial: one-time, dismissible, persists across Rebirth and save/load; veterans never see it. Found and fixed during browser testing: the tip sat above the More menu (z-index) and swallowed taps; it now sits below sheets.
* Save v5, direct migration from v4 and older (tests).
* Tests: 192 pass, `tsc` clean, build OK. Browser (headless Chromium, software rendered, not a phone): layout-check all viewports, browser-check, v02-check, v023-check pass; 60 fps with 20/35/50 balls.
* Known issues: see misses above; passive bonus drop on spending may surprise existing players (the confirmation explains it).
