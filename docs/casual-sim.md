# Casual-play simulation (v0.3)

SIMULATED daily-session players, not player data. Two Core policies, 365 days, fresh save in The Box. Offline cash counts as run earnings (see REPORT.md, known issues).

## Scenario — patient: Rebirth at 5× the minimum reward, buy only purchases ≤ 20 % of the available Cores

Real offline rules while away (cap, efficiency, Idle Mastery, saved rate ≈ income at the end of the session, no offline purchases or Rebirth). Threshold 5M × 1.02^n, balanced skills and buyer, chamber = the best unlocked one at every Rebirth (hit-rate heuristic). Fresh save starts in The Box. "Tree %" = Cores spent on the tree / full tree cost.

### Casual (15 min/day, one session)

| day | Rebirths | chamber | lifetime Cores | available Cores | passive × | ranks | Starting Tier | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | box | 0 | 0 | ×1 | 0 | 0/12 | 0.0% | 0.0 | 0% | 0 | 0 | 0 | 0 |
| 7 | 1 | funnel | 36 | 12 | ×1.12 | 12 | 0/12 | 0.0% | 75.0 | 86% | 6 | 6 | 6 | 6 |
| 30 | 46 | tower | 3.1K | 426 | ×5.26 | 98 | 1/12 | 4.0% | 9.7 | 97% | 878 | 712 | 646 | 433 |
| 90 | 771 | tower | 124.56K | 52.12K | ×522 | 172 | 4/12 | 100.0% | 1.7 | 99% | 31.45K | 11.82K | 26.7K | 2.46K |
| 180 | 958 | tower | 199.27K | 106.83K | ×1.07K | 173 | 5/12 | 100.0% | 2.8 | 99% | 31.45K | 31.82K | 26.7K | 2.46K |
| 365 | 1149 | tower | 272.25K | 179.81K | ×1.8K | 173 | 5/12 | 100.0% | 4.8 | 99% | 31.45K | 31.82K | 26.7K | 2.46K |

### Regular (30 min/day, one session)

| day | Rebirths | chamber | lifetime Cores | available Cores | passive × | ranks | Starting Tier | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | box | 0 | 0 | ×1 | 0 | 0/12 | 0.0% | 0.0 | 0% | 0 | 0 | 0 | 0 |
| 7 | 2 | funnel | 61 | 21 | ×1.21 | 16 | 0/12 | 0.1% | 83.7 | 63% | 10 | 10 | 10 | 10 |
| 30 | 314 | tower | 23.63K | 4.21K | ×43.1 | 151 | 2/12 | 28.8% | 2.9 | 98% | 7.44K | 3.7K | 5.82K | 2.46K |
| 90 | 811 | tower | 100.73K | 28.29K | ×283 | 172 | 4/12 | 100.0% | 3.3 | 99% | 31.45K | 11.82K | 26.7K | 2.46K |
| 180 | 941 | tower | 144.7K | 72.26K | ×723 | 172 | 4/12 | 100.0% | 5.7 | 99% | 31.45K | 11.82K | 26.7K | 2.46K |
| 365 | 1126 | tower | 195.24K | 102.8K | ×1.03K | 173 | 5/12 | 100.0% | 9.7 | 99% | 31.45K | 31.82K | 26.7K | 2.46K |

### Short sessions (3 × 10 min/day)

| day | Rebirths | chamber | lifetime Cores | available Cores | passive × | ranks | Starting Tier | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | box | 0 | 0 | ×1 | 0 | 0/12 | 0.0% | 0.0 | 62% | 0 | 0 | 0 | 0 |
| 7 | 11 | funnel | 669 | 114 | ×2.14 | 57 | 0/12 | 0.8% | 18.2 | 98% | 183 | 120 | 136 | 116 |
| 30 | 676 | tower | 86.21K | 26.46K | ×265 | 170 | 4/12 | 81.2% | 1.3 | 99% | 25.11K | 11.82K | 20.36K | 2.46K |
| 90 | 928 | tower | 162.58K | 90.14K | ×902 | 172 | 4/12 | 100.0% | 2.9 | 99% | 31.45K | 11.82K | 26.7K | 2.46K |
| 180 | 1186 | tower | 200.73K | 108.28K | ×1.08K | 173 | 5/12 | 100.0% | 4.5 | 99% | 31.45K | 31.82K | 26.7K | 2.46K |
| 365 | 1360 | tower | 211.54K | 119.1K | ×1.19K | 173 | 5/12 | 100.0% | 8.0 | 99% | 31.45K | 31.82K | 26.7K | 2.46K |

### Engaged (60 min/day)

| day | Rebirths | chamber | lifetime Cores | available Cores | passive × | ranks | Starting Tier | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | box | 0 | 0 | ×1 | 0 | 0/12 | 0.0% | 0.0 | 0% | 0 | 0 | 0 | 0 |
| 7 | 5 | funnel | 236 | 51 | ×1.51 | 35 | 0/12 | 0.3% | 82.8 | 84% | 57 | 49 | 46 | 33 |
| 30 | 454 | tower | 28.87K | 5.24K | ×53.4 | 155 | 2/12 | 35.0% | 4.0 | 97% | 10.65K | 3.7K | 6.82K | 2.46K |
| 90 | 820 | tower | 74.96K | 20.21K | ×203 | 169 | 3/12 | 81.2% | 6.6 | 97% | 25.11K | 6.82K | 20.36K | 2.46K |
| 180 | 956 | tower | 101.8K | 29.36K | ×294 | 172 | 4/12 | 100.0% | 11.2 | 98% | 31.45K | 11.82K | 26.7K | 2.46K |
| 365 | 1141 | tower | 124.56K | 52.12K | ×522 | 172 | 4/12 | 100.0% | 19.1 | 98% | 31.45K | 11.82K | 26.7K | 2.46K |

### Optimizer (120 min/day)

| day | Rebirths | chamber | lifetime Cores | available Cores | passive × | ranks | Starting Tier | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | box | 0 | 0 | ×1 | 0 | 0/12 | 0.0% | 0.0 | 0% | 0 | 0 | 0 | 0 |
| 7 | 13 | funnel | 468 | 80 | ×1.8 | 49 | 0/12 | 0.6% | 64.4 | 70% | 136 | 79 | 117 | 56 |
| 30 | 638 | tower | 37.71K | 9.18K | ×92.8 | 159 | 3/12 | 42.3% | 5.6 | 93% | 11.92K | 4.95K | 9.21K | 2.46K |
| 90 | 866 | tower | 64.27K | 17.13K | ×172 | 167 | 3/12 | 69.9% | 12.4 | 94% | 21.3K | 6.82K | 16.55K | 2.46K |
| 180 | 969 | tower | 81.52K | 21.77K | ×218 | 170 | 4/12 | 81.2% | 22.2 | 96% | 25.11K | 11.82K | 20.36K | 2.46K |
| 365 | 1139 | tower | 98.09K | 25.64K | ×257 | 172 | 4/12 | 100.0% | 38.3 | 95% | 31.45K | 11.82K | 26.7K | 2.46K |


## Scenario — cautious: Rebirth at 2× the minimum reward, spend every affordable Core

Real offline rules while away (cap, efficiency, Idle Mastery, saved rate ≈ income at the end of the session, no offline purchases or Rebirth). Threshold 5M × 1.02^n, balanced skills and buyer, chamber = the best unlocked one at every Rebirth (hit-rate heuristic). Fresh save starts in The Box. "Tree %" = Cores spent on the tree / full tree cost.

### Casual (15 min/day, one session)

| day | Rebirths | chamber | lifetime Cores | available Cores | passive × | ranks | Starting Tier | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | box | 0 | 0 | ×1 | 0 | 0/12 | 0.0% | 0.0 | 0% | 0 | 0 | 0 | 0 |
| 7 | 3 | funnel | 36 | 0 | ×1 | 15 | 0/12 | 0.1% | 32.3 | 86% | 10 | 10 | 10 | 6 |
| 30 | 27 | tower | 1.02K | 10 | ×1.1 | 71 | 0/12 | 1.5% | 16.5 | 99% | 348 | 188 | 285 | 187 |
| 90 | 331 | tower | 19.59K | 174 | ×2.74 | 151 | 2/12 | 28.8% | 4.1 | 99% | 7.44K | 3.7K | 5.82K | 2.46K |
| 180 | 642 | tower | 50.82K | 3.69K | ×37.9 | 167 | 3/12 | 69.9% | 4.2 | 99% | 21.3K | 6.82K | 16.55K | 2.46K |
| 365 | 860 | tower | 73.11K | 667 | ×7.67 | 172 | 4/12 | 100.0% | 6.3 | 99% | 31.45K | 11.82K | 26.7K | 2.46K |

### Regular (30 min/day, one session)

| day | Rebirths | chamber | lifetime Cores | available Cores | passive × | ranks | Starting Tier | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | box | 0 | 0 | ×1 | 0 | 0/12 | 0.0% | 0.0 | 0% | 0 | 0 | 0 | 0 |
| 7 | 4 | funnel | 56 | 1 | ×1.01 | 19 | 0/12 | 0.1% | 45.0 | 80% | 15 | 15 | 15 | 10 |
| 30 | 54 | tower | 1.53K | 36 | ×1.36 | 81 | 1/12 | 2.2% | 16.6 | 96% | 557 | 279 | 435 | 228 |
| 90 | 403 | tower | 17.24K | 107 | ×2.07 | 148 | 2/12 | 25.4% | 6.7 | 98% | 7.44K | 2.94K | 5.06K | 1.7K |
| 180 | 635 | tower | 36.08K | 1.96K | ×20.6 | 162 | 3/12 | 50.6% | 8.5 | 99% | 13.78K | 6.82K | 11.06K | 2.46K |
| 365 | 845 | tower | 51.8K | 856 | ×9.56 | 168 | 3/12 | 75.5% | 12.9 | 99% | 25.11K | 6.82K | 16.55K | 2.46K |

### Short sessions (3 × 10 min/day)

| day | Rebirths | chamber | lifetime Cores | available Cores | passive × | ranks | Starting Tier | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | box | 0 | 0 | ×1 | 0 | 0/12 | 0.0% | 0.0 | 62% | 0 | 0 | 0 | 0 |
| 7 | 14 | funnel | 221 | 2 | ×1.02 | 38 | 0/12 | 0.3% | 14.3 | 97% | 69 | 49 | 57 | 44 |
| 30 | 205 | tower | 11.32K | 36 | ×1.36 | 138 | 2/12 | 16.7% | 4.4 | 99% | 4.25K | 2.94K | 2.81K | 1.29K |
| 90 | 649 | tower | 47.23K | 96 | ×1.96 | 167 | 3/12 | 69.9% | 4.1 | 99% | 21.3K | 6.82K | 16.55K | 2.46K |
| 180 | 911 | tower | 59.75K | 5K | ×51 | 169 | 3/12 | 81.2% | 5.9 | 99% | 25.11K | 6.82K | 20.36K | 2.46K |
| 365 | 1083 | tower | 63.71K | 3.96K | ×40.6 | 170 | 4/12 | 81.2% | 10.1 | 99% | 25.11K | 11.82K | 20.36K | 2.46K |

### Engaged (60 min/day)

| day | Rebirths | chamber | lifetime Cores | available Cores | passive × | ranks | Starting Tier | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | box | 0 | 0 | ×1 | 0 | 0/12 | 0.0% | 0.0 | 0% | 0 | 0 | 0 | 0 |
| 7 | 7 | funnel | 81 | 2 | ×1.02 | 23 | 0/12 | 0.1% | 53.6 | 47% | 21 | 21 | 21 | 16 |
| 30 | 126 | tower | 2.8K | 33 | ×1.33 | 99 | 1/12 | 4.1% | 14.2 | 92% | 878 | 712 | 740 | 433 |
| 90 | 481 | tower | 16.69K | 324 | ×4.24 | 147 | 2/12 | 24.3% | 11.2 | 97% | 6.68K | 2.94K | 5.06K | 1.7K |
| 180 | 640 | tower | 26.09K | 90 | ×1.9 | 157 | 3/12 | 38.5% | 16.8 | 97% | 10.65K | 4.95K | 7.93K | 2.46K |
| 365 | 850 | tower | 37.26K | 1.1K | ×12 | 163 | 3/12 | 53.6% | 25.7 | 98% | 15.81K | 6.82K | 11.06K | 2.46K |

### Optimizer (120 min/day)

| day | Rebirths | chamber | lifetime Cores | available Cores | passive × | ranks | Starting Tier | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | box | 0 | 0 | ×1 | 0 | 0/12 | 0.0% | 0.0 | 0% | 0 | 0 | 0 | 0 |
| 7 | 17 | hourglass | 221 | 2 | ×1.02 | 38 | 0/12 | 0.3% | 48.0 | 61% | 69 | 49 | 57 | 44 |
| 30 | 245 | tower | 5.02K | 3 | ×1.03 | 116 | 1/12 | 7.4% | 14.6 | 92% | 1.85K | 1.13K | 1.22K | 810 |
| 90 | 546 | tower | 14.54K | 144 | ×2.44 | 144 | 2/12 | 21.3% | 19.7 | 94% | 5.99K | 2.94K | 3.77K | 1.7K |
| 180 | 679 | tower | 20.1K | 684 | ×7.84 | 151 | 2/12 | 28.8% | 31.6 | 95% | 7.44K | 3.7K | 5.82K | 2.46K |
| 365 | 836 | tower | 24.82K | 68 | ×1.68 | 156 | 2/12 | 36.7% | 52.0 | 96% | 10.65K | 3.7K | 7.93K | 2.46K |

