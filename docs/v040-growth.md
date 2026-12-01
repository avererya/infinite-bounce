# Ball purchase growth comparison (v0.4.0, SIMULATED)

Investigation only: the shipped game keeps 25.0% growth. Each row is one simulated run (1 s steps, measured hit model, The Box / Funnel / Tower geometry tables) of 120 minutes of continuous active play WITHOUT Rebirth, with the ball price ceil(10 × growth^paidPurchasesThisRun) × (1 − Ball Discount). Everything else is the shipped v0.4.0 economy. "Fresh" = brand-new save (Auto Merge cannot exist yet); "early" = a Rebirth #5 machine with Auto Merge rank 3 (one merge per 15 s) and rank-1 abilities (see src/sim/v040sim.ts PROFILES). Auto Merge rows use a buyer that never merges by hand (otherwise the minimum ball count would be meaningless); abilities are never activated here so the growth effect is isolated.

## Population

### Average simultaneous balls

| chamber · variant | 25.0% | 22.5% | 20.0% | 17.5% | 15.0% |
|---|---|---|---|---|---|
| box · fresh · balanced (Auto Merge off) | 4.1 | 4.5 | 4.4 | 5.1 | 5.0 |
| box · fresh · balls (Auto Merge off) | 9.0 | 9.0 | 9.1 | 9.4 | 9.8 |
| box · fresh · merge (Auto Merge off) | 4.2 | 4.4 | 4.7 | 5.1 | 6.0 |
| box · fresh · pads (Auto Merge off) | 8.9 | 8.9 | 8.9 | 9.0 | 9.1 |
| box · fresh · roi (Auto Merge off) | 4.9 | 4.9 | 4.9 | 9.4 | 9.6 |
| box · early · balanced (Auto Merge off) | 4.3 | 4.4 | 4.7 | 4.8 | 4.7 |
| box · early · balls (Auto Merge off) | 9.0 | 9.1 | 9.1 | 9.3 | 9.6 |
| box · early · merge (Auto Merge off) | 4.0 | 4.3 | 4.6 | 5.1 | 5.3 |
| box · early · pads (Auto Merge off) | 9.0 | 9.0 | 9.0 | 9.0 | 9.1 |
| box · early · roi (Auto Merge off) | 5.0 | 5.0 | 5.0 | 5.0 | 5.0 |
| box · early · AM min 1 | 4.4 | 4.6 | 5.0 | 5.3 | 7.3 |
| box · early · AM min 10 | 10.1 | 10.2 | 10.4 | 10.8 | 12.5 |
| box · early · AM min 20 | 19.8 | 19.9 | 20.1 | 20.2 | 20.9 |
| box · early · AM min 30 | 28.6 | 28.9 | 29.2 | 29.5 | 30.1 |
| box · early · AM min 10, max T6 | 10.1 | 10.2 | 10.4 | 10.7 | 12.1 |
| box · early · AM min 10, reserve 60 s | 28.0 | 35.1 | 42.4 | 50.3 | 53.9 |
| funnel · fresh · balanced (Auto Merge off) | 4.1 | 4.3 | 4.5 | 5.4 | 4.7 |
| funnel · fresh · balls (Auto Merge off) | 9.0 | 9.0 | 9.1 | 9.2 | 9.6 |
| funnel · fresh · merge (Auto Merge off) | 4.0 | 4.5 | 4.6 | 5.0 | 5.4 |
| funnel · fresh · pads (Auto Merge off) | 8.9 | 8.9 | 9.0 | 9.0 | 9.0 |
| funnel · fresh · roi (Auto Merge off) | 3.0 | 3.7 | 4.6 | 4.5 | 4.6 |
| funnel · early · balanced (Auto Merge off) | 4.8 | 4.0 | 4.5 | 4.3 | 4.2 |
| funnel · early · balls (Auto Merge off) | 9.0 | 9.0 | 9.1 | 9.2 | 9.4 |
| funnel · early · merge (Auto Merge off) | 4.3 | 4.2 | 4.5 | 4.9 | 4.9 |
| funnel · early · pads (Auto Merge off) | 9.0 | 9.0 | 9.0 | 9.0 | 9.0 |
| funnel · early · roi (Auto Merge off) | 9.8 | 9.9 | 9.9 | 9.9 | 9.9 |
| funnel · early · AM min 1 | 5.2 | 4.9 | 6.0 | 7.3 | 9.5 |
| funnel · early · AM min 10 | 10.3 | 10.5 | 11.0 | 12.1 | 14.0 |
| funnel · early · AM min 20 | 19.9 | 20.1 | 20.2 | 20.8 | 22.3 |
| funnel · early · AM min 30 | 29.1 | 29.3 | 29.6 | 29.8 | 30.7 |
| funnel · early · AM min 10, max T6 | 10.3 | 10.5 | 11.0 | 11.9 | 13.5 |
| funnel · early · AM min 10, reserve 60 s | 31.7 | 37.2 | 43.6 | 52.1 | 55.2 |
| tower · fresh · balanced (Auto Merge off) | 4.5 | 4.4 | 4.7 | 4.8 | 4.7 |
| tower · fresh · balls (Auto Merge off) | 9.0 | 9.0 | 9.1 | 9.3 | 9.6 |
| tower · fresh · merge (Auto Merge off) | 4.2 | 4.4 | 4.7 | 5.2 | 5.5 |
| tower · fresh · pads (Auto Merge off) | 8.9 | 8.9 | 8.9 | 9.0 | 9.0 |
| tower · fresh · roi (Auto Merge off) | 5.3 | 5.5 | 5.6 | 5.6 | 5.7 |
| tower · early · balanced (Auto Merge off) | 4.2 | 4.5 | 5.0 | 4.2 | 4.5 |
| tower · early · balls (Auto Merge off) | 9.0 | 9.0 | 9.1 | 9.2 | 9.5 |
| tower · early · merge (Auto Merge off) | 4.3 | 4.3 | 4.6 | 4.8 | 5.2 |
| tower · early · pads (Auto Merge off) | 9.0 | 9.0 | 9.0 | 9.0 | 9.0 |
| tower · early · roi (Auto Merge off) | 15.5 | 2.3 | 5.3 | 5.3 | 5.4 |
| tower · early · AM min 1 | 4.6 | 5.3 | 6.7 | 7.4 | 10.0 |
| tower · early · AM min 10 | 10.3 | 10.7 | 11.2 | 12.4 | 14.6 |
| tower · early · AM min 20 | 20.0 | 20.1 | 20.4 | 21.0 | 22.6 |
| tower · early · AM min 30 | 29.1 | 29.3 | 29.5 | 30.0 | 31.0 |
| tower · early · AM min 10, max T6 | 10.3 | 10.7 | 11.2 | 12.2 | 14.1 |
| tower · early · AM min 10, reserve 60 s | 33.5 | 37.4 | 46.1 | 52.3 | 56.1 |

### Maximum simultaneous balls

| chamber · variant | 25.0% | 22.5% | 20.0% | 17.5% | 15.0% |
|---|---|---|---|---|---|
| box · fresh · balanced (Auto Merge off) | 9 | 10 | 11 | 13 | 14 |
| box · fresh · balls (Auto Merge off) | 11 | 12 | 13 | 15 | 17 |
| box · fresh · merge (Auto Merge off) | 8 | 9 | 10 | 11 | 12 |
| box · fresh · pads (Auto Merge off) | 10 | 10 | 11 | 12 | 14 |
| box · fresh · roi (Auto Merge off) | 6 | 6 | 7 | 11 | 11 |
| box · early · balanced (Auto Merge off) | 11 | 12 | 14 | 13 | 17 |
| box · early · balls (Auto Merge off) | 11 | 12 | 13 | 15 | 17 |
| box · early · merge (Auto Merge off) | 8 | 9 | 9 | 10 | 12 |
| box · early · pads (Auto Merge off) | 10 | 10 | 11 | 12 | 14 |
| box · early · roi (Auto Merge off) | 6 | 6 | 6 | 6 | 6 |
| box · early · AM min 1 | 10 | 11 | 13 | 16 | 30 |
| box · early · AM min 10 | 12 | 14 | 17 | 21 | 32 |
| box · early · AM min 20 | 22 | 22 | 24 | 26 | 31 |
| box · early · AM min 30 | 31 | 31 | 31 | 33 | 37 |
| box · early · AM min 10, max T6 | 12 | 14 | 17 | 21 | 32 |
| box · early · AM min 10, reserve 60 s | 40 | 47 | 54 | 60 | 60 |
| funnel · fresh · balanced (Auto Merge off) | 9 | 10 | 14 | 13 | 16 |
| funnel · fresh · balls (Auto Merge off) | 11 | 12 | 13 | 15 | 17 |
| funnel · fresh · merge (Auto Merge off) | 8 | 9 | 9 | 10 | 11 |
| funnel · fresh · pads (Auto Merge off) | 10 | 10 | 11 | 12 | 14 |
| funnel · fresh · roi (Auto Merge off) | 12 | 14 | 15 | 15 | 20 |
| funnel · early · balanced (Auto Merge off) | 12 | 12 | 14 | 13 | 17 |
| funnel · early · balls (Auto Merge off) | 11 | 12 | 13 | 15 | 17 |
| funnel · early · merge (Auto Merge off) | 8 | 8 | 9 | 9 | 10 |
| funnel · early · pads (Auto Merge off) | 10 | 10 | 11 | 12 | 13 |
| funnel · early · roi (Auto Merge off) | 10 | 10 | 10 | 10 | 10 |
| funnel · early · AM min 1 | 13 | 16 | 22 | 32 | 43 |
| funnel · early · AM min 10 | 16 | 18 | 23 | 30 | 39 |
| funnel · early · AM min 20 | 22 | 25 | 27 | 32 | 42 |
| funnel · early · AM min 30 | 31 | 32 | 33 | 36 | 42 |
| funnel · early · AM min 10, max T6 | 16 | 18 | 23 | 30 | 39 |
| funnel · early · AM min 10, reserve 60 s | 43 | 49 | 56 | 60 | 60 |
| tower · fresh · balanced (Auto Merge off) | 11 | 12 | 11 | 13 | 17 |
| tower · fresh · balls (Auto Merge off) | 11 | 12 | 13 | 15 | 17 |
| tower · fresh · merge (Auto Merge off) | 8 | 9 | 9 | 10 | 12 |
| tower · fresh · pads (Auto Merge off) | 10 | 10 | 11 | 12 | 14 |
| tower · fresh · roi (Auto Merge off) | 15 | 18 | 19 | 20 | 20 |
| tower · early · balanced (Auto Merge off) | 12 | 12 | 14 | 13 | 17 |
| tower · early · balls (Auto Merge off) | 11 | 12 | 13 | 15 | 17 |
| tower · early · merge (Auto Merge off) | 8 | 8 | 9 | 9 | 10 |
| tower · early · pads (Auto Merge off) | 10 | 10 | 11 | 12 | 14 |
| tower · early · roi (Auto Merge off) | 17 | 14 | 19 | 20 | 20 |
| tower · early · AM min 1 | 15 | 18 | 25 | 32 | 42 |
| tower · early · AM min 10 | 16 | 21 | 26 | 33 | 42 |
| tower · early · AM min 20 | 23 | 25 | 28 | 35 | 44 |
| tower · early · AM min 30 | 31 | 33 | 33 | 38 | 45 |
| tower · early · AM min 10, max T6 | 16 | 21 | 26 | 33 | 42 |
| tower · early · AM min 10, reserve 60 s | 44 | 50 | 58 | 60 | 60 |

### Share of time above 10 / 20 / 30 / 40 balls

| chamber · variant | 25.0% | 22.5% | 20.0% | 17.5% | 15.0% |
|---|---|---|---|---|---|
| box · fresh · balanced (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 2% / 0% / 0% / 0% | 6% / 0% / 0% / 0% |
| box · fresh · balls (Auto Merge off) | 1% / 0% / 0% / 0% | 2% / 0% / 0% / 0% | 5% / 0% / 0% / 0% | 12% / 0% / 0% / 0% | 23% / 0% / 0% / 0% |
| box · fresh · merge (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 2% / 0% / 0% / 0% |
| box · fresh · pads (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 2% / 0% / 0% / 0% | 4% / 0% / 0% / 0% |
| box · fresh · roi (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% |
| box · early · balanced (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 1% / 0% / 0% / 0% | 4% / 0% / 0% / 0% |
| box · early · balls (Auto Merge off) | 0% / 0% / 0% / 0% | 1% / 0% / 0% / 0% | 3% / 0% / 0% / 0% | 8% / 0% / 0% / 0% | 16% / 0% / 0% / 0% |
| box · early · merge (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 1% / 0% / 0% / 0% |
| box · early · pads (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 1% / 0% / 0% / 0% | 2% / 0% / 0% / 0% |
| box · early · roi (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% |
| box · early · AM min 1 | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 3% / 0% / 0% / 0% | 9% / 0% / 0% / 0% | 21% / 10% / 0% / 0% |
| box · early · AM min 10 | 12% / 0% / 0% / 0% | 15% / 0% / 0% / 0% | 17% / 0% / 0% / 0% | 21% / 0% / 0% / 0% | 27% / 12% / 0% / 0% |
| box · early · AM min 20 | 99% / 8% / 0% / 0% | 99% / 10% / 0% / 0% | 100% / 13% / 0% / 0% | 100% / 16% / 0% / 0% | 100% / 23% / 0% / 0% |
| box · early · AM min 30 | 99% / 92% / 6% / 0% | 99% / 94% / 8% / 0% | 100% / 97% / 10% / 0% | 100% / 98% / 12% / 0% | 100% / 99% / 20% / 0% |
| box · early · AM min 10, max T6 | 11% / 0% / 0% / 0% | 14% / 0% / 0% / 0% | 16% / 0% / 0% / 0% | 21% / 0% / 0% / 0% | 24% / 9% / 0% / 0% |
| box · early · AM min 10, reserve 60 s | 99% / 75% / 51% / 0% | 99% / 90% / 76% / 26% | 100% / 97% / 88% / 73% | 100% / 98% / 91% / 84% | 100% / 99% / 94% / 89% |
| funnel · fresh · balanced (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 2% / 0% / 0% / 0% | 4% / 0% / 0% / 0% |
| funnel · fresh · balls (Auto Merge off) | 0% / 0% / 0% / 0% | 1% / 0% / 0% / 0% | 3% / 0% / 0% / 0% | 8% / 0% / 0% / 0% | 16% / 0% / 0% / 0% |
| funnel · fresh · merge (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 1% / 0% / 0% / 0% |
| funnel · fresh · pads (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 1% / 0% / 0% / 0% | 2% / 0% / 0% / 0% |
| funnel · fresh · roi (Auto Merge off) | 1% / 0% / 0% / 0% | 1% / 0% / 0% / 0% | 2% / 0% / 0% / 0% | 2% / 0% / 0% / 0% | 3% / 0% / 0% / 0% |
| funnel · early · balanced (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 1% / 0% / 0% / 0% | 1% / 0% / 0% / 0% | 2% / 0% / 0% / 0% |
| funnel · early · balls (Auto Merge off) | 0% / 0% / 0% / 0% | 1% / 0% / 0% / 0% | 2% / 0% / 0% / 0% | 5% / 0% / 0% / 0% | 10% / 0% / 0% / 0% |
| funnel · early · merge (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% |
| funnel · early · pads (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 1% / 0% / 0% / 0% |
| funnel · early · roi (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% |
| funnel · early · AM min 1 | 2% / 0% / 0% / 0% | 7% / 0% / 0% / 0% | 13% / 1% / 0% / 0% | 19% / 10% / 1% / 0% | 24% / 17% / 10% / 1% |
| funnel · early · AM min 10 | 13% / 0% / 0% / 0% | 16% / 0% / 0% / 0% | 18% / 2% / 0% / 0% | 23% / 10% / 0% / 0% | 28% / 17% / 10% / 0% |
| funnel · early · AM min 20 | 100% / 7% / 0% / 0% | 100% / 12% / 0% / 0% | 100% / 14% / 0% / 0% | 100% / 19% / 1% / 0% | 100% / 24% / 12% / 1% |
| funnel · early · AM min 30 | 100% / 95% / 5% / 0% | 100% / 96% / 7% / 0% | 100% / 97% / 12% / 0% | 100% / 97% / 15% / 0% | 100% / 99% / 21% / 1% |
| funnel · early · AM min 10, max T6 | 13% / 0% / 0% / 0% | 15% / 0% / 0% / 0% | 18% / 2% / 0% / 0% | 22% / 9% / 0% / 0% | 26% / 15% / 7% / 0% |
| funnel · early · AM min 10, reserve 60 s | 100% / 78% / 67% / 20% | 100% / 92% / 74% / 52% | 100% / 97% / 88% / 72% | 100% / 97% / 95% / 89% | 100% / 99% / 95% / 94% |
| tower · fresh · balanced (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 2% / 0% / 0% / 0% | 6% / 0% / 0% / 0% |
| tower · fresh · balls (Auto Merge off) | 0% / 0% / 0% / 0% | 1% / 0% / 0% / 0% | 4% / 0% / 0% / 0% | 9% / 0% / 0% / 0% | 18% / 0% / 0% / 0% |
| tower · fresh · merge (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 1% / 0% / 0% / 0% |
| tower · fresh · pads (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 1% / 0% / 0% / 0% | 2% / 0% / 0% / 0% |
| tower · fresh · roi (Auto Merge off) | 4% / 0% / 0% / 0% | 5% / 0% / 0% / 0% | 6% / 0% / 0% / 0% | 5% / 0% / 0% / 0% | 5% / 0% / 0% / 0% |
| tower · early · balanced (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 1% / 0% / 0% / 0% | 1% / 0% / 0% / 0% | 1% / 0% / 0% / 0% |
| tower · early · balls (Auto Merge off) | 0% / 0% / 0% / 0% | 1% / 0% / 0% / 0% | 2% / 0% / 0% / 0% | 6% / 0% / 0% / 0% | 11% / 0% / 0% / 0% |
| tower · early · merge (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% |
| tower · early · pads (Auto Merge off) | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 0% / 0% / 0% / 0% | 1% / 0% / 0% / 0% |
| tower · early · roi (Auto Merge off) | 95% / 0% / 0% / 0% | 2% / 0% / 0% / 0% | 3% / 0% / 0% / 0% | 3% / 0% / 0% / 0% | 3% / 0% / 0% / 0% |
| tower · early · AM min 1 | 4% / 0% / 0% / 0% | 7% / 0% / 0% / 0% | 13% / 5% / 0% / 0% | 20% / 11% / 1% / 0% | 24% / 18% / 12% / 1% |
| tower · early · AM min 10 | 14% / 0% / 0% / 0% | 17% / 0% / 0% / 0% | 20% / 5% / 0% / 0% | 24% / 11% / 1% / 0% | 29% / 18% / 13% / 1% |
| tower · early · AM min 20 | 100% / 11% / 0% / 0% | 100% / 13% / 0% / 0% | 100% / 16% / 0% / 0% | 100% / 20% / 3% / 0% | 100% / 26% / 14% / 2% |
| tower · early · AM min 30 | 100% / 95% / 7% / 0% | 100% / 96% / 9% / 0% | 100% / 97% / 12% / 0% | 100% / 99% / 17% / 0% | 100% / 99% / 22% / 4% |
| tower · early · AM min 10, max T6 | 14% / 0% / 0% / 0% | 16% / 0% / 0% / 0% | 20% / 5% / 0% / 0% | 22% / 10% / 1% / 0% | 27% / 16% / 11% / 1% |
| tower · early · AM min 10, reserve 60 s | 100% / 82% / 69% / 29% | 100% / 94% / 68% / 50% | 100% / 96% / 93% / 76% | 100% / 99% / 94% / 89% | 100% / 99% / 95% / 94% |

### Time to ball capacity

| chamber · variant | 25.0% | 22.5% | 20.0% | 17.5% | 15.0% |
|---|---|---|---|---|---|
| box · fresh · balanced (Auto Merge off) | — | — | — | — | — |
| box · fresh · balls (Auto Merge off) | — | — | — | — | — |
| box · fresh · merge (Auto Merge off) | — | — | — | — | — |
| box · fresh · pads (Auto Merge off) | — | — | — | — | — |
| box · fresh · roi (Auto Merge off) | — | — | — | — | — |
| box · early · balanced (Auto Merge off) | — | — | — | — | — |
| box · early · balls (Auto Merge off) | — | — | — | — | — |
| box · early · merge (Auto Merge off) | — | — | — | — | — |
| box · early · pads (Auto Merge off) | — | — | — | — | — |
| box · early · roi (Auto Merge off) | — | — | — | — | — |
| box · early · AM min 1 | — | — | — | — | — |
| box · early · AM min 10 | — | — | — | — | — |
| box · early · AM min 20 | — | — | — | — | — |
| box · early · AM min 30 | — | — | — | — | — |
| box · early · AM min 10, max T6 | — | — | — | — | — |
| box · early · AM min 10, reserve 60 s | — | — | — | 62.6m | 30.6m |
| funnel · fresh · balanced (Auto Merge off) | — | — | — | — | — |
| funnel · fresh · balls (Auto Merge off) | — | — | — | — | — |
| funnel · fresh · merge (Auto Merge off) | — | — | — | — | — |
| funnel · fresh · pads (Auto Merge off) | — | — | — | — | — |
| funnel · fresh · roi (Auto Merge off) | — | — | — | — | — |
| funnel · early · balanced (Auto Merge off) | — | — | — | — | — |
| funnel · early · balls (Auto Merge off) | — | — | — | — | — |
| funnel · early · merge (Auto Merge off) | — | — | — | — | — |
| funnel · early · pads (Auto Merge off) | — | — | — | — | — |
| funnel · early · roi (Auto Merge off) | — | — | — | — | — |
| funnel · early · AM min 1 | — | — | — | — | — |
| funnel · early · AM min 10 | — | — | — | — | — |
| funnel · early · AM min 20 | — | — | — | — | — |
| funnel · early · AM min 30 | — | — | — | — | — |
| funnel · early · AM min 10, max T6 | — | — | — | — | — |
| funnel · early · AM min 10, reserve 60 s | — | — | — | 32.4m | 19.4m |
| tower · fresh · balanced (Auto Merge off) | — | — | — | — | — |
| tower · fresh · balls (Auto Merge off) | — | — | — | — | — |
| tower · fresh · merge (Auto Merge off) | — | — | — | — | — |
| tower · fresh · pads (Auto Merge off) | — | — | — | — | — |
| tower · fresh · roi (Auto Merge off) | — | — | — | — | — |
| tower · early · balanced (Auto Merge off) | — | — | — | — | — |
| tower · early · balls (Auto Merge off) | — | — | — | — | — |
| tower · early · merge (Auto Merge off) | — | — | — | — | — |
| tower · early · pads (Auto Merge off) | — | — | — | — | — |
| tower · early · roi (Auto Merge off) | — | — | — | — | — |
| tower · early · AM min 1 | — | — | — | — | — |
| tower · early · AM min 10 | — | — | — | — | — |
| tower · early · AM min 20 | — | — | — | — | — |
| tower · early · AM min 30 | — | — | — | — | — |
| tower · early · AM min 10, max T6 | — | — | — | — | — |
| tower · early · AM min 10, reserve 60 s | — | — | — | 29.4m | 19.4m |

## Pacing

### First additional ball · first merge · first Rebirth eligibility

| chamber · variant | 25.0% | 22.5% | 20.0% | 17.5% | 15.0% |
|---|---|---|---|---|---|
| box · fresh · balanced (Auto Merge off) | 1s · 111s · 33.0m | 1s · 2.1m · 31.8m | 1s · 2.0m · 29.9m | 1s · 3.4m · 29.4m | 1s · 3.3m · 27.2m |
| box · fresh · balls (Auto Merge off) | 1s · 4.1m · 61.4m | 1s · 3.8m · 57.9m | 1s · 3.4m · 57.0m | 1s · 3.5m · 57.5m | 1s · 3.9m · 59.5m |
| box · fresh · merge (Auto Merge off) | 1s · 63s · 50.5m | 1s · 63s · 52.7m | 1s · 63s · 54.3m | 1s · 63s · 56.3m | 1s · 63s · 63.2m |
| box · fresh · pads (Auto Merge off) | 1s · 4.8m · 47.4m | 1s · 4.5m · 42.0m | 1s · 4.2m · 37.0m | 1s · 4.0m · 32.8m | 1s · 3.8m · 29.1m |
| box · fresh · roi (Auto Merge off) | 1s · 77s · 50.0m | 1s · 77s · 49.5m | 1s · 74s · 49.1m | 1s · 74s · 22.3m | 1s · 74s · 22.3m |
| box · early · balanced (Auto Merge off) | 1s · 1s · 16.9m | 1s · 1s · 15.7m | 1s · 1s · 15.0m | 1s · 1s · 14.7m | 1s · 1s · 13.5m |
| box · early · balls (Auto Merge off) | 1s · 27s · 38.2m | 1s · 19s · 38.6m | 1s · 11s · 39.9m | 1s · 17s · 41.3m | 1s · 30s · 43.9m |
| box · early · merge (Auto Merge off) | 1s · 1s · 35.3m | 1s · 1s · 37.1m | 1s · 1s · 38.2m | 1s · 1s · 43.3m | 1s · 1s · 46.4m |
| box · early · pads (Auto Merge off) | 1s · 45s · 22.8m | 1s · 38s · 20.7m | 1s · 32s · 18.4m | 1s · 27s · 16.2m | 1s · 23s · 14.3m |
| box · early · roi (Auto Merge off) | 1s · 1s · 23.1m | 1s · 1s · 23.0m | 1s · 1s · 22.8m | 1s · 1s · 22.6m | 1s · 1s · 22.3m |
| box · early · AM min 1 | 1s · 15s · 15.7m | 1s · 30s · 16.1m | 1s · 45s · 14.5m | 1s · 15s · 13.8m | 1s · 30s · 12.4m |
| box · early · AM min 10 | 1s · 60s · 21.5m | 1s · 75s · 17.4m | 1s · 45s · 14.7m | 1s · 45s · 14.2m | 1s · 30s · 12.8m |
| box · early · AM min 20 | 1s · 9.3m · 28.8m | 1s · 7.8m · 25.4m | 1s · 4.0m · 20.8m | 1s · 2.8m · 18.5m | 1s · 2.0m · 15.9m |
| box · early · AM min 30 | 1s · 20.5m · 44.2m | 1s · 16.5m · 36.3m | 1s · 13.5m · 31.0m | 1s · 11.5m · 25.7m | 1s · 7.5m · 20.8m |
| box · early · AM min 10, max T6 | 1s · 60s · 21.5m | 1s · 75s · 17.4m | 1s · 45s · 14.7m | 1s · 45s · 14.2m | 1s · 30s · 12.8m |
| box · early · AM min 10, reserve 60 s | 1s · 7.0m · 43.3m | 1s · 6.8m · 48.5m | 1s · 6.5m · 49.8m | 1s · 6.5m · 47.5m | 1s · 5.8m · 46.4m |
| funnel · fresh · balanced (Auto Merge off) | 1s · 2.1m · 19.5m | 1s · 2.2m · 19.1m | 1s · 2.2m · 18.2m | 1s · 2.1m · 17.7m | 1s · 2.2m · 16.6m |
| funnel · fresh · balls (Auto Merge off) | 1s · 2.3m · 41.2m | 1s · 2.1m · 40.9m | 1s · 114s · 41.5m | 1s · 116s · 42.6m | 1s · 2.1m · 45.6m |
| funnel · fresh · merge (Auto Merge off) | 1s · 38s · 37.6m | 1s · 38s · 39.5m | 1s · 38s · 40.6m | 1s · 38s · 45.4m | 1s · 38s · 47.9m |
| funnel · fresh · pads (Auto Merge off) | 1s · 2.9m · 27.1m | 1s · 2.6m · 24.1m | 1s · 2.5m · 21.6m | 1s · 2.3m · 19.2m | 1s · 2.3m · 17.2m |
| funnel · fresh · roi (Auto Merge off) | 1s · 38s · 15.9m | 1s · 38s · 13.6m | 1s · 38s · 13.0m | 1s · 38s · 12.4m | 1s · 38s · 11.8m |
| funnel · early · balanced (Auto Merge off) | 1s · 1s · 9.7m | 1s · 1s · 9.1m | 1s · 1s · 8.8m | 1s · 1s · 8.4m | 1s · 1s · 7.9m |
| funnel · early · balls (Auto Merge off) | 1s · 14s · 28.6m | 1s · 10s · 29.4m | 1s · 6s · 30.6m | 1s · 9s · 32.1m | 1s · 15s · 35.4m |
| funnel · early · merge (Auto Merge off) | 1s · 1s · 28.4m | 1s · 1s · 30.4m | 1s · 1s · 32.4m | 1s · 1s · 34.0m | 1s · 1s · 35.0m |
| funnel · early · pads (Auto Merge off) | 1s · 25s · 13.8m | 1s · 22s · 12.5m | 1s · 18s · 11.4m | 1s · 16s · 10.3m | 1s · 13s · 8.9m |
| funnel · early · roi (Auto Merge off) | 1s · 1s · 10.0m | 1s · 1s · 9.8m | 1s · 1s · 9.4m | 1s · 1s · 9.2m | 1s · 1s · 8.2m |
| funnel · early · AM min 1 | 1s · 15s · 9.5m | 1s · 30s · 9.2m | 1s · 15s · 9.4m | 1s · 30s · 9.1m | 1s · 30s · 8.8m |
| funnel · early · AM min 10 | 1s · 45s · 11.7m | 1s · 30s · 10.8m | 1s · 30s · 10.4m | 1s · 30s · 10.0m | 1s · 30s · 9.6m |
| funnel · early · AM min 20 | 1s · 5.5m · 19.2m | 1s · 4.8m · 16.0m | 1s · 3.8m · 14.1m | 1s · 3.5m · 12.5m | 1s · 75s · 11.5m |
| funnel · early · AM min 30 | 1s · 12.5m · 28.3m | 1s · 10.0m · 23.3m | 1s · 8.0m · 19.8m | 1s · 6.8m · 16.6m | 1s · 5.8m · 13.9m |
| funnel · early · AM min 10, max T6 | 1s · 45s · 11.7m | 1s · 30s · 10.8m | 1s · 30s · 10.4m | 1s · 30s · 10.0m | 1s · 30s · 9.6m |
| funnel · early · AM min 10, reserve 60 s | 1s · 3.8m · 41.4m | 1s · 3.5m · 40.3m | 1s · 5.3m · 41.0m | 1s · 2.5m · 40.3m | 1s · 9.5m · 35.4m |
| tower · fresh · balanced (Auto Merge off) | 1s · 2.8m · 20.4m | 1s · 2.9m · 20.0m | 1s · 2.6m · 18.6m | 1s · 2.7m · 18.2m | 1s · 2.7m · 17.1m |
| tower · fresh · balls (Auto Merge off) | 1s · 3.0m · 43.5m | 1s · 2.8m · 43.3m | 1s · 2.5m · 44.7m | 1s · 2.6m · 46.1m | 1s · 2.8m · 48.7m |
| tower · fresh · merge (Auto Merge off) | 1s · 52s · 42.5m | 1s · 52s · 44.2m | 1s · 52s · 44.9m | 1s · 52s · 48.3m | 1s · 52s · 54.1m |
| tower · fresh · pads (Auto Merge off) | 1s · 3.5m · 27.7m | 1s · 3.4m · 24.5m | 1s · 3.2m · 22.3m | 1s · 3.0m · 19.5m | 1s · 2.8m · 17.6m |
| tower · fresh · roi (Auto Merge off) | 1s · 52s · 17.4m | 1s · 52s · 16.6m | 1s · 52s · 15.1m | 1s · 52s · 14.4m | 1s · 52s · 13.7m |
| tower · early · balanced (Auto Merge off) | 1s · 1s · 9.9m | 1s · 1s · 9.3m | 1s · 1s · 9.0m | 1s · 1s · 8.5m | 1s · 1s · 8.0m |
| tower · early · balls (Auto Merge off) | 1s · 17s · 30.2m | 1s · 12s · 30.3m | 1s · 7s · 32.3m | 1s · 11s · 33.8m | 1s · 18s · 37.1m |
| tower · early · merge (Auto Merge off) | 1s · 1s · 31.1m | 1s · 1s · 32.1m | 1s · 1s · 34.7m | 1s · 1s · 35.6m | 1s · 1s · 39.3m |
| tower · early · pads (Auto Merge off) | 1s · 28s · 13.4m | 1s · 24s · 12.1m | 1s · 20s · 11.0m | 1s · 17s · 10.1m | 1s · 15s · 9.1m |
| tower · early · roi (Auto Merge off) | 1s · 1s · 10.5m | 1s · 1s · 6.8m | 1s · 1s · 6.5m | 1s · 1s · 6.0m | 1s · 1s · 5.7m |
| tower · early · AM min 1 | 1s · 15s · 9.6m | 1s · 15s · 9.4m | 1s · 15s · 8.6m | 1s · 45s · 9.2m | 1s · 15s · 8.9m |
| tower · early · AM min 10 | 1s · 45s · 11.1m | 1s · 60s · 10.6m | 1s · 45s · 10.2m | 1s · 45s · 9.7m | 1s · 30s · 9.2m |
| tower · early · AM min 20 | 1s · 6.3m · 17.6m | 1s · 5.0m · 15.2m | 1s · 4.3m · 13.9m | 1s · 105s · 12.4m | 1s · 90s · 10.9m |
| tower · early · AM min 30 | 1s · 12.8m · 26.4m | 1s · 10.5m · 22.7m | 1s · 8.5m · 19.5m | 1s · 7.3m · 15.3m | 1s · 6.3m · 13.8m |
| tower · early · AM min 10, max T6 | 1s · 45s · 11.1m | 1s · 60s · 10.6m | 1s · 45s · 10.2m | 1s · 45s · 9.7m | 1s · 30s · 9.2m |
| tower · early · AM min 10, reserve 60 s | 1s · 4.3m · 39.4m | 1s · 3.5m · 31.0m | 1s · 3.3m · 37.7m | 1s · 3.0m · 36.1m | 1s · 10.0m · 32.9m |

### First Tier 4 / 5 / 6 / 7 / 8

| chamber · variant | 25.0% | 22.5% | 20.0% | 17.5% | 15.0% |
|---|---|---|---|---|---|
| box · fresh · balanced (Auto Merge off) | 16.1m / 23.0m / 32.0m / 59.6m / — | 15.7m / 22.1m / 33.6m / 46.5m / — | 15.0m / 21.1m / 31.0m / 40.3m / — | 15.1m / 24.1m / 30.1m / 37.3m / — | 14.4m / 22.2m / 27.3m / 33.8m / 83.0m |
| box · fresh · balls (Auto Merge off) | 33.5m / 109.4m / — / — / — | 29.1m / 79.7m / — / — / — | 29.4m / 58.2m / — / — / — | 30.8m / 50.5m / — / — / — | 32.2m / 50.2m / — / — / — |
| box · fresh · merge (Auto Merge off) | 21.1m / 35.1m / 49.6m / 74.5m / — | 21.3m / 37.2m / 52.1m / 72.1m / — | 20.8m / 37.4m / 53.9m / 73.5m / — | 21.6m / 39.3m / 55.9m / 74.7m / — | 22.1m / 43.4m / 63.7m / 83.7m / — |
| box · fresh · pads (Auto Merge off) | 26.8m / 96.4m / — / — / — | 22.8m / 63.5m / — / — / — | 18.6m / 42.4m / — / — / — | 17.8m / 29.8m / — / — / — | 17.0m / 25.5m / 82.6m / — / — |
| box · fresh · roi (Auto Merge off) | 11.9m / 22.3m / — / — / — | 11.6m / 21.9m / — / — / — | 11.5m / 21.2m / — / — / — | 11.0m / 15.0m / 21.2m / 33.4m / — | 10.9m / 14.3m / 20.6m / — / — |
| box · early · balanced (Auto Merge off) | 7.1m / 11.3m / 15.3m / 29.9m / — | 6.8m / 10.7m / 14.2m / 23.7m / — | 6.5m / 10.3m / 13.5m / 19.6m / — | 6.3m / 10.8m / 14.3m / 18.0m / 113.3m | 6.1m / 10.1m / 13.3m / 16.5m / 43.3m |
| box · early · balls (Auto Merge off) | 18.7m / 62.7m / — / — / — | 16.6m / 48.9m / — / — / — | 17.7m / 39.2m / 97.7m / — / — | 18.4m / 34.3m / 110.3m / — / — | 20.0m / 35.3m / 78.6m / — / — |
| box · early · merge (Auto Merge off) | 9.6m / 22.2m / 33.9m / 49.6m / — | 9.6m / 22.5m / 35.9m / 49.1m / — | 9.6m / 23.5m / 37.3m / 50.7m / — | 10.3m / 26.9m / 42.1m / 57.8m / — | 10.6m / 29.2m / 46.1m / 62.4m / 94.5m |
| box · early · pads (Auto Merge off) | 12.2m / 46.4m / — / — / — | 10.3m / 30.8m / 93.3m / — / — | 8.9m / 20.6m / 89.0m / — / — | 8.3m / 14.3m / 65.5m / — / — | 6.7m / 12.1m / 41.6m / 94.0m / — |
| box · early · roi (Auto Merge off) | 4.8m / 9.2m / — / — / — | 4.7m / 9.1m / — / — / — | 4.5m / 8.9m / — / — / — | 4.3m / 8.7m / — / — / — | 4.1m / 8.4m / — / — / — |
| box · early · AM min 1 | 8.0m / 11.5m / 14.5m / 27.5m / — | 7.8m / 11.3m / 20.5m / 24.0m / — | 7.3m / 10.5m / 13.0m / 19.0m / — | 6.5m / 9.5m / 16.5m / 18.5m / 89.3m | 6.0m / 8.8m / 11.3m / 16.8m / 36.5m |
| box · early · AM min 10 | 10.3m / 19.0m / 26.3m / 49.5m / — | 9.0m / 12.3m / 23.3m / 38.5m / — | 8.0m / 11.0m / 13.5m / 30.0m / — | 7.3m / 10.5m / 13.0m / 19.3m / — | 6.5m / 9.3m / 11.8m / 18.0m / 57.5m |
| box · early · AM min 20 | 16.0m / 24.8m / 33.8m / — / — | 15.3m / 22.0m / 29.8m / 58.3m / — | 12.0m / 16.0m / 24.5m / 42.0m / — | 10.5m / 14.0m / 24.0m / 34.5m / — | 8.8m / 11.8m / 18.8m / 21.3m / 99.3m |
| box · early · AM min 30 | 30.8m / 40.5m / 61.8m / — / — | 25.3m / 31.5m / 43.5m / — / — | 21.3m / 27.0m / 39.5m / 73.5m / — | 17.5m / 22.8m / 32.3m / 47.3m / — | 12.0m / 16.3m / 24.0m / 27.5m / — |
| box · early · AM min 10, max T6 | 10.3m / 19.0m / 26.3m / — / — | 9.0m / 12.3m / 23.3m / — / — | 8.0m / 11.0m / 13.5m / — / — | 7.3m / 10.5m / 13.0m / — / — | 6.5m / 9.3m / 11.8m / — / — |
| box · early · AM min 10, reserve 60 s | 20.5m / 45.8m / 73.5m / 106.8m / — | 32.8m / 50.3m / 81.0m / 116.5m / — | 34.0m / 53.3m / 82.8m / — / — | 31.8m / 52.5m / 80.3m / 2.0h / — | 38.8m / 46.0m / 66.3m / 99.3m / — |
| funnel · fresh · balanced (Auto Merge off) | 9.6m / 14.2m / 18.3m / 33.8m / — | 9.6m / 14.1m / 17.8m / 26.4m / — | 9.1m / 13.4m / 16.9m / 22.5m / — | 8.9m / 14.1m / 17.5m / 20.8m / — | 8.6m / 13.4m / 16.5m / 19.6m / 51.4m |
| funnel · fresh · balls (Auto Merge off) | 21.0m / 67.0m / — / — / — | 18.6m / 52.4m / — / — / — | 19.1m / 41.5m / — / — / — | 20.1m / 35.9m / — / — / — | 21.4m / 37.1m / 83.6m / — / — |
| funnel · fresh · merge (Auto Merge off) | 12.1m / 24.9m / 36.8m / 51.4m / — | 12.1m / 25.4m / 38.8m / 51.6m / — | 11.9m / 26.1m / 39.5m / 53.8m / — | 12.4m / 29.5m / 44.9m / 60.3m / — | 11.8m / 31.3m / 48.1m / 64.3m / 97.5m |
| funnel · fresh · pads (Auto Merge off) | 15.6m / 53.5m / — / — / — | 13.3m / 35.6m / 101.2m / — / — | 11.5m / 24.5m / — / — / — | 10.0m / 17.5m / 97.7m / — / — | 9.2m / 15.0m / 47.9m / — / — |
| funnel · fresh · roi (Auto Merge off) | 6.5m / 9.3m / 21.2m / — / — | 6.4m / 9.0m / 12.6m / — / — | 6.1m / 8.6m / 11.9m / — / — | 5.9m / 8.2m / 11.4m / — / — | 5.9m / 8.0m / 10.7m / — / — |
| funnel · early · balanced (Auto Merge off) | 4.1m / 6.7m / 8.8m / 17.5m / — | 4.0m / 6.4m / 8.3m / 14.0m / — | 3.9m / 6.1m / 8.0m / 11.0m / — | 3.8m / 6.4m / 8.3m / 10.1m / 86.3m | 3.7m / 6.0m / 7.8m / 9.3m / 26.8m |
| funnel · early · balls (Auto Merge off) | 12.7m / 41.0m / 69.3m / — / — | 10.6m / 34.8m / 65.8m / — / — | 11.1m / 29.9m / 70.5m / — / — | 11.5m / 25.6m / 62.1m / — / — | 11.9m / 26.9m / 62.0m / 115.7m / — |
| funnel · early · merge (Auto Merge off) | 5.3m / 16.3m / 27.0m / 38.8m / — | 5.1m / 17.3m / 28.6m / 40.3m / — | 5.0m / 17.8m / 30.9m / 43.4m / — | 4.5m / 18.3m / 32.7m / 46.7m / 113.8m | 4.2m / 19.2m / 34.1m / 48.8m / 73.8m |
| funnel · early · pads (Auto Merge off) | 7.5m / 18.8m / 39.7m / — / — | 6.3m / 16.7m / 32.9m / — / — | 5.7m / 12.7m / 30.1m / 88.2m / — | 5.3m / 9.7m / 27.6m / 87.5m / — | 4.0m / 7.3m / 24.3m / 65.9m / — |
| funnel · early · roi (Auto Merge off) | 2.8m / 4.2m / — / — / — | 2.7m / 4.1m / — / — / — | 2.7m / 3.9m / — / — / — | 2.6m / 3.8m / — / — / — | 2.6m / 3.5m / — / — / — |
| funnel · early · AM min 1 | 4.5m / 6.8m / 8.8m / 18.3m / — | 4.5m / 6.5m / 8.5m / 16.0m / — | 4.0m / 6.0m / 11.5m / 16.0m / — | 4.3m / 6.3m / 8.3m / 16.3m / 68.3m | 4.0m / 6.0m / 8.0m / 16.0m / 32.3m |
| funnel · early · AM min 10 | 5.5m / 8.0m / 13.5m / 27.0m / — | 5.0m / 7.3m / 12.8m / 20.5m / — | 4.5m / 6.8m / 12.8m / 17.3m / — | 4.3m / 6.3m / 12.3m / 16.8m / — | 4.0m / 6.0m / 12.0m / 16.3m / 47.3m |
| funnel · early · AM min 20 | 12.0m / 16.8m / 25.0m / 98.8m / — | 8.5m / 11.8m / 20.8m / 40.8m / — | 7.3m / 10.0m / 16.5m / 29.0m / — | 6.3m / 8.5m / 15.0m / 19.8m / — | 5.3m / 7.5m / 11.8m / 18.8m / 81.8m |
| funnel · early · AM min 30 | 19.0m / 25.8m / 41.5m / — / — | 14.8m / 19.8m / 30.5m / — / — | 12.3m / 17.0m / 25.3m / 54.8m / — | 10.5m / 12.3m / 19.0m / 31.8m / — | 7.3m / 9.8m / 16.8m / 21.3m / — |
| funnel · early · AM min 10, max T6 | 5.5m / 8.0m / 13.5m / — / — | 5.0m / 7.3m / 12.8m / — / — | 4.5m / 6.8m / 12.8m / — / — | 4.3m / 6.3m / 12.3m / — / — | 4.0m / 6.0m / 12.0m / — / — |
| funnel · early · AM min 10, reserve 60 s | 34.8m / 44.5m / 71.8m / 104.0m / — | 34.5m / 43.8m / 71.3m / 105.0m / — | 36.5m / 45.5m / 77.0m / 109.5m / — | 37.0m / 45.5m / 73.8m / 109.0m / — | 30.3m / 35.0m / 54.8m / 84.3m / — |
| tower · fresh · balanced (Auto Merge off) | 11.3m / 15.7m / 20.0m / 30.6m / — | 11.2m / 15.5m / 18.8m / 26.5m / — | 10.6m / 14.6m / 18.5m / 21.8m / — | 10.2m / 14.9m / 18.1m / 20.6m / 106.8m | 9.8m / 14.1m / 16.9m / 19.4m / 41.6m |
| tower · fresh · balls (Auto Merge off) | 23.9m / 65.8m / — / — / — | 21.4m / 53.2m / 94.0m / — / — | 22.4m / 44.6m / 93.4m / — / — | 22.9m / 39.8m / 90.1m / — / — | 24.6m / 40.4m / 81.0m / — / — |
| tower · fresh · merge (Auto Merge off) | 15.7m / 29.8m / 41.6m / 55.6m / — | 16.1m / 30.1m / 43.5m / 55.7m / — | 15.0m / 30.7m / 43.8m / 58.0m / — | 15.3m / 32.2m / 47.6m / 62.6m / — | 15.8m / 36.0m / 54.3m / 70.3m / 97.2m |
| tower · fresh · pads (Auto Merge off) | 17.4m / 43.2m / 79.7m / — / — | 15.1m / 33.0m / 61.6m / — / — | 13.4m / 24.4m / 51.9m / — / — | 11.4m / 18.1m / 61.6m / — / — | 10.8m / 15.9m / 38.0m / — / — |
| tower · fresh · roi (Auto Merge off) | 9.1m / 13.1m / 16.7m / — / — | 8.8m / 12.4m / 15.8m / — / — | 8.3m / 11.3m / 14.2m / — / — | 8.0m / 10.4m / 13.5m / — / — | 7.9m / 10.0m / 12.7m / — / — |
| tower · early · balanced (Auto Merge off) | 4.8m / 7.2m / 9.2m / 15.3m / — | 4.6m / 6.9m / 8.6m / 13.0m / — | 4.5m / 6.7m / 8.3m / 10.6m / — | 4.3m / 6.8m / 8.4m / 9.7m / 54.2m | 4.2m / 6.4m / 7.9m / 9.2m / 21.4m |
| tower · early · balls (Auto Merge off) | 14.6m / 40.2m / 58.0m / 107.7m / — | 11.8m / 35.1m / 68.9m / — / — | 12.4m / 31.6m / 61.0m / 95.9m / — | 12.8m / 27.4m / 63.1m / 92.3m / — | 13.5m / 28.8m / 61.8m / 103.3m / — |
| tower · early · merge (Auto Merge off) | 7.2m / 19.5m / 29.8m / 41.5m / — | 6.9m / 20.3m / 30.7m / 41.5m / — | 6.5m / 20.4m / 33.9m / 44.8m / — | 6.0m / 21.0m / 34.6m / 47.6m / 98.5m | 5.5m / 21.6m / 38.4m / 53.3m / 76.6m |
| tower · early · pads (Auto Merge off) | 8.1m / 16.7m / 31.9m / 72.1m / — | 7.0m / 16.2m / 26.9m / 90.0m / — | 6.1m / 11.9m / 24.4m / 55.0m / — | 5.8m / 9.6m / 23.6m / 45.2m / — | 4.5m / 7.7m / 19.0m / 40.6m / 105.0m |
| tower · early · roi (Auto Merge off) | 3.2m / 4.9m / 10.9m / 39.8m / — | 3.1m / 4.6m / 6.3m / — / — | 2.8m / 4.2m / 6.0m / — / — | 2.7m / 3.9m / 5.5m / — / — | 2.6m / 3.8m / 5.1m / — / — |
| tower · early · AM min 1 | 5.0m / 7.3m / 9.0m / 17.0m / — | 4.8m / 6.8m / 11.0m / 16.3m / — | 4.5m / 6.3m / 8.0m / 16.5m / — | 4.5m / 6.3m / 11.3m / 16.3m / 52.5m | 4.3m / 6.0m / 11.3m / 16.0m / 32.0m |
| tower · early · AM min 10 | 5.8m / 7.8m / 12.5m / 24.8m / — | 5.5m / 7.8m / 10.3m / 18.3m / — | 5.0m / 7.0m / 11.8m / 18.5m / — | 4.8m / 6.5m / 11.8m / 17.5m / — | 4.3m / 6.0m / 11.3m / 16.5m / 39.5m |
| tower · early · AM min 20 | 12.3m / 13.8m / 22.5m / 76.0m / — | 8.8m / 11.5m / 17.3m / 34.5m / — | 7.8m / 10.3m / 15.8m / 25.3m / — | 6.3m / 8.8m / 14.5m / 20.5m / — | 5.5m / 7.5m / 13.0m / 18.5m / 63.0m |
| tower · early · AM min 30 | 19.0m / 24.0m / 36.8m / — / — | 16.5m / 19.8m / 28.5m / 105.5m / — | 13.3m / 17.0m / 24.5m / 47.3m / — | 8.8m / 11.8m / 17.8m / 27.8m / — | 7.8m / 10.3m / 16.3m / 21.8m / — |
| tower · early · AM min 10, max T6 | 5.8m / 7.8m / 12.5m / — / — | 5.5m / 7.8m / 10.3m / — / — | 5.0m / 7.0m / 11.8m / — / — | 4.8m / 6.5m / 11.8m / — / — | 4.3m / 6.0m / 11.3m / — / — |
| tower · early · AM min 10, reserve 60 s | 35.3m / 58.8m / 75.3m / 108.5m / — | 19.8m / 50.3m / 68.0m / 102.3m / — | 34.8m / 58.0m / 77.0m / 113.0m / — | 33.5m / 55.0m / 71.0m / 104.5m / — | 29.0m / 43.8m / 55.5m / 83.8m / — |

### Income ($/s, no abilities) and run earnings at 15.0m

| chamber · variant | 25.0% | 22.5% | 20.0% | 17.5% | 15.0% |
|---|---|---|---|---|---|
| box · fresh · balanced (Auto Merge off) | $74.4 · $15.57K | $113 · $17.01K | $117 · $21.47K | $169 · $24.37K | $377 · $38.09K |
| box · fresh · balls (Auto Merge off) | $17.6 · $5.27K | $20.9 · $6.24K | $22.9 · $6.89K | $24.2 · $7.12K | $24.6 · $7.07K |
| box · fresh · merge (Auto Merge off) | $26.5 · $9.17K | $30 · $9.25K | $32 · $10.44K | $25.2 · $10.82K | $28.3 · $11.91K |
| box · fresh · pads (Auto Merge off) | $35.4 · $9.38K | $55.9 · $13K | $71.5 · $17.37K | $117 · $23.29K | $229 · $31.48K |
| box · fresh · roi (Auto Merge off) | $305 · $51.7K | $308 · $58.39K | $309 · $71.38K | $1.08K · $171.55K | $2.53K · $249.92K |
| box · early · balanced (Auto Merge off) | $15.35K · $1.95M | $36.97K · $3.63M | $65.6K · $5.65M | $79.3K · $7.21M | $126.89K · $15.1M |
| box · early · balls (Auto Merge off) | $173 · $42.66K | $153 · $39.92K | $124 · $38.44K | $133 · $39.36K | $115 · $40.35K |
| box · early · merge (Auto Merge off) | $195 · $58.82K | $166 · $61.66K | $176 · $66.93K | $128 · $50.88K | $149 · $56.83K |
| box · early · pads (Auto Merge off) | $3.36K · $513.25K | $6.4K · $903.47K | $14.94K · $1.95M | $23.49K · $3.61M | $44.4K · $7.09M |
| box · early · roi (Auto Merge off) | $5.12K · $1.68M | $5.12K · $1.72M | $5.12K · $1.78M | $5.12K · $1.85M | $5.85K · $1.95M |
| box · early · AM min 1 | $36.1K · $3.72M | $22.03K · $3.6M | $90.91K · $7.91M | $66.38K · $9.48M | $206.68K · $25.43M |
| box · early · AM min 10 | $3.1K · $471.38K | $18.52K · $1.98M | $68.99K · $6.92M | $113.2K · $10.11M | $150.48K · $19.89M |
| box · early · AM min 20 | $287 · $44.59K | $530 · $89.54K | $2K · $280.3K | $8.45K · $739.2K | $30.41K · $3.5M |
| box · early · AM min 30 | $97.9 · $27.63K | $117 · $35K | $256 · $48.4K | $484 · $86.97K | $1.96K · $254.97K |
| box · early · AM min 10, max T6 | $3.1K · $471.38K | $18.52K · $1.98M | $68.99K · $6.92M | $113.2K · $10.11M | $150.48K · $19.89M |
| box · early · AM min 10, reserve 60 s | $227 · $50.79K | $234 · $55.62K | $202 · $56.33K | $242 · $69.61K | $276 · $83K |
| funnel · fresh · balanced (Auto Merge off) | $3.12K · $341.94K | $2.98K · $391.32K | $6.68K · $601.76K | $12.4K · $908.52K | $21.93K · $1.97M |
| funnel · fresh · balls (Auto Merge off) | $109 · $24.67K | $92.7 · $26.17K | $104 · $28.37K | $84.1 · $30.93K | $95 · $33.15K |
| funnel · fresh · merge (Auto Merge off) | $117 · $34.88K | $125 · $37.53K | $132 · $41.06K | $97.4 · $35.96K | $106 · $41.95K |
| funnel · fresh · pads (Auto Merge off) | $841 · $157.85K | $1.82K · $255.27K | $3.39K · $456.73K | $7.12K · $788.28K | $18.85K · $1.66M |
| funnel · fresh · roi (Auto Merge off) | $21.31K · $3.76M | $135.15K · $13.39M | $143.5K · $18.7M | $180.1K · $25.2M | $249.4K · $34.51M |
| funnel · early · balanced (Auto Merge off) | $722.03K · $147.2M | $4.71M · $368.89M | $6.89M · $975.23M | $8.5M · $1.28B | $8.88M · $1.84B |
| funnel · early · balls (Auto Merge off) | $761 · $175.47K | $636 · $169.01K | $613 · $163.05K | $524 · $166.86K | $408 · $151.68K |
| funnel · early · merge (Auto Merge off) | $823 · $195.46K | $673 · $178.79K | $560 · $169.99K | $655 · $182.04K | $488 · $200.77K |
| funnel · early · pads (Auto Merge off) | $36.69K · $7.88M | $61.74K · $11.76M | $141.84K · $22.32M | $380.29K · $55.29M | $618.09K · $121M |
| funnel · early · roi (Auto Merge off) | $44.49K · $17.45M | $44.92K · $18.09M | $46.75K · $19.8M | $51.37K · $20.59M | $64.85K · $27.78M |
| funnel · early · AM min 1 | $700.94K · $132.68M | $696.75K · $140.03M | $621.41K · $99.59M | $571.17K · $116.05M | $522.26K · $113.06M |
| funnel · early · AM min 10 | $389.08K · $40.16M | $484.75K · $60.01M | $469.38K · $62.35M | $368.09K · $68.14M | $393.92K · $72.8M |
| funnel · early · AM min 20 | $5.96K · $714.74K | $25.87K · $3.51M | $75.22K · $8.8M | $221.7K · $17.33M | $309K · $46.26M |
| funnel · early · AM min 30 | $444 · $130.36K | $1.68K · $222.75K | $4.99K · $607.97K | $21K · $2.82M | $69.32K · $9.52M |
| funnel · early · AM min 10, max T6 | $389.08K · $40.16M | $484.75K · $60.01M | $469.38K · $62.35M | $368.09K · $68.14M | $393.92K · $72.8M |
| funnel · early · AM min 10, reserve 60 s | $774 · $187.82K | $834 · $237.07K | $886 · $240.72K | $1.01K · $293.27K | $1.05K · $323.84K |
| tower · fresh · balanced (Auto Merge off) | $1.6K · $142.77K | $1.99K · $174.04K | $3.87K · $336.37K | $4.66K · $467.15K | $15.75K · $950.16K |
| tower · fresh · balls (Auto Merge off) | $61.4 · $16.92K | $54.2 · $17.21K | $60 · $17.71K | $48 · $18.82K | $54.2 · $21.04K |
| tower · fresh · merge (Auto Merge off) | $50.2 · $17.3K | $58.5 · $18.72K | $76.8 · $21.02K | $69.5 · $22.53K | $57.8 · $24.59K |
| tower · fresh · pads (Auto Merge off) | $494 · $74.26K | $962 · $122.37K | $2.09K · $234.99K | $3.58K · $506.66K | $11.29K · $891.82K |
| tower · fresh · roi (Auto Merge off) | $9.37K · $775.49K | $20.85K · $1.17M | $72.6K · $4.55M | $110.37K · $8.23M | $194.19K · $15.48M |
| tower · early · balanced (Auto Merge off) | $2.51M · $282.59M | $8.82M · $861.59M | $14.4M · $2.18B | $20.04M · $3.05B | $19.7M · $4.02B |
| tower · early · balls (Auto Merge off) | $555 · $110K | $542 · $125.98K | $437 · $114.59K | $407 · $121.08K | $349 · $115.48K |
| tower · early · merge (Auto Merge off) | $355 · $90.21K | $271 · $91.65K | $294 · $105.75K | $341 · $117.01K | $275 · $132.07K |
| tower · early · pads (Auto Merge off) | $59.59K · $10.31M | $138.97K · $18.61M | $421.26K · $41.35M | $734.68K · $99.6M | $1.1M · $212.47M |
| tower · early · roi (Auto Merge off) | $223.39K · $49.34M | $3.42M · $832.13M | $3.1M · $858.84M | $3.4M · $933.32M | $4.31M · $1.34B |
| tower · early · AM min 1 | $1.19M · $183.92M | $986.06K · $160.83M | $1.01M · $201.16M | $729.47K · $130.26M | $668.48K · $119.9M |
| tower · early · AM min 10 | $722.73K · $76.13M | $748.39K · $110.44M | $730.09K · $102.13M | $689.57K · $106.25M | $635.47K · $109.43M |
| tower · early · AM min 20 | $19.12K · $1.17M | $41.6K · $5.02M | $85.88K · $10.48M | $244.78K · $23.43M | $430.3K · $51.94M |
| tower · early · AM min 30 | $506 · $128.25K | $1.13K · $201.83K | $3.37K · $494.87K | $40.4K · $4.71M | $75.38K · $10.62M |
| tower · early · AM min 10, max T6 | $722.73K · $76.13M | $748.39K · $110.44M | $730.09K · $102.13M | $689.57K · $106.25M | $635.47K · $109.43M |
| tower · early · AM min 10, reserve 60 s | $793 · $175.58K | $1.22K · $283.33K | $967 · $255.03K | $1.23K · $314.18K | $1.15K · $320.36K |

### Income ($/s, no abilities) and run earnings at 30.0m

| chamber · variant | 25.0% | 22.5% | 20.0% | 17.5% | 15.0% |
|---|---|---|---|---|---|
| box · fresh · balanced (Auto Merge off) | $10.39K · $2.42M | $13.46K · $3.45M | $17.06K · $5.09M | $21.61K · $5.72M | $74.5K · $14.06M |
| box · fresh · balls (Auto Merge off) | $197 · $63.53K | $282 · $80.81K | $253 · $80.38K | $185 · $70.33K | $157 · $69.65K |
| box · fresh · merge (Auto Merge off) | $324 · $105.49K | $196 · $85.02K | $216 · $96.03K | $199 · $90.04K | $111 · $71.06K |
| box · fresh · pads (Auto Merge off) | $900 · $342.35K | $2.73K · $647.92K | $5.73K · $1.49M | $11.99K · $2.81M | $18.26K · $5.92M |
| box · fresh · roi (Auto Merge off) | $2.59K · $1.26M | $2.59K · $1.33M | $2.56K · $1.42M | $128.2K · $47.76M | $61.84K · $28.49M |
| box · early · balanced (Auto Merge off) | $985K · $225.1M | $3.75M · $932.01M | $5.48M · $1.7B | $7.16M · $2.66B | $9.43M · $3.74B |
| box · early · balls (Auto Merge off) | $3.37K · $1.2M | $3.24K · $1.11M | $2.65K · $899.58K | $2.29K · $683.29K | $1.35K · $491.11K |
| box · early · merge (Auto Merge off) | $6.24K · $1.56M | $3.66K · $1.21M | $2.98K · $1.04M | $1.63K · $561.89K | $1.3K · $452.4K |
| box · early · pads (Auto Merge off) | $44.82K · $16.51M | $58.27K · $25.79M | $217.72K · $62.31M | $335.62K · $147.37M | $416.58K · $247.2M |
| box · early · roi (Auto Merge off) | $14.92K · $11.55M | $14.92K · $11.66M | $14.92K · $11.84M | $14.92K · $12.02M | $16.79K · $12.3M |
| box · early · AM min 1 | $2.07M · $387.97M | $3.45M · $655.5M | $5.61M · $1.91B | $7.16M · $2.6B | $8.59M · $3.38B |
| box · early · AM min 10 | $319.08K · $74.56M | $476.23K · $179.6M | $3.09M · $562.66M | $6.01M · $2.19B | $7.12M · $2.95B |
| box · early · AM min 20 | $32.17K · $7.33M | $184.33K · $23.43M | $405.92K · $111.33M | $813.22K · $215.84M | $5.66M · $1.62B |
| box · early · AM min 30 | $743 · $288.68K | $2.72K · $815.05K | $19.22K · $4.25M | $106.11K · $21.34M | $1.98M · $292.23M |
| box · early · AM min 10, max T6 | $319.08K · $74.56M | $476.23K · $179.6M | $1.48M · $562.66M | $1.94M · $741.5M | $2.63M · $1.14B |
| box · early · AM min 10, reserve 60 s | $3.69K · $1.34M | $1.77K · $709.24K | $1.5K · $631.77K | $1.96K · $830.05K | $1.87K · $857.11K |
| funnel · fresh · balanced (Auto Merge off) | $438.11K · $155.72M | $2.92M · $503.55M | $3.71M · $994.08M | $4.17M · $1.34B | $4.41M · $1.85B |
| funnel · fresh · balls (Auto Merge off) | $2.27K · $686.32K | $2.26K · $660.94K | $2.01K · $640.8K | $1.67K · $534.9K | $1.03K · $385.29K |
| funnel · fresh · merge (Auto Merge off) | $3.14K · $850.96K | $2.09K · $700.58K | $2.05K · $682.87K | $1.15K · $342.28K | $718 · $320.07K |
| funnel · fresh · pads (Auto Merge off) | $17.17K · $7.82M | $29.26K · $12.43M | $79.42K · $26.35M | $203.07K · $67.36M | $305.3K · $137.11M |
| funnel · fresh · roi (Auto Merge off) | $441.01K · $166.24M | $777.6K · $374.77M | $728.7K · $402.56M | $945.99K · $547.89M | $955.39K · $596.56M |
| funnel · early · balanced (Auto Merge off) | $15.17M · $7.08B | $18.25M · $9.8B | $23.73M · $13.49B | $27.32M · $16.04B | $122.92M · $40.12B |
| funnel · early · balls (Auto Merge off) | $26.97K · $7.54M | $23.62K · $6.31M | $22.3K · $4.71M | $11.91K · $3.65M | $6.71K · $2.18M |
| funnel · early · merge (Auto Merge off) | $30.01K · $8.22M | $19.08K · $5.07M | $11.69K · $3.08M | $8.15K · $2.6M | $6.09K · $2.26M |
| funnel · early · pads (Auto Merge off) | $494.4K · $231.72M | $892.59K · $348.4M | $1.3M · $560.28M | $3.55M · $1.14B | $5.05M · $2.27B |
| funnel · early · roi (Auto Merge off) | $57.69K · $65.84M | $58.25K · $67.16M | $60.63K · $71.53M | $61.19K · $73.11M | $97.53K · $91.25M |
| funnel · early · AM min 1 | $11.76M · $6.32B | $14.77M · $7.65B | $15.8M · $7.54B | $13.13M · $6.81B | $13.33M · $5.86B |
| funnel · early · AM min 10 | $6.82M · $2.09B | $10.41M · $4.54B | $10.97M · $5.93B | $12.78M · $6.18B | $13.23M · $5.57B |
| funnel · early · AM min 20 | $542.72K · $170.81M | $1.05M · $375.34M | $4.85M · $997.04M | $8.01M · $3.3B | $10.27M · $3.85B |
| funnel · early · AM min 30 | $38.27K · $8.92M | $124.97K · $35.02M | $562.97K · $146.83M | $1.57M · $409.67M | $5.38M · $2.36B |
| funnel · early · AM min 10, max T6 | $3.06M · $1.48B | $3.31M · $2.05B | $3.96M · $2.35B | $5.29M · $2.57B | $5.7M · $2.55B |
| funnel · early · AM min 10, reserve 60 s | $3.07K · $1.95M | $3.3K · $2.17M | $3.37K · $2.21M | $3.69K · $2.42M | $4.53K · $2.6M |
| tower · fresh · balanced (Auto Merge off) | $1.28M · $267.58M | $5.88M · $980.48M | $7.47M · $2.27B | $9.29M · $2.85B | $9.78M · $3.6B |
| tower · fresh · balls (Auto Merge off) | $1.25K · $402.44K | $1.46K · $415.91K | $1.03K · $311.06K | $789 · $266.44K | $533 · $230.71K |
| tower · fresh · merge (Auto Merge off) | $1.29K · $289.48K | $808 · $260.84K | $881 · $266.09K | $669 · $236.56K | $393 · $150.36K |
| tower · fresh · pads (Auto Merge off) | $25.86K · $8.12M | $61.55K · $15.77M | $192.4K · $42.91M | $387.09K · $124.67M | $485.55K · $227.65M |
| tower · fresh · roi (Auto Merge off) | $1.4M · $487.18M | $1.45M · $564.79M | $1.45M · $652.75M | $1.45M · $681.46M | $2.11M · $1.03B |
| tower · early · balanced (Auto Merge off) | $40.73M · $20.9B | $41.78M · $23.33B | $52.84M · $34.28B | $52.87M · $37.24B | $271.55M · $138.44B |
| tower · early · balls (Auto Merge off) | $23.03K · $5.26M | $20.15K · $5.12M | $12.69K · $3.28M | $8.61K · $2.52M | $5.41K · $1.55M |
| tower · early · merge (Auto Merge off) | $25.33K · $3.86M | $14.36K · $2.83M | $6.27K · $1.83M | $5.09K · $1.8M | $2.54K · $1.23M |
| tower · early · pads (Auto Merge off) | $1.69M · $556.75M | $4.51M · $1.29B | $5.26M · $2.13B | $8.46M · $3.27B | $9.66M · $5.85B |
| tower · early · roi (Auto Merge off) | $695.35K · $478.37M | $7.39M · $5.43B | $6.26M · $4.89B | $6.26M · $5.03B | $8.69M · $6.87B |
| tower · early · AM min 1 | $37.26M · $17.24B | $37.69M · $15.96B | $48.19M · $16.11B | $36.26M · $11.95B | $20.7M · $8.4B |
| tower · early · AM min 10 | $13.56M · $4.91B | $20.68M · $8.64B | $18.98M · $8.51B | $26.1M · $9.41B | $18.44M · $7.85B |
| tower · early · AM min 20 | $1.35M · $374.39M | $2.28M · $912.9M | $10.24M · $2.86B | $12.26M · $5.14B | $14.13M · $5.94B |
| tower · early · AM min 30 | $91.03K · $17.13M | $416.02K · $67.73M | $863.95K · $239.09M | $6.69M · $1.42B | $9.62M · $3.24B |
| tower · early · AM min 10, max T6 | $5.5M · $2.79B | $6.35M · $3.53B | $6.99M · $3.76B | $9.2M · $4.24B | $9.9M · $3.86B |
| tower · early · AM min 10, reserve 60 s | $3.72K · $2.24M | $8.2K · $5.04M | $4.22K · $2.77M | $4.62K · $3.13M | $9.29K · $3.66M |

### Income ($/s, no abilities) and run earnings at 60.0m

| chamber · variant | 25.0% | 22.5% | 20.0% | 17.5% | 15.0% |
|---|---|---|---|---|---|
| box · fresh · balanced (Auto Merge off) | $502.55K · $227.47M | $1.91M · $915.26M | $2.01M · $1.6B | $2.55M · $2.18B | $4.28M · $3.27B |
| box · fresh · balls (Auto Merge off) | $7.11K · $4.39M | $9.6K · $6.09M | $12.44K · $6.98M | $16.12K · $7.04M | $13.16K · $5.39M |
| box · fresh · merge (Auto Merge off) | $39.54K · $20.57M | $31.8K · $16.15M | $34.64K · $13.82M | $24.56K · $10.17M | $7.23K · $3.21M |
| box · fresh · pads (Auto Merge off) | $16.14K · $12.56M | $29.56K · $22.29M | $64.48K · $50.63M | $148.85K · $117.07M | $208.19K · $235.11M |
| box · fresh · roi (Auto Merge off) | $7.38K · $8.98M | $7.38K · $9.17M | $7.32K · $9.32M | $1.23M · $1.55B | $152.14K · $193.9M |
| box · early · balanced (Auto Merge off) | $16.28M · $15.44B | $18.57M · $19.76B | $21.99M · $27.03B | $24.81M · $32.35B | $75.4M · $92.02B |
| box · early · balls (Auto Merge off) | $70.66K · $55.98M | $166.77K · $79.59M | $176.8K · $89.64M | $182.82K · $90.91M | $134.18K · $61.38M |
| box · early · merge (Auto Merge off) | $1.42M · $590.5M | $875.18K · $525.05M | $1.04M · $354.25M | $312.14K · $108.28M | $133.22K · $52.58M |
| box · early · pads (Auto Merge off) | $316.32K · $256.82M | $824.12K · $657.64M | $1.06M · $1.11B | $1.28M · $1.73B | $4.89M · $4.58B |
| box · early · roi (Auto Merge off) | $21.55K · $45.84M | $21.55K · $46.01M | $21.55K · $46.26M | $21.55K · $46.53M | $21.55K · $46.92M |
| box · early · AM min 1 | $14.07M · $17.02B | $17.02M · $18.38B | $22.18M · $27.73B | $24.81M · $32.01B | $88.88M · $108.15B |
| box · early · AM min 10 | $7.11M · $4.4B | $11.12M · $9.51B | $14.44M · $15.83B | $22.02M · $26.38B | $75.42M · $38.78B |
| box · early · AM min 20 | $1.22M · $1.04B | $4.58M · $1.81B | $7.1M · $6.89B | $12.14M · $11.08B | $17.34M · $22.33B |
| box · early · AM min 30 | $87.52K · $55.82M | $602.4K · $379.99M | $1.21M · $807.87M | $6.47M · $4.25B | $14.55M · $13.55B |
| box · early · AM min 10, max T6 | $2.04M · $2.09B | $3.29M · $3.64B | $3.81M · $5.41B | $6.19M · $7.82B | $7.57M · $9.86B |
| box · early · AM min 10, reserve 60 s | $58.83K · $42.84M | $48.67K · $26.45M | $46.92K · $19.29M | $47.1K · $22.1M | $64.29K · $39.56M |
| funnel · fresh · balanced (Auto Merge off) | $8.32M · $7.89B | $9.49M · $10.56B | $11.64M · $13.71B | $12.16M · $16.23B | $58.01M · $43.73B |
| funnel · fresh · balls (Auto Merge off) | $56.07K · $40.81M | $81.37K · $49.49M | $107.33K · $62.47M | $126.38K · $62.45M | $87.16K · $41.05M |
| funnel · fresh · merge (Auto Merge off) | $1.47M · $553.03M | $1.07M · $371.76M | $656.67K · $215.03M | $153.97K · $64.21M | $94.32K · $38.19M |
| funnel · fresh · pads (Auto Merge off) | $155.85K · $140.72M | $434.77K · $319.87M | $665.39K · $564M | $1.06M · $1.1B | $2.87M · $2.48B |
| funnel · fresh · roi (Auto Merge off) | $1.12M · $1.75B | $1.17M · $2.23B | $1.14M · $2.17B | $1.58M · $2.74B | $1.59M · $2.85B |
| funnel · early · balanced (Auto Merge off) | $29.5M · $53.28B | $34.4M · $62.99B | $35.85M · $72.75B | $44.16M · $75.52B | $302.04M · $434.28B |
| funnel · early · balls (Auto Merge off) | $868.61K · $490.83M | $850.94K · $506.77M | $1.01M · $576.08M | $668.55K · $475.3M | $646.28K · $304.81M |
| funnel · early · merge (Auto Merge off) | $9.36M · $5.89B | $7.3M · $3.58B | $4.99M · $1.73B | $2.45M · $876.77M | $1.42M · $475.69M |
| funnel · early · pads (Auto Merge off) | $4.17M · $5.13B | $6.23M · $6.92B | $7.85M · $8.69B | $12.93M · $15.77B | $18.75M · $20.6B |
| funnel · early · roi (Auto Merge off) | $150.15K · $251.37M | $151.61K · $257.43M | $157.8K · $279.91M | $164.08K · $286.71M | $192.9K · $382.03M |
| funnel · early · AM min 1 | $29.5M · $51.39B | $34.1M · $57.89B | $35.54M · $62.31B | $33.71M · $60.75B | $307.67M · $292.74B |
| funnel · early · AM min 10 | $25.48M · $33.62B | $26.7M · $41.7B | $31.11M · $48.94B | $32.31M · $54.45B | $138.34M · $114.43B |
| funnel · early · AM min 20 | $2.13M · $2.9B | $14.95M · $12.26B | $19.92M · $22.05B | $23.87M · $33.37B | $25.77M · $38.52B |
| funnel · early · AM min 30 | $1.2M · $913.34M | $1.7M · $1.83B | $7.75M · $4.54B | $14.33M · $16.1B | $21.7M · $27.87B |
| funnel · early · AM min 10, max T6 | $8.25M · $10.85B | $9.34M · $13.18B | $10.25M · $14.4B | $15.45M · $20.89B | $21.61M · $23.45B |
| funnel · early · AM min 10, reserve 60 s | $87.64K · $62.58M | $74.5K · $63.22M | $74.11K · $54.8M | $82.6K · $57.45M | $459.59K · $225.07M |
| tower · fresh · balanced (Auto Merge off) | $22.62M · $23.06B | $20.67M · $25.65B | $27.8M · $36.77B | $26.97M · $38.82B | $138.54M · $138.08B |
| tower · fresh · balls (Auto Merge off) | $73.99K · $38.11M | $104.13K · $47.75M | $128.44K · $49.94M | $109.34K · $44.52M | $68.47K · $30.58M |
| tower · fresh · merge (Auto Merge off) | $1.39M · $306.94M | $579.19K · $173.86M | $320.41K · $101.59M | $115K · $43.13M | $32.18K · $13.92M |
| tower · fresh · pads (Auto Merge off) | $576.07K · $371.39M | $1.08M · $836.28M | $2.88M · $2.01B | $1.83M · $2.19B | $4.93M · $5.86B |
| tower · fresh · roi (Auto Merge off) | $2.88M · $4.24B | $2.88M · $4.39B | $3.19M · $4.58B | $3.19M · $4.64B | $4.29M · $6.42B |
| tower · early · balanced (Auto Merge off) | $54.69M · $107.23B | $88.04M · $132.63B | $88.05M · $148.67B | $512.4M · $291.97B | $729.21M · $1.13T |
| tower · early · balls (Auto Merge off) | $2.8M · $909.01M | $1.54M · $822.36M | $1.55M · $705.98M | $1.04M · $534.54M | $737.45K · $277.99M |
| tower · early · merge (Auto Merge off) | $17.21M · $7.38B | $12.46M · $4.43B | $6.19M · $1.73B | $2.49M · $826.17M | $585.07K · $211.13M |
| tower · early · pads (Auto Merge off) | $12.5M · $13.14B | $15.57M · $17.7B | $43.3M · $28.65B | $48.55M · $52.83B | $75.83M · $90.82B |
| tower · early · roi (Auto Merge off) | $5.12M · $4.63B | $11.52M · $23.85B | $10.45M · $21.06B | $10.45M · $21.29B | $12.31M · $27.22B |
| tower · early · AM min 1 | $54.69M · $101.55B | $73.93M · $114.47B | $77.05M · $116.1B | $357.76M · $215.71B | $609.25M · $644.98B |
| tower · early · AM min 10 | $39.06M · $61.87B | $40.96M · $72.89B | $46.14M · $80.92B | $48.17M · $87.31B | $292.58M · $268.89B |
| tower · early · AM min 20 | $4.01M · $5.48B | $29.84M · $31.52B | $33.22M · $45.68B | $38.77M · $58.89B | $61.88M · $67.27B |
| tower · early · AM min 30 | $2.28M · $1.99B | $2.72M · $3.25B | $18.3M · $11.61B | $27.01M · $32.61B | $33.51M · $46.94B |
| tower · early · AM min 10, max T6 | $15.32M · $20.46B | $18.37M · $24.63B | $24.34M · $29.25B | $27.07M · $38.13B | $33.76M · $43.11B |
| tower · early · AM min 10, reserve 60 s | $101.37K · $46.78M | $110.89K · $94.69M | $91.35K · $48.32M | $110.12K · $63.14M | $617.86K · $244.14M |

### Income ($/s, no abilities) and run earnings at 2.0h

| chamber · variant | 25.0% | 22.5% | 20.0% | 17.5% | 15.0% |
|---|---|---|---|---|---|
| box · fresh · balanced (Auto Merge off) | $8.3M · $14.9B | $8.53M · $19.07B | $11.22M · $26.66B | $11.81M · $31.32B | $41.95M · $97.72B |
| box · fresh · balls (Auto Merge off) | $74K · $114.1M | $121.06K · $196.64M | $189.65K · $307.5M | $313.4K · $438.73M | $401.39K · $537.15M |
| box · fresh · merge (Auto Merge off) | $1.96M · $3.7B | $3.9M · $4.29B | $2.86M · $4.11B | $3.15M · $4.18B | $2.64M · $2.9B |
| box · fresh · pads (Auto Merge off) | $82.68K · $198.81M | $212.87K · $369.43M | $522.26K · $970.4M | $646.5K · $1.67B | $1.27M · $3.16B |
| box · fresh · roi (Auto Merge off) | $10.99K · $42.91M | $10.99K · $43.2M | $10.89K · $43.05M | $3.14M · $9.29B | $200.77K · $848.18M |
| box · early · balanced (Auto Merge off) | $23.75M · $88.35B | $25.59M · $104.26B | $31.89M · $120.56B | $108.13M · $169.69B | $227.17M · $719.38B |
| box · early · balls (Auto Merge off) | $922.63K · $1.98B | $1.2M · $2.61B | $2.04M · $3.76B | $2.82M · $3.82B | $4.96M · $7.31B |
| box · early · merge (Auto Merge off) | $20.98M · $41.08B | $22.64M · $39.68B | $24.56M · $41.23B | $22.13M · $30.55B | $81.47M · $73.11B |
| box · early · pads (Auto Merge off) | $1.5M · $3.61B | $4.6M · $7.78B | $5.87M · $9.96B | $13.19M · $25.96B | $37.8M · $74.07B |
| box · early · roi (Auto Merge off) | $49.76K · $145.84M | $49.76K · $146.24M | $49.76K · $146.8M | $49.76K · $147.43M | $49.76K · $148.32M |
| box · early · AM min 1 | $25.67M · $91.11B | $25.59M · $102.97B | $31.9M · $121.81B | $208.5M · $316.57B | $227.19M · $779.92B |
| box · early · AM min 10 | $19.59M · $61.41B | $20.54M · $75.04B | $25.08M · $94.94B | $28.31M · $113.74B | $225.86M · $572.9B |
| box · early · AM min 20 | $4.72M · $9.04B | $18.04M · $48.06B | $18.96M · $64.25B | $22.21M · $82.11B | $109.89M · $189.91B |
| box · early · AM min 30 | $1.68M · $3.75B | $2M · $5.71B | $15.85M · $31.71B | $20.34M · $55.91B | $21.63M · $84.71B |
| box · early · AM min 10, max T6 | $7.28M · $19.19B | $9.29M · $26.04B | $12.61M · $36.22B | $14.07M · $49.12B | $17.56M · $63.13B |
| box · early · AM min 10, reserve 60 s | $7.94M · $6.94B | $5.75M · $3.1B | $1.98M · $1.81B | $3.82M · $1.82B | $5.9M · $7.47B |
| funnel · fresh · balanced (Auto Merge off) | $15.05M · $55B | $17.55M · $64.56B | $18.29M · $73.33B | $22.53M · $75.79B | $146.71M · $417.26B |
| funnel · fresh · balls (Auto Merge off) | $771.72K · $1.37B | $910.66K · $1.58B | $1M · $2.23B | $1.3M · $2.56B | $2.91M · $3.82B |
| funnel · fresh · merge (Auto Merge off) | $12.93M · $26.99B | $15.26M · $23.94B | $14.4M · $24.9B | $12.29M · $19.36B | $59.31M · $49.9B |
| funnel · fresh · pads (Auto Merge off) | $970.6K · $2.38B | $2.28M · $4.25B | $1.31M · $4.48B | $2.48M · $6.84B | $9.59M · $22.49B |
| funnel · fresh · roi (Auto Merge off) | $2.31M · $7.72B | $2.49M · $9.14B | $2.3M · $8.46B | $3.09M · $11.39B | $3.12M · $11.72B |
| funnel · early · balanced (Auto Merge off) | $57.21M · $183.35B | $81.6M · $263.38B | $82.11M · $271.1B | $341.3M · $854.83B | $403.2M · $1.79T |
| funnel · early · balls (Auto Merge off) | $10.48M · $18.55B | $9.86M · $18.8B | $15.38M · $25.31B | $16.71M · $31.31B | $40.05M · $36.49B |
| funnel · early · merge (Auto Merge off) | $30.22M · $95.1B | $40.61M · $100.54B | $37.02M · $92.46B | $123.39M · $115.33B | $246.21M · $310.81B |
| funnel · early · pads (Auto Merge off) | $13.29M · $41.3B | $13.84M · $48.16B | $31.67M · $89.03B | $35.82M · $107.41B | $64.92M · $202.64B |
| funnel · early · roi (Auto Merge off) | $167.71K · $831M | $169.34K · $843.62M | $193.87K · $895.88M | $195.66K · $910.59M | $250.02K · $1.14B |
| funnel · early · AM min 1 | $53.31M · $179.71B | $78.92M · $252.02B | $77.88M · $247.4B | $350.12M · $1.01T | $390.85M · $1.59T |
| funnel · early · AM min 10 | $39.92M · $139.29B | $51.12M · $162.38B | $60.18M · $190.47B | $67.43M · $203.92B | $339.72M · $1.11T |
| funnel · early · AM min 20 | $19.85M · $35.29B | $23.6M · $85.72B | $29.75M · $105.86B | $32.05M · $131.51B | $220.22M · $464.22B |
| funnel · early · AM min 30 | $3.24M · $8.15B | $4.12M · $11.24B | $19.57M · $62.85B | $25M · $91.04B | $28.49M · $114.57B |
| funnel · early · AM min 10, max T6 | $13.23M · $52.59B | $13.89M · $58.25B | $18.17M · $75.13B | $19.56M · $88.46B | $27.14M · $109.23B |
| funnel · early · AM min 10, reserve 60 s | $15.29M · $12.88B | $13.66M · $10.44B | $7.66M · $6.74B | $6.77M · $5.9B | $11.8M · $18.17B |
| tower · fresh · balanced (Auto Merge off) | $26.82M · $111.93B | $40.38M · $139.78B | $46.37M · $150.82B | $285.18M · $325.38B | $372.05M · $1.15T |
| tower · fresh · balls (Auto Merge off) | $1.27M · $2.03B | $3.33M · $5.21B | $3.47M · $5.87B | $4.58M · $7.38B | $4.99M · $8.12B |
| tower · fresh · merge (Auto Merge off) | $24.59M · $52.75B | $28.42M · $52.71B | $24.89M · $47.93B | $25.14M · $37.89B | $109.13M · $87.44B |
| tower · fresh · pads (Auto Merge off) | $5.35M · $8.95B | $7.28M · $16.1B | $12.31M · $23.45B | $13.64M · $31.03B | $18.19M · $52.42B |
| tower · fresh · roi (Auto Merge off) | $5.33M · $20.27B | $5.33M · $20.55B | $5.33M · $20.88B | $5.33M · $20.98B | $6.28M · $26.97B |
| tower · early · balanced (Auto Merge off) | $168.66M · $547.11B | $187.86M · $637.28B | $178.32M · $668.88B | $743.12M · $2.73T | $736.75M · $3.84T |
| tower · early · balls (Auto Merge off) | $39.47M · $55.48B | $19.59M · $38.56B | $47.03M · $80.13B | $49.11M · $86.01B | $75.17M · $81.56B |
| tower · early · merge (Auto Merge off) | $92.8M · $191.93B | $87.97M · $198.55B | $68.2M · $172.45B | $549.42M · $454.99B | $585.85M · $565.72B |
| tower · early · pads (Auto Merge off) | $52.85M · $150.47B | $59.15M · $142.71B | $98.07M · $237.39B | $123.66M · $303.27B | $458.42M · $851.62B |
| tower · early · roi (Auto Merge off) | $8.31M · $32.1B | $14.5M · $70.85B | $12.73M · $62.63B | $12.73M · $62.92B | $15.36M · $78.19B |
| tower · early · AM min 1 | $168.66M · $544.2B | $156.92M · $598.96B | $163.47M · $600.64B | $743.12M · $2.59T | $770.6M · $3.29T |
| tower · early · AM min 10 | $90.32M · $265.5B | $116.33M · $332.22B | $119.88M · $357.25B | $127.92M · $380.28B | $633.1M · $2.13T |
| tower · early · AM min 20 | $37.21M · $93.25B | $47.89M · $165.53B | $64.48M · $208.74B | $82.29M · $243.83B | $467.27M · $1.15T |
| tower · early · AM min 30 | $6.02M · $16.53B | $26.05M · $36.45B | $34.86M · $110.94B | $47.68M · $162.08B | $51.57M · $191.02B |
| tower · early · AM min 10, max T6 | $23.3M · $90.25B | $30.53M · $106.41B | $32.29M · $129.33B | $35.9M · $148.58B | $52.54M · $189.2B |
| tower · early · AM min 10, reserve 60 s | $23.37M · $15.06B | $23.85M · $21.02B | $10.48M · $7.4B | $14.29M · $11.5B | $20.39M · $29.98B |

### Spending over the run: balls · merges (cash)

| chamber · variant | 25.0% | 22.5% | 20.0% | 17.5% | 15.0% |
|---|---|---|---|---|---|
| box · fresh · balanced (Auto Merge off) | $4.42B · $16M | $6.99B · $16.02M | $10.3B · $17.35M | $12.34B · $17.56M | $64.15B · $222.49M |
| box · fresh · balls (Auto Merge off) | $50.98M · $131.26K | $98.54M · $304.8K | $186.64M · $528.05K | $219.04M · $559.29K | $275.41M · $738.9K |
| box · fresh · merge (Auto Merge off) | $1.81B · $15.99M | $2.07B · $16.01M | $2.4B · $17.32M | $2.46B · $17.36M | $1.95B · $17.59M |
| box · fresh · pads (Auto Merge off) | $99.57M · $142.8K | $120.71M · $234.07K | $387.02M · $534.15K | $935.11M · $703.8K | $1.69B · $1.91M |
| box · fresh · roi (Auto Merge off) | $6.75K · $81.5K | $4.7K · $81.5K | $2.72K · $81.43K | $37.16M · $15.88M | $47.46K · $1.14M |
| box · early · balanced (Auto Merge off) | $41.18B · $16.02M | $53.19B · $17.35M | $53.17B · $17.52M | $72.76B · $222.08M | $343.21B · $224.38M |
| box · early · balls (Auto Merge off) | $927.3M · $409.15K | $1.38B · $530.43K | $2B · $1.52M | $2.46B · $2.75M | $5.18B · $4.19M |
| box · early · merge (Auto Merge off) | $21.08B · $16.02M | $19.28B · $17.32M | $21.37B · $17.36M | $17.04B · $17.57M | $48.51B · $222.45M |
| box · early · pads (Auto Merge off) | $1.45B · $411.95K | $3.1B · $2.55M | $3.45B · $2.6M | $10.51B · $4.08M | $42.18B · $33.99M |
| box · early · roi (Auto Merge off) | $6.75K · $81.5K | $4.7K · $81.5K | $3.27K · $81.5K | $2.29K · $81.5K | $1.6K · $81.5K |
| box · early · AM min 1 | $41.18B · $16.02M | $53.19B · $17.35M | $63.8B · $17.52M | $85.49B · $222.1M | $394.69B · $224.43M |
| box · early · AM min 10 | $26.36B · $16M | $43.42B · $16.15M | $53.17B · $17.36M | $61.92B · $17.6M | $259.52B · $222.59M |
| box · early · AM min 20 | $2.83B · $2.41M | $23.62B · $15.99M | $36.92B · $16.15M | $52.7B · $17.51M | $84.84B · $222.12M |
| box · early · AM min 30 | $1.81B · $1.24M | $2.53B · $1.25M | $12.36B · $15.89M | $32.49B · $17.32M | $48.51B · $17.57M |
| box · early · AM min 10, max T6 | $6.91B · $2.44M | $8.56B · $2.57M | $14.84B · $3.88M | $23.53B · $4.1M | $36.68B · $5.75M |
| box · early · AM min 10, reserve 60 s | $2.83B · $15.87M | $1.13B · $15.86M | $802.53M · $2.41M | $935.11M · $15.85M | $3.92B · $16M |
| funnel · fresh · balanced (Auto Merge off) | $26.36B · $16.02M | $28.94B · $17.32M | $36.92B · $17.51M | $44.85B · $19.05M | $148.38B · $222.63M |
| funnel · fresh · balls (Auto Merge off) | $741.84M · $408.38K | $918.57M · $528.05K | $1.16B · $557.29K | $1.29B · $722.97K | $2.58B · $4.13M |
| funnel · fresh · merge (Auto Merge off) | $10.8B · $16.01M | $10.49B · $17.31M | $10.3B · $17.35M | $8.94B · $17.53M | $31.89B · $222.43M |
| funnel · fresh · pads (Auto Merge off) | $927.3M · $409.15K | $2.07B · $2.55M | $2.4B · $578.62K | $3.4B · $1.7M | $10.43B · $5.63M |
| funnel · fresh · roi (Auto Merge off) | $98.58K · $1.13M | $182.53K · $1.14M | $182.83K · $1.14M | $181.46K · $1.24M | $109.83K · $1.24M |
| funnel · early · balanced (Auto Merge off) | $51.48B · $16.02M | $79.82B · $17.35M | $76.56B · $17.53M | $428.85B · $222.23M | $1.05T · $224.68M |
| funnel · early · balls (Auto Merge off) | $6.91B · $2.54M | $8.56B · $2.57M | $12.36B · $3.88M | $14.5B · $4.09M | $24.12B · $33.93M |
| funnel · early · merge (Auto Merge off) | $51.48B · $16.02M | $53.19B · $17.35M | $53.17B · $17.52M | $85.49B · $222.1M | $170.64B · $222.68M |
| funnel · early · pads (Auto Merge off) | $16.87B · $2.55M | $23.62B · $2.6M | $53.17B · $17.37M | $61.92B · $17.61M | $129.03B · $34.28M |
| funnel · early · roi (Auto Merge off) | $8.44K · $80.81K | $7.07K · $80.86K | $6.83K · $81.43K | $5.18K · $81.5K | $5.79K · $88.14K |
| funnel · early · AM min 1 | $51.48B · $16.02M | $79.82B · $17.35M | $76.56B · $17.53M | $503.89B · $222.23M | $1.05T · $224.68M |
| funnel · early · AM min 10 | $51.48B · $16.01M | $65.16B · $17.32M | $63.8B · $17.37M | $72.76B · $17.61M | $521.98B · $222.77M |
| funnel · early · AM min 20 | $13.49B · $15.86M | $43.42B · $16M | $53.17B · $17.32M | $72.76B · $17.52M | $196.23B · $222.21M |
| funnel · early · AM min 30 | $2.83B · $1.24M | $3.1B · $1.26M | $36.92B · $16M | $52.7B · $17.33M | $64.15B · $17.59M |
| funnel · early · AM min 10, max T6 | $26.36B · $2.55M | $28.94B · $2.6M | $44.3B · $3.92M | $52.7B · $4.15M | $64.15B · $5.96M |
| funnel · early · AM min 10, reserve 60 s | $3.54B · $15.86M | $3.1B · $15.86M | $3.45B · $15.86M | $2.89B · $15.86M | $7.88B · $16M |
| tower · fresh · balanced (Auto Merge off) | $51.48B · $16.02M | $65.16B · $17.35M | $63.8B · $17.53M | $85.49B · $222.1M | $521.98B · $224.5M |
| tower · fresh · balls (Auto Merge off) | $927.3M · $409.15K | $3.1B · $2.55M | $3.45B · $2.6M | $4.69B · $3.92M | $5.18B · $4.19M |
| tower · fresh · merge (Auto Merge off) | $26.36B · $16.02M | $28.94B · $17.32M | $25.64B · $17.36M | $20.03B · $17.57M | $55.78B · $222.49M |
| tower · fresh · pads (Auto Merge off) | $2.83B · $2.43M | $5.71B · $2.57M | $8.59B · $3.88M | $12.34B · $4.08M | $27.73B · $5.73M |
| tower · fresh · roi (Auto Merge off) | $1.15M · $1.14M | $503.57K · $1.14M | $219.41K · $1.14M | $95.18K · $1.14M | $126.32K · $1.24M |
| tower · early · balanced (Auto Merge off) | $196.36B · $17.32M | $269.73B · $17.51M | $274.32B · $17.59M | $1.56T · $222.52M | $2.43T · $224.95M |
| tower · early · balls (Auto Merge off) | $26.36B · $16M | $15.74B · $2.58M | $44.3B · $17.36M | $52.7B · $17.6M | $55.78B · $34.02M |
| tower · early · merge (Auto Merge off) | $80.43B · $17.31M | $97.78B · $17.35M | $91.87B · $17.53M | $224.98B · $222.18M | $298.45B · $224.38M |
| tower · early · pads (Auto Merge off) | $64.34B · $16.02M | $65.16B · $17.32M | $76.56B · $17.39M | $85.49B · $17.63M | $453.9B · $222.77M |
| tower · early · roi (Auto Merge off) | $16.87B · $15.87M | $35.97K · $1.13M | $219.41K · $1.14M | $95.18K · $1.14M | $126.32K · $1.24M |
| tower · early · AM min 1 | $196.36B · $17.32M | $220.18B · $17.36M | $228.6B · $17.57M | $1.56T · $222.52M | $1.84T · $224.86M |
| tower · early · AM min 10 | $64.34B · $16.02M | $79.82B · $17.32M | $91.87B · $17.39M | $118.03B · $17.77M | $1.21T · $224.49M |
| tower · early · AM min 20 | $41.18B · $15.88M | $65.16B · $16.01M | $76.56B · $17.32M | $85.49B · $17.53M | $521.98B · $222.48M |
| tower · early · AM min 30 | $5.53B · $1.25M | $15.74B · $15.86M | $53.17B · $16.01M | $72.76B · $17.35M | $84.84B · $17.61M |
| tower · early · AM min 10, max T6 | $41.18B · $2.57M | $53.19B · $3.87M | $63.8B · $3.93M | $72.76B · $4.17M | $84.84B · $6.01M |
| tower · early · AM min 10, reserve 60 s | $3.54B · $15.86M | $6.99B · $15.86M | $3.45B · $15.86M | $3.99B · $15.86M | $11.99B · $16.01M |

### Highest tier at the end · balls at the end

| chamber · variant | 25.0% | 22.5% | 20.0% | 17.5% | 15.0% |
|---|---|---|---|---|---|
| box · fresh · balanced (Auto Merge off) | T7 · 3 | T7 · 5 | T7 · 4 | T7 · 4 | T8 · 4 |
| box · fresh · balls (Auto Merge off) | T5 · 9 | T5 · 9 | T5 · 9 | T5 · 9 | T5 · 9 |
| box · fresh · merge (Auto Merge off) | T7 · 2 | T7 · 3 | T7 · 3 | T7 · 5 | T7 · 5 |
| box · fresh · pads (Auto Merge off) | T5 · 9 | T5 · 9 | T5 · 9 | T5 · 9 | T6 · 9 |
| box · fresh · roi (Auto Merge off) | T5 · 5 | T5 · 5 | T5 · 5 | T7 · 10 | T6 · 10 |
| box · early · balanced (Auto Merge off) | T7 · 5 | T7 · 3 | T7 · 5 | T8 · 3 | T8 · 3 |
| box · early · balls (Auto Merge off) | T5 · 9 | T5 · 9 | T6 · 9 | T6 · 9 | T6 · 9 |
| box · early · merge (Auto Merge off) | T7 · 5 | T7 · 4 | T7 · 5 | T7 · 5 | T8 · 4 |
| box · early · pads (Auto Merge off) | T5 · 9 | T6 · 9 | T6 · 9 | T6 · 9 | T7 · 9 |
| box · early · roi (Auto Merge off) | T5 · 5 | T5 · 5 | T5 · 5 | T5 · 5 | T5 · 5 |
| box · early · AM min 1 | T7 · 5 | T7 · 3 | T7 · 5 | T8 · 2 | T8 · 3 |
| box · early · AM min 10 | T7 · 10 | T7 · 10 | T7 · 10 | T7 · 10 | T8 · 10 |
| box · early · AM min 20 | T6 · 20 | T7 · 20 | T7 · 20 | T7 · 20 | T8 · 20 |
| box · early · AM min 30 | T6 · 30 | T6 · 30 | T7 · 30 | T7 · 30 | T7 · 30 |
| box · early · AM min 10, max T6 | T6 · 10 | T6 · 10 | T6 · 10 | T6 · 10 | T6 · 10 |
| box · early · AM min 10, reserve 60 s | T7 · 10 | T7 · 20 | T6 · 30 | T7 · 41 | T7 · 47 |
| funnel · fresh · balanced (Auto Merge off) | T7 · 4 | T7 · 4 | T7 · 4 | T7 · 3 | T8 · 5 |
| funnel · fresh · balls (Auto Merge off) | T5 · 9 | T5 · 9 | T5 · 9 | T5 · 9 | T6 · 9 |
| funnel · fresh · merge (Auto Merge off) | T7 · 3 | T7 · 2 | T7 · 4 | T7 · 5 | T8 · 2 |
| funnel · fresh · pads (Auto Merge off) | T5 · 9 | T6 · 9 | T5 · 9 | T6 · 9 | T6 · 9 |
| funnel · fresh · roi (Auto Merge off) | T6 · 2 | T6 · 3 | T6 · 4 | T6 · 4 | T6 · 4 |
| funnel · early · balanced (Auto Merge off) | T7 · 6 | T7 · 4 | T7 · 5 | T8 · 4 | T8 · 4 |
| funnel · early · balls (Auto Merge off) | T6 · 9 | T6 · 9 | T6 · 9 | T6 · 9 | T7 · 9 |
| funnel · early · merge (Auto Merge off) | T7 · 6 | T7 · 3 | T7 · 5 | T8 · 2 | T8 · 4 |
| funnel · early · pads (Auto Merge off) | T6 · 9 | T6 · 9 | T7 · 9 | T7 · 9 | T7 · 9 |
| funnel · early · roi (Auto Merge off) | T5 · 10 | T5 · 10 | T5 · 10 | T5 · 10 | T5 · 10 |
| funnel · early · AM min 1 | T7 · 6 | T7 · 4 | T7 · 5 | T8 · 5 | T8 · 4 |
| funnel · early · AM min 10 | T7 · 10 | T7 · 10 | T7 · 10 | T7 · 10 | T8 · 10 |
| funnel · early · AM min 20 | T7 · 20 | T7 · 20 | T7 · 20 | T7 · 20 | T8 · 20 |
| funnel · early · AM min 30 | T6 · 30 | T6 · 30 | T7 · 30 | T7 · 30 | T7 · 30 |
| funnel · early · AM min 10, max T6 | T6 · 10 | T6 · 10 | T6 · 10 | T6 · 10 | T6 · 10 |
| funnel · early · AM min 10, reserve 60 s | T7 · 17 | T7 · 22 | T7 · 33 | T7 · 43 | T7 · 50 |
| tower · fresh · balanced (Auto Merge off) | T7 · 6 | T7 · 4 | T7 · 4 | T8 · 3 | T8 · 3 |
| tower · fresh · balls (Auto Merge off) | T5 · 9 | T6 · 9 | T6 · 9 | T6 · 9 | T6 · 9 |
| tower · fresh · merge (Auto Merge off) | T7 · 4 | T7 · 4 | T7 · 6 | T7 · 6 | T8 · 3 |
| tower · fresh · pads (Auto Merge off) | T6 · 9 | T6 · 9 | T6 · 9 | T6 · 9 | T6 · 9 |
| tower · fresh · roi (Auto Merge off) | T6 · 5 | T6 · 5 | T6 · 5 | T6 · 5 | T6 · 5 |
| tower · early · balanced (Auto Merge off) | T7 · 4 | T7 · 3 | T7 · 5 | T8 · 4 | T8 · 6 |
| tower · early · balls (Auto Merge off) | T7 · 9 | T6 · 9 | T7 · 9 | T7 · 9 | T7 · 9 |
| tower · early · merge (Auto Merge off) | T7 · 3 | T7 · 5 | T7 · 5 | T8 · 3 | T8 · 2 |
| tower · early · pads (Auto Merge off) | T7 · 9 | T7 · 9 | T7 · 9 | T7 · 9 | T8 · 9 |
| tower · early · roi (Auto Merge off) | T7 · 17 | T6 · 2 | T6 · 5 | T6 · 5 | T6 · 5 |
| tower · early · AM min 1 | T7 · 4 | T7 · 6 | T7 · 6 | T8 · 4 | T8 · 5 |
| tower · early · AM min 10 | T7 · 10 | T7 · 10 | T7 · 10 | T7 · 10 | T8 · 10 |
| tower · early · AM min 20 | T7 · 20 | T7 · 20 | T7 · 20 | T7 · 20 | T8 · 20 |
| tower · early · AM min 30 | T6 · 30 | T7 · 30 | T7 · 30 | T7 · 30 | T7 · 30 |
| tower · early · AM min 10, max T6 | T6 · 10 | T6 · 10 | T6 · 10 | T6 · 10 | T6 · 10 |
| tower · early · AM min 10, reserve 60 s | T7 · 18 | T7 · 27 | T7 · 36 | T7 · 46 | T7 · 52 |

## Summary (mean of The Box, Funnel and Tower)

| variant | metric | 25.0% | 22.5% | 20.0% | 17.5% | 15.0% |
|---|---|---|---|---|---|---|
| fresh · balanced (Auto Merge off) | avg balls | 4.2 | 4.4 | 4.5 | 5.1 | 4.8 |
| | income at 2.0h vs 25 % | ×1.00 | ×1.22 | ×1.42 | ×2.83 | ×8.81 |
| | first Rebirth eligibility | 24.3m | 23.6m | 22.3m | 21.8m | 20.3m |
| fresh · balls (Auto Merge off) | avg balls | 9.0 | 9.0 | 9.1 | 9.3 | 9.7 |
| | income at 2.0h vs 25 % | ×1.00 | ×1.72 | ×2.08 | ×2.95 | ×4.31 |
| | first Rebirth eligibility | 48.7m | 47.4m | 47.8m | 48.7m | 51.3m |
| fresh · merge (Auto Merge off) | avg balls | 4.2 | 4.4 | 4.7 | 5.1 | 5.6 |
| | income at 2.0h vs 25 % | ×1.00 | ×1.39 | ×1.18 | ×1.16 | ×3.01 |
| | first Rebirth eligibility | 43.5m | 45.5m | 46.6m | 50.0m | 55.1m |
| fresh · pads (Auto Merge off) | avg balls | 8.9 | 8.9 | 8.9 | 9.0 | 9.0 |
| | income at 2.0h vs 25 % | ×1.00 | ×2.02 | ×2.70 | ×3.71 | ×8.01 |
| | first Rebirth eligibility | 34.1m | 30.2m | 27.0m | 23.9m | 21.3m |
| fresh · roi (Auto Merge off) | avg balls | 4.4 | 4.7 | 5.0 | 6.5 | 6.6 |
| | income at 2.0h vs 25 % | ×1.00 | ×1.03 | ×1.00 | ×7.26 | ×3.08 |
| | first Rebirth eligibility | 27.8m | 26.6m | 25.8m | 16.4m | 15.9m |
| early · balanced (Auto Merge off) | avg balls | 4.4 | 4.3 | 4.7 | 4.4 | 4.4 |
| | income at 2.0h vs 25 % | ×1.00 | ×1.20 | ×1.27 | ×4.93 | ×6.65 |
| | first Rebirth eligibility | 12.2m | 11.4m | 10.9m | 10.5m | 9.8m |
| early · balls (Auto Merge off) | avg balls | 9.0 | 9.0 | 9.1 | 9.2 | 9.5 |
| | income at 2.0h vs 25 % | ×1.00 | ×0.85 | ×1.57 | ×1.82 | ×3.40 |
| | first Rebirth eligibility | 32.3m | 32.8m | 34.3m | 35.7m | 38.8m |
| early · merge (Auto Merge off) | avg balls | 4.2 | 4.2 | 4.6 | 4.9 | 5.1 |
| | income at 2.0h vs 25 % | ×1.00 | ×1.11 | ×1.02 | ×2.94 | ×5.85 |
| | first Rebirth eligibility | 31.6m | 33.2m | 35.1m | 37.6m | 40.2m |
| early · pads (Auto Merge off) | avg balls | 9.0 | 9.0 | 9.0 | 9.0 | 9.0 |
| | income at 2.0h vs 25 % | ×1.00 | ×1.53 | ×2.59 | ×3.81 | ×10.22 |
| | first Rebirth eligibility | 16.7m | 15.1m | 13.6m | 12.2m | 10.8m |
| early · roi (Auto Merge off) | avg balls | 10.1 | 5.7 | 6.7 | 6.7 | 6.8 |
| | income at 2.0h vs 25 % | ×1.00 | ×1.21 | ×1.21 | ×1.21 | ×1.40 |
| | first Rebirth eligibility | 14.6m | 13.2m | 12.9m | 12.6m | 12.0m |
| early · AM min 1 | avg balls | 4.7 | 4.9 | 5.9 | 6.7 | 8.9 |
| | income at 2.0h vs 25 % | ×1.00 | ×1.11 | ×1.21 | ×6.17 | ×6.67 |
| | first Rebirth eligibility | 11.6m | 11.6m | 10.8m | 10.7m | 10.1m |
| early · AM min 10 | avg balls | 10.2 | 10.5 | 10.9 | 11.7 | 13.7 |
| | income at 2.0h vs 25 % | ×1.00 | ×1.20 | ×1.37 | ×1.51 | ×8.83 |
| | first Rebirth eligibility | 14.8m | 12.9m | 11.8m | 11.3m | 10.6m |
| early · AM min 20 | avg balls | 19.9 | 20.0 | 20.2 | 20.7 | 21.9 |
| | income at 2.0h vs 25 % | ×1.00 | ×1.80 | ×2.18 | ×2.56 | ×14.80 |
| | first Rebirth eligibility | 21.9m | 18.9m | 16.3m | 14.5m | 12.8m |
| early · AM min 30 | avg balls | 28.9 | 29.2 | 29.4 | 29.8 | 30.6 |
| | income at 2.0h vs 25 % | ×1.00 | ×1.87 | ×6.92 | ×9.05 | ×9.91 |
| | first Rebirth eligibility | 33.0m | 27.4m | 23.4m | 19.2m | 16.1m |
| early · AM min 10, max T6 | avg balls | 10.2 | 10.4 | 10.8 | 11.6 | 13.3 |
| | income at 2.0h vs 25 % | ×1.00 | ×1.21 | ×1.49 | ×1.64 | ×2.23 |
| | first Rebirth eligibility | 14.8m | 12.9m | 11.8m | 11.3m | 10.6m |
| early · AM min 10, reserve 60 s | avg balls | 31.1 | 36.5 | 44.0 | 51.6 | 55.1 |
| | income at 2.0h vs 25 % | ×1.00 | ×0.87 | ×0.38 | ×0.51 | ×0.79 |
| | first Rebirth eligibility | 41.3m | 39.9m | 42.8m | 41.3m | 38.2m |

Wall time 5.7 min.
