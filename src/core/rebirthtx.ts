import { BOARD_VERSION, MIN_BONUS, bonusForSlot, clampRelease, simulateDrop, BONUS_LEVELS } from '../coredrop/board';
import { addAmount, MAX_AMOUNT } from './numeric';
import { endAbilitiesForRebirth } from './abilities';
import { applyRebirth, canLockRebirth, currentThreshold, prestigeReward, type PrestigeResult } from './prestige';
import type { CoreDropMode, GameState, PendingRebirth } from './state';

/**
 * Core Drop Rebirth transaction (pure functions over GameState; the Game layer persists after each step).
 *
 *   lockRebirth      eligible machine → pending 'awaiting'   (base reward + next chamber + seed locked, machine frozen)
 *   commitDrop       'awaiting' → 'committed'                 (release position fixed; persisted BEFORE the physics runs)
 *   resolveDrop      'committed' → 'resolved'                 (the committed drop is simulated; outcome = where the ball fell)
 *   skipDrop         'awaiting' → 'resolved'                  (minimum bonus)
 *   settleRebirth    'resolved' → (no pending)                (final Cores awarded + the existing Rebirth reset, in ONE mutation)
 *
 * Every step is idempotent / guarded by the transaction id and status, so repeated taps, stale screens or a second tab can never
 * award twice, skip after dropping, or re-roll. The outcome of a committed drop is a pure function of (seed, releaseX, board version),
 * so reloading during the drop reproduces the same result.
 */

/** Extra hooks run when a Rebirth is locked (abilities are ended directly in lockRebirth; Auto Merge is stopped by Game.confirmRebirth). */
export const rebirthLockHooks: Array<(s: GameState, now: number) => void> = [];

/** bonus Cores for a base reward: ceil(base × percentage), computed on whole percentages so 100 × 7 % is exactly 7 */
export function coreDropBonus(baseCores: number, bonus: number): number {
  if (!(baseCores > 0) || !Number.isFinite(baseCores)) return 0;
  const pct = Math.round(bonus * 100);
  // base × pct is an exact integer below 2^53 / 10, and /100 is correctly rounded, so an integral quotient stays exact.
  // Above 2^53 every double is an integer and ceil is the identity.
  return Math.min(MAX_AMOUNT, Math.ceil((baseCores * pct) / 100));
}

export function coreDropFinal(baseCores: number, bonus: number): number {
  return addAmount(baseCores, coreDropBonus(baseCores, bonus));
}

/** min / max final reward for a base reward (actual rounded amounts) */
export function coreDropRange(baseCores: number): { min: number; max: number; minBonus: number; maxBonus: number } {
  const lo = BONUS_LEVELS[0], hi = BONUS_LEVELS[BONUS_LEVELS.length - 1];
  return { min: coreDropFinal(baseCores, lo), max: coreDropFinal(baseCores, hi), minBonus: coreDropBonus(baseCores, lo), maxBonus: coreDropBonus(baseCores, hi) };
}

export function randomSeed(): number {
  try {
    const a = new Uint32Array(1);
    globalThis.crypto.getRandomValues(a);
    return a[0];
  } catch {
    return Math.floor(Math.random() * 4294967296) >>> 0;
  }
}

export function randomTxId(now: number): string {
  return `rb-${now.toString(36)}-${randomSeed().toString(36)}${randomSeed().toString(36)}`;
}

export function rebirthPending(s: GameState): boolean { return !!s.pendingRebirth; }

/**
 * Confirm a Rebirth: lock the base reward (existing formula and modifiers, unchanged), the selected chamber and a drop seed. The
 * machine is not reset yet: it is frozen until settlement. Returns null when the request is not valid (stale screen, ineligible,
 * chamber unavailable, a transaction already pending).
 */
export function lockRebirth(s: GameState, now: number, expectedPrestiges: number | undefined, nextChamber: string, seed = randomSeed(), id = randomTxId(now)): PendingRebirth | null {
  if (!canLockRebirth(s, expectedPrestiges, nextChamber)) return null;
  const baseCores = prestigeReward(s, s.run.cashEarned);
  if (!(baseCores > 0)) return null;
  const tx: PendingRebirth = {
    id, status: 'awaiting', lockedAt: now, prestigeNumber: s.meta.prestiges + 1, baseCores, chamber: nextChamber,
    runEarnings: s.run.cashEarned, runSeconds: s.run.playSeconds, threshold: currentThreshold(s), seed: seed >>> 0, board: BOARD_VERSION,
  };
  s.pendingRebirth = tx;
  s.lastActive = now; // the completed machine stops here: no offline income is credited for the time Core Drop is open
  // v0.4.0 Overdrive rule, applied when the reward is LOCKED: running abilities end now and start their full cooldown (cooldowns in
  // progress keep their timestamps and elapse in real time during Core Drop). Settlement calls it again through applyRebirth: no-op.
  endAbilitiesForRebirth(s, now);
  for (const h of rebirthLockHooks) h(s, now);
  return tx;
}

function pendingWith(s: GameState, id: string, status: PendingRebirth['status']): PendingRebirth | null {
  const p = s.pendingRebirth;
  return p && p.id === id && p.status === status ? p : null;
}

/** Release the ball at `releaseX` (clamped to the allowed release area). Only from 'awaiting'; persist before simulating. */
export function commitDrop(s: GameState, id: string, releaseX: number, now: number): PendingRebirth | null {
  const p = pendingWith(s, id, 'awaiting');
  if (!p) return null;
  p.releaseX = clampRelease(releaseX);
  p.committedAt = now;
  p.status = 'committed';
  return p;
}

function resolve(p: PendingRebirth, mode: CoreDropMode, slot: number, bonus: number, now: number) {
  p.mode = mode;
  p.slot = slot;
  p.bonus = bonus;
  p.bonusCores = coreDropBonus(p.baseCores, bonus);
  p.finalCores = addAmount(p.baseCores, p.bonusCores);
  p.resolvedAt = now;
  p.status = 'resolved';
}

/** Resolve a committed drop by simulating it (seed + release position). Same inputs → same slot, every time, on every reload. */
export function resolveDrop(s: GameState, id: string, now: number): PendingRebirth | null {
  const p = pendingWith(s, id, 'committed');
  if (!p || p.releaseX === undefined) return null;
  const o = simulateDrop(p.releaseX, p.seed);
  p.dropSeconds = o.seconds;
  p.recoveries = o.recoveries;
  if (o.fallback) resolve(p, 'fallback', -1, MIN_BONUS, now);
  else resolve(p, 'played', o.slot, bonusForSlot(o.slot), now);
  return p;
}

/** Skip Core Drop: the minimum bonus. Only before the ball is dropped. */
export function skipDrop(s: GameState, id: string, now: number): PendingRebirth | null {
  const p = pendingWith(s, id, 'awaiting');
  if (!p) return null;
  resolve(p, 'skipped', -1, MIN_BONUS, now);
  return p;
}

/**
 * Complete the Rebirth: award the final Cores (available + lifetime), record history / chamber / Core Drop statistics, apply the
 * existing reset and start the selected chamber with the permanent loadout, and clear the transaction — all in one synchronous
 * mutation, so a single save write moves from "resolved, nothing awarded" to "settled, awarded, new run". Only from 'resolved'.
 */
export function settleRebirth(s: GameState, id: string, now: number): PrestigeResult | null {
  const p = pendingWith(s, id, 'resolved');
  if (!p || p.finalCores === undefined || p.bonusCores === undefined || p.bonus === undefined || !p.mode) return null;
  const cd = s.meta.coreDrop;
  cd.bonusCores = addAmount(cd.bonusCores, p.bonusCores);
  cd.highestBonus = Math.max(cd.highestBonus, p.bonusCores);
  if (p.mode === 'skipped') { cd.skips++; cd.skipBonusCores = addAmount(cd.skipBonusCores, p.bonusCores); }
  else if (p.mode === 'fallback') cd.fallbacks++;
  else {
    cd.drops++;
    const li = BONUS_LEVELS.indexOf(p.bonus as (typeof BONUS_LEVELS)[number]);
    if (li >= 0) cd.landings[li]++;
    cd.sumLandingPct += p.bonus * 100;
    cd.sumEffectivePct += p.baseCores > 0 ? (p.bonusCores / p.baseCores) * 100 : 0;
  }
  delete s.pendingRebirth;
  return applyRebirth(s, now, p.finalCores, p.chamber, { baseCores: p.baseCores, dropBonus: p.bonus, bonusCores: p.bonusCores, dropMode: p.mode });
}
