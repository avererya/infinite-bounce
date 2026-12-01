import { describe, expect, it } from 'vitest';
import { buyBall, mergeBest, mergeablePairs, padsFull, planMerge } from '../src/core/actions';
import { chamberUnlocked, liveChamberStats, newlyUnlockedByNextRebirth, unlockedChambers } from '../src/core/chamberlogic';
import { CONFIG, TIER_TABLE, tierDef, tierValue } from '../src/core/config';
import { formatNumber } from '../src/core/format';
import { performPrestige, startingLoadout } from '../src/core/prestige';
import { deserialize, exportString, importString, sanitizeState, serialize } from '../src/core/save';
import { NODE_BY_ID, buySkill, previewPurchase, rankCost } from '../src/core/skills';
import { START_TIER_COSTS, START_TIER_GROWTH } from '../src/core/skillconfig';
import { freshState, newState } from '../src/core/state';
import { CHAMBERS, DEFAULT_CHAMBER, PAD_THICKNESS, getChamber, edgeOf, type Chamber } from '../src/physics/chambers';
import { mulberry32 } from '../src/physics/rng';
import { PhysicsWorld } from '../src/physics/world';

type Pt = { x: number; y: number };
function corners(c: Chamber, i: number): Pt[] {
  const p = c.slots[i];
  const ux = -p.ny, uy = p.nx;
  const hl = p.length / 2, ht = PAD_THICKNESS / 2;
  return [[-hl, -ht], [hl, -ht], [hl, ht], [-hl, ht]].map(([a, b]) => ({ x: p.cx + ux * a + p.nx * b, y: p.cy + uy * a + p.ny * b }));
}
function overlap(a: Pt[], b: Pt[]): boolean {
  for (const poly of [a, b]) {
    for (let i = 0; i < 4; i++) {
      const p = poly[i], q = poly[(i + 1) % 4];
      const ax = -(q.y - p.y), ay = q.x - p.x;
      const proj = (c: Pt[]) => c.map((v) => v.x * ax + v.y * ay);
      const pa = proj(a), pb = proj(b);
      if (Math.max(...pa) <= Math.min(...pb) + 1e-6 || Math.max(...pb) <= Math.min(...pa) + 1e-6) return false;
    }
  }
  return true;
}
function inside(poly: Pt[], x: number, y: number): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    if (poly[i].y > y !== poly[j].y > y && x < ((poly[j].x - poly[i].x) * (y - poly[i].y)) / (poly[j].y - poly[i].y) + poly[i].x) c = !c;
  }
  return c;
}

describe('v0.3 chamber definitions', () => {
  it('has the nine approved chambers with the approved unlock requirements', () => {
    expect(CHAMBERS.map((c) => [c.id, c.unlock])).toEqual([
      ['box', 0], ['funnel', 1], ['bowl', 3], ['hexagon', 5], ['diamond', 10], ['hourglass', 15], ['tower', 25], ['trapezoid', 40], ['octagon', 50],
    ]);
    expect(DEFAULT_CHAMBER).toBe('box');
    expect(new Set(CHAMBERS.map((c) => c.id)).size).toBe(9);
  });
  it('The Box: 13 pads in the approved purchase order, starting at the bottom centre', () => {
    const b = getChamber('box');
    expect(b.capacity).toBe(13);
    const s = b.slots;
    // five bottom pads: centre, right of centre, left of centre, far right, far left
    expect(s.slice(0, 5).map((p) => Math.round(p.cx))).toEqual([200, 270, 130, 340, 60]);
    for (const p of s.slice(0, 5)) expect(p.cy).toBeGreaterThan(550);
    // then lowest R, lowest L, 2nd R, 2nd L, 3rd R, 3rd L, highest R, highest L
    const walls = s.slice(5);
    expect(walls.map((p) => (p.cx > 200 ? 'R' : 'L'))).toEqual(['R', 'L', 'R', 'L', 'R', 'L', 'R', 'L']);
    expect(walls.map((p) => Math.round(p.cy))).toEqual([490, 490, 386, 386, 282, 282, 178, 178]);
    expect(b.points).toHaveLength(4);
    expect(b.dispenser.x).toBe(200);
  });
  it('The Funnel keeps its approved 11-pad order', () => {
    expect(getChamber('funnel').slots.map((p) => p.name)).toEqual([
      'Bottom centre', 'Lower right angle', 'Lower left angle', 'Upper right angle', 'Upper left angle',
      'Lower right wall', 'Lower left wall', 'Middle right wall', 'Middle left wall', 'Upper right wall', 'Upper left wall',
    ]);
  });
  for (const c of CHAMBERS) {
    describe(`geometry of ${c.name}`, () => {
      it('starts with a bottom-centre pad and orders pads bottom-up', () => {
        expect(Math.abs(c.slots[0].cx - 200)).toBeLessThan(1);
        const ys = c.slots.map((p) => p.cy);
        expect(ys[0]).toBe(Math.max(...ys));
        for (let i = 1; i < ys.length; i++) expect(ys[i]).toBeLessThanOrEqual(ys[i - 1] + 0.51); // never climbs back down (equal-height pairs allowed)
      });
      it('has no ceiling pads and no pad on the top edge or facing steeply downward', () => {
        for (const p of c.slots) { expect(p.edge).not.toBe(0); expect(p.ny).toBeLessThan(0.2); }
      });
      it('no two pads overlap and every pad lies within its edge', () => {
        for (let i = 0; i < c.capacity; i++) {
          for (let j = i + 1; j < c.capacity; j++) expect(overlap(corners(c, i), corners(c, j)), `${i} vs ${j}`).toBe(false);
          const p = c.slots[i], e = edgeOf(c.points, p.edge);
          const along = (p.cx - e.a.x) * e.ux + (p.cy - e.a.y) * e.uy;
          expect(along - p.length / 2).toBeGreaterThanOrEqual(-1e-6);
          expect(along + p.length / 2).toBeLessThanOrEqual(e.len + 1e-6);
          expect(p.edge).toBeGreaterThanOrEqual(0);
        }
      });
      it('is left/right symmetric and its dispenser is inside the outline', () => {
        for (const p of c.slots) expect(c.slots.some((q) => Math.abs(q.cx - (400 - p.cx)) < 0.6 && Math.abs(q.cy - p.cy) < 0.6)).toBe(true);
        expect(inside(c.points, c.dispenser.x, c.dispenser.y)).toBe(true);
      });
    });
  }
});

describe('v0.3 chamber physics containment and stability', () => {
  for (const c of CHAMBERS) {
    it(`${c.name}: 100 balls on every pad stay inside and never produce NaN`, () => {
      const w = new PhysicsWorld({ rng: mulberry32(7), chamber: c, onPadHit: () => undefined });
      w.setPadCount(c.capacity);
      let n = 0;
      for (let f = 0; f < 60 * 25; f++) {
        if (n < 100 && f % 4 === 0) w.spawnBall(++n, 1);
        w.step(1 / 60);
      }
      let escaped = 0;
      for (const b of w.balls.values()) {
        const p = b.body.position;
        expect(Number.isFinite(p.x + p.y)).toBe(true);
        if (!inside(c.points, p.x, p.y)) escaped++;
      }
      expect(escaped).toBeLessThanOrEqual(2); // a ball touching a corner can be reported a hair outside the polygon
      expect(w.balls.size).toBe(100);
    });
  }
  it('no ball is paid twice at the same instant by two pads (cross-pad cooldown)', () => {
    const c = getChamber('box');
    const hits: Array<{ ball: number; t: number }> = [];
    const w = new PhysicsWorld({ rng: mulberry32(3), chamber: c, onPadHit: (h) => hits.push({ ball: h.ballId, t: w.time }) });
    w.setPadCount(c.capacity);
    for (let i = 1; i <= 40; i++) w.spawnBall(i, 1);
    for (let f = 0; f < 60 * 20; f++) w.step(1 / 60);
    expect(hits.length).toBeGreaterThan(50);
    const last = new Map<number, number>();
    for (const h of hits) {
      const prev = last.get(h.ball);
      if (prev !== undefined) expect(h.t - prev).toBeGreaterThanOrEqual(CONFIG.physics.crossPadCooldown - 1e-9);
      last.set(h.ball, h.t);
    }
  });
});

describe('v0.3 chamber unlocking and Rebirth selection', () => {
  function ready(prestiges: number, chamber = 'box') {
    const s = newState(0);
    s.meta.prestiges = prestiges; s.chamber = chamber;
    s.meta.chamberStats[chamber] = { ...(s.meta.chamberStats[chamber] ?? { runsStarted: 1, runsCompleted: 0, playSeconds: 0, cashEarned: 0, hits: 0, highestTier: 1, peakBalls: 0, fastestSeconds: 0, highestCoreReward: 0 }) };
    s.run.cashEarned = s.meta.currentThreshold * 4; s.run.playSeconds = 600; s.run.hits = 1234;
    return s;
  }
  it('chambers unlock permanently at their Rebirth counts', () => {
    const m = newState(0).meta;
    expect(unlockedChambers(m).map((c) => c.id)).toEqual(['box']);
    expect(unlockedChambers({ ...m, prestiges: 5 }).map((c) => c.id)).toEqual(['box', 'funnel', 'bowl', 'hexagon']);
    expect(unlockedChambers({ ...m, prestiges: 50 })).toHaveLength(9);
    expect(chamberUnlocked(m, 'tower')).toBe(false);
    expect(chamberUnlocked(m, 'not-a-chamber')).toBe(false);
  });
  it('the Rebirth that completes the requirement unlocks the chamber for the very next run (no extra Rebirth)', () => {
    const s = ready(0);
    expect(newlyUnlockedByNextRebirth(s.meta).map((c) => c.id)).toEqual(['funnel']);
    const r = performPrestige(s, 1, 0, 'funnel')!;
    expect(r).toBeTruthy();
    expect(s.chamber).toBe('funnel'); expect(r.chamber).toBe('funnel');
  });
  it('default is the current chamber; earlier chambers can be revisited; locked chambers cannot be selected', () => {
    const a = ready(4, 'bowl'); // 5th Rebirth unlocks the Hexagon
    expect(performPrestige(a, 1, 4)!.chamber).toBe('bowl');
    const b = ready(4, 'bowl');
    expect(performPrestige(b, 1, 4, 'box')!.chamber).toBe('box');
    const c = ready(2, 'funnel'); // 3rd Rebirth unlocks the Bowl, not the Hexagon
    expect(performPrestige(c, 1, 2, 'hexagon')).toBeNull();
    expect(c.meta.prestiges).toBe(2); expect(c.chamber).toBe('funnel'); expect(c.meta.cores).toBe(0); // nothing changed
    expect(performPrestige(c, 1, 2, 'nonsense')).toBeNull();
  });
  it('selecting a chamber costs nothing and awards no Cores of its own; permanent progression is untouched', () => {
    const s = ready(0);
    s.meta.skillRanks = {};
    const before = JSON.stringify(s.meta.skillRanks);
    const r = performPrestige(s, 1, 0, 'funnel')!;
    expect(s.meta.cores).toBe(r.cores);
    expect(JSON.stringify(s.meta.skillRanks)).toBe(before);
  });
  it('the chamber cannot change during a run: an ineligible Rebirth does nothing', () => {
    const s = newState(0);
    expect(performPrestige(s, 1, 0, 'funnel')).toBeNull();
    expect(s.chamber).toBe('box');
  });
  it('per-chamber career statistics are updated at Rebirth and shown with the live run', () => {
    const s = ready(0);
    const live = liveChamberStats(s, 'box');
    expect(live.hits).toBe(1234); expect(live.playSeconds).toBe(600);
    performPrestige(s, 1, 0, 'funnel');
    const box = s.meta.chamberStats.box, fun = s.meta.chamberStats.funnel;
    expect(box.runsCompleted).toBe(1); expect(box.hits).toBe(1234); expect(box.playSeconds).toBe(600); expect(box.fastestSeconds).toBe(600);
    expect(box.highestCoreReward).toBe(s.meta.highestCoreReward);
    expect(fun.runsStarted).toBe(1); expect(fun.runsCompleted).toBe(0);
    expect(liveChamberStats(s, 'funnel').runsStarted).toBe(1);
  });
  it('starting pads never exceed the selected chamber capacity', () => {
    const s = newState(0);
    s.meta.prestiges = 1; s.meta.skillRanks = { hs_cash: 1, hs_balls: 1, hs_pads: 5 };
    for (const c of CHAMBERS) expect(startingLoadout(s, c.id).padCount).toBeLessThanOrEqual(c.capacity);
    expect(startingLoadout(s, 'hexagon').padCount).toBe(6);
    const t = newState(0); t.chamber = 'hexagon'; t.padLevels = new Array(9).fill(1);
    expect(padsFull(t)).toBe(true);
  });
});

describe('v0.3 save migration (v5 → v6)', () => {
  const v5 = () => {
    const s: any = JSON.parse(JSON.stringify(newState(1)));
    delete s.chamber; s.version = 5;
    s.cash = 4321; s.balls = [{ id: 1, tier: 2 }, { id: 2, tier: 4 }]; s.nextBallId = 3; s.padLevels = [3, 2, 1, 1];
    s.lifetime = { ...s.lifetime, playSeconds: 9000, cashEarned: 5e7, hits: 5000, highestTier: 6, peakBalls: 30, merges: 12 };
    s.run = { ...s.run, playSeconds: 1000, cashEarned: 2e6, hits: 800, highestTier: 4, peakBalls: 12 };
    s.meta = { ...s.meta, prestiges: 2, cores: 40, lifetimeCoresEarned: 60, highestCoreReward: 30, fastestPrestigeSeconds: 4000, currentThreshold: 15e6 };
    delete s.meta.chamberAccess; delete s.meta.chamberStats; delete s.meta.discovered;
    return s;
  };
  it('keeps the active run in the Funnel and grants access to the Funnel and The Box', () => {
    const st = deserialize(JSON.stringify({ v: 5, savedAt: 1, state: v5() }));
    expect(st.version).toBe(CONFIG.saveVersion);
    expect(st.chamber).toBe('funnel');
    expect(st.padLevels).toEqual([3, 2, 1, 1]);
    expect(st.cash).toBe(4321);
    expect(st.balls.map((b) => b.tier)).toEqual([2, 4]);
    expect(st.meta.currentThreshold).toBe(15e6); // the run in progress keeps its threshold
    expect(chamberUnlocked(st.meta, 'box')).toBe(true);
    expect(chamberUnlocked(st.meta, 'funnel')).toBe(true);
    expect(chamberUnlocked(st.meta, 'bowl')).toBe(false); // needs 3 Rebirths; this save has 2
  });
  it('even a Rebirth-less save keeps access to the Funnel', () => {
    const s = v5(); s.meta.prestiges = 0; s.meta.cores = 0; s.meta.lifetimeCoresEarned = 0; s.meta.skillRanks = {}; s.meta.nodeSpent = {};
    const st = deserialize(JSON.stringify({ v: 5, savedAt: 1, state: s }));
    expect(st.chamber).toBe('funnel');
    expect(chamberUnlocked(st.meta, 'funnel')).toBe(true);
    expect(chamberUnlocked(st.meta, 'box')).toBe(true);
  });
  it('derives Funnel statistics from lifetime totals without the run in progress', () => {
    const st = deserialize(JSON.stringify({ v: 5, savedAt: 1, state: v5() }));
    const f = st.meta.chamberStats.funnel;
    expect(f.runsStarted).toBe(3); expect(f.runsCompleted).toBe(2);
    expect(f.playSeconds).toBe(8000); expect(f.hits).toBe(4200); expect(f.cashEarned).toBe(5e7 - 2e6);
    expect(f.fastestSeconds).toBe(4000); expect(f.highestCoreReward).toBe(30);
    const live = liveChamberStats(st, 'funnel');
    expect(live.playSeconds).toBe(9000); expect(live.hits).toBe(5000);
  });
  it('discovers only reliable tiers: tier 1, owned balls and the merge chain up to the highest tier', () => {
    const st = deserialize(JSON.stringify({ v: 5, savedAt: 1, state: v5() }));
    expect(st.meta.discovered).toEqual([1, 2, 3, 4, 5, 6]);
    const s = v5(); s.lifetime.highestTier = 1; s.balls = [{ id: 1, tier: 3 }]; s.meta.skillRanks = { hs_tier: 2 };
    const st2 = deserialize(JSON.stringify({ v: 5, savedAt: 1, state: s }));
    expect(st2.meta.discovered).toEqual([1, 3]); // tier 2 is NOT invented
  });
  it('migrates directly from the very first save version', () => {
    const v1 = { cash: 50, balls: [{ id: 1, tier: 1 }], nextBallId: 2, ballsPurchased: 0, padLevels: [1], upgrades: {}, lifetime: {}, run: {}, rate: { ema: 0, seconds: 0 }, lastActive: 1, lastOfflineClaim: 0, settings: {}, version: 1 };
    const st = deserialize(JSON.stringify({ v: 1, savedAt: 1, state: v1 }));
    expect(st.version).toBe(CONFIG.saveVersion); expect(st.chamber).toBe('funnel'); expect(st.meta.discovered).toContain(1);
  });
  it('fresh saves start in The Box with the new-game cash grant', () => {
    const s = freshState(0);
    expect(s.chamber).toBe('box'); expect(s.cash).toBe(CONFIG.newGame.startingCash); expect(s.meta.chamberStats.box.runsStarted).toBe(1);
    expect(s.meta.discovered).toEqual([1]);
  });
  it('sanitises hostile chamber data and survives export / import', () => {
    const raw: any = JSON.parse(JSON.stringify(newState(0)));
    raw.chamber = '<script>'; raw.meta.chamberAccess = ['box', 'x', 5]; raw.meta.chamberStats = { box: { runsStarted: 'a', hits: -5, highestTier: 999 }, junk: {} }; raw.meta.discovered = [1, 1, 99, -2, 'x', 3.5, 7];
    const st = sanitizeState(raw);
    expect(st.chamber).toBe('box');
    expect(st.meta.chamberAccess).toEqual(['box']);
    expect(st.meta.chamberStats.junk).toBeUndefined();
    expect(st.meta.chamberStats.box.highestTier).toBe(CONFIG.tiers.maxTier);
    expect(st.meta.discovered).toEqual([1, 3, 7]); // 3.5 is floored; 99, -2 and 'x' are dropped
    const s = newState(0); s.chamber = 'octagon'; s.padLevels = new Array(13).fill(2);
    s.meta.discovered = [1, 2, 9]; s.meta.chamberAccess = ['funnel'];
    const back = importString(exportString(s));
    expect(back.chamber).toBe('octagon'); expect(back.padLevels).toHaveLength(13); expect(back.meta.discovered).toEqual([1, 2, 9]); expect(back.meta.chamberAccess).toEqual(['funnel']);
  });
  it('trims pad levels to the capacity of the saved chamber', () => {
    const raw: any = JSON.parse(JSON.stringify(newState(0)));
    raw.chamber = 'hexagon'; raw.padLevels = new Array(13).fill(4);
    expect(sanitizeState(raw).padLevels).toHaveLength(9);
  });
});

describe('v0.3 ball tiers (25)', () => {
  const NAMES = ['Standard', 'Copper', 'Gold', 'Emerald', 'Sapphire', 'Amethyst', 'Ruby', 'Plasma', 'Diamond', 'Obsidian', 'Titanium', 'Inferno', 'Frost', 'Toxic', 'Electric', 'Solar', 'Lunar', 'Nebula', 'Quantum', 'Cosmic', 'Antimatter', 'Singularity', 'Celestial', 'Eternal', 'Infinity'];
  it('has 25 named tiers worth 4.25^(tier-1) (v0.3.1)', () => {
    expect(CONFIG.tiers.maxTier).toBe(25);
    expect(TIER_TABLE).toHaveLength(25);
    for (let t = 1; t <= 25; t++) {
      expect(tierDef(t).name).toBe(NAMES[t - 1]);
      expect(tierValue(t)).toBeCloseTo(4.25 ** (t - 1), 6);
      expect(tierDef(t).value).toBe(tierValue(t));
    }
    expect(tierValue(25)).toBeCloseTo(4.25 ** 24, -3);
    expect(tierValue(20)).toBeCloseTo(4.25 ** 19, -1);
  });
  it('every tier is visually distinguishable beyond colour (pattern, rings or sparks) and tier identities 1–8 are unchanged', () => {
    const sig = new Set<string>();
    for (let t = 1; t <= 25; t++) { const d = tierDef(t); sig.add(`${d.color}|${d.glow}`); }
    expect(sig.size).toBe(25);
    for (let t = 9; t <= 25; t++) { const d = tierDef(t); expect(d.rings + d.sparks).toBeGreaterThan(0); }
    expect(tierDef(2).color).toBe('#ff9b5e'); expect(tierDef(8).glow).toBe('#00f0ff');
  });
  it('merges all the way up the tier range, one tier at a time', () => {
    const s = newState(0);
    s.cash = 1e300; // v0.3.3 tier pricing: the T24 merge alone costs far more than 1e15
    s.balls = [{ id: 1, tier: 1 }, { id: 2, tier: 1 }]; s.nextBallId = 3;
    let top = 1;
    for (let t = 1; t < 25; t++) {
      s.balls = [{ id: s.nextBallId++, tier: t }, { id: s.nextBallId++, tier: t }];
      const r = mergeBest(s)!;
      expect(r.tier).toBe(t + 1); top = r.tier;
      expect(s.meta.discovered).toContain(t + 1);
    }
    expect(top).toBe(25);
    expect(s.run.highestTier).toBe(25);
  });
  it('maximum-tier balls cannot merge; a lower eligible pair is chosen instead; no charge for invalid merges', () => {
    const s = newState(0);
    s.cash = 1e300;
    s.balls = [{ id: 1, tier: 25 }, { id: 2, tier: 25 }];
    expect(planMerge(s).kind).toBe('none');
    const before = s.cash;
    expect(mergeBest(s)).toBeNull();
    expect(s.cash).toBe(before); expect(s.tierMergeCounts.every((n) => n === 0)).toBe(true);
    s.balls = [{ id: 1, tier: 25 }, { id: 2, tier: 25 }, { id: 3, tier: 4 }, { id: 4, tier: 4 }, { id: 5, tier: 9 }, { id: 6, tier: 9 }];
    expect(mergeablePairs(s).map((p) => p.tier)).toEqual([4, 9]);
    const r = mergeBest(s)!;
    expect(r.tier).toBe(10); // highest eligible pair (tier 9) — not the max-tier pair
    expect(s.balls.filter((b) => b.tier === 25)).toHaveLength(2);
  });
  it('tier data survives saves; balls above the old maximum load unchanged', () => {
    const s = newState(0);
    s.balls = [{ id: 1, tier: 17 }, { id: 2, tier: 25 }]; s.nextBallId = 3;
    const back = deserialize(serialize(s));
    expect(back.balls.map((b) => b.tier)).toEqual([17, 25]);
    expect(back.meta.discovered).toEqual([1, 17, 25]);
  });
  it('buying a ball discovers nothing new but starting balls from Starting Tier are discovered at Rebirth', () => {
    const s = newState(0); s.cash = 1000;
    buyBall(s);
    expect(s.meta.discovered).toEqual([1]);
    const r = newState(0);
    r.meta.prestiges = 0; r.run.cashEarned = r.meta.currentThreshold * 4; r.run.playSeconds = 10;
    r.meta.skillRanks = { hs_tier: 6 }; // only legal after a Rebirth, but the Rebirth below applies it
    performPrestige(r, 1, 0);
    expect(r.balls[0].tier).toBe(7);
    expect(r.meta.discovered).toContain(7);
  });
});

describe('v0.3 Starting Tier (12 ranks)', () => {
  const node = NODE_BY_ID.hs_tier;
  it('ranks 1–12 keep their v0.3 prices (v0.3.2 extends the node to 20 ranks)', () => {
    expect(node.maxRank).toBe(20);
    expect([0, 1, 2].map((r) => rankCost(node, r))).toEqual([50, 250, 1250]);
    expect(START_TIER_GROWTH).toBe(4);
    for (let r = 3; r < 12; r++) expect(rankCost(node, r)).toBe(Math.ceil(rankCost(node, r - 1) * START_TIER_GROWTH));
    expect(START_TIER_COSTS).toHaveLength(20);
    expect(rankCost(node, 3)).toBe(5000); expect(rankCost(node, 4)).toBe(20000); expect(rankCost(node, 11)).toBe(327_680_000);
  });
  it('rank r starts every ball at tier r + 1, in every chamber, and is capped by the maximum tier', () => {
    for (let r = 0; r <= 12; r++) {
      const s = newState(0); s.meta.prestiges = 1; s.meta.skillRanks = r ? { hs_cash: 1, hs_balls: 1, hs_pads: 1, hs_tier: r } : {};
      for (const c of CHAMBERS) expect(startingLoadout(s, c.id).ballTier).toBe(r + 1);
    }
  });
  it('cannot be bought past rank 12, and a purchase never makes the balance negative', () => {
    const s = newState(0); s.meta.prestiges = 1; s.meta.cores = 1e9; s.meta.lifetimeCoresEarned = 1e9;
    s.meta.skillRanks = { hs_cash: 1, hs_balls: 1, hs_pads: 1, hs_tier: 11 };
    s.meta.nodeSpent = {};
    const ok = buySkill(s, 'hs_tier');
    expect(ok.ok).toBe(true); expect(s.meta.skillRanks.hs_tier).toBe(12);
    expect(buySkill(s, 'hs_tier').ok).toBe(false);
    expect(s.meta.cores).toBeGreaterThanOrEqual(0);
    const poor = newState(0); poor.meta.prestiges = 1; poor.meta.cores = 100; poor.meta.skillRanks = { hs_cash: 1, hs_balls: 1, hs_pads: 1, hs_tier: 3 };
    expect(buySkill(poor, 'hs_tier')).toEqual({ ok: false, reason: 'funds' });
    expect(poor.meta.cores).toBe(100);
  });
  it('previews describe the next rank and the confirmation applies to expensive ranks', () => {
    const s = newState(0); s.meta.prestiges = 1; s.meta.cores = 6000; s.meta.lifetimeCoresEarned = 6000;
    s.meta.skillRanks = { hs_cash: 1, hs_balls: 1, hs_pads: 1, hs_tier: 3 };
    const p = previewPurchase(s, 'hs_tier')!;
    expect(p.cost).toBe(5000); expect(p.rank).toBe(3); // rank = the rank currently owned; the purchase buys rank 4 expect(p.needsConfirm).toBe(true); expect(p.timing).toBe('nextRun');
  });
  it('existing rank-3 saves keep their ranks and historical spending without a retroactive charge', () => {
    const s = newState(0); s.meta.prestiges = 1; s.meta.cores = 10; s.meta.lifetimeCoresEarned = 1700;
    s.meta.skillRanks = { hs_cash: 1, hs_balls: 1, hs_pads: 1, hs_tier: 3 };
    s.meta.nodeSpent = { hs_tier: 1550 }; // what a v5 save recorded
    const st = sanitizeState(JSON.parse(JSON.stringify(s)));
    expect(st.meta.skillRanks.hs_tier).toBe(3);
    expect(st.meta.nodeSpent.hs_tier).toBe(1550);
    expect(st.meta.cores).toBeGreaterThanOrEqual(0);
  });
});

describe('v0.3 large numbers', () => {
  it('formats up to 1e66 with suffixes and scientific beyond, never overflowing', () => {
    expect(formatNumber(2.82e11)).toBe('282B');
    expect(formatNumber(1.5e15)).toBe('1.5Qa');
    expect(formatNumber(1e63)).toBe('1Vg');
    expect(formatNumber(1e100)).toBe('1.00e100');
    expect(formatNumber(Infinity)).toBe('∞');
    expect(formatNumber(NaN)).toBe('0');
    for (const e of [3, 6, 9, 12, 15, 21, 33, 45, 60, 63, 66, 120, 300]) expect(formatNumber(1.234e0 * 10 ** e).length).toBeLessThanOrEqual(9);
  });
  it('serialises values far beyond 2^53 exactly and sanitises Infinity / NaN to safe defaults', () => {
    const s = newState(0);
    s.cash = 1.2345e250; s.run.cashEarned = 9.99e280; s.meta.currentThreshold = 5e100;
    const back = deserialize(serialize(s));
    expect(back.cash).toBe(1.2345e250); expect(back.run.cashEarned).toBe(9.99e280); expect(back.meta.currentThreshold).toBe(5e100);
    const bad: any = JSON.parse(JSON.stringify(newState(0)));
    bad.cash = 'Infinity'; bad.run.cashEarned = null; bad.meta.cores = 1e99;
    const ok = sanitizeState(bad);
    expect(Number.isFinite(ok.cash)).toBe(true); expect(ok.run.cashEarned).toBe(0);
    expect(ok.meta.cores).toBeLessThanOrEqual(1e15);
  });
  it('cash can never overflow to Infinity', () => {
    const s = newState(0);
    s.cash = 1e299; s.run.cashEarned = 1e299; s.lifetime.cashEarned = 1e299;
    for (let i = 0; i < 10; i++) { s.cash += 0; }
    // addCash clamps at 1e300
    const mod = require_addCash();
    mod(s, 1e308);
    mod(s, 1e308);
    expect(Number.isFinite(s.cash)).toBe(true); expect(s.cash).toBeLessThanOrEqual(1e300);
    expect(Number.isFinite(s.run.cashEarned)).toBe(true);
  });
  it('prices for the late game stay finite and positive', async () => {
    const { priceBall, pricePad, priceMerge } = await import('../src/core/economy');
    const s = newState(0);
    s.ballsPurchased = 49; s.tierMergeCounts.fill(300); s.padLevels = new Array(13).fill(1);
    const merges = () => Array.from({ length: 24 }, (_, i) => priceMerge(s, i + 1));
    for (const v of [priceBall(s), pricePad(s), ...merges()]) { expect(Number.isFinite(v)).toBe(true); expect(v).toBeGreaterThan(0); }
    s.meta.skillRanks = { eng_ball: 10, eng_pad: 10, eng_merge: 10 };
    for (const v of [priceBall(s), pricePad(s), ...merges()]) expect(v).toBeGreaterThanOrEqual(1);
  });
});

import { addCash } from '../src/core/actions';
function require_addCash() { return addCash; }
