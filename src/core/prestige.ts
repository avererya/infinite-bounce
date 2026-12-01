import { CONFIG, PRESTIGE, UPGRADE_IDS, prestigeThresholdFor, type UpgradeId } from './config';
import { ballCapacity } from './economy';
import { coreIncomeMultiplier, skillEffects } from './skills';
import { emptyStats, emptyTierMergeCounts, type GameState, type PrestigeRecord } from './state';
import { DEFAULT_CHAMBER, isChamberId } from '../physics/chambers';
import { addAmount } from './numeric';
import { endAbilitiesForRebirth } from './abilities';
import { chamberUnlocked, discoverTier, padCapacity, recordCompletedRun, statsFor } from './chamberlogic';

/** Rebirth (prestige) rules. Pure functions over GameState; the UI/game layer only calls these. */

export function prestigeEligible(s: GameState): boolean {
  return s.run.cashEarned >= currentThreshold(s);
}

/** threshold of the current run (persisted in the save) */
export function currentThreshold(s: Pick<GameState, 'meta'>): number {
  return s.meta.currentThreshold;
}

/** unrounded reward before the Core Rewards multiplier */
export function baseCores(runEarnings: number, threshold: number): number {
  if (!(runEarnings > 0)) return 0;
  return PRESTIGE.rewardScale * Math.sqrt(runEarnings / threshold);
}

export function rewardMultiplier(s: GameState): number {
  return skillEffects(s.meta).coreRewardMult;
}

/** Cores the player would receive for Rebirthing with `runEarnings` (0 when below the threshold) */
export function prestigeReward(s: GameState, runEarnings = s.run.cashEarned): number {
  const t = currentThreshold(s);
  if (runEarnings < t) return 0;
  return Math.floor(baseCores(runEarnings, t) * rewardMultiplier(s));
}

/** run earnings needed for the reward to reach `cores` */
export function earningsForCores(s: GameState, cores: number): number {
  const mult = rewardMultiplier(s);
  return currentThreshold(s) * Math.pow(cores / (PRESTIGE.rewardScale * mult), 2);
}

/** progress toward the next additional Core */
export function nextCoreProgress(s: GameState): { current: number; next: number; fraction: number; remaining: number } {
  const current = prestigeReward(s);
  const next = current + 1;
  const lo = current === 0 ? 0 : earningsForCores(s, current);
  const hi = earningsForCores(s, next);
  const e = s.run.cashEarned;
  const fraction = hi > lo ? Math.min(1, Math.max(0, (e - lo) / (hi - lo))) : 0;
  return { current, next, fraction, remaining: Math.max(0, hi - e) };
}

export interface Loadout {
  cash: number;
  ballCount: number;
  ballTier: number;
  padCount: number;
  padLevel: number;
  freeUpgradeLevel: number;
}

/** What a NEW run starts with, given permanent progression (clamped to capacity / slots / max tier / max levels). */
export function startingLoadout(s: Pick<GameState, 'meta'> & { chamber?: string }, chamber = s.chamber ?? DEFAULT_CHAMBER): Loadout {
  const fx = skillEffects(s.meta);
  const capacity = CONFIG.balls.capacity + fx.ballCapacityBonus;
  return {
    cash: fx.startCash,
    ballCount: Math.min(capacity, CONFIG.balls.startingBalls + fx.startBalls),
    ballTier: Math.min(CONFIG.tiers.maxTier, 1 + fx.startTier),
    padCount: Math.min(padCapacity({ chamber }), CONFIG.pads.startingPads + fx.startPads), // never more pads than the chamber has slots
    padLevel: 1 + fx.startPadLevel,
    freeUpgradeLevel: fx.freeUpgrades,
  };
}

export interface PrestigeResult {
  nextThreshold: number;
  prestigeNumber: number;
  cores: number;
  runEarnings: number;
  durationSeconds: number;
  incomeBonusBefore: number;
  incomeBonusAfter: number;
  loadout: Loadout;
  record: PrestigeRecord;
  /** chamber of the NEW run */
  chamber: string;
}

/**
 * Perform a Rebirth. Atomic (single synchronous mutation); safe against repeated calls because the
 * run resets in the same call (a second call finds run earnings = 0 → ineligible → null).
 * `expectedPrestiges` lets the UI bind a confirmation to the exact prestige count it displayed.
 */
export function performPrestige(s: GameState, now: number, expectedPrestiges?: number, nextChamber: string = s.chamber): PrestigeResult | null {
  if (!canLockRebirth(s, expectedPrestiges, nextChamber)) return null;
  const cores = prestigeReward(s, s.run.cashEarned);
  if (!(cores > 0)) return null;
  return applyRebirth(s, now, cores, nextChamber);
}

/**
 * The checks every Rebirth request must pass (plain Rebirth and the Core Drop lock): bound to the displayed prestige count, eligible,
 * next chamber available once this Rebirth completes, and no Core Drop transaction already pending.
 */
export function canLockRebirth(s: GameState, expectedPrestiges: number | undefined, nextChamber: string): boolean {
  if (s.pendingRebirth) return false;
  if (expectedPrestiges !== undefined && expectedPrestiges !== s.meta.prestiges) return false;
  if (!prestigeEligible(s)) return false;
  // the chamber is part of the Rebirth transaction: it must be available once THIS Rebirth completes (no cost, no mid-run switching)
  return isChamberId(nextChamber) && chamberUnlocked(s.meta, nextChamber, s.meta.prestiges + 1);
}

/** Core Drop details stored on the history record of a Rebirth settled through Core Drop */
export type RebirthExtra = Pick<PrestigeRecord, 'baseCores' | 'dropBonus' | 'bonusCores' | 'dropMode'>;

/**
 * The Rebirth itself: award `cores` (the FINAL reward), record the finished run, reset temporary progression and start the next run
 * in `nextChamber` with the permanent starting loadout. One synchronous mutation (callers persist right after). Used by
 * performPrestige (no Core Drop) and by the Core Drop settlement (src/core/rebirthtx.ts), so both share every reset rule.
 */
export function applyRebirth(s: GameState, now: number, cores: number, nextChamber: string, extra?: RebirthExtra): PrestigeResult {
  const m = s.meta;
  const runEarnings = s.run.cashEarned;
  const durationSeconds = s.run.playSeconds;
  const before = coreIncomeMultiplier(m);
  const threshold = currentThreshold(s);

  // 1-4: award
  m.cores = addAmount(m.cores, cores); // passive bonus follows the AVAILABLE balance
  m.lifetimeCoresEarned = addAmount(m.lifetimeCoresEarned, cores);
  m.prestiges += 1;
  m.currentThreshold = prestigeThresholdFor(m.prestiges); // the new schedule applies to the NEXT run
  m.highestCoreReward = Math.max(m.highestCoreReward, cores);
  m.bestRunEarnings = Math.max(m.bestRunEarnings, runEarnings);
  if (durationSeconds >= PRESTIGE.minDurationRecord && (m.fastestPrestigeSeconds === 0 || durationSeconds < m.fastestPrestigeSeconds)) {
    m.fastestPrestigeSeconds = durationSeconds;
  }
  recordCompletedRun(s, cores); // per-chamber career statistics, while s.run still holds the finished run
  // 5: history (bounded)
  const record: PrestigeRecord = {
    n: m.prestiges, at: now, durationSeconds, runEarnings, cores,
    highestTier: s.run.highestTier, peakBalls: s.run.peakBalls, peakRate: s.run.peakRate, threshold, chamber: s.chamber,
    ...(extra ?? {}),
  };
  m.history.push(record);
  if (m.history.length > PRESTIGE.historyMax) m.history.splice(0, m.history.length - PRESTIGE.historyMax);

  // v0.4.0: running abilities end now and start their full cooldown (cooldowns in progress are kept); Auto Merge settings persist
  endAbilitiesForRebirth(s, now);
  // 6-7: reset temporary progression and build the new run from permanent bonuses
  s.chamber = nextChamber;
  statsFor(m, nextChamber).runsStarted++;
  const lo = startingLoadout(s);
  discoverTier(m, lo.ballTier);
  s.cash = lo.cash; // starting cash is NOT counted as earned
  s.balls = [];
  s.nextBallId = 1;
  for (let i = 0; i < lo.ballCount; i++) s.balls.push({ id: s.nextBallId++, tier: lo.ballTier });
  s.ballsPurchased = 0;
  s.tierMergeCounts = emptyTierMergeCounts(); // v0.3.3: every tier's merge price restarts each run (run/lifetime merge totals are kept)
  s.padLevels = new Array(lo.padCount).fill(lo.padLevel);
  for (const id of UPGRADE_IDS as UpgradeId[]) s.upgrades[id] = Math.min(CONFIG.upgrades[id].maxLevel, lo.freeUpgradeLevel);
  s.run = emptyStats();
  s.run.highestTier = lo.ballTier;
  s.run.peakBalls = s.balls.length;
  s.lifetime.highestTier = Math.max(s.lifetime.highestTier, lo.ballTier);
  s.rate = { ema: 0, seconds: 0 }; // no stale income history across runs
  s.lastActive = now;

  return {
    prestigeNumber: m.prestiges, nextThreshold: m.currentThreshold, cores, runEarnings, durationSeconds,
    incomeBonusBefore: before, incomeBonusAfter: coreIncomeMultiplier(m), loadout: lo, record, chamber: s.chamber,
  };
}

/** capacity helper re-exported for callers that only import prestige rules */
export { ballCapacity };
