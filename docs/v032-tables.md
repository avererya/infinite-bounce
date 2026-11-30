# v0.3.2 tables (MATHEMATICAL)

## Bounce Power → Gravity migration (no Free Upgrades, no Upgrade Discount)

Gravity rank = min(10, ceil(level / 2)). Paid value = list price of the levels bought (90 × 4.5^i); Gravity value = list price of the Gravity ranks received (400 × 3.5^j). The difference is refunded once as cash (not run earnings).

| old Bounce Power level | Gravity rank | paid value | Gravity-rank value | refund |
|---|---|---|---|---|
| 1 | 1 | $90 | $400 | $0 |
| 2 | 1 | $495 | $400 | $95 |
| 3 | 2 | $2.32K | $1.8K | $518 |
| 4 | 2 | $10.52K | $1.8K | $8.72K |
| 5 | 3 | $47.43K | $6.7K | $40.73K |
| 6 | 3 | $213.5K | $6.7K | $206.8K |
| 8 | 4 | $4.32M | $23.85K | $4.3M |
| 10 | 5 | $87.56M | $83.88K | $87.47M |
| 12 | 6 | $1.77B | $293.96K | $1.77B |
| 15 | 8 | $161.57B | $3.6M | $161.57B |
| 20 | 10 | $298.14T | $44.14M | $298.14T |

## Floating-point spacing and spending

| balance | spacing below it | balance − 1 differs from balance | spending 1 lowers the balance (precision rule) |
|---|---|---|---|
| 1.000e+15 | 1.25e-1 | true | true |
| 9.007e+15 | 1.00e+0 | true | true |
| 1.000e+17 | 1.60e+1 | false | true |
| 1.000e+20 | 1.64e+4 | false | true |
| 1.000e+30 | 1.41e+14 | false | true |
| 1.000e+100 | 1.94e+84 | false | true |
