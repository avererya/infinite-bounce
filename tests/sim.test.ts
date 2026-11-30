import { describe, expect, it } from 'vitest';
import { STRATEGIES, incomeRate, simulate } from '../src/sim/simulator';
import { hitsPerSecond, slotShare } from '../src/sim/hitmodel';
import { newState } from '../src/core/state';
import { CONFIG } from '../src/core/config';

describe('hit model', () => {
  it('is monotonic-ish in balls and pads and interpolates', () => {
    expect(hitsPerSecond(0, 3)).toBe(0);
    expect(hitsPerSecond(20, 5)).toBeGreaterThan(hitsPerSecond(5, 5));
    expect(hitsPerSecond(50, 11)).toBeGreaterThan(hitsPerSecond(50, 1));
    const mid = hitsPerSecond(15, 4);
    expect(mid).toBeGreaterThan(hitsPerSecond(12, 4) * 0.99);
    expect(mid).toBeLessThan(hitsPerSecond(20, 4) * 1.01);
  });
  it('slot shares sum to 1', () => {
    for (let p = 1; p <= 11; p++) expect(slotShare(p).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 2);
  });
});

describe('economy simulator', () => {
  it('starting income is positive but modest', () => {
    const r = incomeRate(newState());
    expect(r).toBeGreaterThan(0.1);
    expect(r).toBeLessThan(3);
  });
  for (const st of STRATEGIES) {
    it(`strategy "${st.id}" runs 30 simulated minutes without invalid state`, () => {
      const s = newState(0);
      const r = simulate(st, 30 * 60, 1, s);
      expect(Number.isFinite(r.final.earned)).toBe(true);
      expect(s.cash).toBeGreaterThanOrEqual(0);
      expect(s.balls.length).toBeLessThanOrEqual(CONFIG.balls.capacity);
      expect(r.final.earned).toBeGreaterThan(0);
    });
  }
  it('early pacing targets: first upgrade and first ball arrive quickly', () => {
    const bal = simulate(STRATEGIES.find((s) => s.id === 'balanced')!, 600);
    expect(bal.milestones.firstUpgrade).toBeLessThanOrEqual(30);
    expect(bal.milestones.firstBall).toBeGreaterThanOrEqual(10);
    expect(bal.milestones.firstBall).toBeLessThanOrEqual(45);
    expect(bal.milestones.firstPad).toBeLessThanOrEqual(180);
  });
  it('all upgrade categories get purchased by a balanced player (none is irrelevant)', () => {
    const s = newState(0);
    simulate(STRATEGIES.find((x) => x.id === 'balanced')!, 3600, 1, s);
    for (const [id, lvl] of Object.entries(s.upgrades)) expect(lvl, id).toBeGreaterThan(0);
  });
});
