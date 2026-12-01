/**
 * v0.3.3 tier-based merge pricing: benchmarks and simulations.
 *   npx tsx scripts/v033-sim.ts --part prices|playtest|grid|fresh|extended|inventories|campaigns
 * Writes docs/v033-<part>.md. Labels: MATHEMATICAL (closed form), SIMULATED (perfect-reaction buyer on the measured hit tables;
 * real game rules for prices, merges, Rebirth, Cores). Nothing here is player data.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { addCash, mergeBest, mergeablePairs, planMerge } from '../src/core/actions';
import { CONFIG, PRESTIGE, tierDef, tierValue } from '../src/core/config';
import { ballCost, legacyMergeCost, mergeBasePrice, mergeCost, priceBall, priceMerge } from '../src/core/economy';
import { formatDuration, formatMoney, formatNumber } from '../src/core/format';
import { performPrestige, startingLoadout } from '../src/core/prestige';
import { skillEffects } from '../src/core/skills';
import { cloneState, freshState, newState, type GameState } from '../src/core/state';
import { BASE_CURVES, growthLabel, makeStages, useStages, type Curve, type Growth } from '../src/sim/mergecurves';
import { PURCHASE_STRATEGIES, simulateCampaign, type PrestigePolicyId, type SkillPolicyId } from '../src/sim/prestigesim';
import { STRATEGIES, incomeRate, mergeSpendByTier, simulate, type Strategy } from '../src/sim/simulator';

const arg = (k: string, d = '') => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const part = arg('part');
const out: string[] = [];
const log = (l = '') => { out.push(l); console.log(l); };
const root = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const fin = () => writeFileSync(root(`../docs/v033-${part}${part === 'campaigns' ? '-' + arg('which', 'selected') : ''}.md`), out.join('\n') + '\n');
const $ = (v: number) => (Number.isFinite(v) ? formatMoney(v) : '∞');
const n = (v: number) => formatNumber(v);
const dur = (v?: number) => (v === undefined || !Number.isFinite(v) ? '—' : formatDuration(v));
const MAX = CONFIG.tiers.maxTier;
const GROWTHS: Growth[] = [1.05, 1.10, 1.15, 1.20, 1.25];
const SELECTED = { curve: BASE_CURVES.find((c) => c.id === 'S14-10-6')!, growth: [1.10, 1.10, 1.05] as Growth };
const selectedLabel = `${SELECTED.curve.id} @ ${growthLabel(SELECTED.growth)}`;
const strat = (id: string): Strategy => STRATEGIES.find((x) => x.id === id)!;
const name = (t: number) => tierDef(t).name;

/** total and max price of `count` successive merges of tier t starting at counter k0, with discount multiplier d (MATHEMATICAL) */
function series(t: number, k0: number, count: number, d = 1): { total: number; max: number } {
  let total = 0, max = 0;
  for (let k = k0; k < k0 + count; k++) { const p = Math.max(1, mergeCost(t, k, d)); total += p; max = Math.max(max, p); }
  return { total, max };
}

/** merges per tier needed to fold `count` balls of `tier` all the way up (pairwise, highest pair first) */
function foldPlan(tier: number, count: number): { top: number; merges: number[]; left: Record<number, number> } {
  const inv = new Map<number, number>([[tier, count]]);
  const merges = new Array(MAX).fill(0);
  for (let t = tier; t < MAX; t++) {
    const c = inv.get(t) ?? 0;
    const m = Math.floor(c / 2);
    if (!m) continue;
    merges[t] += m; inv.set(t, c - 2 * m); inv.set(t + 1, (inv.get(t + 1) ?? 0) + m);
  }
  const left: Record<number, number> = {};
  let top = tier;
  for (const [t, c] of inv) if (c > 0) { left[t] = c; top = Math.max(top, t); }
  return { top, merges, left };
}
function foldCost(tier: number, count: number, d = 1): { total: number; max: number; merges: number; top: number } {
  const f = foldPlan(tier, count);
  let total = 0, max = 0, m = 0;
  f.merges.forEach((c, t) => { if (c) { const x = series(t, 0, c, d); total += x.total; max = Math.max(max, x.max); m += c; } });
  return { total, max, merges: m, top: f.top };
}

// ===============================================================================================================================
if (part === 'prices') {
  log('# v0.3.3 merge price tables (MATHEMATICAL)\n');
  log('Price of merging two balls of SOURCE tier t = ceil(basePrice(t) × countGrowth(t)^k × (1 − Merge Discount)), k = successful merges of tier t this run. Base prices are before discounts and k = 0.\n');
  log('## Base price of the first merge, every candidate curve\n');
  log('| source tier → result | ' + BASE_CURVES.map((c) => c.id).join(' | ') + ' | ball value of the source tier |');
  log('|---|' + BASE_CURVES.map(() => '---').join('|') + '|---|');
  const tables = BASE_CURVES.map((c) => { const r = useStages(makeStages(c, 1.1)); const t = Array.from({ length: MAX - 1 }, (_, i) => mergeBasePrice(i + 1)); r(); return t; });
  for (let t = 1; t < MAX; t++) log(`| T${t} ${name(t)} → ${name(t + 1)} | ${tables.map((x) => $(x[t - 1])).join(' | ')} | ${$(tierValue(t))} |`);
  log('');
  log('## Repeated merges of ONE tier: price of the k-th merge and cumulative bill (base $25, i.e. Standard)\n');
  log('| k-th Standard merge | ' + GROWTHS.map((g) => growthLabel(g)).join(' | ') + ' | old global 45 % (k-th merge of any tier) |');
  log('|---|' + GROWTHS.map(() => '---').join('|') + '|---|');
  for (const k of [1, 5, 10, 20, 30, 50, 75, 100, 150, 200]) {
    log(`| ${k} | ${GROWTHS.map((g) => `${$(Math.ceil(25 * (g as number) ** (k - 1)))} (Σ ${$(25 * ((g as number) ** k - 1) / ((g as number) - 1))})`).join(' | ')} | ${$(legacyMergeCost(k - 1))} |`);
  }
  log('');
  log('For scale: a Standard merge consumes two purchased balls. Ball k costs ceil(10 × 1.25^k), so the PAIR of balls behind Standard merge k (after ~2k purchases) costs about 10 × 1.25^(2k) × 2.25. Ratio merge price / ball-pair price for the k-th Standard merge:\n');
  log('| k | ' + GROWTHS.map((g) => growthLabel(g)).join(' | ') + ' |');
  log('|---|' + GROWTHS.map(() => '---').join('|') + '|');
  for (const k of [1, 10, 25, 50, 75, 100]) {
    log(`| ${k} | ${GROWTHS.map((g) => { const m = 25 * (g as number) ** (k - 1); const b = ballCost(2 * k - 2) + ballCost(2 * k - 1); return (m / b).toExponential(1); }).join(' | ')} |`);
  }
  log('');
  log('## Infinity path: 32 Cosmic (T20) → 1 Infinity (T25), 31 merges (16 + 8 + 4 + 2 + 1), no discount\n');
  log('| curve | ' + GROWTHS.map((g) => growthLabel(g)).join(' | ') + ' |');
  log('|---|' + GROWTHS.map(() => '---').join('|') + '|');
  for (const c of BASE_CURVES) {
    log(`| ${c.id} | ${GROWTHS.map((g) => { const r = useStages(makeStages(c, g)); const f = foldCost(20, 32); r(); return `${$(f.total)} (max ${$(f.max)})`; }).join(' | ')} |`);
  }
  log(`| v0.3.2 global (31 merges from a fresh counter) | ${$(Array.from({ length: 31 }, (_, k) => legacyMergeCost(k)).reduce((a, b) => a + b, 0))} | | | | |`);
  log('');
  log(`## Selected configuration: ${selectedLabel}\n`);
  const r = useStages(makeStages(SELECTED.curve, SELECTED.growth));
  log('| source tier | result | base price | growth per merge | 5th merge | 10th merge | 20th merge | with max Merge Discount (−50 %) |');
  log('|---|---|---|---|---|---|---|');
  for (let t = 1; t < MAX; t++) {
    const g = CONFIG.merge.stages.filter((x) => t >= x.fromTier).pop()!.countGrowth;
    log(`| T${t} ${name(t)} | T${t + 1} ${name(t + 1)} | ${$(mergeCost(t))} | ${Math.round((g - 1) * 100)} % | ${$(mergeCost(t, 4))} | ${$(mergeCost(t, 9))} | ${$(mergeCost(t, 19))} | ${$(mergeCost(t, 0, 0.5))} |`);
  }
  r();
  fin();
}

// ===============================================================================================================================
/** the reported playtest machine (The Funnel, 23 balls, 7 pads, T6, $171.48K/s), reconstructed; see the report for assumptions */
function playtestState(perTierCounters: boolean): GameState {
  const s = newState(0);
  s.chamber = 'funnel';
  s.meta.prestiges = 1; s.meta.skillRanks = { hs_cash: 1 };
  s.cash = 2.22e6; s.run.cashEarned = 50.18e6; s.lifetime.cashEarned = 50.18e6;
  s.ballsPurchased = 57; // next ball ceil(10 × 1.25^57) = $3.34M (MATHEMATICAL match with the report)
  const tiers = [...new Array(20).fill(1), 2, 3, 6];
  s.balls = tiers.map((t, i) => ({ id: i + 1, tier: t })); s.nextBallId = tiers.length + 1;
  s.padLevels = [3, 3, 2, 2, 2, 2, 2];
  s.upgrades = { ballValue: 6, padEfficiency: 5, gravity: 4, doubleHit: 8, critChance: 6, critMultiplier: 5 };
  s.run.merges = 35; s.lifetime.merges = 35;
  if (perTierCounters) s.tierMergeCounts.splice(0, 5, 19, 9, 4, 2, 1); // the 35 merges that built this inventory, by source tier
  // calibrate the remaining multiplier with available Cores so the model income is exactly $171.48K/s
  const base = incomeRate(s);
  s.meta.cores = Math.max(0, Math.round((171_480 / base - 1) / PRESTIGE.incomeBonusPerCore));
  s.meta.lifetimeCoresEarned = s.meta.cores + 1;
  return s;
}

if (part === 'playtest') {
  useStages(makeStages(SELECTED.curve, SELECTED.growth));
  log('# Reproducing the reported progression problem (v0.3.2 global vs v0.3.3 tier pricing)\n');
  const s0 = playtestState(true);
  log(`Reconstructed machine: The Funnel, cash ${$(s0.cash)}, run earnings ${$(s0.run.cashEarned)}, ${s0.balls.length}/50 balls (20 Standard, 1 Copper, 1 Gold, 1 Amethyst), 7 pads (levels ${s0.padLevels.join('/')}), next ball ${$(priceBall(s0))}, income ${$(incomeRate(s0))}/s (model, calibrated with ${n(s0.meta.cores)} available Cores). The 35 run merges are the unique merge history of this inventory from 58 Standard balls (1 start + 57 bought): Standard 19, Copper 9, Gold 4, Emerald 2, Sapphire 1. Old next merge = 25 × 1.45^35 = ${$(legacyMergeCost(35))} (report: $11.11M). **Reconstruction = ASSUMPTION** for tier mix, pad levels and upgrades; cash, income, ball price and merge count match the report.\n`);
  log('## Next-merge prices (MATHEMATICAL)\n');
  log('| merge | v0.3.2 global | v0.3.3, counters as if the run had been played on v0.3.3 | v0.3.3 right after the save migration (counters 0) |');
  log('|---|---|---|---|');
  const fresh = playtestState(false);
  for (const t of [1, 2, 3, 4, 5, 6]) log(`| ${name(t)} + ${name(t)} → ${name(t + 1)} | ${$(legacyMergeCost(35))} | ${$(priceMerge(s0, t))} | ${$(priceMerge(fresh, t))} |`);
  log('');
  log(`v0.3.3 Merge button on this machine: ${JSON.stringify(planMerge(s0))} (two Standard balls; the Amethyst pair is not present). With a second Amethyst ball it would still offer the highest AFFORDABLE pair.\n`);

  // consolidation: merge-only player, no other purchases, until no pair below the top tier remains
  const consolidate = (s: GameState, legacy: boolean) => {
    const st = cloneState(s);
    const startBalls = st.balls.length, startIncome = incomeRate(st);
    let t = 0, spent = 0, merges = 0, k = 35;
    const pairOf = () => mergeablePairs(st).filter((p) => p.tier < 6);
    while (t < 48 * 3600 && pairOf().length) {
      const p = pairOf()[pairOf().length - 1];
      const price = legacy ? legacyMergeCost(k) : priceMerge(st, p.tier);
      if (st.cash >= price) {
        if (legacy) { // the v0.3.2 rule, executed by hand: same transaction, global price
          st.cash -= price; const i = st.balls.findIndex((b) => b.tier === p.tier); st.balls.splice(i, 1); const j = st.balls.findIndex((b) => b.tier === p.tier); st.balls.splice(j, 1); st.balls.push({ id: st.nextBallId++, tier: p.tier + 1 }); k++;
        } else if (!mergeBest(st)) break;
        spent += price; merges++; continue;
      }
      addCash(st, incomeRate(st)); t++;
    }
    const tiers: Record<number, number> = {}; for (const b of st.balls) tiers[b.tier] = (tiers[b.tier] ?? 0) + 1;
    return { t, spent, merges, tiers, balls: st.balls.length, freed: startBalls - st.balls.length, income: incomeRate(st), startIncome, done: pairOf().length === 0, st };
  };
  log('## Consolidating every pair below Amethyst (merge-only, no other purchases; SIMULATED, 1 s steps, income accrues while waiting)\n');
  log('| pricing | merges | total merge cost | time | result inventory | balls (capacity freed) | income before → after |');
  log('|---|---|---|---|---|---|---|');
  const rows: Array<[string, GameState, boolean]> = [['v0.3.2 global (merge #36 onward)', s0, true], ['v0.3.3 (as if played on v0.3.3)', s0, false], ['v0.3.3 (just migrated, counters 0)', fresh, false]];
  const results: Record<string, ReturnType<typeof consolidate>> = {};
  for (const [label, st, legacy] of rows) {
    const r = consolidate(st, legacy);
    results[label] = r;
    log(`| ${label} | ${r.merges} | ${$(r.spent)} | ${r.done ? dur(r.t) : `> ${dur(r.t)} (not finished)`} | ${Object.entries(r.tiers).map(([t, c]) => `${c}×T${t}`).join(', ')} | ${r.balls} (${r.freed}) | ${$(r.startIncome)}/s → ${$(r.income)}/s |`);
  }
  log('');
  // buying more Standard balls after consolidation
  log('## Is buying more Standard balls useful? (MATHEMATICAL on the model)\n');
  {
    const st = cloneState(s0); const base = incomeRate(st);
    st.balls.push({ id: 9001, tier: 1 });
    log(`One more Standard ball on its own changes model income by ${((incomeRate(st) / base - 1) * 100).toFixed(2)} % (its $1/hit is outweighed by slightly more crowding), so a Standard ball is only worth something as merge material.`);
  }
  {
    // the next 32 purchased balls folded into one more Amethyst ball: 31 merges (16 Standard, 8 Copper, 4 Gold, 2 Emerald, 1 Sapphire)
    let balls = 0; for (let k = 57; k < 57 + 32; k++) balls += ballCost(k);
    let oldM = 0; for (let k = 35; k < 35 + 31; k++) oldM += legacyMergeCost(k);
    let newM = 0; [16, 8, 4, 2, 1].forEach((c, i) => { newM += series(i + 1, s0.tierMergeCounts[i], c).total; });
    const gain = (() => { const st = cloneState(s0); const b0 = incomeRate(st); st.balls.push({ id: 9002, tier: 6 }); return incomeRate(st) - b0; })();
    log(`Turning the next 32 purchased Standard balls into one more Amethyst ball (31 merges): balls ${$(balls)}; merges ${$(oldM)} on v0.3.2 vs ${$(newM)} on v0.3.3. The extra Amethyst adds ${$(gain)}/s. On v0.3.2 the merges cost ${(oldM / balls).toFixed(0)}× the balls; on v0.3.3 they cost ${(newM / balls * 100).toFixed(4)} % of the balls, so the ball price, not the merge price, decides how many Standard balls to buy.\n`);
  }
  // continue the run 60 min with each strategy from the reconstructed machine (v0.3.3 rules)
  log('## The next 60 minutes from this machine (SIMULATED, v0.3.3 rules, counters as if played on v0.3.3)\n');
  log('| strategy | earned in 60 min | income at 60 min | balls | top tier | merges by source tier (T1…T7) | merge spend |');
  log('|---|---|---|---|---|---|---|');
  for (const id of ['balanced', 'merge', 'balls', 'pads', 'padlevels', 'roi']) {
    const st = cloneState(s0); const e0 = st.run.cashEarned; const m0 = [...st.tierMergeCounts];
    const r = simulate(strat(id), 3600, 1, st);
    const spend = Object.values(mergeSpendByTier(st)).reduce((a, b) => a + b, 0) - Object.values(mergeSpendByTier({ ...st, tierMergeCounts: m0 } as GameState)).reduce((a, b) => a + b, 0);
    log(`| ${id} | ${$(r.final.earned - e0)} | ${$(r.final.income)}/s | ${r.final.balls} | T${r.final.highestTier} | ${st.tierMergeCounts.slice(0, 7).map((x, i) => x - m0[i]).join(' / ')} | ${$(spend)} |`);
  }
  log('');
  fin();
}

// ===============================================================================================================================
if (part === 'grid') {
  log('# Pricing grid: fresh save, The Box, 2 h (SIMULATED)\n');
  log('Every candidate curve × uniform within-tier growth, plus tier-banded growth. Balanced = even-spend buyer, merge = merge-first buyer, balls = ball-priority buyer. "5M" = first Rebirth eligibility ($5M run earnings). v0.3.2 balanced reference (docs/v032-fresh.md): 5M at 33 min, $99.94M at 60 min, $1.35B at 120 min, T6 at 49m49s.\n');
  const growths: Growth[] = [...GROWTHS, [1.10, 1.10, 1.05], [1.05, 1.05, 1.05], [1.15, 1.10, 1.05]];
  log('| curve | growth | T6 merge | balanced: 5M / $60m / $120m / top / T6 at | merge-first: 5M / $120m / top | balls-first: 5M / $120m / top | Standard merges (balanced) |');
  log('|---|---|---|---|---|---|---|');
  for (const c of BASE_CURVES) for (const g of growths) {
    if (typeof g !== 'number' && c.id !== 'S14-10-6' && c.id !== 'U14') continue;
    const r0 = useStages(makeStages(c, g));
    const res = ['balanced', 'merge', 'balls'].map((id) => simulate(strat(id), 7200));
    const at = (r: (typeof res)[0], m: number) => r.samples.find((q) => q.t === m * 60)!.earned;
    const t5 = (r: (typeof res)[0]) => dur(r.samples.find((q) => q.earned >= 5e6)?.t);
    const [b, m, bl] = res;
    log(`| ${c.id} | ${growthLabel(g)} | ${$(mergeCost(6))} | ${t5(b)} / ${$(at(b, 60))} / ${$(b.final.earned)} / T${b.final.highestTier} / ${dur(b.milestones.tier6)} | ${t5(m)} / ${$(m.final.earned)} / T${m.final.highestTier} | ${t5(bl)} / ${$(bl.final.earned)} / T${bl.final.highestTier} | ${b.final.mergesByTier[0]} |`);
    r0();
  }
  fin();
}

// ===============================================================================================================================
if (part === 'fresh') {
  useStages(makeStages(SELECTED.curve, SELECTED.growth));
  log(`# Fresh-save progression, v0.3.3 selected pricing (${selectedLabel}) (SIMULATED)\n`);
  log('Perfect-reaction buyer, new-game cash $10, measured hit tables per chamber. Times are active play. v0.3.2 columns come from the same simulator run on the v0.3.2 code (git main, see the report).\n');
  const keys: Array<[string, keyof ReturnType<typeof simulate>['milestones']]> = [
    ['first additional ball', 'firstBall'], ['first Standard merge', 'mergeT1'], ['first Copper merge', 'mergeT2'], ['first Gold merge', 'mergeT3'],
    ['first additional pad', 'firstPad'], ['first regular upgrade', 'firstRegular'], ['10 balls', 'balls10'], ['20 balls', 'balls20'],
    ['first Tier 4', 'tier4'], ['first Tier 5', 'tier5'], ['first Tier 6', 'tier6'], ['first Tier 7', 'tier7'],
  ];
  for (const chamber of ['box', 'funnel', 'tower']) {
    log(`## ${chamber}\n`);
    const results = STRATEGIES.map((st) => { const s = freshState(0); s.chamber = chamber; return { st, r: simulate(st, 2 * 3600, 1, s) }; });
    log('| milestone | ' + results.map((x) => x.st.id).join(' | ') + ' |\n|---|' + results.map(() => '---').join('|') + '|');
    for (const [label, k] of keys) log(`| ${label} | ${results.map((x) => dur(x.r.milestones[k])).join(' | ')} |`);
    log(`| first Rebirth eligibility ($5M) | ${results.map((x) => dur(x.r.samples.find((q) => q.earned >= PRESTIGE.threshold)?.t)).join(' | ')} |`);
    for (const m of [5, 15, 30, 45, 60, 120]) log(`| earned at ${m} min | ${results.map((x) => $(x.r.samples.find((z) => z.t === m * 60)!.earned)).join(' | ')} |`);
    log(`| merges by source tier at 120 min (T1/T2/T3/T4/T5/T6/T7) | ${results.map((x) => x.r.final.mergesByTier.slice(0, 7).join('/')).join(' | ')} |`);
    log(`| total merges | ${results.map((x) => x.r.final.mergesByTier.reduce((a, b) => a + b, 0)).join(' | ')} |`);
    log(`| merge spend at 120 min | ${results.map((x) => $(Object.values(x.r.final.mergeSpend).reduce((a, b) => a + b, 0))).join(' | ')} |`);
    log(`| balls / top tier at 120 min | ${results.map((x) => `${x.r.final.balls} / T${x.r.final.highestTier}`).join(' | ')} |`);
    log('');
  }
  fin();
}

// ===============================================================================================================================
if (part === 'extended') {
  log('# Extended single runs: hundreds of merges (SIMULATED)\n');
  log('One run without Rebirth, The Box, fresh save, 8 hours of active play. Shows how far the per-tier counters climb and what the NEXT merge of each low tier costs at the end, next to the price of the next ball and the income.\n');
  const cfgs: Array<[Curve, Growth]> = [[SELECTED.curve, SELECTED.growth], [SELECTED.curve, 1.25], [BASE_CURVES.find((c) => c.id === 'U14')!, 1.15]];
  log('| config | strategy | merges T1/T2/T3/T4/T5/T6/T7/T8 | next Standard / Copper / Gold merge | next ball | income | Standard merge price ÷ income |');
  log('|---|---|---|---|---|---|---|');
  for (const [c, g] of cfgs) {
    const r0 = useStages(makeStages(c, g));
    for (const id of ['balanced', 'merge', 'roi']) {
      const s = freshState(0);
      simulate(strat(id), 8 * 3600, 1, s);
      const inc = incomeRate(s);
      log(`| ${c.id} @ ${growthLabel(g)} | ${id} | ${s.tierMergeCounts.slice(0, 8).join('/')} | ${$(priceMerge(s, 1))} / ${$(priceMerge(s, 2))} / ${$(priceMerge(s, 3))} | ${$(priceBall(s))} | ${$(inc)}/s | ${dur(priceMerge(s, 1) / inc)} |`);
    }
    r0();
  }
  log('');
  log('Worst case for Standard merges in one run (MATHEMATICAL): every purchased ball is merged. Standard merge k needs balls 2k−1 and 2k, so after 150 Standard merges the next ball costs 10 × 1.25^300 ≈ ' + $(ballCost(300)) + ' while the 151st Standard merge costs ' + (() => { const r0 = useStages(makeStages(SELECTED.curve, SELECTED.growth)); const v = $(mergeCost(1, 150)); r0(); return v; })() + ' (selected config). The ball purchase curve, not the merge price, limits Standard merging.\n');
  fin();
}

// ===============================================================================================================================
/** run state at the start of a run with the given permanent ranks (no Rebirth bookkeeping beyond what pricing needs) */
function startRun(ranks: Record<string, number>, cores: number, chamber = 'box'): GameState {
  const s = freshState(0);
  s.meta.prestiges = 1; s.meta.skillRanks = { ...ranks }; s.meta.cores = cores; s.meta.lifetimeCoresEarned = cores;
  s.chamber = chamber;
  s.run.cashEarned = PRESTIGE.threshold * 1.0001; s.lifetime.cashEarned = s.run.cashEarned;
  performPrestige(s, 1, undefined, chamber);
  s.meta.cores = cores; // performPrestige added the reward; keep the profile's Cores
  return s;
}

const HS = { hs_cash: 1, hs_balls: 1, hs_pads: 1 };
const INVENTORIES: Array<{ label: string; tier: number; count: number }> = [
  { label: '16 × T5 Sapphire', tier: 5, count: 16 }, { label: '16 × T10 Obsidian', tier: 10, count: 16 },
  { label: '32 × T15 Electric', tier: 15, count: 32 }, { label: '32 × T20 Cosmic (Infinity path)', tier: 20, count: 32 },
  { label: '50 × T21 Antimatter', tier: 21, count: 50 },
];
/** machine profiles: what else the player owns (MATHEMATICAL choices, documented as assumptions) */
const PROFILES: Array<{ id: string; label: string; ranks: Record<string, number>; cores: (needed: number) => number }> = [
  { id: 'bare', label: 'only the Starting Tier/Balls path, 0 unspent Cores', ranks: {}, cores: () => 0 },
  { id: 'cores', label: 'same + unspent Cores equal to the Cores those ranks cost', ranks: {}, cores: (c) => c },
  { id: 'income', label: 'same + income branch maxed (inc_ball/pad/global/crit 10 each), Cores = cost', ranks: { inc_ball: 10, inc_pad: 10, inc_critc: 10, inc_critp: 10, inc_global: 10 }, cores: (c) => c },
  { id: 'discount', label: 'income profile + Merge Discount maxed (−50 %)', ranks: { inc_ball: 10, inc_pad: 10, inc_critc: 10, inc_critp: 10, inc_global: 10, eng_cap: 1, eng_ball: 1, eng_merge: 10 }, cores: (c) => c },
];

function inventoryRun(inv: (typeof INVENTORIES)[0], prof: (typeof PROFILES)[0], limit = 7 * 24 * 3600) {
  const ranks: Record<string, number> = { ...HS, hs_tier: inv.tier - 1, hs_balls: inv.count - 1, ...prof.ranks };
  if (inv.count > 50) ranks.eng_cap = 1;
  // Core price of the two Starting ranks (what the player must have spent)
  const probe = freshState(0); probe.meta.prestiges = 1; probe.meta.skillRanks = ranks;
  let needed = 0;
  for (const id of ['hs_tier', 'hs_balls']) { const node = NODE_BY_ID_LOCAL(id); for (let r = 0; r < ranks[id]; r++) needed += rankCostLocal(node, r); }
  const s = startRun(ranks, prof.cores(needed));
  const lo = startingLoadout(s);
  const fold = foldCost(inv.tier, inv.count, 1 - skillEffects(s.meta).mergeDiscount);
  const target = fold.top;
  const income0 = incomeRate(s);
  // merge-first play: merges always (Merge button), otherwise the merge-priority buyer's purchases
  const st = strat('merge'); st.reset?.();
  let t = 0, longestWait = 0, waitStart = 0;
  let lastMerges = 0;
  while (t < limit && !s.balls.some((b) => b.tier >= target)) {
    // adaptive step: big jumps when nothing is affordable for a long time (exact enough: income is constant while nothing is bought)
    const inc = incomeRate(s);
    const plan = planMerge(s);
    let dt = 1;
    if (plan.kind === 'poor' && inc > 0) dt = Math.max(1, Math.min(60, Math.floor((plan.cost - s.cash) / inc / 4)));
    addCash(s, inc * dt); t += dt;
    for (let g = 0; g < 400 && st.step(s); g++) { /* spend */ }
    const m = s.run.merges;
    if (m !== lastMerges) { longestWait = Math.max(longestWait, t - waitStart); waitStart = t; lastMerges = m; }
  }
  return { needed, lo, fold, t, reached: s.balls.some((b) => b.tier >= target), income0, incomeEnd: incomeRate(s), longestWait, cores: s.meta.cores };
}
import { NODE_BY_ID, rankCost } from '../src/core/skills';
const NODE_BY_ID_LOCAL = (id: string) => NODE_BY_ID[id];
const rankCostLocal = rankCost;

if (part === 'inventories') {
  log('# Advanced starting inventories (v0.3.3)\n');
  log('For each inventory: the ball count and tier come from Starting Balls rank (count − 1) and Starting Tier rank (tier − 1). Highest tier, merge count, costs: MATHEMATICAL (pairwise folding, highest pair first). Time: SIMULATED with the merge-first buyer from the first second of the run in The Box (1 s steps, longer steps while saving), stopping when the highest reachable tier exists. Machine profiles are ASSUMPTIONS that bracket real players (see report).\n');
  const cfgs: Array<[Curve, Growth]> = [
    [SELECTED.curve, SELECTED.growth], [SELECTED.curve, 1.10], [SELECTED.curve, 1.25],
    [BASE_CURVES.find((c) => c.id === 'U14')!, 1.10], [BASE_CURVES.find((c) => c.id === 'U10')!, 1.10],
    [BASE_CURVES.find((c) => c.id === 'S14-12-8')!, 1.10], [BASE_CURVES.find((c) => c.id === 'S14-8-4.25')!, 1.10],
  ];
  log('## Merge bills (MATHEMATICAL, no discount)\n');
  log('| inventory | highest tier | merges | ' + cfgs.map(([c, g]) => `${c.id} @ ${growthLabel(g)}: total / most expensive`).join(' | ') + ' | v0.3.2 global |');
  log('|---|---|---|' + cfgs.map(() => '---').join('|') + '|---|');
  for (const inv of INVENTORIES) {
    const cols = cfgs.map(([c, g]) => { const r0 = useStages(makeStages(c, g)); const f = foldCost(inv.tier, inv.count); r0(); return `${$(f.total)} / ${$(f.max)}`; });
    const f = foldPlan(inv.tier, inv.count);
    const m = f.merges.reduce((a, b) => a + b, 0);
    log(`| ${inv.label} | T${f.top} ${name(f.top)} | ${m} | ${cols.join(' | ')} | ${$(Array.from({ length: m }, (_, k) => legacyMergeCost(k)).reduce((a, b) => a + b, 0))} |`);
  }
  log('');
  for (const [c, g] of cfgs.filter((_, i) => arg('configs', '0,3,5,6').split(',').map(Number).includes(i))) {
    const r0 = useStages(makeStages(c, g));
    log(`## ${c.id} @ ${growthLabel(g)}: time to fold the starting inventory (SIMULATED)\n`);
    log('| inventory | profile | Cores the Starting ranks cost | start income | time to highest tier | longest wait for one merge | income at the end |');
    log('|---|---|---|---|---|---|---|');
    for (const inv of INVENTORIES) for (const p of PROFILES) {
      const r = inventoryRun(inv, p);
      log(`| ${inv.label} | ${p.id} | ${n(r.needed)} | ${$(r.income0)}/s | ${r.reached ? dur(r.t) : `> ${dur(r.t)}`} | ${dur(r.longestWait)} | ${$(r.incomeEnd)}/s |`);
    }
    log('');
    r0();
  }
  log('Profiles: ' + PROFILES.map((p) => `**${p.id}** = ${p.label}`).join('; ') + '.\n');
  fin();
}

// ===============================================================================================================================
if (part === 'campaigns') {
  const which = arg('which', 'selected');
  const cfgs: Record<string, [Curve, Growth]> = {
    selected: [SELECTED.curve, SELECTED.growth], u14: [BASE_CURVES.find((c) => c.id === 'U14')!, 1.15], s1425: [SELECTED.curve, 1.25],
  };
  const [c, g] = cfgs[which];
  useStages(makeStages(c, g));
  log(`# Multi-Rebirth campaigns, ${c.id} @ ${growthLabel(g)} (SIMULATED)\n`);
  log('Balanced purchase buyer, chamber "best", aggressive Core spending, no offline time. Purchase and chamber policies as in docs/v032-campaigns.md; Core spending is aggressive in every row (v0.3.2 used balanced spending for some rows). **Not player data.**\n');
  const CAP_H = Number(arg('hours', '30'));
  const MAXP = Number(arg('max', '100'));
  const pol: Array<[string, SkillPolicyId, PrestigePolicyId]> = [
    ['immediate, balanced skills', 'balanced', 'immediate'], ['5× reward, balanced skills', 'balanced', 'x5'], ['10× reward, balanced skills', 'balanced', 'x10'],
    ['5× reward, Tier+Balls focus', 'combined', 'x5'], ['extended-run (rate), balanced skills', 'balanced', 'rate'],
  ];
  log(`Cap: ${MAXP} Rebirths or ${CAP_H} active hours.\n`);
  log('| policy | Rebirths | active time | lifetime Cores | tier / balls rank | top ball (best run) | first run with T10 / T15 / T20 / T25 |');
  log('|---|---|---|---|---|---|---|');
  for (const [label, sk, pr] of pol) {
    const camp = simulateCampaign({ purchase: PURCHASE_STRATEGIES[0], skill: sk, prestige: pr, spend: 'aggressive', hours: CAP_H, maxPrestiges: MAXP, chamber: 'best' });
    const last = camp.runs[camp.runs.length - 1];
    const firstWith = (T: number) => { const r = camp.runs.find((x) => x.highestTier >= T); return r ? `#${r.n} (${dur(r.activeSeconds)})` : '—'; };
    const top = Math.max(1, ...camp.runs.map((x) => x.highestTier));
    log(`| ${label} | ${camp.runs.length} | ${dur(last?.activeSeconds)} | ${n(camp.totalCores)} | ${last?.tierRank ?? 0} / ${last?.ballsRank ?? 0} | T${top} | ${[10, 15, 20, 25].map(firstWith).join(' / ')} |`);
  }
  log('');
  fin();
}
