/**
 * v0.3.2 Gravity benchmark.  npx tsx scripts/gravity-bench.ts [--chamber id] [--seeds 4] [--seconds 40]
 * MEASURED (headless Matter.js, v0.3.1 physics incl. minimum rebound): every combined Gravity multiplier the game can produce
 * (regular ranks 0/1/3/5/8/10 and permanent combinations up to 1.75×), all nine chambers, sparse → 100-ball machines, low and high
 * pad counts, several seeds. Gravity scales the real acceleration (ball mass untouched); the minimum-rebound HEIGHT stays 10 % of the
 * chamber because its speed is derived from the effective gravity (PhysicsWorld.minReboundSpeed). Pad kick and max speed unchanged.
 * Writes docs/gravity-bench.md / .json and src/core/measured-gravity.ts (hit-rate factors used by the economy simulator).
 */
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CONFIG } from '../src/core/config';
import { gravityKickScale } from '../src/core/economy';
import { CHAMBERS, getChamber } from '../src/physics/chambers';
import { measure } from '../src/sim/measure';

const arg = (k: string, d: string) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const only = arg('chamber', '');
const seeds = Number(arg('seeds', '4'));
const seconds = Number(arg('seconds', '40'));
const root = (p: string) => fileURLToPath(new URL(p, import.meta.url));

const G0 = CONFIG.physics.gravity;
export const VARIANTS: Array<{ g: number; label: string }> = [
  { g: 1.0, label: 'rank 0 (baseline)' },
  { g: 1.05, label: 'regular 1' },
  { g: 1.1, label: 'permanent 2 (or regular 2)' },
  { g: 1.15, label: 'regular 3' },
  { g: 1.25, label: 'regular 5 (or permanent 5)' },
  { g: 1.4, label: 'regular 8' },
  { g: 1.5, label: 'regular 10 (or 5 + permanent 5)' },
  { g: 1.6, label: 'regular 10 + permanent 2' },
  { g: 1.75, label: 'regular 10 + permanent 5 (maximum)' },
];
const vid = (g: number) => 'g' + Math.round(g * 100);
export const SCENARIOS: Array<[number, number | 'half' | 'all']> = [[1, 1], [3, 2], [5, 3], [10, 3], [20, 5], [35, 'half'], [50, 'all'], [100, 3], [100, 'all']];
const key = (b: number, p: number | string) => `${b}/${p}`;

function one(id: string) {
  const c = getChamber(id);
  const sideSlots = new Set(c.slots.filter((s) => Math.abs(s.ny) < 0.5).map((s) => s.index));
  const out: Record<string, Record<string, Record<string, number>>> = {};
  for (const v of VARIANTS) {
    out[vid(v.g)] = {};
    for (const [b, p] of SCENARIOS) {
      const pads = p === 'all' ? c.capacity : p === 'half' ? Math.ceil(c.capacity / 2) : Math.min(p, c.capacity);
      const acc = { hps: 0, speed: 0, side: 0, pile: 0, dead: 0, slow: 0, rec: 0, bounce: 0, boosts: 0, kicks: 0, esc: 0, ms: 0, minHps: Infinity };
      for (let s = 0; s < seeds; s++) {
        const m = measure(b, pads, seconds, 41 + s * 17 + b, 8, { chamber: id, gravity: G0 * v.g, bouncePower: gravityKickScale(v.g) });
        acc.hps += m.hitsPerSecond / seeds; acc.speed += m.meanSpeed / seeds; acc.minHps = Math.min(acc.minHps, m.hitsPerSecond);
        acc.side += m.slotShare.reduce((a, x, i) => a + (sideSlots.has(i) && i < pads ? x : 0), 0) / seeds;
        acc.pile += m.pileupFraction / seeds; acc.dead += m.deadFloorFraction / seeds;
        acc.slow += m.slowFraction / seeds; acc.rec += m.recyclesPerBallPerMin / seeds; acc.bounce += m.meanBounceHeight / seeds;
        acc.boosts += m.reboundBoostsPerBallPerMin / seeds; acc.kicks += m.lateralKicksPerBallPerMin / seeds; acc.esc += m.escaped; acc.ms += m.msPerSimSecond / seeds;
      }
      out[vid(v.g)][key(b, p)] = { ...acc, pads, hasSide: sideSlots.size > 0 ? 1 : 0 };
    }
  }
  writeFileSync(root(`../docs/.gravity-${id}.json`), JSON.stringify(out));
  console.log(`${id}: done`);
}
if (only) { one(only); process.exit(0); }

const ids = CHAMBERS.map((c) => c.id);
const run = (id: string) => new Promise<void>((res, rej) => {
  const p = spawn(process.execPath, ['--import', 'tsx', fileURLToPath(import.meta.url), '--chamber', id, '--seeds', String(seeds), '--seconds', String(seconds)], { stdio: 'inherit' });
  p.on('exit', (code) => (code === 0 ? res() : rej(new Error(id))));
});
const queue = [...ids];
const t0 = Date.now();
await Promise.all([0, 1, 2, 3].map(async () => { for (let id = queue.shift(); id; id = queue.shift()) await run(id); }));

const data: Record<string, Record<string, Record<string, Record<string, number>>>> = {};
for (const id of ids) { data[id] = JSON.parse(readFileSync(root(`../docs/.gravity-${id}.json`), 'utf8')); unlinkSync(root(`../docs/.gravity-${id}.json`)); }
writeFileSync(root('../docs/gravity-bench.json'), JSON.stringify({ seeds, seconds, variants: VARIANTS, scenarios: SCENARIOS, data }));

const f = (v: number, d = 2) => v.toFixed(d);
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const rel = (id: string, g: number, k: string) => data[id][vid(g)][k].hps / Math.max(1e-9, data[id].g100[k].hps);
const md: string[] = ['# Gravity benchmark (v0.3.2)\n'];
md.push(`MEASURED, headless Matter.js (not a phone), v0.3.1 physics with the minimum rebound, ${seeds} seeds × ${seconds} s per cell after an 8 s warm-up, all nine chambers, tier-1 balls, ${((Date.now() - t0) / 60000).toFixed(1)} min wall time on 4 processes. "Income" = qualifying pad hits per second relative to the same chamber/configuration at gravity ×1.00 (every hit is worth the same, so the ratio is the income ratio; Double Hit and crits are payout effects and do not change it). Gravity changes the real acceleration (g = ${G0} px/s² × multiplier); the minimum-rebound speed is recomputed from the effective gravity, so the minimum bounce HEIGHT stays ${CONFIG.physics.minReboundFraction * 100} % of the chamber height. The energized pad kick (${CONFIG.physics.padKick} px/s at baseline) is scaled by √(gravity multiplier) so a kick lifts a ball to the same height at every gravity (compatibility adjustment, justified in gravity-compat.md; the kick-unchanged results are in gravity-bench-kick-unchanged.md); the speed clamp (${CONFIG.physics.maxSpeed} px/s) is unchanged. Physics sees only the combined multiplier, so a permanent rank and a regular rank of the same total behave identically.\n`);
md.push('## Relative income (mean over all nine chambers)\n');
md.push('| gravity | source | ' + SCENARIOS.map(([b, p]) => `${b}b/${p}p`).join(' | ') + ' | mean |\n|---|---|' + SCENARIOS.map(() => '---').join('|') + '|---|');
for (const v of VARIANTS) {
  const cells = SCENARIOS.map(([b, p]) => mean(ids.map((id) => rel(id, v.g, key(b, p)))));
  md.push(`| ×${f(v.g)} | ${v.label} | ${cells.map((x) => '×' + f(x)).join(' | ')} | ×${f(mean(cells))} |`);
}
md.push('');
md.push('## Per chamber (mean over configurations) and worst configuration\n');
md.push('| chamber | ' + VARIANTS.slice(1).map((v) => `×${f(v.g)}`).join(' | ') + ' | worst cell at ×1.75 |\n|---|' + VARIANTS.slice(1).map(() => '---').join('|') + '|---|');
for (const c of CHAMBERS) {
  const worst = SCENARIOS.map(([b, p]) => ({ k: key(b, p), r: rel(c.id, 1.75, key(b, p)) })).sort((a, b) => a.r - b.r)[0];
  md.push(`| ${c.name} | ` + VARIANTS.slice(1).map((v) => '×' + f(mean(SCENARIOS.map(([b, p]) => rel(c.id, v.g, key(b, p)))))).join(' | ') + ` | ${worst.k}: ×${f(worst.r)} |`);
}
md.push('');
md.push('## Cells where income went DOWN (chamber × configuration, of ' + ids.length * SCENARIOS.length + ')\n');
md.push('| gravity | below ×1.00 | below ×0.95 | cells (ratio) below ×0.95 |\n|---|---|---|---|');
for (const v of VARIANTS.slice(1)) {
  const all = ids.flatMap((id) => SCENARIOS.map(([b, p]) => ({ id, k: key(b, p), r: rel(id, v.g, key(b, p)) })));
  const bad = all.filter((x) => x.r < 0.95);
  md.push(`| ×${f(v.g)} | ${all.filter((x) => x.r < 1).length} | ${bad.length} | ${bad.map((x) => `${x.id} ${x.k} ×${f(x.r)}`).join(', ') || '—'} |`);
}
md.push('');
md.push('## Diagnostics (mean over chambers and configurations)\n');
md.push('| gravity | pad hits/s | mean speed px/s | bounce height px | side-pad hit share* | pile-up % | stationary % (<40 px/s) | dead floor % | recycles/ball/min | min-rebound boosts/ball/min | lateral kicks/ball/min | escaped | ms per sim-s |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const v of VARIANTS) {
  const all = ids.flatMap((id) => SCENARIOS.map(([b, p]) => data[id][vid(v.g)][key(b, p)]));
  const side = all.filter((x) => x.hasSide && x.pads >= 3);
  md.push(`| ×${f(v.g)} | ${f(mean(all.map((x) => x.hps)), 1)} | ${f(mean(all.map((x) => x.speed)), 0)} | ${f(mean(all.map((x) => x.bounce)), 0)} | ${f(100 * mean(side.map((x) => x.side)), 1)} % | ${f(100 * mean(all.map((x) => x.pile)), 2)} | ${f(100 * mean(all.map((x) => x.slow)), 2)} | ${f(100 * mean(all.map((x) => x.dead)), 2)} | ${f(mean(all.map((x) => x.rec)), 3)} | ${f(mean(all.map((x) => x.boosts)), 1)} | ${f(mean(all.map((x) => x.kicks)), 2)} | ${all.reduce((a, x) => a + x.esc, 0)} | ${f(mean(all.map((x) => x.ms)), 1)} |`);
}
md.push('\n*side-pad share: mean over cells with ≥ 3 active pads in chambers that have side-wall slots.\n');
md.push('## 100-ball machines (all pads): per chamber\n');
md.push('| chamber | hits/s ×1.00 | ×1.25 | ×1.50 | ×1.75 | pile-up % ×1.00 → ×1.75 | stationary % ×1.00 → ×1.75 | recycles/ball/min ×1.75 | ms per sim-s ×1.00 → ×1.75 |\n|---|---|---|---|---|---|---|---|---|');
for (const c of CHAMBERS) {
  const k = key(100, 'all'); const d = (g: number) => data[c.id][vid(g)][k];
  md.push(`| ${c.name} | ${f(d(1).hps, 1)} | ${f(d(1.25).hps, 1)} | ${f(d(1.5).hps, 1)} | ${f(d(1.75).hps, 1)} | ${f(100 * d(1).pile, 1)} → ${f(100 * d(1.75).pile, 1)} | ${f(100 * d(1).slow, 2)} → ${f(100 * d(1.75).slow, 2)} | ${f(d(1.75).rec, 3)} | ${f(d(1).ms, 1)} → ${f(d(1.75).ms, 1)} |`);
}
md.push('');
writeFileSync(root('../docs/gravity-bench.md'), md.join('\n') + '\n');

// hit-rate factor table for the economy simulator: per chamber, per gravity multiplier, per ball count (pad configs averaged)
const BALLS = [...new Set(SCENARIOS.map(([b]) => b))];
const table: Record<string, number[][]> = {};
for (const id of ids) {
  table[id] = VARIANTS.map((v) => BALLS.map((b) => {
    const ks = SCENARIOS.filter(([bb]) => bb === b).map(([bb, p]) => key(bb, p));
    return Number(mean(ks.map((k) => rel(id, v.g, k))).toFixed(4));
  }));
}
writeFileSync(root('../src/core/measured-gravity.ts'), `// GENERATED by scripts/gravity-bench.ts from headless physics runs. Do not edit by hand.
// Hit-rate factor of a gravity multiplier relative to ×1.00, per chamber: factor[gravityIndex][ballCountIndex] (pad configurations averaged).
export const GRAVITY_MULTS = ${JSON.stringify(VARIANTS.map((v) => v.g))};
export const GRAVITY_BALLS = ${JSON.stringify(BALLS)};
export const GRAVITY_FACTOR: Record<string, number[][]> = ${JSON.stringify(table)};
`);
console.log('wrote docs/gravity-bench.md, docs/gravity-bench.json, src/core/measured-gravity.ts');
