import { describe, expect, it } from 'vitest';
import { addCash, executeMerge, mergeBest, mergeTier, planMerge } from '../src/core/actions';
import { CONFIG, LEGACY_GLOBAL_MERGE, PRESTIGE, prestigeThresholdFor } from '../src/core/config';
import { legacyMergeCost, mergeBasePrice, mergeCost, priceMerge, tierMergeCount } from '../src/core/economy';
import { formatMoney } from '../src/core/format';
import { claimOffline } from '../src/core/offline';
import { performPrestige, prestigeEligible, prestigeReward } from '../src/core/prestige';
import { MIGRATIONS, deserialize, exportString, importString, serialize } from '../src/core/save';
import { coreIncomeMultiplier } from '../src/core/skills';
import { emptyTierMergeCounts, newState, type GameState } from '../src/core/state';
import { mergeSpendByTier } from '../src/sim/simulator';

/** v0.3.3 Tier-Based Merge Economy */
const MAX = CONFIG.tiers.maxTier;
const setBalls = (s: GameState, tiers: number[]) => { s.balls = tiers.map((t, i) => ({ id: i + 1, tier: t })); s.nextBallId = tiers.length + 1; };

/** a save exactly as v0.3.2 (schema v7) wrote it: global runMergeCount, no per-tier counters */
function v7Save(mut: (s: GameState) => void, runMergeCount: number): string {
  const s = newState(1000);
  mut(s);
  const st: any = JSON.parse(JSON.stringify(s));
  delete st.tierMergeCounts; st.runMergeCount = runMergeCount; st.version = 7;
  return JSON.stringify({ v: 7, savedAt: 1000, state: st });
}

describe('v0.3.3 selected merge price configuration', () => {
  it('staged base prices: 14× to Ruby/Plasma, 10× for T7–T12, 6× for T13–T24 (first merge of each source tier, before discounts)', () => {
    const want = [25, 350, 4_900, 68_600, 960_400, 13_445_600, 188_238_400];
    want.forEach((p, i) => expect(mergeBasePrice(i + 1)).toBe(p));
    expect(mergeBasePrice(8)).toBe(1_882_384_000);
    expect(mergeBasePrice(12)).toBe(18_823_840_000_000);
    expect(mergeBasePrice(13)).toBe(188_238_400_000_000);
    expect(mergeBasePrice(14)).toBeCloseTo(188_238_400_000_000 * 6, -2);
    expect(mergeBasePrice(24) / mergeBasePrice(13)).toBeCloseTo(6 ** 11, 0);
  });
  it('within-tier growth: 10 % per merge for Standard–Inferno (T1–T12), 5 % for Frost and above (T13–T24)', () => {
    expect(mergeCost(1, 1)).toBe(Math.ceil(25 * 1.1)); expect(mergeCost(1, 10)).toBe(Math.ceil(25 * 1.1 ** 10));
    expect(mergeCost(12, 3) / mergeBasePrice(12)).toBeCloseTo(1.1 ** 3, 9);
    expect(mergeCost(13, 3) / mergeBasePrice(13)).toBeCloseTo(1.05 ** 3, 9);
    expect(mergeCost(24, 20) / mergeBasePrice(24)).toBeCloseTo(1.05 ** 20, 6);
  });
  it('the Amethyst → Ruby merge costs $13.45M initially (≥ $10M target) and repeated Standard merges stay cheap', () => {
    expect(mergeCost(6)).toBe(13_445_600);
    expect(mergeCost(1, 49)).toBeLessThan(3_000); // the 50th Standard merge of a run
    expect(mergeCost(1, 99)).toBeLessThan(400_000); // the 100th
  });
  it('the old global formula is kept only as an analysis constant and is no longer used by the game', () => {
    expect(LEGACY_GLOBAL_MERGE).toEqual({ baseCost: 25, costGrowth: 1.45 });
    expect(legacyMergeCost(35)).toBe(11_112_713); // the reported $11.11M next merge after 35 run merges
    const s = newState(); setBalls(s, [1, 1]); s.run.merges = 35; s.cash = 1e9;
    expect(priceMerge(s, 1)).toBe(25); // run merge total does not price anything
  });
});

describe('v0.3.3 playtest scenario: 20 Standard balls, an Amethyst pair, $2.22M cash', () => {
  it('the Merge button offers the Standard pair cheaply instead of an unaffordable or $11M merge', () => {
    const s = newState(); setBalls(s, [...new Array(20).fill(1), 2, 3, 6, 6]); s.cash = 2.22e6;
    s.tierMergeCounts.splice(0, 5, 19, 9, 4, 2, 1);
    const plan = planMerge(s);
    expect(plan).toMatchObject({ kind: 'ready', tier: 1 });
    expect(plan.kind === 'ready' && plan.cost).toBe(mergeCost(1, 19)); // $153
    let merged = 0;
    while (mergeBest(s)) merged++;
    expect(merged).toBeGreaterThanOrEqual(10); // all Standard pairs and the follow-up Copper/Gold pairs
    expect(s.balls.filter((b) => b.tier === 6)).toHaveLength(2); // still saving for Amethyst → Ruby
    expect(s.cash).toBeGreaterThan(2e6);
  });
});

describe('v0.3.3 save migration (schema v7 → v8)', () => {
  const rich = (s: GameState) => {
    s.chamber = 'tower'; s.cash = 2_220_000.5; setBalls(s, [1, 1, 1, 2, 3, 6, 6]); s.ballsPurchased = 57;
    s.padLevels = [3, 3, 2, 2, 2, 2, 2]; s.upgrades.ballValue = 6; s.upgrades.gravity = 4; s.upgrades.doubleHit = 8;
    s.run.merges = 35; s.lifetime.merges = 412; s.run.cashEarned = 50.18e6; s.lifetime.cashEarned = 9e9;
    s.meta.prestiges = 12; s.meta.cores = 253; s.meta.lifetimeCoresEarned = 900; s.meta.skillRanks = { hs_cash: 2, inc_ball: 3 };
    s.meta.nodeSpent = { hs_cash: 3, inc_ball: 6 }; s.meta.currentThreshold = prestigeThresholdFor(12); s.meta.discovered = [1, 2, 3, 4, 5, 6];
    s.meta.chamberAccess = ['funnel', 'box', 'tower']; s.meta.chamberStats.tower = { runsStarted: 3, runsCompleted: 2, playSeconds: 999, cashEarned: 5e9, hits: 12345, highestTier: 6, peakBalls: 30, fastestSeconds: 600, highestCoreReward: 40 };
    s.settings.trails = false; s.flags.mergeTutorialSeen = true;
  };
  it('per-tier counters start at 0 (not fabricated from the global count); nothing else changes', () => {
    const before = newState(1000); rich(before);
    const st = deserialize(v7Save(rich, 35), 2000);
    expect(st.version).toBe(CONFIG.saveVersion);
    expect(st.tierMergeCounts).toEqual(emptyTierMergeCounts());
    expect('runMergeCount' in st).toBe(false);
    expect(st.cash).toBe(2_220_000.5);
    expect(st.balls).toEqual(before.balls);
    expect(st.run.merges).toBe(35); expect(st.lifetime.merges).toBe(412);
    expect(st.chamber).toBe('tower'); expect(st.padLevels).toEqual(before.padLevels); expect(st.upgrades).toEqual(before.upgrades);
    expect(st.ballsPurchased).toBe(57);
    expect(st.meta.skillRanks).toEqual(before.meta.skillRanks); expect(st.meta.cores).toBe(253); expect(st.meta.lifetimeCoresEarned).toBe(900);
    expect(st.meta.currentThreshold).toBe(prestigeThresholdFor(12)); expect(st.meta.discovered).toEqual([1, 2, 3, 4, 5, 6]);
    expect(st.meta.chamberStats.tower).toEqual(before.meta.chamberStats.tower);
    expect(st.run.cashEarned).toBe(50.18e6); expect(st.lifetime.cashEarned).toBe(9e9);
    expect(st.settings.trails).toBe(false); expect(st.flags.mergeTutorialSeen).toBe(true);
  });
  it('the migration runs exactly once: a migrated save that later merges keeps its counters across reloads', () => {
    const st = deserialize(v7Save(rich, 35), 2000);
    st.cash = 1e9; mergeTier(st, 6);
    expect(tierMergeCount(st, 6)).toBe(1);
    const again = deserialize(serialize(st, 3000), 3000);
    expect(tierMergeCount(again, 6)).toBe(1);
    expect(importString(exportString(again)).tierMergeCounts).toEqual(again.tierMergeCounts);
    // the v7 → v8 step only applies to version-7 envelopes; the later v8 → v9 (Core Drop) step never touches the counters
    expect(MIGRATIONS[8]!({ tierMergeCounts: [1, 2], meta: {} }).tierMergeCounts).toEqual([1, 2]);
  });
  it('no refund and no retroactive recalculation: cash after migration equals cash before', () => {
    const st = deserialize(v7Save((s) => { s.cash = 777; }, 200), 2000);
    expect(st.cash).toBe(777);
  });
  it('corrupt v7 fields still load (missing run stats, garbage counter)', () => {
    const raw = JSON.parse(v7Save(() => {}, 5)); raw.state.runMergeCount = 'x'; delete raw.state.run;
    const st = deserialize(JSON.stringify(raw), 2000);
    expect(st.tierMergeCounts).toEqual(emptyTierMergeCounts());
    expect(st.run.merges).toBe(0);
  });
});

describe('v0.3.3 numerical safety', () => {
  it('all 24 mergeable tier prices: finite, positive, increasing, formatted without NaN', () => {
    let prev = 0;
    for (let t = 1; t < MAX; t++) {
      for (const k of [0, 1, 50, 500]) {
        const p = mergeCost(t, k);
        expect(Number.isFinite(p)).toBe(true); expect(p).toBeGreaterThan(0);
        expect(formatMoney(p)).not.toMatch(/NaN|Infinity|undefined|e\+/);
      }
      expect(mergeCost(t)).toBeGreaterThan(prev); prev = mergeCost(t);
    }
    expect(mergeCost(MAX)).toBe(Infinity);
  });
  it('very large counters: finite while representable, then Infinity (never affordable); saves clamp counters to whole numbers ≤ 1e9', () => {
    expect(Number.isFinite(mergeCost(24, 6000))).toBe(true);
    expect(mergeCost(24, 20_000)).toBe(Infinity);
    expect(mergeCost(1, 1e9)).toBe(Infinity);
    const s = newState(); s.tierMergeCounts.fill(1e9); setBalls(s, [1, 1, 24, 24]); s.cash = 1e300;
    expect(planMerge(s)).toMatchObject({ kind: 'poor', cost: Infinity });
    expect(mergeBest(s)).toBeNull();
    const back = deserialize(serialize(s));
    expect(back.tierMergeCounts.every((x) => x === 1e9)).toBe(true);
    const env = JSON.parse(serialize(s)); env.state.tierMergeCounts[0] = 1e30;
    expect(deserialize(JSON.stringify(env)).tierMergeCounts[0]).toBe(1e9);
  });
  it('Merge Discount at huge prices: exactly the discounted price, never free', () => {
    const s = newState(); s.meta.prestiges = 1; s.meta.skillRanks = { eng_cap: 1, eng_ball: 1, eng_merge: 10 };
    setBalls(s, [24, 24]); s.tierMergeCounts[23] = 300;
    const p = priceMerge(s, 24);
    expect(p).toBe(Math.ceil(mergeBasePrice(24) * 1.05 ** 300 * 0.5));
    s.cash = p;
    expect(mergeBest(s)).not.toBeNull();
    expect(s.cash).toBe(0);
  });
  it('affordability is exact at huge balances: one ulp short is unaffordable; a tiny merge still lowers a huge balance', () => {
    const s = newState(); setBalls(s, [20, 20]);
    const p = priceMerge(s, 20);
    s.cash = p * (1 - 2 ** -52);
    expect(s.cash).toBeLessThan(p);
    expect(planMerge(s).kind).toBe('poor');
    expect(executeMerge(s, { kind: 'ready', tier: 20, cost: p })).toBeNull();
    const r = newState(); setBalls(r, [1, 1]); r.cash = 1e200;
    mergeBest(r);
    expect(r.cash).toBeLessThan(1e200); // $25 is below the balance's precision: the smallest representable step is charged instead
  });
  it('save/reload after advanced merges has no NaN, Infinity or null in the saved state', () => {
    const s = newState(); setBalls(s, new Array(32).fill(20)); s.cash = 1e299;
    while (mergeBest(s)) { /* fold to Infinity */ }
    const text = serialize(s);
    expect(text).not.toMatch(/NaN|Infinity|null/);
    expect(deserialize(text).balls.map((b) => b.tier)).toEqual([25]);
  });
});

describe('v0.3.3 advanced starting inventories', () => {
  const fold = (tier: number, n: number) => {
    const s = newState(); setBalls(s, new Array(n).fill(tier)); s.cash = 1e300;
    let merges = 0, max = 0, total = 0;
    for (;;) { const r = mergeBest(s); if (!r) break; merges++; max = Math.max(max, r.cost); total += r.cost; }
    return { merges, max, total, top: Math.max(...s.balls.map((b) => b.tier)), counts: [...s.tierMergeCounts] };
  };
  it('32 Cosmic (T20) → one Infinity (T25) in 31 merges: 16/8/4/2/1 by source tier', () => {
    const r = fold(20, 32);
    expect(r.merges).toBe(31); expect(r.top).toBe(25);
    expect(r.counts.slice(19, 24)).toEqual([16, 8, 4, 2, 1]);
    expect(r.max).toBe(mergeCost(24));
    expect(r.total).toBeLessThan(2e23); // ≈ $1.07e23 (MATHEMATICAL, docs/v033-prices.md)
  });
  it('representative inventories reach the expected top tier with the expected merge count', () => {
    expect(fold(5, 16)).toMatchObject({ merges: 15, top: 9 });
    expect(fold(10, 16)).toMatchObject({ merges: 15, top: 14 });
    expect(fold(15, 32)).toMatchObject({ merges: 31, top: 20 });
    const big = fold(21, 50);
    expect(big.top).toBe(25); expect(big.merges).toBe(46); // 25 + 12 + 6 + 3 merges; three Infinity balls cannot merge further
  });
  it('mergeSpendByTier (simulator accounting) equals the sum of charged prices', () => {
    const s = newState(); setBalls(s, new Array(16).fill(3)); s.cash = 1e15;
    let charged = 0;
    for (;;) { const r = mergeBest(s); if (!r) break; charged += r.cost; }
    const spend = Object.values(mergeSpendByTier(s)).reduce((a, b) => a + b, 0);
    expect(spend).toBe(charged);
  });
});

describe('v0.3.3 leaves Rebirth, Cores and offline earnings unchanged', () => {
  it('threshold $5M with 2 % growth, reward formula and Core bonus unchanged; Rebirth resets per-tier counters only', () => {
    expect(PRESTIGE.threshold).toBe(5_000_000); expect(PRESTIGE.thresholdGrowth).toBe(1.02);
    const s = newState(); setBalls(s, [1, 1, 2, 2]); s.cash = 1e6; mergeBest(s); mergeBest(s);
    s.run.cashEarned = 20e6; s.lifetime.cashEarned = 20e6;
    expect(prestigeEligible(s)).toBe(true);
    expect(prestigeReward(s)).toBe(Math.floor(5 * Math.sqrt(20e6 / 5e6)));
    performPrestige(s, 1000);
    expect(s.tierMergeCounts).toEqual(emptyTierMergeCounts());
    expect(s.lifetime.merges).toBe(2);
    expect(s.meta.cores).toBe(10);
    expect(coreIncomeMultiplier(s.meta)).toBeCloseTo(1.1, 12);
  });
  it('offline earnings do not touch merge counters', () => {
    const s = newState(0); s.tierMergeCounts[0] = 4; s.rate = { ema: 50, seconds: 900 }; s.lastActive = 0;
    const counts = [...s.tierMergeCounts];
    claimOffline(s, 3600 * 1000);
    expect(s.tierMergeCounts).toEqual(counts);
    addCash(s, 1);
    expect(s.tierMergeCounts).toEqual(counts);
  });
});
