/**
 * Double Hit — EVALUATION PROTOTYPE (v0.3.1), kept only for the v0.3.1 regression tests. The shipped implementation (v0.3.2) is in src/core/economy.ts (chance, expectation), src/core/actions.ts (recordHit, rollDoubleHit) and src/game.ts.
 *
 * Definition used for the benchmark: every qualifying pad hit (after the existing speed, per-pad cooldown and cross-pad rules) pays
 * out once as before; with probability p it pays the SAME amount a second time ("echo"). It is an economic effect, not a second
 * physical collision. Interaction rules:
 *  - critical hits stay separate: the echo copies the amount of the primary payout, including its critical result, so the expected
 *    income factor is exactly (1 + p) × (1 + critChance × (critMultiplier − 1)); nothing else changes;
 *  - statistics: the primary payout counts as one hit / one crit / one "biggest hit" candidate; echoes are counted in their own tally;
 *  - offline: the saved representative rate is measured from earned cash, so echoes are already inside it; no extra offline term;
 *  - the simulator multiplies hits-per-second income by (1 + p).
 */
export const DOUBLE_HIT = { perLevel: 0.01, maxChance: 0.5 } as const;

export function doubleHitChance(level: number, skillAdd = 0): number {
  return Math.min(DOUBLE_HIT.maxChance, Math.max(0, DOUBLE_HIT.perLevel * level + skillAdd));
}

/** payout of one qualifying hit whose primary value is `value`, given a uniform random draw in [0, 1) */
export function payoutWithDoubleHit(value: number, p: number, draw: number): { total: number; echo: boolean } {
  const echo = draw < p;
  return { total: echo ? value * 2 : value, echo };
}

export function expectedDoubleHitFactor(p: number): number { return 1 + p; }
