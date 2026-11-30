# Chambers (v0.3)

MEASURED = headless Matter.js runs (60 s per cell after an 8 s warm-up, one seed per cell, table values are the running maximum along the ball-count axis; see `docs/physics-measurements.txt`). SIMULATED = perfect-reaction balanced buyer on those tables, fresh state, no permanent bonuses. Not player data.

## Layouts and unlocks

| chamber | unlock (completed Rebirths) | pads | outline | description |
|---|---|---|---|---|
| The Box | 0 | 13 | 4 corners | A plain rectangle with a flat floor. Balls are not funnelled anywhere: fill the floor first, then climb the walls. |
| The Funnel | 1 | 11 | 6 corners | The original tapered chamber: angled lower walls feed balls toward the bottom pad. |
| The Bowl | 3 | 15 | 14 corners | A smooth curved floor made of eleven short segments. Balls roll toward the middle and keep bouncing in a wide arc. |
| The Hexagon | 5 | 9 | 6 corners | Six sides with pointed left and right corners. The lower slopes throw balls back toward the centre. |
| The Diamond | 10 | 9 | 6 corners | Tall angled sides narrowing to short flat ends. Balls spend a lot of time on the long lower slopes. |
| The Hourglass | 15 | 11 | 10 corners | A narrow waist joins a wide upper and lower chamber. Balls are caught on the upper slopes, drop through the waist and land on a wide floor. |
| The Tower | 25 | 13 | 4 corners | A tall, narrow shaft. Balls cannot spread out, so they bounce straight up and down past a stack of wall pads. |
| The Trapezoid | 40 | 9 | 4 corners | Narrow at the top and wide at the bottom. The leaning walls make balls glance off sideways before settling on the wide floor. |
| The Octagon | 50 | 13 | 8 corners | Eight sides: a wide floor, angled lower corners and tall straight walls. Corner shots feed pads on every side. |

Pad purchase order (bottom-up; the left half mirrors the right):

* **The Box** (13): 1. Bottom centre · 2. Lower right 1 · 3. Lower left 1 · 4. Lower right 2 · 5. Lower left 2 · 6. Lower right 3 · 7. Lower left 3 · 8. Middle right 1 · 9. Middle left 1 · 10. Middle right 2 · 11. Middle left 2 · 12. Upper right · 13. Upper left
* **The Funnel** (11): 1. Bottom centre · 2. Lower right angle · 3. Lower left angle · 4. Upper right angle · 5. Upper left angle · 6. Lower right wall · 7. Lower left wall · 8. Middle right wall · 9. Middle left wall · 10. Upper right wall · 11. Upper left wall
* **The Bowl** (15): 1. Bottom centre · 2. Lower right 1 · 3. Lower left 1 · 4. Lower right 2 · 5. Lower left 2 · 6. Lower right 3 · 7. Lower left 3 · 8. Middle right 1 · 9. Middle left 1 · 10. Middle right 2 · 11. Middle left 2 · 12. Upper right 1 · 13. Upper left 1 · 14. Upper right 2 · 15. Upper left 2
* **The Hexagon** (9): 1. Bottom centre · 2. Lower right 1 · 3. Lower left 1 · 4. Lower right 2 · 5. Lower left 2 · 6. Middle right 1 · 7. Middle left 1 · 8. Middle right 2 · 9. Middle left 2
* **The Diamond** (9): 1. Bottom centre · 2. Lower right 1 · 3. Lower left 1 · 4. Lower right 2 · 5. Lower left 2 · 6. Middle right 1 · 7. Middle left 1 · 8. Middle right 2 · 9. Middle left 2
* **The Hourglass** (11): 1. Bottom centre · 2. Lower right 1 · 3. Lower left 1 · 4. Lower right 2 · 5. Lower left 2 · 6. Lower right 3 · 7. Lower left 3 · 8. Upper right 1 · 9. Upper left 1 · 10. Upper right 2 · 11. Upper left 2
* **The Tower** (13): 1. Bottom centre · 2. Lower right 1 · 3. Lower left 1 · 4. Lower right 2 · 5. Lower left 2 · 6. Middle right 1 · 7. Middle left 1 · 8. Middle right 2 · 9. Middle left 2 · 10. Upper right 1 · 11. Upper left 1 · 12. Upper right 2 · 13. Upper left 2
* **The Trapezoid** (9): 1. Bottom centre · 2. Lower right 1 · 3. Lower left 1 · 4. Lower right 2 · 5. Lower left 2 · 6. Lower right 3 · 7. Lower left 3 · 8. Middle right · 9. Middle left
* **The Octagon** (13): 1. Bottom centre · 2. Lower right 1 · 3. Lower left 1 · 4. Lower right 2 · 5. Lower left 2 · 6. Lower right 3 · 7. Lower left 3 · 8. Middle right 1 · 9. Middle left 1 · 10. Middle right 2 · 11. Middle left 2 · 12. Upper right · 13. Upper left

## Measured hits per second (qualifying pad hits; pads active × balls)

| chamber | 1 ball / 1 pad | 5 balls / 1 pad | 10 balls / 3 pads | 20 balls / 5 pads | 35 balls / half pads | 50 balls / all pads | 100 balls / all pads |
|---|---|---|---|---|---|---|---|
| The Box | 0.1 | 0.9 | 3.5 | 11.2 | 29.7 | 61.9 | 105.4 |
| The Funnel | 0.4 | 1.7 | 6.6 | 18.9 | 36.8 | 63.4 | 103.2 |
| The Bowl | 0.2 | 1.2 | 4.0 | 11.5 | 28.8 | 61.8 | 97.2 |
| The Hexagon | 0.2 | 1.2 | 4.4 | 14.3 | 26.8 | 57.3 | 99.1 |
| The Diamond | 0.3 | 1.5 | 5.8 | 17.1 | 29.5 | 59.6 | 104.2 |
| The Hourglass | 0.1 | 1.1 | 5.6 | 19.3 | 33.5 | 54.1 | 89.3 |
| The Tower | 0.1 | 1.5 | 5.3 | 22.1 | 52.2 | 100.9 | 124.5 |
| The Trapezoid | 0.2 | 1.0 | 4.5 | 12.7 | 23.7 | 58.6 | 105.4 |
| The Octagon | 0.2 | 0.9 | 3.6 | 11.2 | 25.7 | 58.2 | 97.1 |

Relative to The Box (same ball count; pads = the same fraction of the chamber capacity):

| chamber | 1 ball / 1 pad | 5 balls / 1 pad | 10 balls / 3 pads | 20 balls / 5 pads | 35 balls / half pads | 50 balls / all pads | 100 balls / all pads |
|---|---|---|---|---|---|---|---|
| The Box | 1.00× | 1.00× | 1.00× | 1.00× | 1.00× | 1.00× | 1.00× |
| The Funnel | 4.42× | 1.91× | 1.87× | 1.69× | 1.24× | 1.02× | 0.98× |
| The Bowl | 2.41× | 1.32× | 1.13× | 1.02× | 0.97× | 1.00× | 0.92× |
| The Hexagon | 2.61× | 1.34× | 1.25× | 1.28× | 0.90× | 0.93× | 0.94× |
| The Diamond | 3.41× | 1.66× | 1.65× | 1.53× | 1.00× | 0.96× | 0.99× |
| The Hourglass | 1.41× | 1.19× | 1.58× | 1.72× | 1.13× | 0.88× | 0.85× |
| The Tower | 1.81× | 1.68× | 1.51× | 1.97× | 1.76× | 1.63× | 1.18× |
| The Trapezoid | 2.81× | 1.13× | 1.26× | 1.13× | 0.80× | 0.95× | 1.00× |
| The Octagon | 2.01× | 1.08× | 1.03× | 1.00× | 0.87× | 0.94× | 0.92× |

## Measured physics at 20 balls, 5 pads

| chamber | hits/ball/s | mean speed px/s | mean bounce height px | ceiling hits/ball/min | near-stationary % | recycles/ball/min | escaped | mean height (0 top – 1 bottom) | physics ms per simulated s |
|---|---|---|---|---|---|---|---|---|---|
| The Box | 0.561 | 424 | 159 | 0.70 | 0.8 | 0.00 | 0 | 0.57 | 1.2 |
| The Funnel | 0.948 | 462 | 129 | 3.30 | 0.5 | 0.00 | 0 | 0.52 | 1.7 |
| The Bowl | 0.573 | 392 | 115 | 1.30 | 0.7 | 0.00 | 0 | 0.57 | 1.7 |
| The Hexagon | 0.717 | 401 | 107 | 0.35 | 0.7 | 0.00 | 0 | 0.60 | 1.8 |
| The Diamond | 0.856 | 397 | 88 | 0.25 | 0.8 | 0.00 | 0 | 0.58 | 1.8 |
| The Hourglass | 0.964 | 433 | 76 | 0.00 | 1.1 | 0.25 | 0 | 0.72 | 1.8 |
| The Tower | 1.104 | 391 | 83 | 0.55 | 1.1 | 0.00 | 0 | 0.63 | 1.6 |
| The Trapezoid | 0.636 | 426 | 128 | 0.25 | 0.5 | 0.00 | 0 | 0.61 | 1.4 |
| The Octagon | 0.562 | 395 | 112 | 0.40 | 0.9 | 0.00 | 0 | 0.61 | 1.1 |

## Measured physics at 50 balls, all pads

| chamber | hits/ball/s | mean speed px/s | mean bounce height px | ceiling hits/ball/min | near-stationary % | recycles/ball/min | escaped | mean height (0 top – 1 bottom) | physics ms per simulated s |
|---|---|---|---|---|---|---|---|---|---|
| The Box | 1.237 | 431 | 73 | 1.86 | 0.7 | 0.00 | 0 | 0.62 | 4.1 |
| The Funnel | 1.267 | 415 | 62 | 2.80 | 0.7 | 0.00 | 0 | 0.57 | 6.0 |
| The Bowl | 1.236 | 427 | 65 | 3.22 | 0.7 | 0.00 | 0 | 0.56 | 5.3 |
| The Hexagon | 1.145 | 385 | 57 | 0.78 | 0.8 | 0.00 | 0 | 0.61 | 4.7 |
| The Diamond | 1.193 | 368 | 48 | 0.26 | 1.0 | 0.00 | 0 | 0.57 | 6.3 |
| The Hourglass | 1.083 | 375 | 49 | 4.84 | 1.1 | 0.00 | 0 | 0.66 | 5.2 |
| The Tower | 2.018 | 404 | 40 | 3.02 | 0.9 | 0.00 | 0 | 0.64 | 5.2 |
| The Trapezoid | 1.172 | 383 | 57 | 0.52 | 0.8 | 0.00 | 0 | 0.66 | 4.5 |
| The Octagon | 1.165 | 414 | 65 | 1.04 | 0.8 | 0.00 | 0 | 0.61 | 4.4 |

## Simulated fresh-save economy per chamber (balanced buyer, $10 new-game grant, no permanent bonuses)

For comparison only: chambers other than The Box are not available to a fresh save; this shows what the same buyer would earn there.

| chamber | first merge | first extra pad | 10 balls | 20 balls | earned @60 min | income @60 min | earned @120 min | time to the first-Rebirth threshold ($5M) |
|---|---|---|---|---|---|---|---|---|
| The Box | 6m 2s | 5m 7s | 8m 4s | 49m 6s | $760.95K | $893/s | $7.31M | 1h 44m |
| The Funnel | 2m 47s | 1m 42s | 3m 53s | 27m 29s | $4.93M | $3.49K/s | $26.23M | 1h 1m |
| The Bowl | 3m 27s | 2m 39s | 5m 16s | 43m 19s | $1.15M | $1.14K/s | $7.91M | 1h 39m |
| The Hexagon | 3m 44s | 2m 28s | 5m 13s | 38m 41s | $1.94M | $2.12K/s | $12.02M | 1h 22m |
| The Diamond | 2m 57s | 2m 6s | 4m 23s | 31m 15s | $3.55M | $2.59K/s | $17.32M | 1h 9m |
| The Hourglass | 4m 17s | 3m 10s | 5m 55s | 34m 23s | $3.56M | $2.9K/s | $20.98M | 1h 8m |
| The Tower | 3m 8s | 2m 17s | 4m 35s | 29m 9s | $5.77M | $4.29K/s | $41.16M | 57m 0s |
| The Trapezoid | 4m 28s | 3m 23s | 6m 1s | 42m 0s | $1.37M | $1.29K/s | $9.87M | 1h 30m |
| The Octagon | 4m 26s | 3m 16s | 6m 5s | 46m 16s | $925.89K | $1.06K/s | $7.21M | 1h 43m |

