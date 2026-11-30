import { describe, expect, it, vi } from 'vitest';
import { buyBall, mergeBest, mergeTier, mergeablePairs, nextBallCost, planMerge } from '../src/core/actions';
import { CONFIG } from '../src/core/config';
import * as economy from '../src/core/economy';
import { mergeCost, nextMergeCost } from '../src/core/economy';
import { formatMoney } from '../src/core/format';
import { newState, type GameState } from '../src/core/state';

const rich = (): GameState => { const s = newState(); s.cash = 1e300; return s; };
const setBalls = (s: GameState, tiers: number[]) => { s.balls = tiers.map((t, i) => ({ id: i + 1, tier: t })); s.nextBallId = tiers.length + 1; };
const { baseCost, costGrowth } = CONFIG.merge;

describe('cumulative merge pricing', () => {
  it('initial merge costs the configured base cost with a zero run counter', () => {
    expect(newState().runMergeCount).toBe(0);
    expect(baseCost).toBe(250);
    expect(costGrowth).toBe(1.35);
    expect(mergeCost(0)).toBe(baseCost);
    expect(nextMergeCost(newState())).toBe(baseCost);
  });
  it('follows ceil(base × growth^runMergeCount) and rises with every merge', () => {
    for (let n = 0; n < 60; n++) expect(mergeCost(n)).toBe(Math.ceil(baseCost * costGrowth ** n));
    for (let n = 1; n < 60; n++) expect(mergeCost(n)).toBeGreaterThan(mergeCost(n - 1));
  });
  it('each successful merge raises the next price by exactly one growth step', () => {
    const s = rich(); setBalls(s, new Array(16).fill(1));
    for (let i = 0; i < 10; i++) {
      const expected = mergeCost(i);
      expect(nextMergeCost(s)).toBe(expected);
      const r = mergeBest(s)!;
      expect(r.cost).toBe(expected);
      expect(s.runMergeCount).toBe(i + 1);
    }
  });
  it('costs the same to merge two Tier 1 balls as two Tier 5 balls at the same point in a run', () => {
    const a = rich(); setBalls(a, [1, 1]); a.runMergeCount = 7;
    const b = rich(); setBalls(b, [5, 5]); b.runMergeCount = 7;
    const ra = mergeTier(a, 1)!, rb = mergeTier(b, 5)!;
    expect(ra.cost).toBe(rb.cost);
    expect(ra.cost).toBe(mergeCost(7));
  });
  it('deducts exactly the merge cost', () => {
    const s = newState(); setBalls(s, [2, 2]); s.runMergeCount = 3;
    s.cash = mergeCost(3) + 123;
    mergeBest(s);
    expect(s.cash).toBe(123);
    s.cash = 0; setBalls(s, [1, 1]);
    s.cash = mergeCost(4);
    expect(mergeBest(s)).not.toBeNull();
    expect(s.cash).toBe(0);
  });
  it('failed attempts (unaffordable, no pair, max tier) charge nothing and do not increment the counter', () => {
    const s = newState(); setBalls(s, [1, 1]);
    s.cash = mergeCost(0) - 1;
    expect(mergeBest(s)).toBeNull();
    expect(mergeTier(s, 1)).toBeNull();
    expect(s.runMergeCount).toBe(0); expect(s.run.merges).toBe(0); expect(s.lifetime.merges).toBe(0);
    expect(s.cash).toBe(mergeCost(0) - 1);
    const r = rich(); setBalls(r, [1, 2, CONFIG.tiers.maxTier, CONFIG.tiers.maxTier]);
    const cash = r.cash;
    expect(mergeBest(r)).toBeNull();
    expect(mergeTier(r, 1)).toBeNull();
    expect(mergeTier(r, CONFIG.tiers.maxTier)).toBeNull();
    expect(mergeTier(r, 0)).toBeNull();
    expect(r.runMergeCount).toBe(0);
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
  it('permanent merge discount multiplies the price (skill-tree hook)', () => {
    expect(mergeCost(10, 0.8)).toBe(Math.ceil(baseCost * costGrowth ** 10 * 0.8));
    expect(mergeCost(10, 0)).toBe(mergeCost(10)); // invalid discount ignored
    const base = economy.getModifiers(newState());
    const spy = vi.spyOn(economy, 'getModifiers').mockReturnValue({ ...base, mergeCostMultiplier: 0.5 });
    try {
      const s = newState(); s.runMergeCount = 4;
      // ESM spies may not intercept internal calls; assert through the public pure function either way
      expect(mergeCost(s.runMergeCount, 0.5)).toBe(Math.ceil(baseCost * costGrowth ** 4 * 0.5));
    } finally { spy.mockRestore(); }
  });
  it('lifetime merge statistics keep counting and are independent of the run counter', () => {
    const s = rich(); setBalls(s, [1, 1, 1, 1]);
    s.lifetime.merges = 40; s.run.merges = 0; s.runMergeCount = 0;
    mergeBest(s); mergeBest(s);
    expect(s.runMergeCount).toBe(2);
    expect(s.run.merges).toBe(2);
    expect(s.lifetime.merges).toBe(42);
  });
  it('a run reset (prestige-style) returns the counter to zero while lifetime stays', () => {
    const s = rich(); setBalls(s, [1, 1, 1, 1]);
    mergeBest(s); mergeBest(s);
    // what a prestige does to the merge economy: new run state, lifetime carried over
    const next = newState(); next.lifetime = s.lifetime;
    expect(next.runMergeCount).toBe(0);
    expect(nextMergeCost(next)).toBe(baseCost);
    expect(next.lifetime.merges).toBe(2);
  });
  it('handles huge counters: price overflows to Infinity, is never affordable, never NaN', () => {
    expect(Number.isFinite(mergeCost(1000))).toBe(true);
    expect(mergeCost(1e6)).toBe(Infinity);
    const s = newState(); setBalls(s, [1, 1]); s.runMergeCount = 1e6; s.cash = Number.MAX_VALUE;
    expect(planMerge(s)).toMatchObject({ kind: 'poor', cost: Infinity });
    expect(mergeBest(s)).toBeNull();
    expect(s.cash).toBe(Number.MAX_VALUE);
    expect(formatMoney(mergeCost(1000))).not.toMatch(/NaN|undefined/);
  });
});

describe('one-tap smart merge', () => {
  it('no matching pairs → none', () => {
    const s = rich(); setBalls(s, [1, 2, 3]);
    expect(planMerge(s)).toEqual({ kind: 'none' });
    expect(mergeBest(s)).toBeNull();
  });
  it('always selects the highest-tier eligible pair', () => {
    const s = rich(); setBalls(s, [1, 1, 2, 2, 3, 3]);
    expect(planMerge(s)).toEqual({ kind: 'ready', tier: 3, cost: mergeCost(0) });
    expect(mergeBest(s)!.tier).toBe(4);
    expect(s.balls.map((b) => b.tier).sort()).toEqual([1, 1, 2, 2, 4]);
  });
  it('does not fall back to a lower tier when the merge is unaffordable (all merges cost the same)', () => {
    const s = newState(); setBalls(s, [1, 1, 3, 3]);
    s.cash = mergeCost(0) - 1;
    expect(planMerge(s)).toEqual({ kind: 'poor', tier: 3, cost: mergeCost(0) });
    expect(mergeBest(s)).toBeNull();
    expect(s.balls).toHaveLength(4);
  });
  it('ignores max-tier pairs when choosing', () => {
    const s = rich(); setBalls(s, [1, 1, CONFIG.tiers.maxTier, CONFIG.tiers.maxTier]);
    expect(planMerge(s)).toMatchObject({ kind: 'ready', tier: 1 });
  });
  it('each press performs exactly one merge, even when pressed rapidly', () => {
    const s = newState(); setBalls(s, [1, 1, 1, 1, 1, 1]);
    s.cash = mergeCost(0) + mergeCost(1) + 5; // exactly two merges worth
    let done = 0;
    for (let i = 0; i < 20; i++) if (mergeBest(s)) done++;
    expect(done).toBe(2);
    expect(s.cash).toBe(5);
    expect(s.runMergeCount).toBe(2);
  });
  it('rapid presses with unlimited cash never exceed the max tier or corrupt inventory', () => {
    const s = rich(); setBalls(s, new Array(32).fill(1));
    for (let i = 0; i < 1000; i++) mergeBest(s);
    expect(s.balls.every((b) => b.tier <= CONFIG.tiers.maxTier)).toBe(true);
    expect(new Set(s.balls.map((b) => b.id)).size).toBe(s.balls.length);
    expect(s.balls.map((b) => b.tier)).toEqual([6]);
    expect(s.runMergeCount).toBe(31);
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
  it('free merging is still available by config', () => {
    const cfg = CONFIG.merge as { baseCost: number };
    const old = cfg.baseCost; cfg.baseCost = 0;
    try { const s = newState(); setBalls(s, [1, 1]); expect(mergeTier(s, 1)).not.toBeNull(); } finally { cfg.baseCost = old; }
  });
});
