import { CONFIG, UPGRADE_IDS, type UpgradeId } from './config';
import {
  ballCapacity, priceBall, priceMerge, pricePad, pricePadUpgrade, priceUpgrade, stateDoubleHitChance, upgradeMaxLevel,
} from './economy';
import { type GameState, type Stats } from './state';
import { discoverTier, padCapacity } from './chamberlogic';
import { MAX_AMOUNT, addAmount, subtractAmount } from './numeric';

/** All state mutations go through these pure-ish functions (also used by the headless sim). */

function bumpBoth(s: GameState, f: (st: Stats) => void) { f(s.lifetime); f(s.run); }
function noteTier(s: GameState, tier: number) {
  bumpBoth(s, (st) => { st.highestTier = Math.max(st.highestTier, tier); });
}

export function canAfford(s: GameState, cost: number): boolean {
  return Number.isFinite(cost) && s.cash >= cost;
}

function spend(s: GameState, cost: number): boolean {
  if (!(cost >= 0) || !Number.isFinite(cost) || s.cash < cost) return false;
  s.cash = subtractAmount(s.cash, cost); // precision rule: never free at huge balances (src/core/numeric.ts)
  return true;
}

/** Largest value cash / earnings are allowed to reach (re-exported from numeric.ts). */
export { MAX_AMOUNT };

export function addCash(s: GameState, amount: number): void {
  if (!(amount > 0) || !Number.isFinite(amount)) return;
  s.cash = addAmount(s.cash, amount);
  bumpBoth(s, (st) => { st.cashEarned = addAmount(st.cashEarned, amount); });
}

/**
 * One qualifying pad collision. `amount` is the payout of the collision (already including its critical multiplier);
 * `double` = the Double Hit roll succeeded, so the same amount is paid a second time. Physical statistics (hits, crits) count the
 * collision once; Double Hits have their own counter; cash, earnings and the biggest-hit record use the actual total payout.
 * Returns the total paid.
 */
export function recordHit(s: GameState, amount: number, crit: boolean, double = false): number {
  const total = double ? amount * 2 : amount;
  addCash(s, total);
  bumpBoth(s, (st) => {
    st.hits++;
    if (crit) st.crits++;
    if (double) st.doubleHits++;
    st.biggestHit = Math.max(st.biggestHit, total);
  });
  return total;
}

/** Double Hit roll for one qualifying collision (a uniform draw in [0, 1)); never recursive: one roll per collision */
export function rollDoubleHit(s: GameState, draw: number): boolean {
  return draw < stateDoubleHitChance(s);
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

/**
 * The merge the one-tap Merge button (and, from v0.4, Auto Merge) will perform. v0.3.3 tier-based pricing:
 * - 'ready': the HIGHEST-tier matching pair the player can afford right now (unaffordable higher pairs never block a cheaper one);
 * - 'poor': no pair is affordable; `tier`/`cost` describe the CHEAPEST matching pair (what the player is saving for);
 * - 'none': no matching pair below the maximum tier.
 * `cost` is exactly what executeMerge will charge for this plan.
 */
export type MergePlan =
  | { kind: 'ready'; tier: number; cost: number }
  | { kind: 'poor'; tier: number; cost: number }
  | { kind: 'none' };

/** every mergeable pair tier with its current price (ascending tier); shared by planMerge, the UI and the simulator */
export function mergeOptions(s: GameState): Array<{ tier: number; pairs: number; cost: number }> {
  return mergeablePairs(s).map((p) => ({ ...p, cost: priceMerge(s, p.tier) }));
}

export function planMerge(s: GameState): MergePlan {
  const opts = mergeOptions(s);
  if (opts.length === 0) return { kind: 'none' };
  for (let i = opts.length - 1; i >= 0; i--) if (canAfford(s, opts[i].cost)) return { kind: 'ready', tier: opts[i].tier, cost: opts[i].cost };
  let cheap = opts[0];
  for (const o of opts) if (o.cost < cheap.cost) cheap = o;
  return { kind: 'poor', tier: cheap.tier, cost: cheap.cost };
}

export interface MergeResult { removed: [number, number]; created: number; tier: number; cost: number }

/**
 * Merge two balls of SOURCE `tier` into one of tier + 1 for that tier's current price. The single transaction path for every merge.
 * Revalidates everything at execution time: tier mergeable, a matching pair present, price finite and affordable, and (when the
 * caller passes the price it showed) the price unchanged. Only a successful merge deducts cash and increments that tier's counter
 * plus the run/lifetime merge statistics. Never touches ball purchase-cost scaling.
 */
export function mergeTier(s: GameState, tier: number, expectedCost?: number): MergeResult | null {
  if (!Number.isInteger(tier) || tier >= CONFIG.tiers.maxTier || tier < 1) return null;
  const idxs: number[] = [];
  for (let i = 0; i < s.balls.length && idxs.length < 2; i++) if (s.balls[i].tier === tier) idxs.push(i);
  if (idxs.length < 2) return null;
  const cost = priceMerge(s, tier);
  if (expectedCost !== undefined && cost !== expectedCost) return null; // the shown price is stale: never charge a different amount
  if (!canAfford(s, cost) || !spend(s, cost)) return null;
  const a = s.balls[idxs[0]], b = s.balls[idxs[1]];
  s.balls.splice(idxs[1], 1);
  s.balls.splice(idxs[0], 1);
  const id = s.nextBallId++;
  s.balls.push({ id, tier: tier + 1 });
  while (s.tierMergeCounts.length < tier) s.tierMergeCounts.push(0);
  s.tierMergeCounts[tier - 1] = (s.tierMergeCounts[tier - 1] || 0) + 1;
  bumpBoth(s, (st) => { st.merges++; });
  noteTier(s, tier + 1);
  discoverTier(s.meta, tier + 1);
  return { removed: [a.id, b.id], created: id, tier: tier + 1, cost };
}

/**
 * Execute a plan produced by planMerge (possibly on an earlier frame). Only a 'ready' plan whose pair still exists and whose price is
 * still exactly the planned price is performed; otherwise nothing happens (the caller re-plans and redraws).
 */
export function executeMerge(s: GameState, plan: MergePlan): MergeResult | null {
  return plan.kind === 'ready' ? mergeTier(s, plan.tier, plan.cost) : null;
}

/** price shown on the Merge button: the planned pair's price (Infinity when there is no pair) */
export function nextMergeCost(s: GameState): number {
  const p = planMerge(s);
  return p.kind === 'none' ? Infinity : p.cost;
}

/** One press of the Merge button: plan now, then perform exactly that one merge (highest affordable matching pair). */
export function mergeBest(s: GameState): MergeResult | null {
  return executeMerge(s, planMerge(s));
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
