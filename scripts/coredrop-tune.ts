/**
 * Core Drop board search (tuning tool). Random search over VISIBLE geometry and physics constants; every candidate is scored by
 * simulating real drops (uniform release positions, independent seeds) against the target distribution 40/30/20/10.
 * Usage: npx tsx scripts/coredrop-tune.ts <searchSeed> <candidates> <dropsPerCandidate> > out.jsonl
 */
import { BOARD, geometry, simulateDrop, type BoardSpec } from '../src/coredrop/board';
import { mulberry32 } from '../src/physics/rng';

const TARGET = [40, 30, 20, 10];
const BONUS_INDEX = [3, 2, 1, 0, 1, 2, 3];

export function evaluate(spec: BoardSpec, n: number, seedBase = 1000) {
  const g = geometry(spec);
  const counts = new Array(7).fill(0);
  let rec = 0, fb = 0;
  const ts: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = g.releaseMin + (g.releaseMax - g.releaseMin) * ((i + 0.5) / n);
    const o = simulateDrop(x, seedBase + i * 7919, { spec });
    if (o.slot >= 0) counts[o.slot]++; else fb++;
    rec += o.recoveries; ts.push(o.seconds);
  }
  ts.sort((a, b) => a - b);
  const lv = [0, 0, 0, 0];
  counts.forEach((c, i) => (lv[BONUS_INDEX[i]] += (100 * c) / n));
  const err = lv.reduce((a, v, i) => a + (v - TARGET[i]) ** 2, 0);
  const t50 = ts[n >> 1], t95 = ts[Math.floor(n * 0.95)];
  const timePen = Math.max(0, 4 - t50) ** 2 * 20 + Math.max(0, t95 - 8.5) ** 2 * 20;
  const asym = Math.abs(counts[0] - counts[6]) + Math.abs(counts[1] - counts[5]) + Math.abs(counts[2] - counts[4]);
  return { lv, slots: counts.map((c) => (100 * c) / n), err, score: err + timePen + (rec / n) * 600 + (fb / n) * 2000, t50, t95, rec, fb, asym: (100 * asym) / n };
}

if (process.argv[1] && process.argv[1].endsWith('coredrop-tune.ts')) {
  const seed = Number(process.argv[2] ?? 1);
  const count = Number(process.argv[3] ?? 50);
  const n = Number(process.argv[4] ?? 400);
  const r = mulberry32(seed);
  const pick = (a: number, b: number) => a + r() * (b - a);
  const ipick = (a: number, b: number) => Math.floor(pick(a, b + 1));
  for (let k = 0; k < count; k++) {
    const w10 = ipick(24, 32), w7 = ipick(w10 + 2, 44), w4 = ipick(w7 + 2, 58);
    const center = 300 - 2 * (w10 + w7 + w4);
    if (center <= w4) { k--; continue; }
    const rowGap = ipick(30, 38);
    const e = Math.round(pick(0.3, 0.7) * 100) / 100;
    const spec: BoardSpec = {
      ...BOARD, slotWidths: [w10, w7, w4, center, w4, w7, w10], rowGap, dividerTop: BOARD.rowTop + 6 * rowGap + ipick(36, 60),
      pegGap: [36, 38, 40, 42, 44][ipick(0, 4)], restitution: e, pegRestitution: e,
      frictionAir: Math.round(pick(0.006, 0.03) * 1000) / 1000, gravity: ipick(200, 400), wallBumpers: r() < 0.85,
      pegRadius: [3, 3.5, 4][ipick(0, 2)], ballRadius: [6, 6.5, 7][ipick(0, 2)], jitterVx: ipick(10, 40),
    };
    if (spec.dividerTop > spec.height - 30) { k--; continue; }
    const res = evaluate(spec, n);
    console.log(JSON.stringify({ res, spec: { slotWidths: spec.slotWidths, rowGap, dividerTop: spec.dividerTop, pegGap: spec.pegGap, restitution: e, frictionAir: spec.frictionAir, gravity: spec.gravity, wallBumpers: spec.wallBumpers, pegRadius: spec.pegRadius, ballRadius: spec.ballRadius, jitterVx: spec.jitterVx } }));
  }
}
