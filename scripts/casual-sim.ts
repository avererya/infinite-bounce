/**
 * Casual-play simulation report.  npm run casual-sim [-- --days 180]
 * SIMULATED daily-session players (perfect-reaction buyer during the session, real offline rules while away).
 * Writes docs/casual-sim.md. Not measured from players.
 */
import { writeFileSync } from 'node:fs';
import { PRESTIGE } from '../src/core/config';
import { formatNumber } from '../src/core/format';
import { BRANCH_INFO, type Branch } from '../src/core/skillconfig';
import { CASUAL_PROFILES, simulateCasual } from '../src/sim/casualsim';

const days = Number(process.argv[process.argv.indexOf('--days') + 1]) || 180;
const n = (v: number) => formatNumber(v);
const out: string[] = [];
const log = (l = '') => { out.push(l); console.log(l); };
log('# Casual-play simulation (v0.2.2)\n');
log(`Simulated daily-session players. During the session: perfect-reaction balanced buyer, Rebirth once the reward reaches 2× (x2, cautious) or 5× (x5, patient) the minimum reward — each profile is shown under both so only play time differs between rows. While away: the real offline rules (cap, efficiency, Idle Mastery, saved rate = income at the end of the session) with no offline purchases and no offline Rebirth. Threshold ${n(PRESTIGE.threshold)} × ${PRESTIGE.thresholdGrowth}^Rebirths, skill policy balanced. **Simulated, not measured from players; real players are less efficient.** ${days} days.\n`);
for (const policy of ['x2', 'x5'] as const) for (const p0 of CASUAL_PROFILES) {
  const p = { ...p0, prestige: policy };
  const r = simulateCasual(p, days);
  log(`## ${p.label} — Rebirth policy ${policy === 'x2' ? 'x2 (Rebirth at 2× the minimum reward; cautious)' : 'x5 (Rebirth at 5× the minimum reward; patient)'}\n`);
  log('| day | Rebirths | lifetime Cores | ranks | tree % | active min / run | days / Rebirth | offline share of cash | Income | Head Start | Engineering | Idle |\n|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const s of r.snaps) {
    const b = (k: Branch) => n(s.spentByBranch[k] ?? 0);
    log(`| ${s.day} | ${s.prestiges} | ${n(s.lifetimeCores)} | ${s.ranks} | ${s.treePct.toFixed(1)}% | ${s.avgRunMinutes.toFixed(1)} | ${s.prestiges ? (s.day / s.prestiges).toFixed(2) : '-'} | ${(100 * s.offlineShare).toFixed(0)}% | ${b('income')} | ${b('headstart')} | ${b('engineering')} | ${b('idle')} |`);
  }
  log('');
}
void BRANCH_INFO;
writeFileSync('docs/casual-sim.md', out.join('\n') + '\n');
