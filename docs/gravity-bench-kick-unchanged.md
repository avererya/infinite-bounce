# Gravity benchmark (v0.3.2)

MEASURED, headless Matter.js (not a phone), v0.3.1 physics with the minimum rebound, 4 seeds × 40 s per cell after an 8 s warm-up, all nine chambers, tier-1 balls, 4.1 min wall time on 4 processes. "Income" = qualifying pad hits per second relative to the same chamber/configuration at gravity ×1.00 (every hit is worth the same, so the ratio is the income ratio; Double Hit and crits are payout effects and do not change it). Gravity changes the real acceleration (g = 700 px/s² × multiplier); the minimum-rebound speed is recomputed from the effective gravity, so the minimum bounce HEIGHT stays 10 % of the chamber height. Pad kick (300 px/s) and the speed clamp (800 px/s) are unchanged. Physics sees only the combined multiplier, so a permanent rank and a regular rank of the same total behave identically.

## Relative income (mean over all nine chambers)

| gravity | source | 1b/1p | 3b/2p | 5b/3p | 10b/3p | 20b/5p | 35b/halfp | 50b/allp | 100b/3p | 100b/allp | mean |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ×1.00 | rank 0 (baseline) | ×1.00 | ×1.00 | ×1.00 | ×1.00 | ×1.00 | ×1.00 | ×1.00 | ×1.00 | ×1.00 | ×1.00 |
| ×1.05 | regular 1 | ×1.01 | ×1.01 | ×1.02 | ×1.04 | ×1.03 | ×1.03 | ×1.02 | ×1.04 | ×1.02 | ×1.03 |
| ×1.10 | permanent 2 (or regular 2) | ×1.02 | ×1.08 | ×1.09 | ×1.09 | ×1.08 | ×1.07 | ×1.04 | ×1.08 | ×1.03 | ×1.06 |
| ×1.15 | regular 3 | ×1.16 | ×1.10 | ×1.13 | ×1.12 | ×1.12 | ×1.11 | ×1.06 | ×1.08 | ×1.04 | ×1.10 |
| ×1.25 | regular 5 (or permanent 5) | ×1.20 | ×1.22 | ×1.21 | ×1.22 | ×1.20 | ×1.19 | ×1.10 | ×1.18 | ×1.06 | ×1.17 |
| ×1.40 | regular 8 | ×1.37 | ×1.36 | ×1.37 | ×1.36 | ×1.32 | ×1.29 | ×1.15 | ×1.27 | ×1.07 | ×1.28 |
| ×1.50 | regular 10 (or 5 + permanent 5) | ×1.50 | ×1.45 | ×1.45 | ×1.44 | ×1.39 | ×1.37 | ×1.19 | ×1.31 | ×1.07 | ×1.35 |
| ×1.60 | regular 10 + permanent 2 | ×1.56 | ×1.57 | ×1.54 | ×1.52 | ×1.48 | ×1.44 | ×1.22 | ×1.42 | ×1.08 | ×1.43 |
| ×1.75 | regular 10 + permanent 5 (maximum) | ×1.62 | ×1.69 | ×1.68 | ×1.67 | ×1.59 | ×1.54 | ×1.27 | ×1.49 | ×1.09 | ×1.51 |

## Per chamber (mean over configurations) and worst configuration

| chamber | ×1.05 | ×1.10 | ×1.15 | ×1.25 | ×1.40 | ×1.50 | ×1.60 | ×1.75 | worst cell at ×1.75 |
|---|---|---|---|---|---|---|---|---|---|
| The Box | ×1.02 | ×1.06 | ×1.09 | ×1.19 | ×1.27 | ×1.38 | ×1.42 | ×1.48 | 100/all: ×1.21 |
| The Funnel | ×1.01 | ×1.05 | ×1.07 | ×1.15 | ×1.26 | ×1.35 | ×1.42 | ×1.53 | 100/all: ×1.07 |
| The Bowl | ×1.00 | ×1.06 | ×1.06 | ×1.15 | ×1.27 | ×1.33 | ×1.39 | ×1.47 | 100/all: ×1.13 |
| The Hexagon | ×1.05 | ×1.10 | ×1.13 | ×1.24 | ×1.34 | ×1.43 | ×1.52 | ×1.63 | 100/all: ×1.12 |
| The Diamond | ×1.04 | ×1.08 | ×1.12 | ×1.20 | ×1.36 | ×1.42 | ×1.47 | ×1.60 | 100/all: ×0.98 |
| The Hourglass | ×1.02 | ×1.01 | ×1.07 | ×1.11 | ×1.20 | ×1.24 | ×1.31 | ×1.35 | 10/3: ×1.25 |
| The Tower | ×1.07 | ×1.10 | ×1.12 | ×1.20 | ×1.29 | ×1.33 | ×1.46 | ×1.50 | 100/all: ×0.45 |
| The Trapezoid | ×1.02 | ×1.04 | ×1.12 | ×1.14 | ×1.26 | ×1.32 | ×1.40 | ×1.51 | 100/all: ×1.27 |
| The Octagon | ×1.01 | ×1.06 | ×1.14 | ×1.20 | ×1.30 | ×1.37 | ×1.44 | ×1.56 | 100/all: ×1.20 |

## Cells where income went DOWN (chamber × configuration, of 81)

| gravity | below ×1.00 | below ×0.95 | cells (ratio) below ×0.95 |
|---|---|---|---|
| ×1.05 | 16 | 4 | bowl 1/1 ×0.83, bowl 3/2 ×0.95, trapezoid 1/1 ×0.94, octagon 1/1 ×0.93 |
| ×1.10 | 9 | 3 | diamond 1/1 ×0.92, hourglass 1/1 ×0.72, trapezoid 3/2 ×0.94 |
| ×1.15 | 6 | 3 | funnel 1/1 ×0.91, bowl 1/1 ×0.89, tower 100/all ×0.91 |
| ×1.25 | 1 | 1 | tower 100/all ×0.88 |
| ×1.40 | 1 | 1 | tower 100/all ×0.63 |
| ×1.50 | 1 | 1 | tower 100/all ×0.53 |
| ×1.60 | 1 | 1 | tower 100/all ×0.48 |
| ×1.75 | 2 | 1 | tower 100/all ×0.45 |

## Diagnostics (mean over chambers and configurations)

| gravity | pad hits/s | mean speed px/s | bounce height px | side-pad hit share* | pile-up % | stationary % (<40 px/s) | dead floor % | recycles/ball/min | min-rebound boosts/ball/min | lateral kicks/ball/min | escaped | ms per sim-s |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| ×1.00 | 28.5 | 348 | 113 | 24.6 % | 7.35 | 3.78 | 0.63 | 0.050 | 13.5 | 0.49 | 0 | 5.9 |
| ×1.05 | 29.1 | 347 | 106 | 24.2 % | 7.52 | 3.78 | 0.62 | 0.046 | 14.5 | 0.54 | 0 | 5.6 |
| ×1.10 | 29.7 | 348 | 104 | 24.0 % | 7.70 | 3.78 | 0.62 | 0.042 | 15.0 | 0.59 | 0 | 5.8 |
| ×1.15 | 30.2 | 349 | 101 | 23.7 % | 7.94 | 3.77 | 0.62 | 0.041 | 16.0 | 0.56 | 0 | 5.8 |
| ×1.25 | 31.5 | 348 | 95 | 23.2 % | 8.21 | 3.67 | 0.61 | 0.037 | 16.7 | 0.57 | 0 | 6.1 |
| ×1.40 | 32.7 | 349 | 90 | 22.3 % | 9.02 | 3.86 | 0.62 | 0.029 | 19.0 | 0.64 | 0 | 6.5 |
| ×1.50 | 33.5 | 349 | 86 | 21.8 % | 9.43 | 3.93 | 0.62 | 0.025 | 20.5 | 0.55 | 0 | 6.7 |
| ×1.60 | 34.4 | 348 | 81 | 21.4 % | 9.79 | 3.93 | 0.61 | 0.022 | 22.1 | 0.60 | 0 | 6.8 |
| ×1.75 | 35.7 | 347 | 75 | 20.8 % | 10.25 | 4.00 | 0.61 | 0.018 | 24.0 | 0.66 | 0 | 7.3 |

*side-pad share: mean over cells with ≥ 3 active pads in chambers that have side-wall slots.

## 100-ball machines (all pads): per chamber

| chamber | hits/s ×1.00 | ×1.25 | ×1.50 | ×1.75 | pile-up % ×1.00 → ×1.75 | stationary % ×1.00 → ×1.75 | recycles/ball/min ×1.75 | ms per sim-s ×1.00 → ×1.75 |
|---|---|---|---|---|---|---|---|---|
| The Box | 105.8 | 113.2 | 120.8 | 128.3 | 3.9 → 11.4 | 1.60 → 2.37 | 0.000 | 9.3 → 13.8 |
| The Funnel | 104.0 | 108.6 | 111.7 | 111.3 | 8.3 → 34.2 | 2.07 → 6.05 | 0.000 | 12.7 → 22.7 |
| The Bowl | 99.8 | 105.4 | 110.9 | 113.3 | 7.2 → 25.4 | 2.03 → 4.26 | 0.000 | 13.1 → 20.8 |
| The Hexagon | 100.4 | 109.7 | 113.1 | 112.8 | 12.9 → 40.0 | 2.73 → 7.24 | 0.000 | 15.3 → 26.1 |
| The Diamond | 104.2 | 113.0 | 110.5 | 102.2 | 14.8 → 50.7 | 3.06 → 12.60 | 0.000 | 16.0 → 32.8 |
| The Hourglass | 85.0 | 96.3 | 107.4 | 117.1 | 8.3 → 11.0 | 3.14 → 2.47 | 0.000 | 12.3 → 14.5 |
| The Tower | 140.0 | 123.5 | 73.9 | 62.4 | 25.2 → 78.7 | 4.36 → 33.41 | 0.071 | 18.4 → 41.1 |
| The Trapezoid | 103.8 | 116.1 | 124.9 | 131.7 | 7.6 → 14.7 | 2.17 → 2.70 | 0.000 | 12.9 → 16.1 |
| The Octagon | 97.3 | 105.1 | 110.8 | 116.3 | 6.0 → 18.1 | 1.89 → 3.16 | 0.000 | 12.6 → 13.9 |

