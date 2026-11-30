/**
 * Compare physics candidates across ball counts. Usage:
 *   npx tsx scripts/physics-compare.ts '{"padKick":250,"maxSpeed":800}' [pads] [seconds]
 * Prints one row per ball count (or a label argument form: tsx scripts/physics-compare.ts label=<json>).
 */
import { CONFIG } from '../src/core/config';
import { measure } from '../src/sim/measure';

const over = JSON.parse(process.argv[2] ?? '{}');
for (const [k, v] of Object.entries(over)) (CONFIG.physics as Record<string, number>)[k] = v as number;
const pads = Number(process.argv[3] ?? 6);
const seconds = Number(process.argv[4] ?? 40);
console.log(`physics ${JSON.stringify({ padKick: CONFIG.physics.padKick, maxSpeed: CONFIG.physics.maxSpeed, gravity: CONFIG.physics.gravity, ...over })} · ${pads} pads · ${seconds}s each`);
console.log('balls | speed px/s | hits/s | hits/ball/s | bounce px | ceil/ball/min | avg y | stationary | recycles/ball/min | ms/sim-s');
for (const n of [1, 5, 10, 20, 35, 50, 75, 100]) {
  const m = measure(n, pads, seconds, 31 + n);
  console.log([n, m.meanSpeed.toFixed(0), m.hitsPerSecond.toFixed(2), m.hitsPerBallPerSecond.toFixed(3), m.meanBounceHeight.toFixed(0), m.ceilingHitsPerBallPerMin.toFixed(2), m.meanYFraction.toFixed(2), (m.slowFraction * 100).toFixed(1) + '%', m.recyclesPerBallPerMin.toFixed(2), m.msPerSimSecond.toFixed(1)].join(' | '));
}
