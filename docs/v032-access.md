# Advanced ball-tier accessibility (v0.3.2)

Starting balls alone (no further purchases): n balls at Starting Tier s merge pairwise; the highest reachable tier is s + ⌊log2 n⌋, reached with 2^k − 1 merges (k = ⌊log2 n⌋). **MATHEMATICAL** for tier, merge counts and costs; time rows are **SIMULATED**.

| Starting Tier | balls | highest tier | merges | merge cost (no discount) | merge cost (50 % discount) | balls left | permanent Cores (Tier + Balls) |
|---|---|---|---|---|---|---|---|
| T5 Sapphire (rank 4) | 5 | T7 | 3 | $115 | $59 | 2 | 6.55K + 39 = 6.59K |
| T5 Sapphire (rank 4) | 10 | T8 | 7 | $697 | $352 | 3 | 6.55K + 897 = 7.45K |
| T5 Sapphire (rank 4) | 20 | T9 | 15 | $14.58K | $7.3K | 5 | 6.55K + 421.19K = 427.74K |
| T5 Sapphire (rank 4) | 32 | T10 | 31 | $5.59M | $2.79M | 1 | 6.55K + 1.47B = 1.47B |
| T5 Sapphire (rank 4) | 50 | T10 | 31 | $5.59M | $2.79M | 19 | 6.55K + 8.77Qa = 8.77Qa |
| T10 Obsidian (rank 9) | 5 | T12 | 3 | $115 | $59 | 2 | 6.83M + 39 = 6.83M |
| T10 Obsidian (rank 9) | 10 | T13 | 7 | $697 | $352 | 3 | 6.83M + 897 = 6.83M |
| T10 Obsidian (rank 9) | 20 | T14 | 15 | $14.58K | $7.3K | 5 | 6.83M + 421.19K = 7.25M |
| T10 Obsidian (rank 9) | 32 | T15 | 31 | $5.59M | $2.79M | 1 | 6.83M + 1.47B = 1.47B |
| T10 Obsidian (rank 9) | 50 | T15 | 31 | $5.59M | $2.79M | 19 | 6.83M + 8.77Qa = 8.77Qa |
| T13 Frost (rank 12) | 5 | T15 | 3 | $115 | $59 | 2 | 436.91M + 39 = 436.91M |
| T13 Frost (rank 12) | 10 | T16 | 7 | $697 | $352 | 3 | 436.91M + 897 = 436.91M |
| T13 Frost (rank 12) | 20 | T17 | 15 | $14.58K | $7.3K | 5 | 436.91M + 421.19K = 437.33M |
| T13 Frost (rank 12) | 32 | T18 | 31 | $5.59M | $2.79M | 1 | 436.91M + 1.47B = 1.9B |
| T13 Frost (rank 12) | 50 | T18 | 31 | $5.59M | $2.79M | 19 | 436.91M + 8.77Qa = 8.77Qa |
| T15 Electric (rank 14) | 5 | T17 | 3 | $115 | $59 | 2 | 6.99B + 39 = 6.99B |
| T15 Electric (rank 14) | 10 | T18 | 7 | $697 | $352 | 3 | 6.99B + 897 = 6.99B |
| T15 Electric (rank 14) | 20 | T19 | 15 | $14.58K | $7.3K | 5 | 6.99B + 421.19K = 6.99B |
| T15 Electric (rank 14) | 32 | T20 | 31 | $5.59M | $2.79M | 1 | 6.99B + 1.47B = 8.46B |
| T15 Electric (rank 14) | 50 | T20 | 31 | $5.59M | $2.79M | 19 | 6.99B + 8.77Qa = 8.77Qa |
| T18 Nebula (rank 17) | 5 | T20 | 3 | $115 | $59 | 2 | 447.39B + 39 = 447.39B |
| T18 Nebula (rank 17) | 10 | T21 | 7 | $697 | $352 | 3 | 447.39B + 897 = 447.39B |
| T18 Nebula (rank 17) | 20 | T22 | 15 | $14.58K | $7.3K | 5 | 447.39B + 421.19K = 447.39B |
| T18 Nebula (rank 17) | 32 | T23 | 31 | $5.59M | $2.79M | 1 | 447.39B + 1.47B = 448.86B |
| T18 Nebula (rank 17) | 50 | T23 | 31 | $5.59M | $2.79M | 19 | 447.39B + 8.77Qa = 8.77Qa |
| T20 Cosmic (rank 19) | 5 | T22 | 3 | $115 | $59 | 2 | 7.16T + 39 = 7.16T |
| T20 Cosmic (rank 19) | 10 | T23 | 7 | $697 | $352 | 3 | 7.16T + 897 = 7.16T |
| T20 Cosmic (rank 19) | 20 | T24 | 15 | $14.58K | $7.3K | 5 | 7.16T + 421.19K = 7.16T |
| T20 Cosmic (rank 19) | 32 | T25 | 31 | $5.59M | $2.79M | 1 | 7.16T + 1.47B = 7.16T |
| T20 Cosmic (rank 19) | 50 | T25 | 31 | $5.59M | $2.79M | 19 | 7.16T + 8.77Qa = 8.78Qa |
| T21 Antimatter (rank 20) | 5 | T23 | 3 | $115 | $59 | 2 | 28.63T + 39 = 28.63T |
| T21 Antimatter (rank 20) | 10 | T24 | 7 | $697 | $352 | 3 | 28.63T + 897 = 28.63T |
| T21 Antimatter (rank 20) | 20 | T25 | 15 | $14.58K | $7.3K | 5 | 28.63T + 421.19K = 28.63T |
| T21 Antimatter (rank 20) | 32 | T25 | 31 | $5.59M | $2.79M | 1 | 28.63T + 1.47B = 28.63T |
| T21 Antimatter (rank 20) | 50 | T25 | 31 | $5.59M | $2.79M | 19 | 28.63T + 8.77Qa = 8.8Qa |

Merging the starting balls all the way (n = 2^k balls → one ball of tier s + k) needs 2^k − 1 merges; the n-th merge costs ⌈25 × 1.45^(n−1)⌉:

| merges | cumulative merge cost | with 50 % Merge Discount |
|---|---|---|
| 1 | $25 | $13 |
| 3 | $115 | $59 |
| 7 | $697 | $352 |
| 15 | $14.58K | $7.3K |
| 31 | $5.59M | $2.79M |
| 49 | $4.48B | $2.24B |

## Cheapest permanent investment that reaches a target tier from the starting balls alone (MATHEMATICAL)

Minimise (Starting Tier cost + Starting Balls cost) over rank pairs with start tier s = rank + 1 and balls n = 1 + ballsRank ≤ 50 such that s + ⌊log2 n⌋ ≥ target.

| target tier | best Starting Tier rank | best Starting Balls rank | balls at start | start tier | merges needed | merge bill | permanent Cores | tier-only alternative (no extra balls beyond 2^k) |
|---|---|---|---|---|---|---|---|---|
| T10 Obsidian | 5 | 15 | 16 | T6 | 15 | $14.58K | 62.51K | rank 9 alone: 6.83M Cores |
| T15 Electric | 10 | 15 | 16 | T11 | 15 | $14.58K | 27.34M | rank 14 alone: 6.99B Cores |
| T20 Cosmic | 14 | 31 | 32 | T15 | 31 | $5.59M | 8.46B | rank 19 alone: 7.16T Cores |
| T25 Infinity | 19 | 31 | 32 | T20 | 31 | $5.59M | 7.16T | rank 24 alone: 28.63T Cores |

## Time to afford the merges (SIMULATED)

Starting machine = the real Rebirth loadout for the given permanent ranks (Starting Pads 5, Starting Pad Level 3, Starting Cash 10, free upgrades 5 are assumed bought; The Box), purchase strategy "merge-first" (always merge when affordable, else buy balls/pads/upgrades by priority). Passive Core bonus = 1 + 1 % × available Cores; shown for 0 and 1,000 available Cores. Time = active play until the target tier exists.

| Starting Tier rank | Starting Balls rank | balls | target tier | time @0 Cores | time @1,000 Cores | merges done |
|---|---|---|---|---|---|---|
| 0 (T1) | 31 | 32 | T6 | 4m 21s (261s) | 29s (29s) | 31 |
| 2 (T3) | 31 | 32 | T8 | 18s (18s) | 3s (3s) | 31 |
| 4 (T5) | 4 | 5 | T7 | 1s (1s) | 1s (1s) | 18 |
| 4 (T5) | 15 | 16 | T9 | 1s (1s) | 1s (1s) | 22 |
| 4 (T5) | 31 | 32 | T10 | 2s (2s) | 1s (1s) | 31 |
| 4 (T5) | 49 | 50 | T10 | 2s (2s) | 1s (1s) | 32 |
| 9 (T10) | 15 | 16 | T14 | 1s (1s) | 1s (1s) | 42 |
| 9 (T10) | 31 | 32 | T15 | 1s (1s) | 1s (1s) | 44 |
| 9 (T10) | 49 | 50 | T15 | 1s (1s) | 1s (1s) | 45 |
| 12 (T13) | 31 | 32 | T18 | 1s (1s) | 1s (1s) | 55 |
| 14 (T15) | 31 | 32 | T20 | 1s (1s) | 1s (1s) | 63 |
| 17 (T18) | 31 | 32 | T23 | 1s (1s) | 1s (1s) | 75 |
| 19 (T20) | 31 | 32 | T25 | 1s (1s) | 1s (1s) | 83 |
| 19 (T20) | 49 | 50 | T25 | 1s (1s) | 1s (1s) | 84 |
| 20 (T21) | 49 | 50 | T25 | 1s (1s) | 1s (1s) | 88 |

## One ball of tier T from purchased tier-1 balls (reference, v0.3.1 §8 unchanged)

Needs 2^(T−1) source balls and 2^(T−1) − 1 merges: T10 = 512 balls / 511 merges, T15 = 16,384 / 16,383, T20 = 524,288, T25 = 16,777,216. That is why starting balls are the intended route.
