/**
 * Multi-prestige campaign simulator report (v0.3).  npm run prestige-sim [-- --quick]
 * Runs three independent parts in parallel processes and merges them into docs/prestige-sim.md and docs/prestige-sim.json.
 * SIMULATED: perfect-reaction, continuously-active buyer on the measured per-chamber hit-rate tables; nothing here is player data.
 * Passive bonus = 1 + 0.01 × AVAILABLE Cores, so Core spending policy and Rebirth timing are real trade-offs.
 */
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CONFIG, PRESTIGE } from '../src/core/config';
import { formatDuration, formatNumber } from '../src/core/format';
import { SKILL_NODES, BRANCH_INFO, type Branch } from '../src/core/skillconfig';
import { NODE_BY_ID, totalNodeCost } from '../src/core/skills';
import {
  PRESTIGE_MARKS, PURCHASE_STRATEGIES, PRESTIGE_POLICIES, SKILL_POLICIES, SPEND_MODES, CHAMBER_STRATEGIES, simulateCampaign,
  type Campaign, type ChamberStrategy, type PrestigePolicyId, type SkillPolicyId, type SpendMode,
} from '../src/sim/prestigesim';
import type { Strategy } from '../src/sim/simulator';

const arg = (k: string, d = '') => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const quick = process.argv.includes('--quick');
const part = arg('part');
const MAXP = quick ? 60 : 100;
const LONG = quick ? 60 : 300;
const n = (v: number) => formatNumber(v);
const out: string[] = [];
const log = (l = '') => { out.push(l); console.log(l); };
const bal = PURCHASE_STRATEGIES[0];
const all: Array<Campaign & { spend: SpendMode }> = [];
const root = (p: string) => fileURLToPath(new URL(p, import.meta.url));

function run(p: Strategy, s: SkillPolicyId, q: PrestigePolicyId, spend: SpendMode, mp: number, ch: ChamberStrategy = 'best') {
  const t0 = Date.now();
  const c = simulateCampaign({ purchase: p, skill: s, prestige: q, spend, hours: 60000, maxPrestiges: mp, chamber: ch });
  console.error(`[${p.id}/${s}/${q}/${spend}/${ch}] ${c.runs.length} Rebirths, ${Date.now() - t0} ms`);
  all.push({ ...c, spend });
  return c;
}

function table(c: Campaign, marks = PRESTIGE_MARKS) {
  log('| Rebirth | chamber | run time | threshold | Cores awarded | lifetime | available | spent | passive × | ranks | top tier | start | $/s at end | offline max | Cores/active-min (cum.) |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  let cum = 0;
  c.runs.forEach((r, i) => {
    cum += r.durationSeconds;
    if (!marks.includes(i + 1)) return;
    log(`| #${i + 1} | ${r.chamber} | ${formatDuration(r.durationSeconds)} | $${n(r.threshold)} | ${n(r.cores)} | ${n(r.lifetimeCores)} | ${n(r.available)} | ${n(r.spent)} | ×${n(r.lifetimeBonus)} | ${r.ranks} | T${r.highestTier} | $${n(r.startIncome)}/s | $${n(r.incomeAtEnd)}/s | $${n(r.offlinePotential)} | ${n(r.lifetimeCores / (cum / 60))} |`);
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

function partA() {
  log('# Prestige simulation (v0.3)\n');
  log(`Simulated (perfect-reaction continuously-active buyer on the measured per-chamber hit tables), base threshold ${n(PRESTIGE.threshold)} × ${PRESTIGE.thresholdGrowth}^n, fresh save in The Box with the ${n(CONFIG.newGame.startingCash)}-dollar new-game grant. Passive Core bonus = 1 + 0.01 × **available** Cores. **Simulated, not player data.** Chamber choice at every Rebirth: the unlocked chamber with the highest measured hit rate for a mid-game machine ("best"). Spend modes: aggressive (buy everything affordable), balanced (buy only purchases ≤ 20 % of the available Cores), hoard (never spend). Rebirth policies: immediate, x2 / x5 / x10 (Rebirth when the reward is 2× / 5× / 10× the minimum reward), rate (Rebirth when Cores per minute falls 8 % below its run best).\n`);
  const byBranch = new Map<Branch, number>(); let tree = 0;
  for (const nd of SKILL_NODES) if (!nd.reserved && nd.id !== 'rebirth') { const c = nd.id === 'hs_tier' ? 1550 : totalNodeCost(nd); byBranch.set(nd.branch, (byBranch.get(nd.branch) ?? 0) + c); tree += c; }
  log('## Tree cost (Cores)\n\n| Branch | Total |\n|---|---|');
  for (const [b, c] of byBranch) log(`| ${BRANCH_INFO[b].name} | ${n(c)} |`);
  log(`| **Whole tree except Starting Tier ranks 4–12** | **${n(tree)}** |`);
  log(`| Starting Tier ranks 4–12 (growth ×4 per rank) | ${n(totalNodeCost(NODE_BY_ID.hs_tier) - 1550)} |\n`);
  log(`## Core spending × Rebirth policy (balanced buyer, balanced skills, ${MAXP} Rebirths max; the v0.2.3 Funnel-only 300-Rebirth matrix is in prestige-sim-matrix-300.md)\n`);
  log('| spend | Rebirth policy | Rebirths | total active time | active time to #100 | lifetime Cores @#100 | available @#100 | passive @#100 | ranks @#100 |\n|---|---|---|---|---|---|---|---|---|');
  for (const sp of SPEND_MODES) for (const q of PRESTIGE_POLICIES) { const c = run(bal, 'balanced', q, sp, MAXP); log(`| ${sp} | ${q} | ${summary(c)} |`); }
  log('');
  log(`## Headline campaigns (milestones up to #${LONG})\n`);
  for (const [sp, q] of [['aggressive', 'immediate'], ['balanced', 'x5'], ['hoard', 'x5'], ['balanced', 'x10']] as const) {
    const c = run(bal, 'balanced', q, sp, LONG);
    log(`### ${sp} spending · ${q} Rebirth\n`); table(c);
  }
}

function partB() {
  log(`## Chamber selection strategies (balanced buyer, balanced skills, balanced spending, x5, ${MAXP} Rebirths)\n`);
  log('box = always The Box · funnel = Funnel once unlocked · latest = newest unlocked chamber · best = highest mid-game hit rate.\n');
  log('| chamber strategy | Rebirths | total active time | active time to #100 | lifetime Cores @#100 | available @#100 | passive @#100 | ranks @#100 |\n|---|---|---|---|---|---|---|---|');
  for (const ch of CHAMBER_STRATEGIES) { const c = run(bal, 'balanced', 'x5', 'balanced', MAXP, ch); log(`| ${ch} | ${summary(c)} |`); }
  log('');
  log(`## Starting Tier price growth (balanced buyer, balanced skills, balanced spending, x5, chamber best, ${LONG} Rebirths)\n`);
  log('Variants of the cost of ranks 4–12 (ranks 1–3 stay 50 / 250 / 1,250). "none" = the node stays at 3 ranks. The question is whether buying further ranks is ever worth the Cores (each Core spent also removes 1 % passive income).\n');
  log('| variant | rank 12 total price | Rebirths | active time | Starting Tier rank reached | lifetime Cores | available | passive × | ranks |\n|---|---|---|---|---|---|---|---|---|');
  const node = NODE_BY_ID.hs_tier;
  const saved = { costs: node.costs!.slice(), maxRank: node.maxRank };
  for (const [name, g] of [['none (3 ranks)', 0], ['3×', 3], ['4× (shipped)', 4], ['5×', 5]] as const) {
    const costs = [50, 250, 1250];
    if (g) while (costs.length < 12) costs.push(Math.ceil(costs[costs.length - 1] * g));
    node.costs = costs; node.maxRank = g ? 12 : 3;
    const c = run(bal, 'balanced', 'x5', 'balanced', LONG, 'best');
    node.costs = saved.costs; node.maxRank = saved.maxRank;
    const rank = c.state.meta.skillRanks.hs_tier ?? 0;
    const total = costs.reduce((a, b) => a + b, 0);
    const cum = c.runs.reduce((a, r) => a + r.durationSeconds, 0);
    const last = c.runs[c.runs.length - 1];
    log(`| ${name} | ${n(total)} | ${c.runs.length} | ${formatDuration(cum)} | ${rank} | ${n(last.lifetimeCores)} | ${n(last.available)} | ×${n(last.lifetimeBonus)} | ${last.ranks} |`);
  }
  log('');
}

function partC() {
  log('## Purchase strategies (balanced skills, balanced spending, x5, chamber best)\n');
  for (const p of PURCHASE_STRATEGIES) { const c = run(p, 'balanced', 'x5', 'balanced', MAXP); log(`### ${p.id}-first buyer\n`); table(c, [1, 5, 10, 25, 50, 100, 200]); }
  log('## Skill policies (balanced buyer, balanced spending, x5, chamber best)\n');
  for (const sk of SKILL_POLICIES.filter((x) => x !== 'balanced')) { const c = run(bal, sk, 'x5', 'balanced', MAXP); log(`### ${sk} skills\n`); table(c, [1, 5, 10, 25, 50, 100, 200]); }
}

if (part) {
  if (part === 'A') partA(); else if (part === 'B') partB(); else partC();
  writeFileSync(root(`../docs/.prestige-part-${part}.md`), out.join('\n') + '\n');
  writeFileSync(root(`../docs/.prestige-part-${part}.json`), JSON.stringify(all.map(({ state, ...c }) => c)));
  process.exit(0);
}

const forward = quick ? ['--quick'] : [];
const go = (p: string) => new Promise<void>((res, rej) => {
  const c = spawn(process.execPath, ['--import', 'tsx', fileURLToPath(import.meta.url), '--part', p, ...forward], { stdio: ['ignore', 'ignore', 'inherit'] });
  c.on('exit', (code) => (code === 0 ? res() : rej(new Error('part ' + p))));
});
await Promise.all(['A', 'B', 'C'].map(go));
const md = ['A', 'B', 'C'].map((p) => readFileSync(root(`../docs/.prestige-part-${p}.md`), 'utf8')).join('\n');
writeFileSync(root('../docs/prestige-sim.md'), md);
writeFileSync(root('../docs/prestige-sim.json'), JSON.stringify(['A', 'B', 'C'].flatMap((p) => JSON.parse(readFileSync(root(`../docs/.prestige-part-${p}.json`), 'utf8')))));
console.log('wrote docs/prestige-sim.md');
