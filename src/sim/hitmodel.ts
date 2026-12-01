import { DEFAULT_CHAMBER } from '../physics/chambers';
import { MEASURED, MEASURED_BALL_COUNTS } from '../core/measured';
import { GRAVITY_BALLS, GRAVITY_FACTOR, GRAVITY_MULTS } from '../core/measured-gravity';
import { SURGE_BALLS, SURGE_FACTOR, SURGE_MULTS } from '../core/measured-surge';

function table(chamber: string) { return MEASURED[chamber] ?? MEASURED[DEFAULT_CHAMBER]; }

/** Total qualifying pad hits/second for `balls` balls and `pads` active pads in `chamber` (interpolated from physics measurements). */
export function hitsPerSecond(balls: number, pads: number, chamber: string = DEFAULT_CHAMBER): number {
  if (balls <= 0) return 0;
  const t = table(chamber).hps;
  const row = t[Math.max(0, Math.min(t.length, pads) - 1)];
  const xs = MEASURED_BALL_COUNTS;
  const last = xs.length - 1;
  if (balls >= xs[last]) return (row[last] * balls) / xs[last]; // beyond measured range: linear (optimistic; flagged in docs)
  if (balls <= xs[0]) return row[0] * balls / xs[0];
  let i = 0;
  while (balls > xs[i + 1]) i++;
  const f = (balls - xs[i]) / (xs[i + 1] - xs[i]);
  return row[i] + (row[i + 1] - row[i]) * f;
}

/** Share of hits landing on each active slot. */
export function slotShare(pads: number, chamber: string = DEFAULT_CHAMBER): number[] {
  const t = table(chamber).share;
  const row = t[Math.max(0, Math.min(t.length, pads) - 1)];
  return row.slice(0, pads);
}

/**
 * Measured hit-rate factor of a gravity multiplier g (1 = baseline) for `balls` balls in `chamber` (docs/gravity-bench.md):
 * bilinear interpolation over the measured gravity multipliers and ball counts; clamped to the measured range.
 */
export function gravityFactor(g: number, balls: number, chamber: string = DEFAULT_CHAMBER): number {
  if (!(g > 1)) return 1;
  const t = GRAVITY_FACTOR[chamber] ?? GRAVITY_FACTOR[DEFAULT_CHAMBER];
  const lerpIdx = (xs: number[], x: number): [number, number, number] => {
    if (x <= xs[0]) return [0, 0, 0];
    if (x >= xs[xs.length - 1]) return [xs.length - 1, xs.length - 1, 0];
    let i = 0; while (x > xs[i + 1]) i++;
    return [i, i + 1, (x - xs[i]) / (xs[i + 1] - xs[i])];
  };
  const [g0, g1, fg] = lerpIdx(GRAVITY_MULTS, g);
  const [b0, b1, fb] = lerpIdx(GRAVITY_BALLS, balls);
  const at = (gi: number) => t[gi][b0] + (t[gi][b1] - t[gi][b0]) * fb;
  return at(g0) + (at(g1) - at(g0)) * fg;
}
export const gravityHitFactor = gravityFactor;

/**
 * v0.4.0: measured hit-rate factor of a combined gravity multiplier (regular + permanent + Gravity Surge, up to ×2.70) relative to ×1.00,
 * from docs/surge-bench.md (bilinear over multipliers and ball counts, clamped to the measured range). Used only as a RATIO
 * surgeFactor(with) / surgeFactor(without), so both sides come from the same table.
 */
export function surgeFactor(g: number, balls: number, chamber: string = DEFAULT_CHAMBER): number {
  const t = SURGE_FACTOR[chamber] ?? SURGE_FACTOR[DEFAULT_CHAMBER];
  const lerpIdx = (xs: number[], x: number): [number, number, number] => {
    if (x <= xs[0]) return [0, 0, 0];
    if (x >= xs[xs.length - 1]) return [xs.length - 1, xs.length - 1, 0];
    let i = 0; while (x > xs[i + 1]) i++;
    return [i, i + 1, (x - xs[i]) / (xs[i + 1] - xs[i])];
  };
  const [g0, g1, fg] = lerpIdx(SURGE_MULTS, g);
  const [b0, b1, fb] = lerpIdx(SURGE_BALLS, balls);
  const at = (gi: number) => t[gi][b0] + (t[gi][b1] - t[gi][b0]) * fb;
  return Math.max(0.01, at(g0) + (at(g1) - at(g0)) * fg);
}
