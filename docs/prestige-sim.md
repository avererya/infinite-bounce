# Prestige simulation (v0.2.0)

Simulated, perfect-reaction buyer, measured hit-rate model, 10 h per campaign, threshold $7.5M. **Simulated, not measured from players.**

## Tree cost (Cores)

| Branch | Total Core cost to max |
|---|---|
| Income | 6.49K |
| Head Start | 984 |
| Engineering | 5.58K |
| Idle | 597 |
| **Whole tree** | **13.65K** |

## Time to first threshold under permanent progression (balanced buyer)

- no skills: 1h 45m (start: 1 balls tier 1, 1 pads lvl 1, $0)
- max Head Start only: 3m 38s (start: 11 balls tier 4, 6 pads lvl 4, $1K)
- whole tree maxed: 5s (start: 11 balls tier 4, 6 pads lvl 4, $1K)
- whole tree maxed + 1e6 lifetime Cores: 1s (start: 11 balls tier 4, 6 pads lvl 4, $1K)

## Campaign overview

| purchase | skills | prestige policy | #1 at | prestiges | lifetime Cores at end | passive mult | ranks | final $/s |
|---|---|---|---|---|---|---|---|---|
| balanced | balanced | immediate | 1h 45m | 11 | 55 | x1.55 | 20 | $2.19K |
| merge | balanced | immediate | 2h 11m | 6 | 30 | x1.3 | 14 | $99.9 |
| balls | balanced | immediate | 2h 1m | 7 | 35 | x1.35 | 15 | $5.03K |
| pads | balanced | immediate | 1h 47m | 10 | 50 | x1.5 | 19 | $7.5K |
| padlevels | balanced | immediate | 1h 42m | 12 | 60 | x1.6 | 21 | $687 |
| balanced | income | immediate | 1h 45m | 16 | 80 | x1.8 | 13 | $12.96K |
| balanced | headstart | immediate | 1h 45m | 6 | 30 | x1.3 | 8 | $2.64K |
| balanced | engineering | immediate | 1h 45m | 6 | 30 | x1.3 | 8 | $1.08K |
| balanced | idle | immediate | 1h 45m | 6 | 30 | x1.3 | 7 | $874 |
| balanced | balanced | x2 | 2h 54m | 7 | 70 | x1.7 | 23 | $3.26K |
| balanced | balanced | x5 | 5h 24m | 3 | 75 | x1.75 | 24 | $28K |
| balanced | balanced | rate | 1h 54m | 9 | 45 | x1.45 | 18 | $7.34K |

## Snapshots (balanced buyer, balanced skills)

### prestige policy: immediate

| snapshot | at | prestiges | run time | Cores (run) | Cores/min | lifetime Cores | mult | ranks | start $/s | active $/s | offline max |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 h cumulative | 1h 0m | 0 | - | - | - | 0 | x1 | 0 | $0.39 | $1.6K | $11.49M |
| prestige #1 | 1h 45m | 1 | 1h 45m | 5 | 0.05 | 5 | x1.05 | 4 | $0.49 | $0.49 | $3.85K |
| 5 h cumulative | 5h 0m | 3 | 1h 8m | 5 | 0.07 | 15 | x1.15 | 9 | $0.71 | $4.24K | $36.62M |
| prestige #5 | 6h 0m | 5 | 46m 43s | 5 | 0.11 | 25 | x1.25 | 12 | $0.89 | $0.89 | $7.66K |
| prestige #10 | 9h 16m | 10 | 33m 31s | 5 | 0.15 | 50 | x1.5 | 19 | $2.01 | $2.01 | $28.24K |
| 10 h cumulative | 10h 0m | 11 | 32m 10s | 5 | 0.16 | 55 | x1.55 | 20 | $2.08 | $2.19K | $33.06M |

### prestige policy: x2

| snapshot | at | prestiges | run time | Cores (run) | Cores/min | lifetime Cores | mult | ranks | start $/s | active $/s | offline max |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 h cumulative | 1h 0m | 0 | - | - | - | 0 | x1 | 0 | $0.39 | $1.6K | $11.49M |
| prestige #1 | 2h 54m | 1 | 2h 54m | 10 | 0.06 | 10 | x1.1 | 7 | $0.59 | $0.59 | $4.7K |
| 5 h cumulative | 5h 0m | 2 | 1h 54m | 10 | 0.09 | 20 | x1.2 | 10 | $0.85 | $285 | $2.47M |
| prestige #5 | 8h 12m | 5 | 57m 0s | 10 | 0.18 | 50 | x1.5 | 19 | $2.01 | $2.01 | $28.24K |
| 10 h cumulative | 10h 0m | 7 | 43m 38s | 10 | 0.23 | 70 | x1.7 | 23 | $2.6 | $3.26K | $49.36M |

### prestige policy: x5

| snapshot | at | prestiges | run time | Cores (run) | Cores/min | lifetime Cores | mult | ranks | start $/s | active $/s | offline max |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 h cumulative | 1h 0m | 0 | - | - | - | 0 | x1 | 0 | $0.39 | $1.6K | $11.49M |
| 5 h cumulative | 5h 0m | 0 | - | - | - | 0 | x1 | 0 | $0.39 | $19.2K | $138.26M |
| prestige #1 | 5h 24m | 1 | 5h 24m | 25 | 0.08 | 25 | x1.25 | 12 | $0.89 | $0.89 | $7.66K |
| 10 h cumulative | 10h 0m | 3 | 1h 40m | 25 | 0.25 | 75 | x1.75 | 24 | $2.68 | $28K | $423.32M |

### prestige policy: rate

| snapshot | at | prestiges | run time | Cores (run) | Cores/min | lifetime Cores | mult | ranks | start $/s | active $/s | offline max |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 h cumulative | 1h 0m | 0 | - | - | - | 0 | x1 | 0 | $0.39 | $1.6K | $11.49M |
| prestige #1 | 1h 54m | 1 | 1h 54m | 5 | 0.04 | 5 | x1.05 | 4 | $0.49 | $0.49 | $3.85K |
| 5 h cumulative | 5h 0m | 3 | 1h 14m | 5 | 0.07 | 15 | x1.15 | 9 | $0.71 | $617 | $5.33M |
| prestige #5 | 6h 32m | 5 | 51m 0s | 5 | 0.1 | 25 | x1.25 | 12 | $0.89 | $0.89 | $7.66K |
| 10 h cumulative | 10h 0m | 9 | 38m 10s | 5 | 0.13 | 45 | x1.45 | 18 | $1.94 | $7.34K | $103.03M |

## Short-run farming

Immediate prestiging (balanced/balanced): 11 runs, first 1h 45m, shortest 32m 10s, Cores/min first 0.05 -> best 0.16.

