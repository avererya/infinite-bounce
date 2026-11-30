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
| aggressive | immediate | 100 | 16h 49m | 16h 49m | 500 | 14 | ×1.14 | 54 |
| aggressive | x2 | 100 | 17h 29m | 17h 29m | 1K | 33 | ×1.33 | 70 |
| aggressive | x5 | 100 | 15h 39m | 15h 39m | 2.77K | 7 | ×1.07 | 99 |
| aggressive | x10 | 100 | 15h 52m | 15h 52m | 6K | 185 | ×2.85 | 120 |
| aggressive | rate | 100 | 21h 34m | 21h 34m | 1.98B | 1.55B | ×15.47M | 180 |
| balanced | immediate | 100 | 14h 31m | 14h 31m | 500 | 93 | ×1.93 | 50 |
| balanced | x2 | 100 | 14h 4m | 14h 4m | 1K | 177 | ×2.77 | 66 |
| balanced | x5 | 100 | 11h 22m | 11h 22m | 2.73K | 418 | ×5.18 | 94 |
| balanced | x10 | 100 | 10h 15m | 10h 15m | 5.86K | 843 | ×9.43 | 116 |
| balanced | rate | 100 | 16h 32m | 16h 32m | 754.3Qa | 754.3Qa | ×7.54Qa | 180 |
| hoard | immediate | 100 | 21h 40m | 21h 40m | 500 | 500 | ×6 | 0 |
| hoard | x2 | 100 | 21h 0m | 21h 0m | 1K | 1K | ×11 | 0 |
| hoard | x5 | 100 | 17h 40m | 17h 40m | 2.5K | 2.5K | ×26 | 0 |
| hoard | x10 | 100 | 16h 44m | 16h 44m | 5K | 5K | ×51 | 0 |
| hoard | rate | 100 | 33h 21m | 33h 21m | 56.99K | 56.99K | ×570 | 0 |

## Headline campaigns (milestones up to #300)

### aggressive spending · immediate Rebirth

| Rebirth | chamber | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | box | 43m 9s | $5M | 5 | 5 | 1 | 4 | ×1.01 | 4 | T5 | $0.14/s | $7.19K/s | $3.7K | 0.12 |
| #5 | funnel | 16m 13s | $5.41M | 5 | 25 | 1 | 24 | ×1.01 | 12 | T5 | $0.63/s | $20.73K/s | $14.38K | 0.21 |
| #10 | funnel | 13m 51s | $5.98M | 5 | 50 | 0 | 50 | ×1 | 18 | T5 | $1.27/s | $27.6K/s | $17.8K | 0.26 |
| #25 | funnel | 11m 54s | $8.04M | 5 | 125 | 2 | 123 | ×1.02 | 29 | T5 | $3.35/s | $44.53K/s | $57.78K | 0.33 |
| #50 | tower | 9m 2s | $13.19M | 5 | 250 | 7 | 243 | ×1.07 | 40 | T5 | $6.43/s | $79.23K/s | $187.06K | 0.4 |
| #100 | tower | 7m 20s | $35.51M | 5 | 500 | 14 | 486 | ×1.14 | 54 | T5 | $14.8/s | $327.69K/s | $600.67K | 0.5 |
| #200 | tower | 6m 53s | $257.28M | 5 | 1K | 33 | 967 | ×1.33 | 70 | T6 | $50.3/s | $2.3M/s | $2.74M | 0.59 |

### balanced spending · x5 Rebirth

| Rebirth | chamber | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | box | 1h 34m | $5M | 25 | 25 | 13 | 12 | ×1.13 | 8 | T6 | $0.14/s | $106.78K/s | $5.27K | 0.26 |
| #5 | funnel | 23m 13s | $5.41M | 25 | 125 | 32 | 93 | ×1.32 | 25 | T6 | $2.38/s | $436.65K/s | $77.66K | 0.59 |
| #10 | funnel | 14m 42s | $5.98M | 25 | 250 | 54 | 196 | ×1.54 | 36 | T6 | $7.93/s | $693.62K/s | $179.33K | 0.83 |
| #25 | funnel | 7m 33s | $8.04M | 25 | 625 | 95 | 530 | ×1.95 | 56 | T6 | $33.3/s | $1.73M/s | $1.1M | 1.38 |
| #50 | tower | 3m 29s | $13.19M | 25 | 1.25K | 201 | 1.05K | ×3.01 | 72 | T6 | $118/s | $5.43M/s | $6.76M | 2.22 |
| #100 | tower | 2m 6s | $35.51M | 30 | 2.73K | 418 | 2.32K | ×5.18 | 94 | T6 | $9.41K/s | $28.7M/s | $724.55M | 4.01 |
| #200 | tower | 1m 17s | $257.28M | 35 | 5.86K | 846 | 5.01K | ×9.46 | 116 | T6 | $69.83K/s | $189.56M/s | $6.7B | 6.95 |

### hoard spending · x5 Rebirth

| Rebirth | chamber | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | box | 1h 34m | $5M | 25 | 25 | 25 | 0 | ×1.25 | 0 | T6 | $0.14/s | $106.78K/s | $3.47K | 0.26 |
| #5 | funnel | 31m 52s | $5.41M | 25 | 125 | 125 | 0 | ×2.25 | 0 | T6 | $0.77/s | $326.23K/s | $6.24K | 0.49 |
| #10 | funnel | 20m 52s | $5.98M | 25 | 250 | 250 | 0 | ×3.5 | 0 | T6 | $1.25/s | $545.84K/s | $9.71K | 0.66 |
| #25 | funnel | 11m 23s | $8.04M | 25 | 625 | 625 | 0 | ×7.25 | 0 | T6 | $2.7/s | $1.28M/s | $10.03K | 1.05 |
| #50 | tower | 6m 29s | $13.19M | 25 | 1.25K | 1.25K | 0 | ×13.5 | 0 | T6 | $2.55/s | $3.92M/s | $18.68K | 1.58 |
| #100 | tower | 4m 48s | $35.51M | 25 | 2.5K | 2.5K | 0 | ×26 | 0 | T6 | $4.95/s | $12.01M/s | $35.97K | 2.36 |
| #200 | tower | 5m 16s | $257.28M | 25 | 5K | 5K | 0 | ×51 | 0 | T6 | $9.75/s | $47.21M/s | $70.56K | 3.26 |

### balanced spending · x10 Rebirth

| Rebirth | chamber | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | box | 2h 16m | $5M | 50 | 50 | 18 | 32 | ×1.18 | 14 | T6 | $0.14/s | $249.48K/s | $10.84K | 0.37 |
| #5 | funnel | 25m 6s | $5.41M | 50 | 250 | 54 | 196 | ×1.54 | 36 | T6 | $4.74/s | $1.26M/s | $179.33K | 0.94 |
| #10 | funnel | 13m 36s | $5.98M | 50 | 500 | 93 | 407 | ×1.93 | 50 | T6 | $18.6/s | $2.57M/s | $716.98K | 1.44 |
| #25 | funnel | 5m 13s | $8.04M | 50 | 1.25K | 201 | 1.05K | ×3.01 | 72 | T6 | $109/s | $5.84M/s | $6.76M | 2.7 |
| #50 | tower | 2m 29s | $13.19M | 60 | 2.73K | 413 | 2.32K | ×5.13 | 94 | T6 | $8.73K/s | $34.04M/s | $717.55M | 5.07 |
| #100 | tower | 1m 0s | $35.51M | 70 | 5.86K | 843 | 5.01K | ×9.43 | 116 | T6 | $66.91K/s | $127.14M/s | $6.67B | 9.51 |
| #200 | tower | 15s | $257.28M | 71 | 12.99K | 1.7K | 11.29K | ×18 | 138 | T7 | $3.24M/s | $3.14B/s | $294.41B | 19.7 |


## Chamber selection strategies (balanced buyer, balanced skills, balanced spending, x5, 100 Rebirths)

box = always The Box · funnel = Funnel once unlocked · latest = newest unlocked chamber · best = highest mid-game hit rate.

| chamber strategy | Rebirths | total active time | active time to #100 | lifetime Cores @#100 | available @#100 | passive @#100 | ranks @#100 |
|---|---|---|---|---|---|---|---|
| box | 100 | 16h 18m | 16h 18m | 2.73K | 418 | ×5.18 | 94 |
| funnel | 100 | 11h 58m | 11h 58m | 2.73K | 418 | ×5.18 | 94 |
| latest | 100 | 14h 10m | 14h 10m | 2.73K | 418 | ×5.18 | 94 |
| best | 100 | 11h 22m | 11h 22m | 2.73K | 418 | ×5.18 | 94 |

## Starting Tier price growth (balanced buyer, balanced skills, balanced spending, x5, chamber best, 300 Rebirths)

Variants of the cost of ranks 4–12 (ranks 1–3 stay 50 / 250 / 1,250). "none" = the node stays at 3 ranks. The question is whether buying further ranks is ever worth the Cores (each Core spent also removes 1 % passive income).

| variant | rank 12 total price | Rebirths | active time | Starting Tier rank reached | lifetime Cores | available | passive × | ranks |
|---|---|---|---|---|---|---|---|---|
| none (3 ranks) | 1.55K | 300 | 15h 43m | 2 | 9.36K | 1.28K | ×13.8 | 129 |
| 3× | 36.91M | 300 | 15h 43m | 2 | 9.36K | 1.28K | ×13.8 | 129 |
| 4× (shipped) | 436.91M | 300 | 15h 43m | 2 | 9.36K | 1.28K | ×13.8 | 129 |
| 5× | 3.05B | 300 | 15h 43m | 2 | 9.36K | 1.28K | ×13.8 | 129 |


## Purchase strategies (balanced skills, balanced spending, x5, chamber best)

### balanced-first buyer

| Rebirth | chamber | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | box | 1h 34m | $5M | 25 | 25 | 13 | 12 | ×1.13 | 8 | T6 | $0.14/s | $106.78K/s | $5.27K | 0.26 |
| #5 | funnel | 23m 13s | $5.41M | 25 | 125 | 32 | 93 | ×1.32 | 25 | T6 | $2.38/s | $436.65K/s | $77.66K | 0.59 |
| #10 | funnel | 14m 42s | $5.98M | 25 | 250 | 54 | 196 | ×1.54 | 36 | T6 | $7.93/s | $693.62K/s | $179.33K | 0.83 |
| #25 | funnel | 7m 33s | $8.04M | 25 | 625 | 95 | 530 | ×1.95 | 56 | T6 | $33.3/s | $1.73M/s | $1.1M | 1.38 |
| #50 | tower | 3m 29s | $13.19M | 25 | 1.25K | 201 | 1.05K | ×3.01 | 72 | T6 | $118/s | $5.43M/s | $6.76M | 2.22 |
| #100 | tower | 2m 6s | $35.51M | 30 | 2.73K | 418 | 2.32K | ×5.18 | 94 | T6 | $9.41K/s | $28.7M/s | $724.55M | 4.01 |

### merge-first buyer

| Rebirth | chamber | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | box | 2h 6m | $5M | 25 | 25 | 13 | 12 | ×1.13 | 8 | T6 | $0.14/s | $95.62K/s | $5.27K | 0.2 |
| #5 | funnel | 55m 28s | $5.41M | 25 | 125 | 32 | 93 | ×1.32 | 25 | T6 | $2.38/s | $252.83K/s | $77.66K | 0.33 |
| #10 | funnel | 47m 28s | $5.98M | 25 | 250 | 54 | 196 | ×1.54 | 36 | T6 | $7.93/s | $318K/s | $179.33K | 0.39 |
| #25 | funnel | 40m 27s | $8.04M | 25 | 625 | 95 | 530 | ×1.95 | 56 | T6 | $33.3/s | $547.43K/s | $1.1M | 0.49 |
| #50 | tower | 34m 0s | $13.19M | 25 | 1.25K | 201 | 1.05K | ×3.01 | 72 | T6 | $118/s | $767.17K/s | $6.76M | 0.57 |
| #100 | tower | 17m 5s | $35.51M | 30 | 2.73K | 418 | 2.32K | ×5.18 | 94 | T6 | $9.41K/s | $2.14M/s | $724.55M | 0.76 |

### balls-first buyer

| Rebirth | chamber | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | box | 2h 5m | $5M | 25 | 25 | 13 | 12 | ×1.13 | 8 | T6 | $0.14/s | $104.41K/s | $5.27K | 0.2 |
| #5 | funnel | 45m 42s | $5.41M | 25 | 125 | 32 | 93 | ×1.32 | 25 | T6 | $2.38/s | $333.26K/s | $77.66K | 0.37 |
| #10 | funnel | 36m 30s | $5.98M | 25 | 250 | 54 | 196 | ×1.54 | 36 | T6 | $7.93/s | $470.95K/s | $179.33K | 0.46 |
| #25 | funnel | 27m 39s | $8.04M | 25 | 625 | 95 | 530 | ×1.95 | 56 | T6 | $33.3/s | $766.05K/s | $1.1M | 0.62 |
| #50 | tower | 23m 17s | $13.19M | 25 | 1.25K | 201 | 1.05K | ×3.01 | 72 | T6 | $118/s | $921.79K/s | $6.76M | 0.78 |
| #100 | tower | 12m 6s | $35.51M | 30 | 2.73K | 418 | 2.32K | ×5.18 | 94 | T6 | $9.41K/s | $3.61M/s | $724.55M | 1.05 |

### pads-first buyer

| Rebirth | chamber | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | box | 1h 35m | $5M | 25 | 25 | 13 | 12 | ×1.13 | 8 | T6 | $0.14/s | $106.78K/s | $5.27K | 0.26 |
| #5 | funnel | 23m 16s | $5.41M | 25 | 125 | 32 | 93 | ×1.32 | 25 | T6 | $2.38/s | $375.52K/s | $77.66K | 0.58 |
| #10 | funnel | 15m 29s | $5.98M | 25 | 250 | 54 | 196 | ×1.54 | 36 | T6 | $7.93/s | $588.64K/s | $179.33K | 0.81 |
| #25 | funnel | 8m 44s | $8.04M | 25 | 625 | 95 | 530 | ×1.95 | 56 | T6 | $33.3/s | $1.41M/s | $1.1M | 1.33 |
| #50 | tower | 6m 6s | $13.19M | 25 | 1.25K | 201 | 1.05K | ×3.01 | 72 | T6 | $118/s | $4.41M/s | $6.76M | 1.99 |
| #100 | tower | 4m 34s | $35.51M | 30 | 2.73K | 418 | 2.32K | ×5.18 | 94 | T6 | $9.41K/s | $14.34M/s | $724.55M | 3.13 |

### padlevels-first buyer

| Rebirth | chamber | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | box | 1h 32m | $5M | 25 | 25 | 13 | 12 | ×1.13 | 8 | T6 | $0.14/s | $106.78K/s | $5.27K | 0.27 |
| #5 | funnel | 21m 37s | $5.41M | 25 | 125 | 32 | 93 | ×1.32 | 25 | T6 | $2.38/s | $441.79K/s | $77.66K | 0.62 |
| #10 | funnel | 15m 3s | $5.98M | 25 | 250 | 54 | 196 | ×1.54 | 36 | T6 | $7.93/s | $758.97K/s | $179.33K | 0.88 |
| #25 | funnel | 10m 38s | $8.04M | 25 | 625 | 95 | 530 | ×1.95 | 56 | T6 | $33.3/s | $1.99M/s | $1.1M | 1.32 |
| #50 | tower | 6m 42s | $13.19M | 25 | 1.25K | 201 | 1.05K | ×3.01 | 72 | T6 | $118/s | $6.6M/s | $6.76M | 1.83 |
| #100 | tower | 7m 46s | $35.51M | 30 | 2.73K | 418 | 2.32K | ×5.18 | 94 | T6 | $9.41K/s | $14.99M/s | $724.55M | 2.7 |

## Skill policies (balanced buyer, balanced spending, x5, chamber best)

### income skills

| Rebirth | chamber | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | box | 1h 34m | $5M | 25 | 25 | 19 | 6 | ×1.19 | 3 | T6 | $0.14/s | $106.78K/s | $5.32K | 0.26 |
| #5 | funnel | 17m 31s | $5.41M | 25 | 125 | 56 | 69 | ×1.56 | 11 | T6 | $1.44/s | $629.66K/s | $13K | 0.66 |
| #10 | funnel | 8m 58s | $5.98M | 25 | 250 | 92 | 158 | ×1.92 | 16 | T6 | $3.11/s | $1.42M/s | $25K | 1.02 |
| #25 | funnel | 4m 13s | $8.04M | 30 | 630 | 235 | 395 | ×3.35 | 23 | T6 | $8.16/s | $4.19M/s | $32.19K | 1.91 |
| #50 | tower | 1m 48s | $13.19M | 30 | 1.38K | 407 | 973 | ×5.07 | 31 | T6 | $11.1/s | $17.21M/s | $80.85K | 3.51 |
| #100 | tower | 51s | $35.51M | 36 | 3.01K | 961 | 2.05K | ×10.6 | 38 | T6 | $31.5/s | $88.98M/s | $234.71K | 6.67 |

### headstart skills

| Rebirth | chamber | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | box | 1h 34m | $5M | 25 | 25 | 19 | 6 | ×1.19 | 3 | T6 | $0.14/s | $106.78K/s | $3.3K | 0.26 |
| #5 | funnel | 40m 28s | $5.41M | 25 | 125 | 64 | 61 | ×1.64 | 10 | T6 | $2.01/s | $208.91K/s | $31.41K | 0.45 |
| #10 | funnel | 28m 6s | $5.98M | 25 | 250 | 130 | 120 | ×2.3 | 13 | T6 | $7.57/s | $341.8K/s | $61.15K | 0.57 |
| #25 | funnel | 10m 56s | $8.04M | 25 | 625 | 287 | 338 | ×3.87 | 18 | T6 | $101/s | $634.68K/s | $821.46K | 0.88 |
| #50 | tower | 6m 22s | $13.19M | 25 | 1.25K | 538 | 712 | ×6.38 | 24 | T6 | $1.67K/s | $1.87M/s | $12.49M | 1.39 |
| #100 | tower | 5m 21s | $35.51M | 25 | 2.5K | 1.15K | 1.35K | ×12.5 | 28 | T6 | $6.39K/s | $6.49M/s | $46.93M | 2.11 |

### engineering skills

| Rebirth | chamber | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | box | 1h 34m | $5M | 25 | 25 | 19 | 6 | ×1.19 | 3 | T6 | $0.14/s | $106.78K/s | $3.3K | 0.26 |
| #5 | funnel | 41m 26s | $5.41M | 25 | 125 | 56 | 69 | ×1.56 | 11 | T6 | $0.59/s | $213.83K/s | $4.33K | 0.44 |
| #10 | funnel | 33m 29s | $5.98M | 25 | 250 | 114 | 136 | ×2.14 | 15 | T6 | $0.73/s | $310.58K/s | $5.94K | 0.53 |
| #25 | funnel | 21m 36s | $8.04M | 25 | 625 | 242 | 383 | ×3.42 | 22 | T6 | $1.22/s | $576K/s | $4.73K | 0.74 |
| #50 | tower | 14m 12s | $13.19M | 25 | 1.25K | 415 | 835 | ×5.15 | 28 | T6 | $0.94/s | $1.56M/s | $7.12K | 1.02 |
| #100 | tower | 9m 45s | $35.51M | 25 | 2.5K | 899 | 1.6K | ×9.99 | 33 | T6 | $1.87/s | $5.17M/s | $13.82K | 1.43 |

### idle skills

| Rebirth | chamber | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | box | 1h 34m | $5M | 25 | 25 | 19 | 6 | ×1.19 | 3 | T6 | $0.14/s | $106.78K/s | $5.94K | 0.26 |
| #5 | funnel | 41m 38s | $5.41M | 25 | 125 | 69 | 56 | ×1.69 | 9 | T6 | $0.6/s | $216.61K/s | $19.34K | 0.44 |
| #10 | funnel | 31m 10s | $5.98M | 25 | 250 | 134 | 116 | ×2.34 | 12 | T6 | $0.81/s | $351.02K/s | $37.4K | 0.55 |
| #25 | funnel | 18m 3s | $8.04M | 25 | 625 | 267 | 358 | ×3.67 | 17 | T6 | $1.57/s | $744.75K/s | $48.34K | 0.79 |
| #50 | tower | 11m 52s | $13.19M | 25 | 1.25K | 578 | 672 | ×6.78 | 20 | T6 | $1.25/s | $1.93M/s | $113.97K | 1.1 |
| #100 | tower | 8m 33s | $35.51M | 25 | 2.5K | 1.21K | 1.29K | ×13.1 | 23 | T6 | $2.47/s | $5.91M/s | $272.48K | 1.57 |

