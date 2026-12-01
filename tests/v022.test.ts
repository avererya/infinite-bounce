import { describe, expect, it } from 'vitest';
import { CONFIG, PRESTIGE, prestigeThresholdFor } from '../src/core/config';
import { currentThreshold, performPrestige, prestigeEligible, prestigeReward, startingLoadout } from '../src/core/prestige';
import { deserialize, sanitizeState, serialize } from '../src/core/save';
import { NODE_BY_ID, buySkill, legacyCostOfRanks, rankCost, totalNodeCost, totalSpent } from '../src/core/skills';
import { newState } from '../src/core/state';
import { CHAMBER_POINTS, PAD_SLOTS, PAD_SLOT_COUNT, PAD_THICKNESS, edgeInfo } from '../src/physics/geometry';

type Pt = { x: number; y: number };
function corners(i: number): Pt[] {
  const p = PAD_SLOTS[i];
  const ux = -p.ny, uy = p.nx; // along the pad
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

describe('v0.2.2 pad geometry', () => {
  it('has 11 slots in the specified bottom-up order', () => {
    expect(PAD_SLOT_COUNT).toBe(11);
    expect(PAD_SLOTS.map((p) => p.name)).toEqual([
      'Bottom centre', 'Lower right angle', 'Lower left angle', 'Upper right angle', 'Upper left angle',
      'Lower right wall', 'Lower left wall', 'Middle right wall', 'Middle left wall', 'Upper right wall', 'Upper left wall',
    ]);
  });
  it('has no ceiling pad and no pad on the (removed) top edge', () => {
    for (const p of PAD_SLOTS) expect(p.edge).not.toBe(0);
    const ys = PAD_SLOTS.map((p) => p.cy);
    const minWallY = Math.min(...CHAMBER_POINTS.map((q) => q.y));
    for (const y of ys) expect(y).toBeGreaterThan(minWallY + 10);
  });
  it('no two pads overlap each other', () => {
    for (let i = 0; i < PAD_SLOT_COUNT; i++) for (let j = i + 1; j < PAD_SLOT_COUNT; j++) expect(overlap(corners(i), corners(j)), `${i} vs ${j}`).toBe(false);
  });
  it('every pad stays inside its chamber edge', () => {
    for (const p of PAD_SLOTS) {
      const e = edgeInfo(p.edge);
      const along = (p.cx - e.a.x) * e.ux + (p.cy - e.a.y) * e.uy;
      expect(along - p.length / 2).toBeGreaterThanOrEqual(0);
      expect(along + p.length / 2).toBeLessThanOrEqual(e.len + 1e-6);
    }
  });
  it('an active pad count of N activates exactly the first N slots (deterministic migration mapping)', () => {
    // Saves store pad levels by slot index, so existing pads simply occupy slots 0..N-1 and keep their levels.
    const s = sanitizeState({ ...JSON.parse(JSON.stringify(newState(0))), padLevels: [5, 3, 2] });
    expect(s.padLevels).toEqual([5, 3, 2]);
    expect(PAD_SLOTS.slice(0, 3).map((p) => p.name)).toEqual(['Bottom centre', 'Lower right angle', 'Lower left angle']);
  });
});

describe('v0.2.2 growing Rebirth threshold', () => {
  it('follows ceil(base × growth^completed)', () => {
    expect(prestigeThresholdFor(0)).toBe(PRESTIGE.threshold);
    expect(prestigeThresholdFor(10, 1.02)).toBe(Math.ceil(PRESTIGE.threshold * Math.pow(1.02, 10)));
    expect(prestigeThresholdFor(5, 1)).toBe(PRESTIGE.threshold);
    expect(Number.isInteger(prestigeThresholdFor(37))).toBe(true);
  });
  it('a fresh save uses the new base threshold immediately', () => {
    expect(newState(0).meta.currentThreshold).toBe(PRESTIGE.threshold);
  });
  it('Rebirth raises the NEXT threshold, not the one being cashed in', () => {
    const s = newState(0);
    s.run.cashEarned = s.meta.currentThreshold; s.run.playSeconds = 100;
    expect(prestigeEligible(s)).toBe(true);
    const r = performPrestige(s, 1)!;
    expect(r.record.threshold).toBe(PRESTIGE.threshold);
    expect(s.meta.currentThreshold).toBe(prestigeThresholdFor(1));
    expect(r.nextThreshold).toBe(prestigeThresholdFor(1));
    s.run.cashEarned = PRESTIGE.threshold; // old requirement no longer enough
    expect(prestigeEligible(s)).toBe(false);
    expect(prestigeReward(s)).toBe(0);
  });
  it('reward is 5×sqrt(earnings/threshold) with the Core Rewards multiplier, floored', () => {
    const s = newState(0);
    s.meta.prestiges = 4; s.meta.currentThreshold = prestigeThresholdFor(4);
    s.run.cashEarned = s.meta.currentThreshold * 4;
    expect(prestigeReward(s)).toBe(10);
    s.meta.skillRanks = { inc_ball: 1, inc_pad: 1, inc_critc: 1, inc_critp: 1, inc_global: 1, inc_core: 3 };
    expect(prestigeReward(s)).toBe(Math.floor(10 * 1.3));
    expect(currentThreshold(s)).toBe(s.meta.currentThreshold);
  });
  it('the active-run threshold survives save/load and later config changes', () => {
    const s = newState(0);
    s.meta.prestiges = 7; s.meta.currentThreshold = 123_456_789;
    const back = deserialize(serialize(s));
    expect(back.meta.currentThreshold).toBe(123_456_789);
  });
});

describe('v0.2.2 Head Start repricing', () => {
  it('Starting Tier and Starting Pad Level use the explicit per-rank prices', () => {
    const t = NODE_BY_ID.hs_tier, p = NODE_BY_ID.hs_padlvl;
    expect([0, 1, 2].map((r) => rankCost(t, r))).toEqual([50, 250, 1250]);
    expect([0, 1, 2].map((r) => rankCost(p, r))).toEqual([75, 375, 1875]);
    expect([3, 4, 5].map((r) => rankCost(t, r))).toEqual([1250 * 4, 1250 * 16, 1250 * 64].map((x) => x)); // v0.3: ranks 4+ grow 4×
    expect(t.costs!.slice(0, 3).reduce((a, b) => a + b, 0)).toBe(1550); // ranks 1–3 keep their v0.2.2 prices
    expect(totalNodeCost(p)).toBe(2325);
    expect(t.maxRank).toBe(20); expect(p.maxRank).toBe(3); // v0.3.2: Starting Tier 12 → 20 ranks
  });
  it('effects are unchanged', () => {
    expect(NODE_BY_ID.hs_tier.effectPerRank).toBe(1);
    expect(NODE_BY_ID.hs_padlvl.effectPerRank).toBe(1);
    expect(startingLoadout({ meta: { ...newState(0).meta, skillRanks: { hs_tier: 3, hs_padlvl: 3 } } }).ballTier).toBe(4);
  });
  it('buying records the price actually paid in nodeSpent', () => {
    const s = newState(0);
    s.meta.prestiges = 1; s.meta.cores = 100; s.meta.lifetimeCoresEarned = 100;
    expect(buySkill(s, 'hs_cash').ok).toBe(true);
    expect(s.meta.nodeSpent.hs_cash).toBe(rankCost(NODE_BY_ID.hs_cash, 0));
    expect(totalSpent(s.meta)).toBe(s.meta.lifetimeCoresSpent);
  });
});

describe('v3 -> v4 save migration', () => {
  function v3save() {
    const st: any = JSON.parse(JSON.stringify(newState(1000)));
    st.version = 3;
    st.meta = {
      cores: 7, lifetimeCoresEarned: 0, lifetimeCoresSpent: 0, prestiges: 3, highestCoreReward: 5, fastestPrestigeSeconds: 100, bestRunEarnings: 9e6,
      skillRanks: { inc_ball: 3, hs_cash: 1, hs_balls: 1, hs_pads: 1, hs_tier: 2, hs_padlvl: 1 },
      history: [{ n: 3, at: 5, durationSeconds: 50, runEarnings: 8e6, cores: 5, highestTier: 3, peakBalls: 9, peakRate: 12 }],
    };
    const spent = legacyCostOfRanks(NODE_BY_ID.inc_ball, 3) + legacyCostOfRanks(NODE_BY_ID.hs_cash, 1) + legacyCostOfRanks(NODE_BY_ID.hs_balls, 1) + legacyCostOfRanks(NODE_BY_ID.hs_pads, 1) + legacyCostOfRanks(NODE_BY_ID.hs_tier, 2) + legacyCostOfRanks(NODE_BY_ID.hs_padlvl, 1);
    st.meta.lifetimeCoresEarned = spent + 7; st.meta.lifetimeCoresSpent = spent;
    return { env: JSON.stringify({ v: 3, savedAt: 1000, state: st }), spent };
  }
  it('keeps ranks, Cores and past spending exactly (no retroactive charge, no negative Cores)', () => {
    const { env, spent } = v3save();
    const s = deserialize(env);
    expect(s.meta.skillRanks).toEqual({ inc_ball: 3, hs_cash: 1, hs_balls: 1, hs_pads: 1, hs_tier: 2, hs_padlvl: 1 });
    expect(s.meta.cores).toBe(7);
    expect(s.meta.lifetimeCoresSpent).toBe(spent);
    expect(s.meta.lifetimeCoresEarned).toBe(spent + 7);
    expect(s.meta.nodeSpent.hs_tier).toBe(10 + 15); // what v3 charged for 2 ranks, not the new 50+250
    expect(s.meta.nodeSpent.hs_padlvl).toBe(15);
    expect(s.version).toBe(CONFIG.saveVersion);
  });
  it('preserves the active-run threshold and tags old history with the threshold it was made under', () => {
    const s = deserialize(v3save().env);
    expect(s.meta.currentThreshold).toBe(PRESTIGE.legacyThreshold);
    expect(s.meta.history[0].threshold).toBe(PRESTIGE.legacyThreshold);
    // an active run that already earned the old requirement stays eligible only if it also meets the preserved threshold
    s.run.cashEarned = PRESTIGE.legacyThreshold;
    expect(prestigeEligible(s)).toBe(true);
  });
  it('after the next Rebirth the new schedule applies', () => {
    const s = deserialize(v3save().env);
    s.run.cashEarned = PRESTIGE.legacyThreshold; s.run.playSeconds = 60;
    performPrestige(s, 5);
    expect(s.meta.currentThreshold).toBe(prestigeThresholdFor(4));
  });
  it('later ranks are charged at the new price', () => {
    const s = deserialize(v3save().env);
    s.meta.cores = 5000; s.meta.lifetimeCoresEarned += 5000;
    const before = s.meta.cores;
    const r = buySkill(s, 'hs_tier');
    expect(r.ok && r.cost).toBe(1250);
    expect(s.meta.cores).toBe(before - 1250);
    expect(s.meta.nodeSpent.hs_tier).toBe(25 + 1250);
  });
  it('rejects tampered nodeSpent values outside the plausible price range', () => {
    const { env } = v3save();
    const o = JSON.parse(env); o.v = 4; o.state.meta.nodeSpent = { hs_tier: 0, inc_ball: 1e9 }; o.state.meta.currentThreshold = 2e7;
    const s = deserialize(JSON.stringify(o));
    expect(s.meta.nodeSpent.hs_tier).toBeGreaterThanOrEqual(25);
    expect(s.meta.nodeSpent.inc_ball).toBeLessThan(100);
    expect(s.meta.cores).toBeGreaterThanOrEqual(0);
  });
});

describe('v0.2.2 steeper late-rank pricing', () => {
  it('uses growth 1.85 per rank for formula-priced nodes, while the legacy formula stays at 1.5', () => {
    const n = NODE_BY_ID.inc_ball;
    expect(n.costGrowth).toBe(1.85);
    expect(rankCost(n, 0)).toBe(1);
    expect(rankCost(n, 3)).toBe(Math.ceil(Math.pow(1.85, 3)));
    expect(legacyCostOfRanks(n, 4)).toBe(1 + 2 + 3 + 4);
  });
  it('whole-tree cost is documented and stays in the expected band', () => {
    let t = 0;
    for (const nd of Object.values(NODE_BY_ID)) {
      if (nd.reserved || nd.id === 'rebirth' || nd.id === 'hs_tier') continue;
      if (nd.branch === 'overdrive' || nd.id === 'idle_automerge') continue; // v0.4.0 additions are priced by the v0.4.0 spec (tests/v040.test.ts)
      // v0.3.2: Starting Balls ranks 11–49 are a deliberately huge long-term tail like Starting Tier; only its v0.3.1 ranks count here
      t += nd.id === 'hs_balls' ? nd.costs!.slice(0, 10).reduce((a, b) => a + b, 0) : totalNodeCost(nd);
    }
    expect(t).toBeGreaterThan(40_000); expect(t).toBeLessThan(120_000); // everything except the deliberately huge Starting Tier tail (v0.3)
  });
});
