// dev-only random search for economy parameters against the v0.1.2 pacing targets.
// Usage: npx tsx scripts/search.ts [trials] [seedJSON]
import { CONFIG } from '../src/core/config';
import { STRATEGIES, simulate, type SimResult } from '../src/sim/simulator';

type Space = Record<string, [number, number, boolean?]>; // [lo, hi, log]
const space: Space = {
  'balls.baseCost': [10, 30, true],
  'balls.costGrowth': [1.12, 1.45],
  'merge.baseCost': [50, 500, true],
  'pads.baseCost': [80, 600, true],
  'pads.costGrowth': [2, 10],
  'pads.upgradeBaseCost': [100, 2000, true],
  'pads.upgradeGrowth': [6, 50],
  'upgrades.ballValue.baseCost': [10, 400, true],
  'upgrades.ballValue.costGrowth': [2, 8],
  'upgrades.padEfficiency.baseCost': [30, 800, true],
  'upgrades.padEfficiency.costGrowth': [2, 8],
  'upgrades.bouncePower.baseCost': [30, 800, true],
  'upgrades.bouncePower.costGrowth': [2, 8],
  'upgrades.critChance.baseCost': [30, 800, true],
  'upgrades.critChance.costGrowth': [2, 8],
  'upgrades.critMultiplier.baseCost': [50, 1500, true],
  'upgrades.critMultiplier.costGrowth': [2, 8],
};
const fixed: Record<string, number> = JSON.parse(process.env.FIXED ?? '{}');
function set(path: string, v: number) {
  const parts = path.split('.'); let o: any = CONFIG;
  for (const p of parts.slice(0, -1)) o = o[p];
  o[parts[parts.length - 1]] = v;
}
const rnd = (lo: number, hi: number, log?: boolean) => (log ? Math.exp(Math.log(lo) + Math.random() * (Math.log(hi) - Math.log(lo))) : lo + Math.random() * (hi - lo));
const ids = ['merge', 'balls', 'pads', 'padlevels', 'balanced'];
const strategies = STRATEGIES.filter((s) => ids.includes(s.id));
const MIN = Number(process.env.MIN ?? 240);

function band(x: number | undefined, lo: number, hi: number, cap = MIN * 60): number {
  const v = x ?? cap * 2;
  if (v < lo) return Math.log(lo / v) ** 2;
  if (v > hi) return Math.log(v / hi) ** 2;
  return 0;
}

export function score(res: SimResult[]) {
  const B = res.find((r) => r.strategy === 'balanced')!;
  const m = B.milestones;
  const parts: Record<string, number> = {};
  // v0.1.2 fresh-save targets (Ryan, 2026-11-29 revision)
  parts.ball = band(m.firstBall, 30, 60) * 3;
  parts.pad = band(m.firstPad, 120, 240) * 3;
  parts.merge = band(m.firstMerge, 240, 360) * 2;
  parts.b10 = band(m.balls10, 600, 900) * 2;
  parts.b20 = band(m.balls20, 1500, 2400) * 2;
  parts.t4 = band(m.tier4, 1800, 2700) * 2;
  parts.t5 = band(m.tier5, 3600, 5400) * 2;
  const at = (r: SimResult, min: number) => r.samples.find((x) => x.t === min * 60)!;
  const s25 = at(B, 25);
  parts.e25 = band(s25.earned, 1e4, 5e4) * 3;
  parts.i25 = band(s25.income, 30, 100) * 3;
  parts.tier25 = band(s25.highestTier, 3, 3.5);
  parts.pads25 = band(s25.pads, 4, 6);
  parts.m25 = band(s25.merges, 5, 12);
  parts.pu25 = band(s25.padUpgrades, 5, 15);
  parts.ru25 = band(s25.upgradesBought, 8, 15);
  // mid-game keeps progressing toward a prestige at 90-120 min (gate calibrated afterwards)
  parts.mid = band(at(B, 105).earned / s25.earned, 30, 3000) * 2;
  // growth should keep going but not explode
  parts.growth = band(at(B, MIN).income / at(B, 120).income, 2.5, 20) * 2;
  // no strategy dominates: earnings at 60/120/MIN within 0.33..3x balanced
  let dom = 0;
  for (const r of res) {
    if (r === B) continue;
    for (const t of [60, 120, MIN]) dom += band(at(r, t).earned / at(B, t).earned, 0.33, 3);
  }
  parts.dom = dom * 2;
  // balls-first should be able to hold a big inventory
  const bf = res.find((r) => r.strategy === 'balls')!;
  parts.bigInv = band(at(bf, 60).balls, 20, 50) + band(at(B, 120).balls, 15, 50);
  const total = Object.values(parts).reduce((a, b) => a + b, 0);
  return { total, parts };
}

export function evaluate(params: Record<string, number>) {
  for (const [k, v] of Object.entries({ ...params, ...fixed })) set(k, v);
  const res = strategies.map((s) => simulate(s, MIN * 60));
  return { ...score(res), res };
}

if (process.argv[1]?.endsWith('search.ts')) {
  let best = { score: Infinity, params: JSON.parse(process.argv[3] ?? '{}') as Record<string, number> };
  if (Object.keys(best.params).length) best.score = evaluate(best.params).total;
  const trials = Number(process.argv[2] ?? 200);
  for (let i = 0; i < trials; i++) {
    const params: Record<string, number> = {};
    const explore = i < trials * 0.3 || !Number.isFinite(best.score);
    for (const [k, [lo, hi, log]] of Object.entries(space)) {
      if (k in fixed) continue;
      const cur = best.params[k];
      params[k] = explore || cur === undefined ? rnd(lo, hi, log)
        : Math.random() < 0.4 ? Math.min(hi, Math.max(lo, cur * Math.exp((Math.random() - 0.5) * 0.25))) : cur;
    }
    const r = evaluate(params);
    if (r.total < best.score) { best = { score: r.total, params }; console.error(i, r.total.toFixed(3), JSON.stringify(Object.fromEntries(Object.entries(r.parts).map(([k, v]) => [k, +v.toFixed(2)]))), JSON.stringify(params)); }
  }
  console.log(JSON.stringify(best.params));
}
