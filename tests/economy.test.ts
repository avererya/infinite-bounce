import { describe, expect, it } from 'vitest';
import { CONFIG, tierDef, tierValue } from '../src/core/config';
import {
  ballCost, ballValueMult, critChance, critMultiplier, getModifiers, hitValue, padCost, padMultiplier, padUpgradeCost, upgradeCost,
  bouncePowerMult, padEfficiencyMult,
} from '../src/core/economy';
import { newState } from '../src/core/state';

describe('tiers', () => {
  it('matches the specified table', () => {
    const expected = [1, 3, 9, 27, 81, 243, 729, 2187];
    expected.forEach((v, i) => expect(tierDef(i + 1).value).toBe(v));
    expect(['Standard', 'Copper', 'Gold', 'Emerald', 'Sapphire', 'Amethyst', 'Ruby', 'Plasma']).toEqual(
      [1, 2, 3, 4, 5, 6, 7, 8].map((t) => tierDef(t).name));
  });
  it('is extensible beyond the tier table', () => {
    expect(tierValue(9)).toBe(6561);
    expect(tierDef(12).name).toBe('Inferno');
    expect(tierDef(12).value).toBe(3 ** 11);
    expect(tierDef(26).name).toBe('Tier 26'); // procedural fallback beyond the table
    expect(tierDef(26).value).toBe(3 ** 25);
  });
});

describe('pad multipliers', () => {
  it('follows 1,2,4,8,16 and extends', () => {
    expect([1, 2, 3, 4, 5].map(padMultiplier)).toEqual([1, 2, 4, 8, 16]);
    expect(padMultiplier(6)).toBe(32);
    expect(padMultiplier(10)).toBe(512);
  });
  it('upgrade price increases with level', () => {
    let prev = 0;
    for (let l = 1; l < 20; l++) { const c = padUpgradeCost(l); expect(c).toBeGreaterThan(prev); prev = c; }
  });
});

describe('costs', () => {
  it('ball cost scales with purchases', () => {
    expect(ballCost(0)).toBe(CONFIG.balls.baseCost);
    expect(ballCost(10)).toBeGreaterThan(ballCost(5));
  });
  it('pad cost scales with pads owned', () => {
    expect(padCost(1)).toBe(CONFIG.pads.baseCost);
    expect(padCost(4)).toBeGreaterThan(padCost(3));
  });
  it('upgrade cost scales with level', () => {
    expect(upgradeCost('ballValue', 5)).toBeGreaterThan(upgradeCost('ballValue', 4));
  });
});

describe('income formula', () => {
  it('base hit = ball × pad × regular × permanent × boost × crit', () => {
    const s = newState();
    expect(hitValue(s, 1, 1, false)).toBe(1);
    expect(hitValue(s, 3, 1, false)).toBe(9);
    expect(hitValue(s, 1, 4, false)).toBe(8);
    expect(hitValue(s, 3, 4, false)).toBe(72);
  });
  it('regular upgrades multiply', () => {
    const s = newState();
    s.upgrades.ballValue = 4;
    s.upgrades.padEfficiency = 2;
    const expected = 3 * 2 * ballValueMult(4) * padEfficiencyMult(2);
    expect(hitValue(s, 2, 2, false)).toBeCloseTo(expected);
  });
  it('crits multiply income only', () => {
    const s = newState();
    expect(hitValue(s, 1, 1, true)).toBe(CONFIG.crit.baseMultiplier);
    s.upgrades.critMultiplier = 5;
    expect(hitValue(s, 1, 1, true)).toBeCloseTo(critMultiplier(5));
  });
  it('future multipliers default to 1', () => {
    const m = getModifiers(newState());
    expect(m.permanentGlobalIncome).toBe(1);
    expect(m.activeBoost).toBe(1);
  });
});

describe('upgrade effects', () => {
  it('crit defaults are 5% and 2x', () => {
    expect(critChance(0)).toBeCloseTo(0.05);
    expect(critMultiplier(0)).toBe(2);
  });
  it('crit chance is capped', () => { expect(critChance(10_000)).toBe(CONFIG.crit.maxChance); });
  it('bounce power is capped to the safe maximum', () => {
    expect(bouncePowerMult(0)).toBe(1);
    expect(bouncePowerMult(1e6)).toBe(CONFIG.physics.maxBouncePower);
  });
});
