# Casual-play simulation (v0.2.3)

SIMULATED daily-session players, not player data. Two Core policies, 365 days.

## Scenario — patient: Rebirth at 5× the minimum reward, buy only purchases ≤ 20 % of the available Cores

Real offline rules while away (cap, efficiency, Idle Mastery, saved rate ≈ income at the end of the session, no offline purchases or Rebirth). Threshold 15M × 1.02^n, balanced skills and buyer. "Tree %" = Cores spent on the tree / full tree cost.

### Casual (15 min/day, one session)

| day | Rebirths | lifetime Cores | available Cores | passive × | ranks | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 0 | 0 | ×1 | 0 | 0.0% | 0.0 | 0% | 0 | 0 | 0 | 0 |
| 7 | 1 | 25 | 13 | ×1.13 | 8 | 0.0% | 60.0 | 82% | 3 | 3 | 3 | 3 |
| 30 | 23 | 2.09K | 279 | ×3.79 | 86 | 2.7% | 19.2 | 98% | 623 | 404 | 494 | 292 |
| 90 | 619 | 102.8K | 35.36K | ×354 | 171 | 100.0% | 2.2 | 99% | 31.45K | 6.82K | 26.7K | 2.46K |
| 180 | 809 | 178.07K | 110.63K | ×1.11K | 171 | 100.0% | 3.3 | 99% | 31.45K | 6.82K | 26.7K | 2.46K |
| 365 | 994 | 246.63K | 179.18K | ×1.79K | 171 | 100.0% | 5.5 | 100% | 31.45K | 6.82K | 26.7K | 2.46K |

### Regular (30 min/day, one session)

| day | Rebirths | lifetime Cores | available Cores | passive × | ranks | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 0 | 0 | ×1 | 0 | 0.0% | 0.0 | 0% | 0 | 0 | 0 | 0 |
| 7 | 2 | 52 | 16 | ×1.16 | 15 | 0.1% | 75.0 | 75% | 10 | 10 | 10 | 6 |
| 30 | 55 | 4.11K | 576 | ×6.76 | 106 | 5.2% | 16.4 | 97% | 1.2K | 833 | 944 | 551 |
| 90 | 684 | 85.34K | 30.59K | ×306 | 169 | 81.2% | 3.9 | 99% | 25.11K | 6.82K | 20.36K | 2.46K |
| 180 | 817 | 132.81K | 65.37K | ×654 | 171 | 100.0% | 6.6 | 99% | 31.45K | 6.82K | 26.7K | 2.46K |
| 365 | 1002 | 186.19K | 118.75K | ×1.19K | 171 | 100.0% | 10.9 | 99% | 31.45K | 6.82K | 26.7K | 2.46K |

### Short sessions (3 × 10 min/day)

| day | Rebirths | lifetime Cores | available Cores | passive × | ranks | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 0 | 0 | ×1 | 0 | 0.0% | 0.0 | 71% | 0 | 0 | 0 | 0 |
| 7 | 8 | 361 | 61 | ×1.61 | 44 | 0.4% | 25.2 | 96% | 99 | 61 | 84 | 56 |
| 30 | 484 | 60.71K | 17.01K | ×171 | 166 | 64.8% | 1.9 | 99% | 21.3K | 6.82K | 13.12K | 2.46K |
| 90 | 802 | 149.74K | 82.3K | ×823 | 171 | 100.0% | 3.4 | 99% | 31.45K | 6.82K | 26.7K | 2.46K |
| 180 | 1038 | 180.94K | 113.5K | ×1.14K | 171 | 100.0% | 5.2 | 99% | 31.45K | 6.82K | 26.7K | 2.46K |
| 365 | 1203 | 190.91K | 123.47K | ×1.24K | 171 | 100.0% | 9.1 | 99% | 31.45K | 6.82K | 26.7K | 2.46K |

### Engaged (60 min/day)

| day | Rebirths | lifetime Cores | available Cores | passive × | ranks | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 0 | 0 | ×1 | 0 | 0.0% | 0.0 | 0% | 0 | 0 | 0 | 0 |
| 7 | 4 | 109 | 30 | ×1.3 | 23 | 0.1% | 90.0 | 77% | 21 | 21 | 21 | 16 |
| 30 | 269 | 17.33K | 2.94K | ×30.4 | 144 | 21.3% | 6.7 | 95% | 5.99K | 2.94K | 3.77K | 1.7K |
| 90 | 724 | 72.2K | 17.45K | ×175 | 169 | 81.2% | 7.4 | 98% | 25.11K | 6.82K | 20.36K | 2.46K |
| 180 | 851 | 101.65K | 34.21K | ×343 | 171 | 100.0% | 12.6 | 98% | 31.45K | 6.82K | 26.7K | 2.46K |
| 365 | 1036 | 129.35K | 61.91K | ×620 | 171 | 100.0% | 21.1 | 98% | 31.45K | 6.82K | 26.7K | 2.46K |

### Optimizer (120 min/day)

| day | Rebirths | lifetime Cores | available Cores | passive × | ranks | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 0 | 0 | ×1 | 0 | 0.0% | 0.0 | 0% | 0 | 0 | 0 | 0 |
| 7 | 7 | 235 | 50 | ×1.5 | 35 | 0.3% | 115.5 | 63% | 57 | 49 | 46 | 33 |
| 30 | 383 | 20.56K | 3.43K | ×35.3 | 148 | 25.4% | 9.4 | 94% | 7.44K | 2.94K | 5.06K | 1.7K |
| 90 | 745 | 55.19K | 14.91K | ×150 | 165 | 59.7% | 14.4 | 94% | 17.87K | 6.82K | 13.12K | 2.46K |
| 180 | 860 | 74.85K | 20.1K | ×202 | 169 | 81.2% | 25.0 | 96% | 25.11K | 6.82K | 20.36K | 2.46K |
| 365 | 1035 | 93.05K | 25.61K | ×257 | 171 | 100.0% | 42.1 | 96% | 31.45K | 6.82K | 26.7K | 2.46K |


## Scenario — cautious: Rebirth at 2× the minimum reward, spend every affordable Core

Real offline rules while away (cap, efficiency, Idle Mastery, saved rate ≈ income at the end of the session, no offline purchases or Rebirth). Threshold 15M × 1.02^n, balanced skills and buyer. "Tree %" = Cores spent on the tree / full tree cost.

### Casual (15 min/day, one session)

| day | Rebirths | lifetime Cores | available Cores | passive × | ranks | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 0 | 0 | ×1 | 0 | 0.0% | 0.0 | 0% | 0 | 0 | 0 | 0 |
| 7 | 2 | 23 | 2 | ×1.02 | 11 | 0.0% | 38.5 | 85% | 6 | 6 | 6 | 3 |
| 30 | 23 | 360 | 9 | ×1.09 | 47 | 0.5% | 18.9 | 97% | 117 | 79 | 99 | 56 |
| 90 | 146 | 8.44K | 68 | ×1.68 | 130 | 12.4% | 9.2 | 99% | 2.82K | 2.15K | 2.12K | 1.29K |
| 180 | 471 | 38.9K | 686 | ×7.86 | 164 | 56.7% | 5.7 | 99% | 17.87K | 6.82K | 11.06K | 2.46K |
| 365 | 731 | 67.64K | 204 | ×3.04 | 171 | 100.0% | 7.4 | 99% | 31.45K | 6.82K | 26.7K | 2.46K |

### Regular (30 min/day, one session)

| day | Rebirths | lifetime Cores | available Cores | passive × | ranks | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 0 | 0 | ×1 | 0 | 0.0% | 0.0 | 0% | 0 | 0 | 0 | 0 |
| 7 | 4 | 42 | 2 | ×1.02 | 16 | 0.1% | 45.0 | 76% | 10 | 10 | 10 | 10 |
| 30 | 32 | 836 | 13 | ×1.13 | 66 | 1.2% | 27.9 | 96% | 271 | 152 | 249 | 151 |
| 90 | 250 | 11.04K | 161 | ×2.61 | 137 | 16.1% | 10.8 | 98% | 4.25K | 2.52K | 2.81K | 1.29K |
| 180 | 523 | 32.16K | 1.77K | ×18.7 | 160 | 45.1% | 10.3 | 99% | 13.78K | 4.95K | 9.21K | 2.46K |
| 365 | 749 | 49.93K | 2.8K | ×29 | 167 | 69.9% | 14.6 | 99% | 21.3K | 6.82K | 16.55K | 2.46K |

### Short sessions (3 × 10 min/day)

| day | Rebirths | lifetime Cores | available Cores | passive × | ranks | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 0 | 0 | ×1 | 0 | 0.0% | 0.0 | 71% | 0 | 0 | 0 | 0 |
| 7 | 10 | 218 | 11 | ×1.11 | 37 | 0.3% | 20.0 | 97% | 57 | 49 | 57 | 44 |
| 30 | 90 | 3.92K | 4 | ×1.04 | 109 | 5.8% | 9.9 | 99% | 1.34K | 833 | 1.06K | 672 |
| 90 | 482 | 34.37K | 249 | ×3.49 | 162 | 50.6% | 5.6 | 99% | 13.78K | 6.82K | 11.06K | 2.46K |
| 180 | 745 | 51.16K | 215 | ×3.15 | 168 | 75.5% | 7.2 | 99% | 25.11K | 6.82K | 16.55K | 2.46K |
| 365 | 917 | 55.8K | 1.06K | ×11.6 | 169 | 81.2% | 11.9 | 99% | 25.11K | 6.82K | 20.36K | 2.46K |

### Engaged (60 min/day)

| day | Rebirths | lifetime Cores | available Cores | passive × | ranks | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 0 | 0 | ×1 | 0 | 0.0% | 0.0 | 0% | 0 | 0 | 0 | 0 |
| 7 | 6 | 88 | 2 | ×1.02 | 24 | 0.1% | 60.0 | 79% | 28 | 21 | 21 | 16 |
| 30 | 64 | 1.59K | 37 | ×1.37 | 82 | 2.3% | 28.0 | 94% | 557 | 338 | 435 | 228 |
| 90 | 346 | 11.96K | 263 | ×3.63 | 139 | 17.3% | 15.6 | 97% | 4.25K | 2.94K | 3.23K | 1.29K |
| 180 | 523 | 21.82K | 396 | ×4.96 | 153 | 31.8% | 20.5 | 97% | 8.44K | 3.7K | 6.82K | 2.46K |
| 365 | 726 | 32.73K | 478 | ×5.78 | 161 | 47.8% | 30.1 | 98% | 13.78K | 4.95K | 11.06K | 2.46K |

### Optimizer (120 min/day)

| day | Rebirths | lifetime Cores | available Cores | passive × | ranks | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 0 | 0 | ×1 | 0 | 0.0% | 0.0 | 0% | 0 | 0 | 0 | 0 |
| 7 | 11 | 157 | 4 | ×1.04 | 32 | 0.2% | 71.1 | 72% | 46 | 38 | 46 | 23 |
| 30 | 135 | 2.83K | 64 | ×1.64 | 99 | 4.1% | 26.6 | 91% | 878 | 712 | 740 | 433 |
| 90 | 415 | 11.81K | 112 | ×2.12 | 139 | 17.3% | 25.9 | 94% | 4.25K | 2.94K | 3.23K | 1.29K |
| 180 | 572 | 18.66K | 5 | ×1.05 | 150 | 27.7% | 37.6 | 94% | 7.44K | 3.7K | 5.82K | 1.7K |
| 365 | 730 | 23.8K | 165 | ×2.65 | 155 | 35.0% | 59.7 | 96% | 10.65K | 3.7K | 6.82K | 2.46K |

