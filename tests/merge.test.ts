import { describe, expect, it } from 'vitest';
import { buyBall, executeMerge, mergeBest, mergeOptions, mergeTier, mergeablePairs, nextBallCost, nextMergeCost, planMerge } from '../src/core/actions';
import { CONFIG, MIN_PRICE, PRESTIGE } from '../src/core/config';
import { buildMergeBasePrices, mergeBasePrice, mergeCost, mergeCountGrowth, priceMerge, tierMergeCount } from '../src/core/economy';
import { skillEffects } from '../src/core/skills';
import { formatMoney } from '../src/core/format';
import { emptyTierMergeCounts, newState, type GameState } from '../src/core/state';
import { performPrestige } from '../src/core/prestige';

/** v0.3.3 tier-based merge pricing (replaces the v0.2.1–v0.3.2 global cumulative counter tests) */
const rich = (): GameState => { const s = newState(); s.cash = 1e300; return s; };
const setBalls = (s: GameState, tiers: number[]) => { s.balls = tiers.map((t, i) => ({ id: i + 1, tier: t })); s.nextBallId = tiers.length + 1; };
const MAX = CONFIG.tiers.maxTier;
const price = (t: number, n = 0) => Math.ceil(mergeBasePrice(t) * mergeCountGrowth(t) ** n);

describe('tier-based merge pricing: formula', () => {
  it('every tier starts with its own base price; the first Standard merge is $25', () => {
    expect(mergeBasePrice(1)).toBe(25);
    expect(mergeCost(1)).toBe(25);
    expect(nextMergeCost(newState())).toBe(Infinity); // one ball: no pair
    const s = newState(); setBalls(s, [1, 1]);
    expect(nextMergeCost(s)).toBe(25);
  });
  it('base prices follow the data-driven stages: basePrice(t+1) = basePrice(t) × stage growth', () => {
    const table = buildMergeBasePrices();
    for (let t = 1; t < MAX - 1; t++) {
      const stage = [...CONFIG.merge.stages].reverse().find((x) => t >= x.fromTier)!;
      expect(table[t + 1] / table[t]).toBeCloseTo(stage.baseGrowth, 9);
      expect(mergeBasePrice(t + 1)).toBeGreaterThan(mergeBasePrice(t));
    }
  });
  it('covers all 24 mergeable source tiers with finite, exact-integer-safe prices; max tier and invalid tiers cannot be priced', () => {
    for (let t = 1; t < MAX; t++) {
      const p = mergeCost(t);
      expect(Number.isFinite(p)).toBe(true);
      expect(p).toBeGreaterThanOrEqual(25);
      expect(Number.isInteger(p)).toBe(true);
    }
    for (const t of [0, -1, MAX, MAX + 1, 1.5, NaN]) expect(mergeCost(t)).toBe(Infinity);
  });
  it('within-tier price grows by that tier\'s countGrowth per successful merge of that tier', () => {
    for (const t of [1, 2, 6, 10, 20, 24]) {
      for (let n = 0; n < 40; n++) expect(mergeCost(t, n)).toBe(price(t, n));
      for (let n = 1; n < 40; n++) expect(mergeCost(t, n)).toBeGreaterThanOrEqual(mergeCost(t, n - 1));
    }
  });
  it('changing the config stages re-prices immediately (data-driven, no code change)', () => {
    const cfg = CONFIG.merge as unknown as { stages: unknown; firstPrice: number };
    const old = cfg.stages, oldFirst = cfg.firstPrice;
    try {
      cfg.stages = [{ fromTier: 1, baseGrowth: 10, countGrowth: 1.2 }];
      cfg.firstPrice = 30;
      expect(mergeCost(3)).toBe(3000);
      expect(mergeCost(1, 2)).toBe(Math.ceil(30 * 1.2 ** 2));
    } finally { cfg.stages = old; cfg.firstPrice = oldFirst; }
    expect(mergeCost(1)).toBe(25);
  });
});

describe('tier-based merge pricing: independent counters', () => {
  it('a merge increments only its SOURCE tier counter and only raises that tier\'s price', () => {
    const s = rich(); setBalls(s, [1, 1, 1, 1, 2, 2, 6, 6]);
    const before = [1, 2, 6].map((t) => priceMerge(s, t));
    mergeTier(s, 1);
    expect(tierMergeCount(s, 1)).toBe(1);
    expect(tierMergeCount(s, 2)).toBe(0);
    expect(priceMerge(s, 1)).toBe(price(1, 1));
    expect(priceMerge(s, 2)).toBe(before[1]);
    expect(priceMerge(s, 6)).toBe(before[2]);
    mergeTier(s, 6);
    expect(tierMergeCount(s, 6)).toBe(1);
    expect(priceMerge(s, 1)).toBe(price(1, 1)); // Amethyst merge did not touch Standard
    expect(s.tierMergeCounts[6 - 1]).toBe(1);
  });
  it('merging many Standard pairs never makes a Copper merge more expensive', () => {
    const s = rich(); setBalls(s, new Array(40).fill(1));
    for (let i = 0; i < 20; i++) mergeTier(s, 1);
    expect(tierMergeCount(s, 1)).toBe(20);
    expect(priceMerge(s, 2)).toBe(mergeBasePrice(2));
  });
  it('the shown and charged price are the same, and cash drops by exactly that amount', () => {
    const s = newState(); setBalls(s, [2, 2]); s.tierMergeCounts[1] = 3;
    s.cash = price(2, 3) + 123;
    const plan = planMerge(s);
    expect(plan).toEqual({ kind: 'ready', tier: 2, cost: price(2, 3) });
    const r = executeMerge(s, plan)!;
    expect(r.cost).toBe(price(2, 3));
    expect(s.cash).toBe(123);
  });
  it('failed merges (unaffordable, no pair, max tier, stale price) charge nothing and leave every counter unchanged', () => {
    const s = newState(); setBalls(s, [1, 1]);
    s.cash = 24;
    expect(mergeBest(s)).toBeNull();
    expect(mergeTier(s, 1)).toBeNull();
    expect(s.tierMergeCounts).toEqual(emptyTierMergeCounts());
    expect(s.run.merges).toBe(0); expect(s.lifetime.merges).toBe(0);
    expect(s.cash).toBe(24);
    const r = rich(); setBalls(r, [1, 2, MAX, MAX]);
    const cash = r.cash;
    expect(mergeBest(r)).toBeNull();
    expect(mergeTier(r, 1)).toBeNull();
    expect(mergeTier(r, MAX)).toBeNull();
    expect(mergeTier(r, 0)).toBeNull();
    expect(mergeTier(r, 1.5)).toBeNull();
    setBalls(r, [3, 3]);
    expect(mergeTier(r, 3, mergeCost(3) - 1)).toBeNull(); // shown price differs from the real one → refused
    expect(r.tierMergeCounts).toEqual(emptyTierMergeCounts());
    expect(r.cash).toBe(cash);
  });
  it('merging two same-tier balls produces the next tier, frees a slot, keeps purchase scaling', () => {
    const s = rich(); setBalls(s, [1, 1, 1, 1, 2]); s.ballsPurchased = 6;
    const costBefore = nextBallCost(s);
    const r = mergeTier(s, 1)!;
    expect(r.tier).toBe(2);
    expect(s.balls).toHaveLength(4);
    expect(s.ballsPurchased).toBe(6);
    expect(nextBallCost(s)).toBe(costBefore);
    expect(new Set(s.balls.map((b) => b.id)).size).toBe(4);
  });
  it('permanent Merge Discount multiplies every tier\'s price (never below $1)', () => {
    expect(mergeCost(3, 4, 0.8)).toBe(Math.ceil(mergeBasePrice(3) * mergeCountGrowth(3) ** 4 * 0.8));
    expect(mergeCost(3, 4, 0)).toBe(mergeCost(3, 4)); // invalid multiplier ignored
    const s = newState(); s.meta.prestiges = 1;
    s.meta.skillRanks = { eng_ball: 1, eng_merge: 4 } as Record<string, number>;
    const disc = skillEffects(s.meta).mergeDiscount;
    expect(disc).toBeGreaterThan(0);
    s.tierMergeCounts[3] = 6;
    const want = Math.ceil(mergeBasePrice(4) * mergeCountGrowth(4) ** 6 * (1 - disc));
    expect(priceMerge(s, 4)).toBe(want);
    expect(priceMerge(s, 4)).toBeLessThan(mergeCost(4, 6));
    expect(priceMerge(s, 1)).toBe(Math.max(MIN_PRICE, Math.ceil(25 * (1 - disc))));
    setBalls(s, [4, 4]); s.cash = want;
    expect(mergeBest(s)!.cost).toBe(want);
    expect(s.cash).toBe(0);
  });
  it('run and lifetime merge statistics count every merge of every tier', () => {
    const s = rich(); setBalls(s, [1, 1, 1, 1, 5, 5]);
    s.lifetime.merges = 40;
    mergeBest(s); mergeBest(s); mergeBest(s);
    expect(s.run.merges).toBe(3);
    expect(s.lifetime.merges).toBe(43);
    expect(s.tierMergeCounts.reduce((a, b) => a + b, 0)).toBe(3);
  });
  it('Rebirth resets every tier counter (prices back to base) while run/lifetime totals behave as before', () => {
    const s = rich(); setBalls(s, [1, 1, 1, 1, 3, 3]);
    mergeBest(s); mergeBest(s); mergeBest(s);
    expect(s.tierMergeCounts.some((n) => n > 0)).toBe(true);
    s.run.cashEarned = PRESTIGE.threshold * 4; s.lifetime.cashEarned = s.run.cashEarned;
    expect(performPrestige(s, 1000)).not.toBeNull();
    expect(s.tierMergeCounts).toEqual(emptyTierMergeCounts());
    expect(s.run.merges).toBe(0);
    expect(s.lifetime.merges).toBe(3);
    for (let t = 1; t < MAX; t++) expect(priceMerge(s, t)).toBe(mergeCost(t));
  });
  it('huge counters: price overflows to Infinity, is never affordable, never NaN, never free', () => {
    expect(Number.isFinite(mergeCost(1, 1000))).toBe(true);
    expect(mergeCost(1, 1e6)).toBe(Infinity);
    expect(mergeCost(24, 1e9)).toBe(Infinity);
    expect(mergeCost(1, Infinity)).toBe(Infinity);
    const s = newState(); setBalls(s, [1, 1]); s.tierMergeCounts[0] = 1e9; s.cash = Number.MAX_VALUE;
    expect(planMerge(s)).toMatchObject({ kind: 'poor', cost: Infinity });
    expect(mergeBest(s)).toBeNull();
    expect(s.cash).toBe(Number.MAX_VALUE);
    expect(formatMoney(mergeCost(24, 1000))).not.toMatch(/NaN|undefined/);
  });
});

describe('one-tap Merge: pair selection', () => {
  it('no matching pairs → none', () => {
    const s = rich(); setBalls(s, [1, 2, 3]);
    expect(planMerge(s)).toEqual({ kind: 'none' });
    expect(mergeBest(s)).toBeNull();
  });
  it('selects the highest-tier pair when it is affordable', () => {
    const s = rich(); setBalls(s, [1, 1, 2, 2, 3, 3]);
    expect(planMerge(s)).toEqual({ kind: 'ready', tier: 3, cost: mergeCost(3) });
    expect(mergeBest(s)!.tier).toBe(4);
    expect(s.balls.map((b) => b.tier).sort()).toEqual([1, 1, 2, 2, 4]);
  });
  it('falls back to the highest AFFORDABLE lower pair when the top pair is too expensive (the playtest case)', () => {
    const s = newState(); setBalls(s, [1, 1, 1, 1, 2, 2, 6, 6]);
    s.cash = 2_000_000; // Amethyst merge costs far more
    expect(priceMerge(s, 6)).toBeGreaterThan(s.cash);
    expect(planMerge(s)).toEqual({ kind: 'ready', tier: 2, cost: mergeCost(2) });
    expect(mergeBest(s)!.tier).toBe(3);
    expect(s.balls.filter((b) => b.tier === 6)).toHaveLength(2); // Amethyst pair untouched
  });
  it('when nothing is affordable: disabled with the CHEAPEST pair price', () => {
    const s = newState(); setBalls(s, [1, 1, 3, 3]);
    s.cash = 10;
    expect(planMerge(s)).toEqual({ kind: 'poor', tier: 1, cost: 25 });
    expect(mergeBest(s)).toBeNull();
    expect(s.balls).toHaveLength(4);
    // the cheapest pair is not always the lowest tier: a heavily merged Standard tier can cost more than a fresh Copper pair
    s.tierMergeCounts[0] = 200;
    expect(priceMerge(s, 1)).toBeGreaterThan(priceMerge(s, 3));
    expect(planMerge(s)).toEqual({ kind: 'poor', tier: 3, cost: mergeCost(3) });
  });
  it('mergeOptions lists every mergeable tier with the price the button would charge', () => {
    const s = newState(); setBalls(s, [1, 1, 1, 4, 4, 9, MAX, MAX]); s.tierMergeCounts[3] = 2;
    expect(mergeOptions(s)).toEqual([{ tier: 1, pairs: 1, cost: mergeCost(1) }, { tier: 4, pairs: 1, cost: mergeCost(4, 2) }]);
  });
  it('ignores max-tier pairs when choosing', () => {
    const s = rich(); setBalls(s, [1, 1, MAX, MAX]);
    expect(planMerge(s)).toMatchObject({ kind: 'ready', tier: 1 });
    setBalls(s, [MAX, MAX, MAX]);
    expect(planMerge(s)).toEqual({ kind: 'none' });
  });
  it('a displayed plan is revalidated on press: a stale plan (pair gone or price changed) charges nothing', () => {
    const s = newState(); setBalls(s, [2, 2, 1, 1]); s.cash = 1e6;
    const shown = planMerge(s);
    expect(shown).toMatchObject({ kind: 'ready', tier: 2 });
    expect(executeMerge(s, shown)).not.toBeNull();
    const cash = s.cash;
    expect(executeMerge(s, shown)).toBeNull(); // the Copper pair is gone
    s.balls.push({ id: 99, tier: 2 }, { id: 100, tier: 2 });
    expect(executeMerge(s, shown)).toBeNull(); // pair again, but Copper now costs more than shown
    expect(s.cash).toBe(cash);
    expect(executeMerge(s, { kind: 'poor', tier: 1, cost: 25 })).toBeNull();
    expect(executeMerge(s, { kind: 'none' })).toBeNull();
  });
  it('each press performs exactly one merge, even when pressed rapidly', () => {
    const s = newState(); setBalls(s, [1, 1, 1, 1, 1, 1]);
    s.cash = price(1, 0) + price(1, 1) + 5; // exactly two Standard merges worth
    let done = 0;
    for (let i = 0; i < 20; i++) if (mergeBest(s)) done++;
    expect(done).toBe(2);
    expect(s.cash).toBe(5);
    expect(tierMergeCount(s, 1)).toBe(2);
    expect(s.run.merges).toBe(2);
  });
  it('rapid presses with unlimited cash never exceed the max tier or corrupt inventory', () => {
    const s = rich(); setBalls(s, new Array(32).fill(1));
    for (let i = 0; i < 1000; i++) mergeBest(s);
    expect(s.balls.every((b) => b.tier <= MAX)).toBe(true);
    expect(new Set(s.balls.map((b) => b.id)).size).toBe(s.balls.length);
    expect(s.balls.map((b) => b.tier)).toEqual([6]);
    expect(s.tierMergeCounts.slice(0, 5)).toEqual([16, 8, 4, 2, 1]);
    expect(s.run.merges).toBe(31);
    expect(mergeablePairs(s)).toEqual([]);
  });
  it('never reduces the ball purchase count or cost scaling', () => {
    const s = rich();
    for (let i = 0; i < 6; i++) buyBall(s);
    const purchased = s.ballsPurchased, cost = nextBallCost(s);
    while (mergeBest(s)) { /* merge everything */ }
    expect(s.ballsPurchased).toBe(purchased);
    expect(nextBallCost(s)).toBe(cost);
  });
  it('near-free merging is still available by config (minimum price $1)', () => {
    const cfg = CONFIG.merge as unknown as { firstPrice: number };
    const old = cfg.firstPrice; cfg.firstPrice = 0;
    try { const s = newState(); setBalls(s, [1, 1]); s.cash = MIN_PRICE; expect(mergeTier(s, 1)).not.toBeNull(); expect(s.cash).toBe(0); } finally { cfg.firstPrice = old; }
  });
});
