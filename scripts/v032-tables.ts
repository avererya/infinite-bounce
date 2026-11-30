/**
 * v0.3.2 small MATHEMATICAL tables for the report: Bounce Power → Gravity migration refunds and floating-point spacing.
 * npx tsx scripts/v032-tables.ts  → docs/v032-tables.md
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { formatNumber as n } from '../src/core/format';
import { subtractAmount, ulpBelow } from '../src/core/numeric';
import { bouncePowerMigration } from '../src/core/save';

const out: string[] = ['# v0.3.2 tables (MATHEMATICAL)\n'];
out.push('## Bounce Power → Gravity migration (no Free Upgrades, no Upgrade Discount)\n');
out.push('Gravity rank = min(10, ceil(level / 2)). Paid value = list price of the levels bought (90 × 4.5^i); Gravity value = list price of the Gravity ranks received (400 × 3.5^j). The difference is refunded once as cash (not run earnings).\n');
out.push('| old Bounce Power level | Gravity rank | paid value | Gravity-rank value | refund |\n|---|---|---|---|---|');
for (const L of [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20]) {
  const m = bouncePowerMigration(L, 0, 0);
  out.push(`| ${L} | ${m.gravityRank} | $${n(m.paidValue)} | $${n(m.gravityValue)} | $${n(m.refund)} |`);
}
out.push('\n## Floating-point spacing and spending\n');
out.push('| balance | spacing below it | balance − 1 differs from balance | spending 1 lowers the balance (precision rule) |\n|---|---|---|---|');
for (const b of [1e15, 2 ** 53, 1e17, 1e20, 1e30, 1e100]) {
  out.push(`| ${b.toExponential(3)} | ${ulpBelow(b).toExponential(2)} | ${b - 1 !== b} | ${subtractAmount(b, 1) < b} |`);
}
writeFileSync(fileURLToPath(new URL('../docs/v032-tables.md', import.meta.url)), out.join('\n') + '\n');
console.log(out.join('\n'));
