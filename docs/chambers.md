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
| The Box | 0.1 | 1.0 | 3.6 | 11.4 | 30.3 | 62.3 | 105.3 |
| The Funnel | 0.4 | 1.6 | 6.9 | 19.3 | 36.5 | 64.3 | 104.2 |
| The Bowl | 0.2 | 1.0 | 4.0 | 11.3 | 28.4 | 60.3 | 98.2 |
| The Hexagon | 0.3 | 1.0 | 4.3 | 14.4 | 26.1 | 57.1 | 100.2 |
| The Diamond | 0.2 | 1.3 | 5.9 | 17.0 | 29.8 | 59.8 | 104.7 |
| The Hourglass | 0.2 | 1.1 | 5.5 | 17.3 | 33.9 | 52.4 | 88.2 |
| The Tower | 0.2 | 1.2 | 5.6 | 21.8 | 53.6 | 100.7 | 138.8 |
| The Trapezoid | 0.3 | 0.9 | 4.3 | 12.8 | 23.8 | 59.9 | 104.9 |
| The Octagon | 0.2 | 0.9 | 3.7 | 11.2 | 25.4 | 58.8 | 98.3 |

Relative to The Box (same ball count; pads = the same fraction of the chamber capacity):

| chamber | 1 ball / 1 pad | 5 balls / 1 pad | 10 balls / 3 pads | 20 balls / 5 pads | 35 balls / half pads | 50 balls / all pads | 100 balls / all pads |
|---|---|---|---|---|---|---|---|
| The Box | 1.00× | 1.00× | 1.00× | 1.00× | 1.00× | 1.00× | 1.00× |
| The Funnel | 2.76× | 1.64× | 1.89× | 1.69× | 1.21× | 1.03× | 0.99× |
| The Bowl | 1.26× | 1.03× | 1.10× | 0.99× | 0.94× | 0.97× | 0.93× |
| The Hexagon | 1.88× | 1.00× | 1.18× | 1.26× | 0.86× | 0.92× | 0.95× |
| The Diamond | 1.50× | 1.36× | 1.62× | 1.48× | 0.98× | 0.96× | 0.99× |
| The Hourglass | 1.26× | 1.14× | 1.52× | 1.51× | 1.12× | 0.84× | 0.84× |
| The Tower | 1.38× | 1.28× | 1.54× | 1.91× | 1.77× | 1.62× | 1.32× |
| The Trapezoid | 1.88× | 0.93× | 1.16× | 1.12× | 0.79× | 0.96× | 1.00× |
| The Octagon | 1.38× | 0.98× | 1.00× | 0.98× | 0.84× | 0.94× | 0.93× |

## Measured physics at 20 balls, 5 pads

| chamber | hits/ball/s | mean speed px/s | mean bounce height px | ceiling hits/ball/min | near-stationary % | recycles/ball/min | escaped | mean height (0 top – 1 bottom) | physics ms per simulated s |
|---|---|---|---|---|---|---|---|---|---|
| The Box | 0.573 | 424 | 153 | 0.85 | 0.7 | 0.00 | 0 | 0.57 | 2.1 |
| The Funnel | 0.965 | 471 | 129 | 3.00 | 0.4 | 0.00 | 0 | 0.52 | 1.8 |
| The Bowl | 0.565 | 396 | 112 | 0.90 | 0.8 | 0.00 | 0 | 0.57 | 2.2 |
| The Hexagon | 0.722 | 393 | 101 | 0.45 | 0.8 | 0.00 | 0 | 0.60 | 3.2 |
| The Diamond | 0.850 | 409 | 95 | 0.35 | 0.6 | 0.00 | 0 | 0.56 | 2.7 |
| The Hourglass | 0.863 | 417 | 74 | 0.00 | 1.1 | 0.00 | 0 | 0.69 | 3.0 |
| The Tower | 1.092 | 394 | 86 | 0.70 | 1.1 | 0.00 | 0 | 0.63 | 1.5 |
| The Trapezoid | 0.642 | 424 | 126 | 0.35 | 0.5 | 0.00 | 0 | 0.61 | 2.9 |
| The Octagon | 0.562 | 403 | 114 | 0.30 | 0.8 | 0.00 | 0 | 0.61 | 2.0 |

## Measured physics at 50 balls, all pads

| chamber | hits/ball/s | mean speed px/s | mean bounce height px | ceiling hits/ball/min | near-stationary % | recycles/ball/min | escaped | mean height (0 top – 1 bottom) | physics ms per simulated s |
|---|---|---|---|---|---|---|---|---|---|
| The Box | 1.246 | 427 | 72 | 1.96 | 0.7 | 0.00 | 0 | 0.63 | 5.7 |
| The Funnel | 1.287 | 425 | 63 | 3.18 | 0.7 | 0.00 | 0 | 0.57 | 9.6 |
| The Bowl | 1.206 | 419 | 62 | 3.20 | 0.7 | 0.00 | 0 | 0.56 | 6.6 |
| The Hexagon | 1.143 | 375 | 53 | 0.64 | 0.9 | 0.00 | 0 | 0.61 | 7.5 |
| The Diamond | 1.196 | 369 | 48 | 0.46 | 0.9 | 0.00 | 0 | 0.57 | 12.6 |
| The Hourglass | 1.047 | 375 | 50 | 5.18 | 1.3 | 0.00 | 0 | 0.63 | 9.0 |
| The Tower | 2.015 | 401 | 39 | 2.70 | 1.0 | 0.00 | 0 | 0.64 | 5.9 |
| The Trapezoid | 1.197 | 379 | 54 | 0.30 | 0.9 | 0.00 | 0 | 0.67 | 8.2 |
| The Octagon | 1.175 | 415 | 64 | 0.86 | 0.7 | 0.00 | 0 | 0.61 | 3.8 |

## Simulated fresh-save economy per chamber (balanced buyer, $10 new-game grant, no permanent bonuses)

For comparison only: chambers other than The Box are not available to a fresh save; this shows what the same buyer would earn there.

| chamber | first merge | first extra pad | 10 balls | 20 balls | earned @60 min | income @60 min | earned @120 min | time to the first-Rebirth threshold ($5M) |
|---|---|---|---|---|---|---|---|---|
| The Box | 4m 37s | 3m 15s | 6m 20s | 26m 32s | $14.85M | $14.02K/s | $302.55M | 44m 0s |
| The Funnel | 2m 51s | 1m 46s | 3m 48s | 18m 59s | $110.57M | $135.13K/s | $1.15B | 26m 0s |
| The Bowl | 3m 51s | 3m 2s | 5m 25s | 23m 31s | $14.93M | $12.13K/s | $240.99M | 41m 0s |
| The Hexagon | 3m 53s | 2m 54s | 5m 8s | 21m 2s | $31.76M | $29.04K/s | $590.29M | 35m 0s |
| The Diamond | 3m 24s | 2m 19s | 4m 30s | 17m 29s | $60.9M | $111.65K/s | $891.64M | 30m 0s |
| The Hourglass | 4m 6s | 3m 10s | 5m 15s | 18m 58s | $65.36M | $110.61K/s | $825.04M | 31m 0s |
| The Tower | 3m 37s | 2m 32s | 4m 40s | 19m 51s | $214.15M | $218.55K/s | $2.04B | 26m 0s |
| The Trapezoid | 4m 4s | 3m 11s | 5m 45s | 22m 44s | $23.11M | $23.68K/s | $487.41M | 38m 0s |
| The Octagon | 4m 29s | 3m 17s | 6m 1s | 25m 27s | $12.77M | $10.12K/s | $218.59M | 44m 0s |

