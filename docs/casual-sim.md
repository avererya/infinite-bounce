# Casual-play simulation (v0.3.1)

SIMULATED daily-session players, real offline rules. Two scenarios, seven schedules each.

## Scenario — patient: Rebirth at 5× the minimum reward, buy only purchases ≤ 20 % of the available Cores

Real offline rules while away (cap, efficiency, Idle Mastery, saved rate = the game's own EMA of earned cash (reset by Rebirth, 30 s minimum history), no offline purchases or Rebirth). Threshold 5M × 1.02^n, balanced skills and buyer, chamber = the best unlocked one at every Rebirth (hit-rate heuristic). Fresh save starts in The Box. "Tree %" = Cores spent on the tree / full tree cost.

### Brief (5 min/day, one session)

| day | Rebirths | chamber | lifetime Cores | available Cores | passive × | ranks | Starting Tier | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | box | 0 | 0 | ×1 | 0 | 0/12 | 0.0% | 0.0 | 0% | 0 | 0 | 0 | 0 |
| 7 | 2 | funnel | 110 | 31 | ×1.31 | 23 | 0/12 | 0.1% | 15.0 | 97% | 21 | 21 | 21 | 16 |
| 30 | 76 | tower | 6.08K | 895 | ×9.95 | 117 | 1/12 | 7.7% | 2.0 | 96% | 1.85K | 1.13K | 1.4K | 810 |
| 90 | 663 | tower | 47.67K | 9.46K | ×95.6 | 164 | 3/12 | 56.7% | 0.7 | 99% | 17.87K | 6.82K | 11.06K | 2.46K |
| 180 | 962 | tower | 176.75K | 84.31K | ×844 | 173 | 5/12 | 100.0% | 0.9 | 100% | 31.45K | 31.82K | 26.7K | 2.46K |
| 365 | 1231 | tower | 340.15K | 247.71K | ×2.48K | 173 | 5/12 | 100.0% | 1.5 | 100% | 31.45K | 31.82K | 26.7K | 2.46K |

### Casual (15 min/day, one session)

| day | Rebirths | chamber | lifetime Cores | available Cores | passive × | ranks | Starting Tier | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | box | 0 | 0 | ×1 | 0 | 0/12 | 0.0% | 0.0 | 0% | 0 | 0 | 0 | 0 |
| 7 | 4 | funnel | 195 | 42 | ×1.42 | 32 | 0/12 | 0.2% | 22.5 | 93% | 46 | 38 | 46 | 23 |
| 30 | 423 | tower | 18.03K | 3.04K | ×31.4 | 145 | 2/12 | 22.2% | 1.1 | 6% | 5.99K | 2.94K | 4.37K | 1.7K |
| 90 | 909 | tower | 100.35K | 27.91K | ×280 | 172 | 4/12 | 100.0% | 1.5 | 99% | 31.45K | 11.82K | 26.7K | 2.46K |
| 180 | 1093 | tower | 160.83K | 88.39K | ×884 | 172 | 4/12 | 100.0% | 2.5 | 99% | 31.45K | 11.82K | 26.7K | 2.46K |
| 365 | 1297 | tower | 246.31K | 153.87K | ×1.54K | 173 | 5/12 | 100.0% | 4.2 | 99% | 31.45K | 31.82K | 26.7K | 2.46K |

### Regular (30 min/day, one session)

| day | Rebirths | chamber | lifetime Cores | available Cores | passive × | ranks | Starting Tier | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | box | 0 | 0 | ×1 | 0 | 0/12 | 0.0% | 0.0 | 0% | 0 | 0 | 0 | 0 |
| 7 | 12 | funnel | 499 | 92 | ×1.92 | 50 | 0/12 | 0.6% | 16.9 | 79% | 136 | 98 | 117 | 56 |
| 30 | 629 | tower | 32.44K | 5.17K | ×52.7 | 158 | 3/12 | 40.4% | 1.4 | 96% | 11.92K | 4.95K | 7.93K | 2.46K |
| 90 | 942 | tower | 77.79K | 23.04K | ×231 | 169 | 3/12 | 81.2% | 2.9 | 98% | 25.11K | 6.82K | 20.36K | 2.46K |
| 180 | 1080 | tower | 109.68K | 37.24K | ×373 | 172 | 4/12 | 100.0% | 5.0 | 98% | 31.45K | 11.82K | 26.7K | 2.46K |
| 365 | 1265 | tower | 186.05K | 93.61K | ×937 | 173 | 5/12 | 100.0% | 8.6 | 99% | 31.45K | 31.82K | 26.7K | 2.46K |

### Short sessions (3 × 10 min/day)

| day | Rebirths | chamber | lifetime Cores | available Cores | passive × | ranks | Starting Tier | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | box | 0 | 0 | ×1 | 0 | 0/12 | 0.0% | 0.0 | 63% | 0 | 0 | 0 | 0 |
| 7 | 37 | tower | 1.61K | 223 | ×3.23 | 79 | 1/12 | 2.1% | 5.7 | 87% | 498 | 279 | 383 | 228 |
| 30 | 777 | tower | 57.25K | 16.98K | ×170 | 165 | 3/12 | 59.7% | 1.2 | 98% | 17.87K | 6.82K | 13.12K | 2.46K |
| 90 | 1044 | tower | 135.78K | 63.33K | ×634 | 172 | 4/12 | 100.0% | 2.6 | 99% | 31.45K | 11.82K | 26.7K | 2.46K |
| 180 | 1314 | tower | 195.21K | 102.77K | ×1.03K | 173 | 5/12 | 100.0% | 4.1 | 99% | 31.45K | 31.82K | 26.7K | 2.46K |
| 365 | 1539 | tower | 210.17K | 117.73K | ×1.18K | 173 | 5/12 | 100.0% | 7.1 | 99% | 31.45K | 31.82K | 26.7K | 2.46K |

### Engaged (60 min/day)

| day | Rebirths | chamber | lifetime Cores | available Cores | passive × | ranks | Starting Tier | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | box | 0 | 0 | ×1 | 0 | 0/12 | 0.0% | 0.0 | 0% | 0 | 0 | 0 | 0 |
| 7 | 69 | tower | 2.37K | 346 | ×4.46 | 89 | 1/12 | 3.0% | 6.1 | 64% | 698 | 404 | 560 | 358 |
| 30 | 852 | tower | 54.47K | 14.2K | ×143 | 165 | 3/12 | 59.7% | 2.1 | 96% | 17.87K | 6.82K | 13.12K | 2.46K |
| 90 | 1031 | tower | 84.75K | 25K | ×250 | 170 | 4/12 | 81.2% | 5.2 | 97% | 25.11K | 11.82K | 20.36K | 2.46K |
| 180 | 1165 | tower | 115.93K | 43.48K | ×435 | 172 | 4/12 | 100.0% | 9.2 | 98% | 31.45K | 11.82K | 26.7K | 2.46K |
| 365 | 1350 | tower | 160.63K | 88.19K | ×882 | 172 | 4/12 | 100.0% | 16.2 | 98% | 31.45K | 11.82K | 26.7K | 2.46K |

### Two sessions (2 × 30 min/day)

| day | Rebirths | chamber | lifetime Cores | available Cores | passive × | ranks | Starting Tier | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | box | 0 | 0 | ×1 | 0 | 0/12 | 0.0% | 0.0 | 17% | 0 | 0 | 0 | 0 |
| 7 | 120 | tower | 4.91K | 725 | ×8.25 | 111 | 1/12 | 6.2% | 3.5 | 86% | 1.34K | 971 | 1.06K | 810 |
| 30 | 853 | tower | 56.15K | 15.87K | ×159 | 165 | 3/12 | 59.7% | 2.1 | 97% | 17.87K | 6.82K | 13.12K | 2.46K |
| 90 | 1049 | tower | 90.17K | 30.42K | ×305 | 170 | 4/12 | 81.2% | 5.1 | 97% | 25.11K | 11.82K | 20.36K | 2.46K |
| 180 | 1228 | tower | 138.69K | 66.25K | ×663 | 172 | 4/12 | 100.0% | 8.8 | 98% | 31.45K | 11.82K | 26.7K | 2.46K |
| 365 | 1471 | tower | 159.04K | 86.6K | ×867 | 172 | 4/12 | 100.0% | 14.8 | 98% | 31.45K | 11.82K | 26.7K | 2.46K |

### Optimizer (120 min/day)

| day | Rebirths | chamber | lifetime Cores | available Cores | passive × | ranks | Starting Tier | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 1 | funnel | 25 | 13 | ×1.13 | 8 | 0/12 | 0.0% | 94.7 | 0% | 3 | 3 | 3 | 3 |
| 7 | 371 | tower | 12.67K | 1.79K | ×18.9 | 137 | 2/12 | 16.1% | 2.3 | 4% | 4.25K | 2.52K | 2.81K | 1.29K |
| 30 | 888 | tower | 46.04K | 9.89K | ×99.9 | 163 | 3/12 | 53.6% | 4.0 | 94% | 15.81K | 6.82K | 11.06K | 2.46K |
| 90 | 1061 | tower | 68.96K | 18.02K | ×181 | 168 | 3/12 | 75.5% | 10.2 | 94% | 25.11K | 6.82K | 16.55K | 2.46K |
| 180 | 1180 | tower | 85.71K | 25.96K | ×260 | 170 | 4/12 | 81.2% | 18.2 | 94% | 25.11K | 11.82K | 20.36K | 2.46K |
| 365 | 1365 | tower | 110.93K | 38.49K | ×385 | 172 | 4/12 | 100.0% | 32.0 | 97% | 31.45K | 11.82K | 26.7K | 2.46K |


## Scenario — cautious: Rebirth at 2× the minimum reward, spend every affordable Core

Real offline rules while away (cap, efficiency, Idle Mastery, saved rate = the game's own EMA of earned cash (reset by Rebirth, 30 s minimum history), no offline purchases or Rebirth). Threshold 5M × 1.02^n, balanced skills and buyer, chamber = the best unlocked one at every Rebirth (hit-rate heuristic). Fresh save starts in The Box. "Tree %" = Cores spent on the tree / full tree cost.

### Brief (5 min/day, one session)

| day | Rebirths | chamber | lifetime Cores | available Cores | passive × | ranks | Starting Tier | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | box | 0 | 0 | ×1 | 0 | 0/12 | 0.0% | 0.0 | 0% | 0 | 0 | 0 | 0 |
| 7 | 2 | funnel | 40 | 0 | ×1 | 16 | 0/12 | 0.1% | 12.5 | 93% | 10 | 10 | 10 | 10 |
| 30 | 26 | tower | 1.38K | 46 | ×1.46 | 78 | 1/12 | 2.0% | 5.7 | 99% | 446 | 279 | 383 | 228 |
| 90 | 303 | tower | 11.74K | 44 | ×1.44 | 139 | 2/12 | 17.3% | 1.5 | 97% | 4.25K | 2.94K | 3.23K | 1.29K |
| 180 | 680 | tower | 42.48K | 2.21K | ×23.1 | 165 | 3/12 | 59.7% | 1.3 | 99% | 17.87K | 6.82K | 13.12K | 2.46K |
| 365 | 934 | tower | 87.72K | 15.28K | ×153 | 172 | 4/12 | 100.0% | 2.0 | 100% | 31.45K | 11.82K | 26.7K | 2.46K |

### Casual (15 min/day, one session)

| day | Rebirths | chamber | lifetime Cores | available Cores | passive × | ranks | Starting Tier | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | box | 0 | 0 | ×1 | 0 | 0/12 | 0.0% | 0.0 | 0% | 0 | 0 | 0 | 0 |
| 7 | 6 | funnel | 212 | 5 | ×1.05 | 37 | 0/12 | 0.3% | 17.3 | 97% | 57 | 49 | 57 | 44 |
| 30 | 105 | tower | 2.75K | 78 | ×1.78 | 98 | 1/12 | 4.0% | 4.3 | 94% | 878 | 712 | 646 | 433 |
| 90 | 598 | tower | 28.43K | 1.16K | ×12.6 | 158 | 3/12 | 40.4% | 2.3 | 98% | 11.92K | 4.95K | 7.93K | 2.46K |
| 180 | 846 | tower | 52.65K | 1.7K | ×18 | 168 | 3/12 | 75.5% | 3.2 | 99% | 25.11K | 6.82K | 16.55K | 2.46K |
| 365 | 1047 | tower | 70.97K | 4.87K | ×49.7 | 171 | 4/12 | 90.6% | 5.2 | 99% | 31.45K | 11.82K | 20.36K | 2.46K |

### Regular (30 min/day, one session)

| day | Rebirths | chamber | lifetime Cores | available Cores | passive × | ranks | Starting Tier | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | box | 0 | 0 | ×1 | 0 | 0/12 | 0.0% | 0.0 | 0% | 0 | 0 | 0 | 0 |
| 7 | 13 | funnel | 304 | 4 | ×1.04 | 44 | 0/12 | 0.4% | 15.4 | 92% | 99 | 61 | 84 | 56 |
| 30 | 231 | tower | 5.39K | 2 | ×1.02 | 118 | 1/12 | 8.0% | 3.9 | 93% | 2.05K | 1.13K | 1.4K | 810 |
| 90 | 624 | tower | 21.93K | 502 | ×6.02 | 153 | 2/12 | 31.8% | 4.3 | 98% | 8.44K | 3.7K | 6.82K | 2.46K |
| 180 | 847 | tower | 39.04K | 827 | ×9.27 | 164 | 3/12 | 56.7% | 6.3 | 98% | 17.87K | 6.82K | 11.06K | 2.46K |
| 365 | 1043 | tower | 51.88K | 937 | ×10.4 | 168 | 3/12 | 75.5% | 10.5 | 99% | 25.11K | 6.82K | 16.55K | 2.46K |

### Short sessions (3 × 10 min/day)

| day | Rebirths | chamber | lifetime Cores | available Cores | passive × | ranks | Starting Tier | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 1 | funnel | 10 | 0 | ×1 | 7 | 0/12 | 0.0% | 20.7 | 93% | 3 | 3 | 3 | 1 |
| 7 | 26 | tower | 800 | 12 | ×1.12 | 65 | 0/12 | 1.2% | 7.9 | 96% | 271 | 152 | 249 | 116 |
| 30 | 387 | tower | 12.4K | 286 | ×3.86 | 140 | 2/12 | 18.0% | 2.3 | 98% | 4.25K | 2.94K | 3.23K | 1.7K |
| 90 | 811 | tower | 41.6K | 1.33K | ×14.3 | 165 | 3/12 | 59.7% | 3.3 | 98% | 17.87K | 6.82K | 13.12K | 2.46K |
| 180 | 1065 | tower | 53.19K | 2.25K | ×23.5 | 168 | 3/12 | 75.5% | 5.1 | 99% | 25.11K | 6.82K | 16.55K | 2.46K |
| 365 | 1201 | tower | 56.35K | 1.6K | ×17 | 169 | 3/12 | 81.2% | 9.1 | 99% | 25.11K | 6.82K | 20.36K | 2.46K |

### Engaged (60 min/day)

| day | Rebirths | chamber | lifetime Cores | available Cores | passive × | ranks | Starting Tier | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | box | 0 | 0 | ×1 | 0 | 0/12 | 0.0% | 0.0 | 0% | 0 | 0 | 0 | 0 |
| 7 | 30 | tower | 455 | 10 | ×1.1 | 52 | 0/12 | 0.7% | 13.7 | 81% | 136 | 98 | 136 | 75 |
| 30 | 385 | tower | 8.31K | 228 | ×3.28 | 129 | 2/12 | 12.0% | 4.7 | 96% | 2.82K | 2.15K | 1.82K | 1.29K |
| 90 | 704 | tower | 22.16K | 736 | ×8.36 | 153 | 2/12 | 31.8% | 7.7 | 97% | 8.44K | 3.7K | 6.82K | 2.46K |
| 180 | 879 | tower | 32.5K | 253 | ×3.53 | 161 | 3/12 | 47.8% | 12.2 | 97% | 13.78K | 4.95K | 11.06K | 2.46K |
| 365 | 1058 | tower | 41.11K | 842 | ×9.42 | 165 | 3/12 | 59.7% | 20.6 | 98% | 17.87K | 6.82K | 13.12K | 2.46K |

### Two sessions (2 × 30 min/day)

| day | Rebirths | chamber | lifetime Cores | available Cores | passive × | ranks | Starting Tier | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 1 | funnel | 10 | 0 | ×1 | 7 | 0/12 | 0.0% | 32.1 | 49% | 3 | 3 | 3 | 1 |
| 7 | 54 | tower | 1.28K | 42 | ×1.42 | 76 | 1/12 | 1.8% | 7.8 | 94% | 395 | 279 | 332 | 228 |
| 30 | 478 | tower | 11.56K | 272 | ×3.72 | 138 | 2/12 | 16.7% | 3.8 | 94% | 4.25K | 2.94K | 2.81K | 1.29K |
| 90 | 743 | tower | 25.1K | 354 | ×4.54 | 156 | 2/12 | 36.7% | 7.2 | 97% | 10.65K | 3.7K | 7.93K | 2.46K |
| 180 | 955 | tower | 36.29K | 139 | ×2.39 | 163 | 3/12 | 53.6% | 11.3 | 98% | 15.81K | 6.82K | 11.06K | 2.46K |
| 365 | 1122 | tower | 40.81K | 540 | ×6.4 | 165 | 3/12 | 59.7% | 19.4 | 97% | 17.87K | 6.82K | 13.12K | 2.46K |

### Optimizer (120 min/day)

| day | Rebirths | chamber | lifetime Cores | available Cores | passive × | ranks | Starting Tier | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 3 | funnel | 30 | 2 | ×1.02 | 13 | 0/12 | 0.0% | 39.6 | 0% | 10 | 6 | 6 | 6 |
| 7 | 74 | tower | 776 | 20 | ×1.2 | 64 | 0/12 | 1.1% | 11.3 | 18% | 271 | 152 | 217 | 116 |
| 30 | 505 | tower | 9.39K | 47 | ×1.47 | 133 | 2/12 | 13.9% | 7.1 | 91% | 3.47K | 2.15K | 2.44K | 1.29K |
| 90 | 747 | tower | 18.25K | 357 | ×4.57 | 149 | 2/12 | 26.5% | 14.4 | 94% | 7.44K | 3.7K | 5.06K | 1.7K |
| 180 | 863 | tower | 22.98K | 455 | ×5.55 | 154 | 2/12 | 33.4% | 24.9 | 95% | 9.54K | 3.7K | 6.82K | 2.46K |
| 365 | 1031 | tower | 28.1K | 831 | ×9.31 | 158 | 3/12 | 40.4% | 42.4 | 96% | 11.92K | 4.95K | 7.93K | 2.46K |

