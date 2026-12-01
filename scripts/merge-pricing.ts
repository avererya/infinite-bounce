/**
 * Cumulative merge pricing analysis with the 4.25x tier scaling (v0.3.1).  npx tsx scripts/merge-pricing.ts
 * Part A is exact arithmetic (merges needed for one ball of tier T, their cumulative price, the ball purchases needed), Part B is the
 * balanced-buyer economy simulator (SIMULATED on the measured hit tables): highest tier, merges done, merge share of spending and
 * how long the next merge takes to afford, for ordinary (3 h) and extended (12 h, 48 h) runs, with and without Starting Tier ranks and Merge Discount.
 * Writes docs/merge-pricing.md.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CONFIG, LEGACY_GLOBAL_MERGE, tierValue } from '../src/core/config';
import { formatDuration, formatMoney, formatNumber } from '../src/core/format';
import { freshState } from '../src/core/state';
import { legacyMergeCost as mergeCost } from '../src/core/economy';
import { PURCHASE_STRATEGIES } from '../src/sim/prestigesim';
import { incomeRate, simulate } from '../src/sim/simulator';

const root = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const md: string[] = [];
const out = (l = '') => { md.push(l); console.log(l); };
const M = LEGACY_GLOBAL_MERGE, B = CONFIG.balls;

out('# Cumulative merge pricing with 4.25× tiers (v0.3.1)\n');
out(`Merge price = ceil(${M.baseCost} × ${M.costGrowth}^(merges this run) × (1 − Merge Discount)), independent of the tier; the counter resets with every Rebirth. Ball price = ceil(${B.baseCost} × ${B.costGrowth}^(balls bought this run)). Nothing in this file changes either formula; it is evidence for a later decision.\n`);

out('## A. Exact arithmetic (MATHEMATICAL, no simulation)\n');
out('One ball of tier T is made of 2^(T−s) balls of the starting tier s (s = 1 + Starting Tier rank) and needs exactly 2^(T−s) − 1 merges, whatever the merge order. Cumulative price of the first M merges of a run = 50 × (1.45^M − 1) / 0.45 (halved at 50 % Merge Discount, the tree maximum). The balls themselves must be bought too (the first of them may come free from Head Start; capacity 50 is not binding because every merge frees a slot).\n');
const log10 = (x: number) => Math.log10(x);
const fmtLog = (l: number) => (l < 15 ? formatMoney(Math.pow(10, l)) : l < 300 ? formatMoney(Math.pow(10, l)) : `10^${l.toExponential(2)}`);
const geo = (a: number, g: number, n: number) => log10(a / (g - 1)) + (n < 40 ? log10(Math.pow(g, n) - 1) : n * log10(g)); // log10 of a(g^n - 1)/(g - 1), overflow-safe
const mergesPrice = (m: number, disc: number) => geo(M.baseCost, M.costGrowth, m) + log10(1 - disc);
const ballsPrice = (n: number) => geo(B.baseCost, B.costGrowth, n);
out('| target tier | value of that ball | Starting Tier rank | merges needed | merge price (no discount) | merge price (−50 %) | balls to buy (starting with 1) | ball purchase price |\n|---|---|---|---|---|---|---|---|');
for (const T of [5, 6, 7, 8, 10, 15, 20, 25]) for (const r of [0, 3, 6, 9, 12]) {
  const s = 1 + r;
  if (T <= s) { out(`| T${T} | ${formatMoney(tierValue(T))} | ${r} | 0 (start tier T${s}) | – | – | – | – |`); continue; }
  const n = Math.pow(2, T - s), m = n - 1;
  out(`| T${T} | ${formatMoney(tierValue(T))} | ${r} | ${n <= 1e15 ? formatNumber(m) : '2^' + (T - s) + '−1'} | ${fmtLog(mergesPrice(m, 0))} | ${fmtLog(mergesPrice(m, 0.5))} | ${n <= 1e15 ? formatNumber(n - 1) : '2^' + (T - s)} | ${fmtLog(ballsPrice(n - 1))} |`);
}
out('');
out('**Important caveat (code fact):** only the STARTING balls begin at the Starting Tier; every ball bought later is tier 1, and only equal tiers merge. So Starting Tier ranks raise the value of at most (1 + Starting Balls ranks) balls and open merges only between those balls (k starting balls can be merged up to tier s + floor(log2 k)); the other balls can reach roughly tier 5–7 by merging, never the starting tier of a high rank.\n');
out('| Starting Tier rank (start tier s) | k = 1 start ball | k = 3 | k = 6 | k = 11 (all Starting Balls ranks) |\n|---|---|---|---|---|');
for (const r of [0, 3, 6, 9, 12]) out(`| ${r} (T${1 + r}) | T${1 + r + Math.floor(Math.log2(1))} | T${1 + r + Math.floor(Math.log2(3))} | T${1 + r + Math.floor(Math.log2(6))} | T${Math.min(25, 1 + r + Math.floor(Math.log2(11)))} |`);
out('');
out('How far one run can pay (merge price only, one ball of the target tier, 50 % Merge Discount) — the largest tier whose merge bill fits in a given run budget:\n');
out('| run budget (cash earned) | highest tier with Starting Tier rank 0 | rank 3 | rank 6 | rank 9 | rank 12 |\n|---|---|---|---|---|---|');
const reach = (budget: number, r: number, discount = 0.5) => {
  let best = 1 + r;
  for (let T = 2 + r; T <= 25; T++) { const n = Math.pow(2, T - 1 - r); if (Math.pow(10, mergesPrice(n - 1, discount)) + Math.pow(10, ballsPrice(n - 1)) <= budget) best = T; else break; }
  return best;
};
for (const b of [5e6, 1e9, 1e12, 1e15, 1e18, 1e21]) out(`| ${formatMoney(b)} | ${[0, 3, 6, 9, 12].map((r) => 'T' + reach(b, r)).join(' | ')} |`);
out('');
out('Interpretation: merge price grows 1.45× per merge but the number of merges needed doubles per tier, so each additional tier multiplies the bill by about 1.45^(2^k). Ball purchases (×1.25 each) are the larger share only for the first few tiers; beyond that the merge counter dominates completely.\n');

out('## B. Simulated runs (balanced buyer, hit tables of each chamber, new-game state + the listed permanent ranks)\n');
out('SIMULATED. "Merge share" = cash spent on merges / cash spent on all purchases; "next merge" = how long the final income needs to pay for the next merge. Chamber The Box (slowest) and The Tower (fastest). No Core passive bonus (fresh save) so the numbers are for the permanent tree only, not for a late-game character with ×100+ passive income.\n');
const buyer = PURCHASE_STRATEGIES[0];
out('| chamber | Starting Tier rank | Merge Discount rank | run length | highest tier | merges done | income at end | next merge costs | next merge affordable in | merge share of spending | time to T8 | time to T10 |\n|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const chamber of ['box', 'tower']) for (const [r, d] of [[0, 0], [0, 10], [3, 0], [3, 10], [6, 10], [12, 10]] as const) for (const hours of [3, 12, 48]) {
  const s = freshState(0);
  s.chamber = chamber; s.meta.prestiges = 60;
  s.meta.skillRanks = { hs_tier: r, eng_merge: d } as never;
  s.balls = [{ id: 1, tier: 1 + r }]; s.nextBallId = 2; s.run.highestTier = 1 + r;
  let mergeSpend = 0, totalSpend = 0;
  const orig = s.cash;
  void orig;
  // track spending by wrapping the run: merge spend = sum of the prices of the merges done; total = earned - cash left
  const res = simulate(buyer, hours * 3600, 1, s);
  const merges = s.run.merges;
  let sum = 0; for (let k = 0; k < merges; k++) sum += mergeCost(k, 1 - Math.min(0.5, d * 0.05));
  mergeSpend = sum; totalSpend = s.run.cashEarned + 10 - s.cash;
  const next = mergeCost(merges, 1 - Math.min(0.5, d * 0.05));
  const inc = incomeRate(s);
  const first = (tier: number) => { if (1 + r >= tier) return 'start tier'; const x = res.samples.find((q) => q.highestTier >= tier); return x ? formatDuration(x.t) : '–'; };
  out(`| ${chamber} | ${r} | ${d} | ${hours} h | T${s.run.highestTier} | ${merges} | ${formatMoney(inc)}/s | ${formatMoney(next)} | ${formatDuration(next / Math.max(1e-9, inc))} | ${(100 * mergeSpend / Math.max(1, totalSpend)).toFixed(0)} % | ${first(8)} | ${first(10)} |`);
}
out('');
writeFileSync(root('../docs/merge-pricing.md'), md.join('\n') + '\n');
