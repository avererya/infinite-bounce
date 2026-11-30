/** Candidate comparison with the slope-scaled minimum rebound (v0.3.1). npx tsx scripts/rebound-select.ts [--seeds 3] */
import { CHAMBERS } from '../src/physics/chambers';
import { measure } from '../src/sim/measure';
const seeds = Number(process.argv[process.argv.indexOf('--seeds') + 1] || 3);
const fr = [0, 0.05, 0.08, 0.10, 0.12, 0.15, 0.20];
const groups: Record<string, Array<[number, number | 'all']>> = { sparse: [[1, 1], [2, 1], [3, 2], [5, 3]], mid: [[10, 3], [20, 5]], large: [[50, 'all'], [100, 'all']] };
const base: Record<string, number> = {};
for (const f of fr) {
  const cells: string[] = [];
  for (const [g, cfgs] of Object.entries(groups)) {
    let rel = 0, rec = 0, slow = 0, dead = 0, esc = 0, n = 0, pile = 0, ceil = 0, zero = 0, runs = 0;
    for (const c of CHAMBERS) for (const [b, p] of cfgs) {
      let h = 0;
      for (let s = 0; s < seeds; s++) {
        const m = measure(b, p === 'all' ? c.capacity : Math.min(p, c.capacity), 40, 700 + s * 29 + b, 8, { chamber: c.id, tuning: { minReboundFraction: f, lateral: f > 0 } });
        h += m.hitsPerSecond; rec += m.recyclesPerBallPerMin; slow += m.slowFraction; dead += m.deadFloorFraction; esc += m.escaped; pile += m.pileupFraction; ceil += m.ceilingHitsPerBallPerMin; n++; runs++; if (m.hitsPerSecond === 0) zero++;
      }
      const k = `${f === 0 ? 0 : 1}|${c.id}|${g}|${b}`; void k;
      base[`${g}|${c.id}|${b}|${f}`] = h;
    }
    let r2 = 0, cnt = 0;
    for (const c of CHAMBERS) for (const [b] of cfgs) { const o = base[`${g}|${c.id}|${b}|0`]; if (o > 0.05 * seeds) { r2 += base[`${g}|${c.id}|${b}|${f}`] / o; cnt++; } }
    cells.push(`${g}: hits ×${(r2 / cnt).toFixed(3)} rec ${(rec / n).toFixed(2)} slow ${(100 * slow / n).toFixed(2)}% dead ${(100 * dead / n).toFixed(2)}% pile ${(100 * pile / n).toFixed(1)}% ceil ${(ceil / n).toFixed(2)} esc ${esc} zero-runs ${zero}/${runs}`); void rel;
  }
  console.log(`f=${f}`.padEnd(8), cells.join('  ||  '));
}
