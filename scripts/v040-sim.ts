/**
 * v0.4.0 economy simulations (SIMULATED with the measured physics hit model; not player data).
 *   npx tsx scripts/v040-sim.ts --part growth|extended|campaigns|abilities|casual|offline
 * Writes docs/v040-<part>.md (+ .json). See src/sim/v040sim.ts for every policy and assumption.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CONFIG, ABILITY_IDS, type AbilityId } from '../src/core/config';
import { activateAbility, activeEffects } from '../src/core/abilities';
import { formatMoney, formatNumber } from '../src/core/format';
import { representativeRate } from '../src/core/rate';
import { totalNodeCost } from '../src/core/skills';
import { NODE_BY_ID } from '../src/core/skills';
import { coreIncomeMultiplier } from '../src/core/skills';
import { freshState, type GameState } from '../src/core/state';
import { SIM_CLOCK, baseIncomeRate, incomeRate } from '../src/sim/simulator';
import {
  ABILITY_POLICIES, ABILITY_POLICY_LABEL, BALL_GROWTHS, PROFILES, T0, profileState, setBallGrowth, simulateCampaign040, simulateCasual040, simulateRun,
  type AbilityPolicy, type AutoMergeSim, type Profile, type RunStats,
} from '../src/sim/v040sim';
import { headlessGame, installClock, type Clock } from '../src/sim/headless';

const arg = (k: string, d: string) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const part = arg('part', 'growth');
const root = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const out: string[] = [];
const log = (s = '') => { out.push(s); };
const fin = (json?: unknown) => {
  writeFileSync(root(`../docs/v040-${part}.md`), out.join('\n') + '\n');
  if (json) writeFileSync(root(`../docs/v040-${part}.json`), JSON.stringify(json));
  console.log(`wrote docs/v040-${part}.md`);
};
const m = (sec?: number) => (sec === undefined ? '—' : sec < 120 ? `${sec}s` : sec < 7200 ? `${(sec / 60).toFixed(1)}m` : `${(sec / 3600).toFixed(1)}h`);
const pct = (x: number) => `${(100 * x).toFixed(0)}%`;
const g = (x: number) => `${((x - 1) * 100).toFixed(1)}%`;
const t0 = Date.now();

const AM = (minBalls: number, maxTier = 0, reserveSeconds = 0): AutoMergeSim => ({ minBalls, maxTier, reserveSeconds });
const CHAMBERS3 = ['box', 'funnel', 'tower'];

// ------------------------------------------------------------------------------------------------------------------------------
if (part === 'growth' || part === 'extended') {
  const ext = part === 'extended';
  const seconds = ext ? 8 * 3600 : 7200;
  const marks = ext ? [1800, 3600, 7200, 14400, 28800] : [900, 1800, 3600, 7200];
  log(`# Ball purchase growth comparison${ext ? ' — extended 8 h single runs' : ''} (v0.4.0, SIMULATED)\n`);
  log(`Investigation only: the shipped game keeps ${g(1.25)} growth. Each row is one simulated run (1 s steps, measured hit model, The Box / Funnel / Tower geometry tables) of ${ext ? '8 hours' : '120 minutes'} of continuous active play WITHOUT Rebirth, with the ball price ceil(10 × growth^paidPurchasesThisRun) × (1 − Ball Discount). Everything else is the shipped v0.4.0 economy. "Fresh" = brand-new save (Auto Merge cannot exist yet); "early" = a Rebirth #5 machine with Auto Merge rank 3 (one merge per 15 s) and rank-1 abilities (see src/sim/v040sim.ts PROFILES). Auto Merge rows use a buyer that never merges by hand (otherwise the minimum ball count would be meaningless); abilities are never activated here so the growth effect is isolated.\n`);
  const variants: Array<{ id: string; profile: Profile; buyer: string; am: AutoMergeSim | null; label: string }> = [];
  for (const p of PROFILES.slice(0, 2)) {
    for (const b of ext ? ['balanced', 'balls'] : ['balanced', 'balls', 'merge', 'pads', 'roi']) variants.push({ id: `${p.id}/${b}`, profile: p, buyer: b, am: null, label: `${p.id} · ${b} (Auto Merge off)` });
    if (p.id === 'early') {
      const ams: Array<[string, AutoMergeSim]> = ext ? [['AM min 10', AM(10)], ['AM min 30', AM(30)]] : [['AM min 1', AM(1)], ['AM min 10', AM(10)], ['AM min 20', AM(20)], ['AM min 30', AM(30)], ['AM min 10, max T6', AM(10, 6)], ['AM min 10, reserve 60 s', AM(10, 0, 60)]];
      for (const [lab, am] of ams) variants.push({ id: `${p.id}/${lab}`, profile: p, buyer: 'auto', am, label: `${p.id} · ${lab}` });
    }
  }
  const res: Record<string, Record<string, Record<string, RunStats>>> = {};
  for (const ch of CHAMBERS3) {
    res[ch] = {};
    for (const v of variants) {
      res[ch][v.id] = {};
      for (const gr of BALL_GROWTHS) {
        setBallGrowth(gr);
        res[ch][v.id][gr] = simulateRun(profileState(v.profile, ch), { buyer: v.buyer, abilities: 'never', autoMerge: v.am, seconds, marks });
      }
      console.log(ch, v.id, ((Date.now() - t0) / 1000).toFixed(0) + 's');
    }
  }
  setBallGrowth(1.25);
  const G = BALL_GROWTHS;
  const table = (title: string, f: (r: RunStats) => string) => {
    log(`### ${title}\n`);
    log('| chamber · variant | ' + G.map((x) => g(x)).join(' | ') + ' |\n|---|' + G.map(() => '---').join('|') + '|');
    for (const ch of CHAMBERS3) for (const v of variants) log(`| ${ch} · ${v.label} | ${G.map((x) => f(res[ch][v.id][x])).join(' | ')} |`);
    log('');
  };
  log('## Population\n');
  table('Average simultaneous balls', (r) => r.avgBalls.toFixed(1));
  table('Maximum simultaneous balls', (r) => String(r.maxBalls));
  table('Share of time above 10 / 20 / 30 / 40 balls', (r) => `${pct(r.above[10])} / ${pct(r.above[20])} / ${pct(r.above[30])} / ${pct(r.above[40])}`);
  table('Time to ball capacity', (r) => m(r.capacity));
  log('## Pacing\n');
  table('First additional ball · first merge · first Rebirth eligibility', (r) => `${m(r.firstBall)} · ${m(r.firstMerge)} · ${m(r.eligible)}`);
  table('First Tier 4 / 5 / 6 / 7 / 8', (r) => [4, 5, 6, 7, 8].map((k) => m(r.tier?.[k])).join(' / '));
  for (const mk of marks) table(`Income ($/s, no abilities) and run earnings at ${m(mk)}`, (r) => r.at[mk] ? `${formatMoney(r.at[mk].income)} · ${formatMoney(r.at[mk].earned)}` : '—');
  table('Spending over the run: balls · merges (cash)', (r) => `${formatMoney(r.ballSpend)} · ${formatMoney(r.mergeSpend)}`);
  table('Highest tier at the end · balls at the end', (r) => `T${r.final.tier} · ${r.final.balls}`);
  // summary: mean over chambers of the balanced buyer / AM min 10
  log('## Summary (mean of The Box, Funnel and Tower)\n');
  log('| variant | metric | ' + G.map((x) => g(x)).join(' | ') + ' |\n|---|---|' + G.map(() => '---').join('|') + '|');
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  for (const v of variants) {
    const avg = G.map((x) => mean(CHAMBERS3.map((ch) => res[ch][v.id][x].avgBalls)));
    const end = marks[marks.length - 1];
    const inc = G.map((x) => mean(CHAMBERS3.map((ch) => Math.log10(Math.max(1, res[ch][v.id][x].at[end]?.income ?? 1)))));
    const elig = G.map((x) => mean(CHAMBERS3.map((ch) => res[ch][v.id][x].eligible ?? seconds)));
    log(`| ${v.label} | avg balls | ${avg.map((x) => x.toFixed(1)).join(' | ')} |`);
    log(`| | income at ${m(end)} vs 25 % | ${inc.map((x) => '×' + Math.pow(10, x - inc[0]).toFixed(2)).join(' | ')} |`);
    log(`| | first Rebirth eligibility | ${elig.map((x) => m(Math.round(x))).join(' | ')} |`);
  }
  log(`\nWall time ${((Date.now() - t0) / 60000).toFixed(1)} min.`);
  fin(res);
}

// ------------------------------------------------------------------------------------------------------------------------------
if (part === 'campaigns') {
  log('# Multi-Rebirth campaigns: features and ball growth (v0.4.0, SIMULATED)\n');
  log('Continuous active play (no offline time), balanced buyer that keeps merging by hand, aggressive Core spending on the cheapest available node anywhere, chamber "best", 1 s steps on the measured hit model. Modes keep identical spending rules: nodes of a feature that is OFF in a mode are never bought (their Cores go elsewhere). Abilities are activated "immediately whenever ready" in the ability modes. Auto Merge uses minimum 1 ball, no tier limit, no reserve. **Not player data.**\n');
  const MODES: Array<{ id: string; ab: AbilityPolicy; am: AutoMergeSim | null; noAb: boolean; noAm: boolean }> = [
    { id: 'none (no abilities, no Auto Merge)', ab: 'never', am: null, noAb: true, noAm: true },
    { id: 'Auto Merge only', ab: 'never', am: AM(1), noAb: true, noAm: false },
    { id: 'abilities only', ab: 'immediate', am: null, noAb: false, noAm: true },
    { id: 'Auto Merge + abilities', ab: 'immediate', am: AM(1), noAb: false, noAm: false },
  ];
  const marks = [1, 5, 10, 25, 50, 100, 250, 500];
  const json: Record<string, unknown> = {};
  for (const pr of ['immediate', 'x5'] as const) {
    log(`## Rebirth policy: ${pr === 'immediate' ? 'as soon as eligible' : 'at 5× the minimum reward'}\n`);
    log('| mode | ' + marks.map((n) => `#${n}`).join(' | ') + ' |\n|---|' + marks.map(() => '---').join('|') + '|');
    const rows: Record<string, ReturnType<typeof simulateCampaign040>> = {};
    for (const md of MODES) {
      const c = simulateCampaign040({ abilities: md.ab, autoMerge: md.am, prestige: pr, maxPrestiges: 500, hours: 4000, marks, noAbilityNodes: md.noAb, noAutoMergeNode: md.noAm });
      rows[md.id] = c;
      log(`| ${md.id} | ` + marks.map((n) => { const k = c.marks.find((x) => x.n === n); return k ? `${k.hours.toFixed(1)} h` : '—'; }).join(' | ') + ' |');
      console.log(pr, md.id, ((Date.now() - t0) / 1000).toFixed(0) + 's');
    }
    log('\nCumulative active hours to reach each Rebirth. Details at #100 / #250 / #500:\n');
    log('| mode | lifetime Cores #100 / #250 / #500 | run length at #100 / #250 / #500 | ability ranks (sum of 4) · Auto Merge rank at #500 | activations · automatic merges (whole campaign) | Merge Madness savings |\n|---|---|---|---|---|---|');
    for (const md of MODES) {
      const c = rows[md.id]; const at = (n: number) => c.marks.find((x) => x.n === n);
      log(`| ${md.id} | ${[100, 250, 500].map((n) => at(n) ? formatNumber(at(n)!.lifetimeCores) : '—').join(' / ')} | ${[100, 250, 500].map((n) => at(n) ? `${at(n)!.runMinutes.toFixed(1)} min` : '—').join(' / ')} | ${at(500) ? `${at(500)!.abilityRanks} · ${at(500)!.amRank}` : '—'} | ${formatNumber(c.activations)} · ${formatNumber(c.autoMerges)} | ${formatMoney(c.madnessSaved)} |`);
    }
    log('');
    json[pr] = Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, { marks: v.marks, hours: v.hours }]));
  }
  // long-term Core progression per ball growth rate (no features vs. both)
  log('## Long-term progression by ball purchase growth (Rebirth at 5× the minimum reward)\n');
  log('| growth | mode | #25 | #100 | #250 | lifetime Cores at #250 |\n|---|---|---|---|---|---|');
  for (const gr of BALL_GROWTHS) {
    setBallGrowth(gr);
    for (const md of [MODES[0], MODES[3]]) {
      const c = simulateCampaign040({ abilities: md.ab, autoMerge: md.am, prestige: 'x5', maxPrestiges: 250, hours: 4000, marks: [25, 100, 250], noAbilityNodes: md.noAb, noAutoMergeNode: md.noAm });
      const at = (n: number) => c.marks.find((x) => x.n === n);
      log(`| ${g(gr)} | ${md.id} | ${[25, 100, 250].map((n) => at(n) ? `${at(n)!.hours.toFixed(1)} h` : '—').join(' | ')} | ${at(250) ? formatNumber(at(250)!.lifetimeCores) : '—'} |`);
      console.log('growth', gr, md.id, ((Date.now() - t0) / 1000).toFixed(0) + 's');
    }
  }
  setBallGrowth(1.25);
  log(`\nWall time ${((Date.now() - t0) / 60000).toFixed(1)} min.`);
  fin(json);
}

// ------------------------------------------------------------------------------------------------------------------------------
if (part === 'abilities') {
  log('# Ability effectiveness and usage strategies (v0.4.0, SIMULATED)\n');
  // A. fixed machine: no purchases, measure the income multiple over a full cycle
  log('## A. Income benefit on a FIXED machine (no purchases, The Box, 50 balls of mixed tiers, 7 pads)\n');
  log('MATHEMATICAL / SIMULATED: the same machine for 60 simulated minutes per policy; "benefit" = cash earned ÷ cash earned with abilities never used. Overdrive and Critical Frenzy are exact payout multipliers; Gravity Surge uses the measured hit-rate ratio from docs/surge-bench.md.\n');
  const fixed = (ranks: number, chamber = 'box'): GameState => {
    const s = freshState(T0); s.meta.prestiges = 1; s.chamber = chamber;
    s.meta.skillRanks = { od_overdrive: ranks, od_gravity: ranks, od_frenzy: ranks, od_madness: ranks, inc_critc: 5, inc_critp: 5 };
    s.balls = Array.from({ length: 50 }, (_, i) => ({ id: i + 1, tier: 3 + (i % 4) })); s.padLevels = [3, 3, 3, 2, 2, 2, 2];
    s.upgrades.critChance = 10; s.upgrades.critMultiplier = 10; s.upgrades.doubleHit = 20; s.upgrades.gravity = 5;
    return s;
  };
  log('| policy | rank 1 | rank 5 | rank 10 |\n|---|---|---|---|');
  const cycle = (policy: AbilityPolicy, r: number) => {
    const base = fixed(r); let e0 = 0; const s = fixed(r); let e = 0;
    for (let t = 1; t <= 3600; t++) {
      SIM_CLOCK.now = T0 + t * 1000;
      if (policy !== 'never') { for (const id of ABILITY_IDS) if (policy === 'immediate' || (policy === 'occasional' && t % 600 === 1) || (policy === 'engaged' && t % 30 === 1)) activateAbility(s, id, SIM_CLOCK.now); }
      e += incomeRate(s); e0 += incomeRate(base, undefined);
    }
    SIM_CLOCK.now = undefined;
    return e / e0;
  };
  for (const p of ['occasional', 'engaged', 'immediate'] as AbilityPolicy[]) log(`| ${ABILITY_POLICY_LABEL[p]} | ×${cycle(p, 1).toFixed(2)} | ×${cycle(p, 5).toFixed(2)} | ×${cycle(p, 10).toFixed(2)} |`);
  log('');
  // per-ability expected vs measured
  log('### Per ability: multiplier while active, and averaged over one active + cooldown cycle\n');
  log('| ability | rank | while active (expected) | while active (simulated) | cycle length | average over the cycle |\n|---|---|---|---|---|---|');
  const one = fixed(1);
  for (const r of [1, 10]) {
    for (const id of ['overdrive', 'gravitySurge', 'criticalFrenzy'] as AbilityId[]) {
      const s = fixed(r); const base = incomeRate(s, undefined);
      activateAbility(s, id, T0);
      const on = incomeRate(s, T0 + 1000) / base;
      const d = s.abilities[id].duration, cd = id === 'gravitySurge' ? 180 : 300;
      const expected = id === 'overdrive' ? `×${s.abilities[id].value}` : id === 'criticalFrenzy' ? `×${(1 + 0 * 1).toFixed(0) && ((CONFIG.crit.baseMultiplier + 0.2 * 10 + 1.25) / (1 + (0.05 + 0.2 + 0.05) * (CONFIG.crit.baseMultiplier + 0.2 * 10 + 1.25 - 1))).toFixed(2)} (crit power ÷ normal expectation)` : 'measured physics ratio';
      log(`| ${id} | ${r} | ${expected} | ×${on.toFixed(2)} | ${d} + ${cd} s | ×${(1 + (on - 1) * d / (d + cd)).toFixed(3)} |`);
    }
  }
  void one;
  { const s = fixed(10); const base = incomeRate(s, undefined); for (const id of ABILITY_IDS) activateAbility(s, id, T0); log(`\nMaximum stacked live multiplier (rank 10 Overdrive × Frenzy × Surge, this machine): ×${(incomeRate(s, T0 + 1000) / base).toFixed(1)}.\n`); }
  // Gravity Surge per chamber
  log('### Gravity Surge by chamber (rank 10, measured hit-rate ratio, 50 balls, gravity regular 5)\n');
  log('| chamber | ×income while active |\n|---|---|');
  for (const ch of ['box', 'funnel', 'bowl', 'hexagon', 'diamond', 'hourglass', 'tower', 'trapezoid', 'octagon']) {
    const s = fixed(10, ch); const b = incomeRate(s, undefined); activateAbility(s, 'gravitySurge', T0);
    log(`| ${ch} | ×${(incomeRate(s, T0 + 1000) / b).toFixed(2)} |`);
  }
  log('');
  // B. growing machine: usage strategies over a 60-minute run from campaign-derived profiles
  log('## B. Usage strategies on a growing machine (60 min single run with purchases)\n');
  log('Profiles are real campaign states (balanced buyer, Rebirth at 5×, aggressive spending) right after Rebirth #25 / #100 / #250, with the ability and Auto Merge ranks overridden as stated. The run starts at that Rebirth; Rebirth is not taken inside the hour. Auto Merge off in this table.\n');
  const camp = simulateCampaign040({ abilities: 'never', autoMerge: null, prestige: 'x5', maxPrestiges: 250, hours: 4000, snapshotAt: [25, 100, 250] });
  const res: Record<string, Record<string, RunStats>> = {};
  log('| profile | ability ranks | policy | earned in 60 min vs never | first eligibility | activations | Madness savings | Overdrive bonus (exact) |\n|---|---|---|---|---|---|---|---|');
  for (const n of [25, 100, 250]) {
    for (const r of [1, 5, 10]) {
      const mk = (): GameState => { const s = JSON.parse(JSON.stringify(camp.states[n])) as GameState; for (const id of ['od_overdrive', 'od_gravity', 'od_frenzy', 'od_madness']) s.meta.skillRanks[id] = r; s.abilities = freshState(T0).abilities; s.abilityClock = T0; return s; };
      const never = simulateRun(mk(), { buyer: 'balanced', abilities: 'never', autoMerge: null, seconds: 3600, marks: [3600] });
      res[`${n}/${r}`] = { never };
      for (const p of ABILITY_POLICIES.slice(1)) {
        const x = simulateRun(mk(), { buyer: 'balanced', abilities: p, autoMerge: null, seconds: 3600, marks: [3600] });
        res[`${n}/${r}`][p] = x;
        log(`| #${n} | ${r} | ${ABILITY_POLICY_LABEL[p]} | ×${(x.final.earned / Math.max(1, never.final.earned)).toFixed(2)} | ${m(x.eligible)} (never: ${m(never.eligible)}) | ${x.activations} | ${formatMoney(x.madnessSaved)} | ${formatMoney(x.overdriveBonusEst)} |`);
      }
      console.log('B', n, r, ((Date.now() - t0) / 1000).toFixed(0) + 's');
    }
  }
  log('');
  // C. affordability / opportunity cost
  log('## C. Ability rank affordability and opportunity cost\n');
  const at = (n: number) => camp.states[n];
  log('| after Rebirth | lifetime Cores | available Cores | rank-1 of all four (40 Cores) as % of available | passive bonus lost by buying all rank 1 | rank 10 of one ability (82,560) |\n|---|---|---|---|---|---|');
  for (const n of [25, 100, 250]) {
    const s = at(n); const av = s.meta.cores;
    log(`| #${n} | ${formatNumber(s.meta.lifetimeCoresEarned)} | ${formatNumber(av)} | ${av > 0 ? pct(40 / av) : '—'} | ${av >= 40 ? `×${coreIncomeMultiplier(s.meta).toFixed(2)} → ×${coreIncomeMultiplier({ cores: av - 40 }).toFixed(2)}` : 'not affordable'} | ${pct(82560 / Math.max(1, s.meta.lifetimeCoresEarned))} of lifetime Cores |`);
  }
  log(`\nTotal new permanent costs: ${formatNumber(4 * totalNodeCost(NODE_BY_ID.od_overdrive) + totalNodeCost(NODE_BY_ID.idle_automerge))} Cores. Rank-10 abilities × 4 = ${formatNumber(4 * 82560)}; Auto Merge rank 10 = ${formatNumber(totalNodeCost(NODE_BY_ID.idle_automerge))}.\n`);
  log(`Wall time ${((Date.now() - t0) / 60000).toFixed(1)} min.`);
  fin({ res: Object.fromEntries(Object.entries(res).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([p, r]) => [p, { earned: r.final.earned, eligible: r.eligible, act: r.activations }]))])) });
}

// ------------------------------------------------------------------------------------------------------------------------------
if (part === 'casual') {
  log('# Casual progression with v0.4.0 features (SIMULATED)\n');
  log('Daily sessions of active play, the rest of the day offline under the real offline rule (saved baseline rate × min(away, cap) × efficiency × Idle Mastery; the saved rate excludes ability effects exactly as the game does). Balanced buyer, Rebirth at 5× the minimum reward, balanced Core spending, chamber "best". Auto Merge only during sessions. **Not player data.**\n');
  const PLAYERS: Array<[string, number, number]> = [['casual 15 min/day', 15, 1], ['regular 30 min/day', 30, 1], ['engaged 60 min/day (2 sessions)', 60, 2]];
  const MODES: Array<[string, AbilityPolicy, AutoMergeSim | null]> = [['no abilities, no Auto Merge use', 'never', null], ['Auto Merge, abilities when checking every 10 min', 'occasional', AM(1)], ['Auto Merge, abilities every 30 s', 'engaged', AM(1)]];
  log('| player | mode | day 30: Rebirths · lifetime Cores | day 90 | day 365 | ability ranks · Auto Merge rank on day 365 | offline share |\n|---|---|---|---|---|---|---|');
  const json: Record<string, unknown> = {};
  for (const [pl, mins, ses] of PLAYERS) {
    for (const [mid, ab, am] of MODES) {
      const r = simulateCasual040({ minutesPerDay: mins, sessions: ses, abilities: ab, autoMerge: am, days: 365, marks: [30, 90, 365] });
      json[`${pl}/${mid}`] = r;
      const d = (k: number) => r.find((x) => x.day === k)!;
      log(`| ${pl} | ${mid} | ${d(30).prestiges} · ${formatNumber(d(30).lifetimeCores)} | ${d(90).prestiges} · ${formatNumber(d(90).lifetimeCores)} | ${d(365).prestiges} · ${formatNumber(d(365).lifetimeCores)} | ${d(365).abilityRanks} · ${d(365).amRank} | ${pct(d(365).offlineShare)} |`);
      console.log(pl, mid, ((Date.now() - t0) / 1000).toFixed(0) + 's');
    }
  }
  log(`\nWall time ${((Date.now() - t0) / 60000).toFixed(1)} min.`);
  fin(json);
}

// ------------------------------------------------------------------------------------------------------------------------------
if (part === 'offline') {
  log('# Offline income protection (v0.4.0, MEASURED headlessly)\n');
  log('The REAL Game class (frame loop, real Matter.js physics, real payouts, real RateTracker) driven headlessly at 60 Hz with a fake clock (src/sim/headless.ts). Equivalent machines: 25 balls (tiers 3–6) on 7 pads, crit chance 25 %, crit power ×4, Double Hit 15 %, abilities rank 10. Each case plays 30 s, activates the abilities, plays 90 s more, and then the saved offline rate (bias-corrected EMA) is read and a 4-hour offline claim is computed. Same seeds in every case.\n');
  const mk = (chamber: string) => {
    const s = freshState(T0); s.meta.prestiges = 1; s.chamber = chamber; s.lastActive = T0;
    s.meta.skillRanks = { od_overdrive: 10, od_gravity: 10, od_frenzy: 10, od_madness: 10 };
    s.balls = Array.from({ length: 25 }, (_, i) => ({ id: i + 1, tier: 3 + (i % 4) })); s.nextBallId = 26; s.padLevels = [3, 3, 2, 2, 2, 1, 1];
    s.upgrades.critChance = 10; s.upgrades.critMultiplier = 10; s.upgrades.doubleHit = 15; s.flags.mergeTutorialSeen = true;
    return s;
  };
  const CASES: Array<[string, AbilityId[]]> = [['no ability', []], ['Overdrive', ['overdrive']], ['Critical Frenzy', ['criticalFrenzy']], ['Gravity Surge', ['gravitySurge']], ['all abilities', ['overdrive', 'gravitySurge', 'criticalFrenzy', 'mergeMadness']]];
  log('| chamber | seed | case | live earnings (120 s) | saved offline rate | ratio to no-ability | 4 h offline claim |\n|---|---|---|---|---|---|---|');
  const json: Record<string, number[]> = {};
  for (const ch of ['box', 'funnel', 'tower']) {
    for (const seed of [3, 11, 29]) {
      let base = 0;
      for (const [lab, ids] of CASES) {
        const clock: Clock = { t: T0 };
        const restore = installClock(clock, seed);
        const h = headlessGame(mk(ch), clock);
        h.step(30);
        for (const id of ids) h.game.activateAbility(id);
        h.step(90);
        const rate = representativeRate(h.game.state.rate);
        const live = h.game.state.run.cashEarned;
        const claim = rate * 4 * 3600 * 0.5;
        restore();
        if (!ids.length) base = rate;
        (json[`${ch}/${lab}`] ??= []).push(rate / base);
        log(`| ${ch} | ${seed} | ${lab} | ${formatMoney(live)} | ${formatMoney(rate)}/s | ×${(rate / base).toFixed(2)} | ${formatMoney(claim)} |`);
      }
    }
  }
  log('\n## Mean ratio of the saved rate to the no-ability machine\n');
  log('| case | The Box | Funnel | Tower |\n|---|---|---|---|');
  for (const [lab] of CASES) log(`| ${lab} | ${['box', 'funnel', 'tower'].map((ch) => '×' + (json[`${ch}/${lab}`].reduce((a, b) => a + b, 0) / json[`${ch}/${lab}`].length).toFixed(2)).join(' | ')} |`);
  log('\nNote: the remaining spread is physics noise between runs (different collisions once an ability changes the trajectory). Gravity Surge seconds (plus 3 s of settling) are excluded from the EMA entirely, so a Surge case is measured on fewer seconds.');
  void activeEffects; void baseIncomeRate;
  fin(json);
}
