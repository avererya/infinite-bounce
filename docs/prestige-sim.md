# Prestige simulation (v0.2.0)

Simulated, perfect-reaction buyer, measured hit-rate model, 10 h per campaign, threshold $50B. **Simulated, not measured from players.**

## Tree cost (Cores)

| Branch | Total Core cost to max |
|---|---|
| Income | 6.49K |
| Head Start | 984 |
| Engineering | 5.58K |
| Idle | 597 |
| **Whole tree** | **13.65K** |

## Time to first threshold under permanent progression (balanced buyer)

- no skills: 38m 5s (start: 1 balls tier 1, 1 pads lvl 1, $0)
- max Head Start only: 5m 14s (start: 11 balls tier 4, 6 pads lvl 4, $1K)
- whole tree maxed: 10s (start: 11 balls tier 4, 6 pads lvl 4, $1K)
- whole tree maxed + 1e6 lifetime Cores: 2s (start: 11 balls tier 4, 6 pads lvl 4, $1K)

## Campaign overview

| purchase | skills | prestige policy | #1 at | prestiges | lifetime Cores at end | passive mult | ranks | final $/s |
|---|---|---|---|---|---|---|---|---|
| balanced | balanced | immediate | 38m 5s | 1098 | 17.86K | x179 | 171 | $124.39M |
| merge | balanced | immediate | 1h 9m | 11 | 55 | x1.55 | 20 | $124.02K |
| balls | balanced | immediate | 3h 40m | 2 | 10 | x1.1 | 7 | $9.3M |
| pads | balanced | immediate | 3h 21m | 3 | 15 | x1.15 | 9 | $1.62M |
| padlevels | balanced | immediate | 3h 10m | 3 | 15 | x1.15 | 9 | $8.82M |
| balanced | income | immediate | 38m 5s | 3011 | 56.69K | x567 | 171 | $393.23M |
| balanced | headstart | immediate | 38m 5s | 33 | 165 | x2.65 | 19 | $446.75M |
| balanced | engineering | immediate | 38m 5s | 23 | 115 | x2.15 | 15 | $66.86M |
| balanced | idle | immediate | 38m 5s | 22 | 110 | x2.1 | 14 | $157.78M |
| balanced | balanced | x2 | 1h 0m | 4303 | 329.3K | x3.29K | 171 | $2.28B |
| balanced | balanced | x5 | 2h 0m | 6305 | 1.53M | x15.29K | 171 | $10.58B |
| balanced | balanced | rate | 41m 30s | 21 | 106 | x2.06 | 30 | $83.44B |

## Snapshots (balanced buyer, balanced skills)

### prestige policy: immediate

| snapshot | at | prestiges | run time | Cores (run) | Cores/min | lifetime Cores | mult | ranks | start $/s | active $/s | offline max |
|---|---|---|---|---|---|---|---|---|---|---|---|
| prestige #1 | 38m 5s | 1 | 38m 5s | 5 | 0.13 | 5 | x1.05 | 4 | $0.36 | $0.36 | $2.88K |
| 1 h cumulative | 1h 0m | 1 | 38m 5s | 5 | 0.13 | 5 | x1.05 | 4 | $0.36 | $43.57M | $345.05B |
| prestige #5 | 2h 10m | 5 | 17m 26s | 5 | 0.29 | 25 | x1.25 | 12 | $0.66 | $0.66 | $5.74K |
| prestige #10 | 3h 21m | 10 | 11m 49s | 5 | 0.42 | 50 | x1.5 | 19 | $1.98 | $1.98 | $27.83K |
| 5 h cumulative | 5h 0m | 21 | 7m 20s | 5 | 0.68 | 105 | x2.05 | 30 | $7.44 | $72.71M | $1.47T |
| prestige #25 | 5h 22m | 25 | 5m 55s | 5 | 0.85 | 125 | x2.25 | 33 | $9.11 | $9.11 | $196.76K |
| prestige #50 | 7h 4m | 50 | 2m 49s | 5 | 1.78 | 250 | x3.5 | 47 | $106 | $106 | $3.36M |
| 10 h cumulative | 10h 0m | 1097 | 2s | 11 | 330 | 17.85K | x179 | 171 | $124.32M | $5.18T | $671.02Qa |

### prestige policy: x2

| snapshot | at | prestiges | run time | Cores (run) | Cores/min | lifetime Cores | mult | ranks | start $/s | active $/s | offline max |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 h cumulative | 1h 0m | 0 | - | - | - | 0 | x1 | 0 | $0.29 | $137.97M | $993.38B |
| prestige #1 | 1h 0m | 1 | 1h 0m | 10 | 0.17 | 10 | x1.1 | 7 | $0.44 | $0.44 | $3.52K |
| prestige #5 | 2h 53m | 5 | 19m 51s | 10 | 0.5 | 50 | x1.5 | 19 | $1.98 | $1.98 | $27.83K |
| prestige #10 | 4h 6m | 10 | 12m 51s | 10 | 0.78 | 100 | x2 | 29 | $7.26 | $7.26 | $146.35K |
| 5 h cumulative | 5h 0m | 15 | 8m 16s | 10 | 1.21 | 150 | x2.5 | 36 | $14.9 | $712.77M | $19.24T |
| prestige #25 | 5h 54m | 25 | 4m 0s | 10 | 2.5 | 250 | x3.5 | 47 | $88.8 | $88.8 | $2.81M |
| prestige #50 | 6h 48m | 50 | 53s | 10 | 11.3 | 500 | x6 | 65 | $2.43K | $2.43K | $106.91M |
| 10 h cumulative | 10h 0m | 4302 | 2s | 187 | 5.61K | 329.11K | x3.29K | 171 | $2.28B | $1.44Qa | $186.79Qi |

### prestige policy: x5

| snapshot | at | prestiges | run time | Cores (run) | Cores/min | lifetime Cores | mult | ranks | start $/s | active $/s | offline max |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 h cumulative | 1h 0m | 0 | - | - | - | 0 | x1 | 0 | $0.29 | $137.97M | $993.38B |
| prestige #1 | 2h 0m | 1 | 2h 0m | 25 | 0.21 | 25 | x1.25 | 12 | $0.66 | $0.66 | $5.74K |
| prestige #5 | 4h 14m | 5 | 19m 57s | 25 | 1.25 | 125 | x2.25 | 33 | $9.11 | $9.11 | $196.76K |
| 5 h cumulative | 5h 0m | 8 | 10m 29s | 25 | 2.38 | 200 | x3 | 42 | $18.8 | $5.2B | $140.33T |
| prestige #10 | 5h 11m | 10 | 9m 12s | 25 | 2.72 | 250 | x3.5 | 47 | $88.8 | $88.8 | $2.81M |
| prestige #25 | 5h 58m | 25 | 1m 30s | 25 | 16.7 | 625 | x7.25 | 73 | $3.86K | $3.86K | $198.24M |
| prestige #50 | 6h 13m | 50 | 20s | 25 | 75 | 1.25K | x13.5 | 97 | $327.05K | $327.05K | $23.26B |
| 10 h cumulative | 10h 0m | 6304 | 2s | 559 | 16.77K | 1.53M | x15.28K | 171 | $10.58B | $18.29Qa | $2.37Sx |

### prestige policy: rate

| snapshot | at | prestiges | run time | Cores (run) | Cores/min | lifetime Cores | mult | ranks | start $/s | active $/s | offline max |
|---|---|---|---|---|---|---|---|---|---|---|---|
| prestige #1 | 41m 30s | 1 | 41m 30s | 5 | 0.12 | 5 | x1.05 | 4 | $0.36 | $0.36 | $2.88K |
| 1 h cumulative | 1h 0m | 1 | 41m 30s | 5 | 0.12 | 5 | x1.05 | 4 | $0.36 | $32.63M | $258.43B |
| prestige #5 | 2h 22m | 5 | 19m 10s | 5 | 0.26 | 25 | x1.25 | 12 | $0.66 | $0.66 | $5.74K |
| prestige #10 | 3h 39m | 10 | 13m 0s | 5 | 0.38 | 50 | x1.5 | 19 | $1.98 | $1.98 | $27.83K |
| 5 h cumulative | 5h 0m | 17 | 9m 30s | 5 | 0.53 | 85 | x1.85 | 26 | $6.04 | $401.13M | $6.07T |
| 10 h cumulative | 10h 0m | 21 | 8m 0s | 5 | 0.63 | 106 | x2.06 | 30 | $7.48 | $83.44B | $1.68Qa |

## Short-run farming

Immediate prestiging (balanced/balanced): 1098 runs, first 38m 5s, shortest 2s, Cores/min first 0.13 -> best 1.76K.

