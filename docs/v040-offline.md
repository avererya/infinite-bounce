# Offline income protection (v0.4.0, MEASURED headlessly)

The REAL Game class (frame loop, real Matter.js physics, real payouts, real RateTracker) driven headlessly at 60 Hz with a fake clock (src/sim/headless.ts). Equivalent machines: 25 balls (tiers 3–6) on 7 pads, crit chance 25 %, crit power ×4, Double Hit 15 %, abilities rank 10. Each case plays 30 s, activates the abilities, plays 90 s more, and then the saved offline rate (bias-corrected EMA) is read and a 4-hour offline claim is computed. Same seeds in every case.

| chamber | seed | case | live earnings (120 s) | saved offline rate | ratio to no-ability | 4 h offline claim |
|---|---|---|---|---|---|---|
| box | 3 | no ability | $4.83M | $39.85K/s | ×1.00 | $286.95M |
| box | 3 | Overdrive | $37.82M | $39.85K/s | ×1.00 | $286.95M |
| box | 3 | Critical Frenzy | $7.89M | $39.99K/s | ×1.00 | $287.91M |
| box | 3 | Gravity Surge | $6.46M | $41.93K/s | ×1.05 | $301.89M |
| box | 3 | all abilities | $118.02M | $41.61K/s | ×1.04 | $299.57M |
| box | 11 | no ability | $5.03M | $42.31K/s | ×1.00 | $304.64M |
| box | 11 | Overdrive | $38.12M | $42.31K/s | ×1.00 | $304.64M |
| box | 11 | Critical Frenzy | $8.42M | $43.88K/s | ×1.04 | $315.97M |
| box | 11 | Gravity Surge | $6M | $40.65K/s | ×0.96 | $292.65M |
| box | 11 | all abilities | $106.22M | $41.14K/s | ×0.97 | $296.21M |
| box | 29 | no ability | $5.24M | $43.93K/s | ×1.00 | $316.31M |
| box | 29 | Overdrive | $41.27M | $43.93K/s | ×1.00 | $316.31M |
| box | 29 | Critical Frenzy | $8.7M | $45.08K/s | ×1.03 | $324.57M |
| box | 29 | Gravity Surge | $6.1M | $39.8K/s | ×0.91 | $286.56M |
| box | 29 | all abilities | $108.31M | $39.16K/s | ×0.89 | $281.94M |
| funnel | 3 | no ability | $7.37M | $62.35K/s | ×1.00 | $448.93M |
| funnel | 3 | Overdrive | $58.8M | $62.35K/s | ×1.00 | $448.93M |
| funnel | 3 | Critical Frenzy | $12.34M | $63.31K/s | ×1.02 | $455.82M |
| funnel | 3 | Gravity Surge | $9.37M | $61.68K/s | ×0.99 | $444.11M |
| funnel | 3 | all abilities | $171.38M | $61.47K/s | ×0.99 | $442.62M |
| funnel | 11 | no ability | $7.55M | $61.02K/s | ×1.00 | $439.33M |
| funnel | 11 | Overdrive | $57.9M | $61.02K/s | ×1.00 | $439.33M |
| funnel | 11 | Critical Frenzy | $12.28M | $60.65K/s | ×0.99 | $436.65M |
| funnel | 11 | Gravity Surge | $9.29M | $65.17K/s | ×1.07 | $469.24M |
| funnel | 11 | all abilities | $162.37M | $65.12K/s | ×1.07 | $468.83M |
| funnel | 29 | no ability | $7.6M | $62.13K/s | ×1.00 | $447.36M |
| funnel | 29 | Overdrive | $61.41M | $62.13K/s | ×1.00 | $447.36M |
| funnel | 29 | Critical Frenzy | $12.29M | $60.79K/s | ×0.98 | $437.72M |
| funnel | 29 | Gravity Surge | $9.34M | $59.53K/s | ×0.96 | $428.61M |
| funnel | 29 | all abilities | $167.3M | $60.62K/s | ×0.98 | $436.44M |
| tower | 3 | no ability | $9.17M | $75.92K/s | ×1.00 | $546.62M |
| tower | 3 | Overdrive | $73.8M | $75.92K/s | ×1.00 | $546.62M |
| tower | 3 | Critical Frenzy | $15.8M | $76.14K/s | ×1.00 | $548.19M |
| tower | 3 | Gravity Surge | $10.11M | $71.85K/s | ×0.95 | $517.29M |
| tower | 3 | all abilities | $181.06M | $73.2K/s | ×0.96 | $527.07M |
| tower | 11 | no ability | $9.09M | $74.91K/s | ×1.00 | $539.39M |
| tower | 11 | Overdrive | $74.41M | $74.91K/s | ×1.00 | $539.39M |
| tower | 11 | Critical Frenzy | $15.24M | $74.83K/s | ×1.00 | $538.78M |
| tower | 11 | Gravity Surge | $10.52M | $72.79K/s | ×0.97 | $524.11M |
| tower | 11 | all abilities | $187.18M | $72.51K/s | ×0.97 | $522.11M |
| tower | 29 | no ability | $9.32M | $77.33K/s | ×1.00 | $556.75M |
| tower | 29 | Overdrive | $73.91M | $77.33K/s | ×1.00 | $556.75M |
| tower | 29 | Critical Frenzy | $15.18M | $76.55K/s | ×0.99 | $551.13M |
| tower | 29 | Gravity Surge | $10.42M | $80.28K/s | ×1.04 | $578.02M |
| tower | 29 | all abilities | $171.94M | $80.02K/s | ×1.03 | $576.17M |

## Mean ratio of the saved rate to the no-ability machine

| case | The Box | Funnel | Tower |
|---|---|---|---|
| no ability | ×1.00 | ×1.00 | ×1.00 |
| Overdrive | ×1.00 | ×1.00 | ×1.00 |
| Critical Frenzy | ×1.02 | ×1.00 | ×1.00 |
| Gravity Surge | ×0.97 | ×1.01 | ×0.99 |
| all abilities | ×0.97 | ×1.01 | ×0.99 |

Note: the remaining spread is physics noise between runs (different collisions once an ability changes the trajectory). Gravity Surge seconds (plus 3 s of settling) are excluded from the EMA entirely, so a Surge case is measured on fewer seconds.
