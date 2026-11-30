import { CONFIG, tierValue, type UpgradeId } from './config';
import type { GameState } from './state';

/**
 * Hooks for FUTURE systems (prestige / skill tree / boosts). All default to
 * neutral values in v0.1 and are the single place those systems will plug in.
 */
export interface Modifiers {
  permanentIncome: number;
  activeBoost: number;
  offlineEfficiencyBonus: number;
  offlineHoursBonus: number;
  ballCapacityBonus: number;
  /** permanent merge discount (e.g. a skill-tree node); 1 = no discount, 0.9 = 10 % off */
  mergeCostMultiplier: number;
}

export function getModifiers(_s: GameState): Modifiers {
  return { permanentIncome: 1, activeBoost: 1, offlineEfficiencyBonus: 0, offlineHoursBonus: 0, ballCapacityBonus: 0, mergeCostMultiplier: 1 };
}

export function ballCapacity(s: GameState): number {
  return CONFIG.balls.capacity + getModifiers(s).ballCapacityBonus;
}

// ---------- costs ----------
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
 * Cost of a merge after `runMergeCount` successful merges this run, for ANY tier:
 * ceil(baseCost × costGrowth^runMergeCount × discount). Overflows to Infinity (never affordable) for absurd counts.
 */
export function mergeCost(runMergeCount: number, discount = 1): number {
  const n = Math.max(0, Math.floor(runMergeCount));
  const d = Number.isFinite(discount) && discount > 0 ? discount : 1;
  return Math.ceil(CONFIG.merge.baseCost * Math.pow(CONFIG.merge.costGrowth, n) * d);
}

/** what the next merge costs in this state (current-run counter + permanent discount) */
export function nextMergeCost(s: GameState): number {
  return mergeCost(s.runMergeCount, getModifiers(s).mergeCostMultiplier);
}

export function padMultiplier(level: number): number {
  return Math.pow(CONFIG.pads.multiplierBase, level - 1);
}

export function upgradeCost(id: UpgradeId, level: number): number {
  const u = CONFIG.upgrades[id];
  return Math.ceil(u.baseCost * Math.pow(u.costGrowth, level));
}

// ---------- upgrade effects ----------
export function upgradeMaxLevel(id: UpgradeId): number {
  return CONFIG.upgrades[id].maxLevel;
}

export function ballValueMult(level: number): number { return 1 + CONFIG.upgrades.ballValue.perLevel * level; }
export function padEfficiencyMult(level: number): number { return 1 + CONFIG.upgrades.padEfficiency.perLevel * level; }
export function bouncePowerMult(level: number): number {
  return Math.min(CONFIG.physics.maxBouncePower, 1 + CONFIG.upgrades.bouncePower.perLevel * level);
}
export function critChance(level: number): number {
  return Math.min(CONFIG.crit.maxChance, CONFIG.crit.baseChance + CONFIG.upgrades.critChance.perLevel * level);
}
export function critMultiplier(level: number): number {
  return CONFIG.crit.baseMultiplier + CONFIG.upgrades.critMultiplier.perLevel * level;
}

/** human-readable current/next effect of an upgrade, for the UI */
export function upgradeEffectValue(id: UpgradeId, level: number): number {
  switch (id) {
    case 'ballValue': return ballValueMult(level);
    case 'padEfficiency': return padEfficiencyMult(level);
    case 'bouncePower': return bouncePowerMult(level);
    case 'critChance': return critChance(level);
    case 'critMultiplier': return critMultiplier(level);
  }
}

// ---------- income ----------
/**
 * Cash per hit =
 *   ballBase × padMult × regularIncome(ballValue × padEfficiency) × permanent × boost × crit
 */
export function hitValue(s: GameState, tier: number, padLevel: number, crit: boolean): number {
  const m = getModifiers(s);
  const regular = ballValueMult(s.upgrades.ballValue) * padEfficiencyMult(s.upgrades.padEfficiency);
  const c = crit ? critMultiplier(s.upgrades.critMultiplier) : 1;
  return tierValue(tier) * padMultiplier(padLevel) * regular * m.permanentIncome * m.activeBoost * c;
}

/** expected multiplier from crits (for estimates) */
export function expectedCritFactor(s: GameState): number {
  const p = critChance(s.upgrades.critChance);
  return 1 + p * (critMultiplier(s.upgrades.critMultiplier) - 1);
}
