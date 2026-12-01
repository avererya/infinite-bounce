/**
 * Economy report for docs: compares merge-growth variants across strategies at fixed checkpoints.
 * Usage: npx tsx scripts/economy-report.ts [--growth 1.25,1.3,1.35] [--minutes 240] [--set '{"balls.baseCost":15}'] [--only balanced]
 */
import { CONFIG, LEGACY_GLOBAL_MERGE } from '../src/core/config';
import { formatDuration, formatMoney, formatNumber } from '../src/core/format';
import { STRATEGIES, simulate, type SimResult } from '../src/sim/simulator';

const arg = (k: string) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : undefined; };
const set = (path: string, v: unknown) => { const p = path.split('.'); let o: any = CONFIG; for (const x of p.slice(0, -1)) o = o[x]; o[p[p.length - 1]] = v; };
for (const [k, v] of Object.entries(JSON.parse(arg('set') ?? '{}'))) set(k, v);
const growths = (arg('growth') ?? String(LEGACY_GLOBAL_MERGE.costGrowth)).split(',').map(Number);
const minutes = Number(arg('minutes') ?? 240);
const only = arg('only')?.split(',');
const ids = only ?? ['merge', 'balls', 'pads', 'padlevels', 'balanced'];
const marks = [5, 15, 25, 30, 60, 90, 120, 240].filter((m) => m <= minutes);
const f = (v?: number) => (v === undefined ? '-' : formatDuration(v));

export function report(r: SimResult) {
  const m = r.milestones;
  console.log(`\n#### ${r.label} (${r.strategy})`);
  console.log(`milestones: 1st ball ${f(m.firstBall)} · 1st pad ${f(m.firstPad)} · 1st merge ${f(m.firstMerge)} · 10 balls ${f(m.balls10)} · 20 balls ${f(m.balls20)} · T4 ${f(m.tier4)} · T5 ${f(m.tier5)} · T6 ${f(m.tier6)}`);
  console.log('| t | cash | earned | income/s | balls | top tier | merges | next merge | pads | pad levels | pad ups | reg ups |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const t of marks) {
    const x = r.samples.find((q) => q.t === t * 60);
    if (!x) continue;
    console.log(`| ${t}m | ${formatMoney(x.cash)} | ${formatMoney(x.earned)} | ${formatMoney(x.income)} | ${x.balls} | T${x.highestTier} | ${x.merges} | ${formatMoney(x.mergeCost)} | ${x.pads} | ${x.padLevels.join(',')} | ${x.padUpgrades} | ${x.upgradesBought} |`);
  }
}

for (const g of growths) {
  set('merge.costGrowth', g);
  console.log(`\n### merge growth ×${g}`);
  for (const id of ids) report(simulate(STRATEGIES.find((s) => s.id === id)!, minutes * 60));
}
void formatNumber;
