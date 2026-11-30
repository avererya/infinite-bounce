/**
 * Multi-prestige campaign simulator report.  npm run prestige-sim [-- --quick]
 * Compares economy configurations A–D and threshold-growth values; writes docs/prestige-sim.md and .json.
 * All numbers are SIMULATED from the measured hit-rate model with a perfect-reaction, continuously-active buyer;
 * nothing here is a player measurement. A (old Head Start prices, fixed threshold), B (new Head Start prices only),
 * C (growing threshold only), D (both = shipped).
 */
import { writeFileSync } from 'node:fs';
import { PRESTIGE } from '../src/core/config';
import { formatDuration, formatNumber } from '../src/core/format';
import { SKILL_NODES, BRANCH_INFO, type Branch } from '../src/core/skillconfig';
import { NODE_BY_ID, rankCost, totalNodeCost } from '../src/core/skills';
import { PRESTIGE_MARKS, PURCHASE_STRATEGIES, timeToThreshold, PRESTIGE_POLICIES, SKILL_POLICIES, simulateCampaign, type Campaign, type PrestigePolicyId, type SkillPolicyId } from '../src/sim/prestigesim';
import type { Strategy } from '../src/sim/simulator';

const quick = process.argv.includes('--quick');
const maxPrestiges = quick ? 60 : 200;
const n = (v: number) => formatNumber(v);
const out: string[] = [];
const log = (l = '') => { out.push(l); console.log(l); };

const SHIPPED_COSTS = { hs_tier: NODE_BY_ID.hs_tier.costs, hs_padlvl: NODE_BY_ID.hs_padlvl.costs };
const SHIPPED_GROWTH = PRESTIGE.thresholdGrowth;
function applyConfig(legacyHs: boolean, growth: number) {
  NODE_BY_ID.hs_tier.costs = legacyHs ? undefined : SHIPPED_COSTS.hs_tier;
  NODE_BY_ID.hs_padlvl.costs = legacyHs ? undefined : SHIPPED_COSTS.hs_padlvl;
  PRESTIGE.thresholdGrowth = growth;
}
const CONFIGS = [
  { id: 'A', name: 'old Head Start prices, fixed threshold', legacyHs: true, growth: 1 },
  { id: 'B', name: 'new Head Start prices only', legacyHs: false, growth: 1 },
  { id: 'C', name: 'growing threshold only', legacyHs: true, growth: SHIPPED_GROWTH },
  { id: 'D', name: 'new prices + growing threshold (shipped)', legacyHs: false, growth: SHIPPED_GROWTH },
];

function treeCost() {
  let all = 0; const by = new Map<Branch, number>();
  for (const nd of SKILL_NODES) if (!nd.reserved && nd.id !== 'rebirth') { by.set(nd.branch, (by.get(nd.branch) ?? 0) + totalNodeCost(nd)); all += totalNodeCost(nd); }
  return { all, by };
}

log(`# Prestige simulation (v0.2.2)\n`);
log(`Simulated, perfect-reaction continuously-active buyer, measured hit-rate model, up to ${maxPrestiges} Rebirths per campaign, base threshold ${n(PRESTIGE.threshold)}. **Simulated, not measured from players.** Extrapolations beyond what a human would play are labelled as such.\n`);

function table(c: Campaign, total: number) {
  log('| Rebirth | run time | threshold | Cores | Cores/min | lifetime Cores | passive × | ranks | tree % |\n|---|---|---|---|---|---|---|---|---|');
  for (const k of PRESTIGE_MARKS) {
    const r = c.runs[k - 1]; if (!r) continue;
    log(`| #${k} | ${formatDuration(r.durationSeconds)} | $${n(r.threshold)} | ${n(r.cores)} | ${n(r.coresPerMinute)} | ${n(r.lifetimeCores)} | ×${n(r.lifetimeBonus)} | ${r.ranks} | ${(100 * r.spent / total).toFixed(1)}% |`);
  }
  log('');
}

const tc = treeCost();
log('## Tree cost (Cores)\n');
log('| Branch | Total Cores to max |\n|---|---|');
for (const [b, c] of tc.by) log(`| ${BRANCH_INFO[b].name} | ${n(c)} |`);
log(`| **Whole tree** | **${n(tc.all)}** |\n`);

log('## Head Start evaluation (balanced buyer; time to the first threshold with ONE Head Start node maxed, prerequisites included)\n');
log('| node | ranks | total Cores | time to threshold |\n|---|---|---|---|');
{
  const base = timeToThreshold(PURCHASE_STRATEGIES[0], {}, 0).seconds;
  log(`| (no skills) | - | 0 | ${formatDuration(base)} |`);
  const order = ['hs_cash', 'hs_balls', 'hs_pads', 'hs_tier', 'hs_padlvl', 'hs_free'];
  for (let i = 0; i < order.length; i++) {
    const ranks: Record<string, number> = {};
    let cost = 0;
    for (let j = 0; j <= i; j++) { const nd = NODE_BY_ID[order[j]]; ranks[nd.id] = j === i ? nd.maxRank : 1; for (let r = 0; r < ranks[nd.id]; r++) cost += rankCost(nd, r); }
    const t = timeToThreshold(PURCHASE_STRATEGIES[0], ranks, 0).seconds;
    log(`| ${NODE_BY_ID[order[i]].name} maxed (+ earlier nodes at rank 1) | ${order[i]}:${NODE_BY_ID[order[i]].maxRank} | ${n(cost)} | ${formatDuration(t)} |`);
  }
}
log('');

const all: Array<Campaign & { config: string }> = [];
const bal = PURCHASE_STRATEGIES[0];
const run = (cfg: { id: string; legacyHs: boolean; growth: number }, p: Strategy, s: SkillPolicyId, q: PrestigePolicyId, mp = maxPrestiges) => {
  applyConfig(cfg.legacyHs, cfg.growth);
  const t0 = Date.now();
  const c = simulateCampaign({ purchase: p, skill: s, prestige: q, hours: 4000, maxPrestiges: mp });
  console.error(`[${cfg.id} ${p.id}/${s}/${q}] ${Date.now() - t0} ms`);
  all.push({ ...c, config: cfg.id });
  return c;
};

for (const cfg of CONFIGS) {
  log(`## Config ${cfg.id}: ${cfg.name}\n`);
  const c = run(cfg, bal, 'balanced', 'immediate');
  log(`### balanced buyer · balanced skills · immediate Rebirth\n`);
  table(c, tc.all);
  if (cfg.id === 'D' || cfg.id === 'A') {
    for (const p of PURCHASE_STRATEGIES.slice(1)) { log(`### ${p.id}-first buyer · balanced skills · immediate\n`); table(run(cfg, p, 'balanced', 'immediate'), tc.all); }
    if (!quick) {
      for (const s of SKILL_POLICIES.filter((x) => x !== 'balanced')) { log(`### balanced buyer · ${s} skills · immediate\n`); table(run(cfg, bal, s, 'immediate'), tc.all); }
      for (const q of PRESTIGE_POLICIES.filter((x) => x !== 'immediate')) { log(`### balanced buyer · balanced skills · prestige policy ${q}\n`); table(run(cfg, bal, 'balanced', q, 100), tc.all); }
    }
  }
}

log('## Threshold growth sweep (config D, balanced buyer, immediate)\n');
log('| growth | #1 | #2 | #5 | #10 | #25 | #50 | #100 | #200 | threshold at #100 | threshold at #200 |\n|---|---|---|---|---|---|---|---|---|---|---|');
for (const g of [1.0, 1.01, 1.015, 1.02, 1.025, 1.03]) {
  const c = run({ id: `g${g}`, legacyHs: false, growth: g }, bal, 'balanced', 'immediate');
  const d = (k: number) => (c.runs[k - 1] ? formatDuration(c.runs[k - 1].durationSeconds) : '-');
  const th = (k: number) => (c.runs[k - 1] ? '$' + n(c.runs[k - 1].threshold) : '-');
  log(`| ${g} | ${[1, 2, 5, 10, 25, 50, 100, 200].map(d).join(' | ')} | ${th(100)} | ${th(200)} |`);
}
log('');
applyConfig(false, SHIPPED_GROWTH);
writeFileSync('docs/prestige-sim.md', out.join('\n') + '\n');
writeFileSync('docs/prestige-sim.json', JSON.stringify(all.map(({ state, ...c }) => c)));
console.log('wrote docs/prestige-sim.md');
