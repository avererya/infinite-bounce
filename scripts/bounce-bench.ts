/**
 * Bounce Power benchmark (headless physics, tier-1 balls at pad level 1, every other income multiplier held constant).
 * Usage: npx tsx scripts/bounce-bench.ts [seconds=30] [seeds=2]   -> docs/bounce-power.md
 * "income/s" below is hits/s × $1 (tier-1, level-1 pad, no multipliers), i.e. relative income at constant multipliers.
 */
import { writeFileSync } from 'node:fs';
import { CONFIG } from '../src/core/config';
import { PAD_SLOTS } from '../src/physics/geometry';
import { measure } from '../src/sim/measure';

/** the removed v0.2–v0.3.1 Bounce Power upgrade (historical benchmark; v0.3.2 replaced it with Gravity) */
const BP = { perLevel: 0.05 };
const bouncePowerMult = (r: number) => Math.min(CONFIG.physics.maxBouncePower, 1 + BP.perLevel * r);
const seconds = Number(process.argv[2] ?? 30), seeds = Number(process.argv[3] ?? 2);
const ranks = [0, 1, 5, 10, 20];
const padSets = [1, 3, 5, 11];
const ballSets = [1, 5, 10, 20, 50, 100];
const out: string[] = [];
const log = (l = '') => { out.push(l); console.log(l); };
log('# Bounce Power benchmark (measured, headless physics)\n');
log(`Rank r gives bounce multiplier ${'`'}min(${CONFIG.physics.maxBouncePower}, 1 + ${BP.perLevel}·r)${'`'} on the pad kick. ${seconds} s per run after warm-up, ${seeds} seeds averaged. Tier-1 balls, pad level 1, nothing else changes, so hits/s is directly the income at constant multipliers. Side share = share of hits on slots on vertical walls.\n`);
const isWall = (slot: number) => PAD_SLOTS[slot].edge === 1 || PAD_SLOTS[slot].edge === 5;
for (const pads of padSets) {
  log(`## ${pads} active pad${pads === 1 ? '' : 's'}\n`);
  log('| balls | rank | multiplier | hits/s | vs rank 0 | hits/ball/s | bounce px | mean px/s | ceiling/ball/min | wall-pad share | stationary | recycles/ball/min |\n|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const balls of ballSets) {
    let base = 0;
    for (const r of ranks) {
      const mult = bouncePowerMult(r);
      const acc = { h: 0, hb: 0, bh: 0, sp: 0, ce: 0, wall: 0, sl: 0, rc: 0 };
      for (let k = 0; k < seeds; k++) {
        const m = measure(balls, pads, seconds, 100 + k * 7 + balls, 8, { bouncePower: mult });
        acc.h += m.hitsPerSecond; acc.hb += m.hitsPerBallPerSecond; acc.bh += m.meanBounceHeight; acc.sp += m.meanSpeed; acc.ce += m.ceilingHitsPerBallPerMin;
        acc.wall += m.slotShare.reduce((a, v, i) => a + (isWall(i) ? v : 0), 0); acc.sl += m.slowFraction; acc.rc += m.recyclesPerBallPerMin;
      }
      const a = Object.fromEntries(Object.entries(acc).map(([k, v]) => [k, v / seeds])) as typeof acc;
      if (r === 0) base = a.h;
      log(`| ${balls} | ${r} | ×${mult.toFixed(2)} | ${a.h.toFixed(2)} | ${base ? (a.h / base).toFixed(2) + '×' : '-'} | ${a.hb.toFixed(3)} | ${a.bh.toFixed(0)} | ${a.sp.toFixed(0)} | ${a.ce.toFixed(2)} | ${(a.wall * 100).toFixed(0)}% | ${(a.sl * 100).toFixed(1)}% | ${a.rc.toFixed(2)} |`);
    }
  }
  log('');
}
writeFileSync('docs/bounce-power.md', out.join('\n') + '\n');
