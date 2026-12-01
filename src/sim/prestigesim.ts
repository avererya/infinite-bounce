import { addCash } from '../core/actions';
import { prestigeThresholdFor } from '../core/config';
import { ballCapacity } from '../core/economy';
import { offlineLimits } from '../core/offline';
import { performPrestige, prestigeEligible, prestigeReward, startingLoadout } from '../core/prestige';
import { SKILL_NODES, type Branch, type SkillNodeDef } from '../core/skillconfig';
import { NODE_BY_ID, buySkill, coreIncomeMultiplier, nodeStatus, rankCost, totalRanksPurchased, totalSpent } from '../core/skills';
import { freshState, type GameState } from '../core/state';
import { coreDropBonus } from '../core/rebirthtx';
import { addAmount } from '../core/numeric';
import { unlockedChambers } from '../core/chamberlogic';
import { hitsPerSecond } from './hitmodel';
import { STRATEGIES, incomeRate, type Strategy } from './simulator';

/**
 * Multi-prestige campaign simulation. Uses the measured physics hit model (src/core/measured.ts) for hit rates
 * and the shared economy rules; everything about how a *player* behaves is an explicit, labelled policy.
 * Player model: continuous perfect-reaction active play (no AFK time), which makes results optimistic.
 */

/**
 * Core spending policies. income/headstart/engineering/idle: prefer that branch (cheapest node first). balanced: cheapest node anywhere.
 * v0.3.2 focus policies: tier = Starting Tier first, balls = Starting Balls first, combined = whichever of the two has the cheaper next
 * rank. A focus policy buys the focus node (and its prerequisites) whenever affordable and buys nothing else while the focus is
 * unaffordable (it saves, but still buys any other node costing ≤ 10 % of the focus price); once the focus is maxed it falls back to balanced. Focus purchases ignore the spend mode's 20 % rule.
 */
export type SkillPolicyId = 'income' | 'headstart' | 'engineering' | 'idle' | 'balanced' | 'tier' | 'balls' | 'combined';
const FOCUS: Partial<Record<SkillPolicyId, string[]>> = { tier: ['hs_tier'], balls: ['hs_balls'], combined: ['hs_tier', 'hs_balls'] };
export type PrestigePolicyId = 'immediate' | 'x2' | 'x5' | 'x10' | 'rate';
/** how Cores are spent: aggressive = everything affordable; balanced = only purchases costing ≤ 20 % of the available Cores; hoard = never */
export type SpendMode = 'aggressive' | 'balanced' | 'hoard';
export const SPEND_MODES: SpendMode[] = ['aggressive', 'balanced', 'hoard'];
/**
 * chamber choice at each Rebirth: box = always The Box; current = never switch after the first Rebirth (stay where the run is);
 * latest = the most recently unlocked chamber; best = the unlocked chamber with the highest measured hit rate for a mid-game machine
 * (35 balls, 7 pads, capped by the chamber capacity) — a transparent heuristic, not an optimum.
 */
export type ChamberStrategy = 'box' | 'funnel' | 'current' | 'latest' | 'best';
export const CHAMBER_STRATEGIES: ChamberStrategy[] = ['box', 'funnel', 'latest', 'best'];
export function pickChamber(s: GameState, strategy: ChamberStrategy): string {
  const open = unlockedChambers(s.meta, s.meta.prestiges + 1);
  const ids = open.map((c) => c.id);
  switch (strategy) {
    case 'box': return 'box';
    case 'funnel': return ids.includes('funnel') ? 'funnel' : 'box';
    case 'current': return s.chamber;
    case 'latest': return open[open.length - 1].id;
    case 'best': return open.reduce((a, b) => (hitsPerSecond(35, Math.min(7, b.capacity), b.id) > hitsPerSecond(35, Math.min(7, a.capacity), a.id) ? b : a)).id;
  }
}

export const SKILL_POLICIES: SkillPolicyId[] = ['income', 'headstart', 'engineering', 'idle', 'balanced'];
export const PRESTIGE_POLICIES: PrestigePolicyId[] = ['immediate', 'x2', 'x5', 'x10', 'rate'];

/** spend all affordable Cores according to the policy (cheapest purchasable node first, preferred branch first) */
export function spendCores(s: GameState, policy: SkillPolicyId, mode: SpendMode = 'aggressive'): number {
  let spent = 0;
  if (mode === 'hoard') return 0;
  const focus = FOCUS[policy];
  if (focus) {
    for (let guard = 0; guard < 2000; guard++) {
      // the focus nodes plus any missing prerequisite on their path (prerequisites need rank 1)
      const want = new Set<string>();
      const need = (id: string) => {
        const nd = NODE_BY_ID[id];
        for (const p of nd.prereqs) if (p !== 'rebirth' && (s.meta.skillRanks[p] ?? 0) < nd.prereqRanks) need(p);
        want.add(id);
      };
      for (const id of focus) if ((s.meta.skillRanks[id] ?? 0) < NODE_BY_ID[id].maxRank) need(id);
      if (want.size === 0) break; // focus maxed: fall through to balanced spending below
      const open = [...want].map((id) => NODE_BY_ID[id]).filter((n) => nodeStatus(s.meta, n) === 'available' || nodeStatus(s.meta, n) === 'unaffordable');
      if (open.length === 0) return spent;
      const price = (n: SkillNodeDef) => rankCost(n, s.meta.skillRanks[n.id] ?? 0);
      const pick = open.reduce((a, b) => (price(b) < price(a) ? b : a));
      const r = buySkill(s, pick.id);
      if (r.ok) { spent += r.cost; continue; }
      // the cheapest focus rank is unaffordable: save for it, but still buy any other node that costs at most 10 % of that price
      const cheap = SKILL_NODES.filter((n) => nodeStatus(s.meta, n) === 'available' && !want.has(n.id) && price(n) <= 0.1 * price(pick));
      if (cheap.length === 0) return spent;
      const c = cheap.reduce((a, b) => (price(b) < price(a) ? b : a));
      const rr = buySkill(s, c.id);
      if (!rr.ok) return spent;
      spent += rr.cost;
    }
    policy = 'balanced';
  }
  const preferred: Branch[] = policy === 'balanced' || FOCUS[policy] ? [] : [policy as Branch];
  for (let guard = 0; guard < 2000; guard++) {
    const avail = SKILL_NODES.filter((n) => nodeStatus(s.meta, n) === 'available');
    if (avail.length === 0) break;
    let pool = preferred.length ? avail.filter((n) => preferred.includes(n.branch)) : avail;
    if (pool.length === 0) {
      // preferred branch finished or unaffordable: only fall back when it is fully maxed (otherwise keep saving)
      const branchOpen = SKILL_NODES.some((n) => preferred.includes(n.branch) && !n.reserved && nodeStatus(s.meta, n) !== 'maxed');
      if (branchOpen) break;
      pool = avail;
    }
    const pick = pool.reduce((a, b) => (rankCost(b, s.meta.skillRanks[b.id] ?? 0) < rankCost(a, s.meta.skillRanks[a.id] ?? 0) ? b : a));
    if (mode === 'balanced' && rankCost(pick, s.meta.skillRanks[pick.id] ?? 0) > 0.2 * s.meta.cores) break;
    const r = buySkill(s, pick.id);
    if (!r.ok) break;
    spent += r.cost;
  }
  return spent;
}

export interface RunLog {
  n: number;
  durationSeconds: number;
  runEarnings: number;
  cores: number;
  coresPerMinute: number;
  incomeAtEnd: number;
  /** income ($/s) of the freshly started run at t=0 — "starting machine strength" */
  startIncome: number;
  lifetimeBonus: number;
  ranks: number;
  lifetimeCores: number;
  available: number;
  highestTier: number;
  offlinePotential: number;
  /** Cores spent on the tree after this Rebirth's purchases */
  spent: number;
  threshold: number;
  chamber: string;
  /** permanent ranks after this Rebirth's purchases (v0.3.2) */
  tierRank: number;
  ballsRank: number;
  activeSeconds: number;
}

export interface Snapshot {
  label: string;
  atSeconds: number;
  prestiges: number;
  lifetimeCores: number;
  unspentCores: number;
  ranks: number;
  incomeMult: number;
  income: number;
  startIncome: number;
  offlinePotentialMax: number;
  lastRun?: RunLog;
}

export interface Campaign {
  purchase: string; skill: SkillPolicyId; prestige: PrestigePolicyId; chamber: ChamberStrategy;
  runs: RunLog[];
  snapshots: Snapshot[];
  totalCores: number;
  finalIncome: number;
  state: GameState;
}

export const PRESTIGE_MARKS = [1, 5, 10, 25, 50, 100, 200, 500, 1000];
const HOUR_MARKS = [1, 5, 10, 24];

function offlinePotential(s: GameState): number {
  const lim = offlineLimits(s);
  return incomeRate(s) * lim.maxSeconds * lim.efficiency * lim.idleMastery;
}

/**
 * Decide whether to Rebirth now.
 *  immediate: as soon as eligible.  x2 / x5: once the reward is ≥ 2× / 5× the minimum reward (what the threshold itself pays).
 *  rate: once Cores-per-minute for this run has fallen 8 % below its best value (measured every 10 s after eligibility).
 */
export function shouldPrestige(s: GameState, policy: PrestigePolicyId, tracker: { best: number }): boolean {
  if (!prestigeEligible(s)) return false;
  const reward = prestigeReward(s);
  const minReward = Math.max(1, prestigeReward(s, s.meta.currentThreshold));
  switch (policy) {
    case 'immediate': return true;
    case 'x2': return reward >= 2 * minReward;
    case 'x5': return reward >= 5 * minReward;
    case 'x10': return reward >= 10 * minReward;
    case 'rate': {
      if (s.run.playSeconds % 10 !== 0) return false;
      const rate = reward / (s.run.playSeconds / 60);
      tracker.best = Math.max(tracker.best, rate);
      return rate < tracker.best * 0.92;
    }
  }
}

export function simulateCampaign(opts: {
  purchase: Strategy; skill: SkillPolicyId; prestige: PrestigePolicyId; hours?: number; maxPrestiges?: number; spend?: SpendMode; chamber?: ChamberStrategy;
  /**
   * Core Drop model (economy analysis): returns the landing bonus fraction for each Rebirth (e.g. always 0.02 = skip, a draw from a
   * distribution, …). The bonus is ceil(base × fraction) whole Cores, added to the same Rebirth's reward. `dropSeconds` of frozen
   * machine time are added per Rebirth (Core Drop earns nothing). Omitted = no Core Drop (the pre-Core-Drop economy).
   */
  coreDrop?: { bonus: () => number; dropSeconds?: number };
}): Campaign {
  const total = (opts.hours ?? 24) * 3600;
  const s = freshState(0);
  const runs: RunLog[] = [];
  const snapshots: Snapshot[] = [];
  const tracker = { best: 0 };
  opts.purchase.reset?.();
  let startIncome = incomeRate(s);
  const hourMarks = new Set(HOUR_MARKS.map((h) => h * 3600));
  let t = 0;
  while (t < total) {
    addCash(s, incomeRate(s));
    t += 1;
    s.run.playSeconds += 1; s.lifetime.playSeconds += 1;
    s.run.peakBalls = Math.max(s.run.peakBalls, s.balls.length);
    for (let g = 0; g < 400 && opts.purchase.step(s); g++) { /* spend */ }
    if (hourMarks.has(t)) {
      snapshots.push(snapshot(s, `${t / 3600} h cumulative`, t, startIncome, runs[runs.length - 1]));
    }
    if (shouldPrestige(s, opts.prestige, tracker)) {
      const endIncome = incomeRate(s);
      const duration = s.run.playSeconds;
      const ranChamber = s.chamber;
      const r = performPrestige(s, t * 1000, undefined, pickChamber(s, opts.chamber ?? 'box'));
      if (!r) continue;
      if (opts.coreDrop) {
        const extra = coreDropBonus(r.cores, opts.coreDrop.bonus());
        s.meta.cores = addAmount(s.meta.cores, extra);
        s.meta.lifetimeCoresEarned = addAmount(s.meta.lifetimeCoresEarned, extra);
        r.cores += extra;
        t += opts.coreDrop.dropSeconds ?? 0;
      }
      spendCores(s, opts.skill, opts.spend ?? 'aggressive');
      const log: RunLog = {
        n: r.prestigeNumber, durationSeconds: duration, runEarnings: r.runEarnings, cores: r.cores,
        coresPerMinute: r.cores / (duration / 60), incomeAtEnd: endIncome, startIncome,
        lifetimeBonus: coreIncomeMultiplier(s.meta), ranks: totalRanksPurchased(s.meta),
        lifetimeCores: s.meta.lifetimeCoresEarned, available: s.meta.cores, highestTier: r.record.highestTier, offlinePotential: offlinePotential(s), spent: totalSpent(s.meta), threshold: r.record.threshold, chamber: ranChamber,
        tierRank: s.meta.skillRanks.hs_tier ?? 0, ballsRank: s.meta.skillRanks.hs_balls ?? 0, activeSeconds: t,
      };
      runs.push(log);
      opts.purchase.reset?.();
      tracker.best = 0;
      startIncome = incomeRate(s);
      if (PRESTIGE_MARKS.includes(r.prestigeNumber)) snapshots.push(snapshot(s, `prestige #${r.prestigeNumber}`, t, startIncome, log));
      if (opts.maxPrestiges && runs.length >= opts.maxPrestiges) break;
    }
  }
  return { purchase: opts.purchase.id, skill: opts.skill, prestige: opts.prestige, chamber: opts.chamber ?? 'box', runs, snapshots, totalCores: s.meta.lifetimeCoresEarned, finalIncome: incomeRate(s), state: s };
}

function snapshot(s: GameState, label: string, at: number, startIncome: number, lastRun?: RunLog): Snapshot {
  return {
    label, atSeconds: at, prestiges: s.meta.prestiges, lifetimeCores: s.meta.lifetimeCoresEarned, unspentCores: s.meta.cores,
    ranks: totalRanksPurchased(s.meta), incomeMult: coreIncomeMultiplier(s.meta), income: incomeRate(s), startIncome,
    offlinePotentialMax: offlinePotential(s), lastRun,
  };
}

/** time (s) for a single run to reach the prestige threshold under a given permanent-progression state */
export function timeToThreshold(purchase: Strategy, ranks: Record<string, number>, lifetimeCores = 0, limit = 6 * 3600): { seconds: number; loadout: ReturnType<typeof startingLoadout> } {
  const s = freshState(0);
  s.meta.prestiges = 1;
  s.meta.currentThreshold = prestigeThresholdFor(1);
  s.meta.skillRanks = { ...ranks };
  s.meta.lifetimeCoresEarned = lifetimeCores;
  // build the starting machine exactly like a Rebirth would
  const lo = startingLoadout(s);
  s.cash = lo.cash;
  s.balls = Array.from({ length: lo.ballCount }, (_, i) => ({ id: i + 1, tier: lo.ballTier }));
  s.nextBallId = lo.ballCount + 1;
  s.padLevels = new Array(lo.padCount).fill(lo.padLevel);
  for (const k of Object.keys(s.upgrades) as Array<keyof typeof s.upgrades>) s.upgrades[k] = lo.freeUpgradeLevel;
  purchase.reset?.();
  let t = 0;
  while (t < limit && s.run.cashEarned < s.meta.currentThreshold) {
    addCash(s, incomeRate(s));
    t++;
    for (let g = 0; g < 400 && purchase.step(s); g++) { /* spend */ }
  }
  return { seconds: t, loadout: lo };
}

export const PURCHASE_STRATEGIES = ['balanced', 'merge', 'balls', 'pads', 'padlevels'].map((id) => STRATEGIES.find((x) => x.id === id)!);
export { ballCapacity };
