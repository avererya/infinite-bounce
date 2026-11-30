/**
 * Bounce Power vs Gravity benchmark with the v0.3.1 minimum rebound physics.  npx tsx scripts/bounce-replacement.ts [--chamber id] [--seeds 4] [--seconds 40]
 * MEASURED (headless Matter.js): hits per second relative to the baseline of the same configuration, plus the diagnostics asked for
 * (mean speed, side-pad share, pile-ups, dead floor, ceiling hits, slow balls, recycles). Double Hit is an economic effect and needs no
 * physics (it multiplies payout by 1 + p exactly), see docs/bounce-replacement.md. Writes docs/bounce-replacement.md/.json.
 * Gravity is the real gravitational acceleration (ball mass is untouched); the minimum-rebound HEIGHT stays 12 % of the chamber, so its speed follows sqrt(g).
 */
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CONFIG } from '../src/core/config';
import { CHAMBERS, getChamber } from '../src/physics/chambers';
import { measure } from '../src/sim/measure';

const arg = (k: string, d: string) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const only = arg('chamber', '');
const seeds = Number(arg('seeds', '4'));
const seconds = Number(arg('seconds', '40'));
const root = (p: string) => fileURLToPath(new URL(p, import.meta.url));

const G0 = CONFIG.physics.gravity;
export const VARIANTS: Array<{ id: string; label: string; bp?: number; g?: number }> = [
  { id: 'base', label: 'baseline (Bounce Power ×1.00, gravity ×1.00)' },
  { id: 'bp125', label: 'Bounce Power ×1.25 (regular level 5)', bp: 1.25 },
  { id: 'bp150', label: 'Bounce Power ×1.50 (level 10)', bp: 1.5 },
  { id: 'bp200', label: 'Bounce Power ×2.00 (level 20)', bp: 2 },
  { id: 'bp250', label: 'Bounce Power ×2.50 (level 20 + tree, clamp)', bp: 2.5 },
  { id: 'g110', label: 'Gravity ×1.10', g: 1.1 },
  { id: 'g125', label: 'Gravity ×1.25', g: 1.25 },
  { id: 'g150', label: 'Gravity ×1.50', g: 1.5 },
  { id: 'g200', label: 'Gravity ×2.00', g: 2 },
  { id: 'g080', label: 'Gravity ×0.80 (control: lower)', g: 0.8 },
];
export const SCENARIOS: Array<[number, number | 'half' | 'all']> = [[3, 2], [5, 3], [10, 3], [20, 5], [35, 'half'], [50, 'all'], [100, 'all']];

function one(id: string) {
  const c = getChamber(id);
  const sideSlots = new Set(c.slots.filter((s) => Math.abs(s.ny) < 0.5).map((s) => s.index));
  const out: Record<string, Record<string, Record<string, number>>> = {};
  for (const v of VARIANTS) {
    out[v.id] = {};
    for (const [b, p] of SCENARIOS) {
      const pads = p === 'all' ? c.capacity : p === 'half' ? Math.ceil(c.capacity / 2) : Math.min(p, c.capacity);
      const acc = { hps: 0, speed: 0, side: 0, pile: 0, dead: 0, ceil: 0, slow: 0, rec: 0, bounce: 0, esc: 0, ms: 0 };
      for (let s = 0; s < seeds; s++) {
        const m = measure(b, pads, seconds, 41 + s * 17 + b, 8, { chamber: id, bouncePower: v.bp, gravity: v.g ? G0 * v.g : undefined });
        acc.hps += m.hitsPerSecond / seeds; acc.speed += m.meanSpeed / seeds;
        acc.side += m.slotShare.reduce((a, x, i) => a + (sideSlots.has(i) && i < pads ? x : 0), 0) / seeds;
        acc.pile += m.pileupFraction / seeds; acc.dead += m.deadFloorFraction / seeds; acc.ceil += m.ceilingHitsPerBallPerMin / seeds;
        acc.slow += m.slowFraction / seeds; acc.rec += m.recyclesPerBallPerMin / seeds; acc.bounce += m.meanBounceHeight / seeds; acc.esc += m.escaped; acc.ms += m.msPerSimSecond / seeds;
      }
      out[v.id][`${b}/${p}`] = { ...acc, pads };
    }
  }
  writeFileSync(root(`../docs/.bounce-${id}.json`), JSON.stringify(out));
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

const data: Record<string, Record<string, Record<string, Record<string, number>>>> = {};
for (const id of ids) data[id] = JSON.parse(readFileSync(root(`../docs/.bounce-${id}.json`), 'utf8'));
writeFileSync(root('../docs/bounce-replacement.json'), JSON.stringify(data));

const f = (v: number, d = 2) => v.toFixed(d);
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const md: string[] = ['# Bounce Power vs Gravity (v0.3.1 physics)\n'];
md.push(`MEASURED, headless Matter.js with the v0.3.1 minimum rebound, ${seeds} seeds × ${seconds} s per cell after an 8 s warm-up, all nine chambers, tier-1 balls. "Income" = qualifying pad hits per second relative to the same chamber/configuration at baseline (every hit is worth the same, so the ratio is the income ratio). Gravity changes the real acceleration (g = 700 px/s² × factor); ball mass is untouched; the minimum-rebound height stays 12 % of the chamber height. Double Hit is an economic effect: it multiplies the payout of a qualifying hit by exactly 1 + p, so it needs no physics measurement (see the end of this file).\n`);
md.push('## Relative income per variant (mean over all nine chambers; rows = ball/pad configuration)\n');
md.push('| variant | ' + SCENARIOS.map(([b, p]) => `${b}b/${p}`).join(' | ') + ' | all configs |\n|---|' + SCENARIOS.map(() => '---').join('|') + '|---|');
for (const v of VARIANTS) {
  const cells = SCENARIOS.map(([b, p]) => mean(ids.map((id) => data[id][v.id][`${b}/${p}`].hps / Math.max(1e-9, data[id].base[`${b}/${p}`].hps))));
  md.push(`| ${v.label} | ${cells.map((x) => '×' + f(x)).join(' | ')} | ×${f(mean(cells))} |`);
}
md.push('');
md.push('## Diagnostics per variant (mean over chambers and configurations)\n');
md.push('| variant | mean speed px/s | side-pad hit share | pile-up % | dead floor % | ceiling hits/ball/min | slow % | recycles/ball/min | bounce height px | escaped | ms/sim-s |\n|---|---|---|---|---|---|---|---|---|---|---|');
for (const v of VARIANTS) {
  const all = ids.flatMap((id) => SCENARIOS.map(([b, p]) => data[id][v.id][`${b}/${p}`]));
  md.push(`| ${v.label} | ${f(mean(all.map((x) => x.speed)), 0)} | ${f(100 * mean(all.map((x) => x.side)), 1)} % | ${f(100 * mean(all.map((x) => x.pile)), 1)} | ${f(100 * mean(all.map((x) => x.dead)), 2)} | ${f(mean(all.map((x) => x.ceil)))} | ${f(100 * mean(all.map((x) => x.slow)), 2)} | ${f(mean(all.map((x) => x.rec)))} | ${f(mean(all.map((x) => x.bounce)), 0)} | ${all.reduce((a, x) => a + x.esc, 0)} | ${f(mean(all.map((x) => x.ms)), 1)} |`);
}
md.push('');
md.push('## Per chamber: relative income (mean over configurations)\n');
md.push('| chamber | ' + VARIANTS.filter((v) => v.id !== 'base').map((v) => v.id).join(' | ') + ' |\n|---|' + VARIANTS.filter((v) => v.id !== 'base').map(() => '---').join('|') + '|');
for (const c of CHAMBERS) md.push(`| ${c.name} | ` + VARIANTS.filter((v) => v.id !== 'base').map((v) => '×' + f(mean(SCENARIOS.map(([b, p]) => data[c.id][v.id][`${b}/${p}`].hps / Math.max(1e-9, data[c.id].base[`${b}/${p}`].hps))))).join(' | ') + ' |');
md.push('');
md.push('## Per chamber and variant: share of configurations where income went DOWN by more than 5 %\n');
md.push('| variant | share of (chamber × configuration) cells below ×0.95 |\n|---|---|');
for (const v of VARIANTS.filter((x) => x.id !== 'base')) {
  const rel = ids.flatMap((id) => SCENARIOS.map(([b, p]) => data[id][v.id][`${b}/${p}`].hps / Math.max(1e-9, data[id].base[`${b}/${p}`].hps)));
  md.push(`| ${v.label} | ${(100 * rel.filter((x) => x < 0.95).length / rel.length).toFixed(0)} % |`);
}
md.push('');
md.push('## The Box and The Funnel in detail (relative income)\n');
for (const id of ['box', 'funnel']) {
  md.push(`### ${getChamber(id).name}\n`);
  md.push('| variant | ' + SCENARIOS.map(([b, p]) => `${b}b/${p}`).join(' | ') + ' |\n|---|' + SCENARIOS.map(() => '---').join('|') + '|');
  for (const v of VARIANTS) md.push(`| ${v.label} | ` + SCENARIOS.map(([b, p]) => '×' + f(data[id][v.id][`${b}/${p}`].hps / Math.max(1e-9, data[id].base[`${b}/${p}`].hps))).join(' | ') + ' |');
  md.push('');
}
writeFileSync(root('../docs/bounce-replacement.md'), md.join('\n') + '\n');
console.log('wrote docs/bounce-replacement.md');
