# Casual-play simulation (v0.2.2)

Simulated daily-session players. During the session: perfect-reaction balanced buyer, Rebirth once the reward reaches 2× (x2, cautious) or 5× (x5, patient) the minimum reward — each profile is shown under both so only play time differs between rows. While away: the real offline rules (cap, efficiency, Idle Mastery, saved rate = income at the end of the session) with no offline purchases and no offline Rebirth. Threshold 10M × 1.02^Rebirths, skill policy balanced. **Simulated, not measured from players; real players are less efficient.** 180 days.

## Casual (15 min/day) — Rebirth policy x2 (Rebirth at 2× the minimum reward; cautious)

| day | Rebirths | lifetime Cores | ranks | tree % | active min / run | days / Rebirth | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 0 | 0 | 0.0% | 0.0 | - | 0% | 0 | 0 | 0 | 0 |
| 7 | 2 | 24 | 12 | 0.0% | 37.5 | 3.50 | 84% | 6 | 6 | 6 | 6 |
| 14 | 9 | 182 | 34 | 0.3% | 21.7 | 1.56 | 97% | 57 | 38 | 46 | 33 |
| 30 | 95 | 1.86K | 86 | 2.7% | 4.7 | 0.32 | 89% | 623 | 404 | 494 | 292 |
| 60 | 628 | 25.68K | 156 | 36.7% | 1.4 | 0.10 | 99% | 10.65K | 3.7K | 7.93K | 2.46K |
| 90 | 806 | 42.67K | 165 | 59.7% | 1.7 | 0.11 | 99% | 17.87K | 6.82K | 13.12K | 2.46K |
| 180 | 957 | 67K | 170 | 90.6% | 2.8 | 0.19 | 99% | 31.45K | 6.82K | 20.36K | 2.46K |

## Regular (30 min/day) — Rebirth policy x2 (Rebirth at 2× the minimum reward; cautious)

| day | Rebirths | lifetime Cores | ranks | tree % | active min / run | days / Rebirth | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 0 | 0 | 0.0% | 0.0 | - | 0% | 0 | 0 | 0 | 0 |
| 7 | 4 | 67 | 21 | 0.1% | 45.0 | 1.75 | 89% | 21 | 21 | 15 | 10 |
| 14 | 20 | 354 | 47 | 0.5% | 20.8 | 0.70 | 87% | 117 | 79 | 99 | 56 |
| 30 | 419 | 10.41K | 135 | 15.0% | 2.1 | 0.07 | 98% | 3.84K | 2.15K | 2.81K | 1.29K |
| 60 | 750 | 27.36K | 158 | 40.4% | 2.4 | 0.08 | 99% | 11.92K | 4.95K | 7.93K | 2.46K |
| 90 | 865 | 35.94K | 162 | 50.6% | 3.1 | 0.10 | 99% | 13.78K | 6.82K | 11.06K | 2.46K |
| 180 | 989 | 51.45K | 168 | 75.5% | 5.4 | 0.18 | 99% | 25.11K | 6.82K | 16.55K | 2.46K |

## Engaged (60 min/day) — Rebirth policy x2 (Rebirth at 2× the minimum reward; cautious)

| day | Rebirths | lifetime Cores | ranks | tree % | active min / run | days / Rebirth | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 0 | 0 | 0.0% | 0.0 | - | 0% | 0 | 0 | 0 | 0 |
| 7 | 10 | 137 | 30 | 0.2% | 41.1 | 0.70 | 73% | 46 | 28 | 36 | 23 |
| 14 | 91 | 1.37K | 78 | 2.0% | 9.2 | 0.15 | 85% | 446 | 279 | 383 | 228 |
| 30 | 631 | 14.24K | 143 | 20.4% | 2.8 | 0.05 | 96% | 5.39K | 2.94K | 3.77K | 1.7K |
| 60 | 791 | 22.26K | 153 | 31.8% | 4.5 | 0.08 | 97% | 8.44K | 3.7K | 6.82K | 2.46K |
| 90 | 872 | 27.04K | 157 | 38.5% | 6.2 | 0.10 | 97% | 10.65K | 4.95K | 7.93K | 2.46K |
| 180 | 1008 | 37.92K | 163 | 53.6% | 10.7 | 0.18 | 98% | 15.81K | 6.82K | 11.06K | 2.46K |

## Optimizer (120 min/day) — Rebirth policy x2 (Rebirth at 2× the minimum reward; cautious)

| day | Rebirths | lifetime Cores | ranks | tree % | active min / run | days / Rebirth | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 0 | 0 | 0.0% | 0.0 | - | 0% | 0 | 0 | 0 | 0 |
| 7 | 41 | 467 | 53 | 0.7% | 20.4 | 0.17 | 36% | 136 | 98 | 136 | 94 |
| 14 | 424 | 6.59K | 123 | 9.6% | 4.0 | 0.03 | 87% | 2.27K | 1.35K | 1.82K | 1.03K |
| 30 | 721 | 13.71K | 142 | 19.6% | 5.0 | 0.04 | 93% | 4.79K | 2.94K | 3.77K | 1.7K |
| 60 | 842 | 18.77K | 150 | 27.7% | 8.5 | 0.07 | 94% | 7.44K | 3.7K | 5.82K | 1.7K |
| 90 | 903 | 21.62K | 153 | 31.8% | 11.9 | 0.10 | 94% | 8.44K | 3.7K | 6.82K | 2.46K |
| 180 | 1021 | 29.04K | 159 | 42.3% | 21.0 | 0.18 | 96% | 11.92K | 4.95K | 9.21K | 2.46K |

## Casual (15 min/day) — Rebirth policy x5 (Rebirth at 5× the minimum reward; patient)

| day | Rebirths | lifetime Cores | ranks | tree % | active min / run | days / Rebirth | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 0 | 0 | 0.0% | 0.0 | - | 0% | 0 | 0 | 0 | 0 |
| 7 | 2 | 59 | 19 | 0.1% | 45.0 | 3.50 | 93% | 15 | 15 | 15 | 10 |
| 14 | 11 | 647 | 60 | 0.9% | 19.0 | 1.27 | 96% | 239 | 120 | 161 | 116 |
| 30 | 550 | 51.62K | 168 | 75.5% | 0.8 | 0.05 | 99% | 25.11K | 6.82K | 16.55K | 2.46K |
| 60 | 788 | 107.54K | 171 | 100.0% | 1.1 | 0.08 | 99% | 31.45K | 6.82K | 26.7K | 2.46K |
| 90 | 859 | 135.97K | 171 | 100.0% | 1.6 | 0.10 | 99% | 31.45K | 6.82K | 26.7K | 2.46K |
| 180 | 964 | 184.88K | 171 | 100.0% | 2.8 | 0.19 | 99% | 31.45K | 6.82K | 26.7K | 2.46K |

## Regular (30 min/day) — Rebirth policy x5 (Rebirth at 5× the minimum reward; patient)

| day | Rebirths | lifetime Cores | ranks | tree % | active min / run | days / Rebirth | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 0 | 0 | 0.0% | 0.0 | - | 0% | 0 | 0 | 0 | 0 |
| 7 | 3 | 129 | 29 | 0.2% | 60.0 | 2.33 | 88% | 36 | 28 | 36 | 23 |
| 14 | 120 | 6.6K | 123 | 9.6% | 3.5 | 0.12 | 94% | 2.27K | 1.35K | 1.82K | 1.03K |
| 30 | 723 | 59.29K | 169 | 81.2% | 1.2 | 0.04 | 98% | 25.11K | 6.82K | 20.36K | 2.46K |
| 60 | 850 | 86.83K | 171 | 100.0% | 2.1 | 0.07 | 99% | 31.45K | 6.82K | 26.7K | 2.46K |
| 90 | 911 | 103.64K | 171 | 100.0% | 3.0 | 0.10 | 99% | 31.45K | 6.82K | 26.7K | 2.46K |
| 180 | 1003 | 133.95K | 171 | 100.0% | 5.4 | 0.18 | 99% | 31.45K | 6.82K | 26.7K | 2.46K |

## Engaged (60 min/day) — Rebirth policy x5 (Rebirth at 5× the minimum reward; patient)

| day | Rebirths | lifetime Cores | ranks | tree % | active min / run | days / Rebirth | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 0 | 0 | 0.0% | 0.0 | - | 0% | 0 | 0 | 0 | 0 |
| 7 | 13 | 453 | 52 | 0.7% | 31.7 | 0.54 | 68% | 136 | 98 | 136 | 75 |
| 14 | 556 | 29.83K | 159 | 42.3% | 1.5 | 0.03 | 94% | 11.92K | 4.95K | 9.21K | 2.46K |
| 30 | 793 | 54.14K | 168 | 75.5% | 2.3 | 0.04 | 97% | 25.11K | 6.82K | 16.55K | 2.46K |
| 60 | 898 | 72.26K | 171 | 100.0% | 4.0 | 0.07 | 97% | 31.45K | 6.82K | 26.7K | 2.46K |
| 90 | 950 | 83.23K | 171 | 100.0% | 5.6 | 0.09 | 97% | 31.45K | 6.82K | 26.7K | 2.46K |
| 180 | 1040 | 103.72K | 171 | 100.0% | 10.3 | 0.17 | 98% | 31.45K | 6.82K | 26.7K | 2.46K |

## Optimizer (120 min/day) — Rebirth policy x5 (Rebirth at 5× the minimum reward; patient)

| day | Rebirths | lifetime Cores | ranks | tree % | active min / run | days / Rebirth | offline share of cash | Income | Head Start | Engineering | Idle |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 0 | 0 | 0 | 0.0% | 0.0 | - | 0% | 0 | 0 | 0 | 0 |
| 7 | 260 | 9.39K | 133 | 13.9% | 3.2 | 0.03 | 14% | 3.47K | 2.15K | 2.44K | 1.29K |
| 14 | 705 | 34.81K | 162 | 50.6% | 2.4 | 0.02 | 93% | 13.78K | 6.82K | 11.06K | 2.46K |
| 30 | 846 | 48.52K | 167 | 69.9% | 4.2 | 0.04 | 94% | 21.3K | 6.82K | 16.55K | 2.46K |
| 60 | 943 | 60.63K | 169 | 81.2% | 7.6 | 0.06 | 94% | 25.11K | 6.82K | 20.36K | 2.46K |
| 90 | 989 | 68.09K | 171 | 100.0% | 10.8 | 0.09 | 95% | 31.45K | 6.82K | 26.7K | 2.46K |
| 180 | 1079 | 84.88K | 171 | 100.0% | 19.9 | 0.17 | 96% | 31.45K | 6.82K | 26.7K | 2.46K |

