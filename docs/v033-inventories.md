# Advanced starting inventories (v0.3.3)

For each inventory: the ball count and tier come from Starting Balls rank (count − 1) and Starting Tier rank (tier − 1). Highest tier, merge count, costs: MATHEMATICAL (pairwise folding, highest pair first). Time: SIMULATED with the merge-first buyer from the first second of the run in The Box (1 s steps, longer steps while saving), stopping when the highest reachable tier exists. Machine profiles are ASSUMPTIONS that bracket real players (see report).

## Merge bills (MATHEMATICAL, no discount)

| inventory | highest tier | merges | S14-10-6 @ 10/10/5%: total / most expensive | S14-10-6 @ 10%: total / most expensive | S14-10-6 @ 25%: total / most expensive | U14 @ 10%: total / most expensive | U10 @ 10%: total / most expensive | S14-12-8 @ 10%: total / most expensive | S14-8-4.25 @ 10%: total / most expensive | v0.3.2 global |
|---|---|---|---|---|---|---|---|---|---|---|
| 16 × T5 Sapphire | T9 Diamond | 15 | $2.35B / $1.88B | $2.35B / $1.88B | $2.4B / $1.88B | $3.1B / $2.64B | $316.96M / $250M | $2.73B / $2.26B | $1.97B / $1.51B | $14.58K |
| 16 × T10 Obsidian | T14 Toxic | 15 | $238.66T / $188.24T | $238.66T / $188.24T | $245.18T / $188.24T | $1.67Qa / $1.42Qa | $31.7T / $25T | $682.28T / $562.08T | $66.98T / $49.35T | $14.58K |
| 32 × T15 Electric | T20 Cosmic | 31 | $13.38Qi / $8.78Qi | $13.7Qi / $8.78Qi | $15.23Qi / $8.78Qi | $12.58Sx / $10.67Sx | $31.79Qi / $25Qi | $201.29Qi / $147.35Qi | $584.55Qa / $290.79Qa | $5.59M |
| 32 × T20 Cosmic (Infinity path) | T25 Infinity | 31 | $104.07Sx / $68.29Sx | $106.51Sx / $68.29Sx | $118.39Sx / $68.29Sx | $6.77Oc / $5.74Oc | $3.18Sp / $2.5Sp | $6.6Sp / $4.83Sp | $810.53Qi / $403.21Qi | $5.59M |
| 50 × T21 Antimatter | T25 Infinity | 46 | $338Sx / $75.29Sx | $385.53Sx / $82.63Sx | $824.84Sx / $106.71Sx | $22.99Oc / $6.94Oc | $10.98Sp / $3.02Sp | $23.18Sp / $5.84Sp | $3.06Sx / $487.88Qi | $1.47B |

## S14-10-6 @ 10/10/5%: time to fold the starting inventory (SIMULATED)

| inventory | profile | Cores the Starting ranks cost | start income | time to highest tier | longest wait for one merge | income at the end |
|---|---|---|---|---|---|---|
| 16 × T5 Sapphire | bare | 42.51K | $1.66K/s | 1h 8m | 3m 45s | $39.05M/s |
| 16 × T5 Sapphire | cores | 42.51K | $708.31K/s | 12m 57s | 2m 4s | $48.42M/s |
| 16 × T5 Sapphire | income | 42.51K | $27M/s | 17s | 11s | $447.06M/s |
| 16 × T5 Sapphire | discount | 42.51K | $27M/s | 9s | 5s | $484.23M/s |
| 16 × T10 Obsidian | bare | 6.86M | $2.31M/s | 1h 20m | 3m 16s | $4.06T/s |
| 16 × T10 Obsidian | cores | 6.86M | $158.19B/s | 8m 6s | 1m 52s | $4.1T/s |
| 16 × T10 Obsidian | income | 6.86M | $6.03T/s | 9s | 5s | $106.34T/s |
| 16 × T10 Obsidian | discount | 6.86M | $6.03T/s | 5s | 3s | $106.34T/s |
| 32 × T15 Electric | bare | 8.46B | $6.49B/s | 1h 48m | 2m 10s | $207.48Qa/s |
| 32 × T15 Electric | cores | 8.46B | $548.81Qa/s | 4s | 1s | $20.26Qi/s |
| 32 × T15 Electric | income | 8.46B | $20.92Qi/s | 1s | 1s | $775.57Qi/s |
| 32 × T15 Electric | discount | 8.46B | $20.92Qi/s | 1s | 1s | $772.23Qi/s |
| 32 × T20 Cosmic (Infinity path) | bare | 7.16T | $9T/s | 1h 56m | 2m 4s | $1.74Sx/s |
| 32 × T20 Cosmic (Infinity path) | cores | 7.16T | $644.24Sx/s | 1s | 1s | $23.65Sp/s |
| 32 × T20 Cosmic (Infinity path) | income | 7.16T | $24.56Sp/s | 1s | 1s | $901.62Sp/s |
| 32 × T20 Cosmic (Infinity path) | discount | 7.16T | $24.56Sp/s | 1s | 1s | $901.62Sp/s |
| 50 × T21 Antimatter | bare | 8.8Qa | $57.76T/s | 1h 28m | 18m 5s | $976.65Qi/s |
| 50 × T21 Antimatter | cores | 8.8Qa | $5.08Oc/s | 1s | 1s | $87.3Oc/s |
| 50 × T21 Antimatter | income | 8.8Qa | $193.82Oc/s | 1s | 1s | $3.33No/s |
| 50 × T21 Antimatter | discount | 8.8Qa | $193.82Oc/s | 1s | 1s | $3.33No/s |

## U14 @ 10%: time to fold the starting inventory (SIMULATED)

| inventory | profile | Cores the Starting ranks cost | start income | time to highest tier | longest wait for one merge | income at the end |
|---|---|---|---|---|---|---|
| 16 × T5 Sapphire | bare | 42.51K | $1.66K/s | 1h 10m | 3m 44s | $52.04M/s |
| 16 × T5 Sapphire | cores | 42.51K | $708.31K/s | 13m 29s | 2m 0s | $65.35M/s |
| 16 × T5 Sapphire | income | 42.51K | $27M/s | 21s | 15s | $484.23M/s |
| 16 × T5 Sapphire | discount | 42.51K | $27M/s | 11s | 7s | $485.97M/s |
| 16 × T10 Obsidian | bare | 6.86M | $2.31M/s | 1h 56m | 10m 40s | $20.03T/s |
| 16 × T10 Obsidian | cores | 6.86M | $158.19B/s | 21m 38s | 2m 17s | $31.49T/s |
| 16 × T10 Obsidian | income | 6.86M | $6.03T/s | 49s | 37s | $106.01T/s |
| 16 × T10 Obsidian | discount | 6.86M | $6.03T/s | 25s | 18s | $106.34T/s |
| 32 × T15 Electric | bare | 8.46B | $6.49B/s | 9h 25m | 2h 5m | $16.07Qi/s |
| 32 × T15 Electric | cores | 8.46B | $548.81Qa/s | 20m 56s | 2m 0s | $228.63Qi/s |
| 32 × T15 Electric | income | 8.46B | $20.92Qi/s | 52s | 39s | $742.37Qi/s |
| 32 × T15 Electric | discount | 8.46B | $20.92Qi/s | 27s | 20s | $742.37Qi/s |
| 32 × T20 Cosmic (Infinity path) | bare | 7.16T | $9T/s | 83h 2m | 14h 58m | $801.92Sx/s |
| 32 × T20 Cosmic (Infinity path) | cores | 7.16T | $644.24Sx/s | 16m 34s | 2m 29s | $121.83Sp/s |
| 32 × T20 Cosmic (Infinity path) | income | 7.16T | $24.56Sp/s | 25s | 18s | $906.51Sp/s |
| 32 × T20 Cosmic (Infinity path) | discount | 7.16T | $24.56Sp/s | 13s | 9s | $906.51Sp/s |
| 50 × T21 Antimatter | bare | 8.8Qa | $57.76T/s | 38h 9m | 6h 32m | $1.28Sp/s |
| 50 × T21 Antimatter | cores | 8.8Qa | $5.08Oc/s | 2s | 1s | $87.79Oc/s |
| 50 × T21 Antimatter | income | 8.8Qa | $193.82Oc/s | 1s | 1s | $3.33No/s |
| 50 × T21 Antimatter | discount | 8.8Qa | $193.82Oc/s | 1s | 1s | $3.33No/s |

## S14-12-8 @ 10%: time to fold the starting inventory (SIMULATED)

| inventory | profile | Cores the Starting ranks cost | start income | time to highest tier | longest wait for one merge | income at the end |
|---|---|---|---|---|---|---|
| 16 × T5 Sapphire | bare | 42.51K | $1.66K/s | 1h 8m | 3m 0s | $58.4M/s |
| 16 × T5 Sapphire | cores | 42.51K | $708.31K/s | 13m 34s | 2m 0s | $54.17M/s |
| 16 × T5 Sapphire | income | 42.51K | $27M/s | 19s | 13s | $434.64M/s |
| 16 × T5 Sapphire | discount | 42.51K | $27M/s | 10s | 6s | $484.16M/s |
| 16 × T10 Obsidian | bare | 6.86M | $2.31M/s | 1h 34m | 3m 55s | $8.86T/s |
| 16 × T10 Obsidian | cores | 6.86M | $158.19B/s | 15m 46s | 2m 16s | $13.37T/s |
| 16 × T10 Obsidian | income | 6.86M | $6.03T/s | 21s | 14s | $106.34T/s |
| 16 × T10 Obsidian | discount | 6.86M | $6.03T/s | 11s | 7s | $106.8T/s |
| 32 × T15 Electric | bare | 8.46B | $6.49B/s | 2h 12m | 5m 47s | $2.78Qi/s |
| 32 × T15 Electric | cores | 8.46B | $548.81Qa/s | 37s | 21s | $20.34Qi/s |
| 32 × T15 Electric | income | 8.46B | $20.92Qi/s | 3s | 1s | $742.37Qi/s |
| 32 × T15 Electric | discount | 8.46B | $20.92Qi/s | 2s | 1s | $687.04Qi/s |
| 32 × T20 Cosmic (Infinity path) | bare | 7.16T | $9T/s | 2h 34m | 8m 5s | $77.97Sx/s |
| 32 × T20 Cosmic (Infinity path) | cores | 7.16T | $644.24Sx/s | 3s | 1s | $23.78Sp/s |
| 32 × T20 Cosmic (Infinity path) | income | 7.16T | $24.56Sp/s | 1s | 1s | $901.62Sp/s |
| 32 × T20 Cosmic (Infinity path) | discount | 7.16T | $24.56Sp/s | 1s | 1s | $901.62Sp/s |
| 50 × T21 Antimatter | bare | 8.8Qa | $57.76T/s | 1h 52m | 29m 33s | $66.32Sx/s |
| 50 × T21 Antimatter | cores | 8.8Qa | $5.08Oc/s | 1s | 1s | $87.3Oc/s |
| 50 × T21 Antimatter | income | 8.8Qa | $193.82Oc/s | 1s | 1s | $3.33No/s |
| 50 × T21 Antimatter | discount | 8.8Qa | $193.82Oc/s | 1s | 1s | $3.33No/s |

## S14-8-4.25 @ 10%: time to fold the starting inventory (SIMULATED)

| inventory | profile | Cores the Starting ranks cost | start income | time to highest tier | longest wait for one merge | income at the end |
|---|---|---|---|---|---|---|
| 16 × T5 Sapphire | bare | 42.51K | $1.66K/s | 1h 6m | 2m 52s | $24.44M/s |
| 16 × T5 Sapphire | cores | 42.51K | $708.31K/s | 11m 12s | 1m 45s | $39.17M/s |
| 16 × T5 Sapphire | income | 42.51K | $27M/s | 15s | 9s | $483.08M/s |
| 16 × T5 Sapphire | discount | 42.51K | $27M/s | 8s | 4s | $482.74M/s |
| 16 × T10 Obsidian | bare | 6.86M | $2.31M/s | 1h 13m | 2m 31s | $1.04T/s |
| 16 × T10 Obsidian | cores | 6.86M | $158.19B/s | 1m 16s | 43s | $2.79T/s |
| 16 × T10 Obsidian | income | 6.86M | $6.03T/s | 4s | 2s | $106.02T/s |
| 16 × T10 Obsidian | discount | 6.86M | $6.03T/s | 2s | 1s | $106.8T/s |
| 32 × T15 Electric | bare | 8.46B | $6.49B/s | 1h 36m | 2m 17s | $7.62Qa/s |
| 32 × T15 Electric | cores | 8.46B | $548.81Qa/s | 2s | 1s | $20.34Qi/s |
| 32 × T15 Electric | income | 8.46B | $20.92Qi/s | 1s | 1s | $772.23Qi/s |
| 32 × T15 Electric | discount | 8.46B | $20.92Qi/s | 1s | 1s | $772.23Qi/s |
| 32 × T20 Cosmic (Infinity path) | bare | 7.16T | $9T/s | 1h 36m | 2m 23s | $9.26Qi/s |
| 32 × T20 Cosmic (Infinity path) | cores | 7.16T | $644.24Sx/s | 1s | 1s | $23.65Sp/s |
| 32 × T20 Cosmic (Infinity path) | income | 7.16T | $24.56Sp/s | 1s | 1s | $901.62Sp/s |
| 32 × T20 Cosmic (Infinity path) | discount | 7.16T | $24.56Sp/s | 1s | 1s | $901.62Sp/s |
| 50 × T21 Antimatter | bare | 8.8Qa | $57.76T/s | 1h 16m | 4m 30s | $5.59Qi/s |
| 50 × T21 Antimatter | cores | 8.8Qa | $5.08Oc/s | 1s | 1s | $87.3Oc/s |
| 50 × T21 Antimatter | income | 8.8Qa | $193.82Oc/s | 1s | 1s | $3.33No/s |
| 50 × T21 Antimatter | discount | 8.8Qa | $193.82Oc/s | 1s | 1s | $3.33No/s |

Profiles: **bare** = only the Starting Tier/Balls path, 0 unspent Cores; **cores** = same + unspent Cores equal to the Cores those ranks cost; **income** = same + income branch maxed (inc_ball/pad/global/crit 10 each), Cores = cost; **discount** = income profile + Merge Discount maxed (−50 %).

