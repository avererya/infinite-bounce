import { CONFIG } from './config';
import { addCash } from './actions';
import { getModifiers } from './economy';
import { representativeRate } from './rate';
import type { GameState } from './state';

export interface OfflineReport {
  awarded: boolean;
  reason?: 'too-short' | 'no-history' | 'negative-time' | 'no-income';
  elapsedSeconds: number;
  eligibleSeconds: number;
  maxSeconds: number;
  capped: boolean;
  rate: number;
  efficiency: number;
  earnings: number;
}

export function offlineLimits(s: GameState) {
  const m = getModifiers(s);
  return {
    maxSeconds: (CONFIG.offline.maxHours + m.offlineHoursBonus) * 3600,
    efficiency: Math.min(1, CONFIG.offline.efficiency + m.offlineEfficiencyBonus),
  };
}

/** Pure calculation. */
export function computeOffline(s: GameState, now: number): OfflineReport {
  const { maxSeconds, efficiency } = offlineLimits(s);
  const rate = representativeRate(s.rate);
  const base = { awarded: false, elapsedSeconds: 0, eligibleSeconds: 0, maxSeconds, capped: false, rate, efficiency, earnings: 0 };
  const rawMs = now - s.lastActive;
  if (!Number.isFinite(rawMs) || rawMs < 0) return { ...base, reason: 'negative-time' };
  const elapsed = rawMs / 1000;
  base.elapsedSeconds = elapsed;
  if (elapsed < CONFIG.offline.minAwaySeconds) return { ...base, reason: 'too-short' };
  const eligible = Math.min(elapsed, maxSeconds);
  base.eligibleSeconds = eligible;
  base.capped = elapsed > maxSeconds;
  if (rate <= 0) return { ...base, reason: 'no-history' };
  const earnings = rate * eligible * efficiency;
  if (!(earnings > 0)) return { ...base, reason: 'no-income' };
  return { ...base, awarded: true, earnings };
}

/**
 * Applies offline earnings and stamps lastActive/lastOfflineClaim in the SAME mutation,
 * so a second call (or a second load of the persisted state) finds elapsed≈0 and awards nothing.
 * Callers must persist immediately afterwards.
 */
export function claimOffline(s: GameState, now: number): OfflineReport {
  const report = computeOffline(s, now);
  if (report.awarded) {
    addCash(s, report.earnings);
    s.lastOfflineClaim = now;
  }
  // negative time (clock moved back) also resets so we never award a huge gap later
  s.lastActive = now;
  return report;
}
