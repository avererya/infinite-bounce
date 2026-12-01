import { describe, expect, it } from 'vitest';
import { buyBall, buyPad, mergeBest, mergeTier, nextMergeCost } from '../src/core/actions';
import { CONFIG, PRESTIGE } from '../src/core/config';
import { getModifiers, mergeCost, priceBall, pricePad } from '../src/core/economy';
import { earningsForCores, nextCoreProgress, performPrestige, prestigeReward, startingLoadout } from '../src/core/prestige';
import { deserialize, serialize } from '../src/core/save';
import { CONFIRM_FRACTION, buySkill, coreIncomeMultiplier, previewPurchase } from '../src/core/skills';
import { newState } from '../src/core/state';

function withCores(cores: number) {
  const s = newState(0);
  s.meta.prestiges = 1; s.meta.cores = cores; s.meta.lifetimeCoresEarned = cores;
  return s;
}

describe('v0.2.3 passive Core bonus uses AVAILABLE Cores', () => {
  it('matches the documented table with no cap or diminishing return', () => {
    for (const [c, m] of [[0, 1], [5, 1.05], [100, 2], [500, 6], [1000, 11], [10000, 101], [100000, 1001], [1e6, 10001]] as const) {
      expect(coreIncomeMultiplier({ cores: c })).toBeCloseTo(m, 9);
    }
    expect(coreIncomeMultiplier({ cores: 1e12 })).toBeCloseTo(1e10 + 1, 0);
  });
  it('spending Cores lowers it immediately, lifetime Cores do not matter, the purchase stays', () => {
    const s = withCores(100);
    s.meta.lifetimeCoresEarned = 5_000_000;
    expect(getModifiers(s).coreIncome).toBeCloseTo(2, 9);
    expect(buySkill(s, 'inc_ball').ok).toBe(true); // 1 Core
    expect(getModifiers(s).coreIncome).toBeCloseTo(1.99, 9);
    expect(s.meta.skillRanks.inc_ball).toBe(1);
    expect(s.meta.lifetimeCoresEarned).toBe(5_000_000);
    expect(s.meta.lifetimeCoresSpent).toBe(1);
  });
  it('Rebirth adds to available and lifetime Cores', () => {
    const s = newState(0);
    s.run.cashEarned = s.meta.currentThreshold * 4; s.run.playSeconds = 100;
    const r = performPrestige(s, 1)!;
    expect(s.meta.cores).toBe(r.cores);
    expect(s.meta.lifetimeCoresEarned).toBe(r.cores);
    expect(r.incomeBonusAfter).toBeCloseTo(1 + 0.01 * r.cores, 9);
  });
  it('next-Core cash requirement is exact with the Core Rewards multiplier and rounding', () => {
    const s = newState(0);
    s.meta.skillRanks = { inc_core: 3 }; s.meta.prestiges = 1;
    s.meta.currentThreshold = 15_000_000;
    for (const mult of [1, 1.3]) {
      void mult;
      s.run.cashEarned = s.meta.currentThreshold * 3.7;
      const p = nextCoreProgress(s);
      const need = earningsForCores(s, p.next);
      s.run.cashEarned = need * 1.0000001;
      expect(prestigeReward(s)).toBeGreaterThanOrEqual(p.next);
      s.run.cashEarned = need * 0.9999;
      expect(prestigeReward(s)).toBeLessThan(p.next);
    }
  });
});

describe('v0.2.3 Core purchase confirmation', () => {
  it('requires confirmation strictly above 10% of available Cores', () => {
    expect(CONFIRM_FRACTION).toBe(0.1);
    // inc_ball rank 1 costs 1 Core: 1/10 = exactly 10% -> no confirmation; 1/9 > 10% -> confirmation
    expect(previewPurchase(withCores(10), 'inc_ball')!.needsConfirm).toBe(false);
    expect(previewPurchase(withCores(9), 'inc_ball')!.needsConfirm).toBe(true);
    expect(previewPurchase(withCores(1000), 'inc_ball')!.needsConfirm).toBe(false);
  });
  it('preview numbers: remaining, fraction, multipliers and passive reduction', () => {
    const s = withCores(1000);
    s.meta.skillRanks = { hs_cash: 1, hs_balls: 1, hs_pads: 1, hs_tier: 2 };
    const pv = previewPurchase(s, 'hs_tier')!; // rank 3 costs 1,250 > 1,000 -> unaffordable
    expect(pv.cost).toBe(1250); expect(pv.canBuy).toBe(false);
    const s2 = withCores(5000);
    s2.meta.skillRanks = { hs_cash: 1, hs_balls: 1, hs_pads: 1, hs_tier: 2 };
    const p2 = previewPurchase(s2, 'hs_tier')!;
    expect(p2.canBuy).toBe(true);
    expect(p2.fraction).toBeCloseTo(0.25, 9);
    expect(p2.remaining).toBe(3750);
    expect(p2.multBefore).toBeCloseTo(51, 9); expect(p2.multAfter).toBeCloseTo(38.5, 9);
    expect(p2.passiveReduction).toBeCloseTo(1 - 38.5 / 51, 9);
    expect(p2.timing).toBe('nextRun');
  });
  it('unaffordable purchases are never allowed and never change state', () => {
    const s = withCores(0);
    expect(previewPurchase(s, 'inc_ball')!.canBuy).toBe(false);
    expect(buySkill(s, 'inc_ball')).toEqual({ ok: false, reason: 'funds' });
    expect(s.meta.cores).toBe(0);
  });
  it('a confirmation bound to the displayed rank cannot buy twice (duplicate taps / stale dialog)', () => {
    const s = withCores(100);
    const rank = previewPurchase(s, 'inc_ball')!.rank;
    expect(buySkill(s, 'inc_ball', rank).ok).toBe(true);
    expect(buySkill(s, 'inc_ball', rank)).toEqual({ ok: false, reason: 'stale' });
    expect(s.meta.skillRanks.inc_ball).toBe(1);
    expect(s.meta.cores).toBe(99);
  });
  it('revalidates affordability at confirmation time', () => {
    const s = withCores(2);
    const rank = previewPurchase(s, 'inc_ball')!.rank;
    s.meta.cores = 0; // balance changed while the dialog was open
    expect(buySkill(s, 'inc_ball', rank)).toEqual({ ok: false, reason: 'funds' });
  });
});

describe('v0.2.3 early purchase prices', () => {
  it('ball price is ceil(10 × 1.25^paid purchases)', () => {
    const s = newState(0);
    expect(CONFIG.balls.baseCost).toBe(10);
    expect(priceBall(s)).toBe(10);
    s.ballsPurchased = 1; expect(priceBall(s)).toBe(13);
    s.ballsPurchased = 4; expect(priceBall(s)).toBe(Math.ceil(10 * Math.pow(1.25, 4)));
  });
  it('starting balls from skills are not paid purchases; Rebirth resets the counter', () => {
    const s = newState(0);
    s.meta.prestiges = 1; s.meta.skillRanks = { hs_cash: 1, hs_balls: 3 };
    s.run.cashEarned = s.meta.currentThreshold; s.run.playSeconds = 10;
    expect(startingLoadout(s).ballCount).toBeGreaterThan(1);
    s.ballsPurchased = 9;
    performPrestige(s, 1);
    expect(s.ballsPurchased).toBe(0);
    expect(priceBall(s)).toBe(10);
  });
  it('merge price (v0.3.3) is per source tier: the T3 pair is chosen when affordable and only the Gold counter rises', () => {
    expect(mergeCost(1)).toBe(25); expect(mergeCost(1, 1)).toBe(Math.ceil(25 * CONFIG.merge.stages[0].countGrowth));
    const s = newState(0);
    s.cash = 1e6; s.balls = [{ id: 1, tier: 3 }, { id: 2, tier: 3 }, { id: 3, tier: 1 }, { id: 4, tier: 1 }]; s.nextBallId = 5;
    expect(nextMergeCost(s)).toBe(mergeCost(3));
    expect(mergeBest(s)!.tier).toBe(4); // highest eligible affordable pair (T3+T3 -> T4) first
    expect(s.tierMergeCounts[2]).toBe(1); expect(nextMergeCost(s)).toBe(25); // only the Standard pair is left, still at its base price
    expect(mergeTier(s, 2)).toBeNull(); // no pair -> no charge
    expect(s.tierMergeCounts[1]).toBe(0);
  });
  it('the first additional pad costs $100', () => {
    const s = newState(0); s.cash = 1e6;
    expect(pricePad(s)).toBe(100);
    expect(buyPad(s)).toBeGreaterThan(0);
    expect(s.cash).toBe(1e6 - 100);
    expect(buyBall(s)).toBeTruthy();
  });
});

describe('v0.2.3 first-merge tutorial flag and save v5', () => {
  it('fresh saves show the tutorial; the flag persists through Rebirth and save/load', () => {
    const s = newState(0);
    expect(s.flags.mergeTutorialSeen).toBe(false);
    s.flags.mergeTutorialSeen = true;
    s.run.cashEarned = s.meta.currentThreshold; s.run.playSeconds = 10;
    performPrestige(s, 1);
    expect(s.flags.mergeTutorialSeen).toBe(true);
    expect(deserialize(serialize(s)).flags.mergeTutorialSeen).toBe(true);
  });
  it('v4 saves migrate directly: veterans do not get the tutorial, new players do', () => {
    const base: any = JSON.parse(JSON.stringify(newState(1)));
    delete base.flags; base.version = 4;
    const fresh = deserialize(JSON.stringify({ v: 4, savedAt: 1, state: base }));
    expect(fresh.flags.mergeTutorialSeen).toBe(false);
    base.lifetime.merges = 3;
    expect(deserialize(JSON.stringify({ v: 4, savedAt: 1, state: base })).flags.mergeTutorialSeen).toBe(true);
    expect(PRESTIGE.threshold).toBe(5_000_000); // v0.3 Box calibration (v0.2.3: 15M)
  });
});
