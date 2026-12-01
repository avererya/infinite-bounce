import {
  addCash, buyBall, mergeBest, nextMergeCost, planMerge, buyPad, buyUpgrade, ballsFull, cheapestUpgrade, lowestPadSlot, mergeTier, mergeablePairs,
  nextBallCost, nextPadCost, nextUpgradeCost, padsFull, upgradeAtMax, upgradePad,
} from '../core/actions';
import { CONFIG, UPGRADE_IDS, tierValue } from '../core/config';
import { expectedCritFactor, expectedDoubleHitFactor, hitMultiplier, mergeCost, padMultiplier, priceMerge, pricePadUpgrade, stateGravityMultiplier } from '../core/economy';
import { cloneState, freshState, type GameState } from '../core/state';
import { skillEffects } from '../core/skills';
import { gravityHitFactor, hitsPerSecond, slotShare, surgeFactor } from './hitmodel';
import { activeEffects } from '../core/abilities';
import { stateCritMultiplier } from '../core/economy';

/**
 * v0.4.0 simulated wall clock (ms). undefined (the default) = no abilities anywhere in the simulator, i.e. exactly the v0.3.3 model.
 * The v0.4.0 simulator (src/sim/v040sim.ts) sets it every simulated second so merges see Merge Madness and incomeRate sees the
 * running abilities.
 */
export const SIM_CLOCK: { now: number | undefined } = { now: undefined };

/**
 * Expected cash/second for a state using the measured physics hit model and the shared economy formulas.
 * Gravity changes the hit RATE (measured factor table, src/core/measured-gravity.ts); crits and Double Hit change the expected PAYOUT.
 */
export function incomeRate(s: GameState, now: number | undefined = SIM_CLOCK.now): number {
  const base = baseIncomeRate(s);
  if (now === undefined || base === 0) return base;
  const fx = activeEffects(s, now);
  let f = fx.incomeMult;
  if (fx.frenzy) f *= stateCritMultiplier(s) / expectedCritFactor(s);
  if (fx.gravityAdd > 0) {
    // Gravity Surge: hit-rate ratio of the combined multiplier vs. the machine's own (both from the v0.4.0 surge benchmark table)
    const n = s.balls.length;
    f *= surgeFactor(stateGravityMultiplier(s, fx), n, s.chamber) / surgeFactor(stateGravityMultiplier(s), n, s.chamber);
  }
  return base * f;
}

/** v0.3.3 income model (no abilities): measured hit rate × gravity factor × mean ball value × pad shares × multipliers × crit × Double Hit */
export function baseIncomeRate(s: GameState): number {
  const n = s.balls.length, p = s.padLevels.length;
  if (n === 0 || p === 0) return 0;
  const hps = hitsPerSecond(n, p, s.chamber) * gravityHitFactor(stateGravityMultiplier(s), n, s.chamber);
  let sum = 0;
  for (const b of s.balls) sum += tierValue(b.tier);
  const meanBall = sum / n;
  const share = slotShare(p, s.chamber);
  const padMean = share.reduce((a, sh, i) => a + sh * padMultiplier(s.padLevels[i]), 0);
  return hps * meanBall * padMean * hitMultiplier(s) * expectedCritFactor(s) * expectedDoubleHitFactor(s);
}

export type Action = { kind: string; run: () => boolean };
export interface Strategy {
  id: string;
  label: string;
  /** perform at most one purchase/merge. Return false when nothing to do (or waiting to save). */
  step(s: GameState): boolean;
  /** clear any per-run memory (called at the start of every simulation) */
  reset?(): void;
}

/** the one-tap Merge button: highest-tier affordable pair, one merge per call */
function mergeLowest(s: GameState): boolean {
  return mergeBest(s, SIM_CLOCK.now) !== null;
}

type Item = 'ball' | 'pad' | 'padUp' | 'upgrade';

function itemInfo(s: GameState, item: Item): { avail: boolean; cost: number; buy: () => boolean } {
  switch (item) {
    case 'ball': return { avail: !ballsFull(s), cost: nextBallCost(s), buy: () => buyBall(s) !== null };
    case 'pad': return { avail: !padsFull(s), cost: nextPadCost(s), buy: () => buyPad(s) !== null };
    case 'padUp': { const slot = lowestPadSlot(s); return { avail: true, cost: pricePadUpgrade(s, s.padLevels[slot]), buy: () => upgradePad(s, slot) }; }
    case 'upgrade': {
      const u = cheapestUpgrade(s);
      return { avail: !!u, cost: u ? u.cost : Infinity, buy: () => !!u && buyUpgrade(s, u.id, 1) > 0 };
    }
  }
}

/** how many seconds of income we are willing to save up for the top-priority item before buying lower ones */
const SAVE_HORIZON = 45;

function priority(id: string, label: string, order: Item[], mergeAlways: boolean): Strategy {
  return {
    id, label,
    step(s) {
      const income = incomeRate(s);
      if (mergeAlways) {
        if (mergeLowest(s)) return true;
        // merge-first: if a pair exists but is not yet affordable, save for it when it is close
        const plan = planMerge(s, SIM_CLOCK.now);
        if (plan.kind === 'poor' && plan.cost - s.cash <= income * SAVE_HORIZON) return false;
      } else {
        if (ballsFull(s) && mergeLowest(s)) return true;
        // focused players still take a merge when it is cheap next to their focus purchase
        // (keeps a crowd of 10+ balls; merges only when it costs under half the top item)
        const top = order.map((it) => itemInfo(s, it)).find((i) => i.avail);
        const plan = planMerge(s, SIM_CLOCK.now);
        if (plan.kind === 'ready' && s.balls.length >= 10 && (!top || plan.cost <= top.cost * 0.5) && mergeLowest(s)) return true;
      }
      let topSeen = false;
      for (const it of order) {
        const info = itemInfo(s, it);
        if (!info.avail) continue;
        if (s.cash >= info.cost) return info.buy();
        if (!topSeen) {
          topSeen = true;
          // top priority: wait for it if it is close, otherwise let cheaper things through
          if (info.cost - s.cash <= income * SAVE_HORIZON) return false;
        }
      }
      return false;
    },
  };
}

/**
 * "Typical player": spreads spending evenly across balls, pads, pad levels, regular upgrades and
 * (once the chamber holds 4+ balls) merges — always buys the category that has had the least
 * cumulative spend. Merges via the one-tap button (highest-tier pair). Merges first if the chamber is full.
 */
const BALANCED_MERGE_AT = 4;
type BItem = Item | 'merge';
function spendShare(): Strategy {
  const spent: Record<BItem, number> = { ball: 0, pad: 0, padUp: 0, upgrade: 0, merge: 0 };
  const items: BItem[] = ['ball', 'pad', 'padUp', 'upgrade', 'merge'];
  const info = (s: GameState, it: BItem) => {
    if (it !== 'merge') return itemInfo(s, it);
    const plan = planMerge(s, SIM_CLOCK.now);
    return { avail: plan.kind !== 'none' && s.balls.length >= BALANCED_MERGE_AT, cost: plan.kind === 'none' ? Infinity : plan.cost, buy: () => mergeBest(s, SIM_CLOCK.now) !== null };
  };
  return {
    id: 'balanced', label: 'Balanced (even spend)',
    reset() { for (const k of items) spent[k] = 0; },
    step(s) {
      if (ballsFull(s)) { const c = nextMergeCost(s, SIM_CLOCK.now); if (mergeLowest(s)) { spent.merge += c; return true; } }
      const order = items.filter((i) => info(s, i).avail).sort((a, b) => spent[a] - spent[b]);
      if (order.length === 0) return false;
      const top = info(s, order[0]);
      if (s.cash < top.cost) {
        // don't stall forever on an expensive category: allow a cheaper one if the top is >60s away
        if (top.cost - s.cash > incomeRate(s) * 60) {
          for (const it of order.slice(1)) {
            const inf = info(s, it);
            if (s.cash >= inf.cost) { const c = inf.cost; if (inf.buy()) spent[it] += c; return true; }
          }
        }
        return false;
      }
      const c = top.cost;
      if (top.buy()) { spent[order[0]] += c; return true; }
      return false;
    },
  };
}

/** Greedy best income-gain-per-cost across everything (merges included, at their cash cost). */
function roi(): Strategy {
  return {
    id: 'roi', label: 'Greedy ROI optimizer (reference)',
    step(s) {
      const base = incomeRate(s);
      type Cand = { cost: number; gain: number; buy: () => boolean };
      const cands: Cand[] = [];
      const gain = (f: (t: GameState) => void) => { const t = cloneState(s); f(t); return incomeRate(t) - base; };
      for (const { tier } of mergeablePairs(s)) {
        const cost = priceMerge(s, tier, SIM_CLOCK.now);
        cands.push({ cost, gain: gain((t) => { t.cash = 1e300; mergeTier(t, tier); }), buy: () => mergeTier(s, tier, undefined, SIM_CLOCK.now) !== null });
      }
      if (!ballsFull(s)) cands.push({ cost: nextBallCost(s), gain: gain((t) => { t.balls.push({ id: 9e6, tier: 1 }); }), buy: () => buyBall(s) !== null });
      if (!padsFull(s)) cands.push({ cost: nextPadCost(s), gain: gain((t) => { t.padLevels.push(1); }), buy: () => buyPad(s) !== null });
      { const slot = lowestPadSlot(s); cands.push({ cost: pricePadUpgrade(s, s.padLevels[slot]), gain: gain((t) => { t.padLevels[slot]++; }), buy: () => upgradePad(s, slot) }); }
      for (const id of UPGRADE_IDS) {
        if (upgradeAtMax(s, id)) continue;
        cands.push({ cost: nextUpgradeCost(s, id), gain: gain((t) => { t.upgrades[id]++; }), buy: () => buyUpgrade(s, id, 1) > 0 });
      }
      let best: Cand | null = null;
      for (const c of cands) if (c.gain > 0 && (!best || c.gain / c.cost > best.gain / best.cost)) best = c;
      if (!best) return false;
      if (s.cash >= best.cost) return best.buy();
      // v0.3.2: do not idle for a far-away best-ratio item while something affordable still pays back (waits at most 60 s of income)
      if (best.cost - s.cash > base * 60) {
        let alt: Cand | null = null;
        for (const c of cands) if (c.gain > 0 && c.cost <= s.cash && (!alt || c.gain / c.cost > alt.gain / alt.cost)) alt = c;
        if (alt) return alt.buy();
      }
      return false;
    },
  };
}

export const STRATEGIES: Strategy[] = [
  priority('balls', 'Prioritize balls', ['ball', 'pad', 'upgrade', 'padUp'], false),
  priority('merge', 'Prioritize merging', ['ball', 'pad', 'upgrade', 'padUp'], true),
  priority('pads', 'Prioritize new pads', ['pad', 'ball', 'padUp', 'upgrade'], false),
  priority('padlevels', 'Prioritize pad levels', ['padUp', 'pad', 'ball', 'upgrade'], false),
  spendShare(),
  roi(),
];

export interface Milestones {
  firstUpgrade?: number; firstBall?: number; firstPad?: number; firstMerge?: number; balls10?: number; balls20?: number;
  tier3?: number; tier4?: number; tier5?: number; tier6?: number; tier7?: number; tier8?: number;
  balls50?: number; allPads?: number; earned1M?: number;
  /** v0.3.2 */
  firstRegular?: number; firstGravity?: number; firstDoubleHit?: number;
  /** v0.3.3: first merge of a Standard / Copper / Gold pair */
  mergeT1?: number; mergeT2?: number; mergeT3?: number;
}

export interface Sample {
  t: number; income: number; earned: number; cash: number; balls: number; highestTier: number;
  merges: number; mergeCost: number; pads: number; padLevels: number[]; padUpgrades: number; upgradesBought: number;
}

export function sampleOf(s: GameState, t: number): Sample {
  return {
    t, income: incomeRate(s), earned: s.run.cashEarned, cash: s.cash, balls: s.balls.length,
    highestTier: s.balls.reduce((a, b) => Math.max(a, b.tier), 1), merges: s.run.merges, mergeCost: nextMergeCost(s),
    pads: s.padLevels.length, padLevels: [...s.padLevels], padUpgrades: s.run.padUpgrades, upgradesBought: s.run.upgradesBought,
  };
}

/**
 * Cash spent on merges this run, by source tier (MATHEMATICAL from the per-tier counters: within a run the Merge Discount cannot change,
 * so merge k of tier t cost exactly mergeCost(t, k, discount)).
 */
export function mergeSpendByTier(s: GameState): Record<number, number> {
  const out: Record<number, number> = {};
  const d = 1 - skillEffects(s.meta).mergeDiscount;
  s.tierMergeCounts.forEach((n, i) => {
    if (!n) return;
    let sum = 0;
    for (let k = 0; k < n; k++) sum += Math.max(1, mergeCost(i + 1, k, d));
    out[i + 1] = sum;
  });
  return out;
}

export interface SimResult {
  strategy: string; label: string; seconds: number;
  milestones: Milestones;
  final: { cash: number; earned: number; balls: number; pads: number; padLevels: number[]; tiers: Record<number, number>; upgrades: Record<string, number>; income: number; highestTier: number; mergesByTier: number[]; mergeSpend: Record<number, number> };
  samples: Sample[];
}

export function simulate(strategy: Strategy, seconds = 7200, dt = 1, state: GameState = freshState(0)): SimResult {
  strategy.reset?.();
  const s = state;
  const ms: Milestones = {};
  const samples: SimResult['samples'] = [];
  let t = 0;
  while (t < seconds) {
    addCash(s, incomeRate(s) * dt);
    t += dt;
    let guard = 0;
    while (guard++ < 500 && strategy.step(s)) { /* spend */ }
    const mark = (k: keyof Milestones, cond: boolean) => { if (cond && ms[k] === undefined) ms[k] = t; };
    mark('firstUpgrade', s.run.upgradesBought + s.run.padUpgrades > 0);
    mark('firstRegular', s.run.upgradesBought > 0);
    mark('firstGravity', s.upgrades.gravity > 0);
    mark('firstDoubleHit', s.upgrades.doubleHit > 0);
    mark('firstBall', s.run.ballsBought > 0);
    mark('firstPad', s.run.padsBought > 0);
    mark('firstMerge', s.run.merges > 0);
    for (const k of [1, 2, 3]) mark(`mergeT${k}` as keyof Milestones, (s.tierMergeCounts[k - 1] ?? 0) > 0);
    mark('balls10', s.balls.length >= 10);
    mark('balls20', s.balls.length >= 20);
    for (const k of [3, 4, 5, 6, 7, 8]) mark(`tier${k}` as keyof Milestones, s.run.highestTier >= k);
    mark('balls50', s.balls.length >= CONFIG.balls.capacity);
    mark('allPads', padsFull(s));
    mark('earned1M', s.run.cashEarned >= 1e6);
    if (t % 60 === 0) samples.push(sampleOf(s, t));
  }
  const tiers: Record<number, number> = {};
  for (const b of s.balls) tiers[b.tier] = (tiers[b.tier] ?? 0) + 1;
  return {
    strategy: strategy.id, label: strategy.label, seconds, milestones: ms,
    final: { cash: s.cash, earned: s.run.cashEarned, balls: s.balls.length, pads: s.padLevels.length, padLevels: [...s.padLevels], tiers, upgrades: { ...s.upgrades }, income: incomeRate(s), highestTier: s.run.highestTier, mergesByTier: [...s.tierMergeCounts], mergeSpend: mergeSpendByTier(s) },
    samples,
  };
}
