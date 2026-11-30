/**
 * Casual-play simulation report.  npx tsx scripts/casual-sim.ts --scenario patient|cautious [--days 365]
 * Writes docs/casual-sim-<scenario>.md (npm run casual-sim runs both and merges them into docs/casual-sim.md).
 * SIMULATED daily-session players (perfect-reaction buyer during sessions, real offline rules while away). Not player data.
 */
import { writeFileSync } from 'node:fs';
import { PRESTIGE } from '../src/core/config';
import { formatNumber } from '../src/core/format';
import type { Branch } from '../src/core/skillconfig';
import { CASUAL_PROFILES, simulateCasual } from '../src/sim/casualsim';

const arg = (k: string, d: string) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const days = Number(arg('days', '365'));
const scenario = arg('scenario', 'patient');
const cfg = scenario === 'cautious' ? { prestige: 'x2', spend: 'aggressive', label: 'cautious: Rebirth at 2× the minimum reward, spend every affordable Core' } : { prestige: 'x5', spend: 'balanced', label: 'patient: Rebirth at 5× the minimum reward, buy only purchases ≤ 20 % of the available Cores' };
const n = (v: number) => formatNumber(v);
const out: string[] = [];
const log = (l = '') => { out.push(l); console.log(l); };
log(`## Scenario — ${cfg.label}\n`);
log(`Real offline rules while away (cap, efficiency, Idle Mastery, saved rate = the game's own EMA of earned cash (reset by Rebirth, 30 s minimum history), no offline purchases or Rebirth). Threshold ${n(PRESTIGE.threshold)} × ${PRESTIGE.thresholdGrowth}^n, balanced skills and buyer, chamber = the best unlocked one at every Rebirth (hit-rate heuristic). Fresh save starts in The Box. "Tree %" = Cores spent on the tree / full tree cost.\n`);
for (const p0 of CASUAL_PROFILES) {
  const p = { ...p0, prestige: cfg.prestige as 'x2' | 'x5', spend: cfg.spend as 'aggressive' | 'balanced' };
  const r = simulateCasual(p, days);
  log(`### ${p.label}\n`);
  log('| day | Rebirths | chamber | lifetime Cores | available Cores | passive × | ranks | Starting Tier | tree % | active min/run | offline share of cash | Income | Head Start | Engineering | Idle |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const s of r.snaps) {
    const b = (k: Branch) => n(s.spentByBranch[k] ?? 0);
    log(`| ${s.day} | ${s.prestiges} | ${s.chamber} | ${n(s.lifetimeCores)} | ${n(s.available)} | ×${n(s.startIncome)} | ${s.ranks} | ${s.tierRank}/12 | ${s.treePct.toFixed(1)}% | ${s.avgRunMinutes.toFixed(1)} | ${(100 * s.offlineShare).toFixed(0)}% | ${b('income')} | ${b('headstart')} | ${b('engineering')} | ${b('idle')} |`);
  }
  log('');
}
writeFileSync(`docs/casual-sim-${scenario}.md`, out.join('\n') + '\n');
