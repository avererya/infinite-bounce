# Ability effectiveness and usage strategies (v0.4.0, SIMULATED)

## A. Income benefit on a FIXED machine (no purchases, The Box, 50 balls of mixed tiers, 7 pads)

MATHEMATICAL / SIMULATED: the same machine for 60 simulated minutes per policy; "benefit" = cash earned ÷ cash earned with abilities never used. Overdrive and Critical Frenzy are exact payout multipliers; Gravity Surge uses the measured hit-rate ratio from docs/surge-bench.md.

| policy | rank 1 | rank 5 | rank 10 |
|---|---|---|---|
| occasional (checks every 10 min) | ×1.24 | ×2.25 | ×4.60 |
| engaged (checks every 30 s) | ×1.39 | ×2.84 | ×4.17 |
| immediately whenever ready | ×1.29 | ×2.29 | ×4.42 |

### Per ability: multiplier while active, and averaged over one active + cooldown cycle

| ability | rank | while active (expected) | while active (simulated) | cycle length | average over the cycle |
|---|---|---|---|---|---|
| overdrive | 1 | ×3 | ×3.00 | 30 + 300 s | ×1.182 |
| gravitySurge | 1 | measured physics ratio | ×1.20 | 20 + 180 s | ×1.020 |
| criticalFrenzy | 1 | ×2.31 (crit power ÷ normal expectation) | ×2.31 | 15 + 300 s | ×1.062 |
| overdrive | 10 | ×12 | ×12.00 | 75 + 300 s | ×3.200 |
| gravitySurge | 10 | measured physics ratio | ×1.37 | 38 + 180 s | ×1.065 |
| criticalFrenzy | 10 | ×2.31 (crit power ÷ normal expectation) | ×2.31 | 60 + 300 s | ×1.218 |

Maximum stacked live multiplier (rank 10 Overdrive × Frenzy × Surge, this machine): ×38.0.

### Gravity Surge by chamber (rank 10, measured hit-rate ratio, 50 balls, gravity regular 5)

| chamber | ×income while active |
|---|---|
| box | ×1.37 |
| funnel | ×1.30 |
| bowl | ×1.36 |
| hexagon | ×1.43 |
| diamond | ×1.42 |
| hourglass | ×1.36 |
| tower | ×1.19 |
| trapezoid | ×1.39 |
| octagon | ×1.38 |

## B. Usage strategies on a growing machine (60 min single run with purchases)

Profiles are real campaign states (balanced buyer, Rebirth at 5×, aggressive spending) right after Rebirth #25 / #100 / #250, with the ability and Auto Merge ranks overridden as stated. The run starts at that Rebirth; Rebirth is not taken inside the hour. Auto Merge off in this table.

| profile | ability ranks | policy | earned in 60 min vs never | first eligibility | activations | Madness savings | Overdrive bonus (exact) |
|---|---|---|---|---|---|---|---|
| #25 | 1 | occasional (checks every 10 min) | ×1.24 | 2.9m (never: 2.9m) | 24 | $0 | $261.43B |
| #25 | 1 | engaged (checks every 30 s) | ×1.57 | 45s (never: 2.9m) | 51 | $907.68K | $490.48B |
| #25 | 1 | immediately whenever ready | ×1.39 | 3.1m (never: 2.9m) | 52 | $86.68K | $302.93B |
| #25 | 1 | all four together | ×1.61 | 3.1m (never: 2.9m) | 44 | $924.68K | $568.29B |
| #25 | 1 | Overdrive + Frenzy stacked, Surge on ready, Madness for expensive merges | ×1.53 | 3.1m (never: 2.9m) | 40 | $0 | $452.42B |
| #25 | 1 | immediate, but Madness reserved for expensive merges | ×1.39 | 3.1m (never: 2.9m) | 41 | $0 | $302.93B |
| #25 | 5 | occasional (checks every 10 min) | ×2.71 | 2.9m (never: 2.9m) | 24 | $124.39K | $1.9T |
| #25 | 5 | engaged (checks every 30 s) | ×4.65 | 37s (never: 2.9m) | 48 | $12.65M | $3.88T |
| #25 | 5 | immediately whenever ready | ×2.96 | 3.5m (never: 2.9m) | 51 | $137.88K | $2.06T |
| #25 | 5 | all four together | ×5.47 | 3.6m (never: 2.9m) | 44 | $258.11K | $5.18T |
| #25 | 5 | Overdrive + Frenzy stacked, Surge on ready, Madness for expensive merges | ×4.44 | 3.5m (never: 2.9m) | 40 | $0 | $3.9T |
| #25 | 5 | immediate, but Madness reserved for expensive merges | ×2.96 | 3.5m (never: 2.9m) | 40 | $0 | $2.06T |
| #25 | 10 | occasional (checks every 10 min) | ×8.41 | 2.9m (never: 2.9m) | 24 | $1.2M | $9.08T |
| #25 | 10 | engaged (checks every 30 s) | ×10.13 | 34s (never: 2.9m) | 45 | $15.36M | $10.4T |
| #25 | 10 | immediately whenever ready | ×10.10 | 29s (never: 2.9m) | 47 | $14.23M | $10.47T |
| #25 | 10 | all four together | ×18.27 | 29s (never: 2.9m) | 40 | $14.37M | $22.35T |
| #25 | 10 | Overdrive + Frenzy stacked, Surge on ready, Madness for expensive merges | ×15.29 | 31s (never: 2.9m) | 37 | $0 | $18.05T |
| #25 | 10 | immediate, but Madness reserved for expensive merges | ×10.07 | 31s (never: 2.9m) | 37 | $0 | $10.43T |
| #100 | 1 | occasional (checks every 10 min) | ×1.35 | 73s (never: 73s) | 24 | $104.08K | $1.61T |
| #100 | 1 | engaged (checks every 30 s) | ×2.35 | 36s (never: 73s) | 51 | $11.22M | $4.18T |
| #100 | 1 | immediately whenever ready | ×1.51 | 97s (never: 73s) | 52 | $0 | $1.93T |
| #100 | 1 | all four together | ×2.13 | 97s (never: 73s) | 44 | $949.02K | $3.84T |
| #100 | 1 | Overdrive + Frenzy stacked, Surge on ready, Madness for expensive merges | ×2.00 | 97s (never: 73s) | 40 | $0 | $3.05T |
| #100 | 1 | immediate, but Madness reserved for expensive merges | ×1.51 | 97s (never: 73s) | 41 | $0 | $1.93T |
| #100 | 5 | occasional (checks every 10 min) | ×6.99 | 73s (never: 73s) | 24 | $132.95M | $27.75T |
| #100 | 5 | engaged (checks every 30 s) | ×14.28 | 33s (never: 73s) | 48 | $23.85M | $69.97T |
| #100 | 5 | immediately whenever ready | ×9.97 | 13s (never: 73s) | 51 | $13.3M | $42.75T |
| #100 | 5 | all four together | ×18.91 | 13s (never: 73s) | 44 | $23.74M | $106.16T |
| #100 | 5 | Overdrive + Frenzy stacked, Surge on ready, Madness for expensive merges | ×15.72 | 13s (never: 73s) | 40 | $0 | $82.5T |
| #100 | 5 | immediate, but Madness reserved for expensive merges | ×9.61 | 13s (never: 73s) | 40 | $0 | $41.3T |
| #100 | 10 | occasional (checks every 10 min) | ×28.93 | 73s (never: 73s) | 24 | $161.85M | $182.58T |
| #100 | 10 | engaged (checks every 30 s) | ×38.92 | 31s (never: 73s) | 45 | $175.57M | $243.86T |
| #100 | 10 | immediately whenever ready | ×41.66 | 8s (never: 73s) | 47 | $175.57M | $262.5T |
| #100 | 10 | all four together | ×77.05 | 8s (never: 73s) | 40 | $175.64M | $566.69T |
| #100 | 10 | Overdrive + Frenzy stacked, Surge on ready, Madness for expensive merges | ×64.58 | 8s (never: 73s) | 37 | $0 | $458.38T |
| #100 | 10 | immediate, but Madness reserved for expensive merges | ×42.04 | 8s (never: 73s) | 37 | $0 | $265T |
| #250 | 1 | occasional (checks every 10 min) | ×1.31 | 34s (never: 34s) | 24 | $9.14M | $52.11T |
| #250 | 1 | engaged (checks every 30 s) | ×1.62 | 31s (never: 34s) | 51 | $940.29K | $102.31T |
| #250 | 1 | immediately whenever ready | ×1.51 | 6s (never: 34s) | 52 | $9.92M | $73.81T |
| #250 | 1 | all four together | ×1.69 | 6s (never: 34s) | 44 | $9.85M | $119.8T |
| #250 | 1 | Overdrive + Frenzy stacked, Surge on ready, Madness for expensive merges | ×1.62 | 7s (never: 34s) | 40 | $0 | $100.44T |
| #250 | 1 | immediate, but Madness reserved for expensive merges | ×1.51 | 7s (never: 34s) | 41 | $0 | $73.9T |
| #250 | 5 | occasional (checks every 10 min) | ×2.68 | 34s (never: 34s) | 24 | $127.38M | $394.36T |
| #250 | 5 | engaged (checks every 30 s) | ×4.00 | 30s (never: 34s) | 48 | $2.02M | $705.85T |
| #250 | 5 | immediately whenever ready | ×3.41 | 3s (never: 34s) | 51 | $11.99M | $529.79T |
| #250 | 5 | all four together | ×5.06 | 3s (never: 34s) | 44 | $11.89M | $1.01Qa |
| #250 | 5 | Overdrive + Frenzy stacked, Surge on ready, Madness for expensive merges | ×4.23 | 4s (never: 34s) | 40 | $0 | $780.55T |
| #250 | 5 | immediate, but Madness reserved for expensive merges | ×3.40 | 4s (never: 34s) | 40 | $0 | $528.68T |
| #250 | 10 | occasional (checks every 10 min) | ×6.30 | 34s (never: 34s) | 24 | $142.72M | $1.45Qa |
| #250 | 10 | engaged (checks every 30 s) | ×8.17 | 30s (never: 34s) | 45 | $144M | $1.87Qa |
| #250 | 10 | immediately whenever ready | ×8.79 | 3s (never: 34s) | 47 | $155.06M | $2.04Qa |
| #250 | 10 | all four together | ×14.12 | 3s (never: 34s) | 40 | $155.15M | $3.73Qa |
| #250 | 10 | Overdrive + Frenzy stacked, Surge on ready, Madness for expensive merges | ×12.27 | 3s (never: 34s) | 37 | $0 | $3.13Qa |
| #250 | 10 | immediate, but Madness reserved for expensive merges | ×8.78 | 3s (never: 34s) | 37 | $0 | $2.04Qa |

## C. Ability rank affordability and opportunity cost

| after Rebirth | lifetime Cores | available Cores | rank-1 of all four (40 Cores) as % of available | passive bonus lost by buying all rank 1 | rank 10 of one ability (82,560) |
|---|---|---|---|---|---|
| #25 | 625 | 20 | 200% | not affordable | 13210% of lifetime Cores |
| #100 | 2.75K | 55 | 73% | ×1.55 → ×1.15 | 3005% of lifetime Cores |
| #250 | 7.65K | 188 | 21% | ×2.88 → ×2.48 | 1079% of lifetime Cores |

Total new permanent costs: 349.68K Cores. Rank-10 abilities × 4 = 330.24K; Auto Merge rank 10 = 19.43K.

Wall time 1.1 min.
