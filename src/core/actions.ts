import { CONFIG, UPGRADE_IDS, type UpgradeId } from './config';
import {
  ballCapacity, mergePriceWith, priceBall, priceMerge, pricePad, pricePadUpgrade, priceUpgrade, stateDoubleHitChance, upgradeMaxLevel,
} from './economy';
import { type BulkQty, type GameState, type Stats } from './state';
import { activeEffects } from './abilities';
import { CONFIG as _CFG } from './config';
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

// ----- price at a hypothetical counter (bulk planning; same formulas and discounts as the single purchase) -----
function priceBallAt(s: GameState, purchased: number): number { return priceBall({ ...s, ballsPurchased: purchased }); }
function pricePadAt(s: GameState, active: number): number { return pricePad({ ...s, padLevels: new Array(active).fill(1) }); }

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
export function mergeOptions(s: GameState, now?: number): Array<{ tier: number; pairs: number; cost: number }> {
  return mergeablePairs(s).map((p) => ({ ...p, cost: priceMerge(s, p.tier, now) }));
}

/** `now` = wall clock for running abilities (Merge Madness); omitted = no ability discount (simulator default) */
export function planMerge(s: GameState, now?: number): MergePlan {
  const opts = mergeOptions(s, now);
  if (opts.length === 0) return { kind: 'none' };
  for (let i = opts.length - 1; i >= 0; i--) if (canAfford(s, opts[i].cost)) return { kind: 'ready', tier: opts[i].tier, cost: opts[i].cost };
  let cheap = opts[0];
  for (const o of opts) if (o.cost < cheap.cost) cheap = o;
  return { kind: 'poor', tier: cheap.tier, cost: cheap.cost };
}

export interface MergeResult { removed: [number, number]; created: number; tier: number; cost: number; auto?: boolean }

/**
 * Merge two balls of SOURCE `tier` into one of tier + 1 for that tier's current price. The single transaction path for every merge.
 * Revalidates everything at execution time: tier mergeable, a matching pair present, price finite and affordable, and (when the
 * caller passes the price it showed) the price unchanged. Only a successful merge deducts cash and increments that tier's counter
 * plus the run/lifetime merge statistics. Never touches ball purchase-cost scaling.
 */
export function mergeTier(s: GameState, tier: number, expectedCost?: number, now?: number, auto = false): MergeResult | null {
  if (!Number.isInteger(tier) || tier >= CONFIG.tiers.maxTier || tier < 1) return null;
  const idxs: number[] = [];
  for (let i = 0; i < s.balls.length && idxs.length < 2; i++) if (s.balls[i].tier === tier) idxs.push(i);
  if (idxs.length < 2) return null;
  const madness = activeEffects(s, now).mergeDiscount;
  const cost = mergePriceWith(s, tier, madness);
  if (expectedCost !== undefined && cost !== expectedCost) return null; // the shown price is stale (or Merge Madness ended): never charge a different amount
  if (!canAfford(s, cost) || !spend(s, cost)) return null;
  const fullPrice = madness > 0 ? mergePriceWith(s, tier, 0) : cost;
  const a = s.balls[idxs[0]], b = s.balls[idxs[1]];
  s.balls.splice(idxs[1], 1);
  s.balls.splice(idxs[0], 1);
  const id = s.nextBallId++;
  s.balls.push({ id, tier: tier + 1 });
  while (s.tierMergeCounts.length < tier) s.tierMergeCounts.push(0);
  s.tierMergeCounts[tier - 1] = (s.tierMergeCounts[tier - 1] || 0) + 1;
  bumpBoth(s, (st) => {
    st.merges++;
    if (auto) { st.autoMerges++; st.autoMergeSpend = addAmount(st.autoMergeSpend, cost); }
    if (madness > 0) { st.madnessMerges++; st.madnessSaved = addAmount(st.madnessSaved, Math.max(0, fullPrice - cost)); }
  });
  noteTier(s, tier + 1);
  discoverTier(s.meta, tier + 1);
  return { removed: [a.id, b.id], created: id, tier: tier + 1, cost, ...(auto ? { auto } : {}) };
}

/**
 * Execute a plan produced by planMerge (possibly on an earlier frame). Only a 'ready' plan whose pair still exists and whose price is
 * still exactly the planned price is performed; otherwise nothing happens (the caller re-plans and redraws).
 */
export function executeMerge(s: GameState, plan: MergePlan, now?: number): MergeResult | null {
  return plan.kind === 'ready' ? mergeTier(s, plan.tier, plan.cost, now) : null;
}

/** price shown on the Merge button: the planned pair's price (Infinity when there is no pair) */
export function nextMergeCost(s: GameState, now?: number): number {
  const p = planMerge(s, now);
  return p.kind === 'none' ? Infinity : p.cost;
}

/** One press of the Merge button: plan now, then perform exactly that one merge (highest affordable matching pair). */
export function mergeBest(s: GameState, now?: number): MergeResult | null {
  return executeMerge(s, planMerge(s, now), now);
}

// ----- v0.4.0 Auto Merge -----
/** purchased Auto Merge rank (node idle_automerge) */
export function autoMergeRank(s: GameState): number {
  if (s.meta.prestiges < 1) return 0;
  return Math.min(_CFG.autoMerge.intervals.length, Math.max(0, Math.floor(s.meta.skillRanks.idle_automerge ?? 0)));
}
/** seconds between automatic merge attempts at the current rank (Infinity when locked) */
export function autoMergeInterval(s: GameState): number {
  const r = autoMergeRank(s);
  return r > 0 ? _CFG.autoMerge.intervals[r - 1] : Infinity;
}

export type AutoMergeWait = 'locked' | 'disabled' | 'min-balls' | 'no-pairs' | 'max-tier' | 'cash' | 'reserve';
export type AutoMergePlan = { kind: 'ready'; tier: number; cost: number } | { kind: 'wait'; reason: AutoMergeWait; tier?: number; cost?: number };

/**
 * What Auto Merge would do right now (pure). Uses the SAME price function as the Merge button (tier price × permanent Merge Discount ×
 * Merge Madness while active) and the same "highest affordable pair, else cheaper" order, filtered by the automation restrictions:
 * the merge must leave at least `minBalls` balls, its RESULT tier must not exceed `maxTier` (0 = unlimited), and it may spend only
 * cash above `reserve`. Manual merges never see these restrictions.
 */
export function planAutoMerge(s: GameState, now?: number): AutoMergePlan {
  if (autoMergeRank(s) <= 0) return { kind: 'wait', reason: 'locked' };
  const set = s.automation.autoMerge;
  if (!set.enabled) return { kind: 'wait', reason: 'disabled' };
  if (s.balls.length - 1 < Math.max(1, set.minBalls)) return { kind: 'wait', reason: 'min-balls' };
  const opts = mergeOptions(s, now);
  if (opts.length === 0) return { kind: 'wait', reason: 'no-pairs' };
  const allowed = set.maxTier > 0 ? opts.filter((o) => o.tier + 1 <= set.maxTier) : opts;
  if (allowed.length === 0) return { kind: 'wait', reason: 'max-tier' };
  const budget = s.cash - Math.max(0, set.reserve);
  for (let i = allowed.length - 1; i >= 0; i--) {
    const o = allowed[i];
    if (Number.isFinite(o.cost) && o.cost <= budget && canAfford(s, o.cost)) return { kind: 'ready', tier: o.tier, cost: o.cost };
  }
  let cheap = allowed[0];
  for (const o of allowed) if (o.cost < cheap.cost) cheap = o;
  return { kind: 'wait', reason: canAfford(s, cheap.cost) ? 'reserve' : 'cash', tier: cheap.tier, cost: cheap.cost };
}

/**
 * Auto Merge scheduling (pure): add `dt` to the timer, never banking more than one interval; `fire` = an attempt is due now, after which
 * the timer restarts at 0 whether or not a merge happened (missed intervals are never replayed, a slow frame never yields a batch).
 */
export function stepAutoMergeTimer(timer: number, dt: number, interval: number): { timer: number; fire: boolean } {
  if (!Number.isFinite(interval) || !(interval > 0)) return { timer: 0, fire: false };
  const t = Math.min(interval, Math.max(0, timer) + Math.max(0, Number.isFinite(dt) ? dt : 0));
  return t >= interval ? { timer: 0, fire: true } : { timer: t, fire: false };
}

/** one automatic merge attempt: plan and execute through the shared merge transaction (mergeTier), or nothing */
export function autoMergeOnce(s: GameState, now?: number): MergeResult | null {
  const p = planAutoMerge(s, now);
  return p.kind === 'ready' ? mergeTier(s, p.tier, p.cost, now, true) : null;
}

// ----- v0.4.0 bulk purchasing -----
export type BulkKind = 'ball' | 'pad' | 'padUp' | 'upgrade';
/**
 * A purchase plan: `count` units for `cost` in total (the exact sum of the individual unit prices, each from the existing price
 * formula, in purchase order). `unit` is the next single-unit price (shown when nothing is affordable). `limit` says why the plan
 * stopped: 'qty' (the selected quantity), 'cash', 'capacity' (balls/pads full), 'max' (upgrade at max rank), 'cap' (safety bound).
 */
export interface BulkPlan { kind: BulkKind; id?: UpgradeId; requested: BulkQty; count: number; cost: number; unit: number; limit: 'qty' | 'cash' | 'capacity' | 'max' | 'cap' }

/**
 * Plan a bulk purchase without changing the state. The balance is walked with the SAME subtraction the purchase uses
 * (subtractAmount), so a plan is affordable exactly when its execution succeeds; nothing is ever multiplied out.
 * Bounded: balls ≤ capacity, pads ≤ slots, upgrades ≤ max rank, and every plan ≤ CONFIG.bulk.maxUnits (prices grow ≥ 3.5× per unit,
 * so at most a few hundred units are affordable even at 1e300 cash).
 */
export function planBulk(s: GameState, kind: BulkKind, requested: BulkQty, id?: UpgradeId): BulkPlan {
  const want = requested === 'max' ? _CFG.bulk.maxUnits : Math.max(1, Math.floor(requested));
  let cash = s.cash, count = 0, cost = 0;
  let limit: BulkPlan['limit'] = 'qty';
  // per-kind cursors (copies; the state is not mutated)
  let bought = s.ballsPurchased, balls = s.balls.length;
  const capB = ballCapacity(s);
  const levels = [...s.padLevels];
  const capP = padCapacity(s);
  let up = id ? s.upgrades[id] : 0;
  const maxUp = id ? upgradeMaxLevel(id) : 0;
  const nextPrice = (): number | null => {
    switch (kind) {
      case 'ball': return balls >= capB ? null : priceBallAt(s, bought);
      case 'pad': return levels.length >= capP ? null : pricePadAt(s, levels.length);
      case 'padUp': { let lo = 0; for (let i = 1; i < levels.length; i++) if (levels[i] < levels[lo]) lo = i; return pricePadUpgrade(s, levels[lo]); }
      case 'upgrade': return !id || up >= maxUp ? null : priceUpgrade(s, id, up);
    }
  };
  const advance = () => {
    switch (kind) {
      case 'ball': bought++; balls++; break;
      case 'pad': levels.push(1); break;
      case 'padUp': { let lo = 0; for (let i = 1; i < levels.length; i++) if (levels[i] < levels[lo]) lo = i; levels[lo]++; break; }
      case 'upgrade': up++; break;
    }
  };
  const first = nextPrice();
  const unit = first ?? Infinity;
  while (count < want) {
    const p = nextPrice();
    if (p === null) { limit = kind === 'upgrade' ? 'max' : kind === 'padUp' ? 'cap' : 'capacity'; break; }
    if (!(Number.isFinite(p) && cash >= p)) { limit = 'cash'; break; }
    cash = subtractAmount(cash, p);
    cost += p; count++;
    advance();
  }
  if (count >= want && requested === 'max') limit = 'cap';
  return { kind, id, requested, count, cost, unit, limit };
}

/**
 * Execute a displayed plan. Revalidated first: the plan is recomputed for exactly the displayed count from the CURRENT state; if the
 * count or total differs (state changed, stale price) nothing is bought and null is returned. Otherwise the units are bought one by one
 * through the ordinary single-unit actions (same counters, discounts, placement order), which cannot fail after the revalidation.
 */
export function executeBulk(s: GameState, plan: BulkPlan): number | null {
  if (!(plan.count > 0)) return null;
  const fresh = planBulk(s, plan.kind, plan.count as BulkQty, plan.id);
  if (fresh.count !== plan.count || fresh.cost !== plan.cost) return null;
  const before = s.cash;
  let n = 0;
  for (let i = 0; i < plan.count; i++) {
    const ok = plan.kind === 'ball' ? buyBall(s) !== null
      : plan.kind === 'pad' ? buyPad(s) !== null
        : plan.kind === 'padUp' ? upgradeLowestPad(s) !== null
          : buyUpgrade(s, plan.id!, 1) > 0;
    if (!ok) break;
    n++;
  }
  void before;
  return n;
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
