import { CONFIG, PRESTIGE, UPGRADE_IDS, prestigeThresholdFor } from './config';
import { DEFAULT_CHAMBER, LEGACY_CHAMBER, CHAMBERS, getChamber, isChamberId } from '../physics/chambers';
import { NODE_BY_ID, legacyCostOfRanks, prereqsMet, rankCost, totalSpent } from './skills';
import { SKILL_NODES, ROOT_ID } from './skillconfig';
import { defaultSettings, emptyChamberStats, emptyStats, newMeta, newState, freshState, type ChamberStats, type GameState, type Meta, type PrestigeRecord, type Stats } from './state';
import { discoverTier } from './chamberlogic';

/** Versioned save handling: serialize, validate/sanitize, migrate, import/export. */

export interface SaveEnvelope { v: number; savedAt: number; state: unknown }

type Migration = (old: any) => any;
/** migrations[n] upgrades a version-n state to version n+1 */
export const MIGRATIONS: Record<number, Migration> = {
  // v1 (v0.1 / v0.1.1) -> v2 (v0.2.0 Rebirth): add permanent progression with valid, empty defaults.
  // Nothing is reset or re-charged. The current run's earnings (run.cashEarned, tracked since v0.1) are kept as-is,
  // so a player already past the prestige threshold is immediately eligible. No Cores are awarded retroactively.
  1: (old) => ({ ...old, meta: newMeta() }),
  /**
   * v2 (v0.2.0) -> v3 (v0.2.1): add the current-run merge counter for cumulative merge pricing.
   * `run.merges` has counted every merge of the current run since v0.1 and is reset with the run on Rebirth,
   * so it is a reliable source. Missing/invalid values fall back to 0 (conservative: nothing is ever charged
   * retroactively; cash, balls, pads, Cores and skills are untouched).
   */
  2: (old) => {
    if (!old || typeof old !== 'object') return old;
    const m = old.run && typeof old.run === 'object' ? old.run.merges : undefined;
    return { ...old, runMergeCount: typeof m === 'number' && Number.isFinite(m) && m >= 0 ? Math.floor(m) : 0 };
  },
  /**
   * v3 (v0.2.1) -> v4 (v0.2.2): historical Core accounting + persisted run threshold.
   * - meta.nodeSpent is rebuilt from the purchased ranks with the OLD price formula (what v3 players actually paid), so
   *   repricing Head Start never charges, refunds or changes anything already bought.
   * - meta.currentThreshold keeps the fixed base threshold the active run was started under; the growing schedule applies
   *   from the next Rebirth on.
   * - history records get the base threshold they were made under.
   */
  3: (old) => {
    if (!old || typeof old !== 'object') return old;
    const meta = old.meta && typeof old.meta === 'object' ? { ...old.meta } : newMeta();
    const ranks = meta.skillRanks && typeof meta.skillRanks === 'object' ? meta.skillRanks : {};
    const nodeSpent: Record<string, number> = {};
    for (const [id, r] of Object.entries(ranks)) {
      const n = NODE_BY_ID[id];
      if (n && typeof r === 'number' && r > 0) nodeSpent[id] = legacyCostOfRanks(n, Math.min(n.maxRank, Math.floor(r)));
    }
    meta.nodeSpent = nodeSpent;
    meta.currentThreshold = PRESTIGE.legacyThreshold;
    if (Array.isArray(meta.history)) meta.history = meta.history.map((h: any) => (h && typeof h === 'object' ? { ...h, threshold: PRESTIGE.legacyThreshold } : h));
    return { ...old, meta };
  },
};

MIGRATIONS[4] = (old) => {
  // v4 (v0.2.2) -> v5 (v0.2.3): one-time UI flags. Anyone who has already merged (or Rebirthed) has learned merging: no tutorial.
  if (!old || typeof old !== 'object') return old;
  const merged = (old.lifetime && Number(old.lifetime.merges) > 0) || (old.meta && Number(old.meta.prestiges) > 0);
  return { ...old, flags: { mergeTutorialSeen: !!merged } };
};

/**
 * v5 (v0.2.3) -> v6 (v0.3.0): chambers, ball discovery.
 * - Every existing run was played in the Funnel (the only chamber), so the active run is KEPT in the Funnel and the save gets
 *   permanent access to the Funnel and to The Box. Later chambers follow the normal Rebirth-count rule.
 * - Funnel career statistics are derived from lifetime totals (all of which were earned in the Funnel); the run in progress is
 *   excluded because it is added on display.
 * - Discovered tiers: tier 1, every tier currently owned, and the contiguous merge chain from the Starting Tier up to the
 *   highest tier ever reached (a ball of tier N can only exist through merging up from the start tier). Nothing else is invented.
 */
MIGRATIONS[5] = (old) => {
  if (!old || typeof old !== 'object') return old;
  const meta = old.meta && typeof old.meta === 'object' ? { ...old.meta } : newMeta();
  const lt = old.lifetime && typeof old.lifetime === 'object' ? old.lifetime : {};
  const run = old.run && typeof old.run === 'object' ? old.run : {};
  const n = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x > 0 ? x : 0);
  const prestiges = Math.floor(n(meta.prestiges));
  const funnel: ChamberStats = {
    ...emptyChamberStats(),
    runsStarted: prestiges + 1, runsCompleted: prestiges,
    playSeconds: Math.max(0, n(lt.playSeconds) - n(run.playSeconds)), cashEarned: Math.max(0, n(lt.cashEarned) - n(run.cashEarned)),
    hits: Math.max(0, n(lt.hits) - n(run.hits)), highestTier: Math.max(1, Math.floor(n(lt.highestTier)) || 1),
    peakBalls: Math.floor(n(lt.peakBalls)), fastestSeconds: n(meta.fastestPrestigeSeconds), highestCoreReward: Math.floor(n(meta.highestCoreReward)),
  };
  const ranks = meta.skillRanks && typeof meta.skillRanks === 'object' ? meta.skillRanks : {};
  const startTier = 1 + Math.floor(n(ranks.hs_tier));
  const discovered = new Set<number>([1]);
  for (const b of Array.isArray(old.balls) ? old.balls : []) if (b && Number.isInteger(b.tier) && b.tier >= 1) discovered.add(b.tier);
  const top = Math.floor(n(lt.highestTier));
  for (let t = startTier; t <= top; t++) discovered.add(t);
  if (top >= 1) discovered.add(top);
  return {
    ...old, chamber: LEGACY_CHAMBER,
    meta: { ...meta, chamberAccess: [DEFAULT_CHAMBER, LEGACY_CHAMBER], chamberStats: { [LEGACY_CHAMBER]: funnel }, discovered: [...discovered].sort((a, b) => a - b) },
  };
};

const num = (x: unknown, d: number, min = 0, max = Number.MAX_VALUE): number =>
  typeof x === 'number' && Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : d;
const int = (x: unknown, d: number, min = 0, max = 1e9): number => Math.floor(num(x, d, min, max));

function sanitizeStats(x: any): Stats {
  const d = emptyStats();
  const o: any = x && typeof x === 'object' ? x : {};
  const out: any = {};
  for (const k of Object.keys(d) as (keyof Stats)[]) out[k] = num(o[k], d[k]);
  out.highestTier = Math.max(1, Math.min(CONFIG.tiers.maxTier, Math.floor(out.highestTier)));
  return out as Stats;
}

export class SaveError extends Error {}

/** Validate permanent progression: clamp ranks, enforce prerequisites, make Core accounting self-consistent. */
export function sanitizeMeta(raw: any): Meta {
  const r: any = raw && typeof raw === 'object' ? raw : {};
  const m = newMeta();
  m.prestiges = int(r.prestiges, 0, 0, 1e7);
  const ranksRaw = r.skillRanks && typeof r.skillRanks === 'object' ? r.skillRanks : {};
  if (m.prestiges >= 1) {
    // SKILL_NODES is ordered so every node's prerequisites come first
    for (const n of SKILL_NODES) {
      if (n.id === ROOT_ID || n.reserved) continue;
      const rank = int(ranksRaw[n.id], 0, 0, n.maxRank);
      if (rank > 0 && prereqsMet(m, n)) m.skillRanks[n.id] = rank;
    }
  }
  // historical accounting: trust what was paid per node, bounded by the cheapest/most expensive plausible price of those ranks
  const spentRaw = r.nodeSpent && typeof r.nodeSpent === 'object' ? r.nodeSpent : {};
  for (const [id, rank] of Object.entries(m.skillRanks)) {
    const n = NODE_BY_ID[id];
    let cur = 0;
    for (let i = 0; i < rank; i++) cur += rankCost(n, i);
    const legacy = legacyCostOfRanks(n, rank);
    const lo = Math.min(cur, legacy), hi = Math.max(cur, legacy);
    const claimed = num(spentRaw[id], NaN);
    m.nodeSpent[id] = Number.isFinite(claimed) ? Math.min(hi, Math.max(lo, Math.floor(claimed))) : legacy;
  }
  const spent = totalSpent(m);
  const earnedClaimed = int(r.lifetimeCoresEarned, 0, 0, 1e15);
  m.lifetimeCoresEarned = Math.max(earnedClaimed, spent);
  m.lifetimeCoresSpent = spent; // authoritative: derived from ranks
  m.cores = Math.min(int(r.cores, 0, 0, 1e15), m.lifetimeCoresEarned - spent);
  m.currentThreshold = num(r.currentThreshold, prestigeThresholdFor(m.prestiges), 1, 1e300);
  m.highestCoreReward = int(r.highestCoreReward, 0, 0, 1e15);
  m.fastestPrestigeSeconds = num(r.fastestPrestigeSeconds, 0);
  m.bestRunEarnings = num(r.bestRunEarnings, 0);
  const hist: PrestigeRecord[] = [];
  if (Array.isArray(r.history)) {
    for (const h of r.history.slice(-PRESTIGE.historyMax)) {
      if (!h || typeof h !== 'object') continue;
      hist.push({
        n: int(h.n, 0, 0, 1e7), at: num(h.at, 0, 0, 1e15), durationSeconds: num(h.durationSeconds, 0), runEarnings: num(h.runEarnings, 0),
        cores: int(h.cores, 0, 0, 1e15), highestTier: Math.max(1, int(h.highestTier, 1, 1, CONFIG.tiers.maxTier)),
        peakBalls: int(h.peakBalls, 0, 0, 100000), peakRate: num(h.peakRate, 0),
        threshold: num(h.threshold, PRESTIGE.legacyThreshold, 1, 1e300),
        ...(isChamberId(h.chamber) ? { chamber: h.chamber } : {}),
      });
    }
  }
  m.history = hist;
  m.chamberAccess = Array.isArray(r.chamberAccess) ? [...new Set<string>(r.chamberAccess.filter(isChamberId))] : [];
  const cs = r.chamberStats && typeof r.chamberStats === 'object' ? r.chamberStats : {};
  for (const c of CHAMBERS) {
    const o = cs[c.id];
    if (!o || typeof o !== 'object') continue;
    const d = emptyChamberStats();
    m.chamberStats[c.id] = {
      runsStarted: int(o.runsStarted, 0, 0, 1e9), runsCompleted: int(o.runsCompleted, 0, 0, 1e9), playSeconds: num(o.playSeconds, 0),
      cashEarned: num(o.cashEarned, 0), hits: num(o.hits, 0), highestTier: int(o.highestTier, d.highestTier, 1, CONFIG.tiers.maxTier),
      peakBalls: int(o.peakBalls, 0, 0, 100000), fastestSeconds: num(o.fastestSeconds, 0), highestCoreReward: int(o.highestCoreReward, 0, 0, 1e15),
    };
  }
  const disc = Array.isArray(r.discovered) ? r.discovered : [];
  for (const t of disc) if (typeof t === 'number') discoverTier(m, Math.floor(t));
  return m;
}

/** Validates & normalizes an untrusted state object. Throws SaveError if unusable. */
export function sanitizeState(raw: any, now = Date.now()): GameState {
  if (!raw || typeof raw !== 'object') throw new SaveError('Save is not an object');
  const base = newState(now);
  const meta = sanitizeMeta(raw.meta);
  const chamber = isChamberId(raw.chamber) ? raw.chamber : DEFAULT_CHAMBER;
  const capacity = CONFIG.balls.capacity + Math.round(SKILL_NODES.filter((n) => n.effect === 'ballCapacity').reduce((a, n) => a + n.effectPerRank * Math.min(meta.skillRanks[n.id] ?? 0, n.maxRank), 0));

  const balls: GameState['balls'] = [];
  const seen = new Set<number>();
  if (!Array.isArray(raw.balls)) throw new SaveError('Missing ball inventory');
  for (const b of raw.balls) {
    if (!b || typeof b !== 'object') continue;
    const tier = int(b.tier, 1, 1, CONFIG.tiers.maxTier);
    let id = int(b.id, 0, 1);
    if (!id || seen.has(id)) id = 0;
    balls.push({ id, tier });
    if (id) seen.add(id);
  }
  let nextId = Math.max(int(raw.nextBallId, 1, 1), ...[...seen, 0].map((n) => n + 1));
  for (const b of balls) if (!b.id) b.id = nextId++;
  const capped = balls.slice(0, capacity);
  if (capped.length === 0) capped.push({ id: nextId++, tier: 1 }); // never leave the player ball-less

  let padLevels = Array.isArray(raw.padLevels) ? raw.padLevels.map((l: unknown) => int(l, 1, 1, 1000)) : [];
  padLevels = padLevels.slice(0, getChamber(chamber).capacity);
  if (padLevels.length === 0) padLevels = [1];

  const upgrades = { ...base.upgrades };
  const ru = raw.upgrades && typeof raw.upgrades === 'object' ? raw.upgrades : {};
  for (const id of UPGRADE_IDS) {
    const max = CONFIG.upgrades[id].maxLevel;
    upgrades[id] = int(ru[id], 0, 0, Number.isFinite(max) ? max : 100000);
  }

  const rs = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
  const ds = defaultSettings();
  const settings = {
    trails: typeof rs.trails === 'boolean' ? rs.trails : ds.trails,
    floatingText: typeof rs.floatingText === 'boolean' ? rs.floatingText : ds.floatingText,
    reducedEffects: typeof rs.reducedEffects === 'boolean' ? rs.reducedEffects : ds.reducedEffects,
    showFps: typeof rs.showFps === 'boolean' ? rs.showFps : ds.showFps,
  };

  for (const b of capped) discoverTier(meta, b.tier); // every owned ball has been obtained
  if (!meta.chamberStats[chamber]) meta.chamberStats[chamber] = { ...emptyChamberStats(), runsStarted: 1 };
  const lifetime = sanitizeStats(raw.lifetime), run = sanitizeStats(raw.run);
  // lifetime totals can never be below the current run's (heals any inconsistent older save)
  for (const k of Object.keys(lifetime) as (keyof Stats)[]) lifetime[k] = Math.max(lifetime[k], run[k]);

  const rr = raw.rate && typeof raw.rate === 'object' ? raw.rate : {};
  return {
    version: CONFIG.saveVersion,
    chamber,
    cash: num(raw.cash, 0),
    balls: capped,
    nextBallId: nextId,
    ballsPurchased: int(raw.ballsPurchased, 0),
    runMergeCount: int(raw.runMergeCount, 0, 0, 1e6),
    padLevels,
    upgrades,
    lifetime,
    run,
    rate: { ema: num(rr.ema, 0), seconds: num(rr.seconds, 0, 0, CONFIG.offline.historyCapSeconds) },
    lastActive: num(raw.lastActive, now, 0, 1e15),
    lastOfflineClaim: num(raw.lastOfflineClaim, 0, 0, 1e15),
    settings,
    meta,
    flags: { mergeTutorialSeen: !!(raw.flags && raw.flags.mergeTutorialSeen) },
  };
}

export function migrate(env: SaveEnvelope): any {
  let v = env.v;
  let st: any = env.state;
  if (!Number.isInteger(v) || v < 1) throw new SaveError('Unknown save version');
  if (v > CONFIG.saveVersion) throw new SaveError(`Save is from a newer version (v${v})`);
  while (v < CONFIG.saveVersion) {
    const m = MIGRATIONS[v];
    if (!m) throw new SaveError(`No migration from v${v}`);
    st = m(st);
    v++;
  }
  return st;
}

export function serialize(state: GameState, now = Date.now()): string {
  const env: SaveEnvelope = { v: CONFIG.saveVersion, savedAt: now, state };
  return JSON.stringify(env);
}

export function deserialize(text: string, now = Date.now()): GameState {
  let env: any;
  try { env = JSON.parse(text); } catch { throw new SaveError('Save is not valid JSON'); }
  if (!env || typeof env !== 'object' || !('state' in env)) throw new SaveError('Not an Infinite Bounce save');
  return sanitizeState(migrate(env as SaveEnvelope), now);
}

// ---------- export / import (base64 + checksum so casual corruption is detected) ----------
function checksum(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function b64encode(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}
function b64decode(s: string): string {
  const bin = atob(s);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function exportString(state: GameState, now = Date.now()): string {
  const json = serialize(state, now);
  return `IB1.${checksum(json)}.${b64encode(json)}`;
}

export function importString(text: string, now = Date.now()): GameState {
  const t = text.trim();
  const m = /^IB1\.([0-9a-f]{8})\.([A-Za-z0-9+/=]+)$/.exec(t);
  if (!m) {
    if (t.startsWith('{')) return deserialize(t, now); // raw JSON also accepted
    throw new SaveError('Unrecognized save format');
  }
  let json: string;
  try { json = b64decode(m[2]); } catch { throw new SaveError('Save data is corrupted'); }
  if (checksum(json) !== m[1]) throw new SaveError('Checksum mismatch - save is corrupted');
  return deserialize(json, now);
}

// ---------- localStorage ----------
export interface StorageLike {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

export interface LoadResult { state: GameState; fresh: boolean; recoveredFromBackup: boolean; error?: string }

export function loadGame(storage: StorageLike, now = Date.now()): LoadResult {
  let error: string | undefined;
  for (const [key, isBackup] of [[CONFIG.saveKey, false], [CONFIG.backupKey, true]] as const) {
    let text: string | null = null;
    try { text = storage.getItem(key); } catch { /* storage unavailable */ }
    if (!text) continue;
    try {
      return { state: deserialize(text, now), fresh: false, recoveredFromBackup: isBackup, error };
    } catch (e) {
      error = (e as Error).message;
    }
  }
  return { state: freshState(now), fresh: true, recoveredFromBackup: false, error };
}

/** Writes the save, keeping the previous good save as a backup. Returns false on failure. */
export function saveGame(storage: StorageLike, state: GameState, now = Date.now()): boolean {
  try {
    const prev = storage.getItem(CONFIG.saveKey);
    const next = serialize(state, now);
    if (prev) storage.setItem(CONFIG.backupKey, prev);
    storage.setItem(CONFIG.saveKey, next);
    return true;
  } catch {
    return false;
  }
}

export function wipeSave(storage: StorageLike): void {
  try { storage.removeItem(CONFIG.saveKey); storage.removeItem(CONFIG.backupKey); } catch { /* ignore */ }
}
