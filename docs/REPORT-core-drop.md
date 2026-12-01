# Core Drop — implementation report (v0.4.1)

Labels used throughout: **MEASURED** = produced by running the shipped code (unit tests, headless simulation, headless browser).
**SIMULATED** = economy/campaign model output (not player data). **CALCULATED** = arithmetic from formulas or measured distributions.
**ASSUMPTION** = not verified. No physical iOS or Android device was used for any test in this report.

## 1. Implementation summary

- New Rebirth minigame **Core Drop**: after confirming a Rebirth the player positions one Core ball above a 7-row peg board and drops it
  into one of seven slots (10 / 7 / 4 / 2 / 4 / 7 / 10 %). Bonus Cores = `ceil(base × bonus)`; Skip = +2 %.
- Files: `src/coredrop/board.ts` (geometry + isolated physics), `src/core/rebirthtx.ts` (transaction state machine), `src/ui/coredrop.ts`
  (overlay), changes in `src/core/prestige.ts` (performPrestige split into `canLockRebirth` + `applyRebirth`, behaviour unchanged),
  `src/core/state.ts`, `src/core/save.ts` (schema 10), `src/game.ts`, `src/ui/rebirth.ts`, `src/ui/ui.ts`, `src/main.ts`, `index.html`,
  `src/ui/styles.css`, `src/sim/prestigesim.ts` (optional Core Drop model for campaigns).
- Tools: `scripts/coredrop-tune.ts` (board search), `scripts/coredrop-bench.ts` (benchmark → `docs/coredrop-bench.md/.json`),
  `scripts/coredrop-check.ts` (headless browser flows + layout). Tests: `tests/coredrop.test.ts` (32 tests, 7 of them combined with Overdrive).
- Built in parallel with v0.4.0 Overdrive, then merged onto it: version **0.4.1**, save schema **10**, service-worker cache `infinite-bounce-v0.4.1`.

## 2. Final Rebirth flow

1. Eligibility (unchanged) → 2. Rebirth screen → 3. base reward + existing info + Core Drop range → 4. choose chamber →
5. confirm (dialog states the base reward is locked and never at risk) → 6. `lockRebirth`: base reward (existing formula and Core
Rewards modifiers), chamber, Rebirth number, completed-run snapshot and a random 32-bit seed are stored in `state.pendingRebirth`
(status `awaiting`) and saved → 7. Core Drop opens → 8. position and Drop (`commitDrop`: release x saved, status `committed`) →
9. ball falls (playback of the committed simulation) → 10. on landing `resolveDrop` records slot / bonus / bonus Cores / final reward
(status `resolved`), summary shown → 11. Continue → 12. `settleRebirth`: Core Drop statistics + existing `applyRebirth` (award, history,
chamber stats, reset, chamber, loadout, threshold) and the transaction is removed, in one mutation and one save write.

## 3. Final board geometry

Logical board 300 × 420 units (`BOARD` in `src/coredrop/board.ts`, version 1). Seven staggered rows, 34 apart from y = 92, pegs
40 apart (radius 3.5; pegs closer than a ball-width to a wall are omitted) plus half-pegs on both walls on odd rows. Slot dividers
(4 wide, rounded tops) from y = 334 to the floor. Slot widths **25 | 37 | 40 | 96 | 40 | 37 | 25** — progressively narrower outward;
the narrowest slot leaves 21 units for a 14-unit ball. Release area: centre ± 50 (exactly the central third), at y = 40. Ball radius 7.
Fully symmetric (unit-tested).

Measured (tuning): with this peg lattice the ball leaves the last row through discrete lanes, and the dividers sit between lanes, so
changing slot widths by a few units does not move probabilities; the distribution was tuned with restitution and air drag (below),
and the widths were chosen within the lane gaps to be progressively narrower.

## 4. Board screenshots

Headless Chromium captures in `docs/screenshots/coredrop/`: `rebirth-screen.png`, `aim-390x844.png`, `result-390x844.png`,
`stats.png`, and `aim-WxH.png` / `result-WxH.png` for 320×568, 360×640 (reduced motion), 375×667, 390×844, 412×915, 430×932,
768×1024, 1280×800 and 844×390 (landscape).

## 5. Player interaction

Drag (touch or mouse, pointer capture, `touch-action: none` so the page never scrolls), tap anywhere on the board to move the ball to
that x, ◀ / ▶ buttons (5 units), keyboard on the focused board (`role="slider"`, ← → 2 units, Shift 10, Home/End, Enter/Space drops),
explicit **Drop** button. Default position: centre. The position is clamped to the release area. After Drop: no steering, no
repositioning, Drop/Skip disabled, no second ball, no retry. Release height and initial velocity are fixed; the committed seed adds a
small variation (± 1.5 units position, ± 24 units/s sideways speed) so the same position does not always give the same slot.

## 6. Reward calculation and rounding

`bonusCores = ceil(base × p / 100)` with p ∈ {2, 4, 7, 10} as whole percentages (avoids `100 × 0.07 = 7.000000000000001 → 8`; tested
for every base 1–5,000), `final = base + bonus` (`addAmount`, capped at MAX_AMOUNT 1e300). Applied after every existing modifier;
the base formula is untouched. The final reward goes to available and lifetime Cores through the normal Rebirth award; the passive
multiplier `1 + 0.01 × availableCores` therefore includes the bonus. The spec's example table is reproduced exactly (unit test).

## 7. Skip behaviour

"Skip Core Drop (take +2%)" is available only before dropping. It resolves the transaction at +2 % with the same rounding (mode
`skipped`) and shows the summary; Continue completes the Rebirth. Skips are counted separately (`coreDrop.skips`,
`skipBonusCores`) and never as 2 % landings.

## 8. Physics configuration

Own `Matter.Engine` per drop (never the main world), created and cleared inside `simulateDrop`. Gravity 238 units/s², ball
restitution 0.53 (pegs 0.53, walls 0.3, dividers 0.1, floor 0), no friction, air drag 0.028, infinite inertia (no spin), fixed step
1/120 s, 8 position / 6 velocity iterations, speed cap 900 units/s. Internally lengths and gravity are scaled ×4 because Matter treats
contacts slower than ~120 px/s as resting and ignores restitution there; scaling keeps the motion in board units identical while every
bounce is a real bounce. Nothing from the main machine is read (gravity upgrades, Gravity Surge, tier, minimum rebound, chamber, pads,
capacity, abilities); unit test confirms changes to the main state do not change a drop. A ball is "landed" when its centre crosses
dividerTop + radius; the slot is fixed at that moment (exactly once) and the remaining motion is a presentational settle inside that slot,
so it cannot bounce out after commitment. Containment: walls and ceiling extend beyond the board; any position outside the board
counts as an escape (fallback). No main-machine recycling is used.

## 9. Target vs measured reward probabilities (MEASURED, 20,000 simulated drops, uniform release positions)

| Bonus | Target probability | Measured probability | Difference |
|---|---:|---:|---:|
| 2% | 40% | 41.37% | +1.37 pp |
| 4% | 30% | 29.37% | −0.63 pp |
| 7% | 20% | 18.75% | −1.25 pp |
| 10% | 10% | 10.52% | +0.52 pp |

All within the acceptable ranges (35–45 / 25–35 / 15–25 / 8–12); sum 100 %. Three independent 5,000-drop seed sets with random
positions: 2 % 40.7–42.5 %, 4 % 29.2–29.5 %, 7 % 18.0–18.8 %, 10 % 10.3–11.0 %.

## 10. Individual reward-slot probabilities (MEASURED, same 20,000 drops)

| Slot | Bonus | Width | Target | Measured |
|---|---:|---:|---:|---:|
| Far left | 10% | 25 | 5% | 5.38% |
| Left outer | 7% | 37 | 10% | 9.38% |
| Left inner | 4% | 40 | 15% | 14.64% |
| Center | 2% | 96 | 40% | 41.37% |
| Right inner | 4% | 40 | 15% | 14.73% |
| Right outer | 7% | 37 | 10% | 9.37% |
| Far right | 10% | 25 | 5% | 5.13% |

Left/right symmetry: 29.41 % vs 29.23 % (0.17 pp).

## 11. Release-position analysis (MEASURED, 21 positions × 1,000 drops)

Full table in `docs/coredrop-bench.md`. Highest 10 % rate: x = 170 (centre + 20): 16.4 %. Lowest: x = 155: 4.1 %. Highest expected
bonus: x = 170, 4.77 % (uniform play 4.37 %). Centre (default) 4.32 %. Edges of the release area favour 4 %/7 % (≈ 27 % 2 %).
No position is close to a guaranteed high reward: the best 10 % position still lands on 2 % 39 % of the time. Position matters
(4.0–4.8 % expected), but by about ±10 % of the bonus. No geometry change was needed.

## 12. Average bonus percentage

MEASURED average landing bonus 4.37 % (target 4.40 %). CALCULATED average actual bonus after rounding (measured distribution):
20 % at base 5, 10 % at base 10, 5.6 % at 25, 4.55 % at 50, 4.37 % from 100 up.

## 13. Drop duration (MEASURED, simulated physics seconds, 20,000 drops)

Mean 5.42 s, median 5.51 s, 95th percentile 7.22 s, maximum 7.68 s, release → landing; playback is real time, result appears
immediately on landing (~0.3 s pop). Headless browser wall clock for one drop: 5.6 s. With reduced motion (OS setting or the game's
"Reduced effects") playback is 3× faster (same frames, same result).

## 14. Stuck-ball and fallback frequencies (MEASURED)

0 recovery nudges, 0 fallbacks and 0 escapes in the 20,000-drop benchmark (and in the 400- and 2,000-drop unit tests). Recovery mechanism (kept, deterministic):
if the ball moves slower than 10 units/s for 0.8 s before landing, a nudge of 50–90 units/s in a seed-chosen left/right direction
(slightly upward) is applied — direction from the committed seed, never aimed at a slot, not player-controllable. Limit 15 s: an
unresolved drop settles at +2 % (mode `fallback`, counted separately). During tuning, boards with high air drag produced balls
perched on peg tops (≈ 3 % of drops); those candidates were rejected rather than relying on the nudge.

## 15. Deterministic replay (MEASURED)

2,000 random drops each simulated three times (recorded, unrecorded, with unrelated Matter bodies created in between): 2,000 / 2,000
identical slots, times and trajectories. Unit tests cover 25 positions. Browser: reload during the drop replays the committed seed and
position. Same-device replay is exact; cross-device bit-for-bit floating-point equality is an ASSUMPTION (see §28), but once a drop
is resolved the stored result is used, so a resolved result can never change.

## 16. Transaction safety and persistence

State machine `awaiting → committed → resolved → (settled = removed)`, every step guarded by transaction id + status: duplicate
confirms, Drop taps, Skip after Drop, duplicate Continue all return null (unit + browser tests). The seed is fixed at lock time, the
release position is written to storage *before* the outcome is computed (if that write fails, the drop does not start). Reload
before / during / after the drop and after settlement restore the same step (browser-tested). Settlement is a single synchronous
mutation followed by one `localStorage` write, so no saved state has Cores awarded without the reset. If that write fails, the stored
save still holds the resolved transaction and a reload settles it exactly once (unit-tested). Save sanitizing recomputes bonus and final
Cores from the locked base and bonus and drops inconsistent transactions (the machine was never reset, so the player returns to it).
Multiple tabs: a `storage` listener adopts a save that is ahead (more Rebirths or a later step of the transaction) and writes back a
pending transaction that a stale tab's autosave overwrote (browser-tested with two tabs; no double award). Deliberate save editing is
not protected against.

## 17. Offline income interaction

At lock, `lastActive` is stamped; while pending, the frame loop does not step physics or count play time, and visibility/load runs
skip offline claims and only re-stamp `lastActive`. So no income accrues to either machine during Core Drop (unit + browser tested:
cash and run earnings unchanged while pending). Offline earnings claimed before confirming are part of the run earnings and therefore
of the locked base (unit test). Settlement resets the rate history (existing rule) and stamps `lastActive`; the new machine earns
normally afterwards (browser-tested). Offline caps, efficiency and Idle Mastery are untouched.

## 18. Overdrive integration status

v0.4.0 Overdrive merged to `main` (PR #8) while Core Drop was in progress. As agreed with the Overdrive thread, Core Drop was merged
on top of it and takes schema 10 (Overdrive kept schema 9). Conflicts (config, save, state, game, styles, changelog, README, version
files, one v0.3.3 test) were resolved by keeping both sides; nothing of Overdrive's was dropped. Integration:
- `lockRebirth` calls Overdrive's `endAbilitiesForRebirth(state, now)` when the reward is locked: running abilities end and start their
  full cooldown; cooldowns already running keep their timestamps. `applyRebirth` still calls it at settlement (a no-op by then), so the
  plain `performPrestige` path behaves as in v0.4.0.
- `Game.confirmRebirth` stops Auto Merge (timer, last result and counter reset); the frame loop returns before physics, income, ability
  statistics and the Auto Merge tick while a Rebirth is pending; `activateAbility` and the ability strip already refuse while
  `game.rebirthPending` (Overdrive's hook now reads the real field).
- At settlement the existing reset runs (`startNextRun` resets the Auto Merge timer); Auto Merge settings, ability ranks and remaining
  cooldowns persist; nothing is reactivated.
- Core Drop never reads ability state; the bonus is `ceil(base × slot%)` only.

**Combined tests (MEASURED, headless `Game` with real main-machine physics, `src/sim/headless.ts`):** Rebirth while Overdrive,
Gravity Surge, Critical Frenzy, Merge Madness, and all four are active → effects end at lock, cooldowns = lock time + full cooldown,
30 s of frozen machine with no income / merges / Auto Merge, all activations refused, drop outcome equals the pure simulation, bonus
has no ability multiplier, cooldowns preserved through settlement, not reactivated, Auto Merge setting persists and merges again on the
next machine, the next machine earns; reload during Core Drop keeps abilities ended. Overdrive's own suite (411 tests) passes unchanged
except one version-number pin.

## 19. Core Drop statistics

`meta.coreDrop`: physical drops, skips, fallbacks, bonus Cores (all modes) and from skips, landings per bonus, highest single bonus,
sums for average landing % and average actual % (landed drops only). Shown as a compact "Core Drop" group on Statistics (only once
there is at least one Core Drop). Fallbacks appear only when non-zero.

## 20. Rebirth history changes

New optional fields `baseCores`, `dropBonus`, `bonusCores`, `dropMode` on records created by Core Drop; `cores` is the final reward.
Older records are unchanged (no invented outcomes; migration test). "Highest Core reward" and chamber "Highest Core reward" use the
final reward. The Statistics history row shows "base X + Y (Core Drop +7%)".

## 21. Economy impact

CALCULATED expected bonus per Rebirth: base 5 → +1 (20 %), 10 → +1 (10 %), 25 → +1.4, 50 → +2.3, 100 → +4.4, ≥ 1,000 → 4.37 %.
SIMULATED campaigns (balanced buyer/skills, aggressive spending, no offline time, no abilities or Auto Merge — run on the v0.3.3
economy before Overdrive and the later 25 % → 20 % ball-price change merged; neither changes the Core reward formula, so the
relative Core Drop effect is expected to carry over, but the absolute times/counts are from the older economy; `docs/coredrop-bench.md`):

| Lifetime Cores | #10 | #25 | #50 | #100 | #250 | vs none at #250 |
|---|---:|---:|---:|---:|---:|---:|
| Rebirth at 5× reward, no Core Drop | 250 | 625 | 1.27K | 2.79K | 7.83K | — |
| always skip | 260 | 650 | 1.33K | 2.90K | 8.13K | +3.8 % |
| target distribution | 267 | 658 | 1.36K | 2.97K | 8.35K | +6.5 % |
| measured physics | 263 | 659 | 1.37K | 2.98K | 8.36K | +6.7 % |
| best position (x = 170) | 262 | 661 | 1.37K | 3.00K | 8.41K | +7.3 % |
| always +10 % (sensitivity only) | 280 | 700 | 1.46K | 3.13K | 8.86K | +13.1 % |
| Rebirth immediately, no Core Drop | 50 | 125 | 250 | 500 | 1.27K | — |
| immediately, any Core Drop mode | 60 | 150 | 300 | 600 | 1.56K | +22.6 % |

- Early Rebirths: a 5-Core reward always becomes 6 (+20 %), 25 becomes 26–28. Early permanent upgrades (1–3 Core ranks) are reached
  a little sooner; first-skill-tree timing is unchanged (it unlocks at Rebirth #1 regardless).
- Passive income: each bonus Core adds +1 % while unspent (e.g. +4 Cores at base 100 = +4 percentage points).
- Long term (≥ 100-Core rewards): ≈ +4.4 % Cores per Rebirth, compounding to ≈ +7 % lifetime Cores by #250 in the 5×-policy model.
  Active time to #250 is about equal (the minigame's ~8 s per Rebirth is offset by faster progression).
- **Unexpected consequence:** players who Rebirth at the threshold (reward 5) get a flat +20 % because of the upward rounding, whatever
  the slot: +22.6 % lifetime Cores by #250, and the minigame outcome is irrelevant at that size (all slots give +1). This is the spec's
  intended rounding; noted for your decision (§28 recommendations), no change made.
- The "passive bonus at #250" column in the bench output depends on when the spending policy last bought ranks and is not a meaningful
  comparison; ignore it.

## 22. Save migration results

Schema 9 → 10 (`MIGRATIONS[9]`, after Overdrive's 8 → 9): adds zeroed `meta.coreDrop`, leaves `pendingRebirth` absent. Unit tests:
cash, run, Cores, lifetime Cores, history unchanged; no invented outcomes; idempotent; a v0.3.3 (schema 8) save passes through both
steps (Auto Merge defaults + Core Drop stats); v0.1-era saves still migrate through to 10. Existing save tests updated only
where they pinned the version number. Export/import with a pending (committed) transaction restores it without a new outcome
(unit + browser). Numeric safety: amounts sanitized with the existing `sanitizeAmount`; transaction amounts recomputed.

## 23. Mobile layout results (MEASURED in headless Chromium with emulated viewports — not physical devices)

At 320×568, 360×640, 375×667, 390×844, 412×915, 430×932, 768×1024, 1280×800 and 844×390 landscape: whole board visible with the
fixed 300:420 aspect, Drop / Skip / Continue on screen, Drop and Continue ≥ 44 px tall, no horizontal overflow, no page errors.
Board size: 252 × 354 px at 320×568, 374 × 523 at 390×844, 267 × 374 in landscape 844×390 (two-column layout), 520 × 728 at 768×1024. Safe-area insets are applied via
the existing CSS variables (not exercised by headless emulation). Drag does not scroll the page.

## 24. Automated test results

`npm test` (after merging Overdrive): 18 files, **443 tests passed** (411 on main + 32 Core Drop, incl. 7 combined Overdrive tests). Covered: reward table / rounding / extremes, board symmetry,
release clamp, slot boundaries, deterministic replay, containment and time limit (400 drops), distribution + every slot reachable
(2,000 drops), independence from main machine, lock / commit / resolve / skip / settle, duplicates, reload at every step, interrupted
persistence, export/import, sanitizing, no income while pending, offline before lock, lock hook, migration + idempotence.

## 25. Type check and production build

`tsc --noEmit` clean; `npm run build` succeeds (JS ≈ 217 KB, 71 KB gzip).

## 26. Browser testing results

`scripts/coredrop-check.ts` — 61 checks, all passing, headless Chromium (Playwright build), emulated touch phones and desktop:
Rebirth screen range, confirm dialog, lock, frozen machine, duplicate requests, keyboard + drag + clamp, no scroll, committed save
before landing, Skip disabled after Drop, landing and summary, reload after landing / before drop / during drop / after settlement,
Continue double-tap, statistics, skip flow, import of a committed drop, two tabs, 9 viewport layouts (one with reduced motion).
After merging Overdrive the full Core Drop check (61) and Overdrive's own browser check `scripts/v040-check.ts` (38) both pass on the combined build.
**Not tested on a physical iOS or Android device.**

## 27. Deviations from the requested design

- Board coordinates are internally scaled ×4 inside Matter (§8); the logical geometry is unchanged.
- Rebirth now always goes through Core Drop; the old "Reborn!" summary dialog is replaced by the Core Drop result card (which includes
  passive bonus and next chamber) plus a toast; the first Rebirth still shows a "Skill Tree unlocked" dialog.
- Skill-tree purchases are also blocked while a Rebirth is pending (the spec listed machine purchases; blocking Core spending keeps
  the previewed loadout and the locked transaction consistent).
- Version 0.4.1 / schema 10 because Overdrive (0.4.0 / schema 9) merged first.

## 28. Known issues and unverified assumptions

- ASSUMPTION: identical floating-point results across browsers/devices for a replay of a *committed but unresolved* drop. Same device
  is verified; a save moved to another device mid-drop could in principle land differently. Resolved drops are stored, so unaffected.
- If the board geometry ever changes, `BOARD_VERSION` must be bumped and the old spec kept for replays (documented in code; only v1
  exists).
- Multi-tab protection relies on `storage` events (same browser profile); it is "where practical", not a lock.
- Recommendation (not implemented): if the +20 % effective bonus on 5-Core Rebirths is more than wanted, round to nearest with a
  minimum of 1 only above some base, or keep as is (spec says acceptable).
- Physical device feel (touch accuracy, frame pacing on low-end phones) is unverified.

## 29. PR status

See the PR for this branch (`claude/project-thread-2hp64v` → `main`).

## 30. Deployment status

Cloudflare Pages deploys `main` via its Git integration (build `npm run build`, output `dist`) once the PR is merged. See the PR /
thread for whether it has been merged; the live deployment itself was not verified from this environment.
