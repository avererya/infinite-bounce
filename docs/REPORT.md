# Infinite Bounce v0.1.1 — Report

(v0.1 feature/architecture summary is unchanged; see README.md and GAME_DESIGN.md. This report covers the v0.1.1 update.)

## Top-screen blur: identified cause
Not reproducible as header blur in headless Chrome, and I can't test a real phone. What *was* reproducible and what I changed:
1. **Canvas sized in fractional CSS pixels** (v0.1 measured 390×622.5 at 390×844, 375×443.5 at 375×667 …). The browser resamples such a canvas, softening everything on it, including the dispenser and chamber top. Now floored to whole pixels.
2. **Full-screen 45 % black overlay** shown whenever the pad-inspect sheet opened (a stray tap on the chamber opens it) dimmed the header and chamber — a plausible "faded top" in real play. The backdrop is now transparent.
3. A glowing `text-shadow` on the cash value and a gradient header background — replaced with a solid opaque panel and no glow.
4. iOS standalone `black-translucent` status bar (content under the status bar) → `black`; container height uses `100dvh`.
Honest caveat: the original header gradient/CSS was opaque in v0.1, so if the blur you saw on-device persists, item 4 (status bar / safe-area behaviour) or a device-specific compositor issue are the remaining suspects — send a screenshot/device model and I'll dig further.

## Layout changes
Extra header top spacing `clamp(12px, 2.4vh, 24px)` (+ safe-area inset). At 390×844 the chamber area went 390×622.5 → 390×608 with no change in chamber scale (width-limited); on short screens (e.g. 375×667) the chamber is ~1 % smaller. Bottom nav/actions unchanged and reachable; no page scroll; min touch target 52 px. Checked at 320×568, 360×640, 375×667, 390×844, 412×915, 430×932 and 768×1024, each with and without a simulated 47 px/34 px notch/home-indicator inset (`scripts/layout-check.ts`, screenshots in `docs/screenshots/layout/`).

## Final merge cost configuration
`mergeCost(T) = 50 × 8^(T−1)` in `CONFIG.merge` → T1→2 $50, T2→3 $400, T3→4 $3.2K, T4→5 $25.6K, T5→6 $205K, T6→7 $1.64M, T7→8 $13.1M. (Proposed ×3 growth was tested; see decisions.) `baseCost: 0` = free merging.

## Merge button
One tap → exactly one merge of the highest-tier affordable pair (fallback to lower tiers). Label `Merge T3→T4 / $3.2K`; tinted with the result tier's colour when ready; disabled showing the cheapest cost when pairs exist but none affordable; `need 2 alike` when no pair. Re-plans on every cash/inventory change. Burst effect (ring, sparks, tier-name float). No menu/confirmation/auto-merge. Verified through the real button in headless Chrome (disabled with no cash; one tap → −1 ball, +1 merge, correct cash).

## Economy comparison (simulator; income $/s at 5 / 15 / 30 / 60 min)
Free merge (v0.1) → merge cost (v0.1.1):
* merge-first: 43 / 3.3K / 2.1M / 71M → 5.7 / 78 / 32K / 43.7M
* balls-first: 7 / 264 / 19.8K / 290K (unchanged; never merges within 60 min)
* pads-first: 82 / 14K / 104K / 566K (unchanged)
* pad-levels-first: 268 / 30K / 208K / 911K (unchanged)
* balanced: 342 / 5.3M / 39M / 126M → 187 / 2.5M / 38M / 126M
Merge-first's lead over balls-first: 6×/12×/106×/245× → 0.8×/0.3×/1.6×/150×. **Conclusion:** the cost eliminates merge-first dominance for the first ~30 minutes and merging stays clearly profitable (a balanced player is delayed ≈ 1 min per milestone), but long-run merge compounding (×3 tier value) is not neutralised — by 60 min merging strategies are still ~150× ahead of never-merging ones. Fixing that needs changes beyond this scope (e.g. the ×3 tier progression, which wasn't approved). First-prestige gate (balanced player, perfect reactions): $1B ≈ 18 min, $10B ≈ 27 min, $100B ≈ 50 min — still faster than the 30–60 min target for $1B; a gate around $10B–$100B would fit. Full tables: `docs/compare-output.txt`, `docs/sim-output.txt`.

## Automated test results
* `npm run typecheck` — pass
* `npm test` — 8 files, **108 tests pass** (merge pricing/deduction, smart selection, fallback, no pairs, poor, max tier, rapid presses, inventory consistency, v0.1 save fixture compatibility, version/service-worker consistency, plus all existing physics/economy/save/offline/simulator tests)
* `npm run build` — pass (≈ 129.5 KB JS / 42.4 KB gzip)
* `scripts/layout-check.ts` — 14/14 viewport×safe-area configurations pass (header inside viewport, nothing overlaying it, no filter/blur/mask/opacity on header or ancestors, opaque background, whole-pixel canvas, nav reachable, no scroll, targets ≥ 44 px)
* `scripts/browser-check.ts` — 0 console errors; 60 fps at 20/35/50 balls in headless software-rendered Chrome (**not a phone**); merge button behaviour verified.

## Known limitations
* Long-run merge compounding remains (above). Mid-game still faster than the 30–60 min prestige target at a $1M gate.
* Not tested on physical phones, so on-device blur/safe-area behaviour is unverified; safe-area insets were simulated by CSS variable override.
* Two tabs open at once can overwrite each other's saves; offline rate is an EMA (unchanged from v0.1).
* Pad-inspect sheet now has an invisible full-screen tap-catcher (tap outside to close).

## Decisions / deviations
* Merge cost growth ×8 instead of the proposed ×3 (reason above; trivially configurable).
* Merge button text is `Merge T→T+1` (tier numbers) to fit a 4-column button; full names are in the tooltip.
* Save format and version are unchanged; v0.1 saves load as-is, no retroactive charges.
* Simulator fix: "balanced" strategy no longer leaks state between runs (this changed some v0.1 baseline numbers slightly vs the original report).
* PWA: cache `infinite-bounce-v0.1.1`, and the app reloads once when the new service worker takes over.
