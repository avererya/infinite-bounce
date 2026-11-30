# Merge profitability benchmark (v0.3.1)

MEASURED pad hits from the real physics (4 seeds × 40 s per run after an 8 s warm-up, all nine chambers), PRICED under the old 3× and the new 4.25× tier ratio. A merge replaces two balls of tier T by one ball of tier T+1 (so the machine has one ball less). "Total income change" is the relative change of machine income per second caused by the merge, over every (seed × choice of which ball is the merged one) sample; "merged ball vs the pair" = expected income of the merged ball divided by the income of the two balls it replaced. Positive = the merge paid for itself in income terms before counting its price.

## Uniform machines (all balls the same tier; physics is tier-independent)

| balls | pads | ratio | merge raises total income | mean change | median | worst 5 % | best 5 % | merged ball vs pair (mean) | machine hits/s before → after |
|---|---|---|---|---|---|---|---|---|---|
| 2 | 2 | 3× | 86 % | +54 % | +50 % | -18 % | +148 % | 1.54× | 0.6 → 0.3 |
| 2 | 2 | 4.25× | 97 % | +118 % | +113 % | +16 % | +251 % | 2.18× | 0.6 → 0.3 |
| 2 | all | 3× | 94 % | +74 % | +67 % | -40 % | +183 % | 1.74× | 3.5 → 2.0 |
| 2 | all | 4.25× | 94 % | +146 % | +137 % | -15 % | +300 % | 2.46× | 3.5 → 2.0 |
| 3 | 2 | 3× | 90 % | +28 % | +31 % | -11 % | +62 % | 1.44× | 1.0 → 0.6 |
| 3 | 2 | 4.25× | 99 % | +68 % | +72 % | +16 % | +113 % | 2.04× | 1.0 → 0.6 |
| 3 | all | 3× | 93 % | +35 % | +33 % | -1 % | +78 % | 1.52× | 5.3 → 3.6 |
| 3 | all | 4.25× | 100 % | +78 % | +76 % | +26 % | +135 % | 2.16× | 5.3 → 3.6 |
| 5 | 2 | 3× | 91 % | +19 % | +18 % | -3 % | +43 % | 1.48× | 1.7 → 1.4 |
| 5 | 2 | 4.25× | 100 % | +43 % | +43 % | +17 % | +77 % | 2.10× | 1.7 → 1.4 |
| 5 | all | 3× | 92 % | +21 % | +23 % | -8 % | +43 % | 1.52× | 8.4 → 6.9 |
| 5 | all | 4.25× | 99 % | +47 % | +48 % | +9 % | +74 % | 2.15× | 8.4 → 6.9 |
| 10 | 2 | 3× | 86 % | +9 % | +8 % | -3 % | +25 % | 1.48× | 3.7 → 3.3 |
| 10 | 2 | 4.25× | 99 % | +21 % | +20 % | +6 % | +41 % | 2.10× | 3.7 → 3.3 |
| 10 | all | 3× | 97 % | +12 % | +12 % | +1 % | +25 % | 1.52× | 15.8 → 14.5 |
| 10 | all | 4.25× | 99 % | +24 % | +24 % | +13 % | +39 % | 2.16× | 15.8 → 14.5 |
| 20 | 2 | 3× | 90 % | +6 % | +5 % | -2 % | +14 % | 1.51× | 7.8 → 7.4 |
| 20 | 2 | 4.25× | 99 % | +12 % | +12 % | +3 % | +23 % | 2.14× | 7.8 → 7.4 |
| 20 | all | 3× | 93 % | +5 % | +5 % | -1 % | +10 % | 1.50× | 29.3 → 27.9 |
| 20 | all | 4.25× | 100 % | +11 % | +11 % | +5 % | +17 % | 2.12× | 29.3 → 27.9 |
| 50 | 2 | 3× | 83 % | +3 % | +3 % | -2 % | +9 % | 1.52× | 19.1 → 18.9 |
| 50 | 2 | 4.25× | 94 % | +6 % | +5 % | -0 % | +13 % | 2.15× | 19.1 → 18.9 |
| 50 | all | 3× | 89 % | +2 % | +2 % | -1 % | +5 % | 1.50× | 63.7 → 62.6 |
| 50 | all | 4.25× | 99 % | +5 % | +5 % | +1 % | +8 % | 2.13× | 63.7 → 62.6 |
| 100 | 2 | 3× | 69 % | +4 % | +2 % | -8 % | +17 % | 1.54× | 17.6 → 17.8 |
| 100 | 2 | 4.25× | 74 % | +5 % | +4 % | -8 % | +24 % | 2.18× | 17.6 → 17.8 |
| 100 | all | 3× | 87 % | +1 % | +1 % | -1 % | +4 % | 1.51× | 104.7 → 104.0 |
| 100 | all | 4.25× | 95 % | +3 % | +3 % | -0 % | +6 % | 2.13× | 104.7 → 104.0 |

## Mixed-tier machines (random compositions tiers 1–6, the highest duplicated tier is merged)

| balls | pads | ratio | merge raises total income | mean change | median | worst 5 % | best 5 % | merged ball vs pair (mean) | machine hits/s before → after |
|---|---|---|---|---|---|---|---|---|---|
| 5 | 3 | 3× | 79 % | +20 % | +16 % | -15 % | +65 % | 1.49× | 2.3 → 1.8 |
| 5 | 3 | 4.25× | 83 % | +45 % | +35 % | -15 % | +135 % | 2.11× | 2.3 → 1.8 |
| 5 | all | 3× | 83 % | +25 % | +19 % | -11 % | +71 % | 1.52× | 8.4 → 6.9 |
| 5 | all | 4.25× | 88 % | +51 % | +37 % | -12 % | +143 % | 2.15× | 8.4 → 6.9 |
| 10 | 3 | 3× | 83 % | +28 % | +29 % | -17 % | +76 % | 1.48× | 4.8 → 4.2 |
| 10 | 3 | 4.25× | 86 % | +67 % | +71 % | -18 % | +153 % | 2.10× | 4.8 → 4.2 |
| 10 | all | 3× | 90 % | +32 % | +29 % | -5 % | +73 % | 1.52× | 15.8 → 14.5 |
| 10 | all | 4.25× | 90 % | +71 % | +68 % | -5 % | +148 % | 2.16× | 15.8 → 14.5 |
| 20 | 3 | 3× | 87 % | +24 % | +20 % | -10 % | +64 % | 1.49× | 10.4 → 9.8 |
| 20 | 3 | 4.25× | 97 % | +61 % | +56 % | +5 % | +133 % | 2.12× | 10.4 → 9.8 |
| 20 | all | 3× | 94 % | +22 % | +23 % | -4 % | +46 % | 1.50× | 29.3 → 27.9 |
| 20 | all | 4.25× | 98 % | +59 % | +63 % | +11 % | +103 % | 2.12× | 29.3 → 27.9 |
| 50 | 3 | 3× | 77 % | +17 % | +15 % | -17 % | +62 % | 1.50× | 26.8 → 26.3 |
| 50 | 3 | 4.25× | 89 % | +46 % | +38 % | -10 % | +131 % | 2.12× | 26.8 → 26.3 |
| 50 | all | 3× | 91 % | +15 % | +14 % | -3 % | +35 % | 1.50× | 63.7 → 62.6 |
| 50 | all | 4.25× | 99 % | +42 % | +38 % | +9 % | +87 % | 2.13× | 63.7 → 62.6 |

## Per chamber (uniform machines, all ball counts and both pad settings pooled)

| chamber | ratio | merge raises total income | mean change | worst 5 % | merged ball vs pair |
|---|---|---|---|---|---|
| The Box | 3× | 87 % | +4 % | -1 % | 1.48× |
| The Box | 4.25× | 95 % | +8 % | +0 % | 2.10× |
| The Funnel | 3× | 95 % | +4 % | +0 % | 1.50× |
| The Funnel | 4.25× | 99 % | +8 % | +1 % | 2.13× |
| The Bowl | 3× | 93 % | +5 % | -1 % | 1.52× |
| The Bowl | 4.25× | 95 % | +9 % | +0 % | 2.16× |
| The Hexagon | 3× | 83 % | +6 % | -5 % | 1.53× |
| The Hexagon | 4.25× | 91 % | +10 % | -5 % | 2.17× |
| The Diamond | 3× | 81 % | +4 % | -7 % | 1.53× |
| The Diamond | 4.25× | 86 % | +8 % | -7 % | 2.17× |
| The Hourglass | 3× | 70 % | +4 % | -4 % | 1.58× |
| The Hourglass | 4.25× | 82 % | +8 % | -3 % | 2.24× |
| The Tower | 3× | 67 % | +3 % | -11 % | 1.49× |
| The Tower | 4.25× | 76 % | +7 % | -11 % | 2.11× |
| The Trapezoid | 3× | 82 % | +4 % | -1 % | 1.56× |
| The Trapezoid | 4.25× | 94 % | +8 % | -0 % | 2.20× |
| The Octagon | 3× | 89 % | +5 % | -1 % | 1.51× |
| The Octagon | 4.25× | 96 % | +9 % | +0 % | 2.15× |

## Overall

| machines | ratio | samples | merge raises total income | mean change | worst 5 % |
|---|---|---|---|---|---|
| uniform | 3× | 13176 | 82.9 % | +4 % | -3 % |
| uniform | 4.25× | 13176 | 90.4 % | +8 % | -2 % |
| mixed | 3× | 5832 | 85.4 % | +19 % | -11 % |
| mixed | 4.25× | 5832 | 93.6 % | +51 % | -3 % |

