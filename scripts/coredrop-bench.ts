/**
 * Core Drop benchmark (HEADLESS SIMULATION of the shipped board in src/coredrop/board.ts; same code path as the game).
 *   physics: uniform-release benchmark, per-release-position breakdown, independent seed sets, timing, recovery/fallback/escape rates
 *   economy: average bonus Cores at representative base rewards + multi-Rebirth campaigns with and without Core Drop
 * Usage: npx tsx scripts/coredrop-bench.ts [--quick]   → docs/coredrop-bench.md + docs/coredrop-bench.json
 */
import { writeFileSync } from 'node:fs';
import { BOARD, BOARD_VERSION, PHYS, SLOT_BONUS, geometry, simulateDrop } from '../src/coredrop/board';
import { coreDropBonus } from '../src/core/rebirthtx';
import { PURCHASE_STRATEGIES, simulateCampaign, type Campaign } from '../src/sim/prestigesim';
import { mulberry32 } from '../src/physics/rng';
import { formatNumber } from '../src/core/format';

const quick = process.argv.includes('--quick');
const G = geometry();
const LEVELS = [0.02, 0.04, 0.07, 0.1];
const TARGET = [40, 30, 20, 10];
const LV_OF_SLOT = SLOT_BONUS.map((b) => LEVELS.indexOf(b));

interface Agg { n: number; slots: number[]; fb: number; esc: number; rec: number; recDrops: number; times: number[] }
const agg = (): Agg => ({ n: 0, slots: new Array(7).fill(0), fb: 0, esc: 0, rec: 0, recDrops: 0, times: [] });
function add(a: Agg, x: number, seed: number) {
  const o = simulateDrop(x, seed);
  a.n++; a.times.push(o.seconds); a.rec += o.recoveries; if (o.recoveries) a.recDrops++;
  if (o.fallback) { a.fb++; if (o.escaped) a.esc++; } else a.slots[o.slot]++;
}
const levels = (a: Agg) => { const l = [0, 0, 0, 0]; a.slots.forEach((c, i) => (l[LV_OF_SLOT[i]] += c)); l[0] += a.fb; return l.map((c) => (100 * c) / a.n); };
const meanPct = (a: Agg) => levels(a).reduce((s, p, i) => s + (p / 100) * LEVELS[i] * 100, 0);
const pctl = (xs: number[], q: number) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
const f1 = (x: number) => x.toFixed(1), f2 = (x: number) => x.toFixed(2);

const N_UNI = quick ? 2000 : 20000;
const N_POS = quick ? 200 : 1000;
const N_SEEDSET = quick ? 1000 : 5000;

// --- 1. uniform release positions (the "ordinary play" model) ---
const uni = agg();
for (let i = 0; i < N_UNI; i++) add(uni, G.releaseMin + ((G.releaseMax - G.releaseMin) * (i + 0.5)) / N_UNI, 500000 + i * 7919);

// --- 2. per release position ---
const positions: number[] = [];
for (let d = -BOARD.releaseHalfRange; d <= BOARD.releaseHalfRange; d += 5) positions.push(BOARD.width / 2 + d);
const perPos = positions.map((x, k) => { const a = agg(); for (let i = 0; i < N_POS; i++) add(a, x, 9000000 + k * 104729 + i * 7919); return { x, a }; });

// --- 3. independent seed sets (random positions drawn from a seeded RNG) ---
const seedSets = [11, 22, 33].map((base) => {
  const r = mulberry32(base); const a = agg();
  for (let i = 0; i < N_SEEDSET; i++) add(a, G.releaseMin + r() * (G.releaseMax - G.releaseMin), Math.floor(r() * 4294967296));
  return { base, a };
});

// --- 4. bonus Cores at representative bases ---
const BASES = [5, 10, 25, 50, 100, 1000, 10000, 1e6, 1e9, 1e15, 1e30];
const dist = (lv: number[]) => lv.map((p) => p / 100);
const expBonus = (base: number, d: number[]) => d.reduce((s, p, i) => s + p * coreDropBonus(base, LEVELS[i]), 0);
const targetDist = dist(TARGET), measuredDist = dist(levels(uni));
const bestPos = [...perPos].sort((a, b) => meanPct(b.a) - meanPct(a.a))[0];
const bestDist = dist(levels(bestPos.a));

// --- 5. campaigns ---
function drawer(d: number[], seed: number) { const r = mulberry32(seed); return () => { let u = r(), i = 0; while (i < 3 && u >= d[i]) { u -= d[i]; i++; } return LEVELS[i]; }; }
const meanTime = uni.times.reduce((a, b) => a + b, 0) / uni.n + 3; // + aiming / reveal / Continue (assumption)
const scenarios: Array<{ id: string; label: string; cd?: { bonus: () => number; dropSeconds?: number } }> = [
  { id: 'none', label: 'No Core Drop (v0.3.3)' },
  { id: 'skip', label: 'Always skip (+2%)', cd: { bonus: () => 0.02, dropSeconds: 1 } },
  { id: 'target', label: 'Target distribution 40/30/20/10', cd: { bonus: drawer(targetDist, 1), dropSeconds: meanTime } },
  { id: 'measured', label: 'Measured physics (uniform release)', cd: { bonus: drawer(measuredDist, 2), dropSeconds: meanTime } },
  { id: 'best', label: `Best release position (x=${bestPos.x})`, cd: { bonus: drawer(bestDist, 3), dropSeconds: meanTime } },
  { id: 'max', label: 'Always +10% (sensitivity only)', cd: { bonus: () => 0.1, dropSeconds: meanTime } },
];
const POLICIES = quick ? (['x5'] as const) : (['x5', 'immediate'] as const);
const MARKS = [10, 25, 50, 100, 250];
const camps: Record<string, Record<string, Campaign>> = {};
for (const pol of POLICIES) {
  camps[pol] = {};
  for (const sc of scenarios) camps[pol][sc.id] = simulateCampaign({ purchase: PURCHASE_STRATEGIES[0], skill: 'balanced', prestige: pol, spend: 'aggressive', hours: 200, maxPrestiges: quick ? 50 : 250, chamber: 'best', coreDrop: sc.cd });
}

// --- report ---
const L: string[] = [];
const uniLv = levels(uni);
L.push(`# Core Drop benchmark (SIMULATED, headless)`, '', `Board v${BOARD_VERSION} (\`src/coredrop/board.ts\`), fixed step ${f2(PHYS.step * 1000)} ms, limit ${PHYS.maxSeconds} s. Every number below comes from running the shipped simulation (\`simulateDrop\`), the same function the game uses; nothing here is player data or a physical-device measurement.`, '');
L.push(`## Reward distribution — uniform release positions (${N_UNI.toLocaleString()} drops, one seed per drop)`, '', '| Bonus | Target | Measured | Difference |', '|---|---:|---:|---:|');
uniLv.forEach((p, i) => L.push(`| ${Math.round(LEVELS[i] * 100)}% | ${TARGET[i]}% | ${f2(p)}% | ${p - TARGET[i] >= 0 ? '+' : ''}${f2(p - TARGET[i])} pp |`));
L.push('', `Measured probabilities sum to ${f2(uniLv.reduce((a, b) => a + b, 0))}% (fallbacks, if any, count as 2%). Average landing bonus **${f2(meanPct(uni))}%** (target 4.40%).`, '');
L.push('### Individual slots', '', '| Slot | Bonus | Width | Measured |', '|---|---:|---:|---:|');
uni.slots.forEach((c, i) => L.push(`| ${['Far left', 'Left outer', 'Left inner', 'Center', 'Right inner', 'Right outer', 'Far right'][i]} | ${Math.round(SLOT_BONUS[i] * 100)}% | ${BOARD.slotWidths[i]} | ${f2((100 * c) / uni.n)}% |`));
const left = uni.slots[0] + uni.slots[1] + uni.slots[2], right = uni.slots[4] + uni.slots[5] + uni.slots[6];
L.push('', `Left/right symmetry: left three slots ${f2((100 * left) / uni.n)}%, right three ${f2((100 * right) / uni.n)}% (difference ${f2((100 * Math.abs(left - right)) / uni.n)} pp).`, '');
L.push('### Timing and robustness', '', '| Measure | Value |', '|---|---:|');
const tm = uni.times;
L.push(`| Mean simulated drop time (release → landing) | ${f2(tm.reduce((a, b) => a + b, 0) / tm.length)} s |`, `| Median | ${f2(pctl(tm, 0.5))} s |`, `| 95th percentile | ${f2(pctl(tm, 0.95))} s |`, `| Maximum | ${f2(Math.max(...tm))} s |`,
  `| Drops needing a stuck-ball recovery nudge | ${uni.recDrops} (${f2((100 * uni.recDrops) / uni.n)}%), ${uni.rec} nudges |`, `| Fallbacks (limit reached / escaped) | ${uni.fb} (${f2((100 * uni.fb) / uni.n)}%) |`, `| Escaped balls | ${uni.esc} |`);
L.push('', 'Times are simulated physics seconds; the game plays them back in real time (3× faster with reduced motion), then shows the result (~0.3 s).', '');
L.push(`## Release-position analysis (${N_POS.toLocaleString()} drops per position, ${positions.length} positions)`, '', '| Release x (offset) | 2% | 4% | 7% | 10% | Avg bonus |', '|---|---:|---:|---:|---:|---:|');
for (const { x, a } of perPos) { const l = levels(a); L.push(`| ${x} (${x - BOARD.width / 2 >= 0 ? '+' : ''}${x - BOARD.width / 2}) | ${f1(l[0])}% | ${f1(l[1])}% | ${f1(l[2])}% | ${f1(l[3])}% | ${f2(meanPct(a))}% |`); }
const by10 = [...perPos].sort((a, b) => levels(b.a)[3] - levels(a.a)[3]);
L.push('', `- Highest 10% rate: x=${by10[0].x} (${f1(levels(by10[0].a)[3])}%). Lowest: x=${by10[by10.length - 1].x} (${f1(levels(by10[by10.length - 1].a)[3])}%).`,
  `- Highest expected bonus: x=${bestPos.x} (${f2(meanPct(bestPos.a))}%, vs ${f2(meanPct(uni))}% for uniform play).`,
  `- No position gives a guaranteed or near-guaranteed high reward: the best position's 10% rate is ${f1(levels(by10[0].a)[3])}% and its 2% rate is still ${f1(levels(by10[0].a)[0])}%.`, '');
L.push(`## Independent seed sets (${N_SEEDSET.toLocaleString()} random-position drops each)`, '', '| Seed set | 2% | 4% | 7% | 10% | Avg bonus |', '|---|---:|---:|---:|---:|---:|');
for (const { base, a } of seedSets) { const l = levels(a); L.push(`| ${base} | ${f2(l[0])}% | ${f2(l[1])}% | ${f2(l[2])}% | ${f2(l[3])}% | ${f2(meanPct(a))}% |`); }
L.push('', '## Expected bonus Cores at representative base rewards (CALCULATED from the distributions above)', '', '| Base | Skip | Target dist. | Measured dist. | Best position | Always 10% | Effective % (measured) |', '|---:|---:|---:|---:|---:|---:|---:|');
for (const b of BASES) {
  const m = expBonus(b, measuredDist);
  L.push(`| ${formatNumber(b)} | ${formatNumber(coreDropBonus(b, 0.02))} | ${formatNumber(expBonus(b, targetDist))} | ${formatNumber(m)} | ${formatNumber(expBonus(b, bestDist))} | ${formatNumber(coreDropBonus(b, 0.1))} | ${f2((100 * m) / b)}% |`);
}
L.push('', 'Rounding up makes small rewards worth much more than the nominal percentage (5 Cores → +1 = 20%, whatever the slot).', '');
for (const pol of POLICIES) {
  L.push(`## Campaigns: ${pol === 'x5' ? 'Rebirth at 5× the minimum reward' : 'Rebirth as soon as eligible'} (SIMULATED, balanced buyer, balanced skills, aggressive spending, best chamber, no offline time)`, '');
  L.push(`Mean minigame time per Rebirth assumed ${f1(meanTime)} s (simulated drop + 3 s aiming/reveal; skip 1 s). Lifetime Cores / passive bonus / active time at each Rebirth count.`, '');
  L.push('| Scenario | ' + MARKS.map((m) => `#${m} Cores`).join(' | ') + ` | #${MARKS.at(-1)} passive | #${MARKS.at(-1)} active time | vs none (#${MARKS.at(-1)} Cores) |`, '|---|' + MARKS.map(() => '---:').join('|') + '|---:|---:|---:|');
  const base = camps[pol].none;
  for (const sc of scenarios) {
    const c = camps[pol][sc.id];
    const at = (n: number) => c.runs.find((r) => r.n === n);
    const last = at(MARKS.at(-1)!) ?? c.runs.at(-1)!;
    const bl = base.runs.find((r) => r.n === last.n) ?? base.runs.at(-1)!;
    L.push(`| ${sc.label} | ${MARKS.map((m) => (at(m) ? formatNumber(at(m)!.lifetimeCores) : '—')).join(' | ')} | +${formatNumber((last.lifetimeBonus - 1) * 100)}% | ${(last.activeSeconds / 3600).toFixed(1)} h | ${((last.lifetimeCores / bl.lifetimeCores - 1) * 100).toFixed(1)}% |`);
  }
  const first = (id: string) => camps[pol][id].runs.slice(0, 10).map((r) => r.cores).join(', ');
  L.push('', `First 10 Rebirth rewards — none: ${first('none')}; measured: ${first('measured')}; always 10%: ${first('max')}.`, '');
}
writeFileSync('docs/coredrop-bench.md', L.join('\n') + '\n');
writeFileSync('docs/coredrop-bench.json', JSON.stringify({
  board: BOARD, boardVersion: BOARD_VERSION, uniform: { n: uni.n, levels: uniLv, slots: uni.slots, mean: meanPct(uni), rec: uni.rec, recDrops: uni.recDrops, fb: uni.fb, esc: uni.esc, t50: pctl(tm, 0.5), t95: pctl(tm, 0.95), tmax: Math.max(...tm) },
  positions: perPos.map(({ x, a }) => ({ x, levels: levels(a), mean: meanPct(a) })), seedSets: seedSets.map(({ base, a }) => ({ base, levels: levels(a) })),
  campaigns: Object.fromEntries(Object.entries(camps).map(([p, cs]) => [p, Object.fromEntries(Object.entries(cs).map(([k, c]) => [k, c.runs.filter((r) => MARKS.includes(r.n)).map((r) => ({ n: r.n, lifetimeCores: r.lifetimeCores, passive: r.lifetimeBonus, active: r.activeSeconds, ranks: r.ranks }))]))])),
}, null, 1));
console.log(L.join('\n'));

