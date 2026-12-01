# Ball purchase growth comparison — extended 8 h single runs (v0.4.0, SIMULATED)

Investigation only: the shipped game keeps 25.0% growth. Each row is one simulated run (1 s steps, measured hit model, The Box / Funnel / Tower geometry tables) of 8 hours of continuous active play WITHOUT Rebirth, with the ball price ceil(10 × growth^paidPurchasesThisRun) × (1 − Ball Discount). Everything else is the shipped v0.4.0 economy. "Fresh" = brand-new save (Auto Merge cannot exist yet); "early" = a Rebirth #5 machine with Auto Merge rank 3 (one merge per 15 s) and rank-1 abilities (see src/sim/v040sim.ts PROFILES). Auto Merge rows use a buyer that never merges by hand (otherwise the minimum ball count would be meaningless); abilities are never activated here so the growth effect is isolated.

## Population

### Average simultaneous balls

| chamber · variant | 25.0% | 22.5% | 20.0% | 17.5% | 15.0% |
|---|---|---|---|---|---|
| box · fresh · balanced (Auto Merge off) | 4.0 | 4.2 | 4.7 | 4.2 | 4.3 |
| box · fresh · balls (Auto Merge off) | 9.0 | 9.0 | 9.0 | 9.1 | 9.2 |
| box · early · balanced (Auto Merge off) | 4.0 | 4.3 | 4.8 | 3.8 | 4.2 |
| box · early · balls (Auto Merge off) | 9.0 | 9.0 | 9.0 | 9.1 | 9.2 |
| box · early · AM min 10 | 10.0 | 10.1 | 10.1 | 10.2 | 10.6 |
| box · early · AM min 30 | 29.7 | 29.7 | 29.8 | 29.9 | 30.0 |
| funnel · fresh · balanced (Auto Merge off) | 4.0 | 4.3 | 5.1 | 4.0 | 4.7 |
| funnel · fresh · balls (Auto Merge off) | 9.0 | 9.0 | 9.0 | 9.1 | 9.1 |
| funnel · early · balanced (Auto Merge off) | 4.4 | 4.5 | 4.4 | 4.1 | 4.6 |
| funnel · early · balls (Auto Merge off) | 9.0 | 9.0 | 9.0 | 9.0 | 9.1 |
| funnel · early · AM min 10 | 10.1 | 10.1 | 10.3 | 10.5 | 11.0 |
| funnel · early · AM min 30 | 29.8 | 29.8 | 29.9 | 30.0 | 30.2 |
| tower · fresh · balanced (Auto Merge off) | 4.3 | 4.5 | 4.7 | 3.9 | 4.4 |
| tower · fresh · balls (Auto Merge off) | 9.0 | 9.0 | 9.0 | 9.1 | 9.2 |
| tower · early · balanced (Auto Merge off) | 4.8 | 4.7 | 4.1 | 3.8 | 5.1 |
| tower · early · balls (Auto Merge off) | 9.0 | 9.0 | 9.0 | 9.1 | 9.1 |
| tower · early · AM min 10 | 10.1 | 10.2 | 10.3 | 10.6 | 11.2 |
| tower · early · AM min 30 | 29.8 | 29.8 | 29.9 | 30.0 | 30.3 |

### Maximum simultaneous balls

| chamber · variant | 25.0% | 22.5% | 20.0% | 17.5% | 15.0% |
|---|---|---|---|---|---|
| box · fresh · balanced (Auto Merge off) | 9 | 10 | 11 | 13 | 14 |
| box · fresh · balls (Auto Merge off) | 11 | 12 | 13 | 15 | 17 |
| box · early · balanced (Auto Merge off) | 11 | 12 | 14 | 13 | 17 |
| box · early · balls (Auto Merge off) | 11 | 12 | 13 | 15 | 17 |
| box · early · AM min 10 | 12 | 14 | 17 | 21 | 32 |
| box · early · AM min 30 | 31 | 31 | 31 | 33 | 37 |
| funnel · fresh · balanced (Auto Merge off) | 9 | 10 | 14 | 13 | 16 |
| funnel · fresh · balls (Auto Merge off) | 11 | 12 | 13 | 15 | 17 |
| funnel · early · balanced (Auto Merge off) | 12 | 12 | 14 | 13 | 17 |
| funnel · early · balls (Auto Merge off) | 11 | 12 | 13 | 15 | 17 |
| funnel · early · AM min 10 | 16 | 18 | 23 | 30 | 39 |
| funnel · early · AM min 30 | 31 | 32 | 33 | 36 | 42 |
| tower · fresh · balanced (Auto Merge off) | 11 | 12 | 11 | 13 | 17 |
| tower · fresh · balls (Auto Merge off) | 11 | 12 | 13 | 15 | 17 |
| tower · early · balanced (Auto Merge off) | 12 | 12 | 14 | 13 | 17 |
| tower · early · balls (Auto Merge off) | 11 | 12 | 13 | 15 | 17 |
| tower · early · AM min 10 | 16 | 21 | 26 | 33 | 42 |
| tower · early · AM min 30 | 31 | 33 | 33 | 38 | 45 |

### Share of time above 10 / 20 / 30 / 40 balls

| chamber · variant | 25.0% | 22.5% | 20.0% | 17.5% | 15.0% |
|---|---|---|---|---|---|
| box · fresh · balanced (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 1% / 0% / 0% / 0% | 1% / 0% / 0% / 0% |
| box · fresh · balls (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 1% / 0% / 0% / 0% | 3% / 0% / 0% / 0% | 6% / 0% / 0% / 0% |
| box · early · balanced (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 1% / 0% / 0% / 0% |
| box · early · balls (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 1% / 0% / 0% / 0% | 2% / 0% / 0% / 0% | 4% / 0% / 0% / 0% |
| box · early · AM min 10 | 3% / 0% / 0% / 0% | 4% / 0% / 0% / 0% | 5% / 0% / 0% / 0% | 6% / 0% / 0% / 0% | 7% / 3% / 0% / 0% |
| box · early · AM min 30 | 100% / 98% / 2% / 0% | 100% / 98% / 2% / 0% | 100% / 99% / 3% / 0% | 100% / 99% / 3% / 0% | 100% / 100% / 6% / 0% |
| funnel · fresh · balanced (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 1% / 0% / 0% / 0% |
| funnel · fresh · balls (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 1% / 0% / 0% / 0% | 2% / 0% / 0% / 0% | 4% / 0% / 0% / 0% |
| funnel · early · balanced (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% |
| funnel · early · balls (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 1% / 0% / 0% / 0% | 3% / 0% / 0% / 0% |
| funnel · early · AM min 10 | 4% / 0% / 0% / 0% | 4% / 0% / 0% / 0% | 5% / 1% / 0% / 0% | 6% / 3% / 0% / 0% | 7% / 4% / 2% / 0% |
| funnel · early · AM min 30 | 100% / 99% / 2% / 0% | 100% / 99% / 2% / 0% | 100% / 99% / 4% / 0% | 100% / 99% / 4% / 0% | 100% / 100% / 6% / 0% |
| tower · fresh · balanced (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 1% / 0% / 0% / 0% | 2% / 0% / 0% / 0% |
| tower · fresh · balls (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 1% / 0% / 0% / 0% | 2% / 0% / 0% / 0% | 4% / 0% / 0% / 0% |
| tower · early · balanced (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% |
| tower · early · balls (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 1% / 0% / 0% / 0% | 1% / 0% / 0% / 0% | 3% / 0% / 0% / 0% |
| tower · early · AM min 10 | 4% / 0% / 0% / 0% | 5% / 0% / 0% / 0% | 6% / 1% / 0% / 0% | 7% / 3% / 0% / 0% | 8% / 5% / 3% / 0% |
| tower · early · AM min 30 | 100% / 99% / 2% / 0% | 100% / 99% / 3% / 0% | 100% / 99% / 3% / 0% | 100% / 100% / 5% / 0% | 100% / 100% / 6% / 1% |

### Time to ball capacity

| chamber · variant | 25.0% | 22.5% | 20.0% | 17.5% | 15.0% |
|---|---|---|---|---|---|
| box · fresh · balanced (Auto Merge off) | — | — | — | — | — |
| box · fresh · balls (Auto Merge off) | — | — | — | — | — |
| box · early · balanced (Auto Merge off) | — | — | — | — | — |
| box · early · balls (Auto Merge off) | — | — | — | — | — |
| box · early · AM min 10 | — | — | — | — | — |
| box · early · AM min 30 | — | — | — | — | — |
| funnel · fresh · balanced (Auto Merge off) | — | — | — | — | — |
| funnel · fresh · balls (Auto Merge off) | — | — | — | — | — |
| funnel · early · balanced (Auto Merge off) | — | — | — | — | — |
| funnel · early · balls (Auto Merge off) | — | — | — | — | — |
| funnel · early · AM min 10 | — | — | — | — | — |
| funnel · early · AM min 30 | — | — | — | — | — |
| tower · fresh · balanced (Auto Merge off) | — | — | — | — | — |
| tower · fresh · balls (Auto Merge off) | — | — | — | — | — |
| tower · early · balanced (Auto Merge off) | — | — | — | — | — |
| tower · early · balls (Auto Merge off) | — | — | — | — | — |
| tower · early · AM min 10 | — | — | — | — | — |
| tower · early · AM min 30 | — | — | — | — | — |

## Pacing

### First additional ball · first merge · first Rebirth eligibility

| chamber · variant | 25.0% | 22.5% | 20.0% | 17.5% | 15.0% |
|---|---|---|---|---|---|
| box · fresh · balanced (Auto Merge off) | 1s · 111s · 33.0m | 1s · 2.1m · 31.8m | 1s · 2.0m · 29.9m | 1s · 3.4m · 29.4m | 1s · 3.3m · 27.2m |
| box · fresh · balls (Auto Merge off) | 1s · 4.1m · 61.4m | 1s · 3.8m · 57.9m | 1s · 3.4m · 57.0m | 1s · 3.5m · 57.5m | 1s · 3.9m · 59.5m |
| box · early · balanced (Auto Merge off) | 1s · 1s · 16.9m | 1s · 1s · 15.7m | 1s · 1s · 15.0m | 1s · 1s · 14.7m | 1s · 1s · 13.5m |
| box · early · balls (Auto Merge off) | 1s · 27s · 38.2m | 1s · 19s · 38.6m | 1s · 11s · 39.9m | 1s · 17s · 41.3m | 1s · 30s · 43.9m |
| box · early · AM min 10 | 1s · 60s · 21.5m | 1s · 75s · 17.4m | 1s · 45s · 14.7m | 1s · 45s · 14.2m | 1s · 30s · 12.8m |
| box · early · AM min 30 | 1s · 20.5m · 44.2m | 1s · 16.5m · 36.3m | 1s · 13.5m · 31.0m | 1s · 11.5m · 25.7m | 1s · 7.5m · 20.8m |
| funnel · fresh · balanced (Auto Merge off) | 1s · 2.1m · 19.5m | 1s · 2.2m · 19.1m | 1s · 2.2m · 18.2m | 1s · 2.1m · 17.7m | 1s · 2.2m · 16.6m |
| funnel · fresh · balls (Auto Merge off) | 1s · 2.3m · 41.2m | 1s · 2.1m · 40.9m | 1s · 114s · 41.5m | 1s · 116s · 42.6m | 1s · 2.1m · 45.6m |
| funnel · early · balanced (Auto Merge off) | 1s · 1s · 9.7m | 1s · 1s · 9.1m | 1s · 1s · 8.8m | 1s · 1s · 8.4m | 1s · 1s · 7.9m |
| funnel · early · balls (Auto Merge off) | 1s · 14s · 28.6m | 1s · 10s · 29.4m | 1s · 6s · 30.6m | 1s · 9s · 32.1m | 1s · 15s · 35.4m |
| funnel · early · AM min 10 | 1s · 45s · 11.7m | 1s · 30s · 10.8m | 1s · 30s · 10.4m | 1s · 30s · 10.0m | 1s · 30s · 9.6m |
| funnel · early · AM min 30 | 1s · 12.5m · 28.3m | 1s · 10.0m · 23.3m | 1s · 8.0m · 19.8m | 1s · 6.8m · 16.6m | 1s · 5.8m · 13.9m |
| tower · fresh · balanced (Auto Merge off) | 1s · 2.8m · 20.4m | 1s · 2.9m · 20.0m | 1s · 2.6m · 18.6m | 1s · 2.7m · 18.2m | 1s · 2.7m · 17.1m |
| tower · fresh · balls (Auto Merge off) | 1s · 3.0m · 43.5m | 1s · 2.8m · 43.3m | 1s · 2.5m · 44.7m | 1s · 2.6m · 46.1m | 1s · 2.8m · 48.7m |
| tower · early · balanced (Auto Merge off) | 1s · 1s · 9.9m | 1s · 1s · 9.3m | 1s · 1s · 9.0m | 1s · 1s · 8.5m | 1s · 1s · 8.0m |
| tower · early · balls (Auto Merge off) | 1s · 17s · 30.2m | 1s · 12s · 30.3m | 1s · 7s · 32.3m | 1s · 11s · 33.8m | 1s · 18s · 37.1m |
| tower · early · AM min 10 | 1s · 45s · 11.1m | 1s · 60s · 10.6m | 1s · 45s · 10.2m | 1s · 45s · 9.7m | 1s · 30s · 9.2m |
| tower · early · AM min 30 | 1s · 12.8m · 26.4m | 1s · 10.5m · 22.7m | 1s · 8.5m · 19.5m | 1s · 7.3m · 15.3m | 1s · 6.3m · 13.8m |

### First Tier 4 / 5 / 6 / 7 / 8

| chamber · variant | 25.0% | 22.5% | 20.0% | 17.5% | 15.0% |
|---|---|---|---|---|---|
| box · fresh · balanced (Auto Merge off) | 16.1m / 23.0m / 32.0m / 59.6m / — | 15.7m / 22.1m / 33.6m / 46.5m / — | 15.0m / 21.1m / 31.0m / 40.3m / — | 15.1m / 24.1m / 30.1m / 37.3m / 3.8h | 14.4m / 22.2m / 27.3m / 33.8m / 83.0m |
| box · fresh · balls (Auto Merge off) | 33.5m / 109.4m / 8.0h / — / — | 29.1m / 79.7m / 6.2h / — / — | 29.4m / 58.2m / 4.0h / — / — | 30.8m / 50.5m / 3.7h / — / — | 32.2m / 50.2m / 2.0h / — / — |
| box · early · balanced (Auto Merge off) | 7.1m / 11.3m / 15.3m / 29.9m / — | 6.8m / 10.7m / 14.2m / 23.7m / — | 6.5m / 10.3m / 13.5m / 19.6m / 7.8h | 6.3m / 10.8m / 14.3m / 18.0m / 113.3m | 6.1m / 10.1m / 13.3m / 16.5m / 43.3m |
| box · early · balls (Auto Merge off) | 18.7m / 62.7m / 2.5h / — / — | 16.6m / 48.9m / 2.1h / — / — | 17.7m / 39.2m / 97.7m / 5.1h / — | 18.4m / 34.3m / 110.3m / 7.1h / — | 20.0m / 35.3m / 78.6m / 2.8h / — |
| box · early · AM min 10 | 10.3m / 19.0m / 26.3m / 49.5m / — | 9.0m / 12.3m / 23.3m / 38.5m / — | 8.0m / 11.0m / 13.5m / 30.0m / — | 7.3m / 10.5m / 13.0m / 19.3m / 3.9h | 6.5m / 9.3m / 11.8m / 18.0m / 57.5m |
| box · early · AM min 30 | 30.8m / 40.5m / 61.8m / 5.6h / — | 25.3m / 31.5m / 43.5m / 2.9h / — | 21.3m / 27.0m / 39.5m / 73.5m / — | 17.5m / 22.8m / 32.3m / 47.3m / — | 12.0m / 16.3m / 24.0m / 27.5m / 4.8h |
| funnel · fresh · balanced (Auto Merge off) | 9.6m / 14.2m / 18.3m / 33.8m / — | 9.6m / 14.1m / 17.8m / 26.4m / — | 9.1m / 13.4m / 16.9m / 22.5m / — | 8.9m / 14.1m / 17.5m / 20.8m / 2.5h | 8.6m / 13.4m / 16.5m / 19.6m / 51.4m |
| funnel · fresh · balls (Auto Merge off) | 21.0m / 67.0m / 2.6h / — / — | 18.6m / 52.4m / 3.9h / — / — | 19.1m / 41.5m / 2.2h / — / — | 20.1m / 35.9m / 2.1h / — / — | 21.4m / 37.1m / 83.6m / 5.6h / — |
| funnel · early · balanced (Auto Merge off) | 4.1m / 6.7m / 8.8m / 17.5m / — | 4.0m / 6.4m / 8.3m / 14.0m / — | 3.9m / 6.1m / 8.0m / 11.0m / 5.6h | 3.8m / 6.4m / 8.3m / 10.1m / 86.3m | 3.7m / 6.0m / 7.8m / 9.3m / 26.8m |
| funnel · early · balls (Auto Merge off) | 12.7m / 41.0m / 69.3m / 5.6h / — | 10.6m / 34.8m / 65.8m / 3.1h / — | 11.1m / 29.9m / 70.5m / 2.3h / — | 11.5m / 25.6m / 62.1m / 2.4h / — | 11.9m / 26.9m / 62.0m / 115.7m / — |
| funnel · early · AM min 10 | 5.5m / 8.0m / 13.5m / 27.0m / — | 5.0m / 7.3m / 12.8m / 20.5m / — | 4.5m / 6.8m / 12.8m / 17.3m / — | 4.3m / 6.3m / 12.3m / 16.8m / 3.0h | 4.0m / 6.0m / 12.0m / 16.3m / 47.3m |
| funnel · early · AM min 30 | 19.0m / 25.8m / 41.5m / 4.6h / — | 14.8m / 19.8m / 30.5m / 2.2h / — | 12.3m / 17.0m / 25.3m / 54.8m / — | 10.5m / 12.3m / 19.0m / 31.8m / — | 7.3m / 9.8m / 16.8m / 21.3m / 3.9h |
| tower · fresh · balanced (Auto Merge off) | 11.3m / 15.7m / 20.0m / 30.6m / — | 11.2m / 15.5m / 18.8m / 26.5m / — | 10.6m / 14.6m / 18.5m / 21.8m / 6.9h | 10.2m / 14.9m / 18.1m / 20.6m / 106.8m | 9.8m / 14.1m / 16.9m / 19.4m / 41.6m |
| tower · fresh · balls (Auto Merge off) | 23.9m / 65.8m / 2.2h / — / — | 21.4m / 53.2m / 94.0m / 7.9h / — | 22.4m / 44.6m / 93.4m / 7.3h / — | 22.9m / 39.8m / 90.1m / 3.2h / — | 24.6m / 40.4m / 81.0m / 2.8h / — |
| tower · early · balanced (Auto Merge off) | 4.8m / 7.2m / 9.2m / 15.3m / — | 4.6m / 6.9m / 8.6m / 13.0m / — | 4.5m / 6.7m / 8.3m / 10.6m / 3.1h | 4.3m / 6.8m / 8.4m / 9.7m / 54.2m | 4.2m / 6.4m / 7.9m / 9.2m / 21.4m |
| tower · early · balls (Auto Merge off) | 14.6m / 40.2m / 58.0m / 107.7m / — | 11.8m / 35.1m / 68.9m / 2.2h / — | 12.4m / 31.6m / 61.0m / 95.9m / — | 12.8m / 27.4m / 63.1m / 92.3m / 3.2h | 13.5m / 28.8m / 61.8m / 103.3m / 3.4h |
| tower · early · AM min 10 | 5.8m / 7.8m / 12.5m / 24.8m / — | 5.5m / 7.8m / 10.3m / 18.3m / — | 5.0m / 7.0m / 11.8m / 18.5m / — | 4.8m / 6.5m / 11.8m / 17.5m / 2.2h | 4.3m / 6.0m / 11.3m / 16.5m / 39.5m |
| tower · early · AM min 30 | 19.0m / 24.0m / 36.8m / 3.4h / — | 16.5m / 19.8m / 28.5m / 105.5m / — | 13.3m / 17.0m / 24.5m / 47.3m / — | 8.8m / 11.8m / 17.8m / 27.8m / — | 7.8m / 10.3m / 16.3m / 21.8m / 3.0h |

### Income ($/s, no abilities) and run earnings at 30.0m

| chamber · variant | 25.0% | 22.5% | 20.0% | 17.5% | 15.0% |
|---|---|---|---|---|---|
| box · fresh · balanced (Auto Merge off) | $10.39K · $2.42M | $13.46K · $3.45M | $17.06K · $5.09M | $21.61K · $5.72M | $74.5K · $14.06M |
| box · fresh · balls (Auto Merge off) | $197 · $63.53K | $282 · $80.81K | $253 · $80.38K | $185 · $70.33K | $157 · $69.65K |
| box · early · balanced (Auto Merge off) | $985K · $225.1M | $3.75M · $932.01M | $5.48M · $1.7B | $7.16M · $2.66B | $9.43M · $3.74B |
| box · early · balls (Auto Merge off) | $3.37K · $1.2M | $3.24K · $1.11M | $2.65K · $899.58K | $2.29K · $683.29K | $1.35K · $491.11K |
| box · early · AM min 10 | $319.08K · $74.56M | $476.23K · $179.6M | $3.09M · $562.66M | $6.01M · $2.19B | $7.12M · $2.95B |
| box · early · AM min 30 | $743 · $288.68K | $2.72K · $815.05K | $19.22K · $4.25M | $106.11K · $21.34M | $1.98M · $292.23M |
| funnel · fresh · balanced (Auto Merge off) | $438.11K · $155.72M | $2.92M · $503.55M | $3.71M · $994.08M | $4.17M · $1.34B | $4.41M · $1.85B |
| funnel · fresh · balls (Auto Merge off) | $2.27K · $686.32K | $2.26K · $660.94K | $2.01K · $640.8K | $1.67K · $534.9K | $1.03K · $385.29K |
| funnel · early · balanced (Auto Merge off) | $15.17M · $7.08B | $18.25M · $9.8B | $23.73M · $13.49B | $27.32M · $16.04B | $122.92M · $40.12B |
| funnel · early · balls (Auto Merge off) | $26.97K · $7.54M | $23.62K · $6.31M | $22.3K · $4.71M | $11.91K · $3.65M | $6.71K · $2.18M |
| funnel · early · AM min 10 | $6.82M · $2.09B | $10.41M · $4.54B | $10.97M · $5.93B | $12.78M · $6.18B | $13.23M · $5.57B |
| funnel · early · AM min 30 | $38.27K · $8.92M | $124.97K · $35.02M | $562.97K · $146.83M | $1.57M · $409.67M | $5.38M · $2.36B |
| tower · fresh · balanced (Auto Merge off) | $1.28M · $267.58M | $5.88M · $980.48M | $7.47M · $2.27B | $9.29M · $2.85B | $9.78M · $3.6B |
| tower · fresh · balls (Auto Merge off) | $1.25K · $402.44K | $1.46K · $415.91K | $1.03K · $311.06K | $789 · $266.44K | $533 · $230.71K |
| tower · early · balanced (Auto Merge off) | $40.73M · $20.9B | $41.78M · $23.33B | $52.84M · $34.28B | $52.87M · $37.24B | $271.55M · $138.44B |
| tower · early · balls (Auto Merge off) | $23.03K · $5.26M | $20.15K · $5.12M | $12.69K · $3.28M | $8.61K · $2.52M | $5.41K · $1.55M |
| tower · early · AM min 10 | $13.56M · $4.91B | $20.68M · $8.64B | $18.98M · $8.51B | $26.1M · $9.41B | $18.44M · $7.85B |
| tower · early · AM min 30 | $91.03K · $17.13M | $416.02K · $67.73M | $863.95K · $239.09M | $6.69M · $1.42B | $9.62M · $3.24B |

### Income ($/s, no abilities) and run earnings at 60.0m

| chamber · variant | 25.0% | 22.5% | 20.0% | 17.5% | 15.0% |
|---|---|---|---|---|---|
| box · fresh · balanced (Auto Merge off) | $502.55K · $227.47M | $1.91M · $915.26M | $2.01M · $1.6B | $2.55M · $2.18B | $4.28M · $3.27B |
| box · fresh · balls (Auto Merge off) | $7.11K · $4.39M | $9.6K · $6.09M | $12.44K · $6.98M | $16.12K · $7.04M | $13.16K · $5.39M |
| box · early · balanced (Auto Merge off) | $16.28M · $15.44B | $18.57M · $19.76B | $21.99M · $27.03B | $24.81M · $32.35B | $75.4M · $92.02B |
| box · early · balls (Auto Merge off) | $70.66K · $55.98M | $166.77K · $79.59M | $176.8K · $89.64M | $182.82K · $90.91M | $134.18K · $61.38M |
| box · early · AM min 10 | $7.11M · $4.4B | $11.12M · $9.51B | $14.44M · $15.83B | $22.02M · $26.38B | $75.42M · $38.78B |
| box · early · AM min 30 | $87.52K · $55.82M | $602.4K · $379.99M | $1.21M · $807.87M | $6.47M · $4.25B | $14.55M · $13.55B |
| funnel · fresh · balanced (Auto Merge off) | $8.32M · $7.89B | $9.49M · $10.56B | $11.64M · $13.71B | $12.16M · $16.23B | $58.01M · $43.73B |
| funnel · fresh · balls (Auto Merge off) | $56.07K · $40.81M | $81.37K · $49.49M | $107.33K · $62.47M | $126.38K · $62.45M | $87.16K · $41.05M |
| funnel · early · balanced (Auto Merge off) | $29.5M · $53.28B | $34.4M · $62.99B | $35.85M · $72.75B | $44.16M · $75.52B | $302.04M · $434.28B |
| funnel · early · balls (Auto Merge off) | $868.61K · $490.83M | $850.94K · $506.77M | $1.01M · $576.08M | $668.55K · $475.3M | $646.28K · $304.81M |
| funnel · early · AM min 10 | $25.48M · $33.62B | $26.7M · $41.7B | $31.11M · $48.94B | $32.31M · $54.45B | $138.34M · $114.43B |
| funnel · early · AM min 30 | $1.2M · $913.34M | $1.7M · $1.83B | $7.75M · $4.54B | $14.33M · $16.1B | $21.7M · $27.87B |
| tower · fresh · balanced (Auto Merge off) | $22.62M · $23.06B | $20.67M · $25.65B | $27.8M · $36.77B | $26.97M · $38.82B | $138.54M · $138.08B |
| tower · fresh · balls (Auto Merge off) | $73.99K · $38.11M | $104.13K · $47.75M | $128.44K · $49.94M | $109.34K · $44.52M | $68.47K · $30.58M |
| tower · early · balanced (Auto Merge off) | $54.69M · $107.23B | $88.04M · $132.63B | $88.05M · $148.67B | $512.4M · $291.97B | $729.21M · $1.13T |
| tower · early · balls (Auto Merge off) | $2.8M · $909.01M | $1.54M · $822.36M | $1.55M · $705.98M | $1.04M · $534.54M | $737.45K · $277.99M |
| tower · early · AM min 10 | $39.06M · $61.87B | $40.96M · $72.89B | $46.14M · $80.92B | $48.17M · $87.31B | $292.58M · $268.89B |
| tower · early · AM min 30 | $2.28M · $1.99B | $2.72M · $3.25B | $18.3M · $11.61B | $27.01M · $32.61B | $33.51M · $46.94B |

### Income ($/s, no abilities) and run earnings at 2.0h

| chamber · variant | 25.0% | 22.5% | 20.0% | 17.5% | 15.0% |
|---|---|---|---|---|---|
| box · fresh · balanced (Auto Merge off) | $8.3M · $14.9B | $8.53M · $19.07B | $11.22M · $26.66B | $11.81M · $31.32B | $41.95M · $97.72B |
| box · fresh · balls (Auto Merge off) | $74K · $114.1M | $121.06K · $196.64M | $189.65K · $307.5M | $313.4K · $438.73M | $401.39K · $537.15M |
| box · early · balanced (Auto Merge off) | $23.75M · $88.35B | $25.59M · $104.26B | $31.89M · $120.56B | $108.13M · $169.69B | $227.17M · $719.38B |
| box · early · balls (Auto Merge off) | $922.63K · $1.98B | $1.2M · $2.61B | $2.04M · $3.76B | $2.82M · $3.82B | $4.96M · $7.31B |
| box · early · AM min 10 | $19.59M · $61.41B | $20.54M · $75.04B | $25.08M · $94.94B | $28.31M · $113.74B | $225.86M · $572.9B |
| box · early · AM min 30 | $1.68M · $3.75B | $2M · $5.71B | $15.85M · $31.71B | $20.34M · $55.91B | $21.63M · $84.71B |
| funnel · fresh · balanced (Auto Merge off) | $15.05M · $55B | $17.55M · $64.56B | $18.29M · $73.33B | $22.53M · $75.79B | $146.71M · $417.26B |
| funnel · fresh · balls (Auto Merge off) | $771.72K · $1.37B | $910.66K · $1.58B | $1M · $2.23B | $1.3M · $2.56B | $2.91M · $3.82B |
| funnel · early · balanced (Auto Merge off) | $57.21M · $183.35B | $81.6M · $263.38B | $82.11M · $271.1B | $341.3M · $854.83B | $403.2M · $1.79T |
| funnel · early · balls (Auto Merge off) | $10.48M · $18.55B | $9.86M · $18.8B | $15.38M · $25.31B | $16.71M · $31.31B | $40.05M · $36.49B |
| funnel · early · AM min 10 | $39.92M · $139.29B | $51.12M · $162.38B | $60.18M · $190.47B | $67.43M · $203.92B | $339.72M · $1.11T |
| funnel · early · AM min 30 | $3.24M · $8.15B | $4.12M · $11.24B | $19.57M · $62.85B | $25M · $91.04B | $28.49M · $114.57B |
| tower · fresh · balanced (Auto Merge off) | $26.82M · $111.93B | $40.38M · $139.78B | $46.37M · $150.82B | $285.18M · $325.38B | $372.05M · $1.15T |
| tower · fresh · balls (Auto Merge off) | $1.27M · $2.03B | $3.33M · $5.21B | $3.47M · $5.87B | $4.58M · $7.38B | $4.99M · $8.12B |
| tower · early · balanced (Auto Merge off) | $168.66M · $547.11B | $187.86M · $637.28B | $178.32M · $668.88B | $743.12M · $2.73T | $736.75M · $3.84T |
| tower · early · balls (Auto Merge off) | $39.47M · $55.48B | $19.59M · $38.56B | $47.03M · $80.13B | $49.11M · $86.01B | $75.17M · $81.56B |
| tower · early · AM min 10 | $90.32M · $265.5B | $116.33M · $332.22B | $119.88M · $357.25B | $127.92M · $380.28B | $633.1M · $2.13T |
| tower · early · AM min 30 | $6.02M · $16.53B | $26.05M · $36.45B | $34.86M · $110.94B | $47.68M · $162.08B | $51.57M · $191.02B |

### Income ($/s, no abilities) and run earnings at 4.0h

| chamber · variant | 25.0% | 22.5% | 20.0% | 17.5% | 15.0% |
|---|---|---|---|---|---|
| box · fresh · balanced (Auto Merge off) | $13.1M · $90.09B | $13.05M · $105.11B | $15.21M · $122.31B | $56.98M · $173.17B | $115.9M · $749.61B |
| box · fresh · balls (Auto Merge off) | $516.59K · $1.83B | $697.96K · $3.46B | $974.73K · $4.71B | $1.94M · $6.88B | $4.22M · $13.46B |
| box · early · balanced (Auto Merge off) | $58.27M · $346.59B | $69.62M · $445.42B | $71.35M · $520.91B | $349.06M · $2.04T | $379.05M · $3.13T |
| box · early · balls (Auto Merge off) | $9.54M · $39.35B | $10.27M · $51.88B | $13.56M · $74.83B | $14.59M · $82.75B | $53.88M · $209.29B |
| box · early · AM min 10 | $50.24M · $278.81B | $64.25M · $361.18B | $67.58M · $422.71B | $222.33M · $530.36B | $305.56M · $2.58T |
| box · early · AM min 30 | $4.79M · $27.49B | $18.28M · $81.83B | $23.31M · $173.39B | $40.72M · $244.88B | $49.6M · $303.54B |
| funnel · fresh · balanced (Auto Merge off) | $34.91M · $195.77B | $40.27M · $251.28B | $41.08M · $259.24B | $178.63M · $1.01T | $205.71M · $1.78T |
| funnel · fresh · balls (Auto Merge off) | $4.63M · $16.23B | $3.67M · $13.45B | $8.82M · $36.23B | $9.9M · $47.05B | $12.28M · $65.4B |
| funnel · early · balanced (Auto Merge off) | $101.68M · $834.72B | $112.2M · $952.69B | $105.47M · $935.17B | $518.53M · $3.74T | $602.36M · $4.91T |
| funnel · early · balls (Auto Merge off) | $16.5M · $118.77B | $59.85M · $205.42B | $81.42M · $332.09B | $92.76M · $352.86B | $140.29M · $705.72B |
| funnel · early · AM min 10 | $72.84M · $602.6B | $90.43M · $720.26B | $93.87M · $779.63B | $345.88M · $1.72T | $379.38M · $3.76T |
| funnel · early · AM min 30 | $5.91M · $43.96B | $23.65M · $141.5B | $47.8M · $272.73B | $58.63M · $390.94B | $204.8M · $491.28B |
| tower · fresh · balanced (Auto Merge off) | $88.86M · $565.19B | $95.85M · $660.61B | $90.98M · $686.33B | $382.38M · $2.84T | $375.89M · $3.92T |
| tower · fresh · balls (Auto Merge off) | $10.08M · $48.39B | $13.54M · $67.39B | $13.9M · $87.05B | $30.31M · $131.24B | $51.88M · $224.52B |
| tower · early · balanced (Auto Merge off) | $215.8M · $1.98T | $210.05M · $2.15T | $891.1M · $3.96T | $1.8B · $11.82T | $1.9B · $14.32T |
| tower · early · balls (Auto Merge off) | $117.88M · $620.39B | $132.53M · $626.02B | $138.38M · $814.82B | $614.91M · $1.99T | $626.96M · $2.03T |
| tower · early · AM min 10 | $169.11M · $1.12T | $171.42M · $1.35T | $178.82M · $1.42T | $752.9M · $4.39T | $1.35B · $8.39T |
| tower · early · AM min 30 | $34.54M · $125.56B | $71.86M · $337.75B | $79.79M · $550.31B | $98.74M · $755.75B | $403.62M · $1.83T |

### Income ($/s, no abilities) and run earnings at 8.0h

| chamber · variant | 25.0% | 22.5% | 20.0% | 17.5% | 15.0% |
|---|---|---|---|---|---|
| box · fresh · balanced (Auto Merge off) | $29.73M · $357.78B | $35.52M · $456.22B | $36.41M · $533.6B | $178.09M · $2.09T | $193.39M · $3.2T |
| box · fresh · balls (Auto Merge off) | $3.04M · $18.5B | $5M · $42.19B | $6.92M · $75.77B | $7.46M · $96.53B | $11.55M · $142.84B |
| box · early · balanced (Auto Merge off) | $98.02M · $1.48T | $104.74M · $1.69T | $337.51M · $2.19T | $755.37M · $9.19T | $877.67M · $11.64T |
| box · early · balls (Auto Merge off) | $21.26M · $228.97B | $37.17M · $357.44B | $73.3M · $741.29B | $112.77M · $733.67B | $147.16M · $1.97T |
| box · early · AM min 10 | $79.14M · $1.22T | $80.3M · $1.44T | $83.68M · $1.55T | $389.97M · $4.75T | $646.58M · $8.6T |
| box · early · AM min 30 | $39.61M · $266.18B | $47.98M · $581.01B | $62.18M · $852.53B | $70.68M · $1.1T | $261.14M · $3.22T |
| funnel · fresh · balanced (Auto Merge off) | $52.33M · $866.1B | $57.25M · $948.26B | $53.81M · $932.37B | $302.51M · $4.04T | $307.33M · $4.98T |
| funnel · fresh · balls (Auto Merge off) | $8.42M · $117.42B | $11.05M · $132.21B | $16.7M · $194.9B | $24.91M · $234.28B | $67.16M · $523.18B |
| funnel · early · balanced (Auto Merge off) | $111.15M · $2.41T | $121.55M · $2.58T | $815.92M · $6.57T | $1.08B · $16.25T | $994.12M · $18.47T |
| funnel · early · balls (Auto Merge off) | $97.77M · $930.33B | $102.91M · $1.5T | $106.83M · $1.73T | $172.93M · $2.58T | $190.81M · $3.26T |
| funnel · early · AM min 10 | $103.67M · $1.97T | $108M · $2.18T | $110.15M · $2.29T | $858.65M · $9.74T | $935.22M · $14.82T |
| funnel · early · AM min 30 | $49.02M · $498.34B | $61.23M · $836.22B | $72.17M · $1.14T | $75.92M · $1.38T | $319.97M · $4.2T |
| tower · fresh · balanced (Auto Merge off) | $110.1M · $2.04T | $107.17M · $2.21T | $377.49M · $3.45T | $934.69M · $12.3T | $967.43M · $14.74T |
| tower · fresh · balls (Auto Merge off) | $22.91M · $249.32B | $63.03M · $412.63B | $65.84M · $535.24B | $143.71M · $1.42T | $159.59M · $2.01T |
| tower · early · balanced (Auto Merge off) | $360.75M · $5.66T | $419.08M · $6.25T | $1.92B · $28.37T | $2.19B · $40.81T | $2.02B · $42.5T |
| tower · early · balls (Auto Merge off) | $187.31M · $3.12T | $194.01M · $3.18T | $331.6M · $3.69T | $1.59B · $18.69T | $1.67B · $19.31T |
| tower · early · AM min 10 | $217.2M · $3.79T | $242.99M · $4.15T | $257.29M · $4.37T | $1.61B · $24.83T | $1.8B · $31.84T |
| tower · early · AM min 30 | $96.54M · $1.19T | $104.69M · $1.65T | $126.01M · $2.17T | $131.8M · $2.53T | $1.03B · $11.06T |

### Spending over the run: balls · merges (cash)

| chamber · variant | 25.0% | 22.5% | 20.0% | 17.5% | 15.0% |
|---|---|---|---|---|---|
| box · fresh · balanced (Auto Merge off) | $80.43B · $17.31M | $146.73B · $17.36M | $228.6B · $17.57M | $960.48B · $222.45M | $1.84T · $224.86M |
| box · fresh · balls (Auto Merge off) | $6.91B · $1.49M | $19.28B · $2.58M | $44.3B · $3.92M | $61.92B · $4.17M | $84.84B · $6.02M |
| box · early · balanced (Auto Merge off) | $749.07B · $17.35M | $744.05B · $17.53M | $1.18T · $222.1M | $2.53T · $222.59M | $3.69T · $225.39M |
| box · early · balls (Auto Merge off) | $64.34B · $2.57M | $79.82B · $3.88M | $329.19B · $17.56M | $364.98B · $33.9M | $1.21T · $36.33M |
| box · early · AM min 10 | $479.4B · $17.32M | $744.05B · $17.37M | $819.13B · $17.6M | $2.15T · $222.43M | $2.79T · $224.76M |
| box · early · AM min 30 | $64.34B · $15.86M | $220.18B · $16M | $395.03B · $17.32M | $503.89B · $17.53M | $1.84T · $222.45M |
| funnel · fresh · balanced (Auto Merge off) | $306.82B · $17.33M | $404.76B · $17.52M | $395.03B · $17.6M | $2.15T · $222.59M | $2.43T · $224.95M |
| funnel · fresh · balls (Auto Merge off) | $51.48B · $2.57M | $65.16B · $3.88M | $91.87B · $4.07M | $100.45B · $5.6M | $259.52B · $34.43M |
| funnel · early · balanced (Auto Merge off) | $1.17T · $17.36M | $1.37T · $17.56M | $2.04T · $222.12M | $7.82T · $222.97M | $9.82T · $225.88M |
| funnel · early · balls (Auto Merge off) | $383.52B · $17.32M | $744.05B · $17.39M | $982.95B · $17.61M | $1.56T · $34.19M | $2.11T · $36.52M |
| funnel · early · AM min 10 | $936.34B · $17.33M | $1.12T · $17.51M | $1.42T · $17.63M | $2.97T · $222.48M | $6.46T · $225.11M |
| funnel · early · AM min 30 | $196.36B · $15.87M | $330.41B · $16M | $568.84B · $17.33M | $817.43B · $17.56M | $2.43T · $222.49M |
| tower · fresh · balanced (Auto Merge off) | $936.34B · $17.36M | $1.12T · $17.53M | $2.04T · $222.12M | $4.1T · $222.68M | $6.46T · $225.67M |
| tower · fresh · balls (Auto Merge off) | $64.34B · $2.57M | $119.78B · $17.33M | $228.6B · $17.54M | $695.69B · $33.97M | $1.21T · $36.33M |
| tower · early · balanced (Auto Merge off) | $1.83T · $17.36M | $1.68T · $17.56M | $15.14T · $222.45M | $20.57T · $224.56M | $22.72T · $226.44M |
| tower · early · balls (Auto Merge off) | $1.83T · $17.35M | $1.68T · $17.53M | $2.04T · $33.84M | $9.18T · $222.68M | $9.82T · $225.54M |
| tower · early · AM min 10 | $1.46T · $17.33M | $1.68T · $17.52M | $2.04T · $19.05M | $12.68T · $222.72M | $17.18T · $225.84M |
| tower · early · AM min 30 | $479.4B · $15.88M | $744.05B · $16.02M | $1.18T · $17.35M | $1.33T · $17.59M | $3.21T · $222.55M |

### Highest tier at the end · balls at the end

| chamber · variant | 25.0% | 22.5% | 20.0% | 17.5% | 15.0% |
|---|---|---|---|---|---|
| box · fresh · balanced (Auto Merge off) | T7 · 3 | T7 · 5 | T7 · 6 | T8 · 4 | T8 · 5 |
| box · fresh · balls (Auto Merge off) | T6 · 9 | T6 · 9 | T6 · 9 | T6 · 9 | T6 · 9 |
| box · early · balanced (Auto Merge off) | T7 · 5 | T7 · 5 | T8 · 3 | T8 · 4 | T8 · 4 |
| box · early · balls (Auto Merge off) | T6 · 9 | T6 · 9 | T7 · 9 | T7 · 9 | T7 · 9 |
| box · early · AM min 10 | T7 · 10 | T7 · 10 | T7 · 10 | T8 · 10 | T8 · 10 |
| box · early · AM min 30 | T7 · 30 | T7 · 30 | T7 · 30 | T7 · 30 | T8 · 30 |
| funnel · fresh · balanced (Auto Merge off) | T7 · 5 | T7 · 4 | T7 · 6 | T8 · 3 | T8 · 6 |
| funnel · fresh · balls (Auto Merge off) | T6 · 9 | T6 · 9 | T6 · 9 | T6 · 9 | T7 · 9 |
| funnel · early · balanced (Auto Merge off) | T7 · 5 | T7 · 4 | T8 · 4 | T8 · 3 | T8 · 5 |
| funnel · early · balls (Auto Merge off) | T7 · 9 | T7 · 9 | T7 · 9 | T7 · 9 | T7 · 9 |
| funnel · early · AM min 10 | T7 · 10 | T7 · 10 | T7 · 10 | T8 · 10 | T8 · 10 |
| funnel · early · AM min 30 | T7 · 30 | T7 · 30 | T7 · 30 | T7 · 30 | T8 · 30 |
| tower · fresh · balanced (Auto Merge off) | T7 · 4 | T7 · 6 | T8 · 4 | T8 · 4 | T8 · 5 |
| tower · fresh · balls (Auto Merge off) | T6 · 9 | T7 · 9 | T7 · 9 | T7 · 9 | T7 · 9 |
| tower · early · balanced (Auto Merge off) | T7 · 6 | T7 · 5 | T8 · 3 | T8 · 4 | T8 · 7 |
| tower · early · balls (Auto Merge off) | T7 · 9 | T7 · 9 | T7 · 9 | T8 · 9 | T8 · 9 |
| tower · early · AM min 10 | T7 · 10 | T7 · 10 | T7 · 10 | T8 · 10 | T8 · 10 |
| tower · early · AM min 30 | T7 · 30 | T7 · 30 | T7 · 30 | T7 · 30 | T8 · 30 |

## Summary (mean of The Box, Funnel and Tower)

| variant | metric | 25.0% | 22.5% | 20.0% | 17.5% | 15.0% |
|---|---|---|---|---|---|---|
| fresh · balanced (Auto Merge off) | avg balls | 4.1 | 4.3 | 4.8 | 4.0 | 4.5 |
| | income at 8.0h vs 25 % | ×1.00 | ×1.08 | ×1.63 | ×6.65 | ×6.95 |
| | first Rebirth eligibility | 24.3m | 23.6m | 22.3m | 21.8m | 20.3m |
| fresh · balls (Auto Merge off) | avg balls | 9.0 | 9.0 | 9.0 | 9.1 | 9.2 |
| | income at 8.0h vs 25 % | ×1.00 | ×1.81 | ×2.35 | ×3.57 | ×5.96 |
| | first Rebirth eligibility | 48.7m | 47.4m | 47.8m | 48.7m | 51.3m |
| early · balanced (Auto Merge off) | avg balls | 4.4 | 4.5 | 4.4 | 3.9 | 4.6 |
| | income at 8.0h vs 25 % | ×1.00 | ×1.11 | ×5.12 | ×7.69 | ×7.65 |
| | first Rebirth eligibility | 12.2m | 11.4m | 10.9m | 10.5m | 9.8m |
| early · balls (Auto Merge off) | avg balls | 9.0 | 9.0 | 9.0 | 9.1 | 9.1 |
| | income at 8.0h vs 25 % | ×1.00 | ×1.24 | ×1.88 | ×4.30 | ×4.94 |
| | first Rebirth eligibility | 32.3m | 32.8m | 34.3m | 35.7m | 38.8m |
| early · AM min 10 | avg balls | 10.1 | 10.1 | 10.2 | 10.4 | 10.9 |
| | income at 8.0h vs 25 % | ×1.00 | ×1.06 | ×1.10 | ×6.71 | ×8.49 |
| | first Rebirth eligibility | 14.8m | 12.9m | 11.8m | 11.3m | 10.6m |
| early · AM min 30 | avg balls | 29.7 | 29.8 | 29.9 | 29.9 | 30.2 |
| | income at 8.0h vs 25 % | ×1.00 | ×1.18 | ×1.44 | ×1.56 | ×7.72 |
| | first Rebirth eligibility | 33.0m | 27.4m | 23.4m | 19.2m | 16.1m |

Wall time 7.1 min.
