/**
 * Fresh-save progression targets (v0.3.1).  npx tsx scripts/targets.ts
 * SIMULATED balanced buyer, The Box, new-game state, current physics tables. Compares the v0.3.1 baseline against targeted single-knob
 * alternatives (none of them is shipped; they are evidence for a decision).
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CONFIG } from '../src/core/config';
import { formatDuration } from '../src/core/format';
import { freshState } from '../src/core/state';
import { PURCHASE_STRATEGIES } from '../src/sim/prestigesim';
import { simulate } from '../src/sim/simulator';

const root = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const md: string[] = [];
const out = (l = '') => { md.push(l); console.log(l); };
const C = CONFIG as any;
const orig = { cash: C.newGame.startingCash, merge: C.merge.baseCost, mgrow: C.merge.costGrowth, ball: C.balls.baseCost, bgrow: C.balls.costGrowth, pad: C.pads.baseCost };
const variants: Array<[string, () => void]> = [
  ['v0.3.1 baseline (shipped)', () => {}],
  ['start cash $25', () => { C.newGame.startingCash = 25; }],
  ['first merge $30 (growth 1.45)', () => { C.merge.baseCost = 30; }],
  ['first merge $25', () => { C.merge.baseCost = 25; }],
  ['start cash $25 + first merge $30', () => { C.newGame.startingCash = 25; C.merge.baseCost = 30; }],
  ['ball price growth 1.20', () => { C.balls.costGrowth = 1.2; }],
];
const fd = (x?: number) => (x === undefined ? '–' : formatDuration(x));
out('# Fresh-save progression targets (v0.3.1, SIMULATED)\n');
out('Balanced buyer, perfect reactions, The Box, no permanent bonuses, new-game grant as listed. Targets: first merge 1–3 min · first extra pad 1–4 min · first regular upgrade 2–5 min · 10 balls 5–10 min · 20 balls 15–30 min · first Rebirth eligibility ≈ 90–120 min. "Rebirth at" = time at which run earnings reach the threshold of that column.\n');
out('| variant | first merge | first pad | first regular upgrade | 10 balls | 20 balls | $5M | $10M | $15M | $20M | $25M | $30M |\n|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const [name, apply] of variants) {
  C.newGame.startingCash = orig.cash; C.merge.baseCost = orig.merge; C.merge.costGrowth = orig.mgrow; C.balls.baseCost = orig.ball; C.balls.costGrowth = orig.bgrow; C.pads.baseCost = orig.pad;
  apply();
  const r = simulate(PURCHASE_STRATEGIES[0], 5 * 3600, 1, freshState(0));
  const m = r.milestones;
  const at = (x: number) => r.samples.find((q) => q.earned >= x)?.t;
  out(`| ${name} | ${fd(m.firstMerge)} | ${fd(m.firstPad)} | ${fd(m.firstUpgrade)} | ${fd(m.balls10)} | ${fd(m.balls20)} | ${[5e6, 1e7, 1.5e7, 2e7, 2.5e7, 3e7].map((x) => fd(at(x))).join(' | ')} |`);
}
C.newGame.startingCash = orig.cash; C.merge.baseCost = orig.merge; C.merge.costGrowth = orig.mgrow; C.balls.baseCost = orig.ball; C.balls.costGrowth = orig.bgrow;
writeFileSync(root('../docs/targets.md'), md.join('\n') + '\n');
