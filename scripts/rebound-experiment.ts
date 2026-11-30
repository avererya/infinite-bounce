/**
 * Minimum-rebound experiment (v0.3.1).  npx tsx scripts/rebound-experiment.ts [--chamber id] [--seeds 3] [--seconds 60]
 * Runs the real physics for every candidate minimum-rebound height and writes docs/.rebound-<chamber>.json; without --chamber it runs
 * all chambers in parallel processes and merges everything into docs/rebound-experiments.md.
 * MEASURED: headless Matter.js on this server, tier-1 balls, pad level 1.
 */
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CHAMBERS, getChamber } from '../src/physics/chambers';
import { measure, type Measurement } from '../src/sim/measure';

const arg = (k: string, d: string) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const only = arg('chamber', '');
const seeds = Number(arg('seeds', '3'));
const seconds = Number(arg('seconds', '60'));
const root = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export interface Variant { id: string; label: string; fraction: number; lateral: boolean }
export const VARIANTS: Variant[] = [
  { id: 'off', label: 'v0.3.0 (no minimum)', fraction: 0, lateral: false },
  { id: 'f05', label: '5 %', fraction: 0.05, lateral: true },
  { id: 'f10', label: '10 %', fraction: 0.10, lateral: true },
  { id: 'f12', label: '12 %', fraction: 0.12, lateral: true },
  { id: 'f15', label: '15 %', fraction: 0.15, lateral: true },
  { id: 'f20', label: '20 %', fraction: 0.20, lateral: true },
  { id: 'f10nl', label: '10 %, no lateral failsafe', fraction: 0.10, lateral: false },
];
/** [balls, pads | 'all'] */
export const SCENARIOS: Array<[number, number | 'all']> = [[1, 1], [2, 1], [3, 2], [5, 3], [10, 3], [20, 5], [50, 'all'], [100, 'all']];

interface Agg { hps: number; speed: number; slow: number; rec: number; dead: number; ceil: number; pile: number; esc: number; ms: number; boost: number; kick: number; hpsSd: number; income: number }
function agg(ms: Measurement[]): Agg {
  const m = (f: (x: Measurement) => number) => ms.reduce((a, x) => a + f(x), 0) / ms.length;
  const hps = m((x) => x.hitsPerSecond);
  return {
    hps, hpsSd: Math.sqrt(m((x) => (x.hitsPerSecond - hps) ** 2)), speed: m((x) => x.meanSpeed), slow: m((x) => x.slowFraction), rec: m((x) => x.recyclesPerBallPerMin),
    dead: m((x) => x.deadFloorFraction), ceil: m((x) => x.ceilingHitsPerBallPerMin), pile: m((x) => x.pileupFraction), esc: ms.reduce((a, x) => a + x.escaped, 0),
    ms: m((x) => x.msPerSimSecond), boost: m((x) => x.reboundBoostsPerBallPerMin), kick: m((x) => x.lateralKicksPerBallPerMin), income: m((x) => x.incomePerSecond),
  };
}

function one(id: string) {
  const c = getChamber(id);
  const out: Record<string, Record<string, Agg>> = {};
  for (const v of VARIANTS) {
    out[v.id] = {};
    for (const [b, p] of SCENARIOS) {
      const pads = p === 'all' ? c.capacity : Math.min(p, c.capacity);
      const ms: Measurement[] = [];
      for (let s = 0; s < seeds; s++) ms.push(measure(b, pads, seconds, 11 + s * 17 + b, 8, { chamber: id, tuning: { minReboundFraction: v.fraction, lateral: v.lateral } }));
      out[v.id][`${b}/${p}`] = agg(ms);
    }
  }
  writeFileSync(root(`../docs/.rebound-${id}.json`), JSON.stringify(out));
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

const f = (v: number, d = 1) => v.toFixed(d);
const md: string[] = [];
md.push('# Minimum rebound experiments (v0.3.1)\n');
md.push(`MEASURED, headless Matter.js, ${seeds} seeds × ${seconds} s per cell after an 8 s warm-up, tier-1 balls, pad level 1. Candidate minimum rebound = ball lifted this share of the chamber height by a landing on an upward-facing surface (surface-normal component only). "off" is the v0.3.0 physics. Columns: hits/s (± seed s.d.) · mean speed px/s · slow % (< 40 px/s) · recycles per ball per minute · dead-floor % (ball-seconds low and slow on an inactive floor surface) · ceiling hits/ball/min · pile-up % · escaped balls (total) · physics ms per simulated second · rebound corrections/ball/min · sideways trap impulses/ball/min.\n`);
const data: Record<string, Record<string, Record<string, Agg>>> = {};
for (const id of ids) data[id] = JSON.parse(readFileSync(root(`../docs/.rebound-${id}.json`), 'utf8'));
const row = (label: string, a: Agg) => `| ${label} | ${f(a.hps)} ± ${f(a.hpsSd)} | ${f(a.speed, 0)} | ${f(a.slow * 100)} | ${f(a.rec, 2)} | ${f(a.dead * 100)} | ${f(a.ceil, 2)} | ${f(a.pile * 100)} | ${a.esc} | ${f(a.ms)} | ${f(a.boost, 1)} | ${f(a.kick, 2)} |`;
const head = '| variant | hits/s | speed | slow % | recycles | dead floor % | ceiling | pile-up % | escaped | ms/s | boosts | lateral |\n|---|---|---|---|---|---|---|---|---|---|---|---|';
for (const id of ['box', 'funnel']) {
  md.push(`## ${getChamber(id).name} — every candidate\n`);
  for (const [b, p] of SCENARIOS) {
    md.push(`### ${b} balls / ${p === 'all' ? getChamber(id).capacity + ' pads (all)' : p + ' pad' + (p === 1 ? '' : 's')}\n`);
    md.push(head);
    for (const v of VARIANTS) md.push(row(v.label, data[id][v.id][`${b}/${p}`]));
    md.push('');
  }
}
md.push('## All chambers — off vs. the candidates 10 %, 12 %, 15 %\n');
for (const c of CHAMBERS) {
  md.push(`### ${c.name}\n`);
  md.push('| scenario | ' + ['off', 'f10', 'f12', 'f15'].map((v) => `${v} hits/s · recycles · dead%`).join(' | ') + ' |\n|---|---|---|---|---|');
  for (const [b, p] of SCENARIOS) {
    const k = `${b}/${p}`;
    md.push(`| ${b} balls / ${p === 'all' ? 'all' : p} pads | ` + ['off', 'f10', 'f12', 'f15'].map((v) => { const a = data[c.id][v][k]; return `${f(a.hps)} · ${f(a.rec, 2)} · ${f(a.dead * 100)}`; }).join(' | ') + ' |');
  }
  md.push('');
}
writeFileSync(root('../docs/rebound-experiments.md'), md.join('\n') + '\n');
writeFileSync(root('../docs/rebound-experiments.json'), JSON.stringify(data));
console.log('wrote docs/rebound-experiments.md');
