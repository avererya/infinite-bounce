import { CONFIG, MIN_PRICE, tierValue, type UpgradeId } from './config';
import { coreIncomeMultiplier, discounted, skillEffects, type SkillEffects } from './skills';
import type { GameState } from './state';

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
  /** future active boosts (Overdrive etc.): 1 until implemented */
  activeBoost: number;
  fx: SkillEffects;
}

export function getModifiers(s: GameState): Modifiers {
  const fx = skillEffects(s.meta);
  return {
    permanentBallValue: fx.ballValueMult,
    permanentPadIncome: fx.padIncomeMult,
    permanentGlobalIncome: fx.globalIncomeMult,
    coreIncome: coreIncomeMultiplier(s.meta),
    activeBoost: 1,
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

/**
 * Cumulative merge pricing (v0.2.1): the price of a merge depends only on how many merges have succeeded
 * this run, never on the tier being merged:
 *   ceil(baseCost × costGrowth^runMergeCount × permanentMergeDiscountMultiplier)
 * Overflows to Infinity (never affordable) for absurd counts.
 */
export function mergeCost(runMergeCount: number, discountMultiplier = 1): number {
  const n = Math.max(0, Math.floor(runMergeCount));
  const d = Number.isFinite(discountMultiplier) && discountMultiplier > 0 ? Math.min(1, discountMultiplier) : 1;
  return Math.ceil(CONFIG.merge.baseCost * Math.pow(CONFIG.merge.costGrowth, n) * d);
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
/** price of the next merge (any tier): current-run counter × permanent Merge Discount (skill node eng_merge), never below MIN_PRICE */
export function priceMerge(s: GameState): number {
  const c = mergeCost(s.runMergeCount, 1 - skillEffects(s.meta).mergeDiscount);
  return CONFIG.merge.baseCost > 0 ? Math.max(MIN_PRICE, c) : MIN_PRICE;
}
/** alias used by UI / tests */
export const nextMergeCost = priceMerge;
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
export function stateCritMultiplier(s: GameState): number { return critMultiplier(s.upgrades.critMultiplier, skillEffects(s.meta).critPowerAdd); }
export function stateGravityMultiplier(s: GameState): number { return gravityMultiplier(s.upgrades.gravity, skillEffects(s.meta).gravityAdd); }
export function stateDoubleHitChance(s: GameState): number { return doubleHitChance(s.upgrades.doubleHit); }
/** pad-kick scale that accompanies Gravity: (gravity multiplier)^0.5 keeps the kick height constant */
export function gravityKickScale(gravityMult: number): number { return Math.pow(Math.max(1, gravityMult), CONFIG.physics.gravityKickExponent); }
/** effective gravitational acceleration (px/s²) of the machine */
export function stateGravity(s: GameState): number { return CONFIG.physics.gravity * stateGravityMultiplier(s); }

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
export function hitMultiplier(s: GameState): number {
  const m = getModifiers(s);
  return ballValueMult(s.upgrades.ballValue) * padEfficiencyMult(s.upgrades.padEfficiency)
    * m.permanentBallValue * m.permanentPadIncome * m.permanentGlobalIncome * m.coreIncome * m.activeBoost;
}

/**
 * Cash per hit =
 *   ballBase × individualPad × regularBall × regularPad × permBall × permPad × permGlobal × coreIncome × boost × crit
 */
export function hitValue(s: GameState, tier: number, padLevel: number, crit: boolean): number {
  const c = crit ? stateCritMultiplier(s) : 1;
  return tierValue(tier) * padMultiplier(padLevel) * hitMultiplier(s) * c;
}

/** expected multiplier from crits (for estimates) */
export function expectedCritFactor(s: GameState): number {
  const p = stateCritChance(s);
  return 1 + p * (stateCritMultiplier(s) - 1);
}

/**
 * expected payout multiplier from Double Hit: exactly 1 + p. Crit and Double Hit are independent rolls and Double Hit repeats the
 * final (possibly critical) payout, so E[payout] = value × (1 + pc × (cm − 1)) × (1 + p).
 */
export function expectedDoubleHitFactor(s: GameState): number {
  return 1 + stateDoubleHitChance(s);
}
