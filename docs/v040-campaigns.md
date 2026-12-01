# Multi-Rebirth campaigns: features and ball growth (v0.4.0, SIMULATED)

Continuous active play (no offline time), balanced buyer that keeps merging by hand, aggressive Core spending on the cheapest available node anywhere, chamber "best", 1 s steps on the measured hit model. Modes keep identical spending rules: nodes of a feature that is OFF in a mode are never bought (their Cores go elsewhere). Abilities are activated "immediately whenever ready" in the ability modes. Auto Merge uses minimum 1 ball, no tier limit, no reserve. **Not player data.**

## Rebirth policy: as soon as eligible

| mode | #1 | #5 | #10 | #25 | #50 | #100 | #250 | #500 |
|---|---|---|---|---|---|---|---|---|
| none (no abilities, no Auto Merge) | 0.6 h | 1.5 h | 2.3 h | 4.5 h | 7.2 h | 10.7 h | 18.2 h | 31.3 h |
| Auto Merge only | 0.6 h | 1.5 h | 2.3 h | 4.5 h | 7.2 h | 10.6 h | 17.7 h | 30.0 h |
| abilities only | 0.6 h | 1.5 h | 2.3 h | 4.5 h | 7.0 h | 10.2 h | 16.7 h | 27.6 h |
| Auto Merge + abilities | 0.6 h | 1.5 h | 2.3 h | 4.5 h | 7.1 h | 10.2 h | 16.7 h | 27.2 h |

Cumulative active hours to reach each Rebirth. Details at #100 / #250 / #500:

| mode | lifetime Cores #100 / #250 / #500 | run length at #100 / #250 / #500 | ability ranks (sum of 4) · Auto Merge rank at #500 | activations · automatic merges (whole campaign) | Merge Madness savings |
|---|---|---|---|---|---|
| none (no abilities, no Auto Merge) | 500 / 1.27K / 2.77K | 3.5 min / 2.4 min / 6.8 min | 0 · 0 | 0 · 0 | $0 |
| Auto Merge only | 500 / 1.26K / 2.77K | 3.3 min / 2.4 min / 6.7 min | 0 · 3 | 0 · 1.7K | $0 |
| abilities only | 500 / 1.26K / 2.76K | 3.3 min / 2.6 min / 3.8 min | 12 · 0 | 1.13K · 0 | $1.05B |
| Auto Merge + abilities | 500 / 1.26K / 2.75K | 2.3 min / 2.5 min / 2.8 min | 10 · 3 | 1.1K · 1.48K | $930.08M |

## Rebirth policy: at 5× the minimum reward

| mode | #1 | #5 | #10 | #25 | #50 | #100 | #250 | #500 |
|---|---|---|---|---|---|---|---|---|
| none (no abilities, no Auto Merge) | 0.9 h | 1.9 h | 2.7 h | 4.2 h | 5.4 h | 6.9 h | 10.0 h | 14.3 h |
| Auto Merge only | 0.9 h | 1.9 h | 2.7 h | 4.2 h | 5.4 h | 6.7 h | 9.3 h | 13.9 h |
| abilities only | 0.9 h | 1.9 h | 2.7 h | 3.9 h | 5.1 h | 6.4 h | 9.4 h | 13.8 h |
| Auto Merge + abilities | 0.9 h | 1.9 h | 2.7 h | 4.0 h | 5.0 h | 6.2 h | 8.9 h | 13.5 h |

Cumulative active hours to reach each Rebirth. Details at #100 / #250 / #500:

| mode | lifetime Cores #100 / #250 / #500 | run length at #100 / #250 / #500 | ability ranks (sum of 4) · Auto Merge rank at #500 | activations · automatic merges (whole campaign) | Merge Madness savings |
|---|---|---|---|---|---|
| none (no abilities, no Auto Merge) | 2.79K / 7.83K / 17.19K | 1.5 min / 1.3 min / 4.3 min | 0 · 0 | 0 · 0 | $0 |
| Auto Merge only | 2.79K / 7.79K / 16.98K | 1.5 min / 0.9 min / 1.3 min | 0 · 6 | 0 · 1.83K | $0 |
| abilities only | 2.85K / 8.05K / 17.14K | 1.3 min / 1.2 min / 0.7 min | 20 · 0 | 605 · 0 | $3.3B |
| Auto Merge + abilities | 2.87K / 7.99K / 16.92K | 1.3 min / 1.6 min / 3.9 min | 20 · 6 | 583 · 1.7K | $2.2B |

## Long-term progression by ball purchase growth (Rebirth at 5× the minimum reward)

| growth | mode | #25 | #100 | #250 | lifetime Cores at #250 |
|---|---|---|---|---|---|
| 25.0% | none (no abilities, no Auto Merge) | 4.2 h | 6.9 h | 10.0 h | 7.83K |
| 25.0% | Auto Merge + abilities | 4.0 h | 6.2 h | 8.9 h | 7.99K |
| 22.5% | none (no abilities, no Auto Merge) | 3.8 h | 6.4 h | 9.4 h | 7.84K |
| 22.5% | Auto Merge + abilities | 3.6 h | 5.7 h | 8.3 h | 7.86K |
| 20.0% | none (no abilities, no Auto Merge) | 3.4 h | 5.9 h | 8.8 h | 7.9K |
| 20.0% | Auto Merge + abilities | 3.1 h | 5.2 h | 7.7 h | 7.88K |
| 17.5% | none (no abilities, no Auto Merge) | 3.2 h | 5.7 h | 8.5 h | 7.89K |
| 17.5% | Auto Merge + abilities | 3.0 h | 5.0 h | 7.6 h | 7.96K |
| 15.0% | none (no abilities, no Auto Merge) | 3.1 h | 5.5 h | 8.2 h | 8K |
| 15.0% | Auto Merge + abilities | 2.9 h | 4.9 h | 7.2 h | 8.12K |

Wall time 4.5 min.
