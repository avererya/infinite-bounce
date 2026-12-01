import { describe, expect, it } from 'vitest';
import { buyBall, buyPad, buyUpgrade, mergeBest, mergeTier, planMerge } from '../src/core/actions';
import { mergeCost } from '../src/core/economy';
import { CONFIG } from '../src/core/config';
import {
  SaveError, deserialize, exportString, importString, loadGame, sanitizeState, saveGame, serialize, wipeSave, type StorageLike,
} from '../src/core/save';
import { newState } from '../src/core/state';
import { getChamber } from '../src/physics/chambers';

function memStorage(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
}

function progressed() {
  const s = newState(1000);
  s.cash = 1e6;
  for (let i = 0; i < 6; i++) buyBall(s);
  buyPad(s); buyPad(s);
  buyUpgrade(s, 'ballValue', 3); buyUpgrade(s, 'critChance', 2);
  s.cash += 1000; mergeTier(s, 1);
  s.padLevels[1] = 4;
  s.rate = { ema: 12.5, seconds: 400 };
  s.lifetime.cashEarned = 123456; s.run.cashEarned = 4567;
  s.settings.trails = false;
  return s;
}

describe('save round trip', () => {
  it('preserves all progression', () => {
    const s = progressed();
    const back = deserialize(serialize(s), 5000);
    expect(back.cash).toBe(s.cash);
    expect(back.balls).toEqual(s.balls);
    expect(back.ballsPurchased).toBe(s.ballsPurchased);
    expect(back.padLevels).toEqual(s.padLevels);
    expect(back.upgrades).toEqual(s.upgrades);
    expect(back.lifetime).toEqual(s.lifetime);
    expect(back.run).toEqual(s.run);
    expect(back.rate).toEqual(s.rate);
    expect(back.lastActive).toBe(s.lastActive);
    expect(back.settings).toEqual(s.settings);
    expect(back.nextBallId).toBeGreaterThan(Math.max(...s.balls.map((b) => b.id)));
  });
  it('localStorage save/load with backup rotation', () => {
    const st = memStorage();
    const s = progressed();
    expect(saveGame(st, s)).toBe(true);
    expect(loadGame(st).state.cash).toBe(s.cash);
    s.cash += 50;
    saveGame(st, s);
    expect(st.data.has(CONFIG.backupKey)).toBe(true);
    // corrupt the main save: should recover from backup
    st.data.set(CONFIG.saveKey, '{not json');
    const r = loadGame(st);
    expect(r.recoveredFromBackup).toBe(true);
    expect(r.fresh).toBe(false);
    expect(r.state.balls.length).toBe(s.balls.length);
  });
  it('starts fresh when nothing is stored, or everything is corrupted', () => {
    const st = memStorage();
    expect(loadGame(st).fresh).toBe(true);
    st.data.set(CONFIG.saveKey, 'garbage'); st.data.set(CONFIG.backupKey, '[]');
    const r = loadGame(st);
    expect(r.fresh).toBe(true);
    expect(r.error).toBeTruthy();
    expect(r.state.balls).toHaveLength(1);
  });
  it('save failure is reported, not thrown', () => {
    const bad: StorageLike = { getItem: () => null, setItem: () => { throw new Error('quota'); }, removeItem: () => {} };
    expect(saveGame(bad, newState())).toBe(false);
  });
  it('wipeSave removes both keys', () => {
    const st = memStorage(); saveGame(st, newState()); saveGame(st, newState());
    wipeSave(st);
    expect(st.data.size).toBe(0);
  });
});

describe('validation', () => {
  it('rejects non-saves', () => {
    expect(() => deserialize('nope')).toThrow(SaveError);
    expect(() => deserialize('{"hello":1}')).toThrow(SaveError);
    expect(() => deserialize('{"v":1,"state":null}')).toThrow(SaveError);
    expect(() => deserialize(JSON.stringify({ v: 999, state: {} }))).toThrow(/newer/);
    expect(() => deserialize(JSON.stringify({ v: 0, state: {} }))).toThrow(SaveError);
  });
  it('sanitizes hostile or damaged values', () => {
    const st = sanitizeState({
      cash: -50, balls: [{ id: 1, tier: 99 }, { id: 1, tier: -3 }, null, { id: 'x', tier: 'y' }],
      padLevels: [0, 'a', 3, 1e9, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], upgrades: { ballValue: -4, gravity: 9999, nope: 5 },
      lifetime: { cashEarned: NaN }, rate: { ema: Infinity, seconds: -1 }, lastActive: 'tomorrow',
    }, 777);
    expect(st.cash).toBe(0);
    expect(st.balls.every((b) => b.tier >= 1 && b.tier <= CONFIG.tiers.maxTier)).toBe(true);
    expect(new Set(st.balls.map((b) => b.id)).size).toBe(st.balls.length);
    expect(st.padLevels.length).toBeLessThanOrEqual(getChamber(st.chamber).capacity);
    expect(st.padLevels.every((l) => l >= 1)).toBe(true);
    expect(st.upgrades.ballValue).toBe(0);
    expect(st.upgrades.gravity).toBe(CONFIG.upgrades.gravity.maxLevel);
    expect(st.lifetime.cashEarned).toBe(0);
    expect(Number.isFinite(st.rate.ema)).toBe(true);
    expect(st.lastActive).toBe(777);
  });
  it('never leaves the player without a ball', () => {
    expect(sanitizeState({ balls: [null] }).balls.length).toBe(1);
  });
  it('requires ball inventory', () => {
    expect(() => sanitizeState({ cash: 5 })).toThrow(SaveError);
  });
});

describe('export / import', () => {
  it('round trips', () => {
    const s = progressed();
    const text = exportString(s);
    expect(text.startsWith('IB1.')).toBe(true);
    const back = importString(text);
    expect(back.cash).toBe(s.cash);
    expect(back.padLevels).toEqual(s.padLevels);
  });
  it('detects tampering / corruption', () => {
    const text = exportString(progressed());
    const parts = text.split('.');
    const flipped = parts[0] + '.' + parts[1] + '.' + parts[2].replace(/A/, 'B').replace(/Q/, 'R');
    expect(() => importString(flipped === text ? text.slice(0, -4) + 'AAAA' : flipped)).toThrow(SaveError);
    expect(() => importString('IB1.00000000.!!!')).toThrow(SaveError);
    expect(() => importString('hello world')).toThrow(SaveError);
    expect(() => importString('')).toThrow(SaveError);
  });
  it('accepts raw JSON saves and tolerates whitespace', () => {
    const s = progressed();
    expect(importString('  ' + serialize(s) + '\n').cash).toBe(s.cash);
    expect(importString('\n' + exportString(s) + '  ').cash).toBe(s.cash);
  });
});

describe('v0.1 save compatibility', () => {
  // A save exactly as written by v0.1.0 (no merge-cost fields exist in the save format).
  const v01 = JSON.stringify({
    v: 1, savedAt: 1_700_000_000_000,
    state: {
      version: 1, cash: 12345.5,
      balls: [{ id: 1, tier: 1 }, { id: 5, tier: 3 }, { id: 6, tier: 3 }, { id: 7, tier: 2 }], nextBallId: 8, ballsPurchased: 11,
      padLevels: [3, 2, 2], upgrades: { ballValue: 4, padEfficiency: 2, bouncePower: 1, critChance: 3, critMultiplier: 0 },
      lifetime: { cashEarned: 99999, hits: 500, crits: 20, ballsBought: 11, padsBought: 2, padUpgrades: 4, upgradesBought: 10, merges: 6, playSeconds: 900, highestTier: 3, biggestHit: 40 },
      run: { cashEarned: 99999, hits: 500, crits: 20, ballsBought: 11, padsBought: 2, padUpgrades: 4, upgradesBought: 10, merges: 6, playSeconds: 900, highestTier: 3, biggestHit: 40 },
      rate: { ema: 33, seconds: 900 }, lastActive: 1_700_000_000_000, lastOfflineClaim: 0,
      settings: { trails: true, floatingText: true, reducedEffects: false, showFps: false },
    },
  });
  it('loads unchanged: progression preserved, nothing retroactively charged', () => {
    const s = deserialize(v01, 1_700_000_100_000);
    expect(s.cash).toBe(12345.5);
    expect(s.balls.map((b) => b.tier)).toEqual([1, 3, 3, 2]);
    expect(s.ballsPurchased).toBe(11);
    expect(s.padLevels).toEqual([3, 2, 2]);
    expect(s.lifetime.merges).toBe(6);
    expect(s.upgrades.ballValue).toBe(4);
  });
  it('migrates v1 → current: the old global run counter is not turned into per-tier counters (v0.3.3), totals kept', () => {
    const s = deserialize(v01);
    expect(s.version).toBe(CONFIG.saveVersion);
    expect(s.tierMergeCounts).toEqual(new Array(CONFIG.tiers.maxTier - 1).fill(0));
    expect(s.run.merges).toBe(6);
    expect(s.lifetime.merges).toBe(6);
    expect('runMergeCount' in s).toBe(false);
  });
  it('migrates a v2 (v0.2.0) save, keeping Cores/skills and merge totals', () => {
    const env = JSON.parse(v01);
    env.v = 2; env.state.version = 2;
    env.state.meta = { cores: 7, lifetimeCoresEarned: 10, lifetimeCoresSpent: 3, prestiges: 2, highestCoreReward: 6, fastestPrestigeSeconds: 900, bestRunEarnings: 1e11, skillRanks: { inc_global: 1 }, history: [] };
    env.state.run.merges = 4; env.state.lifetime.merges = 30;
    const s = deserialize(JSON.stringify(env));
    expect(s.tierMergeCounts.every((n) => n === 0)).toBe(true);
    expect(s.run.merges).toBe(4);
    expect(s.lifetime.merges).toBe(30);
    expect(s.meta.prestiges).toBe(2);
    expect(s.meta.lifetimeCoresEarned).toBe(10);
    expect(s.cash).toBe(12345.5);
  });
  it('no retroactive charge: cash/balls unchanged, next merge priced from the (zeroed) tier counter', () => {
    const s = deserialize(v01);
    expect(s.cash).toBe(12345.5);
    s.cash = mergeCost(3) + 10;
    expect(planMerge(s)).toMatchObject({ kind: 'ready', tier: 3, cost: mergeCost(3) });
    mergeBest(s);
    expect(s.cash).toBe(10);
    expect(s.tierMergeCounts[2]).toBe(1);
    expect(s.run.merges).toBe(7);
  });
  it('per-tier counters persist through save/load and export/import', () => {
    const s = deserialize(v01); s.tierMergeCounts[0] = 17; s.tierMergeCounts[5] = 3; s.tierMergeCounts[23] = 1;
    for (const back of [deserialize(serialize(s)), importString(exportString(s))]) expect(back.tierMergeCounts).toEqual(s.tierMergeCounts);
    const st = memStorage(); saveGame(st, s); expect(loadGame(st).state.tierMergeCounts).toEqual(s.tierMergeCounts);
  });
  it('rejects corrupted counters (negative/NaN/huge/wrong type/short/long arrays) safely', () => {
    const s = deserialize(v01);
    for (const bad of [-5, 'x', null, 1e30, NaN, Infinity, 2.7]) {
      const env = JSON.parse(serialize(s)); env.state.tierMergeCounts = [bad, 4, bad];
      const r = deserialize(JSON.stringify(env)).tierMergeCounts;
      expect(r).toHaveLength(CONFIG.tiers.maxTier - 1);
      expect(r.every((n) => Number.isInteger(n) && n >= 0 && n <= 1e9)).toBe(true);
      expect(r[1]).toBe(4);
    }
    for (const bad of ['garbage', { 0: 5 }, new Array(60).fill(2), undefined]) {
      const env = JSON.parse(serialize(s)); env.state.tierMergeCounts = bad;
      const r = deserialize(JSON.stringify(env)).tierMergeCounts;
      expect(r).toHaveLength(CONFIG.tiers.maxTier - 1);
      expect(r.every((n) => Number.isInteger(n) && n >= 0)).toBe(true);
    }
  });
  it('heals saves where lifetime totals were somehow below the run totals', () => {
    const env = JSON.parse(v01); env.state.lifetime.cashEarned = 50; env.state.lifetime.merges = 1;
    const s = deserialize(JSON.stringify(env));
    expect(s.lifetime.cashEarned).toBe(99999);
    expect(s.lifetime.merges).toBe(6);
  });
  it('saves written now round-trip at the current save version', () => {
    expect(CONFIG.saveVersion).toBe(10);
    const s = deserialize(v01);
    const again = deserialize(serialize(s));
    expect(again.balls).toEqual(s.balls);
    expect(again.tierMergeCounts).toEqual(s.tierMergeCounts);
  });
});
