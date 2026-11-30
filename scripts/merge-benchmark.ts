/**
 * Merge profitability benchmark (v0.3.1).  npx tsx scripts/merge-benchmark.ts [--chamber id] [--seeds 4] [--seconds 40]
 * Runs the real physics for a machine before a merge (N balls) and after it (N-1 balls: two balls of tier T replaced by one of
 * tier T+1), and prices the SAME measured pad hits under the old (3x) and new (4.25x) tier ratio. Physics does not depend on the tier,
 * so one physics run serves both ratios. MEASURED hits, SIMULATED prices. Writes docs/merge-benchmark.md/.json.
 *
 * Merged-ball contribution: the merged ball is physically indistinguishable from any other ball, so which ball "becomes" the merged
 * one is arbitrary. We report the expectation (mean hits per ball) and the full spread over every possible choice
 * (worst / best ball), which is what a real merge of two arbitrary balls would look like.
 */
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CHAMBERS, getChamber } from '../src/physics/chambers';
import { mulberry32 } from '../src/physics/rng';
import { measure } from '../src/sim/measure';

const arg = (k: string, d: string) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const only = arg('chamber', '');
const seeds = Number(arg('seeds', '4'));
const seconds = Number(arg('seconds', '40'));
const root = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const RATIOS = [3, 4.25];
const val = (r: number, tier: number) => Math.pow(r, tier - 1);

const COUNTS = [2, 3, 5, 10, 20, 50, 100];
interface Cell { // one (chamber, N, pads) cell, aggregated over seeds
  n: number; pads: string; kind: 'uniform' | 'mixed';
  /** per ratio: relative change of total machine income after the merge, all (seed, merged-ball choice) samples */
  change: Record<string, number[]>;
  /** per ratio: merged ball income / income of the two balls it replaced (expectation per seed) */
  mergedVsPair: Record<string, number[]>;
  incomeBefore: Record<string, number>; incomeAfter: Record<string, number>;
  hitsBefore: number; hitsAfter: number;
}

function runCell(id: string, n: number, padsSpec: number | 'all', kind: 'uniform' | 'mixed'): Cell {
  const c = getChamber(id);
  const pads = padsSpec === 'all' ? c.capacity : Math.min(padsSpec, c.capacity);
  const cell: Cell = { n, pads: padsSpec === 'all' ? `all (${c.capacity})` : String(pads), kind, change: { '3': [], '4.25': [] }, mergedVsPair: { '3': [], '4.25': [] }, incomeBefore: { '3': 0, '4.25': 0 }, incomeAfter: { '3': 0, '4.25': 0 }, hitsBefore: 0, hitsAfter: 0 };
  for (let s = 0; s < seeds; s++) {
    const rng = mulberry32(900 + s * 31 + n);
    // composition before the merge
    let tiers: number[];
    if (kind === 'uniform') tiers = new Array(n).fill(4);
    else {
      tiers = Array.from({ length: n }, () => 1 + Math.floor(Math.pow(rng(), 2) * 6));
      // guarantee a mergeable pair of the highest duplicated tier
      const counts = new Map<number, number>(); for (const t of tiers) counts.set(t, (counts.get(t) ?? 0) + 1);
      if (![...counts.values()].some((v) => v >= 2)) tiers[1] = tiers[0];
    }
    const counts = new Map<number, number>(); for (const t of tiers) counts.set(t, (counts.get(t) ?? 0) + 1);
    const T = Math.max(...[...counts.entries()].filter(([, v]) => v >= 2).map(([t]) => t));
    const after = tiers.slice();
    for (let k = 0; k < 2; k++) after.splice(after.indexOf(T), 1);
    const A = measure(n, pads, seconds, 50 + s * 13 + n, 8, { chamber: id, tiers });
    const afterTiers = [T + 1, ...after]; // merged ball first in spawn order; its place is irrelevant for the expectation below
    const B = measure(n - 1, pads, seconds, 50 + s * 13 + n, 8, { chamber: id, tiers: afterTiers });
    cell.hitsBefore += A.hitsPerSecond / seeds; cell.hitsAfter += B.hitsPerSecond / seeds;
    for (const r of RATIOS) {
      const key = String(r);
      const incA = A.ballHits.reduce((a, h, i) => a + h * val(r, tiers[i]), 0) / seconds;
      // total income after the merge for EVERY choice of which ball is the merged one (positions in afterTiers are arbitrary,
      // so re-assign the tiers over the measured per-ball hit counts in every rotation to expose the spread)
      const hitsB = B.ballHits;
      const m = hitsB.length;
      const incBs: number[] = [];
      for (let rot = 0; rot < m; rot++) {
        let inc = 0;
        for (let i = 0; i < m; i++) inc += hitsB[i] * val(r, afterTiers[(i + rot) % m]);
        incBs.push(inc / seconds);
      }
      const meanB = incBs.reduce((a, b) => a + b, 0) / m;
      for (const b of incBs) cell.change[key].push((b - incA) / incA);
      cell.incomeBefore[key] += incA / seeds; cell.incomeAfter[key] += meanB / seeds;
      // merged ball vs the two balls it replaced (expected hits = mean hits per ball in each machine)
      const meanHitsA = A.ballHits.reduce((a, h) => a + h, 0) / n, meanHitsB = B.ballHits.reduce((a, h) => a + h, 0) / (n - 1);
      cell.mergedVsPair[key].push((meanHitsB * val(r, T + 1)) / (2 * meanHitsA * val(r, T)));
    }
  }
  return cell;
}

function one(id: string) {
  const cells: Cell[] = [];
  for (const n of COUNTS) for (const p of [2, 'all'] as const) cells.push(runCell(id, n, p, 'uniform'));
  for (const n of [5, 10, 20, 50]) for (const p of [3, 'all'] as const) cells.push(runCell(id, n, p, 'mixed'));
  writeFileSync(root(`../docs/.merge-${id}.json`), JSON.stringify(cells));
  console.log(`${id}: done`);
}

if (only) { one(only); process.exit(0); }

const ids = CHAMBERS.map((c) => c.id);
const run = (id: string) => new Promise<void>((res, rej) => {
  const p = spawn(process.execPath, ['--import', 'tsx', fileURLToPath(import.meta.url), '--chamber', id, '--seeds', String(seeds), '--seconds', String(seconds)], { stdio: 'inherit' });
  p.on('exit', (code) => (code === 0 ? res() : rej(new Error(id))));
});
const queue = [...ids];
await Promise.all([0, 1, 2, 3].map(async () => { for (let id = queue.shift(); id; id = queue.shift()) await run(id); }));

const data: Record<string, Cell[]> = {};
for (const id of ids) data[id] = JSON.parse(readFileSync(root(`../docs/.merge-${id}.json`), 'utf8'));
writeFileSync(root('../docs/merge-benchmark.json'), JSON.stringify(data));

const pct = (v: number) => (v >= 0 ? '+' : '') + (v * 100).toFixed(0) + ' %';
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const pctile = (a: number[], q: number) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
const md: string[] = [];
md.push('# Merge profitability benchmark (v0.3.1)\n');
md.push(`MEASURED pad hits from the real physics (${seeds} seeds × ${seconds} s per run after an 8 s warm-up, all nine chambers), PRICED under the old 3× and the new 4.25× tier ratio. A merge replaces two balls of tier T by one ball of tier T+1 (so the machine has one ball less). "Total income change" is the relative change of machine income per second caused by the merge, over every (seed × choice of which ball is the merged one) sample; "merged ball vs the pair" = expected income of the merged ball divided by the income of the two balls it replaced. Positive = the merge paid for itself in income terms before counting its price.\n`);
for (const kind of ['uniform', 'mixed'] as const) {
  md.push(kind === 'uniform' ? '## Uniform machines (all balls the same tier; physics is tier-independent)\n' : '## Mixed-tier machines (random compositions tiers 1–6, the highest duplicated tier is merged)\n');
  md.push('| balls | pads | ratio | merge raises total income | mean change | median | worst 5 % | best 5 % | merged ball vs pair (mean) | machine hits/s before → after |\n|---|---|---|---|---|---|---|---|---|---|');
  const keys = [...new Set(CHAMBERS.flatMap((c) => data[c.id].filter((x) => x.kind === kind).map((x) => `${x.n}|${x.pads.startsWith('all') ? 'all' : x.pads}`)))];
  for (const k of keys) {
    const [n, p] = k.split('|');
    const cs = CHAMBERS.flatMap((c) => data[c.id].filter((x) => x.kind === kind && String(x.n) === n && (x.pads.startsWith('all') ? 'all' : x.pads) === p));
    for (const r of RATIOS) {
      const key = String(r);
      const all = cs.flatMap((x) => x.change[key]);
      md.push(`| ${n} | ${p} | ${r}× | ${(100 * all.filter((v) => v > 0).length / all.length).toFixed(0)} % | ${pct(mean(all))} | ${pct(pctile(all, 0.5))} | ${pct(pctile(all, 0.05))} | ${pct(pctile(all, 0.95))} | ${mean(cs.flatMap((x) => x.mergedVsPair[key])).toFixed(2)}× | ${mean(cs.map((x) => x.hitsBefore)).toFixed(1)} → ${mean(cs.map((x) => x.hitsAfter)).toFixed(1)} |`);
    }
  }
  md.push('');
}
md.push('## Per chamber (uniform machines, all ball counts and both pad settings pooled)\n');
md.push('| chamber | ratio | merge raises total income | mean change | worst 5 % | merged ball vs pair |\n|---|---|---|---|---|---|');
for (const c of CHAMBERS) for (const r of RATIOS) {
  const key = String(r);
  const cs = data[c.id].filter((x) => x.kind === 'uniform');
  const all = cs.flatMap((x) => x.change[key]);
  md.push(`| ${c.name} | ${r}× | ${(100 * all.filter((v) => v > 0).length / all.length).toFixed(0)} % | ${pct(mean(all))} | ${pct(pctile(all, 0.05))} | ${mean(cs.flatMap((x) => x.mergedVsPair[key])).toFixed(2)}× |`);
}
md.push('');
const overall = (kind: 'uniform' | 'mixed', r: number) => { const all = ids.flatMap((id) => data[id].filter((x) => x.kind === kind).flatMap((x) => x.change[String(r)])); return { share: all.filter((v) => v > 0).length / all.length, mean: mean(all), p5: pctile(all, 0.05), n: all.length }; };
md.push('## Overall\n');
md.push('| machines | ratio | samples | merge raises total income | mean change | worst 5 % |\n|---|---|---|---|---|---|');
for (const kind of ['uniform', 'mixed'] as const) for (const r of RATIOS) { const o = overall(kind, r); md.push(`| ${kind} | ${r}× | ${o.n} | ${(o.share * 100).toFixed(1)} % | ${pct(o.mean)} | ${pct(o.p5)} |`); }
md.push('');
writeFileSync(root('../docs/merge-benchmark.md'), md.join('\n') + '\n');
console.log('wrote docs/merge-benchmark.md');
