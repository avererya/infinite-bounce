/**
 * v0.3.2 economy / progression simulations.  npx tsx scripts/v032-sim.ts --part fresh|access|prices|campaigns --only 0,4,8|campaign-merge|casual [--quick]
 * SIMULATED (perfect-reaction buyer on the measured per-chamber hit tables and the measured gravity factors, real game rules for prices,
 * merges, Core spending, Rebirth, offline). MATHEMATICAL tables are marked as such. Writes docs/v032-<part>.md.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { addCash } from '../src/core/actions';
import { CONFIG, PRESTIGE, tierDef } from '../src/core/config';
import { formatDuration, formatNumber } from '../src/core/format';
import { START_BALLS_CURVES, START_TIER_COSTS, startBallsCosts, startTierCosts } from '../src/core/skillconfig';
import { NODE_BY_ID } from '../src/core/skills';
import { freshState } from '../src/core/state';
import { startingLoadout } from '../src/core/prestige';
import { CASUAL_PROFILES, simulateCasual } from '../src/sim/casualsim';
import { PURCHASE_STRATEGIES, simulateCampaign, type Campaign, type PrestigePolicyId, type SkillPolicyId, type SpendMode } from '../src/sim/prestigesim';
import { STRATEGIES, incomeRate, simulate } from '../src/sim/simulator';

const arg = (k: string, d = '') => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const part = arg('part');
const quick = process.argv.includes('--quick');
const n = (v: number) => formatNumber(v);
const out: string[] = [];
const log = (l = '') => { out.push(l); console.log(l); };
const root = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const fin = () => writeFileSync(root(`../docs/v032-${part === 'campaign-merge' ? 'campaigns' : part}.md`), out.join('\n') + '\n');
const bal = PURCHASE_STRATEGIES[0];

// ------------------------------------------------------------------------------------------------------------------------------
if (part === 'fresh') {
  log('# v0.3.2 fresh-save progression (SIMULATED)\n');
  log(`Perfect-reaction buyer on the measured hit tables, The Box, new-game cash $${CONFIG.newGame.startingCash}, merge $25 × 1.45^n, Gravity and Double Hit available. Times are active play. First-Rebirth threshold $${n(PRESTIGE.threshold)} (unchanged).\n`);
  const fmt = (v?: number) => (v === undefined ? '—' : formatDuration(v));
  const keys: Array<[string, keyof ReturnType<typeof simulate>['milestones']]> = [
    ['first extra ball', 'firstBall'], ['first merge', 'firstMerge'], ['first extra pad', 'firstPad'], ['first regular upgrade', 'firstRegular'],
    ['first Gravity', 'firstGravity'], ['first Double Hit', 'firstDoubleHit'], ['10 balls', 'balls10'], ['20 balls', 'balls20'],
    ['first Tier 4', 'tier4'], ['first Tier 5', 'tier5'], ['first Tier 6', 'tier6'],
  ];
  const results = STRATEGIES.map((st) => ({ st, r: simulate(st, 4 * 3600) }));
  log('| milestone | ' + results.map((x) => x.st.id).join(' | ') + ' |\n|---|' + results.map(() => '---').join('|') + '|');
  for (const [label, k] of keys) log(`| ${label} | ${results.map((x) => fmt(x.r.milestones[k])).join(' | ')} |`);
  log(`| first Rebirth eligibility ($${n(PRESTIGE.threshold)} earned) | ${results.map((x) => fmt(x.r.samples.find((q) => q.earned >= PRESTIGE.threshold)?.t)).join(' | ')} |`);
  log('');
  log('## Cumulative run earnings and income at fixed times (balanced = a typical even-spend player)\n');
  log('| minute | ' + results.map((x) => `${x.st.id} earned / $/s`).join(' | ') + ' |\n|---|' + results.map(() => '---').join('|') + '|');
  for (const m of [5, 15, 30, 45, 60, 120]) {
    log(`| ${m} | ` + results.map((x) => { const q = x.r.samples.find((z) => z.t === m * 60)!; return `$${n(q.earned)} / $${n(q.income)}`; }).join(' | ') + ' |');
  }
  log('');
  const b = results.find((x) => x.st.id === 'balanced')!.r;
  log(`Balanced player at 120 min: ${JSON.stringify(b.final.upgrades)}, ${b.final.balls} balls, ${b.final.pads} pads, tiers ${JSON.stringify(b.final.tiers)}.`);
  // v0.3.1 comparison runs from the same strategies on the v0.3.1 economy are in docs/targets.md (first merge 4m37s / first Rebirth 44 min)
  fin();
}

// ------------------------------------------------------------------------------------------------------------------------------
if (part === 'prices') {
  log('# Starting Tier and Starting Balls: price candidates (v0.3.2)\n');
  log('MATHEMATICAL prices; affordability rows are SIMULATED (see below).\n');
  log('## Starting Tier ranks 13–20: 2× / 3× / 4× growth (ranks 1–12 are the unchanged v0.3.1 prices)\n');
  log('| rank | starting ball | price @2× | price @3× | price @4× (selected) | cumulative @2× | cumulative @3× | cumulative @4× |\n|---|---|---|---|---|---|---|---|');
  const t2 = startTierCosts(2), t3 = startTierCosts(3), t4 = startTierCosts(4);
  const cum = (a: number[], r: number) => a.slice(0, r).reduce((x, y) => x + y, 0);
  for (let r = 1; r <= 20; r++) log(`| ${r} | ${tierDef(r + 1).name} (T${r + 1}) | ${n(t2[r - 1])} | ${n(t3[r - 1])} | ${n(t4[r - 1])} | ${n(cum(t2, r))} | ${n(cum(t3, r))} | ${n(cum(t4, r))} |`);
  log('');
  log('## Starting Balls ranks 11–49: three candidate curves (ranks 1–10 are the unchanged v0.3.1 prices)\n');
  const curves = START_BALLS_CURVES.map((c) => ({ c, costs: startBallsCosts(c.id) }));
  log('| rank | balls | ' + curves.map((x) => `price: ${x.c.label}`).join(' | ') + ' |\n|---|---|' + curves.map(() => '---').join('|') + '|');
  for (let r = 1; r <= 49; r++) if (r <= 12 || r % 3 === 1 || r >= 45) log(`| ${r} | ${r + 1} | ${curves.map((x) => n(x.costs[r - 1])).join(' | ')} |`);
  log(`| cumulative to rank 49 | 50 | ${curves.map((x) => n(x.costs.reduce((a, b) => a + b, 0))).join(' | ')} |`);
  log(`| cumulative to rank 10 | 11 | ${curves.map((x) => n(x.costs.slice(0, 10).reduce((a, b) => a + b, 0))).join(' | ')} |`);
  log('');
  // affordability: extended-run campaign (the only strategy family that reaches these prices) with a focus policy
  const max = quick ? 40 : 120;
  log('## Affordability (SIMULATED campaigns)\n');
  log(`Campaign: balanced purchase strategy, aggressive Core spending on the focus node(s) first, Rebirth when Cores/min falls 8 % below the run best ("rate": the extended-run strategy), chamber choice "best", up to ${max} Rebirths. "Reached" = the Rebirth number and active time at which the rank was first bought. Bounded strategies (Rebirth at 2×–10× the minimum reward) are shown for comparison.\n`);
  log('| focus | prices | Rebirth policy | tier rank 5 | tier rank 12 | tier rank 13 | tier rank 16 | tier rank 20 | balls rank 10 | balls rank 31 | balls rank 49 |\n|---|---|---|---|---|---|---|---|---|---|---|');
  const reach = (c: Campaign, key: 'tierRank' | 'ballsRank', rank: number) => { const i = c.runs.findIndex((r) => r[key] >= rank); return i < 0 ? 'not reached' : `#${i + 1} @ ${formatDuration(c.runs[i].activeSeconds)}`; };
  const saved = START_TIER_COSTS.slice();
  const savedBalls = NODE_BY_ID.hs_balls.costs!.slice();
  for (const [focus, tg, bcurve, label] of [
    ['tier', 2, 'staged', 'tier ×2'], ['tier', 3, 'staged', 'tier ×3'], ['tier', 4, 'staged', 'tier ×4'],
    ['balls', 4, 'continue', 'balls: continue ×1.85'], ['balls', 4, 'steeper', 'balls: ×2.2'], ['balls', 4, 'staged', 'balls: staged'],
    ['combined', 4, 'staged', 'tier ×4 + balls staged'],
  ] as Array<[SkillPolicyId, number, string, string]>) {
    START_TIER_COSTS.splice(0, START_TIER_COSTS.length, ...startTierCosts(tg));
    NODE_BY_ID.hs_balls.costs!.splice(0, savedBalls.length, ...startBallsCosts(bcurve));
    for (const q of ['rate', 'x10', 'x5'] as PrestigePolicyId[]) {
      const c = simulateCampaign({ purchase: bal, skill: focus, prestige: q, spend: 'aggressive', hours: 1e6, maxPrestiges: q === 'rate' ? max : max * 3, chamber: 'best' });
      log(`| ${focus} | ${label} | ${q} | ${reach(c, 'tierRank', 5)} | ${reach(c, 'tierRank', 12)} | ${reach(c, 'tierRank', 13)} | ${reach(c, 'tierRank', 16)} | ${reach(c, 'tierRank', 20)} | ${reach(c, 'ballsRank', 10)} | ${reach(c, 'ballsRank', 31)} | ${reach(c, 'ballsRank', 49)} |`);
    }
  }
  START_TIER_COSTS.splice(0, START_TIER_COSTS.length, ...saved);
  NODE_BY_ID.hs_balls.costs!.splice(0, savedBalls.length, ...savedBalls);
  fin();
}

// ------------------------------------------------------------------------------------------------------------------------------
if (part === 'access') {
  log('# Advanced ball-tier accessibility (v0.3.2)\n');
  log('Starting balls alone (no further purchases): n balls at Starting Tier s merge pairwise; the highest reachable tier is s + ⌊log2 n⌋, reached with 2^k − 1 merges (k = ⌊log2 n⌋). **MATHEMATICAL** for tier, merge counts and costs; time rows are **SIMULATED**.\n');
  const sTiers = [5, 10, 13, 15, 18, 20, 21], counts = [5, 10, 20, 32, 50];
  const mcost = (m: number, disc = 0) => { let t = 0; for (let i = 0; i < m; i++) t += Math.max(1, Math.ceil(25 * Math.pow(1.45, i) * (1 - disc))); return t; };
  const tc = (rank: number) => START_TIER_COSTS.slice(0, rank).reduce((a, b) => a + b, 0);
  const bc = (rank: number) => NODE_BY_ID.hs_balls.costs!.slice(0, rank).reduce((a, b) => a + b, 0);
  log('| Starting Tier | balls | highest tier | merges | merge cost (no discount) | merge cost (50 % discount) | balls left | permanent Cores (Tier + Balls) |\n|---|---|---|---|---|---|---|---|');
  for (const s of sTiers) for (const c of counts) {
    const k = Math.floor(Math.log2(c)); const top = Math.min(25, s + k); const m = Math.pow(2, k) - 1;
    log(`| T${s} ${tierDef(s).name} (rank ${s - 1}) | ${c} | T${top} | ${m} | $${n(mcost(m))} | $${n(mcost(m, 0.5))} | ${c - m} | ${n(tc(s - 1))} + ${n(bc(c - 1))} = ${n(tc(s - 1) + bc(c - 1))} |`);
  }
  log('');
  log('Merging the starting balls all the way (n = 2^k balls → one ball of tier s + k) needs 2^k − 1 merges; the n-th merge costs ⌈25 × 1.45^(n−1)⌉:\n');
  log('| merges | cumulative merge cost | with 50 % Merge Discount |\n|---|---|---|');
  for (const m of [1, 3, 7, 15, 31, 49]) log(`| ${m} | $${n(mcost(m))} | $${n(mcost(m, 0.5))} |`);
  log('');
  log('## Cheapest permanent investment that reaches a target tier from the starting balls alone (MATHEMATICAL)\n');
  log('Minimise (Starting Tier cost + Starting Balls cost) over rank pairs with start tier s = rank + 1 and balls n = 1 + ballsRank ≤ 50 such that s + ⌊log2 n⌋ ≥ target.\n');
  log('| target tier | best Starting Tier rank | best Starting Balls rank | balls at start | start tier | merges needed | merge bill | permanent Cores | tier-only alternative (no extra balls beyond 2^k) |\n|---|---|---|---|---|---|---|---|---|');
  for (const T of [10, 15, 20, 25]) {
    let best: { r: number; b: number; cost: number } | null = null;
    for (let r = 0; r <= 20; r++) for (let b = 0; b <= 49; b++) {
      const s = r + 1, cnt = b + 1; if (s + Math.floor(Math.log2(cnt)) < T) continue;
      const cost = tc(r) + bc(b);
      if (!best || cost < best.cost) best = { r, b, cost };
    }
    if (!best) { log(`| T${T} | impossible | | | | | | | |`); continue; }
    const need = T - (best.r + 1), m = Math.pow(2, need) - 1;
    log(`| T${T} ${tierDef(T).name} | ${best.r} | ${best.b} | ${best.b + 1} | T${best.r + 1} | ${m} | $${n(mcost(m))} | ${n(best.cost)} | rank ${T - 1} alone: ${n(tc(T - 1))} Cores |`);
  }
  log('');
  log('## Time to afford the merges (SIMULATED)\n');
  log('Starting machine = the real Rebirth loadout for the given permanent ranks (Starting Pads 5, Starting Pad Level 3, Starting Cash 10, free upgrades 5 are assumed bought; The Box), purchase strategy "merge-first" (always merge when affordable, else buy balls/pads/upgrades by priority). Passive Core bonus = 1 + 1 % × available Cores; shown for 0 and 1,000 available Cores. Time = active play until the target tier exists.\n');
  const ranksBase = { hs_cash: 10, hs_balls: 0, hs_pads: 5, hs_tier: 0, hs_padlvl: 3, hs_free: 5 } as Record<string, number>;
  const mergeFirst = STRATEGIES.find((x) => x.id === 'merge')!;
  const timeTo = (tierRank: number, ballRank: number, cores: number, limit = 12 * 3600) => {
    const s = freshState(0);
    s.meta.prestiges = 5; s.meta.skillRanks = { ...ranksBase, hs_tier: tierRank, hs_balls: ballRank }; s.meta.cores = cores; s.meta.lifetimeCoresEarned = cores;
    const lo = startingLoadout(s);
    s.cash = lo.cash; s.balls = Array.from({ length: lo.ballCount }, (_, i) => ({ id: i + 1, tier: lo.ballTier })); s.nextBallId = lo.ballCount + 1;
    s.padLevels = new Array(lo.padCount).fill(lo.padLevel); for (const k of Object.keys(s.upgrades) as Array<keyof typeof s.upgrades>) s.upgrades[k] = lo.freeUpgradeLevel;
    const k = Math.floor(Math.log2(lo.ballCount)); const target = Math.min(25, lo.ballTier + k);
    mergeFirst.reset?.();
    let t = 0;
    while (t < limit) {
      addCash(s, incomeRate(s)); t++;
      for (let g = 0; g < 400 && mergeFirst.step(s); g++) { /* spend */ }
      if (s.balls.some((b) => b.tier >= target)) return { t, target, merges: s.runMergeCount };
    }
    return { t: Infinity, target, merges: s.runMergeCount };
  };
  log('| Starting Tier rank | Starting Balls rank | balls | target tier | time @0 Cores | time @1,000 Cores | merges done |\n|---|---|---|---|---|---|---|');
  for (const [tr, br] of [[0, 31], [2, 31], [4, 4], [4, 15], [4, 31], [4, 49], [9, 15], [9, 31], [9, 49], [12, 31], [14, 31], [17, 31], [19, 31], [19, 49], [20, 49]] as Array<[number, number]>) {
    const a = timeTo(tr, br, 0), b = timeTo(tr, br, 1000);
    log(`| ${tr} (T${tr + 1}) | ${br} | ${br + 1} | T${a.target} | ${Number.isFinite(a.t) ? formatDuration(a.t) : '> 12 h'} (${a.t}s) | ${Number.isFinite(b.t) ? formatDuration(b.t) : '> 12 h'} (${b.t}s) | ${a.merges} |`);
  }
  log('');
  log('## One ball of tier T from purchased tier-1 balls (reference, v0.3.1 §8 unchanged)\n');
  log('Needs 2^(T−1) source balls and 2^(T−1) − 1 merges: T10 = 512 balls / 511 merges, T15 = 16,384 / 16,383, T20 = 524,288, T25 = 16,777,216. That is why starting balls are the intended route.');
  fin();
}

// ------------------------------------------------------------------------------------------------------------------------------
if (part === 'campaigns' || part === 'campaign-merge') {
  const MAX = Number(arg('max', quick ? '100' : '1000'));
  const CAP_HOURS = Number(arg('hours', '3000'));
  const marks = [1, 10, 25, 50, 100, 250, 500, 1000];
  const S: Array<[string, SkillPolicyId, PrestigePolicyId, SpendMode]> = [
    ['immediate Rebirth, balanced spending', 'balanced', 'immediate', 'balanced'],
    ['2× minimum reward, balanced spending', 'balanced', 'x2', 'balanced'],
    ['5× minimum reward, balanced spending', 'balanced', 'x5', 'balanced'],
    ['10× minimum reward, balanced spending', 'balanced', 'x10', 'balanced'],
    ['5× minimum reward, aggressive spending', 'balanced', 'x5', 'aggressive'],
    ['5× minimum reward, Core hoarding (never spend)', 'balanced', 'x5', 'hoard'],
    ['extended-run ("rate"), balanced spending', 'balanced', 'rate', 'balanced'],
    ['extended-run ("rate"), aggressive spending', 'balanced', 'rate', 'aggressive'],
    ['extended-run ("rate"), Core hoarding', 'balanced', 'rate', 'hoard'],
    ['Starting Tier-focused, 5×, aggressive', 'tier', 'x5', 'aggressive'],
    ['Starting Balls-focused, 5×, aggressive', 'balls', 'x5', 'aggressive'],
    ['Tier + Balls combined, 5×, aggressive', 'combined', 'x5', 'aggressive'],
    ['Tier + Balls combined, extended-run, aggressive', 'combined', 'rate', 'aggressive'],
  ];
  const tableOf = (label: string, c: Campaign): string => {
    const L: string[] = [`### ${label}\n`];
    L.push('| Rebirth | chamber | run time | active time total | Cores awarded | lifetime Cores | available | passive × | ranks | tier rank | balls rank | top ball | $/s at end |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|');
    let cum = 0;
    const row = (i: number, r: Campaign['runs'][number], tag = '') => `| #${i}${tag} | ${r.chamber} | ${formatDuration(r.durationSeconds)} | ${formatDuration(cum)} | ${n(r.cores)} | ${n(r.lifetimeCores)} | ${n(r.available)} | ×${n(r.lifetimeBonus)} | ${r.ranks} | ${r.tierRank} | ${r.ballsRank} | T${r.highestTier} | $${n(r.incomeAtEnd)}/s |`;
    c.runs.forEach((r, i) => { cum += r.durationSeconds; if (marks.includes(i + 1)) L.push(row(i + 1, r)); });
    if (c.runs.length && !marks.includes(c.runs.length)) L.push(row(c.runs.length, c.runs[c.runs.length - 1], ' (last)'));
    return L.join('\n') + '\n';
  };
  if (part === 'campaigns') {
    const only = arg('only', '').split(',').filter(Boolean).map(Number);
    const summaryAt = Math.min(100, MAX);
    const frag: Array<{ i: number; summary: string; table: string }> = [];
    for (const i of only) {
      const [label, sk, q, sp] = S[i];
      const t0 = Date.now();
      const c = simulateCampaign({ purchase: bal, skill: sk, prestige: q, spend: sp, hours: CAP_HOURS, maxPrestiges: MAX, chamber: 'best' });
      const r = c.runs[Math.min(summaryAt, c.runs.length) - 1];
      const act = c.runs.slice(0, summaryAt).reduce((a, x) => a + x.durationSeconds, 0);
      const total = c.runs.reduce((a, x) => a + x.durationSeconds, 0);
      frag.push({ i, summary: `| ${label} | ${c.runs.length}${c.runs.length < MAX ? ' (time cap)' : ''} | ${formatDuration(act)} | ${formatDuration(total)} | ${n(r.lifetimeCores)} | ${n(r.available)} | ${r.tierRank} | ${r.ballsRank} | T${r.highestTier} |`, table: tableOf(label, c) });
      console.error(`${label}: ${c.runs.length} Rebirths, ${Date.now() - t0} ms`);
    }
    writeFileSync(root(`../docs/.camp-${only.join('_')}.json`), JSON.stringify(frag));
    process.exit(0);
  } else {
    const { readdirSync, readFileSync } = await import('node:fs');
    const dir = root('../docs/');
    const frags = readdirSync(dir).filter((f) => f.startsWith('.camp-')).flatMap((f) => JSON.parse(readFileSync(dir + f, 'utf8'))).sort((a: any, b: any) => a.i - b.i);
    log('# v0.3.2 multi-Rebirth campaigns (SIMULATED)\n');
    log(`Perfect-reaction continuously-active buyer ("balanced" purchase strategy) on the measured per-chamber hit tables with measured Gravity factors; chamber choice "best" at each Rebirth; no offline time. Passive Core bonus 1 + 1 % × available Cores, no caps, no diminishing returns. Up to ${MAX} Rebirths or ${CAP_HOURS} simulated active hours, whichever comes first ("time cap" marks campaigns that stopped on the clock). **Not player data.** Numbers beyond 1e15 Cores are real results of the uncapped formulas, not errors (numeric findings in the report).\n`);
    log('## Summary: strategies compared at Rebirth #100\n');
    log('| strategy | Rebirths done | active time to #100 | active time total | lifetime Cores @#100 | available @#100 | tier rank | balls rank | top ball |\n|---|---|---|---|---|---|---|---|---|');
    for (const f of frags) log(f.summary);
    log('');
    log('## Milestone tables\n');
    for (const f of frags) log(f.table);
    fin();
  }
}

// ------------------------------------------------------------------------------------------------------------------------------
if (part === 'casual') {
  const days = quick ? 90 : 365;
  log('# v0.3.2 casual play (SIMULATED)\n');
  log(`Offline rules are the real ones (saved EMA rate, cap 4 h + Offline Duration, efficiency 50 % + Offline Efficiency, Idle Mastery). Balanced buyer, balanced skills, Rebirth at 5× the minimum reward, balanced Core spending, chamber "best". Snapshots at day 30, 90${days >= 365 ? ' and 365' : ''}.\n`);
  log('| profile | day | Rebirths | lifetime Cores | available | ranks | Starting Tier rank | Starting Balls rank | avg run | offline share of cash |\n|---|---|---|---|---|---|---|---|---|---|');
  for (const p of CASUAL_PROFILES) {
    const r = simulateCasual({ ...p, prestige: 'x5', spend: 'balanced' }, days);
    for (const sn of r.snaps) if ([30, 90, 365].includes(sn.day)) log(`| ${p.label} | ${sn.day} | ${sn.prestiges} | ${n(sn.lifetimeCores)} | ${n(sn.available)} | ${sn.ranks} | ${sn.tierRank} | ${sn.ballsRank} | ${sn.avgRunMinutes.toFixed(0)} min | ${(sn.offlineShare * 100).toFixed(0)} % |`);
    console.error(p.id, 'done');
  }
  fin();
}
