// quick parameter sweep helper (dev only): npx tsx scripts/tune.ts '{"balls.costGrowth":1.25}'
import { CONFIG } from '../src/core/config';
import { STRATEGIES, simulate } from '../src/sim/simulator';
import { formatDuration, formatNumber } from '../src/core/format';
const over = JSON.parse(process.argv[2] ?? '{}');
for (const [k, v] of Object.entries(over)) {
  const parts = k.split('.'); let o: any = CONFIG;
  for (const p of parts.slice(0, -1)) o = o[p];
  o[parts[parts.length - 1]] = v;
}
const minutes = Number(process.argv[3] ?? 120);
const f = (v?: number) => (v === undefined ? '-' : formatDuration(v));
for (const st of STRATEGIES) {
  const r = simulate(st, minutes * 60);
  const m = r.milestones;
  const at = (min: number) => formatNumber(r.samples.find((x) => x.t === min * 60)?.income ?? 0);
  console.log(`${st.id.padEnd(9)} upg ${f(m.firstUpgrade)} ball ${f(m.firstBall)} pad ${f(m.firstPad)} merge ${f(m.firstMerge)} t4 ${f(m.tier4)} t6 ${f(m.tier6)} 1M ${f(m.earned1M)} | inc 10m ${at(10)} 30m ${at(30)} 60m ${at(60)} 120m ${at(120)} | N${r.final.balls} P${r.final.pads} tier${r.final.highestTier}`);
}
