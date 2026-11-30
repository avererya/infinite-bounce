import { describe, expect, it } from 'vitest';
import {
  buyBall, buyPad, buyUpgrade, bulkUpgradeQuote, lowestPadSlot, mergeBest, mergeTier, mergeablePairs, planMerge, recordHit, upgradeLowestPad, upgradePad,
  nextBallCost, nextPadCost, nextUpgradeCost,
} from '../src/core/actions';
import { CONFIG } from '../src/core/config';
import { mergeCost, padUpgradeCost } from '../src/core/economy';
import { newState, type GameState } from '../src/core/state';
import { PAD_SLOT_COUNT } from '../src/physics/geometry';

const rich = (): GameState => { const s = newState(); s.cash = 1e15; return s; };

describe('new game', () => {
  it('starts with one tier-1 ball, one pad, no cash', () => {
    const s = newState();
    expect(s.balls).toHaveLength(1);
    expect(s.balls[0].tier).toBe(1);
    expect(s.padLevels).toEqual([1]);
    expect(s.cash).toBe(0);
  });
});

describe('buying balls', () => {
  it('charges the scaled cost and increments purchase count', () => {
    const s = newState(); s.cash = 100;
    const c0 = nextBallCost(s);
    expect(buyBall(s)).not.toBeNull();
    expect(s.cash).toBe(100 - c0);
    expect(s.ballsPurchased).toBe(1);
    expect(nextBallCost(s)).toBeGreaterThan(c0);
    expect(s.balls).toHaveLength(2);
  });
  it('cannot buy without cash and cash never goes negative', () => {
    const s = newState(); s.cash = nextBallCost(s) - 0.5;
    expect(buyBall(s)).toBeNull();
    expect(s.cash).toBeGreaterThanOrEqual(0);
    expect(s.balls).toHaveLength(1);
  });
  it('respects capacity', () => {
    const s = rich();
    while (s.balls.length < CONFIG.balls.capacity) expect(buyBall(s)).not.toBeNull();
    const cash = s.cash;
    expect(buyBall(s)).toBeNull();
    expect(s.cash).toBe(cash);
  });
  it('assigns unique ids', () => {
    const s = rich();
    for (let i = 0; i < 20; i++) buyBall(s);
    expect(new Set(s.balls.map((b) => b.id)).size).toBe(s.balls.length);
  });
});

describe('merging', () => {
  const setBalls = (s: GameState, tiers: number[]) => { s.balls = tiers.map((t, i) => ({ id: i + 1, tier: t })); s.nextBallId = tiers.length + 1; };

  it('pricing follows 50 × growth^(tier-1) from config', () => {
    expect(mergeCost(1)).toBe(CONFIG.merge.baseCost);
    for (let t = 1; t < 8; t++) expect(mergeCost(t)).toBe(Math.ceil(CONFIG.merge.baseCost * CONFIG.merge.costGrowth ** (t - 1)));
    expect(mergeCost(1)).toBe(50);
    expect(mergeCost(3)).toBeGreaterThan(mergeCost(2));
  });
  it('merges two same-tier balls into the next tier, charging exactly the cost', () => {
    const s = rich();
    setBalls(s, [1, 1, 1, 1, 2]);
    s.ballsPurchased = 6;
    const cash = s.cash, purchased = s.ballsPurchased, ballCostBefore = nextBallCost(s);
    const r = mergeTier(s, 1)!;
    expect(r.tier).toBe(2);
    expect(r.cost).toBe(mergeCost(1));
    expect(s.cash).toBe(cash - mergeCost(1));
    expect(s.balls).toHaveLength(4); // 5 - 2 + 1 (one slot freed)
    expect(s.balls.filter((b) => b.tier === 1)).toHaveLength(2);
    expect(s.balls.filter((b) => b.tier === 2)).toHaveLength(2);
    expect(s.ballsPurchased).toBe(purchased);
    expect(nextBallCost(s)).toBe(ballCostBefore);
  });
  it('keeps unrelated balls (same ids) and creates exactly one new ball', () => {
    const s = rich();
    setBalls(s, [1, 1, 3, 2]);
    mergeTier(s, 1);
    expect(s.balls.map((b) => b.tier).sort()).toEqual([2, 2, 3]);
    expect(s.balls.find((b) => b.id === 3)?.tier).toBe(3);
    expect(s.balls.find((b) => b.id === 4)?.tier).toBe(2);
    expect(new Set(s.balls.map((b) => b.id)).size).toBe(3);
  });
  it('refuses (and charges nothing) when the player cannot afford it', () => {
    const s = newState(); setBalls(s, [1, 1]);
    s.cash = mergeCost(1) - 1;
    expect(mergeTier(s, 1)).toBeNull();
    expect(s.cash).toBe(mergeCost(1) - 1);
    expect(s.balls).toHaveLength(2);
    s.cash = mergeCost(1);
    expect(mergeTier(s, 1)).not.toBeNull();
    expect(s.cash).toBe(0);
  });
  it('requires a pair and respects the max tier', () => {
    const s = rich();
    expect(mergeTier(s, 1)).toBeNull();
    setBalls(s, [CONFIG.tiers.maxTier, CONFIG.tiers.maxTier]);
    const cash = s.cash;
    expect(mergeTier(s, CONFIG.tiers.maxTier)).toBeNull();
    expect(s.cash).toBe(cash);
    expect(mergeablePairs(s)).toEqual([]);
    expect(planMerge(s)).toEqual({ kind: 'none' });
    expect(mergeBest(s)).toBeNull();
  });
  it('tracks highest tier and merge stats', () => {
    const s = rich(); setBalls(s, [1, 1]);
    mergeTier(s, 1);
    expect(s.run.highestTier).toBe(2);
    expect(s.lifetime.merges).toBe(1);
  });
  it('total ball value rises when merging (3 > 2)', () => {
    const s = rich(); setBalls(s, [2, 2]);
    const before = s.balls.reduce((a, b) => a + 3 ** (b.tier - 1), 0);
    mergeTier(s, 2);
    expect(s.balls.reduce((a, b) => a + 3 ** (b.tier - 1), 0)).toBeGreaterThan(before);
  });
  it('merge price can be configured down to the minimum price but never to zero', () => {
    const cfg = CONFIG.merge as { baseCost: number };
    const old = cfg.baseCost; cfg.baseCost = 0;
    try {
      const s = newState(); setBalls(s, [1, 1]); s.cash = 0;
      expect(mergeTier(s, 1)).toBeNull(); // minimum price is $1, so $0 cannot merge
      s.cash = 1;
      expect(mergeTier(s, 1)).not.toBeNull();
      expect(s.cash).toBe(0);
    } finally { cfg.baseCost = old; }
  });
});

describe('smart merge (one-tap Merge button)', () => {
  const setBalls = (s: GameState, tiers: number[]) => { s.balls = tiers.map((t, i) => ({ id: i + 1, tier: t })); s.nextBallId = tiers.length + 1; };

  it('no matching pairs → none', () => {
    const s = rich(); setBalls(s, [1, 2, 3]);
    expect(planMerge(s)).toEqual({ kind: 'none' });
    expect(mergeBest(s)).toBeNull();
    expect(s.balls).toHaveLength(3);
  });
  it('picks the highest-tier affordable pair', () => {
    const s = rich(); setBalls(s, [1, 1, 2, 2, 3, 3]);
    expect(planMerge(s)).toEqual({ kind: 'ready', tier: 3, cost: mergeCost(3) });
    const r = mergeBest(s)!;
    expect(r.tier).toBe(4);
    expect(s.balls.map((b) => b.tier).sort()).toEqual([1, 1, 2, 2, 4]);
  });
  it('falls back to the next-highest affordable pair when the top is unaffordable', () => {
    const s = newState(); setBalls(s, [1, 1, 2, 2, 3, 3]);
    s.cash = mergeCost(2); // can pay tier 2 (and 1) but not tier 3
    expect(planMerge(s)).toEqual({ kind: 'ready', tier: 2, cost: mergeCost(2) });
    mergeBest(s);
    expect(s.cash).toBe(0);
    expect(s.balls.map((b) => b.tier).sort()).toEqual([1, 1, 3, 3, 3]);
  });
  it('pairs exist but nothing affordable → "poor" with the CHEAPEST merge cost, and no merge happens', () => {
    const s = newState(); setBalls(s, [2, 2, 3, 3]);
    s.cash = mergeCost(2) - 1;
    expect(planMerge(s)).toEqual({ kind: 'poor', tier: 2, cost: mergeCost(2) });
    expect(mergeBest(s)).toBeNull();
    expect(s.cash).toBe(mergeCost(2) - 1);
    expect(s.balls).toHaveLength(4);
  });
  it('ignores max-tier pairs when choosing', () => {
    const s = rich(); setBalls(s, [1, 1, CONFIG.tiers.maxTier, CONFIG.tiers.maxTier]);
    expect(planMerge(s)).toMatchObject({ kind: 'ready', tier: 1 });
  });
  it('re-plans automatically as cash and inventory change', () => {
    const s = newState(); setBalls(s, [1, 1, 2, 2]);
    s.cash = 0;
    expect(planMerge(s).kind).toBe('poor');
    s.cash = mergeCost(1);
    expect(planMerge(s)).toMatchObject({ kind: 'ready', tier: 1 });
    s.cash = mergeCost(2);
    expect(planMerge(s)).toMatchObject({ kind: 'ready', tier: 2 });
    s.balls.push({ id: 99, tier: 1 }, { id: 100, tier: 1 });
    expect(mergeablePairs(s).find((p) => p.tier === 1)?.pairs).toBe(2);
  });
  it('each press performs exactly one merge, even when pressed rapidly', () => {
    const s = newState(); setBalls(s, [1, 1, 1, 1, 1, 1]);
    s.cash = mergeCost(1) * 2 + 5; // exactly two merges worth
    let done = 0;
    for (let i = 0; i < 20; i++) if (mergeBest(s)) done++;
    expect(done).toBe(2);
    expect(s.cash).toBe(5);
    expect(s.balls.filter((b) => b.tier === 1)).toHaveLength(2);
    expect(s.balls.filter((b) => b.tier === 2)).toHaveLength(2);
    expect(s.cash).toBeGreaterThanOrEqual(0);
  });
  it('rapid presses with plenty of cash still never exceed the max tier or corrupt inventory', () => {
    const s = rich(); setBalls(s, new Array(32).fill(1));
    for (let i = 0; i < 1000; i++) mergeBest(s);
    expect(s.balls.every((b) => b.tier <= CONFIG.tiers.maxTier)).toBe(true);
    expect(new Set(s.balls.map((b) => b.id)).size).toBe(s.balls.length);
    // 32 tier-1 balls = value 2^5: five tier-ups -> a single tier-6 ball
    expect(s.balls.map((b) => b.tier)).toEqual([6]);
    expect(s.cash).toBeGreaterThanOrEqual(0);
  });
  it('never reduces the ball purchase count or cost scaling', () => {
    const s = rich();
    for (let i = 0; i < 6; i++) buyBall(s);
    const purchased = s.ballsPurchased, cost = nextBallCost(s);
    while (mergeBest(s)) { /* merge everything */ }
    expect(s.ballsPurchased).toBe(purchased);
    expect(nextBallCost(s)).toBe(cost);
  });
});

describe('pads', () => {
  it('buying activates the next slot at level 1', () => {
    const s = rich();
    const c = nextPadCost(s);
    const cash = s.cash;
    expect(buyPad(s)).toBe(1);
    expect(s.cash).toBe(cash - c);
    expect(s.padLevels).toEqual([1, 1]);
  });
  it('stops when every slot is occupied', () => {
    const s = rich();
    while (buyPad(s) !== null) { /* fill */ }
    expect(s.padLevels).toHaveLength(PAD_SLOT_COUNT);
    expect(buyPad(s)).toBeNull();
  });
  it('upgrade-lowest picks the lowest level, ties by slot order', () => {
    const s = rich();
    s.padLevels = [3, 2, 2, 5];
    expect(lowestPadSlot(s)).toBe(1);
    upgradePad(s, 1);
    expect(s.padLevels).toEqual([3, 3, 2, 5]);
    expect(lowestPadSlot(s)).toBe(2);
    upgradeLowestPad(s);
    expect(s.padLevels).toEqual([3, 3, 3, 5]);
    expect(lowestPadSlot(s)).toBe(0);
  });
  it('upgrade charges the level-based price and refuses when poor', () => {
    const s = newState();
    s.cash = padUpgradeCost(1) - 1;
    expect(upgradePad(s, 0)).toBe(false);
    s.cash = padUpgradeCost(1);
    expect(upgradePad(s, 0)).toBe(true);
    expect(s.cash).toBe(0);
    expect(s.padLevels[0]).toBe(2);
  });
  it('rejects invalid slots', () => {
    const s = rich();
    expect(upgradePad(s, 99)).toBe(false);
    expect(upgradePad(s, -1)).toBe(false);
  });
});

describe('regular upgrades', () => {
  it('buys one level at a time and charges correctly', () => {
    const s = newState(); s.cash = 1000;
    const c = nextUpgradeCost(s, 'ballValue');
    expect(buyUpgrade(s, 'ballValue', 1)).toBe(1);
    expect(s.upgrades.ballValue).toBe(1);
    expect(s.cash).toBe(1000 - c);
  });
  it('bulk quotes match what is bought and never overspend', () => {
    const s = newState(); s.cash = 5000;
    const q = bulkUpgradeQuote(s, 'ballValue', 'max');
    const bought = buyUpgrade(s, 'ballValue', 'max');
    expect(bought).toBe(q.levels);
    expect(5000 - s.cash).toBe(q.cost);
    expect(s.cash).toBeGreaterThanOrEqual(0);
    expect(s.cash).toBeLessThan(nextUpgradeCost(s, 'ballValue'));
  });
  it('x10 quote equals the sum of ten single purchases', () => {
    const s = newState(); s.cash = 1e12;
    const q = bulkUpgradeQuote(s, 'padEfficiency', 10);
    const before = s.cash;
    buyUpgrade(s, 'padEfficiency', 10);
    expect(before - s.cash).toBe(q.cost);
    expect(s.upgrades.padEfficiency).toBe(10);
  });
  it('respects max levels', () => {
    const s = rich();
    buyUpgrade(s, 'bouncePower', 1000);
    expect(s.upgrades.bouncePower).toBe(CONFIG.upgrades.bouncePower.maxLevel);
    expect(buyUpgrade(s, 'bouncePower', 1)).toBe(0);
  });
});

describe('invariants under random play', () => {
  it('cash never negative and counts stay consistent', () => {
    const s = newState();
    let seed = 7;
    const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
    for (let i = 0; i < 5000; i++) {
      s.cash += rnd() * 500;
      const r = Math.floor(rnd() * 6);
      if (r === 0) buyBall(s); else if (r === 1) buyPad(s); else if (r === 2) upgradeLowestPad(s);
      else if (r === 3) buyUpgrade(s, (['ballValue', 'padEfficiency', 'bouncePower', 'critChance', 'critMultiplier'] as const)[Math.floor(rnd() * 5)], 1 + Math.floor(rnd() * 3));
      else mergeBest(s);
      expect(s.cash).toBeGreaterThanOrEqual(0);
      expect(s.balls.length).toBeLessThanOrEqual(CONFIG.balls.capacity);
      expect(s.balls.length).toBeGreaterThanOrEqual(1);
    }
    expect(new Set(s.balls.map((b) => b.id)).size).toBe(s.balls.length);
  });
  it('recordHit updates both run and lifetime stats', () => {
    const s = newState();
    recordHit(s, 5, true);
    expect(s.cash).toBe(5);
    expect(s.run.cashEarned).toBe(5); expect(s.lifetime.cashEarned).toBe(5);
    expect(s.run.crits).toBe(1); expect(s.run.hits).toBe(1);
  });
});
