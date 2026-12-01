import { afterEach, describe, expect, it } from 'vitest';
import { ABILITIES, type AbilityId } from '../src/core/config';
import { abilityStatus, activeEffects } from '../src/core/abilities';
import { headlessGame, installClock, type Clock } from '../src/sim/headless';
import { BOARD, BONUS_LEVELS, MIN_BONUS, PHYS, SLOT_BONUS, clampRelease, geometry, simulateDrop, slotAt } from '../src/coredrop/board';
import { CONFIG, PRESTIGE } from '../src/core/config';
import { claimOffline } from '../src/core/offline';
import { performPrestige, prestigeReward, startingLoadout } from '../src/core/prestige';
import { commitDrop, coreDropBonus, coreDropFinal, coreDropRange, lockRebirth, rebirthLockHooks, resolveDrop, settleRebirth, skipDrop } from '../src/core/rebirthtx';
import { MIGRATIONS, deserialize, exportString, importString, sanitizePending, serialize } from '../src/core/save';
import { coreIncomeMultiplier } from '../src/core/skills';
import { cloneState, newState, type GameState } from '../src/core/state';
import { MAX_AMOUNT } from '../src/core/numeric';
import { buyBall } from '../src/core/actions';

const T = PRESTIGE.threshold;
const G = geometry();

function eligible(mult = 1): GameState {
  const s = newState(0);
  s.run.cashEarned = T * mult;
  s.lifetime.cashEarned = T * mult;
  s.run.playSeconds = 1800;
  s.cash = 12345;
  return s;
}
/** simulated reload: what the next session would load from storage */
const reload = (s: GameState, now = 5000) => deserialize(serialize(s, now), now);

describe('Core Drop reward calculation', () => {
  it('matches the spec table (ceil to whole Cores)', () => {
    const table: Array<[number, number[]]> = [
      [5, [6, 6, 6, 6]], [25, [26, 26, 27, 28]], [50, [51, 52, 54, 55]], [100, [102, 104, 107, 110]],
      [1000, [1020, 1040, 1070, 1100]], [10000, [10200, 10400, 10700, 11000]], [100000, [102000, 104000, 107000, 110000]],
      [1000000, [1020000, 1040000, 1070000, 1100000]],
    ];
    for (const [base, finals] of table) BONUS_LEVELS.forEach((b, i) => expect(coreDropFinal(base, b)).toBe(finals[i]));
  });
  it('no floating-point overshoot on exact percentages (100 × 7 % = 7, not 8)', () => {
    for (let base = 1; base <= 5000; base++) for (const b of BONUS_LEVELS) {
      const exact = (base * Math.round(b * 100)) / 100;
      expect(coreDropBonus(base, b)).toBe(Math.ceil(exact - 1e-9));
    }
  });
  it('small bases always get at least 1 bonus Core; range uses rounded amounts', () => {
    expect(coreDropBonus(1, 0.02)).toBe(1);
    expect(coreDropRange(5)).toEqual({ min: 6, max: 6, minBonus: 1, maxBonus: 1 });
    expect(coreDropRange(1000)).toEqual({ min: 1020, max: 1100, minBonus: 20, maxBonus: 100 });
  });
  it('large and extreme bases stay finite and capped', () => {
    expect(coreDropFinal(1e20, 0.1)).toBe(1.1e20);
    expect(coreDropBonus(1e300, 0.1)).toBeLessThanOrEqual(MAX_AMOUNT);
    expect(Number.isFinite(coreDropFinal(MAX_AMOUNT, 0.1))).toBe(true);
    expect(coreDropFinal(MAX_AMOUNT, 0.1)).toBe(MAX_AMOUNT);
    expect(coreDropBonus(0, 0.1)).toBe(0);
    expect(coreDropBonus(NaN, 0.1)).toBe(0);
  });
});

describe('Core Drop board physics', () => {
  it('board is symmetric and the slot widths shrink outward', () => {
    const w = BOARD.slotWidths;
    expect(w.reduce((a, b) => a + b, 0)).toBe(BOARD.width);
    for (let i = 0; i < 3; i++) expect(w[i]).toBe(w[6 - i]);
    expect(w[0]).toBeLessThan(w[1]); expect(w[1]).toBeLessThan(w[2]); expect(w[2]).toBeLessThan(w[3]);
    expect(SLOT_BONUS).toEqual([0.1, 0.07, 0.04, 0.02, 0.04, 0.07, 0.1]);
    for (const p of G.pegs) expect(G.pegs.some((q) => Math.abs(q.x - (BOARD.width - p.x)) < 1e-9 && q.y === p.y)).toBe(true);
    // every slot can fit the ball
    for (const sw of w) expect(sw - BOARD.dividerThickness).toBeGreaterThan(2 * BOARD.ballRadius);
  });
  it('release is restricted to the central area', () => {
    expect(clampRelease(-100)).toBe(G.releaseMin);
    expect(clampRelease(1e9)).toBe(G.releaseMax);
    expect(clampRelease(NaN)).toBe(BOARD.width / 2);
    expect(G.releaseMax - G.releaseMin).toBeLessThanOrEqual(BOARD.width / 3 + 1);
  });
  it('slot boundaries are unambiguous', () => {
    expect(slotAt(0, G)).toBe(0);
    expect(slotAt(BOARD.width / 2, G)).toBe(3);
    expect(slotAt(BOARD.width - 0.001, G)).toBe(6);
    for (let i = 1; i < G.edges.length - 1; i++) { expect(slotAt(G.edges[i] - 1e-6, G)).toBe(i - 1); expect(slotAt(G.edges[i], G)).toBe(i); }
  });
  it('deterministic replay: same seed + position → identical slot, time and trajectory', () => {
    for (let k = 0; k < 25; k++) {
      const x = G.releaseMin + ((G.releaseMax - G.releaseMin) * k) / 24, seed = 1234567 + k * 101;
      const a = simulateDrop(x, seed, { record: true }), b = simulateDrop(x, seed, { record: true });
      expect(b.slot).toBe(a.slot); expect(b.seconds).toBe(a.seconds); expect(b.frames).toEqual(a.frames);
      expect(simulateDrop(x, seed).slot).toBe(a.slot); // recording does not change the outcome
    }
  });
  it('contained, never stuck forever, always resolves within the limit (400 drops, all release positions)', () => {
    let maxT = 0;
    for (let i = 0; i < 400; i++) {
      const x = G.releaseMin + ((G.releaseMax - G.releaseMin) * i) / 399;
      const o = simulateDrop(x, 99 + i * 7919);
      expect(o.escaped).toBe(false);
      expect(o.seconds).toBeLessThanOrEqual(PHYS.maxSeconds);
      if (!o.fallback) expect(o.slot).toBeGreaterThanOrEqual(0);
      maxT = Math.max(maxT, o.seconds);
    }
    expect(maxT).toBeLessThan(PHYS.maxSeconds);
  });
  it('every slot is physically reachable and the distribution is near target (2 000 drops)', () => {
    const c = new Array(7).fill(0);
    const N = 2000;
    for (let i = 0; i < N; i++) c[simulateDrop(G.releaseMin + ((G.releaseMax - G.releaseMin) * (i + 0.5)) / N, 777 + i * 7919).slot]++;
    for (const n of c) expect(n).toBeGreaterThan(0);
    const lv = [c[3], c[2] + c[4], c[1] + c[5], c[0] + c[6]].map((n) => (100 * n) / N);
    expect(lv[0]).toBeGreaterThan(33); expect(lv[0]).toBeLessThan(47);
    expect(lv[1]).toBeGreaterThan(23); expect(lv[1]).toBeLessThan(37);
    expect(lv[2]).toBeGreaterThan(13); expect(lv[2]).toBeLessThan(27);
    expect(lv[3]).toBeGreaterThan(6); expect(lv[3]).toBeLessThan(14);
    expect(Math.abs(c[0] + c[1] + c[2] - (c[4] + c[5] + c[6])) / N).toBeLessThan(0.05); // left/right symmetry
  });
  it('physics is independent of the main machine (no shared engine or settings)', () => {
    const s = eligible();
    s.upgrades.gravity = 10;
    const a = simulateDrop(150, 42);
    buyBall(s);
    expect(simulateDrop(150, 42).slot).toBe(a.slot);
  });
});

describe('Core Drop transaction', () => {
  it('lock: base reward, chamber and seed are fixed; the machine is not reset yet', () => {
    const s = eligible(4);
    const base = prestigeReward(s);
    const tx = lockRebirth(s, 1000, 0, 'box', 77, 'tx1')!;
    expect(tx).toMatchObject({ id: 'tx1', status: 'awaiting', baseCores: base, chamber: 'box', seed: 77, prestigeNumber: 1 });
    expect(s.meta.cores).toBe(0);
    expect(s.meta.prestiges).toBe(0);
    expect(s.run.cashEarned).toBe(T * 4);
    // duplicate / stale confirmations do nothing
    expect(lockRebirth(s, 1001, 0, 'box')).toBeNull();
    expect(s.pendingRebirth!.id).toBe('tx1');
    expect(performPrestige(s, 1002, 0, 'box')).toBeNull();
  });
  it('rejects locked chambers, stale prestige counts and ineligible runs', () => {
    expect(lockRebirth(eligible(), 1, 3, 'box')).toBeNull();
    expect(lockRebirth(eligible(), 1, 0, 'tower')).toBeNull();
    expect(lockRebirth(newState(0), 1, 0, 'box')).toBeNull();
  });
  it('play: commit → resolve → settle awards the final reward exactly once', () => {
    const s = eligible(9);
    const base = prestigeReward(s);
    const tx = lockRebirth(s, 1000, 0, 'box', 4242, 'tx2')!;
    expect(skipDrop(s, 'nope', 1)).toBeNull();
    expect(commitDrop(s, 'tx2', 1e9, 1100)!.releaseX).toBe(G.releaseMax);
    expect(commitDrop(s, 'tx2', 150, 1101)).toBeNull(); // no second drop / repositioning
    expect(skipDrop(s, 'tx2', 1102)).toBeNull(); // cannot skip after dropping
    const expected = simulateDrop(G.releaseMax, 4242);
    const r = resolveDrop(s, 'tx2', 1200)!;
    expect(r.slot).toBe(expected.slot);
    expect(r.bonusCores).toBe(coreDropBonus(base, SLOT_BONUS[expected.slot]));
    expect(resolveDrop(s, 'tx2', 1201)).toBeNull();
    const res = settleRebirth(s, tx.id, 1300)!;
    expect(res.cores).toBe(r.finalCores);
    expect(s.meta.cores).toBe(r.finalCores);
    expect(s.meta.lifetimeCoresEarned).toBe(r.finalCores);
    expect(s.meta.prestiges).toBe(1);
    expect(s.meta.highestCoreReward).toBe(r.finalCores);
    expect(s.pendingRebirth).toBeUndefined();
    expect(s.meta.history.at(-1)).toMatchObject({ cores: r.finalCores, baseCores: base, bonusCores: r.bonusCores, dropMode: 'played', dropBonus: r.bonus });
    expect(s.meta.coreDrop.drops).toBe(1);
    expect(s.meta.coreDrop.landings.reduce((a, b) => a + b, 0)).toBe(1);
    expect(coreIncomeMultiplier(s.meta)).toBeCloseTo(1 + 0.01 * r.finalCores!, 10);
    // duplicate Continue
    expect(settleRebirth(s, tx.id, 1400)).toBeNull();
    expect(s.meta.cores).toBe(r.finalCores);
  });
  it('skip: minimum bonus, counted separately from physical 2 % landings', () => {
    const s = eligible(16);
    const base = prestigeReward(s);
    lockRebirth(s, 1, 0, 'box', 1, 'tx3');
    const p = skipDrop(s, 'tx3', 2)!;
    expect(p).toMatchObject({ mode: 'skipped', bonus: MIN_BONUS, bonusCores: coreDropBonus(base, 0.02) });
    expect(commitDrop(s, 'tx3', 150, 3)).toBeNull();
    settleRebirth(s, 'tx3', 4);
    expect(s.meta.coreDrop).toMatchObject({ skips: 1, drops: 0, landings: [0, 0, 0, 0], skipBonusCores: coreDropBonus(base, 0.02) });
    expect(s.meta.history.at(-1)!.dropMode).toBe('skipped');
  });
  it('settlement applies the existing reset and the selected chamber + starting loadout', () => {
    const s = eligible(2);
    s.meta.prestiges = 1; s.meta.currentThreshold = T; // a funnel save with access
    s.meta.chamberAccess = ['box', 'funnel'];
    lockRebirth(s, 1, 1, 'funnel', 5, 'tx4');
    skipDrop(s, 'tx4', 2);
    const lo = startingLoadout(s, 'funnel');
    settleRebirth(s, 'tx4', 3);
    expect(s.chamber).toBe('funnel');
    expect(s.cash).toBe(lo.cash);
    expect(s.balls.length).toBe(lo.ballCount);
    expect(s.run.cashEarned).toBe(0);
    expect(s.meta.currentThreshold).toBeGreaterThan(T);
    expect(s.lastActive).toBe(3);
  });
  it('reload at every step restores the same transaction and never re-rolls', () => {
    const s = eligible(25);
    lockRebirth(s, 10, 0, 'box', 999, 'tx5');
    let r = reload(s);
    expect(r.pendingRebirth).toMatchObject({ id: 'tx5', status: 'awaiting', seed: 999, baseCores: s.pendingRebirth!.baseCores });
    commitDrop(r, 'tx5', 120, 20);
    r = reload(r);
    expect(r.pendingRebirth).toMatchObject({ status: 'committed', releaseX: 120 });
    const a = cloneState(r), b = cloneState(r);
    resolveDrop(a, 'tx5', 30); resolveDrop(b, 'tx5', 31);
    expect(a.pendingRebirth!.slot).toBe(b.pendingRebirth!.slot); // reload during the drop: same outcome
    r = reload(a);
    expect(r.pendingRebirth).toMatchObject({ status: 'resolved', slot: a.pendingRebirth!.slot, finalCores: a.pendingRebirth!.finalCores });
    settleRebirth(r, 'tx5', 40);
    const after = reload(r);
    expect(after.pendingRebirth).toBeUndefined();
    expect(after.meta.cores).toBe(a.pendingRebirth!.finalCores);
    expect(settleRebirth(after, 'tx5', 50)).toBeNull();
  });
  it('interrupted persistence: an unsaved settlement leaves the stored resolved transaction to settle exactly once', () => {
    const s = eligible(4);
    lockRebirth(s, 1, 0, 'box', 3, 'tx6');
    skipDrop(s, 'tx6', 2);
    const stored = serialize(s); // last successful write
    settleRebirth(s, 'tx6', 3); // ... the write after this fails
    const restored = deserialize(stored);
    expect(restored.meta.cores).toBe(0);
    expect(restored.pendingRebirth!.status).toBe('resolved');
    const r = settleRebirth(restored, 'tx6', 4)!;
    expect(restored.meta.cores).toBe(r.cores);
    expect(settleRebirth(restored, 'tx6', 5)).toBeNull();
  });
  it('export / import with a pending transaction keeps its committed state', () => {
    const s = eligible(4);
    lockRebirth(s, 1, 0, 'box', 31337, 'tx7');
    commitDrop(s, 'tx7', 170, 2);
    const imp = importString(exportString(s));
    expect(imp.pendingRebirth).toMatchObject({ id: 'tx7', status: 'committed', seed: 31337, releaseX: 170 });
    const slot = resolveDrop(imp, 'tx7', 3)!.slot;
    expect(slot).toBe(simulateDrop(170, 31337).slot);
  });
  it('sanitizing recomputes amounts and drops inconsistent transactions', () => {
    const s = eligible(4);
    lockRebirth(s, 1, 0, 'box', 3, 'tx8');
    skipDrop(s, 'tx8', 2);
    const raw = JSON.parse(JSON.stringify(s.pendingRebirth));
    expect(sanitizePending({ ...raw, finalCores: 1e12, bonusCores: 1e12 }, s.meta)!.finalCores).toBe(s.pendingRebirth!.finalCores);
    expect(sanitizePending({ ...raw, prestigeNumber: 7 }, s.meta)).toBeNull();
    expect(sanitizePending({ ...raw, status: 'weird' }, s.meta)).toBeNull();
    expect(sanitizePending({ ...raw, status: 'committed', releaseX: undefined }, s.meta)).toBeNull();
    expect(sanitizePending({ ...raw, baseCores: -5 }, s.meta)).toBeNull();
    expect(sanitizePending({ ...raw, seed: 1.5 }, s.meta)).toBeNull();
  });
  it('no income while pending: offline time is not credited and the next machine starts from settlement', () => {
    const s = eligible(4);
    s.rate = { ema: 1e6, seconds: 600 };
    s.lastActive = 0;
    lockRebirth(s, 1000, 0, 'box', 3, 'tx9');
    expect(s.lastActive).toBe(1000);
    // the Game layer stamps lastActive instead of claiming while pending; claimOffline itself is never called then
    s.lastActive = 3_600_000;
    skipDrop(s, 'tx9', 3_600_000);
    settleRebirth(s, 'tx9', 3_600_000);
    expect(s.rate).toEqual({ ema: 0, seconds: 0 });
    const rep = claimOffline(s, 3_600_000 + 3_600_000);
    expect(rep.awarded).toBe(false); // the fresh machine has no income history yet
  });
  it('offline earnings accrued before confirming stay in the locked base reward', () => {
    const s = eligible(1);
    s.run.cashEarned = T * 0.99;
    s.rate = { ema: T, seconds: 600 };
    s.lastActive = 0;
    claimOffline(s, 3_600_000);
    expect(s.run.cashEarned).toBeGreaterThan(T);
    const base = prestigeReward(s);
    expect(lockRebirth(s, 3_600_001, 0, 'box', 1, 'tx10')!.baseCores).toBe(base);
  });
  it('lock hooks run once at lock time (Overdrive integration point)', () => {
    const calls: number[] = [];
    rebirthLockHooks.push((_s, now) => calls.push(now));
    try {
      const s = eligible(1);
      lockRebirth(s, 77, 0, 'box', 1, 'tx11');
      lockRebirth(s, 78, 0, 'box', 1, 'tx12');
      expect(calls).toEqual([77]);
    } finally { rebirthLockHooks.pop(); }
  });
});

describe('Core Drop save migration (schema 9 → 10)', () => {
  const v8 = () => {
    const s = eligible(3);
    s.meta.prestiges = 4; s.meta.cores = 120; s.meta.lifetimeCoresEarned = 150; s.meta.highestCoreReward = 40;
    s.meta.history = [{ n: 4, at: 1, durationSeconds: 100, runEarnings: 5e6, cores: 40, highestTier: 3, peakBalls: 5, peakRate: 10, threshold: T, chamber: 'box' }];
    const st: any = JSON.parse(JSON.stringify(s));
    delete st.meta.coreDrop; delete st.pendingRebirth; st.version = 9;
    return { st, s };
  };
  it('adds zeroed statistics and no pending Rebirth; nothing else changes', () => {
    const { st, s } = v8();
    const out = deserialize(JSON.stringify({ v: 9, savedAt: 1, state: st }), 2);
    expect(out.version).toBe(CONFIG.saveVersion);
    expect(out.meta.coreDrop).toEqual({ drops: 0, skips: 0, fallbacks: 0, bonusCores: 0, skipBonusCores: 0, landings: [0, 0, 0, 0], highestBonus: 0, sumLandingPct: 0, sumEffectivePct: 0 });
    expect(out.pendingRebirth).toBeUndefined();
    expect(out.meta.cores).toBe(120);
    expect(out.meta.lifetimeCoresEarned).toBe(150);
    expect(out.meta.history).toEqual(s.meta.history); // no invented Core Drop outcome on old records
    expect(out.cash).toBe(s.cash);
    expect(out.run).toEqual(s.run);
  });
  it('is idempotent', () => {
    const { st } = v8();
    const once = MIGRATIONS[9]!(st);
    expect(MIGRATIONS[9]!(once)).toEqual(once);
    // a v0.3.3 (schema 8) save goes through the Overdrive step and then this one
    const old8: any = JSON.parse(JSON.stringify(st)); delete old8.abilities; delete old8.automation; delete old8.abilityClock;
    const out = deserialize(JSON.stringify({ v: 8, savedAt: 1, state: old8 }), 2);
    expect(out.meta.coreDrop.drops).toBe(0); expect(out.automation.autoMerge.enabled).toBe(false); expect(out.meta.cores).toBe(120);
  });
});

describe('Core Drop × v0.4.0 Overdrive integration (headless Game, real physics)', () => {
  const T1 = 1_800_000_000_000;
  let restore: (() => void) | null = null;
  afterEach(() => { restore?.(); restore = null; });
  const ODR = { od_overdrive: 1, od_gravity: 1, od_frenzy: 1, od_madness: 1, idle_eff: 1, idle_automerge: 10 };
  const machine = () => {
    const s = newState(T1, 1e9);
    s.meta.prestiges = 1; s.meta.skillRanks = { ...ODR }; s.meta.currentThreshold = PRESTIGE.threshold;
    s.balls = new Array(30).fill(0).map((_, i) => ({ id: i + 1, tier: 1 + (i % 3) })); s.nextBallId = 31;
    s.padLevels = [3, 3, 2, 2]; s.lastActive = T1;
    s.automation.autoMerge = { enabled: true, minBalls: 1, maxTier: 0, reserve: 0 };
    s.run.cashEarned = PRESTIGE.threshold * 9; s.lifetime.cashEarned = s.run.cashEarned;
    return s;
  };
  const start = (acts: AbilityId[]) => {
    const clock: Clock = { t: T1 };
    restore = installClock(clock, 11);
    const h = headlessGame(machine(), clock);
    h.step(2);
    for (const id of acts) expect(h.game.activateAbility(id).ok).toBe(true);
    h.step(3);
    return { ...h, clock };
  };
  const ALL: AbilityId[] = ['overdrive', 'gravitySurge', 'criticalFrenzy', 'mergeMadness'];
  for (const acts of [['overdrive'], ['gravitySurge'], ['criticalFrenzy'], ['mergeMadness'], ALL] as AbilityId[][]) {
    it(`Rebirth while ${acts.join(' + ')} active: effects end at lock, full cooldowns start, Core Drop is unaffected`, () => {
      const h = start(acts);
      const g = h.game;
      for (const id of acts) expect(abilityStatus(g.state, id, h.clock.t).phase).toBe('active');
      const base = prestigeReward(g.state);
      const lockAt = h.clock.t;
      const tx = g.confirmRebirth(1, 'box')!;
      expect(tx.baseCores).toBe(base); // live ability income before the lock counts normally (it is in run earnings)
      expect(activeEffects(g.state, lockAt + 1)).toEqual({ incomeMult: 1, gravityAdd: 0, frenzy: false, mergeDiscount: 0 });
      for (const id of acts) expect(g.state.abilities[id].cooldownUntil).toBe(lockAt + ABILITIES[id].cooldown * 1000);
      // frozen machine: no income, no merges (Auto Merge stopped), no activations
      const snap = JSON.stringify({ cash: g.state.cash, e: g.state.run.cashEarned, b: g.state.balls, m: g.state.run.merges });
      h.step(30);
      expect(JSON.stringify({ cash: g.state.cash, e: g.state.run.cashEarned, b: g.state.balls, m: g.state.run.merges })).toBe(snap);
      expect(g.autoMergeCount).toBe(0);
      for (const id of ALL) expect(g.activateAbility(id).ok).toBe(false);
      // the drop is a pure function of the committed seed and position: abilities cannot change it
      g.dropCoreBall(tx.id, 160);
      const r = g.resolveCoreDrop(tx.id)!;
      expect(r.slot).toBe(simulateDrop(160, tx.seed).slot);
      expect(r.bonusCores).toBe(coreDropBonus(base, r.bonus!)); // no ability multiplier on the bonus
      const cd = { ...g.state.abilities };
      h.step(10); // cooldowns keep elapsing in real time
      const res = g.settleCoreDrop(tx.id)!;
      expect(res.cores).toBe(r.finalCores);
      for (const id of ALL) expect(g.state.abilities[id].cooldownUntil).toBe(cd[id].cooldownUntil); // preserved, not reset
      for (const id of acts) expect(abilityStatus(g.state, id, h.clock.t).phase).toBe('cooldown'); // not reactivated
      expect(g.state.automation.autoMerge.enabled).toBe(true); // settings persist into the next machine
      expect(g.state.meta.skillRanks.od_overdrive).toBe(1);
      const before = g.state.run.cashEarned;
      h.step(20);
      expect(g.state.run.cashEarned).toBeGreaterThan(before); // the next machine earns
    });
  }
  it('Auto Merge resumes on the next machine with a fresh timer', () => {
    const h = start([]);
    const g = h.game;
    const tx = g.confirmRebirth(1, 'box')!;
    g.skipCoreDrop(tx.id);
    g.settleCoreDrop(tx.id);
    g.state.balls = [{ id: 1, tier: 1 }, { id: 2, tier: 1 }]; g.state.nextBallId = 3; g.state.cash = 1e6;
    g.applyState();
    h.step(2);
    expect(g.state.run.merges).toBeGreaterThan(0);
  });
  it('a reload during Core Drop keeps abilities ended and the machine frozen', () => {
    const h = start(['overdrive']);
    const tx = h.game.confirmRebirth(1, 'box')!;
    const s = deserialize(h.storage.getItem(CONFIG.saveKey)!, h.clock.t + 60_000);
    expect(s.pendingRebirth!.id).toBe(tx.id);
    expect(activeEffects(s, h.clock.t + 60_000).incomeMult).toBe(1);
  });
});
