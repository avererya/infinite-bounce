import { DEFAULT_CHAMBER } from '../physics/chambers';
import { MEASURED, MEASURED_BALL_COUNTS } from '../core/measured';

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
