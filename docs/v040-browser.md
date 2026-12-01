# v0.4.0 browser checks

MEASURED in headless Chromium (software rendering, emulated touch phone viewports). Not a physical iOS/Android device.


## Layout (ability strip + bulk selector)

| viewport | chamber height with strip | strip height | chamber without strip (v0.3.3 layout) | change | ability button width | overflow |
|---|---|---|---|---|---|---|
| 320×568 | 297 px | 46 px | 343 px | −13.4 % | 43 px | no |
- ✅ 320×568: strip fits (ability buttons 43×38 px, selector ends at 312 px)
| 360×640 | 367 px | 46 px | 413 px | −11.1 % | 53 px | no |
- ✅ 360×640: strip fits (ability buttons 53×38 px, selector ends at 352 px)
| 375×667 | 394 px | 46 px | 440 px | −10.5 % | 51 px | no |
- ✅ 375×667: strip fits (ability buttons 51×38 px, selector ends at 367 px)
| 390×844 | 562 px | 46 px | 608 px | −7.6 % | 55 px | no |
- ✅ 390×844: strip fits (ability buttons 55×38 px, selector ends at 382 px)
| 393×852 | 570 px | 46 px | 616 px | −7.5 % | 55 px | no |
- ✅ 393×852: strip fits (ability buttons 55×38 px, selector ends at 385 px)
| 414×896 | 613 px | 46 px | 659 px | −7.0 % | 61 px | no |
- ✅ 414×896: strip fits (ability buttons 61×38 px, selector ends at 406 px)
| 430×932 | 648 px | 46 px | 694 px | −6.6 % | 65 px | no |
- ✅ 430×932: strip fits (ability buttons 65×38 px, selector ends at 422 px)

- ✅ ×10 with cash for 4: button reads "Add 4 Balls" · $59
- ✅ tap charged exactly the shown total and bought 4 (balls 5, selection persisted ×10)
- ✅ nothing affordable: disabled, shows next single price ($25)
- ✅ MAX at $1e30 is capped by capacity: "Add 45 Balls"
- ✅ stale displayed plan (price changed underneath): tap refused, nothing charged
- ✅ Upgrades screen shares the ×5 selection ($949.25K+5 levels)
- ✅ no console errors ()
- ✅ fresh save: all four ability buttons locked (muted)
- ✅ tapping a locked ability opens the Skill Tree
- ✅ unlocked: all four READY ("GO")
- ✅ Overdrive rank 3 active: timer "⚡39s", badge "⚡ ×5 income", aria "Overdrive: active, 39 seconds left"
- ✅ second tap while active does not stack (1 activation)
- ✅ all four abilities active simultaneously
- ✅ Merge Madness: Merge button shows the struck-through original and the discounted price ($4.9K $1.03K)
- ✅ reload during the effect: same end time, still active (not extended)
- ✅ Rebirth during Overdrive: effect ended, full 300 s cooldown (299.6 s left)
- ✅ no console errors ()
- ✅ Auto Merge pill visible once unlocked, default OFF ("AUTO OFF")
- ✅ reserve input "2.5B" previews "Keeps $2.5B untouched"
- ✅ negative reserve rejected (Apply disabled, "Invalid amount")
- ✅ rank 10 live: 6 automatic merges, 10 balls left (min 10), max tier 3 (≤ T3), cash $999157 ≥ reserve
- ✅ status explains the wait: "Status: Minimum ball count reached"
- ✅ settings survive reload {"enabled":true,"minBalls":10,"maxTier":3,"reserve":999000}
- ✅ no console errors ()
- ✅ tree shows the Overdrive hub, four ability nodes and Auto Merge
- ✅ no overlapping node circles at the default zoom (30 nodes)
- ✅ ability inspector: rank, effect, next effect, duration, cooldown, next price, remaining cost
- ✅ 10 Cores of 120 (8.3 %) buys directly without confirmation (rank 1)
- ✅ rank 2 (25 of 110 Cores, 22.7 %) asks for the existing Core spending confirmation

## Performance (headless Chromium, 390×844, software rendering; NOT a phone)

| frames in 15 s | median frame | p95 frame | frames > 50 ms | auto merges | balls at end | recycles | invalid balances | JS heap |
|---|---|---|---|---|---|---|---|---|
| 901 | 16.7 ms | 17.8 ms | 0 | 107 | 90 | 0 | none | 8.7 MB |

- ✅ 100 balls + Auto Merge r10 + 4 abilities + bulk MAX purchases: 901 frames, median 16.7 ms, p95 17.8 ms, 107 auto merges, balances valid
- ✅ no console errors ()
