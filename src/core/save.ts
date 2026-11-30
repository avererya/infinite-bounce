import { CONFIG, UPGRADE_IDS } from './config';
import { PAD_SLOT_COUNT } from '../physics/geometry';
import { defaultSettings, emptyStats, newState, type GameState, type Stats } from './state';

/** Versioned save handling: serialize, validate/sanitize, migrate, import/export. */

export interface SaveEnvelope { v: number; savedAt: number; state: unknown }

type Migration = (old: any) => any;
/** migrations[n] upgrades a version-n state to version n+1 */
export const MIGRATIONS: Record<number, Migration> = {
  /**
   * v1 → v2 (game v0.1.2): add the current-run merge counter for cumulative merge pricing.
   * v1 had no prestige, so `run.merges` counted every merge of the current run and is reliable.
   * If it is missing or invalid we fall back to 0 (conservative: never charges the player for history).
   */
  1: (old: any) => {
    const st = old && typeof old === 'object' ? { ...old } : old;
    if (st && typeof st === 'object') {
      const m = st.run && typeof st.run === 'object' ? st.run.merges : undefined;
      st.runMergeCount = typeof m === 'number' && Number.isFinite(m) && m >= 0 ? Math.floor(m) : 0;
    }
    return st;
  },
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

/** Validates & normalizes an untrusted state object. Throws SaveError if unusable. */
export function sanitizeState(raw: any, now = Date.now()): GameState {
  if (!raw || typeof raw !== 'object') throw new SaveError('Save is not an object');
  const base = newState(now);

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
  const capped = balls.slice(0, CONFIG.balls.capacity * 4);
  if (capped.length === 0) capped.push({ id: nextId++, tier: 1 }); // never leave the player ball-less

  let padLevels = Array.isArray(raw.padLevels) ? raw.padLevels.map((l: unknown) => int(l, 1, 1, 1000)) : [];
  padLevels = padLevels.slice(0, PAD_SLOT_COUNT);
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

  const lifetime = sanitizeStats(raw.lifetime), run = sanitizeStats(raw.run);
  // lifetime totals can never be below the current run's (heals any inconsistent older save)
  for (const k of Object.keys(lifetime) as (keyof Stats)[]) lifetime[k] = Math.max(lifetime[k], run[k]);

  const rr = raw.rate && typeof raw.rate === 'object' ? raw.rate : {};
  return {
    version: CONFIG.saveVersion,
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
  return { state: newState(now), fresh: true, recoveredFromBackup: false, error };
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
