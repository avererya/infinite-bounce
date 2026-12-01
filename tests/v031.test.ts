import { describe, expect, it } from 'vitest';
import { buyUpgrade, mergeBest } from '../src/core/actions';
import { CONFIG, tierDef, tierValue } from '../src/core/config';
import { hitValue } from '../src/core/economy';
import { formatMoney, formatNumber } from '../src/core/format';
import { claimOffline, computeOffline, offlineLimits } from '../src/core/offline';
import { performPrestige } from '../src/core/prestige';
import { representativeRate } from '../src/core/rate';
import { deserialize, serialize } from '../src/core/save';
import { CONFIRM_FRACTION, previewPurchase } from '../src/core/skills';
import { newState } from '../src/core/state';
import { chamberUnlocked } from '../src/core/chamberlogic';
import { getChamber } from '../src/physics/chambers';
import { mulberry32 } from '../src/physics/rng';
import { PhysicsWorld, type PadHit } from '../src/physics/world';
import { simulateCasual, CASUAL_PROFILES } from '../src/sim/casualsim';

const P = CONFIG.physics;

describe('v0.3.1 tier scaling 4.25x', () => {
  it('base value is 4.25^(tier-1) for all 25 tiers, tier 1 stays $1, nothing is rounded', () => {
    expect(CONFIG.tiers.valueRatio).toBe(4.25);
    expect(tierValue(1)).toBe(1);
    expect(tierValue(2)).toBe(4.25);
    expect(tierValue(3)).toBe(18.0625);
    expect(tierValue(4)).toBeCloseTo(76.765625, 9);
    for (let t = 1; t <= CONFIG.tiers.maxTier; t++) {
      expect(tierValue(t)).toBeCloseTo(Math.pow(4.25, t - 1), 6);
      expect(tierDef(t).value).toBe(tierValue(t));
      expect(Number.isFinite(tierValue(t))).toBe(true);
      if (t > 1) expect(tierValue(t) / tierValue(t - 1)).toBeCloseTo(4.25, 9);
    }
    expect(tierValue(25)).toBeCloseTo(Math.pow(4.25, 24), -3);
    expect(tierValue(25)).toBeLessThan(2 ** 53); // exactly representable range of integer-valued cash is not needed, but it stays far below the cash clamp
  });
  it('existing balls and merged balls use the new values; a merge is tier T -> T+1 with 4.25x value', () => {
    const s = newState(0); s.cash = 1e9;
    s.balls = [{ id: 1, tier: 2 }, { id: 2, tier: 2 }, { id: 3, tier: 1 }]; s.nextBallId = 4;
    const before = hitValue(s, 2, 1, false);
    expect(before).toBeCloseTo(4.25 * hitValue(s, 1, 1, false), 9);
    expect(mergeBest(s)!.tier).toBe(3);
    expect(hitValue(s, 3, 1, false) / before).toBeCloseTo(4.25, 9);
  });
  it('two tier-T balls merged are worth 2.125x each ball hit-for-hit, so merging wins whenever the merged ball hits more than 47 % as often', () => {
    expect(tierValue(5) / (2 * tierValue(4))).toBeCloseTo(2.125, 9);
    expect(tierValue(5) / (2 * tierValue(4))).toBeGreaterThan(3 / 2); // better than the old 3x ratio
  });
  it('highest tier cannot merge', () => {
    const s = newState(0); s.cash = 1e12;
    s.balls = [{ id: 1, tier: CONFIG.tiers.maxTier }, { id: 2, tier: CONFIG.tiers.maxTier }]; s.nextBallId = 3;
    expect(mergeBest(s)).toBeNull();
  });
  it('fractional hit values accumulate without NaN, Infinity or invalid totals', () => {
    const s = newState(0);
    let total = 0;
    for (let t = 1; t <= 25; t++) for (let i = 0; i < 100; i++) { const v = hitValue(s, t, 1 + (i % 6), i % 5 === 0); expect(Number.isFinite(v)).toBe(true); total += v; }
    expect(Number.isFinite(total)).toBe(true);
    expect(total).toBeGreaterThan(0);
  });
});

describe('v0.3.1 large-number formatting', () => {
  it('formats every tier value and extreme totals without NaN / Infinity / undefined', () => {
    for (let t = 1; t <= 25; t++) for (const f of [formatMoney, formatNumber]) {
      const out = f(tierValue(t) * 1.2345);
      expect(out).not.toMatch(/NaN|Infinity|undefined/);
      expect(out.length).toBeLessThan(14);
    }
    expect(formatMoney(tierValue(25) * 1e12)).toMatch(/\$/);
    expect(formatMoney(1e300)).not.toMatch(/NaN|Infinity/);
    expect(formatMoney(4.25)).toBe('$4.25');
  });
});

describe('v0.3.1 save compatibility (no schema change)', () => {
  it('a v0.3.0 save loads unchanged: chamber, balls, cash, pads, upgrades, Cores, collection, statistics, thresholds, counters', () => {
    const s = newState(1000);
    s.chamber = 'tower'; s.meta.prestiges = 30; s.meta.cores = 777; s.meta.lifetimeCoresEarned = 5000; s.meta.lifetimeCoresSpent = 4223;
    s.meta.skillRanks = { hs_tier: 3, inc_ball: 4 }; s.meta.nodeSpent = { hs_tier: 1550, inc_ball: 20 };
    s.meta.discovered = [1, 2, 3, 4, 5, 9]; s.meta.currentThreshold = 8_123_456;
    s.cash = 123456.789; s.balls = [{ id: 1, tier: 5 }, { id: 2, tier: 5 }, { id: 3, tier: 9 }]; s.nextBallId = 4;
    s.padLevels = [3, 2, 1]; s.upgrades.ballValue = 7; s.ballsPurchased = 11; s.tierMergeCounts[4] = 6;
    s.settings.trails = false;
    const back = deserialize(serialize(s), 5000);
    expect(back.chamber).toBe('tower'); expect(back.balls).toEqual(s.balls); expect(back.cash).toBeCloseTo(s.cash, 6);
    expect(back.padLevels).toEqual([3, 2, 1]); expect(back.upgrades.ballValue).toBe(7);
    expect(back.meta.cores).toBe(777); expect(back.meta.lifetimeCoresEarned).toBe(5000); expect(back.meta.discovered).toEqual([1, 2, 3, 4, 5, 9]);
    expect(back.meta.currentThreshold).toBe(8_123_456); expect(back.ballsPurchased).toBe(11); expect(back.tierMergeCounts[4]).toBe(6);
    expect(back.settings.trails).toBe(false);
    expect(JSON.parse(serialize(s)).v).toBe(CONFIG.saveVersion); // tier VALUES are derived from the tier number, never stored (v0.3.2 bumps the schema to 7 for Gravity/Double Hit)
  });
  it('existing balls get the new values, historical earnings are untouched', () => {
    const s = newState(0); s.balls = [{ id: 1, tier: 6 }]; s.run.cashEarned = 123456; s.lifetime.cashEarned = 999999;
    const back = deserialize(serialize(s), 10);
    expect(hitValue(back, 6, 1, false)).toBeCloseTo(Math.pow(4.25, 5) * (hitValue(back, 1, 1, false)), 6);
    expect(back.run.cashEarned).toBe(123456); expect(back.lifetime.cashEarned).toBe(999999);
  });
  it('offline earnings spanning the version transition are credited exactly once', () => {
    const s = newState(0);
    s.rate = { ema: 50 * (1 - Math.pow(1 - (1 - Math.exp(-1 / 60)), 900)), seconds: 900 }; // saved by the old version, rate ~ $50/s
    const saved = serialize(s, 0); // lastActive = 0
    const loaded = deserialize(saved, 1000 * 3600);
    const first = claimOffline(loaded, 1000 * 3600 * 2);
    expect(first.awarded).toBe(true);
    const cash1 = loaded.cash;
    const again = claimOffline(loaded, 1000 * 3600 * 2);
    expect(again.awarded).toBe(false);
    expect(loaded.cash).toBe(cash1);
    // a second load of the persisted state also finds nothing
    const reload = deserialize(serialize(loaded, 1000 * 3600 * 2), 1000 * 3600 * 2);
    expect(claimOffline(reload, 1000 * 3600 * 2).awarded).toBe(false);
  });
  it('Core spending confirmation and chamber unlocks keep working', () => {
    expect(CONFIRM_FRACTION).toBe(0.1);
    const s = newState(0); s.meta.prestiges = 5; s.meta.cores = 9; s.meta.lifetimeCoresEarned = 9;
    expect(previewPurchase(s, 'inc_ball')!.needsConfirm).toBe(true);
    expect(chamberUnlocked(s.meta, 'hexagon')).toBe(true);
    expect(chamberUnlocked(s.meta, 'diamond')).toBe(false);
  });
});

describe('v0.3.1 offline accounting', () => {
  const H = 3600 * 1000;
  const steady = (rate: number) => ({ ema: rate * (1 - Math.pow(1 - (1 - Math.exp(-1 / CONFIG.offline.emaTauSeconds)), 1200)), seconds: 1200 });

  it('credits elapsed × rate × efficiency × Idle Mastery once, and run and lifetime earnings change by the same amount', () => {
    const s = newState(0); s.rate = steady(10); s.lastActive = 0;
    s.meta.skillRanks = { idle_eff: 2, idle_mastery: 3 } as never;
    const lim = offlineLimits(s);
    const r = claimOffline(s, 2 * H);
    expect(r.earnings).toBeCloseTo(representativeRate(steady(10)) * 2 * 3600 * lim.efficiency * lim.idleMastery, 3);
    expect(s.run.cashEarned).toBeCloseTo(r.earnings, 6); expect(s.lifetime.cashEarned).toBeCloseTo(r.earnings, 6);
  });
  it('is capped at the offline limit (base cap plus Idle Duration)', () => {
    const s = newState(0); s.rate = steady(10);
    const lim = offlineLimits(s);
    const r = computeOffline(s, 100 * H);
    expect(r.capped).toBe(true);
    expect(r.eligibleSeconds).toBe(lim.maxSeconds);
    expect(r.earnings).toBeCloseTo(representativeRate(s.rate) * lim.maxSeconds * lim.efficiency * lim.idleMastery, 3);
  });
  it('uses the saved rate only: upgrades bought after the rate was saved do not change the award', () => {
    const a = newState(0); a.rate = steady(25); a.cash = 1e9;
    const b = newState(0); b.rate = steady(25); b.cash = 1e9;
    buyUpgrade(b, 'ballValue', 5); // a "later purchase"
    expect(computeOffline(a, 3 * H).earnings).toBeCloseTo(computeOffline(b, 3 * H).earnings, 9);
  });
  it('a Rebirth resets the saved rate, so an old run cannot be paid again after the reset', () => {
    const s = newState(0); s.rate = steady(1000); s.run.cashEarned = s.meta.currentThreshold * 3; s.run.playSeconds = 600; s.lastActive = 0;
    expect(performPrestige(s, 1000)).not.toBeNull();
    expect(representativeRate(s.rate)).toBe(0);
    const r = computeOffline(s, 5 * H);
    expect(r.awarded).toBe(false);
    expect(r.reason).toBe('no-history');
  });
  it('active play and away time never overlap in the casual simulator: sessions + away add up to whole days', () => {
    for (const id of ['brief', 'short', 'twice', 'optimizer']) {
      const p = CASUAL_PROFILES.find((q) => q.id === id)!;
      const days = 3, k = p.sessions ?? 1;
      const r = simulateCasual(p, days);
      const gap = (24 * 3600 - p.minutesPerDay * 60) / k;
      expect(r.activeSeconds).toBeCloseTo(days * p.minutesPerDay * 60, 6);
      expect(r.awaySeconds).toBeCloseTo((days * k - 1) * gap, 6);
      expect(r.activeSeconds + r.awaySeconds + gap).toBeCloseTo(days * 86400, 6);
    }
  });
});

// ---------------------------------------------------------------- minimum rebound physics
interface Sample { vx: number; vy: number; y: number }
function drop(opts: { y: number; vx?: number; vy?: number; fraction?: number; seed?: number; seconds?: number; chamber?: string; pads?: number }) {
  const hits: PadHit[] = [];
  const w = new PhysicsWorld({ rng: mulberry32(opts.seed ?? 5), chamber: getChamber(opts.chamber ?? 'box'), onPadHit: (h) => hits.push(h) });
  w.setPadCount(opts.pads ?? 0);
  if (opts.fraction !== undefined) w.tuning.minReboundFraction = opts.fraction;
  w.tuning.lateral = false;
  const ball = w.spawnBall(1, 1, { x: 90, y: opts.y, vx: opts.vx ?? 0, vy: opts.vy ?? 0 });
  const samples: Sample[] = [];
  for (let f = 0; f < (opts.seconds ?? 3) * 120; f++) {
    w.step(1 / 120);
    samples.push({ vx: ball.body.velocity.x * 60, vy: ball.body.velocity.y * 60, y: ball.body.position.y });
  }
  return { w, ball, samples, hits };
}
/** highest point reached after the first landing (px above the floor contact point) */
function apexAfterFirstLanding(samples: Sample[]) {
  let i = 0;
  while (i < samples.length - 1 && !(samples[i].vy > 0 && samples[i + 1].vy < 0)) i++; // first moment the ball turns upward
  let lowest = samples[i].y; let apex = lowest;
  for (let j = i; j < samples.length; j++) { apex = Math.min(apex, samples[j].y); if (samples[j].vy > 0 && j > i + 3) break; }
  return lowest - apex;
}

describe('v0.3.1 minimum rebound energy', () => {
  it('config: minimum speed follows sqrt(2 g h) for the chosen share of the chamber height', () => {
    const w = new PhysicsWorld({ rng: mulberry32(1), chamber: getChamber('box') });
    expect(P.minReboundFraction).toBeGreaterThanOrEqual(0.1);
    expect(P.minReboundFraction).toBeLessThanOrEqual(0.15);
    expect(w.minReboundSpeed).toBeCloseTo(Math.sqrt(2 * P.gravity * P.minReboundFraction * 520), 6);
  });
  it('a gently landing ball is lifted to roughly the minimum height instead of dying out', () => {
    const r = drop({ y: 543, seconds: 2 }); // starts ~9 px above the floor (floor at y = 560, ball radius 8)
    const rise = apexAfterFirstLanding(r.samples);
    const target = P.minReboundFraction * 520;
    expect(rise).toBeGreaterThan(target * 0.8);
    expect(rise).toBeLessThan(target * 1.35);
    const off = drop({ y: 543, seconds: 2, fraction: 0 });
    expect(apexAfterFirstLanding(off.samples)).toBeLessThan(rise * 0.5); // without the minimum it would have almost no rebound
  });
  it('stronger rebounds are preserved (a hard landing bounces exactly as it did without the minimum)', () => {
    const a = drop({ y: 80, seconds: 3, fraction: P.minReboundFraction });
    const b = drop({ y: 80, seconds: 3, fraction: 0 });
    const ra = apexAfterFirstLanding(a.samples), rb = apexAfterFirstLanding(b.samples);
    expect(Math.abs(ra - rb) / rb).toBeLessThan(0.02);
    expect(a.w.reboundBoosts).toBe(0);
  });
  it('horizontal motion is preserved by the correction', () => {
    const r = drop({ y: 540, vx: 120, seconds: 1 });
    const vxs = r.samples.map((s) => s.vx);
    expect(Math.min(...vxs)).toBeGreaterThan(100);
    expect(r.w.reboundBoosts).toBeGreaterThan(0);
  });
  it('ordinary surfaces never pay: balls bouncing with no active pad produce zero hits', () => {
    const w = new PhysicsWorld({ rng: mulberry32(2), chamber: getChamber('box'), onPadHit: () => { throw new Error('paid by an ordinary surface'); } });
    w.setPadCount(0);
    for (let i = 0; i < 12; i++) w.spawnBall(i + 1, 1);
    for (let f = 0; f < 60 * 30; f++) w.step(1 / 60);
    expect(w.balls.size).toBe(12);
  });
  it('sustained floor contact cannot pay twice: hit cooldowns hold over a long run on a single pad', () => {
    const last = new Map<string, number>(); const lastAny = new Map<number, number>();
    let hits = 0;
    const w = new PhysicsWorld({
      rng: mulberry32(3), chamber: getChamber('box'),
      onPadHit: (h) => {
        hits++;
        const k = `${h.ballId}:${h.slot}`;
        if (last.has(k)) expect(w.time - last.get(k)!).toBeGreaterThanOrEqual(P.hitCooldown - 1e-6);
        if (lastAny.has(h.ballId)) expect(w.time - lastAny.get(h.ballId)!).toBeGreaterThanOrEqual(P.crossPadCooldown - 1e-6);
        last.set(k, w.time); lastAny.set(h.ballId, w.time);
        expect(h.speed).toBeGreaterThanOrEqual(P.minHitSpeed);
      },
    });
    w.setPadCount(1);
    for (let i = 0; i < 8; i++) w.spawnBall(i + 1, 1);
    for (let f = 0; f < 60 * 60; f++) w.step(1 / 60);
    expect(hits).toBeGreaterThan(0);
    // one correction per landing: boosts cannot exceed floor landings (which are bounded by physics time / cooldown)
    expect(w.reboundBoosts).toBeLessThan(8 * 60 / P.minReboundCooldown);
  });
  it('recycling is now an emergency only: sparse early-game machines are never recycled in a minute of play', () => {
    for (const [balls, pads, chamber] of [[1, 1, 'box'], [2, 1, 'box'], [3, 2, 'box'], [5, 3, 'box'], [1, 1, 'funnel'], [3, 2, 'funnel']] as const) {
      let recycles = 0;
      const w = new PhysicsWorld({ rng: mulberry32(7), chamber: getChamber(chamber), onRecycle: () => recycles++ });
      w.setPadCount(pads);
      for (let i = 0; i < balls; i++) w.spawnBall(i + 1, 1);
      for (let f = 0; f < 60 * 60; f++) w.step(1 / 60);
      expect(recycles).toBe(0);
    }
  });
  it('the stuck-ball failsafe still recycles a genuinely trapped ball (minimum rebound disabled, ball wedged still)', () => {
    let reason = '';
    const w = new PhysicsWorld({ rng: mulberry32(4), chamber: getChamber('box'), onRecycle: (_id, r) => { reason = r; } });
    w.setPadCount(0); w.tuning.minReboundFraction = 0;
    const b = w.spawnBall(1, 1, { x: 200, y: 552, vx: 0, vy: 0 });
    for (let f = 0; f < 120 * 8; f++) { w.step(1 / 120); (b.body as { velocity: { x: number; y: number } }).velocity.x = 0; }
    expect(w.totalRecycles).toBeGreaterThan(0);
    expect(['stuck', 'low-energy']).toContain(reason);
  });
  it('slopes use the surface normal: a ball landing on the Funnel slope is corrected along that normal, not straight up', () => {
    const c = getChamber('funnel');
    const slope = c.points.map((_p, i) => i).map((i) => { const a = c.points[i], b = c.points[(i + 1) % c.points.length]; const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy); return { a, b, nx: -dy / l, ny: dx / l }; }).find((e) => e.ny < -0.3 && e.ny > -0.9 && e.nx < 0)!;
    // drop a ball just above the middle of that slope, moving slowly into it
    const mx = (slope.a.x + slope.b.x) / 2 + slope.nx * 14, my = (slope.a.y + slope.b.y) / 2 + slope.ny * 14;
    const w = new PhysicsWorld({ rng: mulberry32(8), chamber: c });
    w.setPadCount(0); w.tuning.lateral = false;
    const b = w.spawnBall(1, 1, { x: mx, y: my, vx: 0, vy: 40 });
    let sawBoost = false, vAfter: { x: number; y: number } | null = null;
    for (let f = 0; f < 120 * 2 && !vAfter; f++) {
      const before = w.reboundBoosts;
      w.step(1 / 120);
      if (w.reboundBoosts > before) { sawBoost = true; vAfter = { x: b.body.velocity.x * 60, y: b.body.velocity.y * 60 }; }
    }
    expect(sawBoost).toBe(true);
    const vn = vAfter!.x * slope.nx + vAfter!.y * slope.ny;
    expect(vn).toBeGreaterThanOrEqual(w.minReboundSpeed * Math.pow(-slope.ny, w.tuning.nyPower) * 0.95);
    expect(Math.abs(vAfter!.x)).toBeGreaterThan(20); // it left sideways along the slope normal
  });
  it('vertical walls and ceilings never receive a minimum rebound', () => {
    const w = new PhysicsWorld({ rng: mulberry32(9), chamber: getChamber('box') });
    w.setPadCount(0);
    const b = w.spawnBall(1, 1, { x: 365, y: 300, vx: 150, vy: 0 }); // flies into the right wall
    const startBoosts = w.reboundBoosts;
    for (let f = 0; f < 60; f++) { w.step(1 / 120); if (b.body.position.y > 330) break; }
    expect(w.reboundBoosts).toBe(startBoosts);
  });
});

describe('v0.3.1 Double Hit prototype (evaluation only)', () => {
  it('chance is 0 at level 0, +1 percentage point per level, capped', async () => {
    const { doubleHitChance, expectedDoubleHitFactor, payoutWithDoubleHit, DOUBLE_HIT } = await import('../src/sim/doublehit');
    expect(doubleHitChance(0)).toBe(0);
    expect(doubleHitChance(10)).toBeCloseTo(0.1, 12);
    expect(doubleHitChance(1000)).toBe(DOUBLE_HIT.maxChance);
    expect(expectedDoubleHitFactor(0.25)).toBe(1.25);
    expect(payoutWithDoubleHit(10, 0.3, 0.29)).toEqual({ total: 20, echo: true });
    expect(payoutWithDoubleHit(10, 0.3, 0.31)).toEqual({ total: 10, echo: false });
  });
  it('is independent of critical hits: mean payout = (1 + p) × (1 + c × (m − 1))', async () => {
    const { payoutWithDoubleHit } = await import('../src/sim/doublehit');
    const rng = mulberry32(99);
    for (const [p, c, m] of [[0.1, 0.05, 2], [0.3, 0.4, 5], [0.5, 1, 3]] as const) {
      let sum = 0; const n = 300_000;
      for (let i = 0; i < n; i++) { const base = rng() < c ? m : 1; sum += payoutWithDoubleHit(base, p, rng()).total; }
      expect(sum / n / ((1 + p) * (1 + c * (m - 1)))).toBeGreaterThan(0.985);
      expect(sum / n / ((1 + p) * (1 + c * (m - 1)))).toBeLessThan(1.015);
    }
  });
});
