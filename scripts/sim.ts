/**
 * Headless economy simulator. Uses the measured physics hit-rate model (src/core/measured.ts).
 * Usage: npm run sim [-- --minutes 120] [--json]
 */
import { formatDuration, formatMoney, formatNumber } from '../src/core/format';
import { STRATEGIES, simulate } from '../src/sim/simulator';

const mi = process.argv.indexOf('--minutes');
const minutes = mi > 0 ? Number(process.argv[mi + 1]) : 120;
const json = process.argv.includes('--json');
const results = STRATEGIES.map((s) => simulate(s, minutes * 60));
if (json) { console.log(JSON.stringify(results, null, 1)); process.exit(0); }

const f = (v?: number) => (v === undefined ? '-' : formatDuration(v));
console.log(`Economy simulation: ${minutes} simulated minutes\n`);
const cols = ['strategy', '1st upg', '1st ball', '1st pad', '1st merge', 'tier4', 'tier6', 'tier8', '50 balls', 'all pads', '$1M run', 'earned', 'income/s', 'balls', 'pads', 'top tier'];
console.log(cols.join(' | '));
for (const r of results) {
  const m = r.milestones;
  console.log([
    r.strategy, f(m.firstUpgrade), f(m.firstBall), f(m.firstPad), f(m.firstMerge), f(m.tier4), f(m.tier6), f(m.tier8), f(m.balls50), f(m.allPads), f(m.earned1M),
    formatMoney(r.final.earned), formatMoney(r.final.income), r.final.balls, r.final.pads, r.final.highestTier,
  ].join(' | '));
}
console.log('\nFinal composition');
for (const r of results) {
  console.log(`- ${r.strategy}: pad levels [${r.final.padLevels.join(',')}] tiers ${JSON.stringify(r.final.tiers)} upgrades ${JSON.stringify(r.final.upgrades)}`);
}
console.log('\nIncome rate ($/s) over time');
const marks = [5, 10, 20, 30, 45, 60, 90, 120].filter((m) => m <= minutes);
console.log(['strategy', ...marks.map((m) => m + 'm')].join(' | '));
for (const r of results) {
  console.log([r.strategy, ...marks.map((m) => formatNumber(r.samples.find((x) => x.t === m * 60)?.income ?? 0))].join(' | '));
}
