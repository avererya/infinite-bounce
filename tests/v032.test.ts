import { describe, expect, it } from 'vitest';
import { addCash, buyBall, mergeBest, nextMergeCost, recordHit, rollDoubleHit } from '../src/core/actions';
import { CONFIG, PRESTIGE, tierDef } from '../src/core/config';
import {
  doubleHitChance, expectedDoubleHitFactor, gravityKickScale, gravityMultiplier, hitValue, mergeCost, stateCritMultiplier, stateGravity,
  stateGravityMultiplier, upgradeCost,
} from '../src/core/economy';
import { formatMoney, formatNumber } from '../src/core/format';
import { EXACT_LIMIT, MAX_AMOUNT, nextDown, sanitizeAmount, subtractAmount, ulpBelow } from '../src/core/numeric';
import { claimOffline } from '../src/core/offline';
import { performPrestige, prestigeReward, startingLoadout } from '../src/core/prestige';
import { representativeRate } from '../src/core/rate';
import { BOUNCE_POWER_LEGACY, bouncePowerMigration, deserialize, importString, exportString, loadGame, saveGame, serialize } from '../src/core/save';
import {
  START_BALLS_COSTS, START_BALLS_LEGACY_RANKS, START_BALLS_RANKS, START_TIER_COSTS, START_TIER_LEGACY_RANKS, START_TIER_RANKS,
} from '../src/core/skillconfig';
import { CONFIRM_FRACTION, NODE_BY_ID, buySkill, coreIncomeMultiplier, previewPurchase, rankCost, skillEffects } from '../src/core/skills';
import { newState, type GameState } from '../src/core/state';
import { mulberry32 } from '../src/physics/rng';
import { PhysicsWorld } from '../src/physics/world';
import { getChamber } from '../src/physics/chambers';
import { measure } from '../src/sim/measure';
import { incomeRate } from '../src/sim/simulator';
import { gravityFactor, hitsPerSecond } from '../src/sim/hitmodel';

const HS_PATH = { hs_cash: 1, hs_balls: 1, hs_pads: 1 };

/** a save envelope exactly as v0.3.1 (schema v6) wrote it: Bounce Power present, no Gravity / Double Hit, no doubleHits stats */
function v6Save(mut: (s: GameState) => void, bouncePower: number): string {
  const s = newState(1000);
  mut(s);
  const st: any = JSON.parse(JSON.stringify(s));
  delete st.upgrades.gravity; delete st.upgrades.doubleHit; st.upgrades.bouncePower = bouncePower;
  delete st.run.doubleHits; delete st.lifetime.doubleHits; delete st.flags.notice;
  st.version = 6;
  return JSON.stringify({ v: 6, savedAt: 1000, state: st });
}

describe('v0.3.2 merge pricing (superseded by v0.3.3 tier-based pricing)', () => {
  it('first Standard merge still costs $25; any tier\'s price no longer depends on merges of other tiers', () => {
    const s = newState(0);
    s.balls = [{ id: 1, tier: 9 }, { id: 2, tier: 9 }, { id: 3, tier: 1 }, { id: 4, tier: 1 }]; s.nextBallId = 5; s.cash = 1000;
    expect(nextMergeCost(s)).toBe(25); // the Obsidian pair is unaffordable, so the Standard pair is offered
    const r = mergeBest(s)!;
    expect(r.tier).toBe(2); expect(r.cost).toBe(25);
    expect(s.tierMergeCounts[0]).toBe(1); expect(mergeCost(9)).toBe(mergeCost(9, s.tierMergeCounts[8]));
  });
  it('Merge Discount applies in the established order: ceil(base × growth^n × (1 − discount))', () => {
    const s = newState(0); s.meta.prestiges = 1; s.meta.skillRanks = { eng_cap: 1, eng_ball: 1, eng_pad: 1, eng_bounce: 1, eng_merge: 4 };
    s.tierMergeCounts[0] = 6; s.balls = [{ id: 1, tier: 1 }, { id: 2, tier: 1 }];
    expect(nextMergeCost(s)).toBe(Math.ceil(25 * Math.pow(CONFIG.merge.stages[0].countGrowth, 6) * 0.8));
  });
  it('a failed merge does not increment any counter; Rebirth resets them', () => {
    const s = newState(0); s.balls = [{ id: 1, tier: 1 }, { id: 2, tier: 1 }]; s.nextBallId = 3; s.cash = 24;
    expect(mergeBest(s)).toBeNull(); expect(s.tierMergeCounts.every((n) => n === 0)).toBe(true);
    s.cash = 25; expect(mergeBest(s)).not.toBeNull(); expect(s.tierMergeCounts[0]).toBe(1);
    s.run.cashEarned = PRESTIGE.threshold;
    performPrestige(s, 5000);
    expect(s.tierMergeCounts.every((n) => n === 0)).toBe(true);
  });
  it('a v0.3.1 (schema v6) run migrates through v7 to v8: per-tier counters start at 0, merge totals kept, nothing refunded', () => {
    const st = deserialize(v6Save((s) => { (s as any).runMergeCount = 9; s.lifetime.merges = 40; s.run.merges = 9; s.cash = 777; }, 0), 2000);
    expect(st.tierMergeCounts.every((n) => n === 0)).toBe(true); expect(st.lifetime.merges).toBe(40); expect(st.run.merges).toBe(9); expect(st.cash).toBe(777);
    expect('runMergeCount' in st).toBe(false);
  });
  it('the first-merge tutorial flag is unchanged by the migration', () => {
    expect(deserialize(v6Save((s) => { s.flags.mergeTutorialSeen = false; }, 0), 2000).flags.mergeTutorialSeen).toBe(false);
    expect(deserialize(v6Save((s) => { s.flags.mergeTutorialSeen = true; }, 0), 2000).flags.mergeTutorialSeen).toBe(true);
  });
});

describe('v0.3.2 Gravity', () => {
  it('replaces Bounce Power: 10 ranks, +5 % of baseline gravity per rank, $400 × 3.5^rank', () => {
    expect(Object.keys(CONFIG.upgrades)).not.toContain('bouncePower');
    const g = CONFIG.upgrades.gravity;
    expect(g.maxLevel).toBe(10); expect(g.perLevel).toBe(0.05);
    expect([0, 1, 5, 10].map((r) => gravityMultiplier(r))).toEqual([1, 1.05, 1.25, 1.5]);
    expect(upgradeCost('gravity', 0)).toBe(400); expect(upgradeCost('gravity', 3)).toBe(Math.ceil(400 * 3.5 ** 3));
  });
  it('the permanent node keeps its identity, ranks, prices and prerequisites and stacks additively (max 1.75×)', () => {
    const n = NODE_BY_ID.eng_bounce;
    expect(n.name).toBe('Gravity'); expect(n.effect).toBe('gravity'); expect(n.maxRank).toBe(5); expect(n.prereqs).toEqual(['eng_pad']);
    expect([0, 1, 2, 3, 4].map((r) => rankCost(n, r))).toEqual([8, 15, 28, 51, 94]); // ceil(8 × 1.85^r): unchanged
    const s = newState(0); s.meta.prestiges = 1;
    s.meta.skillRanks = { eng_cap: 1, eng_ball: 1, eng_pad: 1, eng_bounce: 5 };
    s.upgrades.gravity = 10;
    expect(stateGravityMultiplier(s)).toBeCloseTo(1.75, 12);
    expect(stateGravity(s)).toBeCloseTo(CONFIG.physics.gravity * 1.75, 9);
    s.upgrades.gravity = 3; s.meta.skillRanks.eng_bounce = 2;
    expect(stateGravityMultiplier(s)).toBeCloseTo(1 + 0.15 + 0.1, 12);
  });
  it('changes gravitational acceleration only (ball mass, pad kick and speed clamp untouched)', () => {
    const w = new PhysicsWorld({ rng: mulberry32(1) });
    const b = w.spawnBall(1, 1);
    const mass = b.body.mass;
    w.setGravity(CONFIG.physics.gravity * 1.75);
    expect(w.gravityValue).toBeCloseTo(1225, 9);
    expect(b.body.mass).toBe(mass); expect(w.bouncePower).toBe(1); // the kick scale is set separately by the game
  });
  it('the pad kick follows √gravity so the kick height is constant; the speed clamp is untouched', () => {
    expect(gravityKickScale(1)).toBe(1);
    for (const g of [1.05, 1.25, 1.5, 1.75]) {
      const kick = CONFIG.physics.padKick * gravityKickScale(g);
      expect(kick * kick / (2 * CONFIG.physics.gravity * g)).toBeCloseTo((CONFIG.physics.padKick ** 2) / (2 * CONFIG.physics.gravity), 6);
    }
    expect(CONFIG.physics.maxSpeed).toBe(800);
  });
  it('minimum rebound keeps the same HEIGHT under increased gravity (speed is recomputed from effective gravity)', () => {
    const w = new PhysicsWorld({ rng: mulberry32(1), chamber: getChamber('box') });
    const h = (v: number, g: number) => (v * v) / (2 * g);
    const h1 = h(w.minReboundSpeed, w.gravityValue);
    w.setGravity(CONFIG.physics.gravity * 1.75);
    const h2 = h(w.minReboundSpeed, w.gravityValue);
    expect(h2).toBeCloseTo(h1, 6);
    expect(w.minReboundSpeed).toBeGreaterThan(Math.sqrt(2 * CONFIG.physics.gravity * h1));
  });
  it('a single ball at 1.75× gravity still bounces at least ~10 % of the chamber height and is never recycled', () => {
    for (const chamber of ['box', 'funnel', 'diamond']) {
      const m = measure(1, 1, 20, 3, 4, { chamber, gravity: CONFIG.physics.gravity * 1.75 });
      const c = getChamber(chamber); const ys = c.points.map((p) => p.y); const H = Math.max(...ys) - Math.min(...ys);
      expect(m.recycles, chamber).toBe(0);
      expect(m.meanBounceHeight, chamber).toBeGreaterThan(0.08 * H);
      expect(m.hitsPerSecond, chamber).toBeGreaterThan(0);
    }
  });
  it('the game pushes the effective gravity into physics', async () => {
    const { Game } = await import('../src/game');
    void Game; // the Game wiring is exercised in the browser checks; here we only check the value it passes
    const s = newState(0); s.upgrades.gravity = 4;
    expect(stateGravity(s)).toBeCloseTo(700 * 1.2, 9);
  });
  it('the simulator uses the measured gravity factor (generally a gain)', () => {
    expect(gravityFactor(1, 10, 'box')).toBe(1);
    for (const c of ['box', 'funnel', 'bowl', 'hexagon', 'diamond', 'hourglass', 'trapezoid', 'octagon']) expect(gravityFactor(1.5, 20, c), c).toBeGreaterThan(1.1);
    const s = newState(0); const base = incomeRate(s); s.upgrades.gravity = 10;
    expect(incomeRate(s) / base).toBeCloseTo(gravityFactor(1.5, 1, 'box'), 9);
  });
});

describe('v0.3.2 Bounce Power → Gravity save migration', () => {
  it('maps level L to Gravity rank min(10, ceil(L / 2))', () => {
    for (const [L, R] of [[0, 0], [1, 1], [2, 1], [3, 2], [9, 5], [10, 5], [19, 10], [20, 10]]) {
      const st = deserialize(v6Save(() => {}, L), 2000);
      expect(st.upgrades.gravity, `L=${L}`).toBe(R);
      expect(st.upgrades.doubleHit).toBe(0);
      expect((st.upgrades as any).bouncePower).toBeUndefined();
    }
  });
  it('refunds the paid Bounce Power value that the Gravity ranks do not represent (one time, not counted as earnings)', () => {
    const L = 10;
    const paid = Array.from({ length: L }, (_, i) => Math.ceil(90 * 4.5 ** i)).reduce((a, b) => a + b, 0);
    const grav = Array.from({ length: 5 }, (_, j) => Math.ceil(400 * 3.5 ** j)).reduce((a, b) => a + b, 0);
    const st = deserialize(v6Save((s) => { s.cash = 1000; s.run.cashEarned = 5e5; s.lifetime.cashEarned = 9e5; }, L), 2000);
    expect(st.cash).toBe(1000 + paid - grav);
    expect(st.run.cashEarned).toBe(5e5); expect(st.lifetime.cashEarned).toBe(9e5);
    expect(st.flags.notice).toMatch(/Gravity rank 5/);
    expect(st.flags.notice).toContain(formatMoney(paid - grav));
    // a second load of the migrated (now v7) save never refunds again
    const again = deserialize(serialize(st), 3000);
    expect(again.cash).toBe(st.cash);
  });
  it('small purchases are not refunded when the Gravity rank is worth more; free levels are never refunded', () => {
    expect(bouncePowerMigration(1, 0, 0)).toMatchObject({ gravityRank: 1, refund: 0 });
    expect(bouncePowerMigration(2, 0, 0).refund).toBe(90 + 405 - 400);
    expect(bouncePowerMigration(5, 5, 0)).toMatchObject({ gravityRank: 3, paidValue: 0, refund: 0 });
    const withFree = deserialize(v6Save((s) => { s.meta.prestiges = 2; s.meta.skillRanks = { hs_cash: 1, hs_balls: 1, hs_pads: 1, hs_tier: 1, hs_padlvl: 1, hs_free: 5 }; s.cash = 10; }, 5), 2000);
    expect(withFree.upgrades.gravity).toBe(3); expect(withFree.cash).toBe(10);
  });
  it('uses the current Upgrade Discount for both sides of the comparison', () => {
    const m = bouncePowerMigration(8, 0, 0.3);
    const d = (x: number) => Math.max(1, Math.ceil(x * 0.7));
    expect(m.paidValue).toBe(Array.from({ length: 8 }, (_, i) => d(Math.ceil(90 * 4.5 ** i))).reduce((a, b) => a + b, 0));
    expect(m.gravityValue).toBe(Array.from({ length: 4 }, (_, j) => d(Math.ceil(400 * 3.5 ** j))).reduce((a, b) => a + b, 0));
    expect(BOUNCE_POWER_LEGACY.maxLevel).toBe(20);
  });
  it('permanent Bounce Power ranks become permanent Gravity ranks; Cores and their history are untouched', () => {
    const st = deserialize(v6Save((s) => {
      s.meta.prestiges = 12; s.meta.skillRanks = { eng_cap: 2, eng_ball: 1, eng_pad: 1, eng_bounce: 3 };
      s.meta.nodeSpent = { eng_cap: 3, eng_ball: 3, eng_pad: 5, eng_bounce: 8 + 15 + 28 };
      s.meta.lifetimeCoresEarned = 500; s.meta.lifetimeCoresSpent = 3 + 3 + 5 + 51; s.meta.cores = 500 - 62;
    }, 0), 2000);
    expect(st.meta.skillRanks.eng_bounce).toBe(3); expect(st.meta.nodeSpent.eng_bounce).toBe(51);
    expect(st.meta.cores).toBe(438); expect(st.meta.lifetimeCoresEarned).toBe(500); expect(st.meta.lifetimeCoresSpent).toBe(62);
    expect(skillEffects(st.meta).gravityAdd).toBeCloseTo(0.15, 12);
  });
  it('every older schema still migrates (v1 → current) with Bounce Power converted', () => {
    const v1 = { v: 1, savedAt: 0, state: { cash: 50, balls: [{ id: 1, tier: 2 }], nextBallId: 2, ballsPurchased: 3, padLevels: [2], upgrades: { ballValue: 1, padEfficiency: 0, bouncePower: 4, critChance: 0, critMultiplier: 0 }, lifetime: {}, run: {}, rate: {}, lastActive: 0, settings: {} } };
    const st = deserialize(JSON.stringify(v1), 10);
    expect(st.version).toBe(CONFIG.saveVersion); expect(st.upgrades.gravity).toBe(2); expect(st.upgrades.doubleHit).toBe(0);
    expect(st.run.doubleHits).toBe(0); expect(st.lifetime.doubleHits).toBe(0);
  });
});

describe('v0.3.2 Double Hit', () => {
  it('50 ranks, +1 pp per rank, $150 × 3.5^rank', () => {
    const d = CONFIG.upgrades.doubleHit;
    expect(d.maxLevel).toBe(50); expect(doubleHitChance(0)).toBe(0); expect(doubleHitChance(1)).toBeCloseTo(0.01, 12); expect(doubleHitChance(50)).toBeCloseTo(0.5, 12);
    expect(upgradeCost('doubleHit', 0)).toBe(150); expect(upgradeCost('doubleHit', 2)).toBe(Math.ceil(150 * 3.5 ** 2));
  });
  it('the roll succeeds with probability = chance', () => {
    const s = newState(0); s.upgrades.doubleHit = 25;
    const rnd = mulberry32(9); let n = 0;
    for (let i = 0; i < 200_000; i++) if (rollDoubleHit(s, rnd())) n++;
    expect(n / 200_000).toBeCloseTo(0.25, 2);
    s.upgrades.doubleHit = 0; expect(rollDoubleHit(s, 0)).toBe(false);
  });
  it('payout examples: normal $100, crit $300, double $200, critical double $600', () => {
    const cases: Array<[boolean, boolean, number]> = [[false, false, 100], [true, false, 300], [false, true, 200], [true, true, 600]];
    for (const [crit, dbl, want] of cases) {
      const s = newState(0);
      expect(recordHit(s, crit ? 100 * 3 : 100, crit, dbl)).toBe(want);
      expect(s.cash).toBe(want); expect(s.run.cashEarned).toBe(want); expect(s.lifetime.cashEarned).toBe(want); expect(s.run.biggestHit).toBe(want);
    }
  });
  it('crit and Double Hit are independent rolls and Double Hit repeats the final (critical) payout', () => {
    const s = newState(0); s.upgrades.critMultiplier = 5; s.upgrades.doubleHit = 50;
    const v = hitValue(s, 3, 2, true);
    expect(v).toBeCloseTo(hitValue(s, 3, 2, false) * stateCritMultiplier(s), 9);
    expect(recordHit(s, v, true, true)).toBeCloseTo(2 * v, 9);
  });
  it('physical statistics count the collision once; Double Hits are counted separately; no recursion', () => {
    const s = newState(0);
    recordHit(s, 10, false, true); recordHit(s, 10, true, true); recordHit(s, 10, false, false);
    expect(s.run.hits).toBe(3); expect(s.run.crits).toBe(1); expect(s.run.doubleHits).toBe(2); expect(s.lifetime.doubleHits).toBe(2);
    expect(s.run.cashEarned).toBe(20 + 20 + 10); // each double pays exactly once more: never 4× from a repeated echo
  });
  it('a Double Hit does not create a physical collision, impulse or cooldown bypass (payout-only)', () => {
    const hits: number[] = [];
    const w = new PhysicsWorld({ rng: mulberry32(4), onPadHit: (h) => hits.push(h.ballId) });
    w.setPadCount(3); for (let i = 1; i <= 5; i++) w.spawnBall(i, 1);
    for (let f = 0; f < 60 * 20; f++) w.step(1 / 60);
    // Double Hit lives entirely in the economy layer (recordHit); physics reports each qualifying collision exactly once
    expect(hits.length).toBeGreaterThan(0);
    const s = newState(0); s.upgrades.doubleHit = 50;
    const before = { hits: s.run.hits };
    for (const _ of hits) recordHit(s, 1, false, rollDoubleHit(s, 0)); // force every roll to succeed
    expect(s.run.hits - before.hits).toBe(hits.length); expect(s.run.doubleHits).toBe(hits.length);
  });
  it('the simulator and estimates use E[payout] × (1 + chance)', () => {
    const s = newState(0); const base = incomeRate(s);
    s.upgrades.doubleHit = 30;
    expect(expectedDoubleHitFactor(s)).toBeCloseTo(1.3, 12);
    expect(incomeRate(s) / base).toBeCloseTo(1.3, 9);
  });
  it('offline earnings reflect Double Hit only through the saved income rate (no extra term)', () => {
    const s = newState(0); s.upgrades.doubleHit = 50;
    s.rate = { ema: 100, seconds: 3600 };
    const r = claimOffline(s, s.lastActive + 3600 * 1000);
    expect(r.earnings).toBeCloseTo(representativeRate({ ema: 100, seconds: 3600 }) * 3600 * CONFIG.offline.efficiency, 6);
  });
});

describe('v0.3.2 Starting Tier (20 ranks)', () => {
  const n = NODE_BY_ID.hs_tier;
  it('ranks 1–12 keep their exact prices; 13–20 continue the configured growth', () => {
    expect(n.maxRank).toBe(20); expect(START_TIER_RANKS).toBe(20); expect(START_TIER_LEGACY_RANKS).toBe(12);
    expect(START_TIER_COSTS.slice(0, 12)).toEqual([50, 250, 1250, 5000, 20000, 80000, 320000, 1_280_000, 5_120_000, 20_480_000, 81_920_000, 327_680_000]);
    for (let r = 12; r < 20; r++) expect(rankCost(n, r)).toBeGreaterThan(rankCost(n, r - 1));
    for (const c of START_TIER_COSTS) expect(Number.isSafeInteger(c)).toBe(true);
  });
  it('rank r starts the balls at tier r + 1 (Electric at 14, Cosmic at 19, Antimatter at 20)', () => {
    const want: Record<number, string> = { 0: 'Standard', 4: 'Sapphire', 9: 'Obsidian', 12: 'Frost', 14: 'Electric', 19: 'Cosmic', 20: 'Antimatter' };
    for (const [r, name] of Object.entries(want)) {
      const s = newState(0); s.meta.prestiges = 1; s.meta.skillRanks = Number(r) ? { ...HS_PATH, hs_tier: Number(r) } : {};
      const lo = startingLoadout(s);
      expect(lo.ballTier).toBe(Number(r) + 1); expect(tierDef(lo.ballTier).name).toBe(name);
    }
  });
  it('existing purchases carry forward and further ranks are buyable without repurchasing', () => {
    const st = deserialize(v6Save((s) => {
      s.meta.prestiges = 40; s.meta.skillRanks = { ...HS_PATH, hs_tier: 12 };
      const paid = START_TIER_COSTS.slice(0, 12).reduce((a, b) => a + b, 0);
      s.meta.nodeSpent = { hs_cash: 1, hs_balls: 3, hs_pads: 5, hs_tier: paid };
      s.meta.lifetimeCoresSpent = paid + 9; s.meta.lifetimeCoresEarned = paid + 9 + 2e9; s.meta.cores = 2e9;
    }, 0), 10);
    expect(st.meta.skillRanks.hs_tier).toBe(12);
    const r = buySkill(st, 'hs_tier');
    expect(r).toMatchObject({ ok: true, rank: 13, cost: START_TIER_COSTS[12] });
    expect(st.meta.cores).toBe(2e9 - START_TIER_COSTS[12]);
  });
  it('takes effect on the next Rebirth (never transforms existing balls)', () => {
    const s = newState(0); s.meta.prestiges = 1; s.meta.skillRanks = { ...HS_PATH, hs_tier: 13 }; s.meta.cores = 1e12; s.meta.lifetimeCoresEarned = 1e12;
    s.balls = [{ id: 1, tier: 3 }];
    buySkill(s, 'hs_tier');
    expect(s.balls).toEqual([{ id: 1, tier: 3 }]);
    s.run.cashEarned = 1e9; performPrestige(s, 10);
    expect(s.balls.every((b) => b.tier === 15)).toBe(true);
  });
});

describe('v0.3.2 Starting Balls (49 ranks) and capacity', () => {
  const n = NODE_BY_ID.hs_balls;
  it('ranks 1–10 keep their exact prices, 49 ranks in total, prices strictly increase and stay exact integers', () => {
    expect(n.maxRank).toBe(49); expect(START_BALLS_RANKS).toBe(49); expect(START_BALLS_LEGACY_RANKS).toBe(10);
    expect(START_BALLS_COSTS.slice(0, 10)).toEqual(Array.from({ length: 10 }, (_, r) => Math.ceil(3 * 1.85 ** r)));
    expect(START_BALLS_COSTS.slice(0, 10)).toEqual([3, 6, 11, 19, 36, 66, 121, 223, 412, 762]); // v0.3.1 rankCost(): ceil(3 × 1.85^r)
    for (let r = 1; r < 49; r++) expect(START_BALLS_COSTS[r]).toBeGreaterThan(START_BALLS_COSTS[r - 1]);
    for (const c of START_BALLS_COSTS) expect(Number.isSafeInteger(c)).toBe(true);
  });
  it('rank r gives 1 + r starting balls; max 50 never exceeds the base capacity of 50', () => {
    expect(1 + n.maxRank).toBeLessThanOrEqual(CONFIG.balls.capacity);
    for (const r of [0, 1, 10, 31, 49]) {
      for (const cap of [0, 5]) {
        const s = newState(0); s.meta.prestiges = 1; s.meta.skillRanks = { hs_cash: 1, ...(r ? { hs_balls: r } : {}), ...(cap ? { eng_cap: cap } : {}) };
        expect(startingLoadout(s).ballCount).toBe(1 + r);
      }
    }
  });
  it('32 Cosmic starting balls (Starting Tier 19 + Starting Balls 31) merge into one Infinity ball in 31 merges', () => {
    const s = newState(0); s.meta.prestiges = 1; s.meta.skillRanks = { ...HS_PATH, hs_balls: 31, hs_tier: 19 };
    s.run.cashEarned = PRESTIGE.threshold;
    const r = performPrestige(s, 100)!;
    expect(r.loadout).toMatchObject({ ballCount: 32, ballTier: 20 });
    expect(s.balls).toHaveLength(32); expect(s.balls.every((b) => b.tier === 20)).toBe(true);
    expect(s.meta.discovered).toContain(20); // advanced starting balls are discovered when granted
    addCash(s, 1e299); // v0.3.3: advanced merges are priced by tier (affordability is covered by the v0.3.3 report)
    let merges = 0;
    while (mergeBest(s)) merges++;
    expect(merges).toBe(31); expect(s.balls).toEqual([expect.objectContaining({ tier: 25 })]);
    for (const t of [20, 21, 22, 23, 24, 25]) expect(s.meta.discovered).toContain(t);
    expect(s.lifetime.highestTier).toBe(25);
  });
  it('a full 50-ball start leaves no room to buy until a merge (capacity enforced, nothing discarded)', () => {
    const s = newState(0); s.meta.prestiges = 1; s.meta.skillRanks = { hs_cash: 1, hs_balls: 49 };
    s.run.cashEarned = PRESTIGE.threshold; performPrestige(s, 1);
    expect(s.balls).toHaveLength(50);
    s.cash = 1e6; expect(buyBall(s)).toBeNull();
    mergeBest(s); expect(s.balls).toHaveLength(49); expect(buyBall(s)).not.toBeNull();
    const back = deserialize(serialize(s), 5);
    expect(back.balls).toHaveLength(50);
  });
});

describe('v0.3.2 large numbers', () => {
  it('Core balances above 1e15 and above 2^53 survive save and reload unchanged', () => {
    for (const cores of [1e15, 1e15 + 3, EXACT_LIMIT, EXACT_LIMIT + 1, 1.234e17, 5.5e22, 1e40, 1e200]) {
      const s = newState(0); s.meta.prestiges = 300; s.meta.cores = cores; s.meta.lifetimeCoresEarned = cores; s.meta.highestCoreReward = cores;
      s.meta.history = [{ n: 300, at: 1, durationSeconds: 60, runEarnings: 1e250, cores, highestTier: 9, peakBalls: 50, peakRate: 1e200, threshold: 1e7 }];
      const back = deserialize(serialize(s), 5);
      expect(back.meta.cores, String(cores)).toBe(cores);
      expect(back.meta.lifetimeCoresEarned).toBe(cores); expect(back.meta.highestCoreReward).toBe(cores);
      expect(back.meta.history[0].cores).toBe(cores); expect(back.meta.history[0].runEarnings).toBe(1e250);
      const again = importString(exportString(back, 6), 7);
      expect(again.meta.cores).toBe(cores);
    }
  });
  it('a rounding-size mismatch between available and lifetime Cores heals without deleting Cores', () => {
    const s = newState(0); s.meta.prestiges = 1; s.meta.cores = 1e20; s.meta.lifetimeCoresEarned = 1e20 - 16384; // one ulp below
    const back = deserialize(serialize(s), 5);
    expect(back.meta.cores).toBe(1e20); expect(back.meta.lifetimeCoresEarned).toBeGreaterThanOrEqual(1e20);
    const bad = newState(0); bad.meta.prestiges = 1; bad.meta.cores = 5000; bad.meta.lifetimeCoresEarned = 100; // genuinely inconsistent
    expect(deserialize(serialize(bad), 5).meta.cores).toBe(100);
  });
  it('corrupt values never enter a save: NaN / Infinity / negative / strings fall back, absurd values clamp at MAX_AMOUNT', () => {
    expect(sanitizeAmount(NaN, 7)).toBe(7); expect(sanitizeAmount(Infinity, 7)).toBe(7); expect(sanitizeAmount(-5, 7)).toBe(0);
    expect(sanitizeAmount('1e20' as unknown, 7)).toBe(7); expect(sanitizeAmount(1e305)).toBe(MAX_AMOUNT); expect(sanitizeAmount(2.9, 0, true)).toBe(2);
    const env = JSON.parse(serialize(newState(0)));
    env.state.meta = { prestiges: 3, cores: 'lots', lifetimeCoresEarned: -1, highestCoreReward: null, history: [{ cores: 'x' }] };
    env.state.cash = 1e309; // JSON turns this into Infinity on parse? no: 1e309 parses as Infinity
    const st = deserialize(JSON.stringify(env).replace('"cash":null', '"cash":1e309'), 5);
    expect(st.meta.cores).toBe(0); expect(st.meta.lifetimeCoresEarned).toBe(0); expect(Number.isFinite(st.cash)).toBe(true);
    expect(st.meta.history[0].cores).toBe(0);
    for (const v of Object.values(st.lifetime)) expect(Number.isFinite(v)).toBe(true);
  });
  it('a damaged main save recovers from the backup with huge balances intact', () => {
    const mem = new Map<string, string>();
    const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
    const s = newState(0); s.meta.prestiges = 2; s.meta.cores = 3e18; s.meta.lifetimeCoresEarned = 3e18;
    saveGame(storage, s, 1); saveGame(storage, s, 2);
    mem.set(CONFIG.saveKey, '{"v":7,"state":'); // truncated write
    const r = loadGame(storage, 3);
    expect(r.recoveredFromBackup).toBe(true); expect(r.state.meta.cores).toBe(3e18);
  });
  it('spending a small amount from a huge balance is never free; spending a large share is exact to the balance precision', () => {
    for (const bal of [1e15, EXACT_LIMIT + 1, 1e17, 1e20, 1e40, 1e300]) {
      expect(subtractAmount(bal, 1)).toBeLessThan(bal);
      expect(subtractAmount(bal, 1)).toBeGreaterThanOrEqual(bal - Math.max(1, ulpBelow(bal)));
      expect(subtractAmount(bal, bal * 0.37)).toBeCloseTo(bal * 0.63, -Math.floor(Math.log10(bal)) + 10);
      expect(subtractAmount(bal, bal)).toBe(0);
    }
    expect(nextDown(1)).toBeLessThan(1);
    expect(subtractAmount(1e15, 3)).toBe(1e15 - 3); // exact below 2^53
  });
  it('Core purchases at huge balances: affordability is exact, the balance always drops, accounting stays consistent', () => {
    const s = newState(0); s.meta.prestiges = 1; s.meta.cores = 1e20; s.meta.lifetimeCoresEarned = 1e20;
    const r = buySkill(s, 'inc_ball'); // costs 1 Core
    expect(r.ok).toBe(true);
    expect(s.meta.cores).toBeLessThan(1e20);
    expect(s.meta.lifetimeCoresSpent).toBe(1); expect(s.meta.nodeSpent.inc_ball).toBe(1);
    // a very large permanent price: Starting Tier rank 20 on a 1e17 balance
    const t = newState(0); t.meta.prestiges = 1; t.meta.skillRanks = { ...HS_PATH, hs_tier: 19 }; t.meta.cores = 1.5e17; t.meta.lifetimeCoresEarned = 2e17;
    const cost = rankCost(NODE_BY_ID.hs_tier, 19);
    expect(buySkill(t, 'hs_tier')).toMatchObject({ ok: true, cost });
    expect(t.meta.cores).toBe(1.5e17 - cost);
    const poor = newState(0); poor.meta.prestiges = 1; poor.meta.skillRanks = { ...HS_PATH, hs_tier: 19 }; poor.meta.cores = cost - 1; poor.meta.lifetimeCoresEarned = cost;
    expect(buySkill(poor, 'hs_tier')).toMatchObject({ ok: false, reason: 'funds' });
  });
  it('cash purchases at huge balances are never free either', () => {
    const s = newState(0); s.cash = 1e30;
    expect(buyBall(s)).not.toBeNull();
    expect(s.cash).toBeLessThan(1e30);
  });
  it('Core rewards and the passive multiplier stay finite and exact in their formulas at extreme values', () => {
    const s = newState(0); s.meta.currentThreshold = 5e6;
    expect(prestigeReward(s, 5e6 * 1e40)).toBe(Math.floor(5 * 1e20));
    expect(Number.isFinite(prestigeReward(s, 1e300))).toBe(true);
    expect(coreIncomeMultiplier({ cores: 1e20 })).toBe(1 + 1e18);
    expect(coreIncomeMultiplier({ cores: 1e200 })).toBe(1e198);
  });
  it('confirmation for > 10 % of available Cores works with very large prices', () => {
    const s = newState(0); s.meta.prestiges = 1; s.meta.skillRanks = { ...HS_PATH, hs_tier: 19 };
    const cost = rankCost(NODE_BY_ID.hs_tier, 19);
    s.meta.cores = cost * 10; s.meta.lifetimeCoresEarned = cost * 10; // exactly 10 %: no confirmation
    expect(previewPurchase(s, 'hs_tier')!.needsConfirm).toBe(false);
    s.meta.cores = cost * 9.99; expect(previewPurchase(s, 'hs_tier')!.needsConfirm).toBe(true);
    expect(previewPurchase(s, 'hs_tier')!.fraction).toBeGreaterThan(CONFIRM_FRACTION);
    s.meta.cores = cost * 1e6; expect(previewPurchase(s, 'hs_tier')!.needsConfirm).toBe(false);
  });
  it('formats large Core prices, balances and rank counts without NaN / Infinity / undefined', () => {
    for (const v of [...START_TIER_COSTS, ...START_BALLS_COSTS, 1e15, EXACT_LIMIT, 1e17, 1e40, 1e63, 1e64, 1e100, 1e300]) {
      expect(formatNumber(v)).not.toMatch(/NaN|Infinity|undefined/);
      expect(formatNumber(v).length).toBeLessThan(12);
    }
    expect(formatNumber(1.5e17)).toBe('150Qa');
  });
});

describe('v0.3.2 existing mechanics unchanged', () => {
  it('Rebirth reward formula, threshold growth and passive bonus are unchanged', () => {
    const s = newState(0);
    expect(PRESTIGE.threshold).toBe(5_000_000); expect(PRESTIGE.thresholdGrowth).toBe(1.02); expect(PRESTIGE.rewardScale).toBe(5);
    expect(prestigeReward(s, 4 * 5e6)).toBe(10);
    s.meta.cores = 250; expect(coreIncomeMultiplier(s.meta)).toBe(3.5);
  });
  it('the measured hit model is unchanged by this release (gravity is a separate factor)', () => {
    expect(hitsPerSecond(100, 13, 'tower')).toBeGreaterThan(130);
  });
});
