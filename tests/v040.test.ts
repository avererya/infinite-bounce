import { afterEach, describe, expect, it } from 'vitest';
import {
  addCash, upgradeLowestPad, autoMergeInterval, autoMergeOnce, autoMergeRank, executeBulk, executeMerge, mergeTier, planAutoMerge, planBulk, planMerge, stepAutoMergeTimer,
} from '../src/core/actions';
import { ABILITIES, ABILITY_IDS, CONFIG, type AbilityId } from '../src/core/config';
import {
  ballCost, expectedCritFactor, hitValue, liveCritChance, mergeCost, mergePriceWith, padCost, padUpgradeCost, priceBall, priceMerge, stateCritChance,
  stateGravityMultiplier, upgradeCost,
} from '../src/core/economy';
import { abilityStatus, activateAbility, activeEffects, syncAbilityClock, type ActiveEffects } from '../src/core/abilities';
import { parseAmount } from '../src/core/format';
import { claimOffline, computeOffline } from '../src/core/offline';
import { performPrestige } from '../src/core/prestige';
import { RateTracker, representativeRate } from '../src/core/rate';
import { MIGRATIONS, deserialize, serialize } from '../src/core/save';
import { ABILITY_COSTS, OVERDRIVE_HUB_ID, SKILL_NODES } from '../src/core/skillconfig';
import { NODE_BY_ID, buySkill, coreIncomeMultiplier, nodeStatus, prereqsMet, previewPurchase, rankCost, totalNodeCost } from '../src/core/skills';
import { emptyStats, newState, type GameState } from '../src/core/state';
import { headlessGame, installClock, type Clock } from '../src/sim/headless';

const T0 = 1_800_000_000_000;
const setBalls = (s: GameState, tiers: number[]) => { s.balls = tiers.map((t, i) => ({ id: i + 1, tier: t })); s.nextBallId = tiers.length + 1; };
/** a post-Rebirth state with the given skill ranks (prerequisites included by the caller) */
function post(ranks: Record<string, number> = {}, cash = 0): GameState {
  const s = newState(T0, cash);
  s.meta.prestiges = 1; s.meta.skillRanks = { ...ranks };
  return s;
}
const AM = (rank: number, extra: Record<string, number> = {}) => post({ idle_eff: 1, idle_automerge: rank, ...extra });

describe('v0.4.0 skill tree: Auto Merge and the Overdrive branch', () => {
  it('Auto Merge needs only Offline Efficiency (not Offline Duration or Idle Mastery); ten ranks cost 19,435 Cores', () => {
    const n = NODE_BY_ID.idle_automerge;
    expect(n.reserved).toBeFalsy();
    expect(n.prereqs).toEqual(['idle_eff']);
    expect(totalNodeCost(n)).toBe(19_435);
    expect(CONFIG.autoMerge.costs).toEqual([10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000]);
    const s = post({}); s.meta.cores = 1e6;
    expect(buySkill(s, 'idle_automerge')).toEqual({ ok: false, reason: 'prereq' });
    expect(buySkill(s, 'idle_eff').ok).toBe(true);
    expect(buySkill(s, 'idle_automerge')).toEqual({ ok: true, cost: 10, rank: 1 });
    expect(s.meta.skillRanks.idle_dur ?? 0).toBe(0); expect(s.meta.skillRanks.idle_mastery ?? 0).toBe(0);
    // existing Idle nodes keep their prerequisites
    expect(NODE_BY_ID.idle_dur.prereqs).toEqual(['idle_eff']); expect(NODE_BY_ID.idle_mastery.prereqs).toEqual(['idle_dur']);
  });
  it('all ten intervals: 60, 30, 15, 10, 5, 2, 1, 0.5, 0.25, 0.1 s (higher ranks replace the interval)', () => {
    const want = [60, 30, 15, 10, 5, 2, 1, 0.5, 0.25, 0.1];
    expect(autoMergeInterval(AM(0))).toBe(Infinity);
    want.forEach((iv, i) => { expect(autoMergeInterval(AM(i + 1))).toBe(iv); expect(autoMergeRank(AM(i + 1))).toBe(i + 1); });
  });
  it('four abilities are independent: each needs only the free Overdrive hub, 82,560 Cores each, 349,675 with Auto Merge', () => {
    const ab = SKILL_NODES.filter((n) => n.branch === 'overdrive' && !n.hub);
    expect(ab.map((n) => n.ability)).toEqual(['overdrive', 'gravitySurge', 'criticalFrenzy', 'mergeMadness']);
    for (const n of ab) { expect(n.prereqs).toEqual([OVERDRIVE_HUB_ID]); expect(totalNodeCost(n)).toBe(82_560); expect(n.costs).toEqual([...ABILITY_COSTS]); }
    expect(ab.reduce((a, n) => a + totalNodeCost(n), 0) + totalNodeCost(NODE_BY_ID.idle_automerge)).toBe(349_675);
    const s = post({}); s.meta.cores = 10;
    expect(prereqsMet(s.meta, NODE_BY_ID.od_madness)).toBe(true);
    expect(buySkill(s, 'od_madness')).toEqual({ ok: true, cost: 10, rank: 1 }); // without any other ability
    expect(buySkill(s, OVERDRIVE_HUB_ID).ok).toBe(false); // the hub is free and never sold
    expect(nodeStatus(s.meta, NODE_BY_ID[OVERDRIVE_HUB_ID])).toBe('maxed');
  });
  it('no node overlaps another (centres ≥ 100 tree units apart)', () => {
    for (const a of SKILL_NODES) for (const b of SKILL_NODES) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.id} vs ${b.id}`).toBeGreaterThanOrEqual(100);
  });
  it('Core spending confirmation still applies (>10 % of available Cores) and spending lowers the passive bonus', () => {
    const s = post({}); s.meta.cores = 50;
    const pv = previewPurchase(s, 'od_overdrive')!;
    expect(pv.cost).toBe(10); expect(pv.needsConfirm).toBe(true);
    buySkill(s, 'od_overdrive');
    expect(coreIncomeMultiplier(s.meta)).toBeCloseTo(1.4, 10);
  });
});

describe('v0.4.0 Auto Merge', () => {
  it('disabled by default, waits with a reason, and merges the HIGHEST affordable eligible pair through the shared transaction', () => {
    const s = AM(10); setBalls(s, [1, 1, 2, 2, 3, 3]); s.cash = 1e9;
    expect(s.automation.autoMerge.enabled).toBe(false);
    expect(planAutoMerge(s)).toEqual({ kind: 'wait', reason: 'disabled' });
    expect(autoMergeOnce(s)).toBeNull();
    s.automation.autoMerge.enabled = true;
    const p = planAutoMerge(s);
    expect(p).toEqual({ kind: 'ready', tier: 3, cost: priceMerge(s, 3) });
    const r = autoMergeOnce(s)!;
    expect(r.tier).toBe(4); expect(r.auto).toBe(true);
    expect(s.tierMergeCounts[2]).toBe(1); expect(s.run.merges).toBe(1); expect(s.run.autoMerges).toBe(1); expect(s.lifetime.autoMerges).toBe(1);
    expect(s.run.autoMergeSpend).toBe(r.cost); expect(s.meta.discovered).toContain(4);
  });
  it('falls back to a cheaper pair when the best is unaffordable; insufficient cash is reported', () => {
    const s = AM(5); s.automation.autoMerge.enabled = true; setBalls(s, [1, 1, 3, 3]);
    s.cash = priceMerge(s, 1);
    expect(autoMergeOnce(s)!.tier).toBe(2);
    s.cash = 0;
    expect(planAutoMerge(s)).toMatchObject({ kind: 'wait', reason: 'cash' });
  });
  it('minimum ball count: never below it, waits when already at/below it; manual merges ignore it', () => {
    const s = AM(5); s.automation.autoMerge = { enabled: true, minBalls: 4, maxTier: 0, reserve: 0 }; setBalls(s, [1, 1, 1, 1]); s.cash = 1e6;
    expect(planAutoMerge(s)).toEqual({ kind: 'wait', reason: 'min-balls' }); // 4 balls, min 4: a merge would leave 3
    expect(autoMergeOnce(s)).toBeNull();
  });
  it('minimum ball count is respected exactly', () => {
    const s = AM(5); s.automation.autoMerge = { enabled: true, minBalls: 4, maxTier: 0, reserve: 0 }; setBalls(s, [1, 1, 1, 1, 1]); s.cash = 1e6;
    expect(autoMergeOnce(s)).not.toBeNull(); expect(s.balls.length).toBe(4);
    expect(planAutoMerge(s)).toEqual({ kind: 'wait', reason: 'min-balls' });
    expect(autoMergeOnce(s)).toBeNull();
    expect(executeMerge(s, planMerge(s))).not.toBeNull(); // manual bypass
    expect(s.balls.length).toBe(3);
  });
  it('maximum resulting tier: Gold (T3) allows Standard→Copper and Copper→Gold, never Gold→Emerald', () => {
    const s = AM(5); s.automation.autoMerge = { enabled: true, minBalls: 1, maxTier: 3, reserve: 0 }; setBalls(s, [3, 3]); s.cash = 1e12;
    expect(planAutoMerge(s)).toEqual({ kind: 'wait', reason: 'max-tier' });
    setBalls(s, [1, 1, 2, 2, 3, 3]);
    expect(autoMergeOnce(s)!.tier).toBe(3);
    expect(autoMergeOnce(s)!.tier).toBe(2);
    expect(s.balls.filter((b) => b.tier === 3).length).toBe(3);
    expect(executeMerge(s, planMerge(s))!.tier).toBe(4); // still available manually
  });
  it('cash reserve: $1M cash, $750K reserve → may spend up to $250K, never below the reserve', () => {
    const s = AM(5); s.automation.autoMerge = { enabled: true, minBalls: 1, maxTier: 0, reserve: 750_000 }; s.cash = 1_000_000;
    setBalls(s, [5, 5]); // T5 merge: 960,400 → over the budget
    expect(planAutoMerge(s)).toMatchObject({ kind: 'wait', reason: 'reserve' });
    setBalls(s, [4, 4, 5, 5]); // T4: 68,600 fits in 250K
    const r = autoMergeOnce(s)!;
    expect(r.tier).toBe(5); expect(s.cash).toBe(1_000_000 - 68_600); expect(s.cash).toBeGreaterThanOrEqual(750_000);
    // manual merges ignore the reserve
    s.cash = 960_400; setBalls(s, [5, 5]); expect(executeMerge(s, planMerge(s))).not.toBeNull(); // to $0
    expect(s.cash).toBe(0);
  });
  it('Merge Madness discounts automatic merges with the same formula; one attempt never merges twice', () => {
    const s = AM(10, { od_madness: 1 }); s.automation.autoMerge.enabled = true; setBalls(s, [4, 4]); s.cash = 1e9;
    activateAbility(s, 'mergeMadness', T0);
    const want = Math.max(1, Math.ceil(mergeCost(4, 0) * 0.25));
    expect(planAutoMerge(s, T0 + 1000)).toEqual({ kind: 'ready', tier: 4, cost: want });
    expect(autoMergeOnce(s, T0 + 1000)!.cost).toBe(want);
    expect(autoMergeOnce(s, T0 + 1000)).toBeNull(); // the pair is gone: no duplicate transaction
    expect(s.run.madnessMerges).toBe(1); expect(s.run.madnessSaved).toBe(mergeCost(4, 0) - want);
  });
  it('timer: at most one attempt per interval, never banks missed intervals (no catch-up)', () => {
    let t = stepAutoMergeTimer(0, 0.25, 0.1); expect(t.fire).toBe(true); expect(t.timer).toBe(0);
    t = stepAutoMergeTimer(0, 3600, 5); expect(t.fire).toBe(true); expect(t.timer).toBe(0); // an hour-long frame = one attempt
    t = stepAutoMergeTimer(0, 0.04, 0.1); expect(t.fire).toBe(false);
    expect(stepAutoMergeTimer(0, 1, Infinity).fire).toBe(false);
  });
  it('no offline merges: claiming offline income never merges', () => {
    const s = AM(10); s.automation.autoMerge.enabled = true; setBalls(s, [1, 1, 1, 1]); s.cash = 1e6; s.rate = { ema: 10, seconds: 600 }; s.lastActive = T0;
    claimOffline(s, T0 + 3 * 3600e3);
    expect(s.balls.length).toBe(4); expect(s.run.merges).toBe(0);
  });
  it('ranks, settings and enabled state persist across Rebirth and save/reload', () => {
    const s = AM(7); s.automation.autoMerge = { enabled: true, minBalls: 12, maxTier: 9, reserve: 2.5e9 };
    s.run.cashEarned = s.meta.currentThreshold * 4;
    expect(performPrestige(s, T0 + 5000)).not.toBeNull();
    expect(s.automation.autoMerge).toEqual({ enabled: true, minBalls: 12, maxTier: 9, reserve: 2.5e9 });
    expect(autoMergeRank(s)).toBe(7);
    const r = deserialize(serialize(s, T0 + 6000), T0 + 6000);
    expect(r.automation.autoMerge).toEqual({ enabled: true, minBalls: 12, maxTier: 9, reserve: 2.5e9 });
    expect(r.meta.skillRanks.idle_automerge).toBe(7);
  });
});

describe('v0.4.0 bulk purchasing', () => {
  it('×5 balls costs the exact sum of the next five individual prices (not 5 × the next price)', () => {
    const s = newState(T0, 1e6); s.ballsPurchased = 3;
    const want = [3, 4, 5, 6, 7].reduce((a, k) => a + ballCost(k), 0);
    const p = planBulk(s, 'ball', 5);
    expect(p).toMatchObject({ count: 5, cost: want, unit: ballCost(3) });
    expect(want).not.toBe(5 * ballCost(3));
    const before = s.cash;
    expect(executeBulk(s, p)).toBe(5);
    expect(before - s.cash).toBe(want); expect(s.ballsPurchased).toBe(8); expect(s.run.ballsBought).toBe(5);
  });
  it('partial fulfilment: ×10 with cash for 4 buys 4 and shows their exact total; nothing affordable → count 0 with the next price', () => {
    const s = newState(T0, 0);
    const four = [0, 1, 2, 3].reduce((a, k) => a + ballCost(k), 0);
    s.cash = four + ballCost(4) - 1;
    expect(planBulk(s, 'ball', 10)).toMatchObject({ count: 4, cost: four, limit: 'cash' });
    s.cash = 5;
    expect(planBulk(s, 'ball', 10)).toMatchObject({ count: 0, cost: 0, unit: 10 });
    expect(executeBulk(s, planBulk(s, 'ball', 10))).toBeNull();
  });
  it('MAX respects ball capacity and pad slots', () => {
    const s = newState(T0, 1e300);
    expect(planBulk(s, 'ball', 'max')).toMatchObject({ count: CONFIG.balls.capacity - 1, limit: 'capacity' });
    const pads = planBulk(s, 'pad', 'max');
    expect(pads.limit).toBe('capacity');
    executeBulk(s, pads);
    expect(s.padLevels.length).toBe(13);
    expect(planBulk(s, 'pad', 5).count).toBe(0);
  });
  it('regular upgrades stop at their maximum rank (Gravity 10) and charge each level once', () => {
    const s = newState(T0, 1e300);
    const p = planBulk(s, 'upgrade', 'max', 'gravity');
    expect(p).toMatchObject({ count: 10, limit: 'max' });
    expect(p.cost).toBe(Array.from({ length: 10 }, (_, i) => upgradeCost('gravity', i)).reduce((a, b) => a + b, 0));
    executeBulk(s, p);
    expect(s.upgrades.gravity).toBe(10); expect(planBulk(s, 'upgrade', 5, 'gravity').count).toBe(0);
  });
  it('bulk pad upgrades behave exactly like repeated taps: always the lowest-level pad first', () => {
    const s = newState(T0, 0); s.padLevels = [3, 1, 2, 1];
    s.cash = padUpgradeCost(1) * 2 + padUpgradeCost(2) * 3;
    const p = planBulk(s, 'padUp', 5);
    expect(p.count).toBe(5);
    const taps = JSON.parse(JSON.stringify(s)) as GameState;
    for (let i = 0; i < 5; i++) upgradeLowestPad(taps);
    executeBulk(s, p);
    expect(s.padLevels).toEqual(taps.padLevels); // identical to five taps of the Upgrade Pad button
    expect(s.padLevels).toEqual([3, 3, 3, 3]); // 1→2 (slot 1), 1→2 (slot 3), then 2→3 on slots 1, 2, 3: never one pad repeatedly
  });
  it('existing discounts apply to every unit (Ball Discount)', () => {
    const s = post({ eng_cap: 1, eng_ball: 10 }, 1e6);
    const p = planBulk(s, 'ball', 5);
    let want = 0; for (let k = 0; k < 5; k++) want += Math.max(1, Math.ceil(ballCost(k) * 0.7));
    expect(p.cost).toBe(want);
    expect(priceBall(s)).toBe(Math.ceil(10 * 0.7));
  });
  it('large numbers: MAX at $1e300 is bounded and fast, never charges more than the plan, never goes negative', () => {
    const s = newState(T0, 1e300); s.padLevels = new Array(13).fill(1); s.chamber = 'box';
    const t = performance.now();
    const p = planBulk(s, 'padUp', 'max');
    expect(performance.now() - t).toBeLessThan(250);
    expect(p.count).toBeGreaterThan(100); expect(Number.isFinite(p.cost)).toBe(true);
    for (const id of ['ballValue', 'padEfficiency', 'critMultiplier'] as const) expect(planBulk(s, 'upgrade', 'max', id).count).toBeLessThan(CONFIG.bulk.maxUnits);
    executeBulk(s, p);
    expect(s.cash).toBeGreaterThanOrEqual(0); expect(Number.isFinite(s.cash)).toBe(true);
  });
  it('stale plans buy nothing: a state change between display and tap is detected', () => {
    const s = newState(T0, 1e6);
    const p = planBulk(s, 'ball', 5);
    s.ballsPurchased += 1; // e.g. another purchase happened
    const before = s.cash;
    expect(executeBulk(s, p)).toBeNull(); expect(s.cash).toBe(before); expect(s.balls.length).toBe(1);
    s.cash = p.cost - 1; s.ballsPurchased -= 1;
    expect(executeBulk(s, p)).toBeNull(); // no longer affordable
  });
  it('displayed price equals the executed charge for pads and upgrades too', () => {
    const s = newState(T0, 1e15);
    for (const [kind, id] of [['pad', undefined], ['padUp', undefined], ['upgrade', 'ballValue']] as const) {
      const p = planBulk(s, kind, 10, id);
      const before = s.cash;
      executeBulk(s, p);
      expect(before - s.cash).toBe(p.cost);
    }
    expect(padCost(1)).toBe(100);
  });
});

describe('v0.4.0 active abilities: timing', () => {
  const ALL = { od_overdrive: 1, od_gravity: 1, od_frenzy: 1, od_madness: 1 };
  it('locked without ranks or before the tree unlocks; rank tables match the spec', () => {
    const s = newState(T0);
    for (const id of ABILITY_IDS) expect(abilityStatus(s, id, T0).phase).toBe('locked');
    expect(activateAbility(s, 'overdrive', T0)).toEqual({ ok: false, reason: 'locked' });
    expect(ABILITIES.overdrive.values).toEqual([3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(ABILITIES.overdrive.durations).toEqual([30, 35, 40, 45, 50, 55, 60, 65, 70, 75]);
    expect(ABILITIES.gravitySurge.values).toEqual([0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95]);
    expect(ABILITIES.gravitySurge.durations).toEqual([20, 22, 24, 26, 28, 30, 32, 34, 36, 38]);
    expect(ABILITIES.criticalFrenzy.durations).toEqual([15, 20, 25, 30, 35, 40, 45, 50, 55, 60]);
    expect(ABILITIES.mergeMadness.values).toEqual([0.75, 0.77, 0.79, 0.81, 0.83, 0.85, 0.87, 0.89, 0.91, 0.93]);
    expect(ABILITIES.mergeMadness.durations).toEqual([30, 35, 40, 45, 50, 55, 60, 65, 70, 75]);
    expect([ABILITIES.overdrive.cooldown, ABILITIES.gravitySurge.cooldown, ABILITIES.criticalFrenzy.cooldown, ABILITIES.mergeMadness.cooldown]).toEqual([300, 180, 300, 300]);
  });
  it('activation, expiry, cooldown starting at the END of the effect, no self-stacking, no early reactivation', () => {
    const s = post({ od_overdrive: 3 });
    expect(activateAbility(s, 'overdrive', T0)).toEqual({ ok: true, until: T0 + 40_000 });
    expect(activeEffects(s, T0 + 39_999).incomeMult).toBe(5);
    expect(activateAbility(s, 'overdrive', T0 + 1000)).toEqual({ ok: false, reason: 'active' });
    expect(activeEffects(s, T0 + 40_000).incomeMult).toBe(1);
    expect(abilityStatus(s, 'overdrive', T0 + 40_000)).toMatchObject({ phase: 'cooldown', remaining: 300 });
    expect(activateAbility(s, 'overdrive', T0 + 339_999)).toEqual({ ok: false, reason: 'cooldown' });
    expect(activateAbility(s, 'overdrive', T0 + 340_000).ok).toBe(true);
    expect(s.run.overdriveActivations).toBe(2); expect(s.lifetime.overdriveActivations).toBe(2);
  });
  it('different abilities run simultaneously', () => {
    const s = post(ALL);
    for (const id of ABILITY_IDS) expect(activateAbility(s, id, T0).ok).toBe(true);
    expect(activeEffects(s, T0 + 10_000)).toEqual({ incomeMult: 3, gravityAdd: 0.5, frenzy: true, mergeDiscount: 0.75 });
  });
  it('rank upgrades during an effect do not change it (snapshot); the next activation uses the new rank', () => {
    const s = post({ od_overdrive: 1 }); s.meta.cores = 1e6;
    activateAbility(s, 'overdrive', T0);
    buySkill(s, 'od_overdrive'); buySkill(s, 'od_overdrive');
    expect(activeEffects(s, T0 + 29_000).incomeMult).toBe(3);
    expect(activeEffects(s, T0 + 30_000).incomeMult).toBe(1); // still 30 s, not 40
    expect(abilityStatus(s, 'overdrive', T0 + 400_000)).toMatchObject({ phase: 'ready', value: 5, duration: 40 });
  });
  it('reload during an effect and during a cooldown: timestamps persist, time keeps running, nothing is extended', () => {
    const s = post(ALL);
    activateAbility(s, 'gravitySurge', T0 - 25_000); activateAbility(s, 'overdrive', T0); // chronological (an earlier time later = a clock change)
    syncAbilityClock(s, T0 + 10_000);
    const r = deserialize(serialize(s, T0 + 10_000), T0 + 12_000);
    expect(abilityStatus(r, 'overdrive', T0 + 12_000)).toMatchObject({ phase: 'active', remaining: 18 });
    expect(abilityStatus(r, 'gravitySurge', T0 + 12_000)).toMatchObject({ phase: 'cooldown' });
    expect(abilityStatus(r, 'gravitySurge', T0 + 12_000).remaining).toBeCloseTo(180 - 17, 6);
    // closed for 10 minutes: the effect expired and the cooldown finished while away
    const later = deserialize(serialize(r, T0 + 12_000), T0 + 612_000);
    expect(abilityStatus(later, 'overdrive', T0 + 612_000).phase).toBe('ready');
  });
  it('Rebirth ends running effects and starts their FULL cooldown; running cooldowns are not reset', () => {
    const s = post(ALL);
    activateAbility(s, 'criticalFrenzy', T0 - 100_000); activateAbility(s, 'overdrive', T0);
    s.run.cashEarned = s.meta.currentThreshold * 2;
    const cfCd = s.abilities.criticalFrenzy.cooldownUntil;
    performPrestige(s, T0 + 5000);
    expect(abilityStatus(s, 'overdrive', T0 + 5000)).toMatchObject({ phase: 'cooldown', remaining: 300 });
    expect(activeEffects(s, T0 + 5001).incomeMult).toBe(1);
    expect(s.abilities.criticalFrenzy.cooldownUntil).toBe(cfCd);
    expect(s.lifetime.overdriveActivations).toBe(1); expect(s.run.overdriveActivations).toBe(0);
  });
  it('backwards clock changes never extend an effect or a cooldown; corrupt timestamps are capped', () => {
    const s = post({ od_overdrive: 10 });
    activateAbility(s, 'overdrive', T0); // 75 s
    syncAbilityClock(s, T0 + 20_000);
    syncAbilityClock(s, T0 - 3_600_000); // clock set back one hour
    expect(abilityStatus(s, 'overdrive', T0 - 3_600_000).remaining).toBeCloseTo(55, 6);
    // a save made at a later wall-clock time than the device now reports
    syncAbilityClock(s, T0 - 3_600_000 + 5000);
    const r = deserialize(serialize(s, 0), T0 - 7_200_000);
    expect(abilityStatus(r, 'overdrive', T0 - 7_200_000).remaining).toBeCloseTo(50, 6);
    const bad = JSON.parse(serialize(post({ od_overdrive: 1 }), T0));
    bad.state.abilities = { overdrive: { startedAt: 'x', activeUntil: 9e14, cooldownUntil: Infinity, rank: 1, value: 3, duration: 30 } };
    const c = deserialize(JSON.stringify(bad), T0);
    expect(abilityStatus(c, 'overdrive', T0).remaining).toBeLessThanOrEqual(30);
  });
});

describe('v0.4.0 active abilities: effects', () => {
  const fx = (p: Partial<ActiveEffects>): ActiveEffects => ({ incomeMult: 1, gravityAdd: 0, frenzy: false, mergeDiscount: 0, ...p });
  it('Overdrive multiplies the live payout and stacks multiplicatively with everything else (crits included)', () => {
    const s = post({ inc_ball: 3, inc_global: 2 }); s.meta.cores = 37; s.upgrades.ballValue = 4; s.upgrades.critMultiplier = 2;
    for (const crit of [false, true]) expect(hitValue(s, 6, 3, crit, fx({ incomeMult: 7 }))).toBeCloseTo(hitValue(s, 6, 3, crit) * 7, 6);
  });
  it('Critical Frenzy: effective chance exactly 100 % (not added), normal chance restored after, crit power and Double Hit unchanged', () => {
    const s = post({ inc_critc: 3, od_frenzy: 1 }); s.upgrades.critChance = 5; s.upgrades.doubleHit = 20;
    expect(liveCritChance(s, fx({ frenzy: true }))).toBe(1);
    expect(liveCritChance(s)).toBeCloseTo(stateCritChance(s), 12);
    expect(stateCritChance(s)).toBeCloseTo(0.05 + 0.10 + 0.03, 12);
    expect(expectedCritFactor(s, fx({ frenzy: true }))).toBeCloseTo(hitValue(s, 1, 1, true) / hitValue(s, 1, 1, false), 12);
  });
  it('Gravity Surge adds to the regular + permanent sum relative to baseline (never multiplies it)', () => {
    const s = post({ eng_cap: 1, eng_ball: 1, eng_pad: 1, eng_bounce: 5 }); s.upgrades.gravity = 10;
    expect(stateGravityMultiplier(s)).toBeCloseTo(1.75, 12);
    expect(stateGravityMultiplier(s, fx({ gravityAdd: 0.95 }))).toBeCloseTo(2.70, 12);
  });
  it('Merge Madness: $1M raw × (1 − 50 %) × (1 − 75 %) = $125K; one final ceil; never free; manual and auto share it', () => {
    const s = post({});
    s.tierMergeCounts[4] = 0;
    expect(mergeCost(5, 0, 0.5 * 0.25)).toBe(Math.ceil(960_400 * 0.125));
    expect(Math.ceil(1_000_000 * (1 - 0.5) * (1 - 0.75))).toBe(125_000);
    expect(mergePriceWith(s, 1, 0.93)).toBe(Math.ceil(25 * 0.07)); // 2, never 0
    expect(mergePriceWith(s, 1, 0.99)).toBeGreaterThanOrEqual(1);
    s.meta.skillRanks = { eng_cap: 1, eng_ball: 1, eng_pad: 1, eng_bounce: 1, eng_merge: 10, od_madness: 1 };
    activateAbility(s, 'mergeMadness', T0);
    expect(priceMerge(s, 7, T0 + 1)).toBe(mergeCost(7, 0, 0.5 * 0.25));
    expect(priceMerge(s, 7)).toBe(mergeCost(7, 0, 0.5)); // no `now` → no ability
    // never touches ball, pad or upgrade prices
    expect(priceBall(s)).toBe(10);
  });
  it('expiry between display and execution: the shown discounted merge is refused, nothing charged', () => {
    const s = post({ od_madness: 1 }); setBalls(s, [6, 6]); s.cash = 1e12;
    activateAbility(s, 'mergeMadness', T0);
    const shown = planMerge(s, T0 + 29_000);
    const before = s.cash;
    expect(executeMerge(s, shown, T0 + 30_000)).toBeNull(); // Madness ended at T0 + 30 s
    expect(s.cash).toBe(before); expect(s.tierMergeCounts[5]).toBe(0);
    expect(executeMerge(s, planMerge(s, T0 + 30_000), T0 + 30_000)!.cost).toBe(mergeCost(6, 0));
  });
});

describe('v0.4.0 offline protection (headless Game, real physics)', () => {
  let restore: (() => void) | null = null;
  afterEach(() => { restore?.(); restore = null; });
  const machine = () => {
    const s = post({ od_overdrive: 10, od_gravity: 10, od_frenzy: 10, od_madness: 1 }, 0);
    s.chamber = 'box'; setBalls(s, new Array(20).fill(4)); s.padLevels = [2, 2, 2, 1, 1];
    s.upgrades.critChance = 10; s.upgrades.critMultiplier = 5; s.upgrades.doubleHit = 10; s.lastActive = T0;
    return s;
  };
  const run = (act: AbilityId[]) => {
    const clock: Clock = { t: T0 };
    restore = installClock(clock, 7);
    const h = headlessGame(machine(), clock);
    h.step(20);
    for (const id of act) h.game.activateAbility(id);
    h.step(60);
    const real = h.game.state.run.cashEarned;
    const rate = representativeRate(h.game.state.rate);
    restore(); restore = null;
    return { rate, real };
  };
  it('Overdrive and Critical Frenzy do not inflate the saved offline rate; Gravity Surge seconds are left out of it', () => {
    const base = run([]);
    const od = run(['overdrive']), cf = run(['criticalFrenzy']), gs = run(['gravitySurge']), all = run(['overdrive', 'gravitySurge', 'criticalFrenzy']);
    expect(od.real).toBeGreaterThan(base.real * 4); // the live income really was boosted …
    for (const r of [od, cf, gs, all]) expect(r.rate / base.rate).toBeGreaterThan(0.6); // … but the saved baseline stays comparable
    for (const r of [od, cf, gs, all]) expect(r.rate / base.rate).toBeLessThan(1.45);
  });
  it('offline earnings are computed from the baseline only (no ability term in the formula)', () => {
    const s = machine(); s.rate = { ema: 100, seconds: 600 };
    activateAbility(s, 'overdrive', T0);
    const a = computeOffline(s, T0 + 3600e3);
    const b = computeOffline({ ...s, abilities: newState(T0).abilities }, T0 + 3600e3);
    expect(a.earnings).toBe(b.earnings);
  });
  it('RateTracker: HUD shows real income, the EMA receives the baseline and skips excluded seconds', () => {
    const st = { ema: 0, seconds: 0 };
    const r = new RateTracker(st);
    for (let i = 0; i < 60; i++) r.tick(1, 1000, 100, false);
    expect(r.perSecond).toBeCloseTo(1000, 6);
    expect(representativeRate(st)).toBeCloseTo(100, 6);
    const sec = st.seconds;
    for (let i = 0; i < 30; i++) r.tick(1, 5000, 5000, true);
    expect(st.seconds).toBe(sec); expect(representativeRate(st)).toBeCloseTo(100, 6);
  });
});

describe('v0.4.0 save compatibility', () => {
  it('a v8 (v0.3.3) save migrates additively: progress untouched, new fields at their defaults', () => {
    const s = newState(T0, 12345); s.meta.prestiges = 3; s.meta.cores = 77; s.meta.lifetimeCoresEarned = 200; s.meta.skillRanks = { idle_eff: 2 }; s.meta.nodeSpent = { idle_eff: 3 };
    setBalls(s, [1, 2, 3]); s.padLevels = [2, 1]; s.tierMergeCounts[0] = 4; s.run.merges = 4; s.lifetime.merges = 9; s.settings.trails = false;
    const st: any = JSON.parse(JSON.stringify(s));
    delete st.abilities; delete st.automation; delete st.abilityClock; delete st.settings.bulk; st.version = 8;
    for (const k of Object.keys(emptyStats())) if (!(k in newStatsV8)) { delete st.run[k]; delete st.lifetime[k]; }
    const r = deserialize(JSON.stringify({ v: 8, savedAt: T0, state: st }), T0);
    expect(r.version).toBe(CONFIG.saveVersion); expect(MIGRATIONS[8]).toBeTypeOf('function');
    expect(r.cash).toBe(12345); expect(r.balls).toEqual(s.balls); expect(r.padLevels).toEqual([2, 1]); expect(r.tierMergeCounts[0]).toBe(4);
    expect(r.meta.cores).toBe(77); expect(r.meta.skillRanks).toEqual({ idle_eff: 2 }); expect(r.settings.trails).toBe(false);
    expect(r.settings.bulk).toBe(1);
    expect(r.automation.autoMerge).toEqual({ enabled: false, minBalls: 1, maxTier: 0, reserve: 0 });
    for (const id of ABILITY_IDS) expect(r.abilities[id]).toEqual({ startedAt: 0, activeUntil: 0, cooldownUntil: 0, rank: 0, value: 0, duration: 0 });
    expect(r.run.autoMerges).toBe(0); expect(r.lifetime.overdriveActivations).toBe(0); expect(r.lifetime.merges).toBe(9);
  });
  it('invalid automation values are rejected (negative / NaN reserve, out-of-range minimum, unknown tier)', () => {
    const s = AM(3);
    const j = JSON.parse(serialize(s, T0));
    j.state.automation = { autoMerge: { enabled: 'yes', minBalls: 1e9, maxTier: 99, reserve: -5 } };
    const r = deserialize(JSON.stringify(j), T0);
    expect(r.automation.autoMerge.enabled).toBe(false); expect(r.automation.autoMerge.minBalls).toBe(50);
    expect(r.automation.autoMerge.maxTier).toBe(25); expect(r.automation.autoMerge.reserve).toBe(0);
    j.state.settings.bulk = 7;
    expect(deserialize(JSON.stringify(j), T0).settings.bulk).toBe(1);
  });
});

describe('v0.4.0 large-number input for the cash reserve', () => {
  it('parses abbreviations and scientific notation, rejects invalid / negative / non-finite', () => {
    expect(parseAmount('100K')).toBe(100_000); expect(parseAmount('5M')).toBe(5e6); expect(parseAmount('2.5B')).toBe(2.5e9);
    expect(parseAmount('$750k')).toBe(750_000); expect(parseAmount('1,250')).toBe(1250); expect(parseAmount('1e12')).toBe(1e12);
    expect(parseAmount('3qa')).toBe(3e15); expect(parseAmount('0')).toBe(0);
    for (const bad of ['', '-5', 'abc', '1e999', 'Infinity', 'NaN', '5X', '1e3K', '1.2.3']) expect(parseAmount(bad), bad).toBeNull();
  });
});

/** the Stats keys a v0.3.3 save carried (new v0.4.0 keys are absent from old saves) */
const newStatsV8 = { cashEarned: 0, hits: 0, crits: 0, doubleHits: 0, ballsBought: 0, padsBought: 0, padUpgrades: 0, upgradesBought: 0, merges: 0, playSeconds: 0, highestTier: 0, biggestHit: 0, peakBalls: 0, peakRate: 0 };
void addCash; void mergeTier; void rankCost;
