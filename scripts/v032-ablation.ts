/**
 * v0.3.2 ablation of the three early-game changes (SIMULATED, fresh save, The Box, perfect-reaction buyers).
 * npx tsx scripts/v032-ablation.ts  → docs/v032-ablation.md
 * Variants switch the new mechanics off by editing the config at runtime (merge price $50 / Gravity and Double Hit unavailable).
 * "none" is NOT identical to v0.3.1: v0.3.1's simulated buyers also spent on Bounce Power (a useless sink), so "none" is slightly
 * faster than the real v0.3.1; the real v0.3.1 figures (merge 4m37s, Rebirth 44 min for the balanced buyer) were measured on the v0.3.1 code.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CONFIG, PRESTIGE } from '../src/core/config';
import { formatDuration, formatNumber } from '../src/core/format';
import { STRATEGIES, simulate } from '../src/sim/simulator';

const cfg = CONFIG as unknown as { merge: { baseCost: number }; upgrades: { gravity: { maxLevel: number }; doubleHit: { maxLevel: number } } };
const variants: Array<{ id: string; label: string; merge: number; gravity: boolean; dh: boolean }> = [
  { id: 'none', label: 'none ($50 merge, no Gravity, no Double Hit) ≈ v0.3.1', merge: 50, gravity: false, dh: false },
  { id: 'merge', label: '+ $25 first merge', merge: 25, gravity: false, dh: false },
  { id: 'gravity', label: '+ Gravity only', merge: 50, gravity: true, dh: false },
  { id: 'dh', label: '+ Double Hit only', merge: 50, gravity: false, dh: true },
  { id: 'all', label: 'all three (v0.3.2)', merge: 25, gravity: true, dh: true },
];
const out: string[] = ['# v0.3.2 early-game ablation (SIMULATED)\n', 'Fresh save, The Box, first Rebirth at $5M earned (threshold unchanged). Strategy buyers as in the fresh-save report. Gravity uses the measured hit-rate factors; Double Hit the exact +p expectation.\n'];
const ids = ['balanced', 'pads', 'padlevels', 'balls', 'merge'];
out.push('| variant | ' + ids.map((i) => `${i}: first merge / first Rebirth / earned @60 min`).join(' | ') + ' |\n|---|' + ids.map(() => '---').join('|') + '|');
for (const v of variants) {
  cfg.merge.baseCost = v.merge; cfg.upgrades.gravity.maxLevel = v.gravity ? 10 : 0; cfg.upgrades.doubleHit.maxLevel = v.dh ? 50 : 0;
  const cells = ids.map((id) => {
    const r = simulate(STRATEGIES.find((s) => s.id === id)!, 3 * 3600);
    const reb = r.samples.find((q) => q.earned >= PRESTIGE.threshold)?.t;
    const at60 = r.samples.find((q) => q.t === 3600)!;
    return `${r.milestones.firstMerge ? formatDuration(r.milestones.firstMerge) : '—'} / ${reb ? formatDuration(reb) : '> 3 h'} / $${formatNumber(at60.earned)}`;
  });
  out.push(`| ${v.label} | ${cells.join(' | ')} |`);
}
writeFileSync(fileURLToPath(new URL('../docs/v032-ablation.md', import.meta.url)), out.join('\n') + '\n');
console.log(out.join('\n'));
