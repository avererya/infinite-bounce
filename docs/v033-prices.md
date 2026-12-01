# v0.3.3 merge price tables (MATHEMATICAL)

Price of merging two balls of SOURCE tier t = ceil(basePrice(t) × countGrowth(t)^k × (1 − Merge Discount)), k = successful merges of tier t this run. Base prices are before discounts and k = 0.

## Base price of the first merge, every candidate curve

| source tier → result | U10 | U12 | U14 | U16 | S14-12-8 | S14-10-6 | S14-8-4.25 | ball value of the source tier |
|---|---|---|---|---|---|---|---|---|
| T1 Standard → Copper | $25 | $25 | $25 | $25 | $25 | $25 | $25 | $1 |
| T2 Copper → Gold | $250 | $300 | $350 | $400 | $350 | $350 | $350 | $4.25 |
| T3 Gold → Emerald | $2.5K | $3.6K | $4.9K | $6.4K | $4.9K | $4.9K | $4.9K | $18.1 |
| T4 Emerald → Sapphire | $25K | $43.2K | $68.6K | $102.4K | $68.6K | $68.6K | $68.6K | $76.8 |
| T5 Sapphire → Amethyst | $250K | $518.4K | $960.4K | $1.64M | $960.4K | $960.4K | $960.4K | $326 |
| T6 Amethyst → Ruby | $2.5M | $6.22M | $13.45M | $26.21M | $13.45M | $13.45M | $13.45M | $1.39K |
| T7 Ruby → Plasma | $25M | $74.65M | $188.24M | $419.43M | $188.24M | $188.24M | $188.24M | $5.89K |
| T8 Plasma → Diamond | $250M | $895.8M | $2.64B | $6.71B | $2.26B | $1.88B | $1.51B | $25.05K |
| T9 Diamond → Obsidian | $2.5B | $10.75B | $36.89B | $107.37B | $27.11B | $18.82B | $12.05B | $106.44K |
| T10 Obsidian → Titanium | $25B | $128.99B | $516.53B | $1.72T | $325.28B | $188.24B | $96.38B | $452.38K |
| T11 Titanium → Inferno | $250B | $1.55T | $7.23T | $27.49T | $3.9T | $1.88T | $771.02B | $1.92M |
| T12 Inferno → Frost | $2.5T | $18.58T | $101.24T | $439.8T | $46.84T | $18.82T | $6.17T | $8.17M |
| T13 Frost → Toxic | $25T | $222.9T | $1.42Qa | $7.04Qa | $562.08T | $188.24T | $49.35T | $34.73M |
| T14 Toxic → Electric | $250T | $2.67Qa | $19.84Qa | $112.59Qa | $4.5Qa | $1.13Qa | $209.72T | $147.59M |
| T15 Electric → Solar | $2.5Qa | $32.1Qa | $277.8Qa | $1.8Qi | $35.97Qa | $6.78Qa | $891.3T | $627.26M |
| T16 Solar → Lunar | $25Qa | $385.18Qa | $3.89Qi | $28.82Qi | $287.78Qa | $40.66Qa | $3.79Qa | $2.67B |
| T17 Lunar → Nebula | $250Qa | $4.62Qi | $54.45Qi | $461.17Qi | $2.3Qi | $243.96Qa | $16.1Qa | $11.33B |
| T18 Nebula → Quantum | $2.5Qi | $55.47Qi | $762.28Qi | $7.38Sx | $18.42Qi | $1.46Qi | $68.42Qa | $48.15B |
| T19 Quantum → Cosmic | $25Qi | $665.58Qi | $10.67Sx | $118.06Sx | $147.35Qi | $8.78Qi | $290.79Qa | $204.64B |
| T20 Cosmic → Antimatter | $250Qi | $7.99Sx | $149.41Sx | $1.89Sp | $1.18Sx | $52.69Qi | $1.24Qi | $869.74B |
| T21 Antimatter → Singularity | $2.5Sx | $95.84Sx | $2.09Sp | $30.22Sp | $9.43Sx | $316.17Qi | $5.25Qi | $3.7T |
| T22 Singularity → Celestial | $25Sx | $1.15Sp | $29.28Sp | $483.57Sp | $75.44Sx | $1.9Sx | $22.32Qi | $15.71T |
| T23 Celestial → Eternal | $250Sx | $13.8Sp | $409.97Sp | $7.74Oc | $603.53Sx | $11.38Sx | $94.87Qi | $66.77T |
| T24 Eternal → Infinity | $2.5Sp | $165.62Sp | $5.74Oc | $123.79Oc | $4.83Sp | $68.29Sx | $403.21Qi | $283.76T |

## Repeated merges of ONE tier: price of the k-th merge and cumulative bill (base $25, i.e. Standard)

| k-th Standard merge | 5% | 10% | 15% | 20% | 25% | old global 45 % (k-th merge of any tier) |
|---|---|---|---|---|---|---|
| 1 | $25 (Σ $25) | $25 (Σ $25) | $25 (Σ $25) | $25 (Σ $25) | $25 (Σ $25) | $25 |
| 5 | $31 (Σ $138) | $37 (Σ $152) | $44 (Σ $168) | $52 (Σ $186) | $62 (Σ $205) | $111 |
| 10 | $39 (Σ $314) | $59 (Σ $398) | $88 (Σ $507) | $129 (Σ $648) | $187 (Σ $831) | $709 |
| 20 | $64 (Σ $826) | $153 (Σ $1.43K) | $356 (Σ $2.56K) | $799 (Σ $4.67K) | $1.74K (Σ $8.57K) | $29.1K |
| 30 | $103 (Σ $1.66K) | $397 (Σ $4.11K) | $1.44K (Σ $10.87K) | $4.95K (Σ $29.55K) | $16.16K (Σ $80.68K) | $1.2M |
| 50 | $274 (Σ $5.23K) | $2.67K (Σ $29.1K) | $23.56K (Σ $180.44K) | $189.59K (Σ $1.14M) | $1.4M (Σ $7.01M) | $2.02B |
| 75 | $925 (Σ $18.92K) | $28.91K (Σ $317.72K) | $775.5K (Σ $5.95M) | $18.09M (Σ $108.52M) | $370.92M (Σ $1.85B) | $21.84T |
| 100 | $3.13K (Σ $65.25K) | $313.2K (Σ $3.44M) | $25.53M (Σ $195.72M) | $1.73B (Σ $10.35B) | $98.18B (Σ $490.91B) | $236.25Qa |
| 150 | $35.91K (Σ $753.49K) | $36.77M (Σ $404.43M) | $27.66B (Σ $212.09B) | $15.7T (Σ $94.21T) | $6.88Qa (Σ $34.4Qa) | $27.65Sp |
| 200 | $411.73K (Σ $8.65M) | $4.32B (Σ $47.48B) | $29.98T (Σ $229.84T) | $142.89Qa (Σ $857.35Qa) | $481.98Qi (Σ $2.41Sx) | $3.24Dc |

For scale: a Standard merge consumes two purchased balls. Ball k costs ceil(10 × 1.25^k), so the PAIR of balls behind Standard merge k (after ~2k purchases) costs about 10 × 1.25^(2k) × 2.25. Ratio merge price / ball-pair price for the k-th Standard merge:

| k | 5% | 10% | 15% | 20% | 25% |
|---|---|---|---|---|---|
| 1 | 1.1e+0 | 1.1e+0 | 1.1e+0 | 1.1e+0 | 1.1e+0 |
| 10 | 3.1e-2 | 4.7e-2 | 7.0e-2 | 1.0e-1 | 1.5e-1 |
| 25 | 8.0e-5 | 2.4e-4 | 7.1e-4 | 2.0e-3 | 5.2e-3 |
| 50 | 3.9e-9 | 3.8e-8 | 3.3e-7 | 2.7e-6 | 2.0e-5 |
| 75 | 1.9e-13 | 5.8e-12 | 1.6e-10 | 3.7e-9 | 7.5e-8 |
| 100 | 9.0e-18 | 9.0e-16 | 7.4e-14 | 5.0e-12 | 2.8e-10 |

## Infinity path: 32 Cosmic (T20) → 1 Infinity (T25), 31 merges (16 + 8 + 4 + 2 + 1), no discount

| curve | 5% | 10% | 15% | 20% | 25% |
|---|---|---|---|---|---|
| U10 | $3.15Sp (max $2.5Sp) | $3.18Sp (max $2.5Sp) | $3.21Sp (max $2.5Sp) | $3.25Sp (max $2.5Sp) | $3.29Sp (max $2.5Sp) |
| U12 | $199.97Sp (max $165.62Sp) | $201.32Sp (max $165.62Sp) | $202.8Sp (max $165.62Sp) | $204.44Sp (max $165.62Sp) | $206.31Sp (max $165.62Sp) |
| U14 | $6.73Oc (max $5.74Oc) | $6.77Oc (max $5.74Oc) | $6.8Oc (max $5.74Oc) | $6.85Oc (max $5.74Oc) | $6.89Oc (max $5.74Oc) |
| U16 | $142.07Oc (max $123.79Oc) | $142.7Oc (max $123.79Oc) | $143.36Oc (max $123.79Oc) | $144.08Oc (max $123.79Oc) | $144.85Oc (max $123.79Oc) |
| S14-12-8 | $6.51Sp (max $4.83Sp) | $6.6Sp (max $4.83Sp) | $6.7Sp (max $4.83Sp) | $6.82Sp (max $4.83Sp) | $6.97Sp (max $4.83Sp) |
| S14-10-6 | $104.07Sx (max $68.29Sx) | $106.51Sx (max $68.29Sx) | $109.51Sx (max $68.29Sx) | $113.34Sx (max $68.29Sx) | $118.39Sx (max $68.29Sx) |
| S14-8-4.25 | $773.3Qi (max $403.21Qi) | $810.53Qi (max $403.21Qi) | $859.6Qi (max $403.21Qi) | $926.48Qi (max $403.21Qi) | $1.02Sx (max $403.21Qi) |
| v0.3.2 global (31 merges from a fresh counter) | $5.59M | | | | |

## Selected configuration: S14-10-6 @ 10/10/5%

| source tier | result | base price | growth per merge | 5th merge | 10th merge | 20th merge | with max Merge Discount (−50 %) |
|---|---|---|---|---|---|---|---|
| T1 Standard | T2 Copper | $25 | 10 % | $37 | $59 | $153 | $13 |
| T2 Copper | T3 Gold | $350 | 10 % | $513 | $826 | $2.14K | $175 |
| T3 Gold | T4 Emerald | $4.9K | 10 % | $7.17K | $11.55K | $29.97K | $2.45K |
| T4 Emerald | T5 Sapphire | $68.6K | 10 % | $100.44K | $161.76K | $419.55K | $34.3K |
| T5 Sapphire | T6 Amethyst | $960.4K | 10 % | $1.41M | $2.26M | $5.87M | $480.2K |
| T6 Amethyst | T7 Ruby | $13.45M | 10 % | $19.69M | $31.7M | $82.23M | $6.72M |
| T7 Ruby | T8 Plasma | $188.24M | 10 % | $275.6M | $443.86M | $1.15B | $94.12M |
| T8 Plasma | T9 Diamond | $1.88B | 10 % | $2.76B | $4.44B | $11.51B | $941.19M |
| T9 Diamond | T10 Obsidian | $18.82B | 10 % | $27.56B | $44.39B | $115.12B | $9.41B |
| T10 Obsidian | T11 Titanium | $188.24B | 10 % | $275.6B | $443.86B | $1.15T | $94.12B |
| T11 Titanium | T12 Inferno | $1.88T | 10 % | $2.76T | $4.44T | $11.51T | $941.19B |
| T12 Inferno | T13 Frost | $18.82T | 10 % | $27.56T | $44.39T | $115.12T | $9.41T |
| T13 Frost | T14 Toxic | $188.24T | 5 % | $228.8T | $292.02T | $475.67T | $94.12T |
| T14 Toxic | T15 Electric | $1.13Qa | 5 % | $1.37Qa | $1.75Qa | $2.85Qa | $564.72T |
| T15 Electric | T16 Solar | $6.78Qa | 5 % | $8.24Qa | $10.51Qa | $17.12Qa | $3.39Qa |
| T16 Solar | T17 Lunar | $40.66Qa | 5 % | $49.42Qa | $63.08Qa | $102.74Qa | $20.33Qa |
| T17 Lunar | T18 Nebula | $243.96Qa | 5 % | $296.53Qa | $378.46Qa | $616.47Qa | $121.98Qa |
| T18 Nebula | T19 Quantum | $1.46Qi | 5 % | $1.78Qi | $2.27Qi | $3.7Qi | $731.87Qa |
| T19 Quantum | T20 Cosmic | $8.78Qi | 5 % | $10.68Qi | $13.62Qi | $22.19Qi | $4.39Qi |
| T20 Cosmic | T21 Antimatter | $52.69Qi | 5 % | $64.05Qi | $81.75Qi | $133.16Qi | $26.35Qi |
| T21 Antimatter | T22 Singularity | $316.17Qi | 5 % | $384.3Qi | $490.48Qi | $798.94Qi | $158.08Qi |
| T22 Singularity | T23 Celestial | $1.9Sx | 5 % | $2.31Sx | $2.94Sx | $4.79Sx | $948.5Qi |
| T23 Celestial | T24 Eternal | $11.38Sx | 5 % | $13.83Sx | $17.66Sx | $28.76Sx | $5.69Sx |
| T24 Eternal | T25 Infinity | $68.29Sx | 5 % | $83.01Sx | $105.94Sx | $172.57Sx | $34.15Sx |
