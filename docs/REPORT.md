# Infinite Bounce — consolidated report, v0.2.3 (Economy & Core refinement) and v0.3.0 (Chamber expansion)

Labels used throughout: **MEASURED** = headless Matter.js runs or automated browser runs on this server. **SIMULATED** = perfect-reaction buyer on the measured hit tables with the real game rules (not player data). **PROJECTION** = extrapolation beyond what was simulated. **PLAYTEST** = hands-on play. **UNVERIFIED** = assumption. No physical phone was used at any point; the only play-through ever done by a person is the 25-minute v0.2.0 session in `REPORT-v0.2.0.md`.

The v0.2.3 checkpoint (merged to main as PR #3 before v0.3 work started) is documented in `REPORT-v0.2.3.md`; its matrix is in `prestige-sim-matrix-300.md`.

## 1. v0.2.3 summary
Passive Core bonus now uses **available** Cores; Core purchases above 10 % of available Cores need confirmation; early prices lowered; first-merge tutorial; save v5. Full list: `CHANGELOG.md` 0.2.3.

## 2. v0.3.0 summary
Nine data-driven chambers with Rebirth-time selection and permanent unlocks, per-chamber stats, 25 ball tiers with names and distinct looks, a Ball Collection screen, Starting Tier extended to 12 ranks, per-chamber physics measurements, economy recalibrated for The Box, save v6 with migration. Full list: `CHANGELOG.md` 0.3.0.

## 3. Core bonus formula
`passive multiplier = 1 + 0.01 × available Cores`. No cap, no diminishing return. Spending lowers it immediately; lifetime Cores are a statistic only. Table (tested): 5→1.05, 100→2, 1,000→11, 10,000→101, 1e6→10,001.

## 4. Confirmation behaviour
A confirmation dialog appears when a purchase costs **strictly more than 10 %** of available Cores (exactly 10 % does not). It shows rank change, cost, Cores before/after, share of balance, multiplier before/after, exact passive reduction and timing (e.g. "Available Cores 5 → 4, passive +5 % → +4 %, this consumes 20 % of your available Cores"). Bound to the displayed rank and revalidated on confirm; duplicate taps cannot double-buy; unaffordable purchases are impossible. MEASURED in browser (`scripts/v023-check.ts`, passes).

## 5. Ball, merge and pad pricing (unchanged by v0.3)
Ball `ceil(10 × 1.25^paid)`; merge `ceil(50 × 1.45^merges)` (tier-independent, resets with Rebirth); first extra pad $100, later pads ×6.5. Starting balls are not paid purchases.

## 6. Fresh-save progression, before and after (SIMULATED, balanced buyer, `economy-v0.2.3-sim.txt`, `economy-v0.3-sim.txt`)
| Milestone | v0.2.3 (Funnel, $0 start) | v0.3.0 (Box, $10 grant) |
|---|---|---|
| first extra pad | 2m 07s | 5m 07s |
| first merge | 3m 12s | 6m 02s |
| 10 balls | 4m 17s | 8m 04s |
| 20 balls | 28m 04s | 49m 06s |
| Tier 4 / Tier 5 | 11m 12s / 23m 10s | 16m 55s / 38m 00s |
| first Rebirth threshold | $15M, ≈ 98 min | $5M, ≈ 1h 44m |
| income at 60 min | — | $893/s ($761K earned) |
The Box is intentionally slower per ball than the Funnel (balls are not funnelled onto a pad). Targets "first merge ≈ 1–3 min" and "first pad ≈ 2–4 min" are **missed** in The Box (6 min / 5 min); see Deviations.

## 7. Bounce Power
MEASURED in v0.2.3 (`bounce-power.md`): harmful with few pads, marginal (+4–8 %) with 11 pads; kept unchanged, recommendation unchanged. **Not re-measured per chamber in v0.3** (benchmark is Funnel-based) — UNVERIFIED for the other eight chambers.

## 8. Chamber configurations, unlocks, pad layouts
Table of the nine chambers, unlock counts, pad counts and the full purchase order per chamber: `chambers.md` (generated). Summary: Box 0 Rebirths (13 pads), Funnel 1 (11), Bowl 3 (15), Hexagon 5 (9), Diamond 10 (9), Hourglass 15 (11), Tower 25 (13), Trapezoid 40 (9), Octagon 50 (13). Selection on the Rebirth screen, free, locked chambers visible.

## 9. Physics measurements per chamber (MEASURED; `chambers.md`, `physics-measurements.txt`)
Hits per second, balls / pads:
| chamber | 20b / 5p | 50b / all pads | 100b / all pads |
|---|---|---|---|
| Box | 11.2 | 61.9 | 105.4 |
| Funnel | 18.9 | 63.4 | 103.2 |
| Bowl | 11.5 | 61.8 | 97.2 |
| Hexagon | 14.3 | 57.3 | 99.1 |
| Diamond | 17.1 | 59.6 | 104.2 |
| Hourglass | 19.3 | 54.1 | 89.3 |
| **Tower** | **22.1** | **100.9** | 124.5 |
| Trapezoid | 12.7 | 58.6 | 105.4 |
| Octagon | 11.2 | 58.2 | 97.1 |
Stability: no escaped balls in any chamber, near-stationary ≤ 1.1 %, 1.1–1.8 ms physics per simulated second at 20 balls and 4–6.3 ms at 50 balls on this server CPU (not a phone). One seed per cell, so differences of a few percent are noise.

**Significant difference — The Tower.** It earns 1.5–2× every other chamber at 20–50 balls (1.63× the Box at 50 balls, 1.18× at 100). Cause: a 180 px wide shaft whose walls are almost entirely pad (5 × 90 px of 520 px per side), so almost every wall touch pays. Experiment (MEASURED, 2 seeds × 40 s): widening to 220 px gives 85 hits/s at 50 balls, 260 px gives 74, shortening pads to 60 px gives 75 at 50 balls but collapses to 23 at 100 balls (pile-up). **Not changed** (it unlocks only at 25 Rebirths, where it makes the late game faster rather than breaking the early game, and the spec asked for reporting before changing mechanics). Recommended fix if desired: width 260 px and/or 4 wall pads per side. The Funnel is also 1.7–1.9× the Box at 5–20 balls, so every non-Box chamber is an early-game upgrade; mid-ball-count ordering Tower > Funnel ≈ Diamond > Hourglass > rest.

## 10. Economic comparison per chamber (SIMULATED, fresh save, balanced buyer, `chambers.md`)
Time to $5M: Tower 57m, Funnel 1h01m, Hourglass 1h08m, Diamond 1h09m, Hexagon 1h22m, Trapezoid 1h30m, Bowl 1h39m, Octagon 1h43m, Box 1h44m. Income at 60 min: Tower $4.3K/s, Funnel $3.5K/s, Hourglass $2.9K/s, Diamond $2.6K/s, Hexagon $2.1K/s, Trapezoid $1.3K/s, Bowl $1.1K/s, Octagon $1.1K/s, Box $0.9K/s. Chamber strategy over 100 Rebirths (`prestige-sim.md`): Cores per Rebirth are policy-driven so lifetime Cores are identical; active time to #100 is 36h 07m (best), 38h 16m (always Funnel), 45h 27m (latest), 52h 18m (always Box). Differences are real but moderate; no chamber choice is a trap, but staying in the Box is the slowest.

## 11. 25-tier configuration
Value `3^(tier−1)` (tier 25 = 3^24 ≈ 2.8e11 base value). Names: 1 Standard, 2 Copper, 3 Gold, 4 Emerald, 5 Sapphire, 6 Amethyst, 7 Ruby, 8 Plasma, 9 Diamond, 10 Obsidian, 11 Titanium, 12 Inferno, 13 Frost, 14 Toxic, 15 Electric, 16 Solar, 17 Lunar, 18 Nebula, 19 Quantum, 20 Cosmic, 21 Antimatter, 22 Singularity, 23 Celestial, 24 Eternal, 25 Infinity. Each has a pattern (plain/band/cross/facet/stripes/dots/split/swirl/star/bolt/halo/eye), 0–3 rings, 0–8 sparks and glow, so tiers differ by more than colour. Tier 25 cannot merge. Data: `TIER_TABLE` in `src/core/config.ts`. In simulations the highest tier reached within a run is T5–T6 (≤ 3 h run), so tiers 7–25 are essentially **never reached** by the simulated buyer in normal runs; they matter only for Starting Tier ranks and very long runs.

## 12. Discovery collection
More → Ball Collection: 25 cells (sprite + "T#", undiscovered = silhouette "?"), count "found/25", tap for detail. Discovery is permanent (`meta.discovered`), survives Rebirth, set by owning a ball (merge or Starting Tier). Migrated saves are backfilled from their highest recorded tier (floor(3.5) test etc.). MEASURED in browser: 25 cells, 8/25 count correct, no overflow.

## 13. Starting Tier pricing
12 ranks; ranks 1–3 keep 50 / 250 / 1,250 Cores; ranks 4–12 each ×4. Totals for rank 12: 3× = 36.9M, **4× (shipped) = 436.9M**, 5× = 3.05B (`prestige-sim.md`). SIMULATED over 300 Rebirths (balanced everything, x5): lifetime Cores 9.4K, Starting Tier rank 2 in every variant, because rank 3 (1,250 Cores) was never a better purchase than other nodes for the balanced buyer. Casual players over 365 days reach rank 4–5 at best (patient policy). So ranks 4–12 are unreachable in the simulated horizon under every variant including 3×; they are long-term aspiration. Recommendation: keep 4× (a cheaper curve would not make them reachable either; anything meaningfully lower than 3× would pull rank 12 into the range of ~100K+ lifetime Cores, which would let players skip the T1–T8 early game almost entirely). UNVERIFIED: whether very high Starting Tier is fun.

## 14. Recommended further permanent-upgrade expansions (documented only, NOT implemented)
Candidate prices in Cores, relative to a whole tree of 67K Cores plus Starting Tier:
1. **Chamber Mastery** (per chamber, 5 ranks, 100/300/900/2,700/8,100): +4 % income per rank in that chamber only — gives a reason to revisit weaker chambers.
2. **Merge Discount** (10 ranks, 40 × 1.6^n): −3 % merge cost per rank.
3. **Pad Slot Unlock** (3 ranks, 500/2,500/12,500): +1 starting pad level cap or extra pad slot in every chamber.
4. **Collection Bonus** (free, no price): +0.5 % income per discovered tier — a use for the 25 tiers.
5. **Rebirth Momentum** (5 ranks, 150 × 3^n): starting cash scales with previous run earnings.
6. **Offline Mastery II** (5 ranks, 200 × 2.5^n): extends the offline cap past the current maximum.
Reasoning: after ≈ 70–90 Rebirths in simulation the whole 67K tree is bought, so a long-term Core sink beyond the tree is needed; see §15.

## 15. Multi-Rebirth simulations (SIMULATED; `prestige-sim.md`, `prestige-sim.json`)
Balanced buyer / balanced skills / balanced spending / x5 Rebirth / best chamber. Run length: #1 5h 04m (policy waits for 5× reward), #5 1h 15m, #10 49m, #25 25m, #50 11m, #100 6m, #200 5m. Cores per Rebirth stay 25–35 under this policy. Passive bonus ×1.13 at #1, ×3.0 at #50, ×5.2 at #100, ×9.5 at #200; income at end of run $21K/s at #1 → $6.1M/s at #100 → $40.7M/s at #200. Other buyers (merge-first, balls-first, pads-first, pad-levels-first) at #100: 28m / 20m / 7m / 10m run time versus 6m for balanced, i.e. strategy matters by up to 5× in late runs. Skill policies: balanced is best; income/idle/engineering-only skills land ≈ 4–5× slower by #100 (run length 28–33 min versus 6 min).

## 16. Core accumulating versus spending (SIMULATED, 100 Rebirths; `prestige-sim.md`)
Total active time to #100: aggressive-immediate 42h, balanced-immediate 35h 32m, hoard-immediate 50h 31m; balanced is fastest at every Rebirth policy (35–39 h), hoarding is 40–50 % slower (always ×6–×51 passive, but zero upgrades), aggressive spending is slowest at high Rebirth multiples because the passive bonus collapses (×1.07–×1.14). Spending ~20 % chunks of available Cores keeps passive bonus and upgrades in balance. The trade-off is real; no strategy is dominant by more than ≈ 1.5×, apart from hoarding being worst.

## 17. Immediate versus extended Rebirth (SIMULATED, same matrix)
Balanced spending: immediate 35h 32m, x2 37h 19m, x5 36h 07m, x10 37h 37m total active time to #100, but lifetime Cores differ greatly (500 / 1K / 2.73K / 5.85K) and so does the end state (passive ×1.93 / ×2.77 / ×5.18 / ×9.36, ranks 50 / 66 / 94 / 116). Waiting for x5–x10 produces ≈ 5–12× more Cores for ≈ 2–6 % more active time, so **longer runs are more efficient per Core** and are not punished; immediate Rebirth is fastest in raw clock time but leaves the character far weaker. Not degenerate in the sense of the spec: short runs are allowed and are not treated as defects.

## 18. Casual-session simulations (SIMULATED, 365 days; `casual-sim.md`)
Patient policy (x5, spend ≤ 20 %): after 30 days, 15 min/day players are at 46 Rebirths and ×5.3 passive; 30 min/day at 314 Rebirths, ×43; 3×10 min/day at 676 Rebirths, ×265; 60 min/day at 454, ×53; 120 min/day at 638, ×93. After 365 days all profiles have ≥ 1,100 Rebirths and the full 67K tree, with Starting Tier rank 4–5. Cautious policy (x2, spend everything): after 365 days 15 min players have ×7.7 passive, 120 min players ×1.7 and only 37 % of the tree. **Known issue:** the casual simulation lets offline cash count as run earnings (offline share of cash is 90–99 % in the table), so a player who plays 5 minutes a day Rebirths hundreds of times mostly through offline income. This is the inherited v0.2.3 offline rule, reproduced unchanged; it makes casual progress much faster than active progress and is the main thing I recommend a human to look at (e.g. offline earnings counting at a reduced rate towards the Rebirth threshold). Not changed.

## 19. Large-number architecture and limits
Plain IEEE-754 numbers. Cash is clamped at 1e300; Cores at 1e15; counters and prices are exact integers up to 2^53 ≈ 9.0e15 and approximate (≈ 15–16 significant digits) beyond, which is irrelevant for cash and for the 436.9M-Core Starting Tier price. Tier values reach 3^24 ≈ 2.8e11 per hit, nothing near any limit. Formatting: K…Vg suffixes, then scientific notation (tested at 1e70 and via browser at 1e150 cash with no header overflow). Saves serialise numbers as JSON (finite only; sanitisers replace NaN/Infinity). No BigNum rewrite was done; the simulated 200-Rebirth economy reaches ≈ 1e12–1e13 cash per run, 10 orders of magnitude below the cash clamp. PROJECTION: a game that runs ≈ 1e290 cash would need a rewrite, far beyond anything simulated.

## 20. Save migration
Version 6. Chain from v1–v5 with `MIGRATIONS`; v5 → v6 adds `meta.discovered` (backfilled from highest tier), `meta.chamberAccess` (['funnel'] for saves that already played, so their active run is kept in the Funnel and the Box is also available after Rebirth), `meta.chamberStats`, the run's chamber id. Pad levels stay by slot index; the threshold stored for an active run is unchanged. Corrupt saves recover. Tests cover migration from older versions and the flags; browser check covers corrupted save.

## 21. Tests
271 automated tests pass in 13 files (`npm test`): v0.2.3 behaviour, v0.3 chambers (data, symmetry, pad counts, unlocks, selection, stats, migration), tiers (25 values, names, merge cap, collection), Starting Tier pricing/ranks, save v6, formatting, simulators. `tsc` clean; production build OK.

## 22. Browser/mobile results (MEASURED, headless Chrome; not a physical phone)
`layout-check` (13 viewport/safe-area combos 320×568 → 768×1024) all ok; `browser-check`, `v02-check`, `v023-check` all pass; new `v030-check` passes: fresh save starts in The Box; picker lists nine chambers with four locked ones marked and non-selectable, loadout preview, no overflow, Rebirth lands in the chosen chamber; collection 25 cells; 1e150 cash does not break layout; Starting Tier inspector shows "3 / 12", price 5K Cores and Buy button; no console errors anywhere. Screenshots: `docs/screenshots/v030-*.png`. Note: chamber cards in the picker are tall (≈ 148 px at 390 px wide) so the picker needs scrolling; usable but not compact.

## 23. Performance
MEASURED: physics 1.1–1.8 ms per simulated second at 20 balls and 4.1–6.3 ms at 50 balls per chamber (server CPU, headless). Hourglass/Diamond are the most expensive. No phone measurements — UNVERIFIED on low-end devices. Existing `bench` numbers for Funnel at 150 balls remain in `bench-output.txt`.

## 24. Deviations and known issues
* **$10 new-game grant and $5M first threshold** were not in the spec. The Box earns ≈ 3× slower per ball than the Funnel; without the grant the first pad would take > 15 minutes. Prices $10/$50/$100 unchanged. The grant applies only to fresh saves.
* **Early milestones missed**: first merge 6m, first pad 5m, 20 balls 49m in The Box (v0.2.3 Funnel: 3m / 2m / 28m). Physics changes could not close this without steering balls. Accepted; the Box is meant to be the slow chamber.
* **Migrated players** keep the threshold of their active run (15M-based); later runs use the 5M base, so their next threshold can be lower.
* **Tower dominance** (see §9) left unchanged.
* **Starting Tier ranks 4–12** are not reachable in any simulated horizon (§13).
* **Bounce Power** not re-measured in other chambers (§7).
* **Casual simulation offline-earnings loop** (§18) left unchanged.
* No hands-on playtest; no physical-device test.

## 25. PR / deploy status
v0.2.3: PR #3 merged to main (Cloudflare check green). v0.3.0: this PR, squash-merged after checks; Cloudflare Pages deploys main. Service worker cache `infinite-bounce-v0.3.0`.

## Files
`CHANGELOG.md`, `GAME_DESIGN.md` (v0.3 section), `README.md`, `docs/ECONOMY.md` (v0.3 section), `docs/chambers.md`, `docs/prestige-sim.md/.json`, `docs/casual-sim.md`, `docs/economy-v0.3-sim.txt`, `docs/physics-measurements.txt`, `docs/screenshots/v030-*.png`.
