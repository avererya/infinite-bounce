import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/core/config';
import { claimOffline, computeOffline } from '../src/core/offline';
import { RateTracker, representativeRate } from '../src/core/rate';
import { deserialize, serialize } from '../src/core/save';
import { newState } from '../src/core/state';

const H = 3600 * 1000;
function withRate(rate: number, last = 0) {
  const s = newState(last);
  // history long enough that the bias-corrected EMA equals `rate`
  s.rate = { ema: rate * (1 - Math.pow(1 - (1 - Math.exp(-1 / CONFIG.offline.emaTauSeconds)), 1200)), seconds: 1200 };
  return s;
}

describe('representative rate', () => {
  it('is zero without enough history', () => {
    expect(representativeRate({ ema: 5, seconds: 0 })).toBe(0);
    expect(representativeRate({ ema: 5, seconds: CONFIG.offline.minHistorySeconds - 1 })).toBe(0);
  });
  it('converges to a steady income and ignores one-second spikes', () => {
    const t = new RateTracker({ ema: 0, seconds: 0 });
    for (let i = 0; i < 600; i++) t.tick(1, 10);
    expect(representativeRate(t.state)).toBeCloseTo(10, 1);
    t.tick(1, 10_000); // single spike
    const after = representativeRate(t.state);
    expect(after).toBeLessThan(10 + 10_000 / 60 * 1.01);
    expect(after).toBeLessThan(200); // far below the spike itself
  });
  it('bias correction gives sane value for short histories', () => {
    const t = new RateTracker({ ema: 0, seconds: 0 });
    for (let i = 0; i < 45; i++) t.tick(1, 4);
    expect(representativeRate(t.state)).toBeCloseTo(4, 1);
  });
  it('HUD rolling average', () => {
    const t = new RateTracker({ ema: 0, seconds: 0 });
    for (let i = 0; i < 20; i++) t.tick(1, 7);
    expect(t.perSecond).toBeCloseTo(7, 5);
  });
});

describe('offline earnings', () => {
  it('pays rate × efficiency × time', () => {
    const s = withRate(100);
    const r = computeOffline(s, 1 * H);
    expect(r.awarded).toBe(true);
    expect(r.earnings).toBeCloseTo(100 * 3600 * CONFIG.offline.efficiency, 3);
    expect(r.efficiency).toBe(0.5);
  });
  it('caps at the maximum offline duration', () => {
    const s = withRate(10);
    const r = computeOffline(s, 100 * H);
    expect(r.capped).toBe(true);
    expect(r.eligibleSeconds).toBe(CONFIG.offline.maxHours * 3600);
    expect(r.earnings).toBeCloseTo(10 * CONFIG.offline.maxHours * 3600 * 0.5, 3);
  });
  it('ignores very short absences', () => {
    const r = computeOffline(withRate(10), 5 * 1000);
    expect(r.awarded).toBe(false);
    expect(r.reason).toBe('too-short');
  });
  it('gives nothing without income history', () => {
    const r = computeOffline(newState(0), 2 * H);
    expect(r.awarded).toBe(false);
    expect(r.reason).toBe('no-history');
  });
  it('handles negative elapsed time (clock moved back)', () => {
    const s = withRate(10, 5 * H);
    const r = computeOffline(s, 1 * H);
    expect(r.awarded).toBe(false);
    expect(r.reason).toBe('negative-time');
    const cash = s.cash;
    claimOffline(s, 1 * H);
    expect(s.cash).toBe(cash);
    expect(s.lastActive).toBe(1 * H); // reset so the gap can't be claimed later
  });
  it('cannot be claimed twice', () => {
    const s = withRate(50);
    const first = claimOffline(s, 2 * H);
    expect(first.awarded).toBe(true);
    const cash = s.cash;
    const second = claimOffline(s, 2 * H + 1000);
    expect(second.awarded).toBe(false);
    expect(s.cash).toBe(cash);
  });
  it('cannot be claimed twice across a reload (persisted immediately)', () => {
    const s = withRate(50);
    claimOffline(s, 2 * H);
    const persisted = serialize(s); // game persists right after claiming
    const reloaded = deserialize(persisted, 2 * H + 2000);
    const again = claimOffline(reloaded, 2 * H + 2000);
    expect(again.awarded).toBe(false);
    expect(reloaded.cash).toBe(s.cash);
  });
  it('credits both run and lifetime stats', () => {
    const s = withRate(20);
    const r = claimOffline(s, 1 * H);
    expect(s.cash).toBeCloseTo(r.earnings);
    expect(s.run.cashEarned).toBeCloseTo(r.earnings);
    expect(s.lifetime.cashEarned).toBeCloseTo(r.earnings);
  });
  it('rejects non-finite timestamps', () => {
    const s = withRate(10);
    s.lastActive = NaN;
    expect(computeOffline(s, 1 * H).awarded).toBe(false);
  });
});

describe('earnings accounting (run vs lifetime)', () => {
  it('every income source (hits, crits, offline) is recorded identically in run and lifetime', async () => {
    const { recordHit } = await import('../src/core/actions');
    const { claimOffline } = await import('../src/core/offline');
    const { newState } = await import('../src/core/state');
    const s = newState(0);
    s.lifetime.cashEarned = 1000; // previous runs
    for (let i = 0; i < 500; i++) recordHit(s, 0.1 + i * 1.37, i % 7 === 0);
    s.rate = { ema: 25, seconds: 600 };
    s.lastActive = 0;
    const r = claimOffline(s, 3600 * 1000);
    expect(r.awarded).toBe(true);
    expect(s.lifetime.cashEarned - 1000).toBeCloseTo(s.run.cashEarned, 6);
    expect(s.lifetime.cashEarned).toBeGreaterThanOrEqual(s.run.cashEarned);
    expect(s.lifetime.hits).toBe(s.run.hits);
  });
});
