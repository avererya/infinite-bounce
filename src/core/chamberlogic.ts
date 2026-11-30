import { getChamber, isChamberId, CHAMBERS, type Chamber } from '../physics/chambers';
import { CONFIG, PRESTIGE } from './config';
import { emptyChamberStats, type ChamberStats, type GameState, type Meta } from './state';

/** Chamber unlock / selection / statistics rules. Pure functions over state; the data lives in physics/chambers.ts. */

/** true when `id` may be played after `prestiges` completed Rebirths (Rebirth-count rule, or an explicit grant) */
export function chamberUnlocked(meta: Pick<Meta, 'prestiges' | 'chamberAccess'>, id: string, prestiges = meta.prestiges): boolean {
  if (!isChamberId(id)) return false;
  return prestiges >= getChamber(id).unlock || meta.chamberAccess.includes(id);
}

export function unlockedChambers(meta: Pick<Meta, 'prestiges' | 'chamberAccess'>, prestiges = meta.prestiges): Chamber[] {
  return CHAMBERS.filter((c) => chamberUnlocked(meta, c.id, prestiges));
}

/** chambers that become available only through the NEXT completed Rebirth */
export function newlyUnlockedByNextRebirth(meta: Pick<Meta, 'prestiges' | 'chamberAccess'>): Chamber[] {
  return CHAMBERS.filter((c) => !chamberUnlocked(meta, c.id) && chamberUnlocked(meta, c.id, meta.prestiges + 1));
}

export function padCapacity(s: Pick<GameState, 'chamber'>): number { return getChamber(s.chamber).capacity; }

/** record that the player now owns a ball of `tier` (idempotent, keeps the list sorted) */
export function discoverTier(meta: Pick<Meta, 'discovered'>, tier: number): boolean {
  if (!Number.isInteger(tier) || tier < 1 || tier > CONFIG.tiers.maxTier || meta.discovered.includes(tier)) return false;
  meta.discovered.push(tier);
  meta.discovered.sort((a, b) => a - b);
  return true;
}

export function statsFor(meta: Meta, id: string): ChamberStats {
  return (meta.chamberStats[id] ??= emptyChamberStats());
}

/** career statistics including the run in progress (display only; nothing is mutated) */
export function liveChamberStats(s: GameState, id: string): ChamberStats {
  const c = { ...(s.meta.chamberStats[id] ?? emptyChamberStats()) };
  if (id === s.chamber) {
    c.playSeconds += s.run.playSeconds; c.cashEarned += s.run.cashEarned; c.hits += s.run.hits;
    c.highestTier = Math.max(c.highestTier, s.run.highestTier); c.peakBalls = Math.max(c.peakBalls, s.run.peakBalls);
  }
  return c;
}

/** fold a finished run into its chamber's career statistics */
export function recordCompletedRun(s: GameState, coresAwarded: number): void {
  const c = statsFor(s.meta, s.chamber);
  const r = s.run;
  c.runsCompleted++;
  c.playSeconds += r.playSeconds; c.cashEarned += r.cashEarned; c.hits += r.hits;
  c.highestTier = Math.max(c.highestTier, r.highestTier); c.peakBalls = Math.max(c.peakBalls, r.peakBalls);
  c.highestCoreReward = Math.max(c.highestCoreReward, coresAwarded);
  if (r.playSeconds >= PRESTIGE.minDurationRecord && (c.fastestSeconds === 0 || r.playSeconds < c.fastestSeconds)) c.fastestSeconds = r.playSeconds;
}
