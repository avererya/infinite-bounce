# Prestige simulation (v0.3)

Simulated (perfect-reaction continuously-active buyer on the measured per-chamber hit tables), base threshold 5M × 1.02^n, fresh save in The Box with the 10-dollar new-game grant. Passive Core bonus = 1 + 0.01 × **available** Cores. **Simulated, not player data.** Chamber choice at every Rebirth: the unlocked chamber with the highest measured hit rate for a mid-game machine ("best"). Spend modes: aggressive (buy everything affordable), balanced (buy only purchases ≤ 20 % of the available Cores), hoard (never spend). Rebirth policies: immediate, x2 / x5 / x10 (Rebirth when the reward is 2× / 5× / 10× the minimum reward), rate (Rebirth when Cores per minute falls 8 % below its run best).

## Tree cost (Cores)

| Branch | Total |
|---|---|
| Income | 31.45K |
| Head Start | 6.82K |
| Engineering | 26.7K |
| Idle | 2.46K |
| **Whole tree except Starting Tier ranks 4–12** | **67.44K** |
| Starting Tier ranks 4–12 (growth ×4 per rank) | 436.9M |

## Core spending × Rebirth policy (balanced buyer, balanced skills, 100 Rebirths max; the v0.2.3 Funnel-only 300-Rebirth matrix is in prestige-sim-matrix-300.md)

| spend | Rebirth policy | Rebirths | total active time | active time to #100 | lifetime Cores @#100 | available @#100 | passive @#100 | ranks @#100 |
|---|---|---|---|---|---|---|---|---|
| aggressive | immediate | 100 | 41h 59m | 41h 59m | 500 | 14 | ×1.14 | 54 |
| aggressive | x2 | 100 | 47h 19m | 47h 19m | 1K | 33 | ×1.33 | 70 |
| aggressive | x5 | 100 | 52h 48m | 52h 48m | 2.77K | 7 | ×1.07 | 99 |
| aggressive | x10 | 100 | 60h 40m | 60h 40m | 6K | 185 | ×2.85 | 120 |
| aggressive | rate | 100 | 45h 53m | 45h 53m | 500 | 14 | ×1.14 | 54 |
| balanced | immediate | 100 | 35h 32m | 35h 32m | 500 | 93 | ×1.93 | 50 |
| balanced | x2 | 100 | 37h 19m | 37h 19m | 1K | 177 | ×2.77 | 66 |
| balanced | x5 | 100 | 36h 7m | 36h 7m | 2.73K | 418 | ×5.18 | 94 |
| balanced | x10 | 100 | 37h 37m | 37h 37m | 5.85K | 836 | ×9.36 | 116 |
| balanced | rate | 100 | 38h 53m | 38h 53m | 500 | 93 | ×1.93 | 50 |
| hoard | immediate | 100 | 50h 31m | 50h 31m | 500 | 500 | ×6 | 0 |
| hoard | x2 | 100 | 53h 43m | 53h 43m | 1K | 1K | ×11 | 0 |
| hoard | x5 | 100 | 54h 59m | 54h 59m | 2.5K | 2.5K | ×26 | 0 |
| hoard | x10 | 100 | 59h 45m | 59h 45m | 5K | 5K | ×51 | 0 |
| hoard | rate | 100 | 55h 10m | 55h 10m | 500 | 500 | ×6 | 0 |

## Headline campaigns (milestones up to #300)

### aggressive spending · immediate Rebirth

| Rebirth | chamber | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | box | 1h 43m | $5M | 5 | 5 | 1 | 4 | ×1.01 | 4 | T5 | $0.09/s | $2.22K/s | $3.7K | 0.05 |
| #5 | funnel | 37m 32s | $5.41M | 5 | 25 | 1 | 24 | ×1.01 | 12 | T5 | $0.63/s | $5.76K/s | $15.49K | 0.09 |
| #10 | funnel | 33m 51s | $5.98M | 5 | 50 | 0 | 50 | ×1 | 18 | T5 | $1.37/s | $6.65K/s | $19.17K | 0.11 |
| #25 | hourglass | 30m 26s | $8.04M | 5 | 125 | 2 | 123 | ×1.02 | 29 | T5 | $3.43/s | $11.16K/s | $55.19K | 0.14 |
| #50 | tower | 23m 49s | $13.19M | 5 | 250 | 7 | 243 | ×1.07 | 40 | T5 | $6.38/s | $24.87K/s | $185.54K | 0.16 |
| #100 | tower | 18m 51s | $35.51M | 5 | 500 | 14 | 486 | ×1.14 | 54 | T5 | $15.8/s | $82.68K/s | $640.58K | 0.2 |
| #200 | tower | 22m 31s | $257.28M | 5 | 1K | 33 | 967 | ×1.33 | 70 | T6 | $45/s | $378.76K/s | $2.45M | 0.22 |

### balanced spending · x5 Rebirth

| Rebirth | chamber | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | box | 5h 4m | $5M | 25 | 25 | 13 | 12 | ×1.13 | 8 | T6 | $0.09/s | $21.18K/s | $5.27K | 0.08 |
| #5 | funnel | 1h 15m | $5.41M | 25 | 125 | 32 | 93 | ×1.32 | 25 | T6 | $2.52/s | $74.96K/s | $88.87K | 0.18 |
| #10 | funnel | 48m 58s | $5.98M | 25 | 250 | 54 | 196 | ×1.54 | 36 | T6 | $7.93/s | $117.97K/s | $179.33K | 0.26 |
| #25 | hourglass | 25m 13s | $8.04M | 25 | 625 | 95 | 530 | ×1.95 | 56 | T6 | $39.7/s | $288.15K/s | $1.17M | 0.42 |
| #50 | tower | 10m 39s | $13.19M | 25 | 1.25K | 201 | 1.05K | ×3.01 | 72 | T6 | $105/s | $1.07M/s | $6.06M | 0.7 |
| #100 | tower | 6m 6s | $35.51M | 30 | 2.73K | 418 | 2.32K | ×5.18 | 94 | T6 | $7.17K/s | $6.08M/s | $552.68M | 1.26 |
| #200 | tower | 5m 7s | $257.28M | 35 | 5.86K | 846 | 5.01K | ×9.46 | 116 | T6 | $50.92K/s | $40.72M/s | $4.88B | 2.17 |

### hoard spending · x5 Rebirth

| Rebirth | chamber | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | box | 5h 4m | $5M | 25 | 25 | 25 | 0 | ×1.25 | 0 | T6 | $0.09/s | $21.18K/s | $3.47K | 0.08 |
| #5 | funnel | 1h 43m | $5.41M | 25 | 125 | 125 | 0 | ×2.25 | 0 | T6 | $0.77/s | $55.05K/s | $6.24K | 0.15 |
| #10 | funnel | 1h 6m | $5.98M | 25 | 250 | 250 | 0 | ×3.5 | 0 | T6 | $1.25/s | $90.76K/s | $9.71K | 0.21 |
| #25 | hourglass | 36m 38s | $8.04M | 25 | 625 | 625 | 0 | ×7.25 | 0 | T6 | $0.86/s | $210.49K/s | $8.22K | 0.33 |
| #50 | tower | 19m 22s | $13.19M | 25 | 1.25K | 1.25K | 0 | ×13.5 | 0 | T6 | $2.09/s | $772.3K/s | $15.31K | 0.5 |
| #100 | tower | 14m 31s | $35.51M | 25 | 2.5K | 2.5K | 0 | ×26 | 0 | T6 | $4.06/s | $3.02M/s | $29.48K | 0.76 |
| #200 | tower | 19m 21s | $257.28M | 25 | 5K | 5K | 0 | ×51 | 0 | T6 | $7.99/s | $9.66M/s | $57.83K | 1.03 |

### balanced spending · x10 Rebirth

| Rebirth | chamber | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | box | 8h 34m | $5M | 50 | 50 | 18 | 32 | ×1.18 | 14 | T6 | $0.09/s | $50.45K/s | $10.84K | 0.1 |
| #5 | funnel | 1h 37m | $5.41M | 50 | 250 | 54 | 196 | ×1.54 | 36 | T6 | $5.42/s | $239.98K/s | $179.33K | 0.25 |
| #10 | funnel | 49m 33s | $5.98M | 50 | 500 | 93 | 407 | ×1.93 | 50 | T6 | $17.8/s | $513.24K/s | $753.26K | 0.38 |
| #25 | hourglass | 19m 24s | $8.04M | 50 | 1.25K | 201 | 1.05K | ×3.01 | 72 | T6 | $132/s | $1.48M/s | $6.06M | 0.71 |
| #50 | tower | 7m 31s | $13.19M | 60 | 2.73K | 413 | 2.32K | ×5.13 | 94 | T6 | $6.66K/s | $7.08M/s | $547.35M | 1.36 |
| #100 | tower | 3m 52s | $35.51M | 70 | 5.85K | 836 | 5.01K | ×9.36 | 116 | T6 | $48.4K/s | $26.41M/s | $4.83B | 2.59 |
| #200 | tower | 1m 34s | $257.28M | 70 | 12.85K | 1.97K | 10.88K | ×20.7 | 137 | T7 | $1.51M/s | $359.77M/s | $168.35B | 5.2 |


## Chamber selection strategies (balanced buyer, balanced skills, balanced spending, x5, 100 Rebirths)

box = always The Box · funnel = Funnel once unlocked · latest = newest unlocked chamber · best = highest mid-game hit rate.

| chamber strategy | Rebirths | total active time | active time to #100 | lifetime Cores @#100 | available @#100 | passive @#100 | ranks @#100 |
|---|---|---|---|---|---|---|---|
| box | 100 | 52h 18m | 52h 18m | 2.73K | 418 | ×5.18 | 94 |
| funnel | 100 | 38h 16m | 38h 16m | 2.73K | 418 | ×5.18 | 94 |
| latest | 100 | 45h 27m | 45h 27m | 2.73K | 418 | ×5.18 | 94 |
| best | 100 | 36h 7m | 36h 7m | 2.73K | 418 | ×5.18 | 94 |

## Starting Tier price growth (balanced buyer, balanced skills, balanced spending, x5, chamber best, 300 Rebirths)

Variants of the cost of ranks 4–12 (ranks 1–3 stay 50 / 250 / 1,250). "none" = the node stays at 3 ranks. The question is whether buying further ranks is ever worth the Cores (each Core spent also removes 1 % passive income).

| variant | rank 12 total price | Rebirths | active time | Starting Tier rank reached | lifetime Cores | available | passive × | ranks |
|---|---|---|---|---|---|---|---|---|
| none (3 ranks) | 1.55K | 300 | 52h 48m | 2 | 9.36K | 1.28K | ×13.8 | 129 |
| 3× | 36.91M | 300 | 52h 48m | 2 | 9.36K | 1.28K | ×13.8 | 129 |
| 4× (shipped) | 436.91M | 300 | 52h 48m | 2 | 9.36K | 1.28K | ×13.8 | 129 |
| 5× | 3.05B | 300 | 52h 48m | 2 | 9.36K | 1.28K | ×13.8 | 129 |


## Purchase strategies (balanced skills, balanced spending, x5, chamber best)

### balanced-first buyer

| Rebirth | chamber | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | box | 5h 4m | $5M | 25 | 25 | 13 | 12 | ×1.13 | 8 | T6 | $0.09/s | $21.18K/s | $5.27K | 0.08 |
| #5 | funnel | 1h 15m | $5.41M | 25 | 125 | 32 | 93 | ×1.32 | 25 | T6 | $2.52/s | $74.96K/s | $88.87K | 0.18 |
| #10 | funnel | 48m 58s | $5.98M | 25 | 250 | 54 | 196 | ×1.54 | 36 | T6 | $7.93/s | $117.97K/s | $179.33K | 0.26 |
| #25 | hourglass | 25m 13s | $8.04M | 25 | 625 | 95 | 530 | ×1.95 | 56 | T6 | $39.7/s | $288.15K/s | $1.17M | 0.42 |
| #50 | tower | 10m 39s | $13.19M | 25 | 1.25K | 201 | 1.05K | ×3.01 | 72 | T6 | $105/s | $1.07M/s | $6.06M | 0.7 |
| #100 | tower | 6m 6s | $35.51M | 30 | 2.73K | 418 | 2.32K | ×5.18 | 94 | T6 | $7.17K/s | $6.08M/s | $552.68M | 1.26 |

### merge-first buyer

| Rebirth | chamber | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | box | 5h 39m | $5M | 25 | 25 | 13 | 12 | ×1.13 | 8 | T6 | $0.09/s | $20.77K/s | $5.27K | 0.07 |
| #5 | funnel | 1h 48m | $5.41M | 25 | 125 | 32 | 93 | ×1.32 | 25 | T6 | $2.52/s | $72.74K/s | $88.87K | 0.15 |
| #10 | funnel | 1h 21m | $5.98M | 25 | 250 | 54 | 196 | ×1.54 | 36 | T6 | $7.93/s | $109.45K/s | $179.33K | 0.19 |
| #25 | hourglass | 58m 5s | $8.04M | 25 | 625 | 95 | 530 | ×1.95 | 56 | T6 | $39.7/s | $243.3K/s | $1.17M | 0.27 |
| #50 | tower | 46m 54s | $13.19M | 25 | 1.25K | 201 | 1.05K | ×3.01 | 72 | T6 | $105/s | $546.29K/s | $6.06M | 0.35 |
| #100 | tower | 28m 44s | $35.51M | 30 | 2.73K | 418 | 2.32K | ×5.18 | 94 | T6 | $7.17K/s | $2.14M/s | $552.68M | 0.49 |

### balls-first buyer

| Rebirth | chamber | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | box | 5h 39m | $5M | 25 | 25 | 13 | 12 | ×1.13 | 8 | T6 | $0.09/s | $21.22K/s | $5.27K | 0.07 |
| #5 | funnel | 1h 38m | $5.41M | 25 | 125 | 32 | 93 | ×1.32 | 25 | T6 | $2.52/s | $71.74K/s | $88.87K | 0.15 |
| #10 | funnel | 1h 10m | $5.98M | 25 | 250 | 54 | 196 | ×1.54 | 36 | T6 | $7.93/s | $113.03K/s | $179.33K | 0.2 |
| #25 | hourglass | 47m 20s | $8.04M | 25 | 625 | 95 | 530 | ×1.95 | 56 | T6 | $39.7/s | $247.01K/s | $1.17M | 0.3 |
| #50 | tower | 31m 0s | $13.19M | 25 | 1.25K | 201 | 1.05K | ×3.01 | 72 | T6 | $105/s | $770.18K/s | $6.06M | 0.43 |
| #100 | tower | 19m 44s | $35.51M | 30 | 2.73K | 418 | 2.32K | ×5.18 | 94 | T6 | $7.17K/s | $2.76M/s | $552.68M | 0.64 |

### pads-first buyer

| Rebirth | chamber | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | box | 5h 3m | $5M | 25 | 25 | 13 | 12 | ×1.13 | 8 | T6 | $0.09/s | $21.18K/s | $5.27K | 0.08 |
| #5 | funnel | 1h 16m | $5.41M | 25 | 125 | 32 | 93 | ×1.32 | 25 | T6 | $2.52/s | $74.96K/s | $88.87K | 0.18 |
| #10 | funnel | 50m 2s | $5.98M | 25 | 250 | 54 | 196 | ×1.54 | 36 | T6 | $7.93/s | $117.97K/s | $179.33K | 0.25 |
| #25 | hourglass | 26m 17s | $8.04M | 25 | 625 | 95 | 530 | ×1.95 | 56 | T6 | $39.7/s | $248.77K/s | $1.17M | 0.42 |
| #50 | tower | 11m 52s | $13.19M | 25 | 1.25K | 201 | 1.05K | ×3.01 | 72 | T6 | $105/s | $881.05K/s | $6.06M | 0.68 |
| #100 | tower | 6m 58s | $35.51M | 30 | 2.73K | 418 | 2.32K | ×5.18 | 94 | T6 | $7.17K/s | $6.51M/s | $552.68M | 1.19 |

### padlevels-first buyer

| Rebirth | chamber | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | box | 5h 0m | $5M | 25 | 25 | 13 | 12 | ×1.13 | 8 | T6 | $0.09/s | $21.18K/s | $5.27K | 0.08 |
| #5 | funnel | 1h 10m | $5.41M | 25 | 125 | 32 | 93 | ×1.32 | 25 | T6 | $2.52/s | $74.96K/s | $88.87K | 0.19 |
| #10 | funnel | 47m 46s | $5.98M | 25 | 250 | 54 | 196 | ×1.54 | 36 | T6 | $7.93/s | $117.97K/s | $179.33K | 0.27 |
| #25 | hourglass | 26m 7s | $8.04M | 25 | 625 | 95 | 530 | ×1.95 | 56 | T6 | $39.7/s | $323.57K/s | $1.17M | 0.43 |
| #50 | tower | 13m 59s | $13.19M | 25 | 1.25K | 201 | 1.05K | ×3.01 | 72 | T6 | $105/s | $1.44M/s | $6.06M | 0.68 |
| #100 | tower | 10m 14s | $35.51M | 30 | 2.73K | 418 | 2.32K | ×5.18 | 94 | T6 | $7.17K/s | $7.21M/s | $552.68M | 1.13 |

## Skill policies (balanced buyer, balanced spending, x5, chamber best)

### income skills

| Rebirth | chamber | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | box | 5h 4m | $5M | 25 | 25 | 19 | 6 | ×1.19 | 3 | T6 | $0.09/s | $21.18K/s | $5.32K | 0.08 |
| #5 | funnel | 54m 1s | $5.41M | 25 | 125 | 56 | 69 | ×1.56 | 11 | T6 | $1.44/s | $106.29K/s | $13K | 0.21 |
| #10 | funnel | 25m 42s | $5.98M | 25 | 250 | 92 | 158 | ×1.92 | 16 | T6 | $3.11/s | $283.8K/s | $25K | 0.33 |
| #25 | hourglass | 12m 39s | $8.04M | 30 | 630 | 235 | 395 | ×3.35 | 23 | T6 | $2.6/s | $681.98K/s | $26.38K | 0.63 |
| #50 | tower | 4m 26s | $13.19M | 30 | 1.38K | 407 | 973 | ×5.07 | 31 | T6 | $9.09/s | $3.35M/s | $66.27K | 1.19 |
| #100 | tower | 2m 28s | $35.51M | 35 | 3K | 949 | 2.05K | ×10.5 | 38 | T6 | $25.5/s | $17.34M/s | $190.21K | 2.28 |

### headstart skills

| Rebirth | chamber | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | box | 5h 4m | $5M | 25 | 25 | 19 | 6 | ×1.19 | 3 | T6 | $0.09/s | $21.18K/s | $3.3K | 0.08 |
| #5 | funnel | 2h 12m | $5.41M | 25 | 125 | 64 | 61 | ×1.64 | 10 | T6 | $2.3/s | $41.58K/s | $30.07K | 0.14 |
| #10 | funnel | 1h 38m | $5.98M | 25 | 250 | 130 | 120 | ×2.3 | 13 | T6 | $8.04/s | $57.28K/s | $64.92K | 0.17 |
| #25 | hourglass | 49m 9s | $8.04M | 25 | 625 | 287 | 338 | ×3.87 | 18 | T6 | $78.3/s | $102.16K/s | $667.31K | 0.25 |
| #50 | tower | 27m 10s | $13.19M | 25 | 1.25K | 538 | 712 | ×6.38 | 24 | T6 | $1.27K/s | $348.81K/s | $9.53M | 0.38 |
| #100 | tower | 20m 27s | $35.51M | 25 | 2.5K | 1.15K | 1.35K | ×12.5 | 28 | T6 | $4.5K/s | $1.66M/s | $33.09M | 0.56 |

### engineering skills

| Rebirth | chamber | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | box | 5h 4m | $5M | 25 | 25 | 19 | 6 | ×1.19 | 3 | T6 | $0.09/s | $21.18K/s | $3.3K | 0.08 |
| #5 | funnel | 2h 12m | $5.41M | 25 | 125 | 56 | 69 | ×1.56 | 11 | T6 | $0.59/s | $43.01K/s | $4.33K | 0.14 |
| #10 | funnel | 1h 50m | $5.98M | 25 | 250 | 114 | 136 | ×2.14 | 15 | T6 | $0.73/s | $52.77K/s | $5.94K | 0.17 |
| #25 | hourglass | 1h 17m | $8.04M | 25 | 625 | 242 | 383 | ×3.42 | 22 | T6 | $0.39/s | $82.78K/s | $3.88K | 0.22 |
| #50 | tower | 46m 35s | $13.19M | 25 | 1.25K | 415 | 835 | ×5.15 | 28 | T6 | $0.77/s | $317.6K/s | $5.84K | 0.31 |
| #100 | tower | 33m 14s | $35.51M | 25 | 2.5K | 899 | 1.6K | ×9.99 | 33 | T6 | $1.53/s | $1.15M/s | $11.33K | 0.43 |

### idle skills

| Rebirth | chamber | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | box | 5h 4m | $5M | 25 | 25 | 19 | 6 | ×1.19 | 3 | T6 | $0.09/s | $21.18K/s | $5.94K | 0.08 |
| #5 | funnel | 2h 12m | $5.41M | 25 | 125 | 69 | 56 | ×1.69 | 9 | T6 | $0.6/s | $42.94K/s | $19.34K | 0.14 |
| #10 | funnel | 1h 42m | $5.98M | 25 | 250 | 134 | 116 | ×2.34 | 12 | T6 | $0.81/s | $58.36K/s | $37.4K | 0.17 |
| #25 | hourglass | 1h 3m | $8.04M | 25 | 625 | 267 | 358 | ×3.67 | 17 | T6 | $0.5/s | $106.67K/s | $39.62K | 0.24 |
| #50 | tower | 37m 57s | $13.19M | 25 | 1.25K | 578 | 672 | ×6.78 | 20 | T6 | $1.03/s | $342.44K/s | $93.42K | 0.34 |
| #100 | tower | 27m 58s | $35.51M | 25 | 2.5K | 1.21K | 1.29K | ×13.1 | 23 | T6 | $2.03/s | $1.51M/s | $223.34K | 0.48 |

