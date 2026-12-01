/**
 * v0.4.0 Gravity Surge benchmark.  npx tsx scripts/surge-bench.ts [--chamber id] [--seeds 4] [--seconds 40]
 * MEASURED (headless Matter.js, the shipped physics incl. minimum rebound and the √g kick compatibility rule): combined gravity
 * multipliers = 1 + regular + permanent + Gravity Surge (surge ranks 1 / 5 / 10 = +0.50 / +0.70 / +0.95 of baseline), all nine
 * chambers, 1 → 100 balls, low and high pad counts, several seeds. Physics only ever sees the combined multiplier.
 * Part 2 (transition): 50 balls, half the pads, max regular + permanent gravity (×1.75): 20 s → Surge rank 10 (×2.70) for 38 s → 20 s
 * after expiry; hits/s, stationary share and escapes per phase, against an un-surged control run with the same seed.
 * Writes docs/surge-bench.md / .json and src/core/measured-surge.ts (hit-rate factors for the economy simulator, extends the v0.3.2
 * gravity table above ×1.75).
 */
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CONFIG } from '../src/core/config';
import { gravityKickScale } from '../src/core/economy';
import { CHAMBERS, getChamber } from '../src/physics/chambers';
import { measure } from '../src/sim/measure';
import { PhysicsWorld } from '../src/physics/world';
import { mulberry32 } from '../src/physics/rng';

const arg = (k: string, d: string) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const only = arg('chamber', '');
const seeds = Number(arg('seeds', '4'));
const seconds = Number(arg('seconds', '40'));
const root = (p: string) => fileURLToPath(new URL(p, import.meta.url));

const G0 = CONFIG.physics.gravity;
export const VARIANTS: Array<{ g: number; label: string }> = [
  { g: 1.0, label: 'no Gravity upgrades, no Surge' },
  { g: 1.25, label: 'regular 5' },
  { g: 1.5, label: 'Surge r1 on a fresh machine (1 + 0.50)' },
  { g: 1.7, label: 'Surge r5 on a fresh machine (1 + 0.70)' },
  { g: 1.75, label: 'max regular + permanent, no Surge' },
  { g: 1.95, label: 'Surge r10 on a fresh machine (1 + 0.95)' },
  { g: 2.2, label: 'regular 5 + Surge r10' },
  { g: 2.25, label: 'max Gravity + Surge r1' },
  { g: 2.45, label: 'max Gravity + Surge r5' },
  { g: 2.7, label: 'max Gravity + Surge r10 (maximum)' },
];
const vid = (g: number) => 'g' + Math.round(g * 100);
export const SCENARIOS: Array<[number, number | 'half' | 'all']> = [[1, 1], [10, 1], [10, 3], [20, 3], [20, 'half'], [50, 'half'], [50, 'all'], [100, 3], [100, 'all']];
const key = (b: number, p: number | string) => `${b}/${p}`;

/** transition run: returns per-phase hits/s, stationary share, escapes */
function transition(id: string, seed: number, surge: boolean) {
  const c = getChamber(id);
  const pads = Math.ceil(c.capacity / 2);
  let phase = 0; const hits = [0, 0, 0], slow = [0, 0, 0], samples = [0, 0, 0], esc = [0, 0, 0];
  const w = new PhysicsWorld({ rng: mulberry32(seed), chamber: c, onPadHit: () => { hits[phase]++; }, onRecycle: (_i, why) => { if (why === 'escaped') esc[phase]++; } });
  w.setPadCount(pads);
  const setG = (m: number) => { w.setGravity(G0 * m); w.bouncePower = gravityKickScale(m); };
  setG(1.75);
  const dt = 1 / 60, warm = 8, lens = [20, 38, 20];
  let spawned = 0;
  for (let f = 0; f < warm * 60; f++) { if (spawned < 50 && f % 6 === 0) w.spawnBall(++spawned, 1); w.step(dt); }
  const t0 = performance.now();
  for (phase = 0; phase < 3; phase++) {
    setG(surge && phase === 1 ? 2.7 : 1.75);
    for (let f = 0; f < lens[phase] * 60; f++) {
      w.step(dt);
      if (f % 6 === 0) for (const b of w.balls.values()) { samples[phase]++; if (w.speedOf(b) < CONFIG.physics.stuckSpeed) slow[phase]++; }
    }
  }
  phase = 2;
  return { hps: hits.map((h, i) => h / lens[i]), slow: slow.map((s, i) => s / Math.max(1, samples[i])), esc, ms: performance.now() - t0, minRebound: w.minReboundSpeed };
}

function one(id: string) {
  const c = getChamber(id);
  const sideSlots = new Set(c.slots.filter((s) => Math.abs(s.ny) < 0.5).map((s) => s.index));
  const out: Record<string, any> = { cells: {}, transition: {} };
  for (const v of VARIANTS) {
    out.cells[vid(v.g)] = {};
    for (const [b, p] of SCENARIOS) {
      const pads = p === 'all' ? c.capacity : p === 'half' ? Math.ceil(c.capacity / 2) : Math.min(p, c.capacity);
      const acc = { hps: 0, speed: 0, side: 0, pile: 0, dead: 0, slow: 0, rec: 0, bounce: 0, boosts: 0, kicks: 0, esc: 0, ms: 0, minHps: Infinity, maxSpeed: 0 };
      for (let s = 0; s < seeds; s++) {
        const m = measure(b, pads, seconds, 41 + s * 17 + b, 8, { chamber: id, gravity: G0 * v.g, bouncePower: gravityKickScale(v.g) });
        acc.hps += m.hitsPerSecond / seeds; acc.speed += m.meanSpeed / seeds; acc.minHps = Math.min(acc.minHps, m.hitsPerSecond); acc.maxSpeed = Math.max(acc.maxSpeed, m.maxSpeed);
        acc.side += m.slotShare.reduce((a, x, i) => a + (sideSlots.has(i) && i < pads ? x : 0), 0) / seeds;
        acc.pile += m.pileupFraction / seeds; acc.dead += m.deadFloorFraction / seeds;
        acc.slow += m.slowFraction / seeds; acc.rec += m.recyclesPerBallPerMin / seeds; acc.bounce += m.meanBounceHeight / seeds;
        acc.boosts += m.reboundBoostsPerBallPerMin / seeds; acc.kicks += m.lateralKicksPerBallPerMin / seeds; acc.esc += m.escaped; acc.ms += m.msPerSimSecond / seeds;
      }
      out.cells[vid(v.g)][key(b, p)] = { ...acc, pads, hasSide: sideSlots.size > 0 ? 1 : 0 };
    }
  }
  const tr = { surge: [] as any[], control: [] as any[] };
  for (let s = 0; s < seeds; s++) { tr.surge.push(transition(id, 900 + s, true)); tr.control.push(transition(id, 900 + s, false)); }
  out.transition = tr;
  writeFileSync(root(`../docs/.surge-${id}.json`), JSON.stringify(out));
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

const data: Record<string, any> = {};
for (const id of ids) { data[id] = JSON.parse(readFileSync(root(`../docs/.surge-${id}.json`), 'utf8')); unlinkSync(root(`../docs/.surge-${id}.json`)); }
writeFileSync(root('../docs/surge-bench.json'), JSON.stringify({ seeds, seconds, variants: VARIANTS, scenarios: SCENARIOS, data }));

const f = (v: number, d = 2) => v.toFixed(d);
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const cell = (id: string, g: number, k: string) => data[id].cells[vid(g)][k];
const rel = (id: string, g: number, k: string, base = 1) => cell(id, g, k).hps / Math.max(1e-9, cell(id, base, k).hps);
const md: string[] = ['# Gravity Surge benchmark (v0.4.0)\n'];
md.push(`MEASURED, headless Matter.js (not a phone), shipped v0.3.3 physics (minimum rebound, √g kick rule, ${CONFIG.physics.maxSpeed} px/s speed clamp unchanged), ${seeds} seeds × ${seconds} s per cell after an 8 s warm-up, all nine chambers, tier-1 balls, ${((Date.now() - t0) / 60000).toFixed(1)} min wall time on 4 processes. "Income" = qualifying pad hits per second (every hit is worth the same, so a hit-rate ratio is an income ratio). Gravity Surge adds +0.50 … +0.95 of BASELINE gravity to the regular + permanent Gravity sum (never multiplies it), so the combined multipliers below are exactly what the game passes to physics.\n`);
md.push('## Relative income vs. the same machine WITHOUT Surge (mean over all nine chambers)\n');
const pairs: Array<[number, number, string]> = [[1.0, 1.5, 'fresh machine, Surge r1'], [1.0, 1.7, 'fresh machine, Surge r5'], [1.0, 1.95, 'fresh machine, Surge r10'], [1.25, 2.2, 'regular 5, Surge r10'], [1.75, 2.25, 'max Gravity, Surge r1'], [1.75, 2.45, 'max Gravity, Surge r5'], [1.75, 2.7, 'max Gravity, Surge r10']];
md.push('| case | without → with | ' + SCENARIOS.map(([b, p]) => `${b}b/${p}p`).join(' | ') + ' | mean | worst chamber cell |\n|---|---|' + SCENARIOS.map(() => '---').join('|') + '|---|---|');
for (const [b0, g, lab] of pairs) {
  const cells = SCENARIOS.map(([b, p]) => mean(ids.map((id) => rel(id, g, key(b, p), b0))));
  const all = ids.flatMap((id) => SCENARIOS.map(([b, p]) => ({ id, k: key(b, p), r: rel(id, g, key(b, p), b0) }))).sort((a, b) => a.r - b.r);
  md.push(`| ${lab} | ×${f(b0)} → ×${f(g)} | ${cells.map((x) => '×' + f(x)).join(' | ')} | ×${f(mean(cells))} | ${all[0].id} ${all[0].k} ×${f(all[0].r)} |`);
}
md.push('');
md.push('## Per chamber: mean relative income of the Surge (with ÷ without)\n');
md.push('| chamber | ' + pairs.map(([b0, g]) => `×${f(b0)}→×${f(g)}`).join(' | ') + ' |\n|---|' + pairs.map(() => '---').join('|') + '|');
for (const c of CHAMBERS) md.push(`| ${c.name} | ` + pairs.map(([b0, g]) => '×' + f(mean(SCENARIOS.map(([b, p]) => rel(c.id, g, key(b, p), b0))))).join(' | ') + ' |');
md.push('');
md.push('## Cells where the Surge LOWERED income (chamber × configuration, of ' + ids.length * SCENARIOS.length + ')\n');
md.push('| case | below ×1.00 | below ×0.95 | cells below ×0.95 |\n|---|---|---|---|');
for (const [b0, g, lab] of pairs) {
  const all = ids.flatMap((id) => SCENARIOS.map(([b, p]) => ({ id, k: key(b, p), r: rel(id, g, key(b, p), b0) })));
  const bad = all.filter((x) => x.r < 0.95);
  md.push(`| ${lab} | ${all.filter((x) => x.r < 1).length} | ${bad.length} | ${bad.map((x) => `${x.id} ${x.k} ×${f(x.r)}`).join(', ') || '—'} |`);
}
md.push('');
md.push('## Diagnostics by combined multiplier (mean over chambers and configurations)\n');
md.push('| gravity | source | pad hits/s | mean speed px/s | max speed px/s | bounce height px | side-pad share* | pile-up % | stationary % | dead floor % | recycles/ball/min | min-rebound boosts/ball/min | escaped | ms per sim-s |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const v of VARIANTS) {
  const all = ids.flatMap((id) => SCENARIOS.map(([b, p]) => cell(id, v.g, key(b, p))));
  const side = all.filter((x) => x.hasSide && x.pads >= 3);
  md.push(`| ×${f(v.g)} | ${v.label} | ${f(mean(all.map((x) => x.hps)), 1)} | ${f(mean(all.map((x) => x.speed)), 0)} | ${f(Math.max(...all.map((x) => x.maxSpeed)), 0)} | ${f(mean(all.map((x) => x.bounce)), 0)} | ${f(100 * mean(side.map((x) => x.side)), 1)} % | ${f(100 * mean(all.map((x) => x.pile)), 2)} | ${f(100 * mean(all.map((x) => x.slow)), 2)} | ${f(100 * mean(all.map((x) => x.dead)), 2)} | ${f(mean(all.map((x) => x.rec)), 3)} | ${f(mean(all.map((x) => x.boosts)), 1)} | ${all.reduce((a, x) => a + x.esc, 0)} | ${f(mean(all.map((x) => x.ms)), 1)} |`);
}
md.push('\n*side-pad share: mean over cells with ≥ 3 active pads in chambers that have side-wall slots.\n');
md.push('## 100-ball machines (all pads): per chamber\n');
md.push('| chamber | hits/s ×1.00 | ×1.95 | ×1.75 | ×2.70 | pile-up % ×1.75 → ×2.70 | stationary % ×1.75 → ×2.70 | escapes ×2.70 | ms per sim-s ×1.75 → ×2.70 |\n|---|---|---|---|---|---|---|---|---|');
for (const c of CHAMBERS) {
  const k = key(100, 'all'); const d = (g: number) => cell(c.id, g, k);
  md.push(`| ${c.name} | ${f(d(1).hps, 1)} | ${f(d(1.95).hps, 1)} | ${f(d(1.75).hps, 1)} | ${f(d(2.7).hps, 1)} | ${f(100 * d(1.75).pile, 1)} → ${f(100 * d(2.7).pile, 1)} | ${f(100 * d(1.75).slow, 2)} → ${f(100 * d(2.7).slow, 2)} | ${d(2.7).esc} | ${f(d(1.75).ms, 1)} → ${f(d(2.7).ms, 1)} |`);
}
md.push('');
md.push('## Transition: activation and expiry (50 balls, half the pads, ×1.75 → ×2.70 for 38 s → ×1.75)\n');
md.push('Same seed with and without the Surge. "after" = the 20 s after expiry; a working minimum rebound means the after-phase matches the control.\n');
md.push('| chamber | before hits/s (surge / control) | during | after | stationary % after (surge / control) | escapes (all phases) |\n|---|---|---|---|---|---|');
for (const c of CHAMBERS) {
  const t = data[c.id].transition;
  const m = (arr: any[], fn: (x: any) => number) => mean(arr.map(fn));
  md.push(`| ${c.name} | ${f(m(t.surge, (x) => x.hps[0]), 1)} / ${f(m(t.control, (x) => x.hps[0]), 1)} | ${f(m(t.surge, (x) => x.hps[1]), 1)} / ${f(m(t.control, (x) => x.hps[1]), 1)} | ${f(m(t.surge, (x) => x.hps[2]), 1)} / ${f(m(t.control, (x) => x.hps[2]), 1)} | ${f(100 * m(t.surge, (x) => x.slow[2]), 2)} / ${f(100 * m(t.control, (x) => x.slow[2]), 2)} | ${t.surge.reduce((a: number, x: any) => a + x.esc.reduce((p: number, q: number) => p + q, 0), 0)} / ${t.control.reduce((a: number, x: any) => a + x.esc.reduce((p: number, q: number) => p + q, 0), 0)} |`);
}
md.push('');
writeFileSync(root('../docs/surge-bench.md'), md.join('\n') + '\n');

// hit-rate factor table (relative to ×1.00) for every measured combined multiplier, for the economy simulator
const BALLS = [...new Set(SCENARIOS.map(([b]) => b))];
const table: Record<string, number[][]> = {};
for (const id of ids) {
  table[id] = VARIANTS.map((v) => BALLS.map((b) => {
    const ks = SCENARIOS.filter(([bb]) => bb === b).map(([bb, p]) => key(bb, p));
    return Number(mean(ks.map((k) => rel(id, v.g, k))).toFixed(4));
  }));
}
writeFileSync(root('../src/core/measured-surge.ts'), `// GENERATED by scripts/surge-bench.ts from headless physics runs. Do not edit by hand.
// Hit-rate factor of a combined gravity multiplier (regular + permanent + Gravity Surge) relative to ×1.00, per chamber:
// factor[gravityIndex][ballCountIndex] (pad configurations averaged). Used by the simulator above ×1.75 (the v0.3.2 table covers ≤ ×1.75).
export const SURGE_MULTS = ${JSON.stringify(VARIANTS.map((v) => v.g))};
export const SURGE_BALLS = ${JSON.stringify(BALLS)};
export const SURGE_FACTOR: Record<string, number[][]> = ${JSON.stringify(table)};
`);
console.log('wrote docs/surge-bench.md, docs/surge-bench.json, src/core/measured-surge.ts');
