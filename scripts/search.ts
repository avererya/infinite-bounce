// dev-only random search for economy parameters
import { CONFIG } from '../src/core/config';
import { STRATEGIES, simulate } from '../src/sim/simulator';

type Space = Record<string, [number, number, boolean?]>; // [lo, hi, log]
const space: Space = {
  'balls.costGrowth': [1.22, 1.5],
  'pads.baseCost': [150, 600, true],
  'pads.costGrowth': [3, 6],
  'pads.upgradeBaseCost': [100, 500, true],
  'pads.upgradeGrowth': [5, 13],
  'upgrades.ballValue.costGrowth': [1.5, 2.6],
  'upgrades.ballValue.perLevel': [0.15, 0.4],
  'upgrades.padEfficiency.baseCost': [30, 200, true],
  'upgrades.padEfficiency.costGrowth': [1.5, 2.6],
  'upgrades.padEfficiency.perLevel': [0.15, 0.4],
  'upgrades.bouncePower.baseCost': [60, 400, true],
  'upgrades.bouncePower.costGrowth': [1.5, 2.6],
  'upgrades.critChance.baseCost': [80, 500, true],
  'upgrades.critChance.costGrowth': [1.5, 2.6],
  'upgrades.critMultiplier.baseCost': [100, 600, true],
  'upgrades.critMultiplier.costGrowth': [1.5, 2.6],
};
function set(path: string, v: number) {
  const parts = path.split('.'); let o: any = CONFIG;
  for (const p of parts.slice(0, -1)) o = o[p];
  o[parts[parts.length - 1]] = v;
}
const rnd = (lo: number, hi: number, log?: boolean) => (log ? Math.exp(Math.log(lo) + Math.random() * (Math.log(hi) - Math.log(lo))) : lo + Math.random() * (hi - lo));
const strategies = STRATEGIES.filter((s) => s.id !== 'roi');

function band(x: number | undefined, lo: number, hi: number, cap = 7200): number {
  const v = x ?? cap * 2;
  if (v < lo) return Math.log(lo / v) ** 2;
  if (v > hi) return Math.log(v / hi) ** 2;
  return 0;
}

function evaluate(params: Record<string, number>) {
  for (const [k, v] of Object.entries(params)) set(k, v);
  const res = strategies.map((s) => simulate(s, 120 * 60));
  const B = res.find((r) => r.strategy === 'balanced')!;
  const m = B.milestones;
  let score = 0;
  score += band(m.firstBall, 15, 30) * 3;
  score += band(m.firstPad, 60, 120) * 3;
  score += band(m.firstMerge, 120, 240) * 2;
  score += band(m.tier4, 600, 1200) * 2;
  score += band(m.earned1M, 2100, 3300) * 6;
  score += band(m.firstUpgrade, 5, 15) * 3;
  // no dominance: income at 60m within 4x of balanced for all, and 1M time within [0.4, 2.5]x
  const inc = (r: typeof B) => r.samples.find((x) => x.t === 3600)?.income ?? 1;
  for (const r of res) {
    const ratio = inc(r) / inc(B);
    score += band(ratio, 0.25, 4) * 2;
    const t1 = r.milestones.earned1M ?? 14400;
    score += band(t1 / (B.milestones.earned1M ?? 14400), 0.4, 2.5) * 1;
  }
  // growth should not explode: income at 120m / 60m between 3x and 50x for balanced
  const g = (B.samples.find((x) => x.t === 7200)?.income ?? 1) / inc(B);
  score += band(g, 3, 60) * 2;
  return { score, res };
}

let best = { score: Infinity, params: {} as Record<string, number> };
const trials = Number(process.argv[2] ?? 200);
for (let i = 0; i < trials; i++) {
  const params: Record<string, number> = {};
  const src = i < trials * 0.6 || !Object.keys(best.params).length ? null : best.params;
  for (const [k, [lo, hi, log]] of Object.entries(space)) {
    params[k] = src ? Math.min(hi, Math.max(lo, src[k] * (1 + (Math.random() - 0.5) * 0.3))) : rnd(lo, hi, log);
  }
  const { score } = evaluate(params);
  if (score < best.score) { best = { score, params }; console.log(i, score.toFixed(2)); }
}
console.log(JSON.stringify(best.params, null, 1));
