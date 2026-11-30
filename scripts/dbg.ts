import { STRATEGIES, simulate, incomeRate } from '../src/sim/simulator';
import { CONFIG } from '../src/core/config';
import { newState } from '../src/core/state';
const over = JSON.parse(process.argv[3] ?? '{}');
for (const [k, v] of Object.entries(over)) { const parts = k.split('.'); let o: any = CONFIG; for (const p of parts.slice(0, -1)) o = o[p]; o[parts[parts.length - 1]] = v; }
const strat = STRATEGIES.find(s=>s.id===process.argv[2])!;
for (const t of [60,180,300,600,1200,1800]) {
  const s = newState(0);
  simulate(strat, t, 1, s);
  console.log(t, 'cash', s.cash.toFixed(0), 'earned', s.run.cashEarned.toFixed(0), 'balls', s.balls.length, 'pads', s.padLevels.join(','), 'ups', JSON.stringify(s.upgrades), 'inc', incomeRate(s).toFixed(1), 'tiers', s.balls.map(b=>b.tier).join(''));
}
