/**
 * Compares economies at 5/15/30/60 minutes: v0.1 (free merging) vs the current merge-cost config.
 * Usage: npm run compare [-- --base 50 --growth 3]
 */
import { CONFIG } from '../src/core/config';
import { formatNumber } from '../src/core/format';
import { STRATEGIES, simulate } from '../src/sim/simulator';

const arg = (k: string, d: number) => { const i = process.argv.indexOf('--' + k); return i > 0 ? Number(process.argv[i + 1]) : d; };
const cfg = CONFIG as unknown as { merge: { baseCost: number; costGrowth: number } };
const current = { baseCost: cfg.merge.baseCost, costGrowth: cfg.merge.costGrowth };
const variants: Array<[string, { baseCost: number; costGrowth: number }]> = [
  ['v0.1 (free merge)', { baseCost: 0, costGrowth: 1 }],
  [`merge cost ${arg('base', current.baseCost)}×${arg('growth', current.costGrowth)}^(T-1)`, { baseCost: arg('base', current.baseCost), costGrowth: arg('growth', current.costGrowth) }],
];
const marks = [5, 15, 30, 60];
const ids = ['merge', 'balls', 'pads', 'padlevels', 'balanced'];
for (const [name, mc] of variants) {
  Object.assign(cfg.merge, mc);
  console.log(`\n## ${name}`);
  console.log('strategy | ' + marks.map((m) => `${m}m income/s (earned, top tier, balls)`).join(' | '));
  const res = ids.map((id) => simulate(STRATEGIES.find((s) => s.id === id)!, 3600));
  for (const r of res) {
    const cells = marks.map((m) => {
      const x = r.samples.find((q) => q.t === m * 60);
      return x ? `${formatNumber(x.income)} (${formatNumber(x.earned)})` : '-';
    });
    console.log(`${r.strategy.padEnd(9)} | ${cells.join(' | ')}   [final: tier ${r.final.highestTier}, ${r.final.balls} balls, $1M@${r.milestones.earned1M ? Math.round(r.milestones.earned1M / 60) + 'm' : '-'}, 1st merge ${r.milestones.firstMerge ?? '-'}s, tier4 ${r.milestones.tier4 ?? '-'}s]`);
  }
  const gate = (r: (typeof res)[number], target: number) => { const x = r.samples.find((q) => q.earned >= target); return x ? `${x.t / 60}m` : '>60m'; };
  console.log('run-earnings gates ($1M / $100M / $1B / $10B): ' + res.map((r) => `${r.strategy} ${[1e6, 1e8, 1e9, 1e10].map((g) => gate(r, g)).join('/')}`).join('  ·  '));
  const m = res.find((r) => r.strategy === 'merge')!, b = res.find((r) => r.strategy === 'balls')!;
  const at = (r: typeof m, t: number) => r.samples.find((q) => q.t === t * 60)?.income ?? 0;
  console.log(`merge-first / balls-first income ratio: ${marks.map((t) => `${t}m ×${(at(m, t) / Math.max(1e-9, at(b, t))).toFixed(1)}`).join('  ')}`);
}
