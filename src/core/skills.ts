import { ABILITIES, CONFIG, PRESTIGE, MIN_PRICE, type AbilityId } from './config';
import { addAmount, subtractAmount } from './numeric';
import { ROOT_ID, SKILL_NODES, type SkillNodeDef } from './skillconfig';
import type { GameState, Meta } from './state';

/** the per-rank price growth used by v0.2.0–v0.2.1 (every node); v0.2.2 steepens it for the late ranks */
export const LEGACY_COST_GROWTH = 1.5;

export const NODE_BY_ID: Record<string, SkillNodeDef> = Object.fromEntries(SKILL_NODES.map((n) => [n.id, n]));

/** rank of a node; the root is always rank 1 once the tree is unlocked */
export function rankOf(meta: Pick<Meta, 'skillRanks'>, id: string): number {
  if (id === ROOT_ID || NODE_BY_ID[id]?.hub) return 1;
  return meta.skillRanks[id] ?? 0;
}

/** Cores needed for the NEXT rank: ceil(baseCost × growth^currentRank) */
export function rankCost(node: SkillNodeDef, currentRank: number): number {
  if (node.costs) return node.costs[Math.min(currentRank, node.costs.length - 1)];
  return Math.ceil(node.baseCost * Math.pow(node.costGrowth, currentRank));
}

/** v0.2.0–v0.2.1 price formula, kept ONLY to account historical purchases of saves made before per-rank prices */
export function legacyRankCost(node: SkillNodeDef, currentRank: number): number {
  return Math.ceil(node.baseCost * Math.pow(LEGACY_COST_GROWTH, currentRank));
}

/** Cores a v3 save paid for `ranks` ranks of a node (historical, old formula) */
export function legacyCostOfRanks(node: SkillNodeDef, ranks: number): number {
  let t = 0;
  for (let i = 0; i < ranks; i++) t += legacyRankCost(node, i);
  return t;
}

/** total Cores to buy every rank of a node */
export function totalNodeCost(node: SkillNodeDef): number {
  if (node.reserved || node.hub) return 0;
  let t = 0;
  for (let r = 0; r < node.maxRank; r++) t += rankCost(node, r);
  return t;
}

export function treeUnlocked(meta: Pick<Meta, 'prestiges'>): boolean {
  return meta.prestiges >= 1;
}

export function prereqsMet(meta: Pick<Meta, 'skillRanks'>, node: SkillNodeDef): boolean {
  return node.prereqs.every((p) => rankOf(meta, p) >= node.prereqRanks);
}

export type NodeStatus = 'locked' | 'reserved' | 'maxed' | 'available' | 'unaffordable';

export function nodeStatus(meta: Meta, node: SkillNodeDef): NodeStatus {
  if (node.reserved) return 'reserved';
  if (node.id === ROOT_ID || node.hub) return 'maxed';
  if (!prereqsMet(meta, node)) return 'locked';
  const r = rankOf(meta, node.id);
  if (r >= node.maxRank) return 'maxed';
  return meta.cores >= rankCost(node, r) ? 'available' : 'unaffordable';
}

export type BuyResult =
  | { ok: true; cost: number; rank: number }
  | { ok: false; reason: 'locked-tree' | 'unknown' | 'reserved' | 'prereq' | 'max' | 'funds' | 'stale' | 'rebirth-pending' };

/** Permanent purchase: spends Cores, never refunds. Lowers the available Cores (and so the passive bonus); lifetime Cores earned are untouched. */
export function buySkill(s: GameState, id: string, expectedRank?: number): BuyResult {
  const node = NODE_BY_ID[id];
  const m = s.meta;
  if (!node || id === ROOT_ID || node.hub) return { ok: false, reason: 'unknown' };
  if (!treeUnlocked(m)) return { ok: false, reason: 'locked-tree' };
  if (node.reserved) return { ok: false, reason: 'reserved' };
  if (!prereqsMet(m, node)) return { ok: false, reason: 'prereq' };
  const r = rankOf(m, id);
  if (expectedRank !== undefined && expectedRank !== r) return { ok: false, reason: 'stale' }; // a confirmed purchase can never apply twice
  if (r >= node.maxRank) return { ok: false, reason: 'max' };
  const cost = rankCost(node, r);
  if (!(m.cores >= cost)) return { ok: false, reason: 'funds' };
  // precision rule (src/core/numeric.ts): exact below 2^53, never free above it
  m.cores = subtractAmount(m.cores, cost);
  m.lifetimeCoresSpent = addAmount(m.lifetimeCoresSpent, cost);
  m.nodeSpent[id] = addAmount(m.nodeSpent[id] ?? 0, cost);
  m.skillRanks[id] = r + 1;
  return { ok: true, cost, rank: r + 1 };
}

/** Cores spent on `ranks` at CURRENT prices (used for fresh purchases / tests; saves use Meta.nodeSpent) */
export function coresSpentOnRanks(ranks: Record<string, number>): number {
  let t = 0;
  for (const [id, r] of Object.entries(ranks)) {
    const n = NODE_BY_ID[id];
    if (!n) continue;
    for (let i = 0; i < r; i++) t += rankCost(n, i);
  }
  return t;
}

/** historical total Cores spent (sum of what was actually paid) */
export function totalSpent(meta: Pick<Meta, 'nodeSpent'>): number {
  return Object.values(meta.nodeSpent).reduce((a, b) => a + b, 0);
}

export function totalRanksPurchased(meta: Pick<Meta, 'skillRanks'>): number {
  return Object.values(meta.skillRanks).reduce((a, b) => a + b, 0);
}

/** Aggregated, ready-to-use effect values from purchased ranks. All defaults are neutral. */
export interface SkillEffects {
  ballValueMult: number;
  padIncomeMult: number;
  globalIncomeMult: number;
  critChanceAdd: number;
  critPowerAdd: number;
  coreRewardMult: number;
  startCash: number;
  startBalls: number;
  startPads: number;
  startTier: number;
  startPadLevel: number;
  freeUpgrades: number;
  ballCapacityBonus: number;
  ballDiscount: number;
  padDiscount: number;
  mergeDiscount: number;
  upgradeDiscount: number;
  /** permanent Gravity node: added to the regular Gravity upgrade (fraction of baseline gravity) */
  gravityAdd: number;
  offlineEfficiencyBonus: number;
  offlineHoursBonus: number;
  idleMasteryMult: number;
}

const MAX_DISCOUNT = 0.9;

export function skillEffects(meta: Pick<Meta, 'skillRanks'>): SkillEffects {
  const e = (key: string): number => {
    let total = 0;
    for (const n of SKILL_NODES) if (n.effect === key && !n.reserved) total += n.effectPerRank * Math.min(rankOf(meta, n.id), n.maxRank);
    return total;
  };
  return {
    ballValueMult: 1 + e('ballValue'),
    padIncomeMult: 1 + e('padIncome'),
    globalIncomeMult: 1 + e('globalIncome'),
    critChanceAdd: e('critChance'),
    critPowerAdd: e('critPower'),
    coreRewardMult: 1 + e('coreRewards'),
    startCash: e('startCash'),
    startBalls: Math.round(e('startBalls')),
    startPads: Math.round(e('startPads')),
    startTier: Math.round(e('startTier')),
    startPadLevel: Math.round(e('startPadLevel')),
    freeUpgrades: Math.round(e('freeUpgrades')),
    ballCapacityBonus: Math.round(e('ballCapacity')),
    ballDiscount: Math.min(MAX_DISCOUNT, e('ballDiscount')),
    padDiscount: Math.min(MAX_DISCOUNT, e('padDiscount')),
    mergeDiscount: Math.min(MAX_DISCOUNT, e('mergeDiscount')),
    upgradeDiscount: Math.min(MAX_DISCOUNT, e('upgradeDiscount')),
    gravityAdd: e('gravity'),
    offlineEfficiencyBonus: e('offlineEfficiency'),
    offlineHoursBonus: e('offlineDuration'),
    idleMasteryMult: 1 + e('idleMastery'),
  };
}

/** discounted price, never below MIN_PRICE (free purchases are impossible) */
export function discounted(base: number, discount: number): number {
  return Math.max(MIN_PRICE, Math.ceil(base * (1 - discount)));
}

/**
 * Passive Core income bonus (v0.2.3): 1 + availableCores × 1% (additive, uncapped, no diminishing returns).
 * Only UNSPENT Cores count, so buying a permanent upgrade immediately lowers it. Lifetime Cores are a career statistic only.
 */
export function coreIncomeMultiplier(meta: Pick<Meta, 'cores'>): number {
  return 1 + meta.cores * PRESTIGE.incomeBonusPerCore;
}

/** purchases costing MORE than this fraction of the available Cores need a confirmation */
export const CONFIRM_FRACTION = 0.1;

export interface PurchasePreview {
  id: string; name: string; rank: number; nextRank: number; maxRank: number;
  cost: number; available: number; remaining: number;
  /** cost / available (Infinity when no Cores) */
  fraction: number;
  needsConfirm: boolean;
  multBefore: number; multAfter: number;
  /** 1 − after/before: reduction of the PASSIVE multiplier only (the purchased effect is not netted in) */
  passiveReduction: number;
  effectNow: string; effectNext: string;
  timing: 'immediate' | 'nextRun';
  canBuy: boolean;
}

/** everything the confirmation dialog shows; pure and recomputed at confirmation time */
export function previewPurchase(s: Pick<GameState, 'meta'>, id: string): PurchasePreview | null {
  const node = NODE_BY_ID[id];
  if (!node || id === ROOT_ID || node.hub) return null;
  const m = s.meta;
  const rank = rankOf(m, id);
  const cost = rank >= node.maxRank ? 0 : rankCost(node, rank);
  const remaining = m.cores - cost;
  const multBefore = coreIncomeMultiplier(m);
  const multAfter = coreIncomeMultiplier({ cores: Math.max(0, remaining) });
  const canBuy = treeUnlocked(m) && !node.reserved && prereqsMet(m, node) && rank < node.maxRank && m.cores >= cost && cost > 0;
  return {
    id, name: node.name, rank, nextRank: rank + 1, maxRank: node.maxRank, cost, available: m.cores, remaining,
    fraction: m.cores > 0 ? cost / m.cores : Infinity,
    needsConfirm: m.cores > 0 && cost / m.cores > CONFIRM_FRACTION,
    multBefore, multAfter, passiveReduction: 1 - multAfter / multBefore,
    effectNow: rank > 0 ? describeEffect(node, rank) : '—', effectNext: describeEffect(node, rank + 1),
    timing: node.timing, canBuy,
  };
}

/** format a node's effect for a given rank, e.g. "+40%" */
export function describeEffect(node: SkillNodeDef, rank: number): string {
  const v = node.effectPerRank * rank;
  const trim = (n: number) => n.toFixed(2).replace(/\.?0+$/, '');
  switch (node.unit) {
    case 'pct': return `+${Math.round(v * 100)}%`;
    case 'pp': return `+${Math.round(v * 100)} pp`;
    case 'mult': return `+${trim(v)}×`;
    case 'cash': return `+$${v}`;
    case 'hours': return `+${v} h`;
    case 'tier': return `+${v} tier${v === 1 ? '' : 's'}`;
    case 'level': return `+${v} level${v === 1 ? '' : 's'}`;
    case 'interval': return rank <= 0 ? '—' : `1 merge / ${trim(CONFIG.autoMerge.intervals[Math.min(rank, CONFIG.autoMerge.intervals.length) - 1])} s`;
    case 'ability': return node.ability ? describeAbilityRank(node.ability, rank) : '—';
    default: return node.effect === 'none' ? '—' : `+${v}`;
  }
}

/** "×3 income · 30 s" etc. for an ability rank (0 = locked) */
export function describeAbilityRank(id: AbilityId, rank: number): string {
  if (rank <= 0) return '—';
  const d = ABILITIES[id], i = Math.min(rank, d.values.length) - 1;
  const v = d.values[i], t = d.durations[i];
  switch (id) {
    case 'overdrive': return `×${v} income · ${t} s`;
    case 'gravitySurge': return `+${Math.round(v * 100)}% gravity · ${t} s`;
    case 'criticalFrenzy': return `100% crits · ${t} s`;
    case 'mergeMadness': return `−${Math.round(v * 100)}% merges · ${t} s`;
  }
}
