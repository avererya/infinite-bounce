# Bounce Power vs Gravity (v0.3.1 physics)

MEASURED, headless Matter.js with the v0.3.1 minimum rebound, 4 seeds × 40 s per cell after an 8 s warm-up, all nine chambers, tier-1 balls. "Income" = qualifying pad hits per second relative to the same chamber/configuration at baseline (every hit is worth the same, so the ratio is the income ratio). Gravity changes the real acceleration (g = 700 px/s² × factor); ball mass is untouched; the minimum-rebound height stays 12 % of the chamber height. Double Hit is an economic effect: it multiplies the payout of a qualifying hit by exactly 1 + p, so it needs no physics measurement (see the end of this file).

## Relative income per variant (mean over all nine chambers; rows = ball/pad configuration)

| variant | 3b/2 | 5b/3 | 10b/3 | 20b/5 | 35b/half | 50b/all | 100b/all | all configs |
|---|---|---|---|---|---|---|---|---|
| baseline (Bounce Power ×1.00, gravity ×1.00) | ×1.00 | ×1.00 | ×1.00 | ×1.00 | ×1.00 | ×1.00 | ×1.00 | ×1.00 |
| Bounce Power ×1.25 (regular level 5) | ×0.94 | ×0.95 | ×0.96 | ×0.97 | ×0.97 | ×1.01 | ×1.03 | ×0.97 |
| Bounce Power ×1.50 (level 10) | ×0.92 | ×0.94 | ×0.94 | ×0.95 | ×0.95 | ×1.01 | ×1.03 | ×0.96 |
| Bounce Power ×2.00 (level 20) | ×0.90 | ×0.93 | ×0.93 | ×0.94 | ×0.93 | ×1.01 | ×1.04 | ×0.95 |
| Bounce Power ×2.50 (level 20 + tree, clamp) | ×0.89 | ×0.91 | ×0.93 | ×0.92 | ×0.92 | ×1.01 | ×1.04 | ×0.95 |
| Gravity ×1.10 | ×1.08 | ×1.09 | ×1.09 | ×1.08 | ×1.07 | ×1.04 | ×1.03 | ×1.07 |
| Gravity ×1.25 | ×1.22 | ×1.21 | ×1.22 | ×1.20 | ×1.19 | ×1.10 | ×1.06 | ×1.17 |
| Gravity ×1.50 | ×1.45 | ×1.45 | ×1.44 | ×1.39 | ×1.37 | ×1.19 | ×1.07 | ×1.34 |
| Gravity ×2.00 | ×1.95 | ×1.91 | ×1.89 | ×1.80 | ×1.70 | ×1.34 | ×1.10 | ×1.67 |
| Gravity ×0.80 (control: lower) | ×0.86 | ×0.88 | ×0.86 | ×0.86 | ×0.85 | ×0.92 | ×0.92 | ×0.88 |

## Diagnostics per variant (mean over chambers and configurations)

| variant | mean speed px/s | side-pad hit share | pile-up % | dead floor % | ceiling hits/ball/min | slow % | recycles/ball/min | bounce height px | escaped | ms/sim-s |
|---|---|---|---|---|---|---|---|---|---|---|
| baseline (Bounce Power ×1.00, gravity ×1.00) | 383 | 24.5 % | 1.6 | 0.04 | 0.76 | 1.09 | 0.00 | 117 | 0 | 4.5 |
| Bounce Power ×1.25 (regular level 5) | 402 | 25.5 % | 0.8 | 0.03 | 1.04 | 0.92 | 0.00 | 123 | 0 | 4.4 |
| Bounce Power ×1.50 (level 10) | 412 | 26.0 % | 0.6 | 0.03 | 1.26 | 0.87 | 0.00 | 127 | 0 | 4.4 |
| Bounce Power ×2.00 (level 20) | 419 | 26.3 % | 0.5 | 0.03 | 1.38 | 0.86 | 0.00 | 130 | 0 | 4.3 |
| Bounce Power ×2.50 (level 20 + tree, clamp) | 418 | 26.3 % | 0.5 | 0.03 | 1.40 | 0.87 | 0.00 | 131 | 0 | 4.2 |
| Gravity ×1.10 | 382 | 23.8 % | 2.0 | 0.03 | 0.47 | 1.11 | 0.00 | 109 | 0 | 4.7 |
| Gravity ×1.25 | 382 | 23.1 % | 2.6 | 0.03 | 0.25 | 1.16 | 0.00 | 100 | 0 | 5.0 |
| Gravity ×1.50 | 380 | 21.7 % | 3.9 | 0.04 | 0.09 | 1.56 | 0.00 | 87 | 0 | 5.9 |
| Gravity ×2.00 | 374 | 19.8 % | 5.7 | 0.04 | 0.03 | 2.03 | 0.00 | 68 | 0 | 6.6 |
| Gravity ×0.80 (control: lower) | 386 | 25.6 % | 1.1 | 0.04 | 3.23 | 1.03 | 0.00 | 133 | 0 | 4.0 |

## Per chamber: relative income (mean over configurations)

| chamber | bp125 | bp150 | bp200 | bp250 | g110 | g125 | g150 | g200 | g080 |
|---|---|---|---|---|---|---|---|---|---|
| The Box | ×0.96 | ×0.93 | ×0.95 | ×0.92 | ×1.08 | ×1.18 | ×1.37 | ×1.75 | ×0.87 |
| The Funnel | ×0.98 | ×0.98 | ×0.97 | ×0.97 | ×1.05 | ×1.16 | ×1.34 | ×1.65 | ×0.89 |
| The Bowl | ×0.98 | ×0.96 | ×0.96 | ×0.95 | ×1.08 | ×1.17 | ×1.35 | ×1.73 | ×0.87 |
| The Hexagon | ×0.96 | ×0.95 | ×0.93 | ×0.93 | ×1.08 | ×1.21 | ×1.38 | ×1.74 | ×0.88 |
| The Diamond | ×0.96 | ×0.94 | ×0.93 | ×0.92 | ×1.09 | ×1.20 | ×1.42 | ×1.76 | ×0.87 |
| The Hourglass | ×0.99 | ×0.98 | ×0.94 | ×0.93 | ×1.04 | ×1.10 | ×1.24 | ×1.41 | ×0.89 |
| The Tower | ×1.01 | ×1.03 | ×1.03 | ×1.03 | ×1.07 | ×1.15 | ×1.25 | ×1.52 | ×0.92 |
| The Trapezoid | ×0.95 | ×0.95 | ×0.93 | ×0.91 | ×1.05 | ×1.15 | ×1.32 | ×1.69 | ×0.85 |
| The Octagon | ×0.97 | ×0.96 | ×0.95 | ×0.95 | ×1.07 | ×1.20 | ×1.37 | ×1.78 | ×0.87 |

## Per chamber and variant: share of configurations where income went DOWN by more than 5 %

| variant | share of (chamber × configuration) cells below ×0.95 |
|---|---|
| Bounce Power ×1.25 (regular level 5) | 24 % |
| Bounce Power ×1.50 (level 10) | 44 % |
| Bounce Power ×2.00 (level 20) | 54 % |
| Bounce Power ×2.50 (level 20 + tree, clamp) | 59 % |
| Gravity ×1.10 | 2 % |
| Gravity ×1.25 | 2 % |
| Gravity ×1.50 | 2 % |
| Gravity ×2.00 | 3 % |
| Gravity ×0.80 (control: lower) | 95 % |

## The Box and The Funnel in detail (relative income)

### The Box

| variant | 3b/2 | 5b/3 | 10b/3 | 20b/5 | 35b/half | 50b/all | 100b/all |
|---|---|---|---|---|---|---|---|
| baseline (Bounce Power ×1.00, gravity ×1.00) | ×1.00 | ×1.00 | ×1.00 | ×1.00 | ×1.00 | ×1.00 | ×1.00 |
| Bounce Power ×1.25 (regular level 5) | ×0.84 | ×0.97 | ×0.97 | ×0.95 | ×0.94 | ×1.00 | ×1.03 |
| Bounce Power ×1.50 (level 10) | ×0.80 | ×0.87 | ×0.93 | ×0.94 | ×0.91 | ×1.01 | ×1.03 |
| Bounce Power ×2.00 (level 20) | ×0.84 | ×1.00 | ×0.92 | ×0.93 | ×0.90 | ×1.02 | ×1.04 |
| Bounce Power ×2.50 (level 20 + tree, clamp) | ×0.82 | ×0.91 | ×0.87 | ×0.92 | ×0.89 | ×1.01 | ×1.03 |
| Gravity ×1.10 | ×1.12 | ×1.11 | ×1.11 | ×1.09 | ×1.06 | ×1.03 | ×1.03 |
| Gravity ×1.25 | ×1.22 | ×1.29 | ×1.22 | ×1.22 | ×1.18 | ×1.08 | ×1.07 |
| Gravity ×1.50 | ×1.41 | ×1.61 | ×1.48 | ×1.44 | ×1.36 | ×1.15 | ×1.14 |
| Gravity ×2.00 | ×2.05 | ×2.07 | ×1.91 | ×1.90 | ×1.72 | ×1.30 | ×1.26 |
| Gravity ×0.80 (control: lower) | ×0.77 | ×0.92 | ×0.85 | ×0.85 | ×0.83 | ×0.93 | ×0.92 |

### The Funnel

| variant | 3b/2 | 5b/3 | 10b/3 | 20b/5 | 35b/half | 50b/all | 100b/all |
|---|---|---|---|---|---|---|---|
| baseline (Bounce Power ×1.00, gravity ×1.00) | ×1.00 | ×1.00 | ×1.00 | ×1.00 | ×1.00 | ×1.00 | ×1.00 |
| Bounce Power ×1.25 (regular level 5) | ×0.97 | ×0.90 | ×0.99 | ×0.98 | ×0.98 | ×1.03 | ×1.04 |
| Bounce Power ×1.50 (level 10) | ×0.93 | ×0.93 | ×0.94 | ×0.96 | ×0.97 | ×1.04 | ×1.06 |
| Bounce Power ×2.00 (level 20) | ×0.94 | ×0.91 | ×0.93 | ×0.95 | ×0.96 | ×1.04 | ×1.07 |
| Bounce Power ×2.50 (level 20 + tree, clamp) | ×0.95 | ×0.90 | ×0.92 | ×0.94 | ×0.96 | ×1.04 | ×1.07 |
| Gravity ×1.10 | ×1.03 | ×1.03 | ×1.10 | ×1.07 | ×1.07 | ×1.02 | ×1.02 |
| Gravity ×1.25 | ×1.22 | ×1.21 | ×1.24 | ×1.18 | ×1.17 | ×1.07 | ×1.04 |
| Gravity ×1.50 | ×1.50 | ×1.47 | ×1.52 | ×1.37 | ×1.32 | ×1.14 | ×1.07 |
| Gravity ×2.00 | ×2.05 | ×1.90 | ×2.03 | ×1.72 | ×1.58 | ×1.26 | ×1.03 |
| Gravity ×0.80 (control: lower) | ×0.85 | ×0.84 | ×0.89 | ×0.89 | ×0.87 | ×0.95 | ×0.94 |

