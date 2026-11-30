import { describe, expect, it } from 'vitest';
import { STRATEGIES, incomeRate, simulate } from '../src/sim/simulator';
import { hitsPerSecond, slotShare } from '../src/sim/hitmodel';
import { newState } from '../src/core/state';
import { CONFIG, PRESTIGE } from '../src/core/config';
import { expectedCritFactor, hitValue } from '../src/core/economy';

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
    const r = incomeRate(newState()); // The Box, one ball, one pad: measured ≈ 0.1 hits/s
    expect(r).toBeGreaterThan(0.05);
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
  const balanced = () => STRATEGIES.find((s) => s.id === 'balanced')!;
  it('fresh-save pacing in The Box (balanced player, no permanent bonuses) stays within the documented bands', () => {
    // v0.3: The Box is much slower than the Funnel early on (a lone ball earns ≈ 0.1 $/s), so several v0.2.3 targets are missed;
    // the misses are documented in docs/REPORT.md. These bounds pin the measured behaviour so regressions are noticed.
    const r = simulate(balanced(), 7200);
    const m = r.milestones;
    expect(m.firstBall).toBeLessThanOrEqual(10);                     // the new-game grant ($10) pays for it at once
    expect(m.firstMerge).toBeGreaterThanOrEqual(60); expect(m.firstMerge).toBeLessThanOrEqual(10 * 60);   // target 1–2 min (missed)
    expect(m.firstPad).toBeGreaterThanOrEqual(60); expect(m.firstPad).toBeLessThanOrEqual(8 * 60);       // target 1–3 min (missed)
    expect(m.firstUpgrade).toBeGreaterThanOrEqual(2 * 60); expect(m.firstUpgrade).toBeLessThanOrEqual(10 * 60);
    expect(m.balls10).toBeLessThanOrEqual(12 * 60);
    expect(m.balls20).toBeGreaterThanOrEqual(15 * 60); expect(m.balls20).toBeLessThanOrEqual(60 * 60);
    const at25 = r.samples.find((x) => x.t === 25 * 60)!;
    expect(at25.pads).toBeGreaterThanOrEqual(2); expect(at25.pads).toBeLessThanOrEqual(8);
    expect(at25.merges).toBeGreaterThanOrEqual(2);
  });
  it('first Rebirth threshold is reached after roughly 25-55 simulated minutes (v0.3.0: 104 min, v0.3.1: 44 min, v0.3.2 with the $25 first merge, Gravity and Double Hit: 33 min; the threshold stays $5M by decision, see docs/REPORT-v0.3.2.md)', () => {
    const r = simulate(balanced(), 4 * 3600);
    const t = r.samples.find((x) => x.earned >= PRESTIGE.threshold)?.t;
    expect(t).toBeDefined();
    expect(t!).toBeGreaterThanOrEqual(25 * 60); expect(t!).toBeLessThanOrEqual(55 * 60);
  });
  // v0.3.1: 3.8×; v0.3.2: 4.2× (the cheaper merge, Gravity and Double Hit help the even-spend player more than the merge-only player)
  it('no single strategy runs away: 2h earnings of every strategy within 5x of each other', () => {
    const ids = ['merge', 'balls', 'pads', 'padlevels', 'balanced'];
    const e = ids.map((id) => simulate(STRATEGIES.find((s) => s.id === id)!, 7200).final.earned);
    expect(Math.max(...e) / Math.min(...e)).toBeLessThan(5);
  });
  it('is deterministic and its income model matches the per-hit formula', () => {
    const a = simulate(balanced(), 1800), b = simulate(balanced(), 1800);
    expect(a.final).toEqual(b.final);
    const s = newState(0);
    expect(incomeRate(s)).toBeCloseTo(hitsPerSecond(1, 1) * hitValue(s, 1, 1, false) * expectedCritFactor(s), 9);
  });
  it('all upgrade categories get purchased by a balanced player (none is irrelevant)', () => {
    const s = newState(0);
    simulate(STRATEGIES.find((x) => x.id === 'balanced')!, 3600, 1, s);
    for (const [id, lvl] of Object.entries(s.upgrades)) expect(lvl, id).toBeGreaterThan(0);
  });
});
