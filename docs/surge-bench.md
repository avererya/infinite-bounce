# Gravity Surge benchmark (v0.4.0)

MEASURED, headless Matter.js (not a phone), shipped v0.3.3 physics (minimum rebound, √g kick rule, 800 px/s speed clamp unchanged), 4 seeds × 40 s per cell after an 8 s warm-up, all nine chambers, tier-1 balls, 5.1 min wall time on 4 processes. "Income" = qualifying pad hits per second (every hit is worth the same, so a hit-rate ratio is an income ratio). Gravity Surge adds +0.50 … +0.95 of BASELINE gravity to the regular + permanent Gravity sum (never multiplies it), so the combined multipliers below are exactly what the game passes to physics.

## Relative income vs. the same machine WITHOUT Surge (mean over all nine chambers)

| case | without → with | 1b/1p | 10b/1p | 10b/3p | 20b/3p | 20b/halfp | 50b/halfp | 50b/allp | 100b/3p | 100b/allp | mean | worst chamber cell |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| fresh machine, Surge r1 | ×1.00 → ×1.50 | ×1.38 | ×1.34 | ×1.39 | ×1.36 | ×1.33 | ×1.30 | ×1.19 | ×1.60 | ×1.18 | ×1.34 | hourglass 1/1 ×0.89 |
| fresh machine, Surge r5 | ×1.00 → ×1.70 | ×1.66 | ×1.46 | ×1.57 | ×1.51 | ×1.46 | ×1.42 | ×1.25 | ×1.82 | ×1.23 | ×1.49 | tower 50/all ×1.09 |
| fresh machine, Surge r10 | ×1.00 → ×1.95 | ×1.92 | ×1.66 | ×1.78 | ×1.69 | ×1.63 | ×1.54 | ×1.32 | ×2.05 | ×1.29 | ×1.65 | tower 50/all ×1.11 |
| regular 5, Surge r10 | ×1.25 → ×2.20 | ×1.98 | ×1.54 | ×1.65 | ×1.56 | ×1.53 | ×1.44 | ×1.27 | ×1.61 | ×1.22 | ×1.53 | tower 50/all ×1.09 |
| max Gravity, Surge r1 | ×1.75 → ×2.25 | ×1.29 | ×1.22 | ×1.24 | ×1.23 | ×1.21 | ×1.17 | ×1.11 | ×1.21 | ×1.09 | ×1.20 | hourglass 1/1 ×0.91 |
| max Gravity, Surge r5 | ×1.75 → ×2.45 | ×1.42 | ×1.30 | ×1.35 | ×1.32 | ×1.29 | ×1.23 | ×1.15 | ×1.29 | ×1.12 | ×1.27 | hourglass 1/1 ×0.76 |
| max Gravity, Surge r10 | ×1.75 → ×2.70 | ×1.43 | ×1.41 | ×1.48 | ×1.44 | ×1.40 | ×1.29 | ×1.20 | ×1.40 | ×1.15 | ×1.36 | bowl 1/1 ×0.80 |

## Per chamber: mean relative income of the Surge (with ÷ without)

| chamber | ×1.00→×1.50 | ×1.00→×1.70 | ×1.00→×1.95 | ×1.25→×2.20 | ×1.75→×2.25 | ×1.75→×2.45 | ×1.75→×2.70 |
|---|---|---|---|---|---|---|---|
| The Box | ×1.31 | ×1.41 | ×1.54 | ×1.44 | ×1.18 | ×1.26 | ×1.34 |
| The Funnel | ×1.34 | ×1.49 | ×1.64 | ×1.54 | ×1.18 | ×1.26 | ×1.35 |
| The Bowl | ×1.30 | ×1.45 | ×1.65 | ×1.53 | ×1.21 | ×1.32 | ×1.27 |
| The Hexagon | ×1.49 | ×1.72 | ×1.94 | ×1.76 | ×1.24 | ×1.31 | ×1.41 |
| The Diamond | ×1.45 | ×1.61 | ×1.81 | ×1.60 | ×1.21 | ×1.30 | ×1.44 |
| The Hourglass | ×1.21 | ×1.32 | ×1.46 | ×1.36 | ×1.11 | ×1.14 | ×1.22 |
| The Tower | ×1.35 | ×1.49 | ×1.68 | ×1.50 | ×1.22 | ×1.32 | ×1.43 |
| The Trapezoid | ×1.28 | ×1.41 | ×1.55 | ×1.45 | ×1.19 | ×1.29 | ×1.38 |
| The Octagon | ×1.34 | ×1.46 | ×1.63 | ×1.61 | ×1.23 | ×1.28 | ×1.35 |

## Cells where the Surge LOWERED income (chamber × configuration, of 81)

| case | below ×1.00 | below ×0.95 | cells below ×0.95 |
|---|---|---|---|
| fresh machine, Surge r1 | 1 | 1 | hourglass 1/1 ×0.89 |
| fresh machine, Surge r5 | 0 | 0 | — |
| fresh machine, Surge r10 | 0 | 0 | — |
| regular 5, Surge r10 | 0 | 0 | — |
| max Gravity, Surge r1 | 1 | 1 | hourglass 1/1 ×0.91 |
| max Gravity, Surge r5 | 1 | 1 | hourglass 1/1 ×0.76 |
| max Gravity, Surge r10 | 2 | 2 | bowl 1/1 ×0.80, hourglass 1/1 ×0.89 |

## Diagnostics by combined multiplier (mean over chambers and configurations)

| gravity | source | pad hits/s | mean speed px/s | max speed px/s | bounce height px | side-pad share* | pile-up % | stationary % | dead floor % | recycles/ball/min | min-rebound boosts/ball/min | escaped | ms per sim-s |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| ×1.00 | no Gravity upgrades, no Surge | 31.3 | 328 | 800 | 85 | 25.7 % | 7.48 | 3.91 | 0.68 | 0.051 | 15.0 | 0 | 6.1 |
| ×1.25 | regular 5 | 35.5 | 341 | 800 | 76 | 24.9 % | 6.97 | 3.23 | 0.63 | 0.024 | 17.0 | 0 | 6.0 |
| ×1.50 | Surge r1 on a fresh machine (1 + 0.50) | 39.1 | 350 | 800 | 69 | 24.2 % | 6.74 | 2.88 | 0.60 | 0.011 | 19.9 | 0 | 6.2 |
| ×1.70 | Surge r5 on a fresh machine (1 + 0.70) | 41.7 | 356 | 800 | 65 | 23.6 % | 6.66 | 2.61 | 0.59 | 0.006 | 20.8 | 0 | 6.4 |
| ×1.75 | max regular + permanent, no Surge | 42.2 | 356 | 800 | 64 | 23.5 % | 6.65 | 2.61 | 0.58 | 0.005 | 21.3 | 0 | 6.5 |
| ×1.95 | Surge r10 on a fresh machine (1 + 0.95) | 44.7 | 360 | 800 | 59 | 23.0 % | 6.52 | 2.37 | 0.57 | 0.003 | 23.0 | 0 | 6.5 |
| ×2.20 | regular 5 + Surge r10 | 47.5 | 363 | 800 | 55 | 22.4 % | 6.44 | 2.17 | 0.56 | 0.001 | 25.9 | 0 | 6.8 |
| ×2.25 | max Gravity + Surge r1 | 47.9 | 363 | 800 | 53 | 22.2 % | 6.41 | 2.19 | 0.55 | 0.001 | 27.7 | 0 | 6.9 |
| ×2.45 | max Gravity + Surge r5 | 49.9 | 365 | 800 | 50 | 21.9 % | 6.39 | 2.06 | 0.55 | 0.001 | 29.8 | 0 | 7.0 |
| ×2.70 | max Gravity + Surge r10 (maximum) | 52.3 | 367 | 800 | 47 | 21.4 % | 6.38 | 1.96 | 0.54 | 0.000 | 34.3 | 0 | 7.3 |

*side-pad share: mean over cells with ≥ 3 active pads in chambers that have side-wall slots.

## 100-ball machines (all pads): per chamber

| chamber | hits/s ×1.00 | ×1.95 | ×1.75 | ×2.70 | pile-up % ×1.75 → ×2.70 | stationary % ×1.75 → ×2.70 | escapes ×2.70 | ms per sim-s ×1.75 → ×2.70 |
|---|---|---|---|---|---|---|---|---|
| The Box | 105.8 | 134.4 | 131.0 | 151.6 | 5.6 → 7.6 | 1.49 → 1.49 | 0 | 12.4 → 14.1 |
| The Funnel | 104.0 | 129.2 | 125.1 | 140.7 | 11.7 → 14.4 | 2.09 → 2.23 | 0 | 16.5 → 20.4 |
| The Bowl | 99.8 | 126.9 | 122.7 | 140.0 | 9.4 → 12.4 | 1.84 → 1.96 | 0 | 16.3 → 19.3 |
| The Hexagon | 100.4 | 132.3 | 126.5 | 147.3 | 13.9 → 15.9 | 2.38 → 2.39 | 0 | 16.9 → 22.0 |
| The Diamond | 104.2 | 138.6 | 132.9 | 153.6 | 14.9 → 17.1 | 2.49 → 2.60 | 0 | 19.6 → 23.8 |
| The Hourglass | 85.0 | 121.2 | 115.1 | 141.5 | 6.9 → 7.8 | 1.76 → 1.57 | 0 | 15.0 → 15.8 |
| The Tower | 140.0 | 161.8 | 158.4 | 170.0 | 24.2 → 24.6 | 3.82 → 3.73 | 0 | 21.2 → 27.6 |
| The Trapezoid | 103.8 | 139.0 | 133.3 | 156.6 | 8.7 → 9.8 | 1.83 → 1.72 | 0 | 15.0 → 16.3 |
| The Octagon | 97.3 | 125.1 | 121.3 | 138.9 | 7.9 → 10.3 | 1.70 → 1.76 | 0 | 14.4 → 18.2 |

## Transition: activation and expiry (50 balls, half the pads, ×1.75 → ×2.70 for 38 s → ×1.75)

Same seed with and without the Surge. "after" = the 20 s after expiry; a working minimum rebound means the after-phase matches the control.

| chamber | before hits/s (surge / control) | during | after | stationary % after (surge / control) | escapes (all phases) |
|---|---|---|---|---|---|
| The Box | 81.3 / 81.3 | 86.0 / 64.7 | 64.9 / 64.4 | 0.82 / 0.75 | 0 / 0 |
| The Funnel | 90.2 / 90.2 | 88.7 / 71.3 | 72.5 / 72.2 | 0.83 / 0.72 | 0 / 0 |
| The Bowl | 77.0 / 77.0 | 79.7 / 61.1 | 61.0 / 61.4 | 0.94 / 0.89 | 0 / 0 |
| The Hexagon | 72.5 / 72.5 | 76.7 / 57.8 | 57.5 / 58.1 | 1.38 / 1.40 | 0 / 0 |
| The Diamond | 81.5 / 81.5 | 85.0 / 64.0 | 65.2 / 64.6 | 1.20 / 1.34 | 0 / 0 |
| The Hourglass | 63.5 / 63.5 | 75.5 / 59.8 | 60.5 / 60.6 | 0.99 / 0.99 | 0 / 0 |
| The Tower | 119.3 / 119.3 | 109.6 / 93.9 | 95.2 / 95.1 | 1.15 / 1.12 | 0 / 0 |
| The Trapezoid | 63.6 / 63.6 | 67.3 / 50.5 | 50.4 / 50.4 | 1.03 / 0.96 | 0 / 0 |
| The Octagon | 69.8 / 69.8 | 74.7 / 55.4 | 56.3 / 55.4 | 0.93 / 0.95 | 0 / 0 |

