/**
 * Chamber comparison report (v0.3).  npm run chamber-report
 * Writes docs/chambers.md from the measured per-chamber hit tables (src/core/measured.ts), the physics diagnostics
 * (docs/physics-measurements.txt) and a fresh-save economy simulation of the balanced buyer in every chamber.
 * Physics numbers are MEASURED (headless Matter.js). Economy numbers are SIMULATED (perfect-reaction buyer, no permanent bonuses).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { CONFIG, PRESTIGE } from '../src/core/config';
import { formatDuration, formatMoney } from '../src/core/format';
import { CHAMBERS } from '../src/physics/chambers';
import { hitsPerSecond } from '../src/sim/hitmodel';
import { PURCHASE_STRATEGIES } from '../src/sim/prestigesim';
import { simulate } from '../src/sim/simulator';
import { freshState } from '../src/core/state';

const out: string[] = [];
const log = (l = '') => { out.push(l); console.log(l); };
const f1 = (v: number) => v.toFixed(1);

log('# Chambers (v0.3)\n');
log('MEASURED = headless Matter.js runs (60 s per cell after an 8 s warm-up, one seed per cell, table values are the running maximum along the ball-count axis; see `docs/physics-measurements.txt`). SIMULATED = perfect-reaction balanced buyer on those tables, fresh state, no permanent bonuses. Not player data.\n');

log('## Layouts and unlocks\n');
log('| chamber | unlock (completed Rebirths) | pads | outline | description |\n|---|---|---|---|---|');
for (const c of CHAMBERS) log(`| ${c.name} | ${c.unlock} | ${c.capacity} | ${c.points.length} corners | ${c.description} |`);
log('');
log('Pad purchase order (bottom-up; the left half mirrors the right):\n');
for (const c of CHAMBERS) log(`* **${c.name}** (${c.capacity}): ${c.slots.map((s, i) => `${i + 1}. ${s.name}`).join(' · ')}`);
log('');

log('## Measured hits per second (qualifying pad hits; pads active × balls)\n');
const cfgs: Array<[string, number, (cap: number) => number]> = [
  ['1 ball / 1 pad', 1, () => 1], ['5 balls / 1 pad', 5, () => 1], ['10 balls / 3 pads', 10, () => 3], ['20 balls / 5 pads', 20, () => 5],
  ['35 balls / half pads', 35, (cap) => Math.ceil(cap / 2)], ['50 balls / all pads', 50, (cap) => cap], ['100 balls / all pads', 100, (cap) => cap],
];
log(`| chamber | ${cfgs.map((c) => c[0]).join(' | ')} |\n|---|${cfgs.map(() => '---').join('|')}|`);
for (const c of CHAMBERS) log(`| ${c.name} | ${cfgs.map(([, b, p]) => f1(hitsPerSecond(b, p(c.capacity), c.id))).join(' | ')} |`);
log('');
const box = (b: number, p: (cap: number) => number, id: string) => hitsPerSecond(b, p(CHAMBERS.find((c) => c.id === id)!.capacity), id);
log('Relative to The Box (same ball count; pads = the same fraction of the chamber capacity):\n');
log(`| chamber | ${cfgs.map((c) => c[0]).join(' | ')} |\n|---|${cfgs.map(() => '---').join('|')}|`);
for (const c of CHAMBERS) log(`| ${c.name} | ${cfgs.map(([, b, p]) => (box(b, p, c.id) / box(b, p, 'box')).toFixed(2) + '×').join(' | ')} |`);
log('');

// physics diagnostics parsed from the measurement log
const diag = readFileSync(new URL('../docs/physics-measurements.txt', import.meta.url), 'utf8').split('\n').filter(Boolean);
const pick = (id: string, balls: number, pads: number) => {
  const l = diag.find((x) => x.startsWith(`${id} balls=${balls} pads=${pads} `));
  if (!l) return null;
  const g = (k: string) => Number((new RegExp(`${k}=([-0-9.]+)`).exec(l) ?? [])[1]);
  return { perBall: g('perBall'), speed: g('speed'), bounce: g('bounce'), ceil: g('ceiling/ball/min'), slow: g('slow'), rec: g('recycles/ball/min'), esc: g('escaped'), ms: g('ms/sim-s'), meanY: g('meanY') };
};
for (const [label, balls, padsOf] of [['20 balls, 5 pads', 20, () => 5], ['50 balls, all pads', 50, (cap: number) => cap]] as const) {
  log(`## Measured physics at ${label}\n`);
  log('| chamber | hits/ball/s | mean speed px/s | mean bounce height px | ceiling hits/ball/min | near-stationary % | recycles/ball/min | escaped | mean height (0 top – 1 bottom) | physics ms per simulated s |\n|---|---|---|---|---|---|---|---|---|---|');
  for (const c of CHAMBERS) {
    const d = pick(c.id, balls, padsOf(c.capacity));
    if (d) log(`| ${c.name} | ${d.perBall.toFixed(3)} | ${d.speed.toFixed(0)} | ${d.bounce.toFixed(0)} | ${d.ceil.toFixed(2)} | ${d.slow.toFixed(1)} | ${d.rec.toFixed(2)} | ${d.esc} | ${d.meanY.toFixed(2)} | ${d.ms.toFixed(1)} |`);
  }
  log('');
}

log('## Simulated fresh-save economy per chamber (balanced buyer, $10 new-game grant, no permanent bonuses)\n');
log('For comparison only: chambers other than The Box are not available to a fresh save; this shows what the same buyer would earn there.\n');
log(`| chamber | first merge | first extra pad | 10 balls | 20 balls | earned @60 min | income @60 min | earned @120 min | time to the first-Rebirth threshold (${formatMoney(PRESTIGE.threshold)}) |\n|---|---|---|---|---|---|---|---|---|`);
const buyer = PURCHASE_STRATEGIES[0];
for (const c of CHAMBERS) {
  const s = freshState(0);
  s.chamber = c.id;
  const r = simulate(buyer, 5 * 3600, 1, s);
  const m = r.milestones;
  const at = (t: number) => r.samples.find((x) => x.t === t)!;
  const t5 = r.samples.find((x) => x.earned >= PRESTIGE.threshold)?.t;
  const fd = (x?: number) => (x === undefined ? '–' : formatDuration(x));
  log(`| ${c.name} | ${fd(m.firstMerge)} | ${fd(m.firstPad)} | ${fd(m.balls10)} | ${fd(m.balls20)} | ${formatMoney(at(3600).earned)} | ${formatMoney(at(3600).income)}/s | ${formatMoney(at(7200).earned)} | ${t5 ? formatDuration(t5) : '> 5 h'} |`);
}
log('');
void CONFIG;
writeFileSync(new URL('../docs/chambers.md', import.meta.url), out.join('\n') + '\n');
