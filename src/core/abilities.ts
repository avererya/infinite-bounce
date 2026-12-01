import { ABILITIES, ABILITY_IDS, CONFIG, type AbilityId } from './config';
import { rankOf, treeUnlocked } from './skills';
import { emptyAbilityTimer, type AbilityTimer, type GameState, type Meta, type Stats } from './state';
import { addAmount } from './numeric';

/**
 * v0.4.0 active abilities: timing and effects. Pure functions over GameState and an explicit wall-clock `now` (ms).
 *
 * Timing model (persisted timestamps, survives reloads):
 *  - activate at t: activeUntil = t + duration, cooldownUntil = activeUntil + cooldown (the cooldown starts when the effect ends);
 *  - time keeps running while the game is closed: an effect can expire and a cooldown can finish offline; no offline income is boosted;
 *  - Rebirth ends a running effect immediately and starts its FULL cooldown from the Rebirth; a cooldown in progress is untouched;
 *  - clock moved backwards (abilityClock > now): every timer is shifted back by the jump, so remaining durations/cooldowns are exactly
 *    preserved (never extended); a forward jump simply lets time pass;
 *  - corrupt or impossible timestamps are capped: activeUntil ≤ now + snapshot duration, cooldownUntil ≤ activeUntil + cooldown.
 */

export type AbilityPhase = 'locked' | 'ready' | 'active' | 'cooldown';

export interface AbilityStatus {
  id: AbilityId;
  phase: AbilityPhase;
  /** purchased rank (0 = locked) */
  rank: number;
  /** seconds left in the current phase (0 for ready / locked) */
  remaining: number;
  /** snapshot value of the running effect (or the value the next activation would have) */
  value: number;
  duration: number;
}

export function abilityRank(meta: Pick<Meta, 'skillRanks' | 'prestiges'>, id: AbilityId): number {
  if (!treeUnlocked(meta)) return 0;
  return Math.min(ABILITIES[id].values.length, rankOf(meta, ABILITIES[id].node));
}

/** value and duration an activation at `rank` would get */
export function abilityAt(id: AbilityId, rank: number): { value: number; duration: number } {
  const d = ABILITIES[id];
  if (rank <= 0) return { value: 0, duration: 0 };
  const i = Math.min(rank, d.values.length) - 1;
  return { value: d.values[i], duration: d.durations[i] };
}

/** clamp one timer so it can never last longer than its snapshot allows (corrupt saves, clock changes) */
function capTimer(t: AbilityTimer, id: AbilityId, now: number): void {
  const def = ABILITIES[id];
  const maxDur = Math.max(...def.durations);
  for (const k of ['startedAt', 'activeUntil', 'cooldownUntil', 'rank', 'value', 'duration'] as const) if (!Number.isFinite(t[k]) || t[k] < 0) t[k] = 0;
  t.duration = Math.min(t.duration, maxDur);
  if (t.activeUntil > now + t.duration * 1000) t.activeUntil = now + t.duration * 1000;
  if (t.cooldownUntil > t.activeUntil + def.cooldown * 1000) t.cooldownUntil = t.activeUntil + def.cooldown * 1000;
  if (t.cooldownUntil < t.activeUntil) t.cooldownUntil = t.activeUntil;
  if (t.startedAt > t.activeUntil) t.startedAt = t.activeUntil;
}

/** Bring timers in line with `now`: undo backwards clock jumps, cap impossible values. Call before any ability decision. */
export function syncAbilityClock(s: GameState, now: number): void {
  if (!Number.isFinite(now)) return;
  const last = Number.isFinite(s.abilityClock) ? s.abilityClock : now;
  if (now < last) {
    const back = last - now;
    for (const id of ABILITY_IDS) {
      const t = s.abilities[id];
      if (t.cooldownUntil > 0) { t.startedAt = Math.max(0, t.startedAt - back); t.activeUntil = Math.max(0, t.activeUntil - back); t.cooldownUntil = Math.max(0, t.cooldownUntil - back); }
    }
  }
  for (const id of ABILITY_IDS) capTimer(s.abilities[id], id, now);
  s.abilityClock = now;
}

export function abilityStatus(s: GameState, id: AbilityId, now: number): AbilityStatus {
  const t = s.abilities[id];
  const rank = abilityRank(s.meta, id);
  if (now < t.activeUntil) return { id, phase: 'active', rank, remaining: (t.activeUntil - now) / 1000, value: t.value, duration: t.duration };
  const next = abilityAt(id, rank);
  if (now < t.cooldownUntil) return { id, phase: 'cooldown', rank, remaining: (t.cooldownUntil - now) / 1000, ...next };
  return { id, phase: rank > 0 ? 'ready' : 'locked', rank, remaining: 0, ...next };
}

export function isActive(s: GameState, id: AbilityId, now: number | undefined): boolean {
  return now !== undefined && now < s.abilities[id].activeUntil;
}

const ACT_KEY: Record<AbilityId, keyof Stats> = {
  overdrive: 'overdriveActivations', gravitySurge: 'gravitySurgeActivations', criticalFrenzy: 'criticalFrenzyActivations', mergeMadness: 'mergeMadnessActivations',
};

export type ActivateResult = { ok: true; until: number } | { ok: false; reason: 'locked' | 'active' | 'cooldown' };

/** Activate one ability (free). Fails while it is locked, already active (no self-stacking) or cooling down. */
export function activateAbility(s: GameState, id: AbilityId, now: number): ActivateResult {
  syncAbilityClock(s, now);
  const st = abilityStatus(s, id, now);
  if (st.phase !== 'ready') return { ok: false, reason: st.phase };
  const { value, duration } = abilityAt(id, st.rank);
  const activeUntil = now + duration * 1000;
  s.abilities[id] = { startedAt: now, activeUntil, cooldownUntil: activeUntil + ABILITIES[id].cooldown * 1000, rank: st.rank, value, duration };
  for (const x of [s.run, s.lifetime]) x[ACT_KEY[id]]++;
  return { ok: true, until: activeUntil };
}

/** Rebirth: running effects end now and their full cooldown starts now; cooldowns already running are kept as they are. */
export function endAbilitiesForRebirth(s: GameState, now: number): void {
  syncAbilityClock(s, now);
  for (const id of ABILITY_IDS) {
    const t = s.abilities[id];
    if (now < t.activeUntil) { t.activeUntil = now; t.cooldownUntil = now + ABILITIES[id].cooldown * 1000; }
  }
}

/** Everything the running abilities change at `now` (undefined `now` = no abilities: baseline / offline / simulator default). */
export interface ActiveEffects {
  /** Overdrive income multiplier (1 = off) */
  incomeMult: number;
  /** Gravity Surge: fraction of BASELINE gravity added to the regular + permanent sum (0 = off) */
  gravityAdd: number;
  /** Critical Frenzy: every qualifying collision is critical */
  frenzy: boolean;
  /** Merge Madness discount (0 = off), applied multiplicatively with the permanent Merge Discount */
  mergeDiscount: number;
}

export const NO_EFFECTS: ActiveEffects = Object.freeze({ incomeMult: 1, gravityAdd: 0, frenzy: false, mergeDiscount: 0 });

export function activeEffects(s: GameState, now: number | undefined): ActiveEffects {
  if (now === undefined || !s.abilities) return NO_EFFECTS;
  const a = s.abilities;
  const on = (id: AbilityId) => now < a[id].activeUntil;
  if (!on('overdrive') && !on('gravitySurge') && !on('criticalFrenzy') && !on('mergeMadness')) return NO_EFFECTS;
  return {
    incomeMult: on('overdrive') ? Math.max(1, a.overdrive.value) : 1,
    gravityAdd: on('gravitySurge') ? Math.max(0, a.gravitySurge.value) : 0,
    frenzy: on('criticalFrenzy'),
    mergeDiscount: on('mergeMadness') ? Math.min(0.99, Math.max(0, a.mergeMadness.value)) : 0,
  };
}

/** a fresh, never-activated timer set (save migration / reset) */
export function resetTimer(): AbilityTimer { return emptyAbilityTimer(); }

/** add `seconds` of active time for every running ability (statistics; called by the frame loop) */
export function tickAbilityStats(s: GameState, now: number, seconds: number): void {
  if (!(seconds > 0)) return;
  let n = 0;
  for (const id of ABILITY_IDS) if (now < s.abilities[id].activeUntil) n++;
  if (n) for (const x of [s.run, s.lifetime]) x.abilityActiveSeconds = addAmount(x.abilityActiveSeconds, seconds * n);
}

/** Offline income is never boosted: kept as a named rule so tests and the report can point at it. */
export const ABILITIES_BOOST_OFFLINE = false;
void CONFIG;
