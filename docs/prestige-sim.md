# Prestige simulation (v0.2.3)

Simulated (perfect-reaction continuously-active buyer on the measured hit table), base threshold 15M × 1.02^n. Passive Core bonus = 1 + 0.01 × **available** Cores. **Simulated, not player data.** Spend modes: aggressive (buy everything affordable), balanced (buy only purchases ≤ 20 % of the available Cores), hoard (never spend). Rebirth policies: immediate, x2 / x5 / x10 (Rebirth when the reward is 2× / 5× / 10× the minimum reward), rate (Rebirth when Cores per minute falls 8 % below its run best).

## Tree cost (Cores)

| Branch | Total |
|---|---|
| Income | 31.45K |
| Head Start | 6.82K |
| Engineering | 26.7K |
| Idle | 2.46K |
| **Whole tree** | **67.44K** |

## Core spending × Rebirth policy (balanced buyer, balanced skills, 100 Rebirths max; the 300-Rebirth matrix is in prestige-sim-matrix-300.md)

| spend | Rebirth policy | Rebirths | total active time | active time to #100 | lifetime Cores @#100 | available @#100 | passive @#100 | ranks @#100 |
|---|---|---|---|---|---|---|---|---|
| aggressive | immediate | 100 | 67h 40m | 67h 40m | 500 | 14 | ×1.14 | 54 |
| aggressive | x2 | 100 | 75h 51m | 75h 51m | 1K | 33 | ×1.33 | 70 |
| aggressive | x5 | 100 | 93h 9m | 93h 9m | 2.77K | 7 | ×1.07 | 99 |
| aggressive | x10 | 100 | 112h 25m | 112h 25m | 6K | 185 | ×2.85 | 120 |
| aggressive | rate | 100 | 73h 50m | 73h 50m | 500 | 14 | ×1.14 | 54 |
| balanced | immediate | 100 | 55h 59m | 55h 59m | 500 | 93 | ×1.93 | 50 |
| balanced | x2 | 100 | 56h 49m | 56h 49m | 1K | 177 | ×2.77 | 66 |
| balanced | x5 | 100 | 58h 51m | 58h 51m | 2.73K | 418 | ×5.18 | 94 |
| balanced | x10 | 100 | 60h 55m | 60h 55m | 5.85K | 836 | ×9.36 | 116 |
| balanced | rate | 100 | 61h 7m | 61h 7m | 500 | 93 | ×1.93 | 50 |
| hoard | immediate | 100 | 77h 21m | 77h 21m | 500 | 500 | ×6 | 0 |
| hoard | x2 | 100 | 81h 29m | 81h 29m | 1K | 1K | ×11 | 0 |
| hoard | x5 | 100 | 90h 46m | 90h 46m | 2.5K | 2.5K | ×26 | 0 |
| hoard | x10 | 100 | 105h 32m | 105h 32m | 5K | 5K | ×51 | 0 |
| hoard | rate | 100 | 84h 21m | 84h 21m | 500 | 500 | ×6 | 0 |

## Headline campaigns (milestones up to #300)

### aggressive spending · immediate Rebirth

| Rebirth | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | 1h 40m | $15M | 5 | 5 | 1 | 4 | ×1.01 | 4 | T5 | $0.39/s | $6.84K/s | $3.7K | 0.05 |
| #5 | 1h 1m | $16.24M | 5 | 25 | 1 | 24 | ×1.01 | 12 | T5 | $0.63/s | $13.77K/s | $15.49K | 0.07 |
| #10 | 53m 49s | $17.93M | 5 | 50 | 0 | 50 | ×1 | 18 | T5 | $1.37/s | $16.92K/s | $19.17K | 0.08 |
| #25 | 43m 14s | $24.13M | 5 | 125 | 2 | 123 | ×1.02 | 29 | T5 | $3.83/s | $26.1K/s | $75K | 0.09 |
| #50 | 40m 5s | $39.58M | 5 | 250 | 7 | 243 | ×1.07 | 40 | T5 | $7.8/s | $47.86K/s | $226.84K | 0.1 |
| #100 | 31m 40s | $106.54M | 5 | 500 | 14 | 486 | ×1.14 | 54 | T6 | $20/s | $145.03K/s | $815.3K | 0.12 |
| #200 | 43m 51s | $771.84M | 5 | 1K | 33 | 967 | ×1.33 | 70 | T6 | $47/s | $725.9K/s | $2.56M | 0.13 |

### balanced spending · x5 Rebirth

| Rebirth | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | 5h 24m | $15M | 25 | 25 | 13 | 12 | ×1.13 | 8 | T6 | $0.39/s | $53.63K/s | $5.27K | 0.08 |
| #5 | 2h 2m | $16.24M | 25 | 125 | 32 | 93 | ×1.32 | 25 | T6 | $2.52/s | $154.69K/s | $88.87K | 0.13 |
| #10 | 1h 18m | $17.93M | 25 | 250 | 54 | 196 | ×1.54 | 36 | T6 | $7.93/s | $261.59K/s | $179.33K | 0.18 |
| #25 | 38m 25s | $24.13M | 25 | 625 | 95 | 530 | ×1.95 | 56 | T6 | $35.3/s | $659.46K/s | $1.49M | 0.29 |
| #50 | 19m 38s | $39.58M | 25 | 1.25K | 201 | 1.05K | ×3.01 | 72 | T6 | $110/s | $1.71M/s | $6.32M | 0.45 |
| #100 | 12m 37s | $106.54M | 30 | 2.73K | 418 | 2.32K | ×5.18 | 94 | T6 | $5.91K/s | $6.21M/s | $455.04M | 0.77 |
| #200 | 11m 44s | $771.84M | 35 | 5.86K | 846 | 5.01K | ×9.46 | 116 | T6 | $42.2K/s | $51.75M/s | $4.05B | 1.24 |

### hoard spending · x5 Rebirth

| Rebirth | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | 5h 24m | $15M | 25 | 25 | 25 | 0 | ×1.25 | 0 | T6 | $0.39/s | $53.63K/s | $3.47K | 0.08 |
| #5 | 2h 46m | $16.24M | 25 | 125 | 125 | 0 | ×2.25 | 0 | T6 | $0.77/s | $119.43K/s | $6.24K | 0.11 |
| #10 | 1h 44m | $17.93M | 25 | 250 | 250 | 0 | ×3.5 | 0 | T6 | $1.25/s | $201.17K/s | $9.71K | 0.14 |
| #25 | 53m 51s | $24.13M | 25 | 625 | 625 | 0 | ×7.25 | 0 | T6 | $2.7/s | $485.14K/s | $20.12K | 0.22 |
| #50 | 35m 15s | $39.58M | 25 | 1.25K | 1.25K | 0 | ×13.5 | 0 | T6 | $5.11/s | $1.11M/s | $37.46K | 0.32 |
| #100 | 30m 7s | $106.54M | 25 | 2.5K | 2.5K | 0 | ×26 | 0 | T6 | $9.92/s | $2.6M/s | $72.14K | 0.46 |
| #200 | 44m 39s | $771.84M | 25 | 5K | 5K | 0 | ×51 | 0 | T6 | $19.6/s | $15.36M/s | $141.5K | 0.55 |

### balanced spending · x10 Rebirth

| Rebirth | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | 9h 25m | $15M | 50 | 50 | 18 | 32 | ×1.18 | 14 | T6 | $0.39/s | $86.74K/s | $10.84K | 0.09 |
| #5 | 2h 37m | $16.24M | 50 | 250 | 54 | 196 | ×1.54 | 36 | T6 | $5.42/s | $317.76K/s | $179.33K | 0.18 |
| #10 | 1h 21m | $17.93M | 50 | 500 | 93 | 407 | ×1.93 | 50 | T6 | $17.8/s | $648.3K/s | $753.11K | 0.27 |
| #25 | 29m 3s | $24.13M | 50 | 1.25K | 201 | 1.05K | ×3.01 | 72 | T6 | $116/s | $2.16M/s | $6.32M | 0.49 |
| #50 | 16m 35s | $39.58M | 60 | 2.73K | 413 | 2.32K | ×5.13 | 94 | T6 | $5.48K/s | $7.62M/s | $450.65M | 0.88 |
| #100 | 9m 3s | $106.54M | 70 | 5.85K | 836 | 5.01K | ×9.36 | 116 | T6 | $40.11K/s | $37.6M/s | $4B | 1.6 |
| #200 | 3m 37s | $771.84M | 70 | 12.85K | 1.97K | 10.88K | ×20.7 | 137 | T7 | $1.26M/s | $509.2M/s | $140.45B | 3.09 |

## Purchase strategies (balanced skills, balanced spending, x5)

### balanced-first buyer

| Rebirth | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | 5h 24m | $15M | 25 | 25 | 13 | 12 | ×1.13 | 8 | T6 | $0.39/s | $53.63K/s | $5.27K | 0.08 |
| #5 | 2h 2m | $16.24M | 25 | 125 | 32 | 93 | ×1.32 | 25 | T6 | $2.52/s | $154.69K/s | $88.87K | 0.13 |
| #10 | 1h 18m | $17.93M | 25 | 250 | 54 | 196 | ×1.54 | 36 | T6 | $7.93/s | $261.59K/s | $179.33K | 0.18 |
| #25 | 38m 25s | $24.13M | 25 | 625 | 95 | 530 | ×1.95 | 56 | T6 | $35.3/s | $659.46K/s | $1.49M | 0.29 |
| #50 | 19m 38s | $39.58M | 25 | 1.25K | 201 | 1.05K | ×3.01 | 72 | T6 | $110/s | $1.71M/s | $6.32M | 0.45 |
| #100 | 12m 37s | $106.54M | 30 | 2.73K | 418 | 2.32K | ×5.18 | 94 | T6 | $5.91K/s | $6.21M/s | $455.04M | 0.77 |

### merge-first buyer

| Rebirth | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | 6h 2m | $15M | 25 | 25 | 13 | 12 | ×1.13 | 8 | T6 | $0.39/s | $49.72K/s | $5.27K | 0.07 |
| #5 | 2h 39m | $16.24M | 25 | 125 | 32 | 93 | ×1.32 | 25 | T6 | $2.52/s | $135.35K/s | $88.87K | 0.11 |
| #10 | 1h 58m | $17.93M | 25 | 250 | 54 | 196 | ×1.54 | 36 | T6 | $7.93/s | $229.78K/s | $179.33K | 0.14 |
| #25 | 1h 16m | $24.13M | 25 | 625 | 95 | 530 | ×1.95 | 56 | T6 | $35.3/s | $596.01K/s | $1.49M | 0.2 |
| #50 | 59m 23s | $39.58M | 25 | 1.25K | 201 | 1.05K | ×3.01 | 72 | T6 | $110/s | $1.22M/s | $6.32M | 0.26 |
| #100 | 39m 3s | $106.54M | 30 | 2.73K | 418 | 2.32K | ×5.18 | 94 | T6 | $5.91K/s | $4.86M/s | $455.04M | 0.37 |

### balls-first buyer

| Rebirth | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | 5h 52m | $15M | 25 | 25 | 13 | 12 | ×1.13 | 8 | T6 | $0.39/s | $53.27K/s | $5.27K | 0.07 |
| #5 | 2h 25m | $16.24M | 25 | 125 | 32 | 93 | ×1.32 | 25 | T6 | $2.52/s | $153.76K/s | $88.87K | 0.12 |
| #10 | 1h 43m | $17.93M | 25 | 250 | 54 | 196 | ×1.54 | 36 | T6 | $7.93/s | $250.52K/s | $179.33K | 0.15 |
| #25 | 1h 2m | $24.13M | 25 | 625 | 95 | 530 | ×1.95 | 56 | T6 | $35.3/s | $620.7K/s | $1.49M | 0.22 |
| #50 | 43m 14s | $39.58M | 25 | 1.25K | 201 | 1.05K | ×3.01 | 72 | T6 | $110/s | $1.37M/s | $6.32M | 0.31 |
| #100 | 28m 11s | $106.54M | 30 | 2.73K | 418 | 2.32K | ×5.18 | 94 | T6 | $5.91K/s | $5.38M/s | $455.04M | 0.46 |

### pads-first buyer

| Rebirth | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | 5h 25m | $15M | 25 | 25 | 13 | 12 | ×1.13 | 8 | T6 | $0.39/s | $53.63K/s | $5.27K | 0.08 |
| #5 | 2h 5m | $16.24M | 25 | 125 | 32 | 93 | ×1.32 | 25 | T6 | $2.52/s | $154.69K/s | $88.87K | 0.13 |
| #10 | 1h 22m | $17.93M | 25 | 250 | 54 | 196 | ×1.54 | 36 | T6 | $7.93/s | $261.59K/s | $179.33K | 0.17 |
| #25 | 40m 46s | $24.13M | 25 | 625 | 95 | 530 | ×1.95 | 56 | T6 | $35.3/s | $659.46K/s | $1.49M | 0.28 |
| #50 | 21m 41s | $39.58M | 25 | 1.25K | 201 | 1.05K | ×3.01 | 72 | T6 | $110/s | $1.71M/s | $6.32M | 0.43 |
| #100 | 13m 51s | $106.54M | 30 | 2.73K | 418 | 2.32K | ×5.18 | 94 | T6 | $5.91K/s | $6.21M/s | $455.04M | 0.73 |

### padlevels-first buyer

| Rebirth | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | 5h 13m | $15M | 25 | 25 | 13 | 12 | ×1.13 | 8 | T6 | $0.39/s | $58.89K/s | $5.27K | 0.08 |
| #5 | 1h 54m | $16.24M | 25 | 125 | 32 | 93 | ×1.32 | 25 | T6 | $2.52/s | $151.03K/s | $88.87K | 0.14 |
| #10 | 1h 15m | $17.93M | 25 | 250 | 54 | 196 | ×1.54 | 36 | T6 | $7.93/s | $265.85K/s | $179.33K | 0.19 |
| #25 | 37m 27s | $24.13M | 25 | 625 | 95 | 530 | ×1.95 | 56 | T6 | $35.3/s | $697.22K/s | $1.49M | 0.3 |
| #50 | 21m 28s | $39.58M | 25 | 1.25K | 201 | 1.05K | ×3.01 | 72 | T6 | $110/s | $1.71M/s | $6.32M | 0.46 |
| #100 | 15m 30s | $106.54M | 30 | 2.73K | 418 | 2.32K | ×5.18 | 94 | T6 | $5.91K/s | $6.7M/s | $455.04M | 0.76 |

## Skill policies (balanced buyer, balanced spending, x5)

### income skills

| Rebirth | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | 5h 24m | $15M | 25 | 25 | 19 | 6 | ×1.19 | 3 | T6 | $0.39/s | $53.63K/s | $5.32K | 0.08 |
| #5 | 1h 25m | $16.24M | 25 | 125 | 56 | 69 | ×1.56 | 11 | T6 | $1.44/s | $230.6K/s | $13K | 0.16 |
| #10 | 39m 56s | $17.93M | 25 | 250 | 92 | 158 | ×1.92 | 16 | T6 | $3.11/s | $497.07K/s | $25K | 0.24 |
| #25 | 17m 5s | $24.13M | 30 | 630 | 235 | 395 | ×3.35 | 23 | T6 | $8.16/s | $1.59M/s | $64.55K | 0.45 |
| #50 | 7m 12s | $39.58M | 30 | 1.38K | 407 | 973 | ×5.07 | 31 | T6 | $22.2/s | $5.03M/s | $162.14K | 0.83 |
| #100 | 4m 38s | $106.54M | 35 | 3K | 949 | 2.05K | ×10.5 | 38 | T6 | $62.5/s | $20.24M/s | $465.38K | 1.54 |

### headstart skills

| Rebirth | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | 5h 24m | $15M | 25 | 25 | 19 | 6 | ×1.19 | 3 | T6 | $0.39/s | $53.63K/s | $3.3K | 0.08 |
| #5 | 3h 35m | $16.24M | 25 | 125 | 64 | 61 | ×1.64 | 10 | T6 | $2.3/s | $90.19K/s | $30.07K | 0.1 |
| #10 | 2h 40m | $17.93M | 25 | 250 | 130 | 120 | ×2.3 | 13 | T6 | $8.03/s | $129.16K/s | $64.9K | 0.12 |
| #25 | 1h 21m | $24.13M | 25 | 625 | 287 | 338 | ×3.87 | 18 | T6 | $70.8/s | $256.13K/s | $544.65K | 0.16 |
| #50 | 57m 49s | $39.58M | 25 | 1.25K | 538 | 712 | ×6.38 | 24 | T6 | $1.05K/s | $591.79K/s | $7.84M | 0.22 |
| #100 | 49m 58s | $106.54M | 25 | 2.5K | 1.15K | 1.35K | ×12.5 | 28 | T6 | $3.76K/s | $1.42M/s | $27.6M | 0.3 |

### engineering skills

| Rebirth | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | 5h 24m | $15M | 25 | 25 | 19 | 6 | ×1.19 | 3 | T6 | $0.39/s | $53.63K/s | $3.3K | 0.08 |
| #5 | 3h 34m | $16.24M | 25 | 125 | 56 | 69 | ×1.56 | 11 | T6 | $0.59/s | $88.72K/s | $4.33K | 0.1 |
| #10 | 2h 58m | $17.93M | 25 | 250 | 114 | 136 | ×2.14 | 15 | T6 | $0.73/s | $116.99K/s | $5.94K | 0.11 |
| #25 | 1h 53m | $24.13M | 25 | 625 | 242 | 383 | ×3.42 | 22 | T6 | $1.22/s | $222.87K/s | $9.49K | 0.15 |
| #50 | 1h 27m | $39.58M | 25 | 1.25K | 415 | 835 | ×5.15 | 28 | T6 | $1.89/s | $408.79K/s | $14.29K | 0.19 |
| #100 | 1h 13m | $106.54M | 25 | 2.5K | 899 | 1.6K | ×9.99 | 33 | T6 | $3.75/s | $989.38K/s | $27.72K | 0.25 |

### idle skills

| Rebirth | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| #1 | 5h 24m | $15M | 25 | 25 | 19 | 6 | ×1.19 | 3 | T6 | $0.39/s | $53.63K/s | $5.94K | 0.08 |
| #5 | 3h 33m | $16.24M | 25 | 125 | 69 | 56 | ×1.69 | 9 | T6 | $0.6/s | $93.15K/s | $19.34K | 0.1 |
| #10 | 2h 43m | $17.93M | 25 | 250 | 134 | 116 | ×2.34 | 12 | T6 | $0.81/s | $129.37K/s | $37.4K | 0.12 |
| #25 | 1h 33m | $24.13M | 25 | 625 | 267 | 358 | ×3.67 | 17 | T6 | $1.57/s | $268.83K/s | $96.94K | 0.16 |
| #50 | 1h 9m | $39.58M | 25 | 1.25K | 578 | 672 | ×6.78 | 20 | T6 | $2.52/s | $545.02K/s | $228.56K | 0.21 |
| #100 | 1h 0m | $106.54M | 25 | 2.5K | 1.21K | 1.29K | ×13.1 | 23 | T6 | $4.96/s | $1.29M/s | $546.44K | 0.28 |

