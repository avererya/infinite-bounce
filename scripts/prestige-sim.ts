/**
 * Multi-prestige campaign simulator report (v0.2.3).  npm run prestige-sim [-- --quick]
 * Writes docs/prestige-sim.md and docs/prestige-sim.json.
 * SIMULATED: perfect-reaction, continuously-active buyer on the measured hit-rate table; nothing here is player data.
 * Passive bonus = 1 + 0.01 × AVAILABLE Cores (v0.2.3), so Core spending policy and Rebirth timing are real trade-offs.
 */
import { writeFileSync } from 'node:fs';
import { PRESTIGE } from '../src/core/config';
import { formatDuration, formatNumber } from '../src/core/format';
import { SKILL_NODES, BRANCH_INFO, type Branch } from '../src/core/skillconfig';
import { totalNodeCost } from '../src/core/skills';
import {
  PRESTIGE_MARKS, PURCHASE_STRATEGIES, PRESTIGE_POLICIES, SKILL_POLICIES, SPEND_MODES, simulateCampaign,
  type Campaign, type PrestigePolicyId, type SkillPolicyId, type SpendMode,
} from '../src/sim/prestigesim';
import type { Strategy } from '../src/sim/simulator';

const quick = process.argv.includes('--quick');
const MAXP = quick ? 100 : 100;
const LONG = quick ? 100 : 300;
const n = (v: number) => formatNumber(v);
const out: string[] = [];
const log = (l = '') => { out.push(l); console.log(l); };
const bal = PURCHASE_STRATEGIES[0];
const all: Array<Campaign & { spend: SpendMode }> = [];

function run(p: Strategy, s: SkillPolicyId, q: PrestigePolicyId, spend: SpendMode, mp: number) {
  const t0 = Date.now();
  const c = simulateCampaign({ purchase: p, skill: s, prestige: q, spend, hours: 60000, maxPrestiges: mp });
  console.error(`[${p.id}/${s}/${q}/${spend}] ${c.runs.length} Rebirths, ${Date.now() - t0} ms`);
  all.push({ ...c, spend });
  return c;
}

function table(c: Campaign, marks = PRESTIGE_MARKS) {
  log('| Rebirth | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  let cum = 0;
  c.runs.forEach((r, i) => {
    cum += r.durationSeconds;
    if (!marks.includes(i + 1)) return;
    log(`| #${i + 1} | ${formatDuration(r.durationSeconds)} | $${n(r.threshold)} | ${n(r.cores)} | ${n(r.lifetimeCores)} | ${n(r.available)} | ${n(r.spent)} | ×${n(r.lifetimeBonus)} | ${r.ranks} | T${r.highestTier} | $${n(r.startIncome)}/s | $${n(r.incomeAtEnd)}/s | $${n(r.offlinePotential)} | ${n(r.lifetimeCores / (cum / 60))} |`);
  });
  log('');
}

function summary(c: Campaign): string {
  const at = (k: number) => c.runs[Math.min(k, c.runs.length) - 1];
  const cum = c.runs.reduce((a, r) => a + r.durationSeconds, 0);
  const k = Math.min(100, c.runs.length);
  const r100 = at(100);
  return `${c.runs.length} | ${formatDuration(cum)} | ${r100 ? formatDuration(c.runs.slice(0, k).reduce((a, r) => a + r.durationSeconds, 0)) : '-'} | ${r100 ? n(r100.lifetimeCores) : '-'} | ${r100 ? n(r100.available) : '-'} | ${r100 ? '×' + n(r100.lifetimeBonus) : '-'} | ${r100 ? r100.ranks : '-'}`;
}

log('# Prestige simulation (v0.2.3)\n');
log(`Simulated (perfect-reaction continuously-active buyer on the measured hit table), base threshold ${n(PRESTIGE.threshold)} × ${PRESTIGE.thresholdGrowth}^n. Passive Core bonus = 1 + 0.01 × **available** Cores. **Simulated, not player data.** Spend modes: aggressive (buy everything affordable), balanced (buy only purchases ≤ 20 % of the available Cores), hoard (never spend). Rebirth policies: immediate, x2 / x5 / x10 (Rebirth when the reward is 2× / 5× / 10× the minimum reward), rate (Rebirth when Cores per minute falls 8 % below its run best).\n`);

const byBranch = new Map<Branch, number>(); let tree = 0;
for (const nd of SKILL_NODES) if (!nd.reserved && nd.id !== 'rebirth') { byBranch.set(nd.branch, (byBranch.get(nd.branch) ?? 0) + totalNodeCost(nd)); tree += totalNodeCost(nd); }
log('## Tree cost (Cores)\n\n| Branch | Total |\n|---|---|');
for (const [b, c] of byBranch) log(`| ${BRANCH_INFO[b].name} | ${n(c)} |`);
log(`| **Whole tree** | **${n(tree)}** |\n`);

log(`## Core spending × Rebirth policy (balanced buyer, balanced skills, ${MAXP} Rebirths max; the 300-Rebirth matrix is in prestige-sim-matrix-300.md)\n`);
log('| spend | Rebirth policy | Rebirths | total active time | active time to #100 | lifetime Cores @#100 | available @#100 | passive @#100 | ranks @#100 |\n|---|---|---|---|---|---|---|---|---|');
const matrix: Campaign[] = [];
for (const sp of SPEND_MODES) for (const q of PRESTIGE_POLICIES) { const c = run(bal, 'balanced', q, sp, MAXP); matrix.push(c); log(`| ${sp} | ${q} | ${summary(c)} |`); }
log('');

log('## Headline campaigns (milestones up to #300)\n');
for (const [sp, q] of [['aggressive', 'immediate'], ['balanced', 'x5'], ['hoard', 'x5'], ['balanced', 'x10']] as const) {
  const c = run(bal, 'balanced', q, sp, LONG);
  log(`### ${sp} spending · ${q} Rebirth\n`); table(c);
}

log('## Purchase strategies (balanced skills, balanced spending, x5)\n');
for (const p of PURCHASE_STRATEGIES) { const c = p === bal ? all.find((x) => x.purchase === p.id && x.skill === 'balanced' && x.prestige === 'x5' && x.spend === 'balanced')! : run(p, 'balanced', 'x5', 'balanced', MAXP); log(`### ${p.id}-first buyer\n`); table(c, [1, 5, 10, 25, 50, 100, 200]); }

log('## Skill policies (balanced buyer, balanced spending, x5)\n');
for (const sk of SKILL_POLICIES.filter((x) => x !== 'balanced')) { const c = run(bal, sk, 'x5', 'balanced', MAXP); log(`### ${sk} skills\n`); table(c, [1, 5, 10, 25, 50, 100, 200]); }

writeFileSync('docs/prestige-sim.md', out.join('\n') + '\n');
writeFileSync('docs/prestige-sim.json', JSON.stringify(all.map(({ state, ...c }) => c)));
console.log('wrote docs/prestige-sim.md');
