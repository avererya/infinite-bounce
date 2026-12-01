# Core Drop benchmark (SIMULATED, headless)

Board v1 (`src/coredrop/board.ts`), fixed step 8.33 ms, limit 15 s. Every number below comes from running the shipped simulation (`simulateDrop`), the same function the game uses; nothing here is player data or a physical-device measurement.

## Reward distribution — uniform release positions (20,000 drops, one seed per drop)

| Bonus | Target | Measured | Difference |
|---|---:|---:|---:|
| 2% | 40% | 41.37% | +1.37 pp |
| 4% | 30% | 29.37% | -0.63 pp |
| 7% | 20% | 18.75% | -1.25 pp |
| 10% | 10% | 10.52% | +0.52 pp |

Measured probabilities sum to 100.00% (fallbacks, if any, count as 2%). Average landing bonus **4.37%** (target 4.40%).

### Individual slots

| Slot | Bonus | Width | Measured |
|---|---:|---:|---:|
| Far left | 10% | 25 | 5.38% |
| Left outer | 7% | 37 | 9.38% |
| Left inner | 4% | 40 | 14.64% |
| Center | 2% | 96 | 41.37% |
| Right inner | 4% | 40 | 14.73% |
| Right outer | 7% | 37 | 9.37% |
| Far right | 10% | 25 | 5.13% |

Left/right symmetry: left three slots 29.41%, right three 29.23% (difference 0.17 pp).

### Timing and robustness

| Measure | Value |
|---|---:|
| Mean simulated drop time (release → landing) | 5.42 s |
| Median | 5.51 s |
| 95th percentile | 7.22 s |
| Maximum | 7.68 s |
| Drops needing a stuck-ball recovery nudge | 0 (0.00%), 0 nudges |
| Fallbacks (limit reached / escaped) | 0 (0.00%) |
| Escaped balls | 0 |

Times are simulated physics seconds; the game plays them back in real time (3× faster with reduced motion), then shows the result (~0.3 s).

## Release-position analysis (1,000 drops per position, 21 positions)

| Release x (offset) | 2% | 4% | 7% | 10% | Avg bonus |
|---|---:|---:|---:|---:|---:|
| 100 (-50) | 27.2% | 39.6% | 27.7% | 5.5% | 4.62% |
| 105 (-45) | 36.9% | 33.6% | 22.2% | 7.3% | 4.37% |
| 110 (-40) | 34.8% | 28.1% | 29.0% | 8.1% | 4.66% |
| 115 (-35) | 44.6% | 28.1% | 13.6% | 13.7% | 4.34% |
| 120 (-30) | 48.2% | 25.7% | 11.2% | 14.9% | 4.27% |
| 125 (-25) | 40.5% | 23.0% | 23.2% | 13.3% | 4.68% |
| 130 (-20) | 43.0% | 25.2% | 17.5% | 14.3% | 4.52% |
| 135 (-15) | 38.6% | 30.8% | 16.9% | 13.7% | 4.56% |
| 140 (-10) | 48.9% | 28.6% | 16.6% | 5.9% | 3.87% |
| 145 (-5) | 46.3% | 27.7% | 20.7% | 5.3% | 4.01% |
| 150 (+0) | 32.7% | 43.4% | 15.2% | 8.7% | 4.32% |
| 155 (+5) | 42.8% | 31.3% | 21.8% | 4.1% | 4.04% |
| 160 (+10) | 48.9% | 28.0% | 16.2% | 6.9% | 3.92% |
| 165 (+15) | 37.7% | 28.7% | 18.3% | 15.3% | 4.71% |
| 170 (+20) | 39.1% | 25.6% | 18.9% | 16.4% | 4.77% |
| 175 (+25) | 43.6% | 22.1% | 18.4% | 15.9% | 4.63% |
| 180 (+30) | 49.3% | 27.8% | 9.2% | 13.7% | 4.11% |
| 185 (+35) | 42.0% | 30.3% | 13.8% | 13.9% | 4.41% |
| 190 (+40) | 38.4% | 24.1% | 29.2% | 8.3% | 4.61% |
| 195 (+45) | 40.6% | 30.8% | 22.4% | 6.2% | 4.23% |
| 200 (+50) | 27.9% | 40.1% | 25.0% | 7.0% | 4.61% |

- Highest 10% rate: x=170 (16.4%). Lowest: x=155 (4.1%).
- Highest expected bonus: x=170 (4.77%, vs 4.37% for uniform play).
- No position gives a guaranteed or near-guaranteed high reward: the best position's 10% rate is 16.4% and its 2% rate is still 39.1%.

## Independent seed sets (5,000 random-position drops each)

| Seed set | 2% | 4% | 7% | 10% | Avg bonus |
|---|---:|---:|---:|---:|---:|
| 11 | 40.72% | 29.54% | 18.74% | 11.00% | 4.41% |
| 22 | 41.26% | 29.34% | 18.80% | 10.60% | 4.37% |
| 33 | 42.52% | 29.20% | 18.00% | 10.28% | 4.31% |

## Expected bonus Cores at representative base rewards (CALCULATED from the distributions above)

| Base | Skip | Target dist. | Measured dist. | Best position | Always 10% | Effective % (measured) |
|---:|---:|---:|---:|---:|---:|---:|
| 5 | 1 | 1 | 1 | 1 | 1 | 20.00% |
| 10 | 1 | 1 | 1 | 1 | 1 | 10.00% |
| 25 | 1 | 1.4 | 1.4 | 1.52 | 3 | 5.59% |
| 50 | 1 | 2.3 | 2.28 | 2.48 | 5 | 4.55% |
| 100 | 2 | 4.4 | 4.37 | 4.77 | 10 | 4.37% |
| 1K | 20 | 44 | 43.7 | 47.7 | 100 | 4.37% |
| 10K | 200 | 440 | 436 | 476 | 1K | 4.37% |
| 1M | 20K | 44K | 43.66K | 47.69K | 100K | 4.37% |
| 1B | 20M | 44M | 43.66M | 47.69M | 100M | 4.37% |
| 1Qa | 20T | 44T | 43.66T | 47.69T | 100T | 4.37% |
| 1No | 20Oc | 44Oc | 43.66Oc | 47.69Oc | 100Oc | 4.37% |

Rounding up makes small rewards worth much more than the nominal percentage (5 Cores → +1 = 20%, whatever the slot).

## Campaigns: Rebirth at 5× the minimum reward (SIMULATED, balanced buyer, balanced skills, aggressive spending, best chamber, no offline time)

Mean minigame time per Rebirth assumed 8.4 s (simulated drop + 3 s aiming/reveal; skip 1 s). Lifetime Cores / passive bonus / active time at each Rebirth count.

| Scenario | #10 Cores | #25 Cores | #50 Cores | #100 Cores | #250 Cores | #250 passive | #250 active time | vs none (#250 Cores) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| No Core Drop (v0.3.3) | 250 | 625 | 1.27K | 2.79K | 7.83K | +45% | 10.0 h | 0.0% |
| Always skip (+2%) | 260 | 650 | 1.33K | 2.9K | 8.13K | +49% | 9.7 h | 3.8% |
| Target distribution 40/30/20/10 | 267 | 658 | 1.36K | 2.97K | 8.35K | +265% | 10.1 h | 6.5% |
| Measured physics (uniform release) | 263 | 659 | 1.37K | 2.98K | 8.36K | +273% | 10.1 h | 6.7% |
| Best release position (x=170) | 262 | 661 | 1.37K | 3K | 8.41K | +32% | 10.1 h | 7.3% |
| Always +10% (sensitivity only) | 280 | 700 | 1.46K | 3.13K | 8.86K | +162% | 9.7 h | 13.1% |

First 10 Rebirth rewards — none: 25, 25, 25, 25, 25, 25, 25, 25, 25, 25; measured: 27, 26, 26, 26, 27, 26, 26, 26, 27, 26; always 10%: 28, 28, 28, 28, 28, 28, 28, 28, 28, 28.

## Campaigns: Rebirth as soon as eligible (SIMULATED, balanced buyer, balanced skills, aggressive spending, best chamber, no offline time)

Mean minigame time per Rebirth assumed 8.4 s (simulated drop + 3 s aiming/reveal; skip 1 s). Lifetime Cores / passive bonus / active time at each Rebirth count.

| Scenario | #10 Cores | #25 Cores | #50 Cores | #100 Cores | #250 Cores | #250 passive | #250 active time | vs none (#250 Cores) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| No Core Drop (v0.3.3) | 50 | 125 | 250 | 500 | 1.27K | +38% | 18.2 h | 0.0% |
| Always skip (+2%) | 60 | 150 | 300 | 600 | 1.56K | +2% | 16.2 h | 22.6% |
| Target distribution 40/30/20/10 | 60 | 150 | 300 | 600 | 1.56K | +2% | 16.8 h | 22.6% |
| Measured physics (uniform release) | 60 | 150 | 300 | 600 | 1.56K | +2% | 16.8 h | 22.6% |
| Best release position (x=170) | 60 | 150 | 300 | 600 | 1.56K | +2% | 16.8 h | 22.6% |
| Always +10% (sensitivity only) | 60 | 150 | 300 | 600 | 1.56K | +2% | 16.8 h | 22.6% |

First 10 Rebirth rewards — none: 5, 5, 5, 5, 5, 5, 5, 5, 5, 5; measured: 6, 6, 6, 6, 6, 6, 6, 6, 6, 6; always 10%: 6, 6, 6, 6, 6, 6, 6, 6, 6, 6.

