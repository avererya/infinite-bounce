# Gravity benchmark (v0.3.2)

MEASURED, headless Matter.js (not a phone), v0.3.1 physics with the minimum rebound, 4 seeds × 40 s per cell after an 8 s warm-up, all nine chambers, tier-1 balls, 4.2 min wall time on 4 processes. "Income" = qualifying pad hits per second relative to the same chamber/configuration at gravity ×1.00 (every hit is worth the same, so the ratio is the income ratio; Double Hit and crits are payout effects and do not change it). Gravity changes the real acceleration (g = 700 px/s² × multiplier); the minimum-rebound speed is recomputed from the effective gravity, so the minimum bounce HEIGHT stays 10 % of the chamber height. The energized pad kick (300 px/s at baseline) is scaled by √(gravity multiplier) so a kick lifts a ball to the same height at every gravity (compatibility adjustment, justified in gravity-compat.md; the kick-unchanged results are in gravity-bench-kick-unchanged.md); the speed clamp (800 px/s) is unchanged. Physics sees only the combined multiplier, so a permanent rank and a regular rank of the same total behave identically.

## Relative income (mean over all nine chambers)

| gravity | source | 1b/1p | 3b/2p | 5b/3p | 10b/3p | 20b/5p | 35b/halfp | 50b/allp | 100b/3p | 100b/allp | mean |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ×1.00 | rank 0 (baseline) | ×1.00 | ×1.00 | ×1.00 | ×1.00 | ×1.00 | ×1.00 | ×1.00 | ×1.00 | ×1.00 | ×1.00 |
| ×1.05 | regular 1 | ×1.09 | ×1.00 | ×1.03 | ×1.04 | ×1.03 | ×1.03 | ×1.02 | ×1.09 | ×1.02 | ×1.04 |
| ×1.10 | permanent 2 (or regular 2) | ×1.02 | ×1.07 | ×1.07 | ×1.08 | ×1.07 | ×1.06 | ×1.05 | ×1.13 | ×1.05 | ×1.06 |
| ×1.15 | regular 3 | ×1.04 | ×1.15 | ×1.13 | ×1.11 | ×1.10 | ×1.09 | ×1.06 | ×1.23 | ×1.06 | ×1.11 |
| ×1.25 | regular 5 (or permanent 5) | ×1.15 | ×1.21 | ×1.20 | ×1.20 | ×1.18 | ×1.16 | ×1.10 | ×1.35 | ×1.10 | ×1.18 |
| ×1.40 | regular 8 | ×1.31 | ×1.35 | ×1.32 | ×1.32 | ×1.28 | ×1.26 | ×1.15 | ×1.54 | ×1.15 | ×1.30 |
| ×1.50 | regular 10 (or 5 + permanent 5) | ×1.38 | ×1.41 | ×1.43 | ×1.39 | ×1.35 | ×1.32 | ×1.19 | ×1.60 | ×1.18 | ×1.36 |
| ×1.60 | regular 10 + permanent 2 | ×1.65 | ×1.52 | ×1.51 | ×1.49 | ×1.42 | ×1.38 | ×1.22 | ×1.71 | ×1.21 | ×1.46 |
| ×1.75 | regular 10 + permanent 5 (maximum) | ×1.68 | ×1.66 | ×1.64 | ×1.60 | ×1.53 | ×1.47 | ×1.26 | ×1.82 | ×1.25 | ×1.55 |

## Per chamber (mean over configurations) and worst configuration

| chamber | ×1.05 | ×1.10 | ×1.15 | ×1.25 | ×1.40 | ×1.50 | ×1.60 | ×1.75 | worst cell at ×1.75 |
|---|---|---|---|---|---|---|---|---|---|
| The Box | ×1.03 | ×1.04 | ×1.08 | ×1.17 | ×1.23 | ×1.33 | ×1.42 | ×1.49 | 50/all: ×1.22 |
| The Funnel | ×1.02 | ×1.04 | ×1.06 | ×1.14 | ×1.26 | ×1.35 | ×1.42 | ×1.52 | 100/all: ×1.20 |
| The Bowl | ×1.03 | ×1.06 | ×1.13 | ×1.16 | ×1.28 | ×1.32 | ×1.42 | ×1.52 | 100/all: ×1.23 |
| The Hexagon | ×1.05 | ×1.09 | ×1.16 | ×1.24 | ×1.45 | ×1.52 | ×1.67 | ×1.79 | 100/all: ×1.26 |
| The Diamond | ×1.05 | ×1.08 | ×1.13 | ×1.24 | ×1.39 | ×1.49 | ×1.58 | ×1.70 | 100/all: ×1.27 |
| The Hourglass | ×1.03 | ×1.04 | ×1.05 | ×1.09 | ×1.20 | ×1.19 | ×1.34 | ×1.37 | 20/5: ×1.26 |
| The Tower | ×1.09 | ×1.12 | ×1.16 | ×1.27 | ×1.36 | ×1.39 | ×1.47 | ×1.56 | 50/all: ×1.10 |
| The Trapezoid | ×1.01 | ×1.05 | ×1.09 | ×1.15 | ×1.22 | ×1.30 | ×1.36 | ×1.40 | 1/1: ×1.03 |
| The Octagon | ×1.05 | ×1.07 | ×1.12 | ×1.15 | ×1.27 | ×1.36 | ×1.43 | ×1.56 | 50/all: ×1.22 |

## Cells where income went DOWN (chamber × configuration, of 81)

| gravity | below ×1.00 | below ×0.95 | cells (ratio) below ×0.95 |
|---|---|---|---|
| ×1.05 | 11 | 6 | hexagon 3/2 ×0.94, hourglass 3/2 ×0.95, hourglass 5/3 ×0.95, hourglass 10/3 ×0.95, trapezoid 1/1 ×0.94, trapezoid 3/2 ×0.95 |
| ×1.10 | 7 | 4 | box 1/1 ×0.87, funnel 1/1 ×0.93, bowl 1/1 ×0.94, octagon 1/1 ×0.93 |
| ×1.15 | 3 | 2 | box 1/1 ×0.87, hourglass 1/1 ×0.78 |
| ×1.25 | 1 | 1 | hourglass 1/1 ×0.89 |
| ×1.40 | 0 | 0 | — |
| ×1.50 | 1 | 1 | hourglass 1/1 ×0.89 |
| ×1.60 | 0 | 0 | — |
| ×1.75 | 0 | 0 | — |

## Diagnostics (mean over chambers and configurations)

| gravity | pad hits/s | mean speed px/s | bounce height px | side-pad hit share* | pile-up % | stationary % (<40 px/s) | dead floor % | recycles/ball/min | min-rebound boosts/ball/min | lateral kicks/ball/min | escaped | ms per sim-s |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| ×1.00 | 28.5 | 348 | 113 | 24.6 % | 7.35 | 3.78 | 0.63 | 0.050 | 13.5 | 0.49 | 0 | 6.1 |
| ×1.05 | 29.3 | 352 | 110 | 24.4 % | 7.27 | 3.61 | 0.61 | 0.042 | 13.8 | 0.51 | 0 | 6.2 |
| ×1.10 | 30.1 | 353 | 105 | 24.2 % | 7.17 | 3.52 | 0.61 | 0.036 | 14.7 | 0.50 | 0 | 6.5 |
| ×1.15 | 30.8 | 356 | 103 | 24.2 % | 7.01 | 3.33 | 0.59 | 0.030 | 14.3 | 0.55 | 0 | 5.9 |
| ×1.25 | 32.3 | 360 | 99 | 23.8 % | 6.85 | 3.13 | 0.58 | 0.023 | 15.1 | 0.49 | 0 | 5.8 |
| ×1.40 | 34.2 | 365 | 93 | 23.3 % | 6.70 | 2.91 | 0.57 | 0.015 | 17.4 | 0.56 | 0 | 6.0 |
| ×1.50 | 35.4 | 367 | 89 | 23.0 % | 6.61 | 2.81 | 0.55 | 0.011 | 18.2 | 0.55 | 0 | 6.7 |
| ×1.60 | 36.6 | 371 | 86 | 22.8 % | 6.57 | 2.68 | 0.55 | 0.009 | 17.4 | 0.49 | 0 | 6.8 |
| ×1.75 | 38.3 | 372 | 81 | 22.4 % | 6.50 | 2.54 | 0.54 | 0.005 | 18.8 | 0.61 | 0 | 7.8 |

*side-pad share: mean over cells with ≥ 3 active pads in chambers that have side-wall slots.

## 100-ball machines (all pads): per chamber

| chamber | hits/s ×1.00 | ×1.25 | ×1.50 | ×1.75 | pile-up % ×1.00 → ×1.75 | stationary % ×1.00 → ×1.75 | recycles/ball/min ×1.75 | ms per sim-s ×1.00 → ×1.75 |
|---|---|---|---|---|---|---|---|---|
| The Box | 105.8 | 115.2 | 123.5 | 131.0 | 3.9 → 5.6 | 1.60 → 1.49 | 0.000 | 10.4 → 12.5 |
| The Funnel | 104.0 | 112.4 | 118.3 | 125.1 | 8.3 → 11.7 | 2.07 → 2.09 | 0.000 | 12.7 → 18.0 |
| The Bowl | 99.8 | 109.2 | 116.6 | 122.7 | 7.2 → 9.4 | 2.03 → 1.84 | 0.000 | 13.2 → 15.2 |
| The Hexagon | 100.4 | 110.8 | 120.1 | 126.5 | 12.9 → 13.9 | 2.73 → 2.38 | 0.000 | 12.3 → 17.2 |
| The Diamond | 104.2 | 116.1 | 126.3 | 132.9 | 14.8 → 14.9 | 3.06 → 2.49 | 0.000 | 15.9 → 39.6 |
| The Hourglass | 85.0 | 96.1 | 106.2 | 115.1 | 8.3 → 6.9 | 3.14 → 1.76 | 0.000 | 14.7 → 12.5 |
| The Tower | 140.0 | 148.5 | 153.9 | 158.4 | 25.2 → 24.2 | 4.36 → 3.82 | 0.000 | 25.0 → 28.2 |
| The Trapezoid | 103.8 | 116.3 | 125.5 | 133.3 | 7.6 → 8.7 | 2.17 → 1.83 | 0.000 | 11.5 → 29.3 |
| The Octagon | 97.3 | 107.6 | 114.1 | 121.3 | 6.0 → 7.9 | 1.89 → 1.70 | 0.000 | 11.9 → 14.0 |

