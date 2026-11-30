import { CONFIG, UPGRADE_IDS, type UpgradeId } from './config';
import {
  ballCapacity, priceBall, priceMerge, pricePad, pricePadUpgrade, priceUpgrade, upgradeMaxLevel,
} from './economy';
import { type GameState, type Stats } from './state';
import { discoverTier, padCapacity } from './chamberlogic';

/** All state mutations go through these pure-ish functions (also used by the headless sim). */

function bumpBoth(s: GameState, f: (st: Stats) => void) { f(s.lifetime); f(s.run); }
function noteTier(s: GameState, tier: number) {
  bumpBoth(s, (st) => { st.highestTier = Math.max(st.highestTier, tier); });
}

export function canAfford(s: GameState, cost: number): boolean {
  return Number.isFinite(cost) && s.cash >= cost;
}

function spend(s: GameState, cost: number): boolean {
  if (!(cost >= 0) || s.cash < cost) return false;
  s.cash = Math.max(0, s.cash - cost);
  return true;
}

/** Largest value cash / earnings are allowed to reach. Far below Number.MAX_VALUE (≈1.8e308) so sums can never overflow to Infinity. */
export const MAX_AMOUNT = 1e300;

export function addCash(s: GameState, amount: number): void {
  if (!(amount > 0) || !Number.isFinite(amount)) return;
  s.cash = Math.min(MAX_AMOUNT, s.cash + amount);
  bumpBoth(s, (st) => { st.cashEarned = Math.min(MAX_AMOUNT, st.cashEarned + amount); });
}

export function recordHit(s: GameState, amount: number, crit: boolean): void {
  addCash(s, amount);
  bumpBoth(s, (st) => {
    st.hits++;
    if (crit) st.crits++;
    st.biggestHit = Math.max(st.biggestHit, amount);
  });
}

// ----- balls -----
export function nextBallCost(s: GameState): number { return priceBall(s); }
export function ballsFull(s: GameState): boolean { return s.balls.length >= ballCapacity(s); }

export function buyBall(s: GameState): number | null {
  if (ballsFull(s)) return null;
  if (!spend(s, nextBallCost(s))) return null;
  const id = s.nextBallId++;
  s.balls.push({ id, tier: 1 });
  s.ballsPurchased++;
  bumpBoth(s, (st) => { st.ballsBought++; });
  return id;
}

/** counts of balls per tier */
export function tierCounts(s: GameState): Map<number, number> {
  const m = new Map<number, number>();
  for (const b of s.balls) m.set(b.tier, (m.get(b.tier) ?? 0) + 1);
  return m;
}

export function mergeablePairs(s: GameState): Array<{ tier: number; pairs: number }> {
  const out: Array<{ tier: number; pairs: number }> = [];
  for (const [tier, n] of tierCounts(s)) {
    if (n >= 2 && tier < CONFIG.tiers.maxTier) out.push({ tier, pairs: Math.floor(n / 2) });
  }
  return out.sort((a, b) => a.tier - b.tier);
}

export type MergePlan =
  | { kind: 'ready'; tier: number; cost: number }
  | { kind: 'poor'; tier: number; cost: number }
  | { kind: 'none' };

/**
 * The merge the one-tap Merge button will perform: the highest-tier matching pair.
 * Every merge costs the same at a given point in the run, so there is no cheaper fallback:
 * 'ready' if affordable, 'poor' if not, 'none' if no pair exists.
 */
export function planMerge(s: GameState): MergePlan {
  const pairs = mergeablePairs(s);
  if (pairs.length === 0) return { kind: 'none' };
  const tier = pairs[pairs.length - 1].tier;
  const cost = priceMerge(s);
  return { kind: canAfford(s, cost) ? 'ready' : 'poor', tier, cost };
}

export interface MergeResult { removed: [number, number]; created: number; tier: number; cost: number }

/**
 * Merge two balls of `tier` into one of tier+1 for the current cumulative merge price.
 * Only a successful merge increments the run merge counter. Does not touch ball purchase-cost scaling.
 */
export function mergeTier(s: GameState, tier: number): MergeResult | null {
  if (tier >= CONFIG.tiers.maxTier || tier < 1) return null;
  const idxs: number[] = [];
  for (let i = 0; i < s.balls.length && idxs.length < 2; i++) if (s.balls[i].tier === tier) idxs.push(i);
  if (idxs.length < 2) return null;
  const cost = priceMerge(s);
  if (!canAfford(s, cost) || !spend(s, cost)) return null;
  const a = s.balls[idxs[0]], b = s.balls[idxs[1]];
  s.balls.splice(idxs[1], 1);
  s.balls.splice(idxs[0], 1);
  const id = s.nextBallId++;
  s.balls.push({ id, tier: tier + 1 });
  s.runMergeCount++;
  bumpBoth(s, (st) => { st.merges++; });
  noteTier(s, tier + 1);
  discoverTier(s.meta, tier + 1);
  return { removed: [a.id, b.id], created: id, tier: tier + 1, cost };
}

/** One press of the Merge button: performs exactly one merge of the highest-tier pair, if affordable. */
export function mergeBest(s: GameState): MergeResult | null {
  const plan = planMerge(s);
  return plan.kind === 'ready' ? mergeTier(s, plan.tier) : null;
}

// ----- pads -----
export function padsFull(s: GameState): boolean { return s.padLevels.length >= padCapacity(s); }
export function nextPadCost(s: GameState): number { return pricePad(s); }

export function buyPad(s: GameState): number | null {
  if (padsFull(s)) return null;
  if (!spend(s, nextPadCost(s))) return null;
  s.padLevels.push(1);
  bumpBoth(s, (st) => { st.padsBought++; });
  return s.padLevels.length - 1;
}

/** lowest-level active pad; ties broken by lowest slot index */
export function lowestPadSlot(s: GameState): number {
  let best = 0;
  for (let i = 1; i < s.padLevels.length; i++) if (s.padLevels[i] < s.padLevels[best]) best = i;
  return best;
}

export function upgradePad(s: GameState, slot: number): boolean {
  if (slot < 0 || slot >= s.padLevels.length) return false;
  if (!spend(s, pricePadUpgrade(s, s.padLevels[slot]))) return false;
  s.padLevels[slot]++;
  bumpBoth(s, (st) => { st.padUpgrades++; });
  return true;
}

export function upgradeLowestPad(s: GameState): number | null {
  const slot = lowestPadSlot(s);
  return upgradePad(s, slot) ? slot : null;
}

// ----- regular upgrades -----
export function upgradeAtMax(s: GameState, id: UpgradeId): boolean {
  return s.upgrades[id] >= upgradeMaxLevel(id);
}

export function nextUpgradeCost(s: GameState, id: UpgradeId): number {
  return priceUpgrade(s, id, s.upgrades[id]);
}

/** Total cost to buy `count` levels (bounded by max level). Returns levels & cost. */
export function bulkUpgradeQuote(s: GameState, id: UpgradeId, count: number | 'max'): { levels: number; cost: number } {
  let lvl = s.upgrades[id];
  const max = upgradeMaxLevel(id);
  let cash = s.cash;
  let levels = 0, cost = 0;
  const limit = count === 'max' ? 10000 : count;
  while (levels < limit && lvl < max) {
    const c = priceUpgrade(s, id, lvl);
    if (count === 'max') {
      if (cash < c) break;
      cash -= c;
    }
    cost += c; levels++; lvl++;
  }
  return { levels, cost };
}

export function buyUpgrade(s: GameState, id: UpgradeId, count: number | 'max' = 1): number {
  let bought = 0;
  const limit = count === 'max' ? 10000 : count;
  while (bought < limit && !upgradeAtMax(s, id)) {
    if (!spend(s, nextUpgradeCost(s, id))) break;
    s.upgrades[id]++;
    bought++;
  }
  if (bought) bumpBoth(s, (st) => { st.upgradesBought += bought; });
  return bought;
}

/** Cheapest available regular upgrade (for the sim / hints) */
export function cheapestUpgrade(s: GameState): { id: UpgradeId; cost: number } | null {
  let best: { id: UpgradeId; cost: number } | null = null;
  for (const id of UPGRADE_IDS) {
    if (upgradeAtMax(s, id)) continue;
    const cost = nextUpgradeCost(s, id);
    if (!best || cost < best.cost) best = { id, cost };
  }
  return best;
}
