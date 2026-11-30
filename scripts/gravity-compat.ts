/**
 * v0.3.2 Gravity compatibility experiment.  npx tsx scripts/gravity-compat.ts [--chamber id] [--seeds 4] [--seconds 40]
 * MEASURED (headless Matter.js). The gravity benchmark (docs/gravity-bench.md) found that large crowded machines in The Tower (and
 * slightly The Diamond) LOSE income at high gravity because balls pile up. This compares candidate compatibility adjustments:
 *  - none: gravity only (the spec's initial candidate);
 *  - kick ∝ √g: the energized pad kick scales with √(gravity multiplier), so a kicked ball rises to the SAME height as at baseline
 *    gravity (the same principle as the minimum rebound, whose speed is derived from gravity);
 *  - kick ∝ g: stronger (kick height grows with g).
 * Writes docs/gravity-compat.md / .json.
 */
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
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
const GS = [1, 1.25, 1.5, 1.75];
const KICKS: Array<{ id: string; label: string; f: (g: number) => number }> = [
  { id: 'none', label: 'kick unchanged', f: () => 1 },
  { id: 'sqrt', label: 'kick × √g (same kick height)', f: (g) => Math.sqrt(g) },
  { id: 'lin', label: 'kick × g', f: (g) => g },
];
const SC: Array<[number, number | 'half' | 'all']> = [[5, 3], [10, 3], [20, 5], [35, 'half'], [50, 'all'], [100, 3], [100, 'all']];
const key = (b: number, p: number | string) => `${b}/${p}`;

function one(id: string) {
  const c = getChamber(id);
  const out: Record<string, Record<string, { hps: number; pile: number; slow: number; rec: number; bounce: number; speed: number; ms: number }>> = {};
  for (const k of KICKS) for (const g of GS) {
    if (g === 1 && k.id !== 'none') continue;
    const vk = `${k.id}-${g}`; out[vk] = {};
    for (const [b, p] of SC) {
      const pads = p === 'all' ? c.capacity : p === 'half' ? Math.ceil(c.capacity / 2) : Math.min(p, c.capacity);
      const a = { hps: 0, pile: 0, slow: 0, rec: 0, bounce: 0, speed: 0, ms: 0 };
      for (let s = 0; s < seeds; s++) {
        const m = measure(b, pads, seconds, 41 + s * 17 + b, 8, { chamber: id, gravity: G0 * g, bouncePower: k.f(g) });
        a.hps += m.hitsPerSecond / seeds; a.pile += m.pileupFraction / seeds; a.slow += m.slowFraction / seeds; a.rec += m.recyclesPerBallPerMin / seeds;
        a.bounce += m.meanBounceHeight / seeds; a.speed += m.meanSpeed / seeds; a.ms += m.msPerSimSecond / seeds;
      }
      out[vk][key(b, p)] = a;
    }
  }
  writeFileSync(root(`../docs/.gcompat-${id}.json`), JSON.stringify(out));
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
const data: Record<string, any> = {};
for (const id of ids) { data[id] = JSON.parse(readFileSync(root(`../docs/.gcompat-${id}.json`), 'utf8')); unlinkSync(root(`../docs/.gcompat-${id}.json`)); }
writeFileSync(root('../docs/gravity-compat.json'), JSON.stringify({ seeds, seconds, data }));
const f = (v: number, d = 2) => v.toFixed(d);
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const md = ['# Gravity compatibility experiment (v0.3.2)\n', `MEASURED, headless Matter.js, ${seeds} seeds × ${seconds} s per cell, tier-1 balls. Income = hits/s relative to gravity ×1.00 with the unchanged kick in the same chamber/configuration.\n`];
md.push('## Mean relative income over configurations, per chamber\n');
md.push('| chamber | ' + KICKS.flatMap((k) => GS.slice(1).map((g) => `${k.id} ×${g}`)).join(' | ') + ' |\n|---|' + KICKS.flatMap(() => GS.slice(1).map(() => '---')).join('|') + '|');
for (const c of CHAMBERS) {
  md.push(`| ${c.name} | ` + KICKS.flatMap((k) => GS.slice(1).map((g) => '×' + f(mean(SC.map(([b, p]) => data[c.id][`${k.id}-${g}`][key(b, p)].hps / data[c.id]['none-1'][key(b, p)].hps))))).join(' | ') + ' |');
}
md.push('');
for (const k of KICKS) {
  md.push(`## ${k.label}: every cell (relative income; pile-up % in brackets)\n`);
  md.push('| chamber | g | ' + SC.map(([b, p]) => key(b, p)).join(' | ') + ' |\n|---|---|' + SC.map(() => '---').join('|') + '|');
  for (const c of CHAMBERS) for (const g of GS.slice(1)) {
    md.push(`| ${c.name} | ×${g} | ` + SC.map(([b, p]) => { const d = data[c.id][`${k.id}-${g}`][key(b, p)]; return `×${f(d.hps / data[c.id]['none-1'][key(b, p)].hps)} (${f(100 * d.pile, 0)})`; }).join(' | ') + ' |');
  }
  const all = ids.flatMap((id) => GS.slice(1).flatMap((g) => SC.map(([b, p]) => data[id][`${k.id}-${g}`][key(b, p)].hps / data[id]['none-1'][key(b, p)].hps)));
  md.push(`\nCells below ×1.00: ${all.filter((x) => x < 1).length} of ${all.length}; below ×0.95: ${all.filter((x) => x < 0.95).length}; worst ×${f(Math.min(...all))}.\n`);
}
md.push('## Baseline pile-up % (gravity ×1.00)\n\n| chamber | ' + SC.map(([b, p]) => key(b, p)).join(' | ') + ' |\n|---|' + SC.map(() => '---').join('|') + '|');
for (const c of CHAMBERS) md.push(`| ${c.name} | ` + SC.map(([b, p]) => f(100 * data[c.id]['none-1'][key(b, p)].pile, 1)).join(' | ') + ' |');
writeFileSync(root('../docs/gravity-compat.md'), md.join('\n') + '\n');
console.log('wrote docs/gravity-compat.md');
