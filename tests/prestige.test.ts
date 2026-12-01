import { describe, expect, it } from 'vitest';
import { buyBall, buyUpgrade } from '../src/core/actions';
import { CONFIG, PRESTIGE, MIN_PRICE } from '../src/core/config';
import { ballCapacity, getModifiers, hitMultiplier, hitValue, priceBall, priceMerge, stateCritChance } from '../src/core/economy';
import { claimOffline, computeOffline, offlineLimits } from '../src/core/offline';
import { baseCores, nextCoreProgress, performPrestige, prestigeEligible, prestigeReward, startingLoadout } from '../src/core/prestige';
import { MIGRATIONS, deserialize, sanitizeState, serialize } from '../src/core/save';
import { NODE_BY_ID, buySkill, coreIncomeMultiplier, coresSpentOnRanks, discounted, nodeStatus, rankCost, skillEffects, totalNodeCost, treeUnlocked } from '../src/core/skills';
import { SKILL_NODES, ROOT_ID } from '../src/core/skillconfig';
import { newState } from '../src/core/state';

const T = PRESTIGE.threshold;
function eligible(mult = 1) {
  const s = newState(0);
  s.run.cashEarned = T * mult;
  s.lifetime.cashEarned = T * mult;
  s.run.playSeconds = 1800;
  s.cash = 12345;
  return s;
}
function post(cores: number, ranks: Record<string, number> = {}) {
  const s = newState(0);
  s.meta.prestiges = 1;
  s.meta.cores = cores;
  s.meta.lifetimeCoresEarned = cores + coresSpentOnRanks(ranks);
  s.meta.lifetimeCoresSpent = coresSpentOnRanks(ranks);
  s.meta.skillRanks = { ...ranks };
  for (const [id, r] of Object.entries(ranks)) s.meta.nodeSpent[id] = coresSpentOnRanks({ [id]: r });
  return s;
}

describe('prestige eligibility and reward', () => {
  it('uses run earnings, not current cash', () => {
    const s = newState(0);
    s.cash = T * 10; // lots of cash but nothing earned
    expect(prestigeEligible(s)).toBe(false);
    s.run.cashEarned = T - 1;
    expect(prestigeEligible(s)).toBe(false);
    expect(prestigeReward(s)).toBe(0);
    s.run.cashEarned = T;
    expect(prestigeEligible(s)).toBe(true);
  });
  it('pays 5 Cores at the threshold and scales with sqrt', () => {
    expect(baseCores(T, T)).toBeCloseTo(PRESTIGE.rewardScale, 9);
    const s = eligible(4);
    expect(prestigeReward(s)).toBe(Math.floor(PRESTIGE.rewardScale * 2));
    expect(prestigeReward(eligible(100))).toBe(Math.floor(PRESTIGE.rewardScale * 10));
  });
  it('Core Rewards node multiplies the reward', () => {
    const s = eligible(1);
    s.meta.prestiges = 1;
    s.meta.skillRanks = { inc_core: 10 };
    expect(prestigeReward(s)).toBe(Math.floor(5 * 2));
  });
  it('next-Core progress is a sane fraction', () => {
    const p = nextCoreProgress(eligible(1.3));
    expect(p.fraction).toBeGreaterThanOrEqual(0);
    expect(p.fraction).toBeLessThanOrEqual(1);
  });
});

describe('performPrestige', () => {
  it('rejects when not eligible and changes nothing', () => {
    const s = newState(0);
    const before = JSON.stringify(s);
    expect(performPrestige(s, 1)).toBeNull();
    expect(JSON.stringify(s)).toBe(before);
  });
  it('awards Cores, resets the run and preserves permanent data', () => {
    const s = eligible(1);
    buyBall(s); s.cash = 1e9; buyBall(s); buyUpgrade(s, 'ballValue', 2);
    s.padLevels = [3, 2];
    s.settings.trails = false;
    s.meta.skillRanks = {};
    const lifetimeBefore = JSON.stringify(s.lifetime);
    const r = performPrestige(s, 999)!;
    expect(r.cores).toBe(5);
    expect(s.meta.cores).toBe(5);
    expect(s.meta.lifetimeCoresEarned).toBe(5);
    expect(s.meta.prestiges).toBe(1);
    expect(s.meta.highestCoreReward).toBe(5);
    expect(s.meta.history).toHaveLength(1);
    expect(s.meta.history[0].cores).toBe(5);
    // reset
    expect(s.cash).toBe(0);
    expect(s.balls).toHaveLength(CONFIG.balls.startingBalls);
    expect(s.balls.every((b) => b.tier === 1)).toBe(true);
    expect(s.ballsPurchased).toBe(0);
    expect(s.padLevels).toHaveLength(CONFIG.pads.startingPads);
    expect(Object.values(s.upgrades).every((v) => v === 0)).toBe(true);
    expect(s.run.cashEarned).toBe(0);
    expect(s.run.playSeconds).toBe(0);
    expect(s.rate).toEqual({ ema: 0, seconds: 0 });
    // preserved
    expect(JSON.stringify(s.lifetime)).toBe(lifetimeBefore);
    expect(s.settings.trails).toBe(false);
  });
  it('cannot be double-awarded by repeated calls', () => {
    const s = eligible(1);
    expect(performPrestige(s, 1)).not.toBeNull();
    expect(performPrestige(s, 2)).toBeNull();
    expect(performPrestige(s, 3)).toBeNull();
    expect(s.meta.cores).toBe(5);
    expect(s.meta.prestiges).toBe(1);
  });
  it('stale confirmation (expectedPrestiges mismatch) is rejected', () => {
    const s = eligible(1);
    expect(performPrestige(s, 1, 7)).toBeNull();
    expect(s.meta.prestiges).toBe(0);
    expect(performPrestige(s, 1, 0)).not.toBeNull();
  });
  it('survives a save round trip immediately after (no replay on reload)', () => {
    const s = eligible(1);
    performPrestige(s, 5000);
    const back = deserialize(serialize(s, 5000), 5000);
    expect(back.meta.cores).toBe(5);
    expect(performPrestige(back, 5001)).toBeNull();
  });
  it('starting cash is not counted as earned; Head Start applies at the next prestige only', () => {
    const s = eligible(1);
    s.meta.skillRanks = { hs_cash: 3, hs_balls: 2 };
    s.meta.prestiges = 1;
    expect(skillEffects(s.meta).startCash).toBe(300);
    performPrestige(s, 1);
    expect(s.cash).toBe(300);
    expect(s.run.cashEarned).toBe(0);
    expect(s.lifetime.cashEarned).toBe(T);
    expect(s.balls).toHaveLength(CONFIG.balls.startingBalls + 2);
  });
  it('Starting Tier applies to every starting ball; loadout is clamped', () => {
    const s = eligible(1);
    s.meta.prestiges = 1;
    s.meta.skillRanks = { hs_cash: 10, hs_balls: 10, hs_pads: 5, hs_tier: 3, hs_padlvl: 3, hs_free: 5 };
    const lo = startingLoadout(s);
    expect(lo.ballTier).toBe(4);
    expect(lo.ballCount).toBe(Math.min(ballCapacity(s), CONFIG.balls.startingBalls + 10));
    expect(lo.padCount).toBeLessThanOrEqual(11);
    performPrestige(s, 1);
    expect(s.balls.every((b) => b.tier === 4)).toBe(true);
    expect(s.padLevels.every((l) => l === 4)).toBe(true);
    expect(s.upgrades.ballValue).toBe(5);
    expect(s.run.highestTier).toBe(4);
  });
  it('history is bounded', () => {
    const s = newState(0);
    for (let i = 0; i < PRESTIGE.historyMax + 20; i++) {
      s.run.cashEarned = s.meta.currentThreshold; s.run.playSeconds = 10;
      performPrestige(s, i);
    }
    expect(s.meta.history.length).toBe(PRESTIGE.historyMax);
    expect(s.meta.history[s.meta.history.length - 1].n).toBe(PRESTIGE.historyMax + 20);
  });
  it('offline earnings count toward run earnings', () => {
    const s = newState(0);
    s.rate = { ema: 1e6, seconds: 5000 };
    const before = s.run.cashEarned;
    const r = claimOffline(s, 3 * 3600 * 1000);
    expect(r.awarded).toBe(true);
    expect(s.run.cashEarned).toBeGreaterThan(before);
  });
});

describe('Cores as a currency', () => {
  it('available Cores give +1% each and spending lowers it immediately', () => {
    const s = post(20);
    expect(coreIncomeMultiplier(s.meta)).toBeCloseTo(1.2, 9);
    buySkill(s, 'inc_ball'); buySkill(s, 'eng_cap');
    expect(s.meta.cores).toBe(18);
    expect(coreIncomeMultiplier(s.meta)).toBeCloseTo(1.18, 9);
    expect(getModifiers(s).coreIncome).toBeCloseTo(1.18, 9);
    s.meta.lifetimeCoresEarned = 1e9; // career statistic only
    expect(coreIncomeMultiplier(s.meta)).toBeCloseTo(1.18, 9);
  });
  it('purchases cannot overspend', () => {
    const s = post(0);
    expect(buySkill(s, 'inc_ball')).toEqual({ ok: false, reason: 'funds' });
    expect(s.meta.cores).toBe(0);
  });
});

describe('skill tree', () => {
  it('is locked before the first prestige', () => {
    const s = newState(0);
    s.meta.cores = 50;
    expect(treeUnlocked(s.meta)).toBe(false);
    expect(buySkill(s, 'inc_ball')).toEqual({ ok: false, reason: 'locked-tree' });
  });
  it('rank pricing follows ceil(base × 1.5^rank)', () => {
    const n = { ...NODE_BY_ID.inc_ball, baseCost: 1, costGrowth: 1.5 };
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((r) => rankCost(n, r))).toEqual([1, 2, 3, 4, 6, 8, 12, 18, 26, 39]);
  });
  it('enforces prerequisites, max rank, reserved and unknown nodes; no refunds', () => {
    const s = post(10000);
    expect(buySkill(s, 'inc_pad')).toEqual({ ok: false, reason: 'prereq' });
    expect(buySkill(s, 'nope')).toEqual({ ok: false, reason: 'unknown' });
    expect(buySkill(s, ROOT_ID).ok).toBe(false);
    for (let i = 0; i < 10; i++) expect(buySkill(s, 'inc_ball').ok).toBe(true);
    expect(buySkill(s, 'inc_ball')).toEqual({ ok: false, reason: 'max' });
    expect(buySkill(s, 'inc_pad').ok).toBe(true); // 1 rank of the previous node is enough
    for (const id of ['idle_autobuy', 'idle_smart']) { // v0.4.0: idle_automerge became the real Auto Merge node
      expect(buySkill(s, id)).toEqual({ ok: false, reason: 'reserved' });
      expect(nodeStatus(s.meta, NODE_BY_ID[id])).toBe('reserved');
    }
    expect(s.meta.lifetimeCoresSpent).toBe(coresSpentOnRanks(s.meta.skillRanks));
  });
  it('is data-driven and consistent', () => {
    const ids = new Set(SKILL_NODES.map((n) => n.id));
    expect(ids.size).toBe(SKILL_NODES.length);
    for (const n of SKILL_NODES) for (const p of n.prereqs) expect(ids.has(p)).toBe(true);
    for (const n of SKILL_NODES.filter((x) => x.branch === 'headstart')) expect(n.timing).toBe('nextRun');
    expect(totalNodeCost(NODE_BY_ID.inc_ball)).toBeGreaterThan(0);
  });
  it('permanent categories stack additively inside and multiplicatively across', () => {
    const s = post(0, { inc_ball: 5, inc_pad: 4, inc_global: 2 });
    s.meta.cores = 100; // +100% passive
    const fx = skillEffects(s.meta);
    expect(fx.ballValueMult).toBeCloseTo(1 + 5 * 0.2, 9);
    expect(fx.padIncomeMult).toBeCloseTo(1 + 4 * 0.15, 9);
    const m = getModifiers(s);
    expect(hitMultiplier(s)).toBeCloseTo(fx.ballValueMult * fx.padIncomeMult * fx.globalIncomeMult * 2, 6);
    expect(m.coreIncome).toBeCloseTo(2, 9);
  });
  it('crit chance is capped at 100%', () => {
    const s = post(0, { inc_critc: 10 });
    s.upgrades.critChance = CONFIG.upgrades.critChance.maxLevel;
    expect(stateCritChance(s)).toBeLessThanOrEqual(1);
  });
  it('ball capacity reaches 100 at max and gates ball purchases', () => {
    expect(ballCapacity(post(0))).toBe(CONFIG.balls.capacity);
    expect(ballCapacity(post(0, { eng_cap: 5 }))).toBe(100);
  });
  it('discounts respect a minimum price and cap', () => {
    expect(discounted(1, 0.9)).toBe(MIN_PRICE);
    expect(discounted(100, 0.5)).toBe(50);
    const s = post(0, { eng_cap: 1, eng_ball: 10, eng_pad: 10, eng_bounce: 5, eng_merge: 10, eng_upg: 10 });
    const fx = skillEffects(s.meta);
    expect(fx.ballDiscount).toBeLessThanOrEqual(0.9);
    expect(priceBall(s)).toBeGreaterThanOrEqual(MIN_PRICE);
    for (let t = 1; t < 25; t++) expect(priceMerge(s, t)).toBeGreaterThanOrEqual(MIN_PRICE);
  });
  it('hitValue grows with permanent Ball Value', () => {
    const a = post(0); const b = post(0, { inc_ball: 10 });
    expect(hitValue(b, 1, 1, false)).toBeGreaterThan(hitValue(a, 1, 1, false));
  });
  it('total tree cost is finite and positive per branch', () => {
    for (const br of ['income', 'headstart', 'engineering', 'idle']) {
      const c = SKILL_NODES.filter((n) => n.branch === br && !n.reserved).reduce((a, n) => a + totalNodeCost(n), 0);
      expect(c).toBeGreaterThan(0);
    }
  });
});

describe('offline with skills', () => {
  it('defaults to 50% efficiency over 4 h; maxed gives 100% over 24 h and Idle Mastery 1.5×', () => {
    const base = newState(0);
    expect(offlineLimits(base)).toMatchObject({ maxSeconds: 4 * 3600, efficiency: 0.5, idleMastery: 1 });
    const mx = post(0, { idle_eff: 10, idle_dur: 10, idle_mastery: 5 });
    const l = offlineLimits(mx);
    expect(l.efficiency).toBe(1);
    expect(l.maxSeconds).toBe(24 * 3600);
    expect(l.idleMastery).toBeCloseTo(1.5, 9);
  });
  it('reward = rate × seconds × efficiency × mastery with no extra multiplier', () => {
    const s = post(0, { idle_eff: 4, idle_mastery: 0 });
    s.rate = { ema: 1000, seconds: 5000 };
    const r = computeOffline(s, 2 * 3600 * 1000);
    expect(r.earnings).toBeCloseTo(r.rate * 7200 * 0.7, 3);
    const m = post(0, { idle_eff: 10, idle_dur: 10, idle_mastery: 5 });
    m.rate = { ema: 1000, seconds: 5000 };
    const rm = computeOffline(m, 30 * 3600 * 1000);
    expect(rm.capped).toBe(true);
    expect(rm.earnings).toBeCloseTo(rm.rate * 24 * 3600 * 1 * 1.5, 1);
  });
  it('claim-once; offline stays empty right after a Rebirth (history reset)', () => {
    const s = eligible(1);
    s.rate = { ema: 1e6, seconds: 5000 };
    performPrestige(s, 10);
    expect(computeOffline(s, 10 + 3 * 3600 * 1000).awarded).toBe(false);
  });
});

describe('save migration and validation (v1 → v2)', () => {
  const v1 = () => {
    const s: any = JSON.parse(JSON.stringify(newState(0)));
    delete s.meta;
    return s;
  };
  it('adds empty meta without touching anything else', () => {
    const old = v1();
    old.cash = 777;
    const up = MIGRATIONS[1](old);
    expect(up.meta.cores).toBe(0);
    expect(up.cash).toBe(777);
  });
  it('v1 run over the threshold is eligible with no retroactive Cores', () => {
    const old = v1();
    old.run.cashEarned = T * 3;
    const s = sanitizeState(MIGRATIONS[1](old), 0);
    expect(s.meta.lifetimeCoresEarned).toBe(0);
    expect(s.meta.prestiges).toBe(0);
    expect(prestigeEligible(s)).toBe(true);
  });
  it('missing meta fields default to valid values', () => {
    const s = sanitizeState({ ...v1(), meta: {} }, 0);
    expect(s.meta.skillRanks).toEqual({});
    expect(s.meta.history).toEqual([]);
  });
  it('import validation drops ranks without prerequisites, unknown/reserved nodes and fixes Core accounting', () => {
    const raw: any = JSON.parse(JSON.stringify(newState(0)));
    raw.meta = {
      prestiges: 2, cores: 999, lifetimeCoresEarned: 3,
      skillRanks: { inc_pad: 5, inc_ball: 2, idle_automerge: 1, bogus: 4, eng_cap: 99 },
    };
    const s = sanitizeState(raw, 0);
    expect(s.meta.skillRanks.inc_ball).toBe(2);
    expect(s.meta.skillRanks.inc_pad).toBe(5); // inc_ball>=1 so valid
    expect(s.meta.skillRanks.idle_automerge).toBeUndefined();
    expect(s.meta.skillRanks.bogus).toBeUndefined();
    expect(s.meta.skillRanks.eng_cap).toBe(5);
    expect(s.meta.cores).toBeGreaterThanOrEqual(0);
    expect(s.meta.lifetimeCoresEarned).toBeGreaterThanOrEqual(s.meta.lifetimeCoresSpent);
    expect(s.meta.cores + s.meta.lifetimeCoresSpent).toBeLessThanOrEqual(s.meta.lifetimeCoresEarned);
  });
  it('ranks are ignored if the player never prestiged (tampered save)', () => {
    const raw: any = JSON.parse(JSON.stringify(newState(0)));
    raw.meta = { prestiges: 0, cores: 10, lifetimeCoresEarned: 10, skillRanks: { inc_ball: 5 } };
    expect(sanitizeState(raw, 0).meta.skillRanks).toEqual({});
  });
  it('garbage meta does not crash', () => {
    for (const bad of [null, 5, 'x', [], { skillRanks: 7, history: 'no', cores: NaN }]) {
      const raw: any = JSON.parse(JSON.stringify(newState(0)));
      raw.meta = bad;
      expect(() => sanitizeState(raw, 0)).not.toThrow();
    }
  });
  it('capacity-clamps loaded balls', () => {
    const raw: any = JSON.parse(JSON.stringify(newState(0)));
    raw.balls = Array.from({ length: 90 }, (_, i) => ({ id: i + 1, tier: 1 }));
    expect(sanitizeState(raw, 0).balls.length).toBe(CONFIG.balls.capacity);
  });
});
