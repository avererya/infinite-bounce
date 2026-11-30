/**
 * Headless physics benchmark + stability check at increasing ball counts.
 * Measures CPU cost of the physics step (no rendering) and verifies nothing escapes or goes unstable.
 * Usage: npm run bench
 * NOTE: numbers are for THIS machine's CPU, not a phone. They give relative scaling only.
 */
import { measure } from '../src/sim/measure';

const rows = [];
for (const [PADS, n] of [6, 11].flatMap((p) => [20, 35, 50, 75, 100, 150].map((n) => [p, n] as const))) {
  const m = measure(n, PADS, 40, 11, 8);
  rows.push({
    pads: PADS,
    balls: n,
    'physics ms / sim-second': +m.msPerSimSecond.toFixed(2),
    'ms per 60Hz frame': +(m.msPerSimSecond / 60).toFixed(3),
    'hits/s': +m.hitsPerSecond.toFixed(1),
    'mean px/s': Math.round(m.meanSpeed),
    'max px/s': Math.round(m.maxSpeed),
    'recycles/ball/min': +m.recyclesPerBallPerMin.toFixed(2),
    escaped: m.escaped,
    'slow %': +(m.slowFraction * 100).toFixed(1),
  });
}
console.table(rows);
