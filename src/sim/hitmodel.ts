import { MEASURED_BALL_COUNTS, MEASURED_HITS_PER_SECOND, MEASURED_SLOT_SHARE } from '../core/measured';

/** Total qualifying pad hits/second for `balls` balls and `pads` active pads (interpolated from physics measurements). */
export function hitsPerSecond(balls: number, pads: number): number {
  if (balls <= 0) return 0;
  const row = MEASURED_HITS_PER_SECOND[Math.max(0, Math.min(MEASURED_HITS_PER_SECOND.length, pads) - 1)];
  const xs = MEASURED_BALL_COUNTS;
  const last = xs.length - 1;
  if (balls >= xs[last]) return (row[last] * balls) / xs[last]; // beyond measured range: linear (optimistic; flagged in docs)
  if (balls <= xs[0]) return row[0] * balls / xs[0];
  let i = 0;
  while (balls > xs[i + 1]) i++;
  const t = (balls - xs[i]) / (xs[i + 1] - xs[i]);
  return row[i] + (row[i + 1] - row[i]) * t;
}

/** Share of hits landing on each active slot. */
export function slotShare(pads: number): number[] {
  const row = MEASURED_SLOT_SHARE[Math.max(0, Math.min(MEASURED_SLOT_SHARE.length, pads) - 1)];
  return row.slice(0, pads);
}
