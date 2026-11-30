# Cumulative merge pricing with 4.25× tiers (v0.3.1)

Merge price = ceil(50 × 1.45^(merges this run) × (1 − Merge Discount)), independent of the tier; the counter resets with every Rebirth. Ball price = ceil(10 × 1.25^(balls bought this run)). Nothing in this file changes either formula; it is evidence for a later decision.

## A. Exact arithmetic (MATHEMATICAL, no simulation)

One ball of tier T is made of 2^(T−s) balls of the starting tier s (s = 1 + Starting Tier rank) and needs exactly 2^(T−s) − 1 merges, whatever the merge order. Cumulative price of the first M merges of a run = 50 × (1.45^M − 1) / 0.45 (halved at 50 % Merge Discount, the tree maximum). The balls themselves must be bought too (the first of them may come free from Head Start; capacity 50 is not binding because every merge frees a slot).

| target tier | value of that ball | Starting Tier rank | merges needed | merge price (no discount) | merge price (−50 %) | balls to buy (starting with 1) | ball purchase price |
|---|---|---|---|---|---|---|---|
| T5 | $326 | 0 | 15 | $29.15K | $14.57K | 15 | $1.1K |
| T5 | $326 | 3 | 1 | $50 | $25 | 1 | $10 |
| T5 | $326 | 6 | 0 (start tier T7) | – | – | – | – |
| T5 | $326 | 9 | 0 (start tier T10) | – | – | – | – |
| T5 | $326 | 12 | 0 (start tier T13) | – | – | – | – |
| T6 | $1.39K | 0 | 31 | $11.17M | $5.59M | 31 | $40.35K |
| T6 | $1.39K | 3 | 3 | $227 | $113 | 3 | $38.1 |
| T6 | $1.39K | 6 | 0 (start tier T7) | – | – | – | – |
| T6 | $1.39K | 9 | 0 (start tier T10) | – | – | – | – |
| T6 | $1.39K | 12 | 0 (start tier T13) | – | – | – | – |
| T7 | $5.89K | 0 | 63 | $1.63T | $814.54B | 63 | $50.98M |
| T7 | $5.89K | 3 | 7 | $1.39K | $693 | 7 | $150 |
| T7 | $5.89K | 6 | 0 (start tier T7) | – | – | – | – |
| T7 | $5.89K | 9 | 0 (start tier T10) | – | – | – | – |
| T7 | $5.89K | 12 | 0 (start tier T13) | – | – | – | – |
| T8 | $25.05K | 0 | 127 | $34.63Sx | $17.32Sx | 127 | $81.21T |
| T8 | $25.05K | 3 | 15 | $29.15K | $14.57K | 15 | $1.1K |
| T8 | $25.05K | 6 | 1 | $50 | $25 | 1 | $10 |
| T8 | $25.05K | 9 | 0 (start tier T10) | – | – | – | – |
| T8 | $25.05K | 12 | 0 (start tier T13) | – | – | – | – |
| T10 | $452.38K | 0 | 511 | $3.20e84 | $1.60e84 | 511 | $1.33Sxd |
| T10 | $452.38K | 3 | 63 | $1.63T | $814.54B | 63 | $50.98M |
| T10 | $452.38K | 6 | 7 | $1.39K | $693 | 7 | $150 |
| T10 | $452.38K | 9 | 0 (start tier T10) | – | – | – | – |
| T10 | $452.38K | 12 | 0 (start tier T13) | – | – | – | – |
| T15 | $627.26M | 0 | 16.38K | 10^2.65e+3 | 10^2.65e+3 | 16.38K | 10^1.59e+3 |
| T15 | $627.26M | 3 | 2.05K | 10^3.32e+2 | 10^3.32e+2 | 2.05K | $9.48e199 |
| T15 | $627.26M | 6 | 255 | $15.65Td | $7.83Td | 255 | $206.12Sp |
| T15 | $627.26M | 9 | 31 | $11.17M | $5.59M | 31 | $40.35K |
| T15 | $627.26M | 12 | 3 | $227 | $113 | 3 | $38.1 |
| T20 | $869.74B | 0 | 524.29K | 10^8.46e+4 | 10^8.46e+4 | 524.29K | 10^5.08e+4 |
| T20 | $869.74B | 3 | 65.53K | 10^1.06e+4 | 10^1.06e+4 | 65.53K | 10^6.35e+3 |
| T20 | $869.74B | 6 | 8.19K | 10^1.32e+3 | 10^1.32e+3 | 8.19K | 10^7.95e+2 |
| T20 | $869.74B | 9 | 1.02K | $1.33e167 | $6.67e166 | 1.02K | $5.51e100 |
| T20 | $869.74B | 12 | 127 | $34.63Sx | $17.32Sx | 127 | $81.21T |
| T25 | $1.21Qa | 0 | 16.78M | 10^2.71e+6 | 10^2.71e+6 | 16.78M | 10^1.63e+6 |
| T25 | $1.21Qa | 3 | 2.1M | 10^3.38e+5 | 10^3.38e+5 | 2.1M | 10^2.03e+5 |
| T25 | $1.21Qa | 6 | 262.14K | 10^4.23e+4 | 10^4.23e+4 | 262.14K | 10^2.54e+4 |
| T25 | $1.21Qa | 9 | 32.77K | 10^5.29e+3 | 10^5.29e+3 | 32.77K | 10^3.18e+3 |
| T25 | $1.21Qa | 12 | 4.09K | 10^6.63e+2 | 10^6.63e+2 | 4.09K | 10^3.98e+2 |

**Important caveat (code fact):** only the STARTING balls begin at the Starting Tier; every ball bought later is tier 1, and only equal tiers merge. So Starting Tier ranks raise the value of at most (1 + Starting Balls ranks) balls and open merges only between those balls (k starting balls can be merged up to tier s + floor(log2 k)); the other balls can reach roughly tier 5–7 by merging, never the starting tier of a high rank.

| Starting Tier rank (start tier s) | k = 1 start ball | k = 3 | k = 6 | k = 11 (all Starting Balls ranks) |
|---|---|---|---|---|
| 0 (T1) | T1 | T2 | T3 | T4 |
| 3 (T4) | T4 | T5 | T6 | T7 |
| 6 (T7) | T7 | T8 | T9 | T10 |
| 9 (T10) | T10 | T11 | T12 | T13 |
| 12 (T13) | T13 | T14 | T15 | T16 |

How far one run can pay (merge price only, one ball of the target tier, 50 % Merge Discount) — the largest tier whose merge bill fits in a given run budget:

| run budget (cash earned) | highest tier with Starting Tier rank 0 | rank 3 | rank 6 | rank 9 | rank 12 |
|---|---|---|---|---|---|
| $5M | T5 | T8 | T11 | T14 | T17 |
| $1B | T6 | T9 | T12 | T15 | T18 |
| $1T | T7 | T10 | T13 | T16 | T19 |
| $1Qa | T7 | T10 | T13 | T16 | T19 |
| $1Qi | T7 | T10 | T13 | T16 | T19 |
| $1Sx | T7 | T10 | T13 | T16 | T19 |

Interpretation: merge price grows 1.45× per merge but the number of merges needed doubles per tier, so each additional tier multiplies the bill by about 1.45^(2^k). Ball purchases (×1.25 each) are the larger share only for the first few tiers; beyond that the merge counter dominates completely.

## B. Simulated runs (balanced buyer, hit tables of each chamber, new-game state + the listed permanent ranks)

SIMULATED. "Merge share" = cash spent on merges / cash spent on all purchases; "next merge" = how long the final income needs to pay for the next merge. Chamber The Box (slowest) and The Tower (fastest). No Core passive bonus (fresh save) so the numbers are for the permanent tree only, not for a late-game character with ×100+ passive income.

| chamber | Starting Tier rank | Merge Discount rank | run length | highest tier | merges done | income at end | next merge costs | next merge affordable in | merge share of spending | time to T8 | time to T10 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| box | 0 | 0 | 3 h | T6 | 39 | $349.82K/s | $98.25M | 4m 40s | 17 % | – | – |
| box | 0 | 0 | 12 h | T6 | 47 | $1.4M/s | $1.92B | 22m 47s | 16 % | – | – |
| box | 0 | 0 | 48 h | T6 | 53 | $3.67M/s | $17.84B | 1h 21m | 14 % | – | – |
| box | 0 | 10 | 3 h | T6 | 42 | $352.99K/s | $149.76M | 7m 4s | 20 % | – | – |
| box | 0 | 10 | 12 h | T6 | 50 | $1.51M/s | $2.93B | 32m 12s | 21 % | – | – |
| box | 0 | 10 | 48 h | T6 | 55 | $3.88M/s | $18.76B | 1h 20m | 14 % | – | – |
| box | 3 | 0 | 3 h | T6 | 42 | $511.4K/s | $299.52M | 9m 45s | 24 % | – | – |
| box | 3 | 0 | 12 h | T6 | 48 | $1.6M/s | $2.78B | 28m 56s | 17 % | – | – |
| box | 3 | 0 | 48 h | T6 | 53 | $4.28M/s | $17.84B | 1h 9m | 12 % | – | – |
| box | 3 | 10 | 3 h | T6 | 44 | $511K/s | $314.87M | 10m 16s | 25 % | – | – |
| box | 3 | 10 | 12 h | T6 | 50 | $1.62M/s | $2.93B | 30m 6s | 17 % | – | – |
| box | 3 | 10 | 48 h | T7 | 57 | $13.72M/s | $39.44B | 47m 53s | 15 % | – | – |
| box | 6 | 10 | 3 h | T7 | 51 | $6.73M/s | $4.24B | 10m 30s | 21 % | – | – |
| box | 6 | 10 | 12 h | T7 | 55 | $18.04M/s | $18.76B | 17m 20s | 11 % | – | – |
| box | 6 | 10 | 48 h | T7 | 63 | $36.61M/s | $366.54B | 2h 46m | 25 % | – | – |
| box | 12 | 10 | 3 h | T13 | 87 | $2.36T/s | $2.73Qa | 19m 20s | 34 % | start tier | start tier |
| box | 12 | 10 | 12 h | T13 | 91 | $5.24T/s | $12.09Qa | 38m 28s | 20 % | start tier | start tier |
| box | 12 | 10 | 48 h | T13 | 98 | $7.3T/s | $162.93Qa | 6h 12m | 43 % | start tier | start tier |
| tower | 0 | 0 | 3 h | T6 | 43 | $804.62K/s | $434.3M | 8m 59s | 21 % | – | – |
| tower | 0 | 0 | 12 h | T6 | 51 | $2.62M/s | $8.49B | 53m 55s | 28 % | – | – |
| tower | 0 | 0 | 48 h | T6 | 56 | $7.29M/s | $54.4B | 2h 4m | 16 % | – | – |
| tower | 0 | 10 | 3 h | T6 | 45 | $836.88K/s | $456.56M | 9m 5s | 21 % | – | – |
| tower | 0 | 10 | 12 h | T6 | 53 | $2.72M/s | $8.92B | 54m 34s | 27 % | – | – |
| tower | 0 | 10 | 48 h | T6 | 58 | $7.41M/s | $57.19B | 2h 8m | 17 % | – | – |
| tower | 3 | 0 | 3 h | T6 | 44 | $1.04M/s | $629.74M | 10m 7s | 20 % | – | – |
| tower | 3 | 0 | 12 h | T6 | 51 | $2.72M/s | $8.49B | 51m 56s | 23 % | – | – |
| tower | 3 | 0 | 48 h | T7 | 59 | $28.35M/s | $165.84B | 1h 37m | 23 % | – | – |
| tower | 3 | 10 | 3 h | T6 | 46 | $1.08M/s | $662.02M | 10m 13s | 21 % | – | – |
| tower | 3 | 10 | 12 h | T6 | 53 | $2.82M/s | $8.92B | 52m 38s | 24 % | – | – |
| tower | 3 | 10 | 48 h | T7 | 62 | $30.66M/s | $252.79B | 2h 17m | 24 % | – | – |
| tower | 6 | 10 | 3 h | T7 | 53 | $11.4M/s | $8.92B | 13m 2s | 22 % | – | – |
| tower | 6 | 10 | 12 h | T7 | 59 | $33.57M/s | $82.92B | 41m 10s | 21 % | – | – |
| tower | 6 | 10 | 48 h | T8 | 65 | $300.43M/s | $770.66B | 42m 45s | 15 % | 45h 23m | – |
| tower | 12 | 10 | 3 h | T13 | 89 | $4.12T/s | $5.75Qa | 23m 15s | 39 % | start tier | start tier |
| tower | 12 | 10 | 12 h | T13 | 95 | $9.61T/s | $53.44Qa | 1h 32m | 42 % | start tier | start tier |
| tower | 12 | 10 | 48 h | T13 | 98 | $19.99T/s | $162.93Qa | 2h 15m | 18 % | start tier | start tier |

