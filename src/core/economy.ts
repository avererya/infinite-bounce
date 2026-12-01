import { CONFIG, LEGACY_GLOBAL_MERGE, MIN_PRICE, tierValue, type MergeStage, type UpgradeId } from './config';
import { coreIncomeMultiplier, discounted, skillEffects, type SkillEffects } from './skills';
import type { GameState } from './state';
import { activeEffects, NO_EFFECTS, type ActiveEffects } from './abilities';

/**
 * Single authoritative economy: gameplay, UI estimates, tests and the headless simulator all go through
 * the functions in this file (hitValue / hitMultiplier / the price* helpers).
 */

export interface Modifiers {
  /** skill-tree permanent categories (separate multiplicative categories) */
  permanentBallValue: number;
  permanentPadIncome: number;
  permanentGlobalIncome: number;
  /** 1 + available (unspent) Cores × 1% */
  coreIncome: number;
  /** v0.4.0 Overdrive income multiplier while active (1 otherwise); offline / baseline estimates always use 1 */
  activeBoost: number;
  fx: SkillEffects;
}

export function getModifiers(s: GameState, ab: ActiveEffects = NO_EFFECTS): Modifiers {
  const fx = skillEffects(s.meta);
  return {
    permanentBallValue: fx.ballValueMult,
    permanentPadIncome: fx.padIncomeMult,
    permanentGlobalIncome: fx.globalIncomeMult,
    coreIncome: coreIncomeMultiplier(s.meta),
    activeBoost: ab.incomeMult,
    fx,
  };
}

export function ballCapacity(s: GameState): number {
  return CONFIG.balls.capacity + skillEffects(s.meta).ballCapacityBonus;
}

// ---------- base (undiscounted) costs ----------
export function ballCost(purchased: number): number {
  return Math.ceil(CONFIG.balls.baseCost * Math.pow(CONFIG.balls.costGrowth, purchased));
}

/** cost of the next additional pad given current active count */
export function padCost(activePads: number): number {
  const n = Math.max(1, activePads - CONFIG.pads.startingPads + 1);
  return Math.ceil(CONFIG.pads.baseCost * Math.pow(CONFIG.pads.costGrowth, n - 1));
}

export function padUpgradeCost(level: number): number {
  return Math.ceil(CONFIG.pads.upgradeBaseCost * Math.pow(CONFIG.pads.upgradeGrowth, level - 1));
}

// ---------- merge pricing (v0.3.3: tier-based) ----------
/** the stage of the merge price curve that covers SOURCE tier `tier` */
export function mergeStage(tier: number, stages: ReadonlyArray<MergeStage> = CONFIG.merge.stages): MergeStage {
  let st = stages[0];
  for (const x of stages) if (tier >= x.fromTier) st = x;
  return st;
}

/** basePrice for every source tier 1 … maxTier − 1 (index = tier); built from the data-driven stages */
export function buildMergeBasePrices(firstPrice: number = CONFIG.merge.firstPrice, stages: ReadonlyArray<MergeStage> = CONFIG.merge.stages,
  maxTier: number = CONFIG.tiers.maxTier): number[] {
  const out: number[] = [0, firstPrice];
  for (let t = 2; t < maxTier; t++) out[t] = out[t - 1] * mergeStage(t - 1, stages).baseGrowth;
  return out;
}

let baseCache: { first: number; stages: ReadonlyArray<MergeStage>; max: number; table: number[] } | null = null;
/** undiscounted first price of merging two balls of SOURCE tier `tier` this run (Infinity for tiers that cannot merge) */
export function mergeBasePrice(tier: number): number {
  if (!Number.isInteger(tier) || tier < 1 || tier >= CONFIG.tiers.maxTier) return Infinity;
  const m = CONFIG.merge;
  // rebuilt whenever the config object changes (tests and benchmarks swap `stages` / `firstPrice`)
  if (!baseCache || baseCache.first !== m.firstPrice || baseCache.stages !== m.stages || baseCache.max !== CONFIG.tiers.maxTier) {
    baseCache = { first: m.firstPrice, stages: m.stages, max: CONFIG.tiers.maxTier, table: buildMergeBasePrices() };
  }
  return baseCache.table[tier];
}

/** within-tier price growth per successful merge of SOURCE tier `tier` this run */
export function mergeCountGrowth(tier: number): number { return mergeStage(tier).countGrowth; }

/**
 * Undiscounted-or-discounted cash price of merging two balls of SOURCE tier `tier`, after `tierMerges` successful merges of that
 * tier this run:  ceil(basePrice(tier) × countGrowth(tier)^tierMerges × discountMultiplier).
 * Overflows to Infinity (never affordable, never free) for absurd counts; max-tier and invalid tiers are Infinity.
 */
export function mergeCost(tier: number, tierMerges = 0, discountMultiplier = 1): number {
  const n = Number.isFinite(tierMerges) ? Math.max(0, Math.floor(tierMerges)) : Infinity;
  const d = Number.isFinite(discountMultiplier) && discountMultiplier > 0 ? Math.min(1, discountMultiplier) : 1;
  const p = Math.ceil(mergeBasePrice(tier) * Math.pow(mergeCountGrowth(tier), n) * d);
  return Number.isNaN(p) ? Infinity : p;
}

/** v0.3.2 global price of the (n+1)-th merge of a run, any tier (analysis only; see LEGACY_GLOBAL_MERGE) */
export function legacyMergeCost(runMerges: number, discountMultiplier = 1): number {
  return Math.ceil(LEGACY_GLOBAL_MERGE.baseCost * Math.pow(LEGACY_GLOBAL_MERGE.costGrowth, Math.max(0, Math.floor(runMerges))) * discountMultiplier);
}

/** successful merges of SOURCE tier `tier` in the current run (the tier's price counter) */
export function tierMergeCount(s: GameState, tier: number): number {
  const v = s.tierMergeCounts[tier - 1];
  return typeof v === 'number' && v > 0 ? v : 0;
}

export function padMultiplier(level: number): number {
  return Math.pow(CONFIG.pads.multiplierBase, level - 1);
}

export function upgradeCost(id: UpgradeId, level: number): number {
  const u = CONFIG.upgrades[id];
  return Math.ceil(u.baseCost * Math.pow(u.costGrowth, level));
}

// ---------- what the player actually pays (skill-tree discounts, minimum price) ----------
export function priceBall(s: GameState): number { return discounted(ballCost(s.ballsPurchased), skillEffects(s.meta).ballDiscount); }
export function pricePad(s: GameState): number { return discounted(padCost(s.padLevels.length), skillEffects(s.meta).padDiscount); }
export function pricePadUpgrade(s: GameState, level: number): number { return discounted(padUpgradeCost(level), skillEffects(s.meta).upgradeDiscount); }
/**
 * What the player pays to merge two balls of SOURCE tier `tier` right now: the tier's own counter × permanent Merge Discount
 * (skill node eng_merge), never below MIN_PRICE. Infinity for max-tier/invalid tiers. Single source of truth for the Merge button,
 * the simulator and (v0.4) Auto Merge.
 */
export function priceMerge(s: GameState, tier: number, now?: number): number {
  return mergePriceWith(s, tier, activeEffects(s, now).mergeDiscount);
}
/**
 * Merge price with an explicit Merge Madness discount (v0.4.0):
 *   max(1, ceil(rawTierPrice × (1 − permanentDiscount) × (1 − abilityDiscount)))   (raw price unrounded, one final ceil)
 */
export function mergePriceWith(s: GameState, tier: number, abilityDiscount: number): number {
  const a = Number.isFinite(abilityDiscount) ? Math.min(0.99, Math.max(0, abilityDiscount)) : 0;
  const c = mergeCost(tier, tierMergeCount(s, tier), (1 - skillEffects(s.meta).mergeDiscount) * (1 - a));
  return Number.isFinite(c) ? Math.max(MIN_PRICE, c) : Infinity;
}
export function priceUpgrade(s: GameState, id: UpgradeId, level: number): number { return discounted(upgradeCost(id, level), skillEffects(s.meta).upgradeDiscount); }

// ---------- upgrade effects ----------
export function upgradeMaxLevel(id: UpgradeId): number {
  return CONFIG.upgrades[id].maxLevel;
}

export function ballValueMult(level: number): number { return 1 + CONFIG.upgrades.ballValue.perLevel * level; }
export function padEfficiencyMult(level: number): number { return 1 + CONFIG.upgrades.padEfficiency.perLevel * level; }
/**
 * Gravity (v0.3.2, replaces Bounce Power): multiplier of the baseline gravitational acceleration. Regular and permanent ranks add up
 * relative to baseline: 1 + 0.05 × regularRank + 0.05 × permanentRank (max 1 + 0.5 + 0.25 = 1.75). `skillAdd` = permanent fraction.
 */
export function gravityMultiplier(level: number, skillAdd = 0): number {
  return 1 + CONFIG.upgrades.gravity.perLevel * Math.max(0, level) + Math.max(0, skillAdd);
}
/** Double Hit chance: 0.01 × rank (max 50 % at rank 50); no permanent node in v0.3.2 */
export function doubleHitChance(level: number): number {
  return Math.min(1, Math.max(0, CONFIG.upgrades.doubleHit.perLevel * level));
}
/** base + regular upgrade + skill-tree points, never above 100 % */
export function critChance(level: number, skillAdd = 0): number {
  return Math.min(CONFIG.crit.maxChance, CONFIG.crit.baseChance + CONFIG.upgrades.critChance.perLevel * level + skillAdd);
}
export function critMultiplier(level: number, skillAdd = 0): number {
  return CONFIG.crit.baseMultiplier + CONFIG.upgrades.critMultiplier.perLevel * level + skillAdd;
}

export function stateCritChance(s: GameState): number { return critChance(s.upgrades.critChance, skillEffects(s.meta).critChanceAdd); }
/** crit chance used for a live collision: exactly 100 % while Critical Frenzy runs (not added to the normal chance), else the normal chance */
export function liveCritChance(s: GameState, ab: ActiveEffects = NO_EFFECTS): number { return ab.frenzy ? 1 : stateCritChance(s); }
export function stateCritMultiplier(s: GameState): number { return critMultiplier(s.upgrades.critMultiplier, skillEffects(s.meta).critPowerAdd); }
export function stateGravityMultiplier(s: GameState, ab: ActiveEffects = NO_EFFECTS): number { return gravityMultiplier(s.upgrades.gravity, skillEffects(s.meta).gravityAdd + ab.gravityAdd); }
export function stateDoubleHitChance(s: GameState): number { return doubleHitChance(s.upgrades.doubleHit); }
/** pad-kick scale that accompanies Gravity: (gravity multiplier)^0.5 keeps the kick height constant */
export function gravityKickScale(gravityMult: number): number { return Math.pow(Math.max(1, gravityMult), CONFIG.physics.gravityKickExponent); }
/** effective gravitational acceleration (px/s²) of the machine */
export function stateGravity(s: GameState, ab: ActiveEffects = NO_EFFECTS): number { return CONFIG.physics.gravity * stateGravityMultiplier(s, ab); }

/** current effect of a regular upgrade at `level`, including permanent skill bonuses where they stack */
export function upgradeEffectValue(id: UpgradeId, level: number, s?: GameState): number {
  const fx = s ? skillEffects(s.meta) : null;
  switch (id) {
    case 'ballValue': return ballValueMult(level);
    case 'padEfficiency': return padEfficiencyMult(level);
    case 'gravity': return gravityMultiplier(level, fx?.gravityAdd ?? 0);
    case 'doubleHit': return doubleHitChance(level);
    case 'critChance': return critChance(level, fx?.critChanceAdd ?? 0);
    case 'critMultiplier': return critMultiplier(level, fx?.critPowerAdd ?? 0);
  }
}

// ---------- income ----------
/**
 * Everything in the income formula that does not depend on which ball hit which pad:
 * regularBall × regularPad × permBall × permPad × permGlobal × coreIncome × activeBoost.
 */
export function hitMultiplier(s: GameState, ab: ActiveEffects = NO_EFFECTS): number {
  const m = getModifiers(s, ab);
  return ballValueMult(s.upgrades.ballValue) * padEfficiencyMult(s.upgrades.padEfficiency)
    * m.permanentBallValue * m.permanentPadIncome * m.permanentGlobalIncome * m.coreIncome * m.activeBoost;
}

/**
 * Cash per hit =
 *   ballBase × individualPad × regularBall × regularPad × permBall × permPad × permGlobal × coreIncome × boost × crit
 */
export function hitValue(s: GameState, tier: number, padLevel: number, crit: boolean, ab: ActiveEffects = NO_EFFECTS): number {
  const c = crit ? stateCritMultiplier(s) : 1;
  return tierValue(tier) * padMultiplier(padLevel) * hitMultiplier(s, ab) * c;
}

/** expected multiplier from crits (for estimates) */
export function expectedCritFactor(s: GameState, ab: ActiveEffects = NO_EFFECTS): number {
  const p = liveCritChance(s, ab);
  return 1 + p * (stateCritMultiplier(s) - 1);
}

/**
 * expected payout multiplier from Double Hit: exactly 1 + p. Crit and Double Hit are independent rolls and Double Hit repeats the
 * final (possibly critical) payout, so E[payout] = value × (1 + pc × (cm − 1)) × (1 + p).
 */
export function expectedDoubleHitFactor(s: GameState): number {
  return 1 + stateDoubleHitChance(s);
}
