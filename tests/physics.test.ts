import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/core/config';
import { hitValue } from '../src/core/economy';
import { newState } from '../src/core/state';
import { recordHit } from '../src/core/actions';
import { PAD_SLOTS, WORLD_H, WORLD_W } from '../src/physics/geometry';
import { mulberry32 } from '../src/physics/rng';
import { PhysicsWorld, type PadHit } from '../src/physics/world';
import { measure } from '../src/sim/measure';

const P = CONFIG.physics;

function runWorld(balls: number, pads: number, seconds: number, seed = 3) {
  const hits: Array<PadHit & { t: number }> = [];
  let escaped = 0;
  const w = new PhysicsWorld({ rng: mulberry32(seed), onPadHit: (h) => hits.push({ ...h, t: w.time }), onRecycle: (_i, r) => { if (r === 'escaped') escaped++; } });
  w.setPadCount(pads);
  for (let i = 0; i < balls; i++) w.spawnBall(i + 1, 1 + (i % 3));
  let outOfBounds = 0, maxSpeed = 0;
  const speedSum: number[] = new Array(balls).fill(0);
  for (let f = 0; f < seconds * 60; f++) {
    w.step(1 / 60);
    for (const b of w.balls.values()) {
      const { x, y } = b.body.position;
      if (x < 0 || x > WORLD_W || y < 0 || y > WORLD_H || !Number.isFinite(x + y)) outOfBounds++;
      const sp = w.speedOf(b);
      if (sp > maxSpeed) maxSpeed = sp;
      speedSum[b.id - 1] += sp;
    }
  }
  return { w, hits, escaped, outOfBounds, maxSpeed, speedSum };
}

describe('chamber stability', () => {
  for (const n of [20, 35, 50, 75, 100]) {
    it(`${n} balls stay inside, never exceed the speed clamp, and keep circulating`, () => {
      const pads = 5;
      const r = runWorld(n, pads, 60);
      expect(r.outOfBounds).toBe(0);
      expect(r.escaped).toBe(0);
      expect(r.maxSpeed).toBeLessThanOrEqual(P.maxSpeed * 1.02);
      // every ball has meaningful average motion (not permanently resting)
      const avg = r.speedSum.map((s) => s / (60 * 60));
      expect(Math.min(...avg)).toBeGreaterThan(20);
      // income is flowing
      expect(r.hits.length).toBeGreaterThan(n * 2);
    });
  }

  it('balls don\'t get permanently stuck: no ball is slow for longer than the recycle window plus margin', () => {
    const w = new PhysicsWorld({ rng: mulberry32(9) });
    w.setPadCount(1); // worst case: one pad
    for (let i = 0; i < 50; i++) w.spawnBall(i + 1, 1);
    let worst = 0;
    for (let f = 0; f < 90 * 60; f++) {
      w.step(1 / 60);
      for (const b of w.balls.values()) worst = Math.max(worst, b.slowTime, b.lowTime > P.lowEnergySeconds ? b.lowTime : 0);
    }
    expect(worst).toBeLessThanOrEqual(P.stuckSeconds + 0.1);
  });

  it('recycles a ball that is stuck / escaped back to the dispenser', () => {
    const w = new PhysicsWorld({ rng: mulberry32(1) });
    const b = w.spawnBall(1, 1, { x: WORLD_W + 500, y: 300, vx: 0, vy: 0 });
    w.step(1 / 60);
    expect(w.totalRecycles).toBe(1);
    expect(b.body.position.x).toBeLessThan(WORLD_W);
    expect(b.body.position.y).toBeLessThan(150);
  });

  it('fast balls do not tunnel through walls', () => {
    const w = new PhysicsWorld({ rng: mulberry32(2) });
    w.setPadCount(3);
    for (let i = 0; i < 12; i++) w.spawnBall(i + 1, 1, { x: 100 + i * 15, y: 200, vx: (i % 2 ? 1 : -1) * 1500, vy: 900 });
    let out = 0;
    for (let f = 0; f < 20 * 60; f++) { w.step(1 / 60); for (const b of w.balls.values()) { const { x, y } = b.body.position; if (x < -5 || x > WORLD_W + 5 || y > WORLD_H) out++; } }
    expect(out).toBe(0);
  });
});

describe('ball-to-ball collisions', () => {
  it('balls collide and exchange momentum', () => {
    const w = new PhysicsWorld({ rng: mulberry32(4) });
    w.engine.gravity.y = 0; // isolate collision
    const a = w.spawnBall(1, 1, { x: 150, y: 250, vx: 300, vy: 0 });
    const b = w.spawnBall(2, 1, { x: 250, y: 250, vx: 0, vy: 0 });
    for (let f = 0; f < 40; f++) w.step(1 / 60);
    expect(b.body.velocity.x).toBeGreaterThan(1); // target got pushed
    expect(a.body.velocity.x).toBeLessThan(5); // projectile gave up most of its motion
    // and ball-ball contact paid no income (no pad hits)
  });
  it('ball-ball and ball-wall collisions never generate income', () => {
    const hits: PadHit[] = [];
    const w = new PhysicsWorld({ rng: mulberry32(5), onPadHit: (h) => hits.push(h) });
    w.setPadCount(0); // no pads at all: only walls and other balls
    for (let i = 0; i < 20; i++) w.spawnBall(i + 1, 1);
    for (let f = 0; f < 30 * 60; f++) w.step(1 / 60);
    expect(hits).toHaveLength(0);
  });
});

describe('pad income', () => {
  it('awards exactly the formula value for the ball tier and pad level', () => {
    const s = newState(); s.upgrades.ballValue = 3; s.upgrades.padEfficiency = 2; s.padLevels = [4];
    const w = new PhysicsWorld({ rng: mulberry32(6), onPadHit: (h) => recordHit(s, hitValue(s, h.tier, s.padLevels[h.slot], false), false) });
    w.setPadCount(1);
    w.spawnBall(1, 3, { x: 200, y: 400, vx: 0, vy: 300 });
    let hitCount = 0;
    const before = s.run.hits;
    for (let f = 0; f < 6 * 60 && s.run.hits === before; f++) w.step(1 / 60);
    hitCount = s.run.hits - before;
    expect(hitCount).toBeGreaterThanOrEqual(1);
    const expectedPer = hitValue(s, 3, 4, false); // 18.0625 * 8 * 1.9 * 1.5
    expect(s.run.cashEarned / s.run.hits).toBeCloseTo(expectedPer, 6);
    expect(expectedPer).toBeCloseTo(4.25 ** 2 * 8 * (1 + CONFIG.upgrades.ballValue.perLevel * 3) * (1 + CONFIG.upgrades.padEfficiency.perLevel * 2), 6);
  });

  it('only counts impacts above the minimum approach speed', () => {
    const r = runWorld(30, 4, 40);
    expect(r.hits.length).toBeGreaterThan(50);
    for (const h of r.hits) expect(h.speed).toBeGreaterThanOrEqual(P.minHitSpeed);
  });

  it('a resting ball on a pad does not earn income every frame', () => {
    const hits: PadHit[] = [];
    const w = new PhysicsWorld({ rng: mulberry32(7), onPadHit: (h) => hits.push(h) });
    w.setPadCount(1);
    const slot = PAD_SLOTS[0];
    // place the ball directly on the pad at rest
    w.spawnBall(1, 1, { x: slot.cx, y: slot.cy - 12, vx: 0, vy: 0 });
    for (let f = 0; f < 1.3 * 60; f++) w.step(1 / 60); // stay under the stuck-recycle window
    // at most the initial settle contact; certainly nowhere near one hit per frame
    expect(hits.length).toBeLessThanOrEqual(2);
  });

  it('enforces a per-ball-per-pad cooldown between payouts', () => {
    const r = runWorld(10, 2, 60);
    const last = new Map<string, number>();
    for (const h of r.hits) {
      const k = `${h.ballId}:${h.slot}`;
      const t = last.get(k);
      if (t !== undefined) expect(h.t - t).toBeGreaterThanOrEqual(P.hitCooldown - 1e-6);
      last.set(k, h.t);
    }
  });

  it('inactive pad slots pay nothing and behave as plain wall', () => {
    const r = runWorld(10, 1, 40);
    expect(r.hits.every((h) => h.slot === 0)).toBe(true);
  });
});

describe('measurement utility', () => {
  it('is deterministic for a given seed and reports sane numbers', () => {
    const a = measure(10, 3, 10, 42, 3), b = measure(10, 3, 10, 42, 3);
    expect(a.hitsPerSecond).toBe(b.hitsPerSecond);
    expect(a.hitsPerSecond).toBeGreaterThan(0);
    expect(a.escaped).toBe(0);
    expect(a.slotShare.reduce((x, y) => x + y, 0)).toBeCloseTo(1, 6);
  });
});
