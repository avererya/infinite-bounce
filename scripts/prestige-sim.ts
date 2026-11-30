/**
 * Multi-prestige campaign simulator report.  npm run prestige-sim [-- --hours 24] [--quick]
 * Writes docs/prestige-sim.md and docs/prestige-sim.json.  All numbers are SIMULATED from the measured
 * hit-rate model with a perfect-reaction buyer; nothing here is a player measurement.
 */
import { writeFileSync } from 'node:fs';
import { PRESTIGE } from '../src/core/config';
import { formatDuration, formatMoney, formatNumber } from '../src/core/format';
import { SKILL_NODES, BRANCH_INFO, type Branch } from '../src/core/skillconfig';
import { totalNodeCost } from '../src/core/skills';
import { PURCHASE_STRATEGIES, PRESTIGE_POLICIES, SKILL_POLICIES, simulateCampaign, timeToThreshold, type Campaign } from '../src/sim/prestigesim';

const hours = Number(process.argv[process.argv.indexOf('--hours') + 1]) || 24;
const quick = process.argv.includes('--quick');
const purchases = quick ? PURCHASE_STRATEGIES.slice(0, 1) : PURCHASE_STRATEGIES;
const skills = quick ? (['balanced', 'income'] as const) : SKILL_POLICIES;
const policies = quick ? (['immediate', 'x2'] as const) : PRESTIGE_POLICIES;
const n = (v: number) => formatNumber(v);

const out: string[] = [];
const log = (l = '') => { out.push(l); console.log(l); };
log(`# Prestige simulation (v0.2.0)\n`);
log(`Simulated, perfect-reaction buyer, measured hit-rate model, ${hours} h per campaign, threshold ${formatMoney(PRESTIGE.threshold)}. **Simulated, not measured from players.**\n`);

// --- tree costs
log('## Tree cost (Cores)\n');
const byBranch = new Map<Branch, number>();
for (const nd of SKILL_NODES) if (!nd.reserved && nd.id !== 'rebirth') byBranch.set(nd.branch, (byBranch.get(nd.branch) ?? 0) + totalNodeCost(nd));
let all = 0;
log('| Branch | Total Core cost to max |\n|---|---|');
for (const [b, c] of byBranch) { all += c; log(`| ${BRANCH_INFO[b].name} | ${n(c)} |`); }
log(`| **Whole tree** | **${n(all)}** |\n`);

// --- time to threshold under permanent progress
log('## Time to first threshold under permanent progression (balanced buyer)\n');
const bal = PURCHASE_STRATEGIES[0];
const hsIds = ['hs_cash', 'hs_balls', 'hs_pads', 'hs_tier', 'hs_padlvl', 'hs_free'];
const full: Record<string, number> = {}; const hs: Record<string, number> = {};
for (const nd of SKILL_NODES) if (!nd.reserved && nd.id !== 'rebirth') { full[nd.id] = nd.maxRank; if (hsIds.includes(nd.id)) hs[nd.id] = nd.maxRank; }
const eng = { ...hs }; for (const nd of SKILL_NODES) if (nd.branch === 'headstart' || nd.id === 'rebirth') eng[nd.id] = nd.maxRank;
for (const [label, ranks, lc] of [['no skills', {}, 0], ['max Head Start only', hs, 0], ['whole tree maxed', full, 0], ['whole tree maxed + 1e6 lifetime Cores', full, 1e6]] as const) {
  const r = timeToThreshold(bal, ranks as Record<string, number>, lc);
  log(`- ${label}: ${formatDuration(r.seconds)} (start: ${n(r.loadout.ballCount)} balls tier ${r.loadout.ballTier}, ${r.loadout.padCount} pads lvl ${r.loadout.padLevel}, ${formatMoney(r.loadout.cash)})`);
}
log('');

// --- campaigns
const camps: Campaign[] = [];
const seen = new Set<string>();
const run = (p: (typeof purchases)[number], s: (typeof SKILL_POLICIES)[number], q: (typeof PRESTIGE_POLICIES)[number]) => {
  const key = `${p.id}/${s}/${q}`; if (seen.has(key)) return; seen.add(key);
  const t0 = Date.now(); camps.push(simulateCampaign({ purchase: p, skill: s, prestige: q, hours })); console.error(`[${key}] ${Date.now() - t0} ms`);
};
if (process.argv.includes('--full')) { for (const p of purchases) for (const s of skills) for (const q of policies) run(p, s, q); }
else {
  // one-factor-at-a-time around the balanced/balanced/immediate baseline (full cross-product: --full, very slow)
  const b = purchases[0];
  for (const p of purchases) run(p, 'balanced', 'immediate');
  for (const s of skills) run(b, s, 'immediate');
  for (const q of policies) run(b, 'balanced', q);
}

log('## Campaign overview\n');
log('| purchase | skills | prestige policy | #1 at | prestiges | lifetime Cores at end | passive mult | ranks | final $/s |\n|---|---|---|---|---|---|---|---|---|');
for (const c of camps) {
  const first = c.runs[0];
  const ranks = c.runs.length ? c.runs[c.runs.length - 1].ranks : 0;
  log(`| ${c.purchase} | ${c.skill} | ${c.prestige} | ${first ? formatDuration(first.durationSeconds) : '-'} | ${c.runs.length} | ${n(c.totalCores)} | x${n(1 + c.totalCores * PRESTIGE.incomeBonusPerCore)} | ${ranks} | ${formatMoney(c.finalIncome)} |`);
}
log('');

log('## Snapshots (balanced buyer, balanced skills)\n');
for (const c of camps.filter((x) => x.purchase === 'balanced' && x.skill === 'balanced')) {
  log(`### prestige policy: ${c.prestige}\n`);
  log('| snapshot | at | prestiges | run time | Cores (run) | Cores/min | lifetime Cores | mult | ranks | start $/s | active $/s | offline max |\n|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const s of c.snapshots) {
    const r = s.lastRun;
    log(`| ${s.label} | ${formatDuration(s.atSeconds)} | ${s.prestiges} | ${r ? formatDuration(r.durationSeconds) : '-'} | ${r ? n(r.cores) : '-'} | ${r ? n(r.coresPerMinute) : '-'} | ${n(s.lifetimeCores)} | x${n(s.incomeMult)} | ${s.ranks} | ${formatMoney(s.startIncome)} | ${formatMoney(s.income)} | ${formatMoney(s.offlinePotentialMax)} |`);
  }
  log('');
}

// --- farming
log('## Short-run farming\n');
const imm = camps.find((c) => c.purchase === 'balanced' && c.skill === 'balanced' && c.prestige === 'immediate');
if (imm) {
  const mn = Math.min(...imm.runs.map((r) => r.durationSeconds));
  const cpm = imm.runs.map((r) => r.coresPerMinute);
  log(`Immediate prestiging (balanced/balanced): ${imm.runs.length} runs, first ${formatDuration(imm.runs[0]?.durationSeconds ?? 0)}, shortest ${formatDuration(mn)}, Cores/min first ${n(cpm[0] ?? 0)} -> best ${n(Math.max(...cpm))}.\n`);
}
writeFileSync('docs/prestige-sim.md', out.join('\n') + '\n');
writeFileSync('docs/prestige-sim.json', JSON.stringify(camps.map(({ state, ...c }) => c), null, 1));
console.log('wrote docs/prestige-sim.md');
