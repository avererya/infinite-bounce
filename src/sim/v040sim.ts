import {
  addCash, autoMergeInterval, autoMergeOnce, ballsFull, buyBall, buyPad, buyUpgrade, cheapestUpgrade, lowestPadSlot, nextBallCost, nextPadCost,
  padsFull, planMerge, upgradePad,
} from '../core/actions';
import { ABILITY_IDS, CONFIG, prestigeThresholdFor, type AbilityId } from '../core/config';
import { abilityStatus, activateAbility, activeEffects } from '../core/abilities';
import { mergePriceWith, priceBall, pricePadUpgrade } from '../core/economy';
import { offlineLimits } from '../core/offline';
import { performPrestige, prestigeEligible, startingLoadout } from '../core/prestige';
import { representativeRate } from '../core/rate';
import { coreIncomeMultiplier, totalSpent } from '../core/skills';
import { freshState, type GameState } from '../core/state';
import { SIM_CLOCK, STRATEGIES, baseIncomeRate, incomeRate, mergeSpendByTier, type Strategy } from './simulator';
import { pickChamber, shouldPrestige, spendCores, type ChamberStrategy, type PrestigePolicyId, type SkillPolicyId, type SpendMode } from './prestigesim';

/**
 * v0.4.0 economy simulation (SIMULATED with the measured hit model; not player data).
 * Adds to the v0.3.3 model: a simulated wall clock (abilities, Merge Madness), Auto Merge (one attempt per interval, at most
 * ⌊1 s / interval⌋ attempts per simulated second, never more), ability usage policies, a ball-price growth override and population
 * statistics. Every policy is an explicit, labelled assumption about a player.
 */

export const T0 = 1_700_000_000_000;

export function setBallGrowth(g: number): void { (CONFIG.balls as { costGrowth: number }).costGrowth = g; }
export const BALL_GROWTHS = [1.25, 1.225, 1.2, 1.175, 1.15];

// ---------- ability usage policies ----------
/**
 * never: abilities never activated. immediate: each ability the moment it is ready (perfect, highly engaged player).
 * together: all unlocked abilities at once, only when every one of them is ready. stack: Overdrive + Critical Frenzy together when both are
 * ready, Gravity Surge whenever ready, Merge Madness only for an expensive merge (planned merge ≥ 3 min of income). occasional: checks
 * every 10 minutes and activates whatever is ready then. engaged: checks every 30 s (an attentive but human player).
 */
export type AbilityPolicy = 'never' | 'immediate' | 'together' | 'stack' | 'mmreserve' | 'occasional' | 'engaged';
export const ABILITY_POLICIES: AbilityPolicy[] = ['never', 'occasional', 'engaged', 'immediate', 'together', 'stack', 'mmreserve'];
export const ABILITY_POLICY_LABEL: Record<AbilityPolicy, string> = {
  never: 'never activated', occasional: 'occasional (checks every 10 min)', engaged: 'engaged (checks every 30 s)', immediate: 'immediately whenever ready',
  together: 'all four together', stack: 'Overdrive + Frenzy stacked, Surge on ready, Madness for expensive merges', mmreserve: 'immediate, but Madness reserved for expensive merges',
};

function expensiveMerge(s: GameState, now: number): boolean {
  const p = planMerge(s, now);
  if (p.kind === 'none') return false;
  const full = mergePriceWith(s, p.tier, 0);
  return full >= 180 * Math.max(1, baseIncomeRate(s));
}

export function useAbilities(s: GameState, policy: AbilityPolicy, t: number): number {
  if (policy === 'never') return 0;
  const now = T0 + t * 1000;
  const ready = (id: AbilityId) => abilityStatus(s, id, now).phase === 'ready';
  const unlocked = ABILITY_IDS.filter((id) => abilityStatus(s, id, now).phase !== 'locked');
  let n = 0;
  const go = (id: AbilityId) => { if (ready(id) && activateAbility(s, id, now).ok) n++; };
  switch (policy) {
    case 'immediate': for (const id of unlocked) go(id); break;
    case 'engaged': if (t % 30 === 0) for (const id of unlocked) go(id); break;
    case 'occasional': if (t % 600 === 0) for (const id of unlocked) go(id); break;
    case 'together': if (unlocked.length && unlocked.every(ready)) for (const id of unlocked) go(id); break;
    case 'stack': case 'mmreserve': {
      if (policy === 'stack') {
        const pair = unlocked.filter((id) => id === 'overdrive' || id === 'criticalFrenzy');
        if (pair.length && pair.every(ready)) for (const id of pair) go(id);
      } else { go('overdrive'); go('criticalFrenzy'); }
      go('gravitySurge');
      if (unlocked.includes('mergeMadness') && ready('mergeMadness') && expensiveMerge(s, now)) go('mergeMadness');
      break;
    }
  }
  return n;
}

// ---------- Auto Merge settings used by the simulator ----------
export interface AutoMergeSim { minBalls: number; maxTier: number; reserveSeconds: number }
/** run the automatic merges a simulated second allows: ⌊1 / interval⌋ attempts (≥ 1 per interval ≥ 1 s, counted with a carry) */
export function autoMergeSecond(s: GameState, cfg: AutoMergeSim, t: number, carry: { acc: number }): number {
  const iv = autoMergeInterval(s);
  if (!Number.isFinite(iv)) return 0;
  s.automation.autoMerge = { enabled: true, minBalls: cfg.minBalls, maxTier: cfg.maxTier, reserve: cfg.reserveSeconds > 0 ? cfg.reserveSeconds * baseIncomeRate(s) : 0 };
  carry.acc += 1;
  let n = 0;
  const now = T0 + t * 1000;
  while (carry.acc >= iv) { carry.acc -= iv; if (autoMergeOnce(s, now)) n++; }
  carry.acc = Math.min(carry.acc, iv); // never bank missed attempts
  return n;
}

/** Balanced buyer that never merges by hand (with Auto Merge the player leaves merging to the automation). */
export function noMergeBuyer(): Strategy {
  type It = 'ball' | 'pad' | 'padUp' | 'upgrade';
  const spent: Record<It, number> = { ball: 0, pad: 0, padUp: 0, upgrade: 0 };
  const info = (s: GameState, it: It): { avail: boolean; cost: number; buy: () => boolean } => {
    switch (it) {
      case 'ball': return { avail: !ballsFull(s), cost: nextBallCost(s), buy: () => buyBall(s) !== null };
      case 'pad': return { avail: !padsFull(s), cost: nextPadCost(s), buy: () => buyPad(s) !== null };
      case 'padUp': { const sl = lowestPadSlot(s); return { avail: true, cost: pricePadUpgrade(s, s.padLevels[sl]), buy: () => upgradePad(s, sl) }; }
      case 'upgrade': { const u = cheapestUpgrade(s); return { avail: !!u, cost: u ? u.cost : Infinity, buy: () => !!u && buyUpgrade(s, u.id, 1) > 0 }; }
    }
  };
  return {
    id: 'auto-buyer', label: 'Balanced buyer, merging left to Auto Merge',
    reset() { for (const k of Object.keys(spent) as It[]) spent[k] = 0; },
    step(s) {
      const items = (Object.keys(spent) as It[]).filter((i) => info(s, i).avail).sort((a, b) => spent[a] - spent[b]);
      if (!items.length) return false;
      const top = info(s, items[0]);
      if (s.cash >= top.cost) { const c = top.cost; if (top.buy()) { spent[items[0]] += c; return true; } return false; }
      if (top.cost - s.cash > baseIncomeRate(s) * 60) for (const it of items.slice(1)) { const x = info(s, it); if (s.cash >= x.cost) { const c = x.cost; if (x.buy()) { spent[it] += c; return true; } } }
      return false;
    },
  };
}

export const BUYERS: Record<string, () => Strategy> = {
  balanced: () => STRATEGIES.find((x) => x.id === 'balanced')!,
  balls: () => STRATEGIES.find((x) => x.id === 'balls')!,
  merge: () => STRATEGIES.find((x) => x.id === 'merge')!,
  pads: () => STRATEGIES.find((x) => x.id === 'pads')!,
  roi: () => STRATEGIES.find((x) => x.id === 'roi')!,
  auto: noMergeBuyer,
};

// ---------- profiles ----------
/** permanent states the single-run experiments start from (explicit assumptions; prices are the shipped ones) */
export interface Profile { id: string; label: string; prestiges: number; ranks: Record<string, number>; cores: number }
export const PROFILES: Profile[] = [
  { id: 'fresh', label: 'Fresh save (no Rebirth: Auto Merge and abilities unavailable)', prestiges: 0, ranks: {}, cores: 0 },
  {
    id: 'early', label: 'Early Rebirths (#5): Auto Merge r3 (15 s), abilities r1, a few cheap ranks', prestiges: 5, cores: 40,
    ranks: { inc_ball: 2, hs_cash: 2, eng_cap: 1, idle_eff: 1, idle_automerge: 3, od_overdrive: 1, od_gravity: 1, od_frenzy: 1, od_madness: 1 },
  },
  {
    id: 'mid', label: 'Intermediate (#40): Auto Merge r6 (2 s), abilities r5', prestiges: 40, cores: 2_000,
    ranks: { inc_ball: 6, inc_pad: 5, inc_critc: 4, inc_critp: 3, inc_global: 3, hs_cash: 6, hs_balls: 8, hs_pads: 3, hs_tier: 3, eng_cap: 3, eng_ball: 4, eng_pad: 3, eng_bounce: 3, eng_merge: 3, idle_eff: 3, idle_automerge: 6, od_overdrive: 5, od_gravity: 5, od_frenzy: 5, od_madness: 5 },
  },
  {
    id: 'late', label: 'Late (#200): Auto Merge r10 (0.1 s), abilities r10, most of the tree', prestiges: 200, cores: 1e6,
    ranks: { inc_ball: 10, inc_pad: 10, inc_critc: 10, inc_critp: 10, inc_global: 10, inc_core: 10, hs_cash: 10, hs_balls: 25, hs_pads: 5, hs_tier: 9, hs_padlvl: 3, hs_free: 5, eng_cap: 5, eng_ball: 10, eng_pad: 10, eng_bounce: 5, eng_merge: 10, eng_upg: 10, idle_eff: 10, idle_dur: 10, idle_mastery: 5, idle_automerge: 10, od_overdrive: 10, od_gravity: 10, od_frenzy: 10, od_madness: 10 },
  },
];

/** a run start for a profile, built exactly like a Rebirth would build it */
export function profileState(p: Profile, chamber = 'box'): GameState {
  const s = freshState(T0);
  s.meta.prestiges = p.prestiges;
  s.meta.skillRanks = { ...p.ranks };
  s.meta.cores = p.cores; s.meta.lifetimeCoresEarned = p.cores * 3;
  s.meta.currentThreshold = prestigeThresholdFor(p.prestiges);
  s.chamber = chamber;
  if (p.prestiges > 0) {
    const lo = startingLoadout(s, chamber);
    s.cash = lo.cash;
    s.balls = Array.from({ length: lo.ballCount }, (_, i) => ({ id: i + 1, tier: lo.ballTier }));
    s.nextBallId = lo.ballCount + 1;
    s.padLevels = new Array(lo.padCount).fill(lo.padLevel);
    for (const k of Object.keys(s.upgrades) as Array<keyof typeof s.upgrades>) s.upgrades[k] = Math.min(CONFIG.upgrades[k].maxLevel, lo.freeUpgradeLevel);
  }
  s.abilityClock = T0;
  return s;
}

// ---------- single run with population statistics ----------
export interface RunOpts { buyer: string; abilities: AbilityPolicy; autoMerge: AutoMergeSim | null; seconds: number; marks?: number[] }
export interface RunStats {
  firstBall?: number; firstMerge?: number; eligible?: number; tier?: Record<number, number>; capacity?: number;
  maxBalls: number; avgBalls: number; above: Record<number, number>;
  at: Record<number, { income: number; earned: number; balls: number; tier: number }>;
  ballSpend: number; mergeSpend: number; padSpend: number; upgradeSpend: number; merges: number; autoMerges: number;
  activations: number; abilitySeconds: number; madnessSaved: number; overdriveBonusEst: number;
  final: { income: number; baseIncome: number; earned: number; balls: number; tier: number };
}

export function simulateRun(s0: GameState, o: RunOpts): RunStats {
  const s = s0;
  const buyer = BUYERS[o.buyer]();
  buyer.reset?.();
  const marks = new Set(o.marks ?? [900, 1800, 3600, 7200]);
  const st: RunStats = { maxBalls: 0, avgBalls: 0, above: { 10: 0, 20: 0, 30: 0, 40: 0 }, at: {}, ballSpend: 0, mergeSpend: 0, padSpend: 0, upgradeSpend: 0, merges: 0, autoMerges: 0, activations: 0, abilitySeconds: 0, madnessSaved: 0, overdriveBonusEst: 0, final: { income: 0, baseIncome: 0, earned: 0, balls: 0, tier: 1 }, tier: {} };
  const carry = { acc: 0 };
  let sumBalls = 0;
  for (let t = 1; t <= o.seconds; t++) {
    SIM_CLOCK.now = T0 + t * 1000;
    const now = SIM_CLOCK.now;
    st.activations += useAbilities(s, o.abilities, t);
    const inc = incomeRate(s), base = baseIncomeRate(s);
    addCash(s, inc);
    const fx = activeEffects(s, now);
    if (fx.incomeMult > 1) st.overdriveBonusEst += inc * (1 - 1 / fx.incomeMult);
    if (fx !== activeEffects(s, undefined)) st.abilitySeconds++;
    s.run.playSeconds++;
    const cash0 = s.cash;
    const before = { b: s.run.ballsBought, p: s.run.padsBought, u: s.run.upgradesBought + s.run.padUpgrades, m: s.run.merges };
    if (o.autoMerge) st.autoMerges += autoMergeSecond(s, o.autoMerge, t, carry);
    for (let g = 0; g < 400 && buyer.step(s); g++) { /* spend */ }
    void cash0; void before; void base;
    const n = s.balls.length;
    sumBalls += n; st.maxBalls = Math.max(st.maxBalls, n);
    for (const k of [10, 20, 30, 40]) if (n > k) st.above[k]++;
    if (st.firstBall === undefined && s.run.ballsBought > 0) st.firstBall = t;
    if (st.firstMerge === undefined && s.run.merges > 0) st.firstMerge = t;
    if (st.eligible === undefined && prestigeEligible(s)) st.eligible = t;
    if (st.capacity === undefined && ballsFull(s)) st.capacity = t;
    for (let k = 4; k <= 12; k++) if (st.tier![k] === undefined && s.run.highestTier >= k) st.tier![k] = t;
    if (marks.has(t)) st.at[t] = { income: baseIncomeRate(s), earned: s.run.cashEarned, balls: n, tier: s.run.highestTier };
  }
  SIM_CLOCK.now = undefined;
  st.avgBalls = sumBalls / o.seconds;
  for (const k of [10, 20, 30, 40]) st.above[k] = st.above[k] / o.seconds;
  st.merges = s.run.merges; st.madnessSaved = s.run.madnessSaved;
  // spending: MATHEMATICAL from the run counters (ball/pad prices depend only on their counters; merges from the per-tier counters minus
  // the measured Merge Madness savings)
  for (let k = 0; k < s.ballsPurchased; k++) st.ballSpend += priceBall({ ...s, ballsPurchased: k });
  st.mergeSpend = Object.values(mergeSpendByTier(s)).reduce((a, b) => a + b, 0) - s.run.madnessSaved;
  st.autoMerges = s.run.autoMerges;
  // spending by category (MATHEMATICAL from counters is not possible for every kind; tracked from the run statistics instead)
  st.final = { income: incomeRate(s, undefined), baseIncome: baseIncomeRate(s), earned: s.run.cashEarned, balls: s.balls.length, tier: s.run.highestTier };
  return st;
}

// ---------- multi-Rebirth campaigns ----------
export interface CampaignOpts {
  abilities: AbilityPolicy; autoMerge: AutoMergeSim | null; buyer?: string; skill?: SkillPolicyId; prestige?: PrestigePolicyId; spend?: SpendMode;
  chamber?: ChamberStrategy; maxPrestiges: number; hours: number; marks?: number[]; noAbilityNodes?: boolean; noAutoMergeNode?: boolean;
  /** clone the state right after these Rebirths (profiles for the single-run experiments) */
  snapshotAt?: number[];
  /** true: once Auto Merge is owned the player stops merging by hand (default false: manual merging continues alongside Auto Merge) */
  leaveMergingToAuto?: boolean;
}
export interface CampaignMark { n: number; hours: number; lifetimeCores: number; available: number; spent: number; runMinutes: number; startIncome: number; abilityRanks: number; amRank: number; tier: number; chamber: string }
export interface CampaignResult { states: Record<number, GameState>; marks: CampaignMark[]; prestiges: number; hours: number; lifetimeCores: number; activations: number; autoMerges: number; madnessSaved: number }

/**
 * Multi-Rebirth campaign (continuous active play, like docs/v033-campaigns-*.md): buyer as given (the player keeps merging by hand and
 * Auto Merge adds its merges on top, unless leaveMergingToAuto), aggressive Core spending on the cheapest available node anywhere (balanced policy),
 * Rebirth as soon as eligible, chamber "best". noAbilityNodes / noAutoMergeNode keep the corresponding nodes unpurchased so that the
 * four feature modes (none / Auto Merge only / abilities only / both) can be compared with otherwise identical spending.
 */
export function simulateCampaign040(o: CampaignOpts): CampaignResult {
  const s = freshState(T0);
  const marks = new Set(o.marks ?? [1, 5, 10, 25, 50, 100, 250, 500]);
  const out: CampaignMark[] = [];
  const states: Record<number, GameState> = {};
  const tracker = { best: 0 };
  const manual = BUYERS[o.buyer ?? 'balanced']();
  const auto = BUYERS.auto();
  manual.reset?.(); auto.reset?.();
  const carry = { acc: 0 };
  let t = 0, runStart = 0, startIncome = incomeRate(s, undefined), activations = 0, autoMerges = 0, madness = 0;
  const total = o.hours * 3600;
  const blocked = new Set<string>([...(o.noAbilityNodes ? ['od_overdrive', 'od_gravity', 'od_frenzy', 'od_madness'] : []), ...(o.noAutoMergeNode ? ['idle_automerge'] : [])]);
  const spend = () => {
    // temporarily hide blocked nodes by pre-filling them at max for the purchase loop, then restore
    const saved: Record<string, number | undefined> = {};
    for (const id of blocked) { saved[id] = s.meta.skillRanks[id]; s.meta.skillRanks[id] = 10; }
    const before = { ...s.meta.nodeSpent };
    spendCores(s, o.skill ?? 'balanced', o.spend ?? 'aggressive');
    for (const id of blocked) { if (saved[id] === undefined) delete s.meta.skillRanks[id]; else s.meta.skillRanks[id] = saved[id]!; s.meta.nodeSpent[id] = before[id] ?? 0; if (!s.meta.nodeSpent[id]) delete s.meta.nodeSpent[id]; }
  };
  while (t < total) {
    t++;
    SIM_CLOCK.now = T0 + t * 1000;
    activations += useAbilities(s, o.abilities, t);
    addCash(s, incomeRate(s));
    s.run.playSeconds++; s.lifetime.playSeconds++;
    const useAuto = !!o.autoMerge && Number.isFinite(autoMergeInterval(s));
    if (useAuto) autoMerges += autoMergeSecond(s, o.autoMerge!, t, carry);
    const buyer = useAuto && o.leaveMergingToAuto ? auto : manual;
    for (let g = 0; g < 400 && buyer.step(s); g++) { /* spend */ }
    if (shouldPrestige(s, o.prestige ?? 'immediate', tracker)) {
      madness += s.run.madnessSaved;
      const r = performPrestige(s, SIM_CLOCK.now, undefined, pickChamber(s, o.chamber ?? 'best'));
      if (!r) continue;
      spend();
      manual.reset?.(); auto.reset?.(); tracker.best = 0; carry.acc = 0;
      const dur = t - runStart; runStart = t;
      startIncome = incomeRate(s, undefined);
      if (marks.has(r.prestigeNumber)) {
        const ar = ['od_overdrive', 'od_gravity', 'od_frenzy', 'od_madness'].reduce((a, id) => a + (s.meta.skillRanks[id] ?? 0), 0);
        out.push({ n: r.prestigeNumber, hours: t / 3600, lifetimeCores: s.meta.lifetimeCoresEarned, available: s.meta.cores, spent: totalSpent(s.meta), runMinutes: dur / 60, startIncome, abilityRanks: ar, amRank: s.meta.skillRanks.idle_automerge ?? 0, tier: r.record.highestTier, chamber: r.record.chamber ?? '' });
      }
      if (o.snapshotAt?.includes(r.prestigeNumber)) states[r.prestigeNumber] = JSON.parse(JSON.stringify(s));
      if (r.prestigeNumber >= o.maxPrestiges) break;
    }
  }
  SIM_CLOCK.now = undefined;
  return { states, marks: out, prestiges: s.meta.prestiges, hours: t / 3600, lifetimeCores: s.meta.lifetimeCoresEarned, activations, autoMerges, madnessSaved: madness };
}

// ---------- casual days ----------
export interface CasualOpts { minutesPerDay: number; sessions: number; abilities: AbilityPolicy; autoMerge: AutoMergeSim | null; days: number; marks: number[] }
export interface CasualMark { day: number; prestiges: number; lifetimeCores: number; spent: number; offlineShare: number; abilityRanks: number; amRank: number }

/**
 * Casual play (as docs/casual-sim.md): sessions per day of active play, the rest offline with the real offline rule (saved EMA rate ×
 * min(away, cap) × efficiency × Idle Mastery). v0.4.0: the EMA is fed the BASELINE income (abilities removed, as the game does), so
 * abilities never leak into offline earnings; Auto Merge only acts during sessions. Rebirth at ×5 of the minimum reward, balanced spending.
 */
export function simulateCasual040(o: CasualOpts): CasualMark[] {
  const s = freshState(T0);
  const manual = BUYERS.balanced(), auto = BUYERS.auto();
  manual.reset?.(); auto.reset?.();
  const tracker = { best: 0 };
  const alpha = 1 - Math.exp(-1 / CONFIG.offline.emaTauSeconds);
  const carry = { acc: 0 };
  const out: CasualMark[] = [];
  let t = 0, offline = 0, total = 0;
  const sessionSec = (o.minutesPerDay * 60) / o.sessions;
  const gap = (24 * 3600 - o.minutesPerDay * 60) / o.sessions;
  for (let day = 1; day <= o.days; day++) {
    for (let k = 0; k < o.sessions; k++) {
      if (day > 1 || k > 0) {
        const lim = offlineLimits(s);
        const cash = representativeRate(s.rate) * Math.min(gap, lim.maxSeconds) * lim.efficiency * lim.idleMastery;
        addCash(s, cash); offline += cash; total += cash; t += gap;
      }
      for (let sec = 0; sec < sessionSec; sec++) {
        t++;
        SIM_CLOCK.now = T0 + t * 1000;
        useAbilities(s, o.abilities, Math.round(t));
        const inc = incomeRate(s), base = baseIncomeRate(s);
        addCash(s, inc); total += inc;
        s.rate = { ema: s.rate.ema * (1 - alpha) + base * alpha, seconds: Math.min(CONFIG.offline.historyCapSeconds, s.rate.seconds + 1) };
        s.run.playSeconds++; s.lifetime.playSeconds++;
        const useAuto = !!o.autoMerge && Number.isFinite(autoMergeInterval(s));
        if (useAuto) autoMergeSecond(s, o.autoMerge!, Math.round(t), carry);
        const buyer = manual;
        void auto;
        for (let g = 0; g < 400 && buyer.step(s); g++) { /* spend */ }
        if (shouldPrestige(s, 'x5', tracker)) {
          const r = performPrestige(s, SIM_CLOCK.now, undefined, pickChamber(s, 'best'));
          if (r) { s.rate = { ema: 0, seconds: 0 }; spendCores(s, 'balanced', 'balanced'); manual.reset?.(); auto.reset?.(); tracker.best = 0; }
        }
      }
    }
    if (o.marks.includes(day)) {
      out.push({ day, prestiges: s.meta.prestiges, lifetimeCores: s.meta.lifetimeCoresEarned, spent: totalSpent(s.meta), offlineShare: total > 0 ? offline / total : 0, abilityRanks: ['od_overdrive', 'od_gravity', 'od_frenzy', 'od_madness'].reduce((a, id) => a + (s.meta.skillRanks[id] ?? 0), 0), amRank: s.meta.skillRanks.idle_automerge ?? 0 });
    }
  }
  SIM_CLOCK.now = undefined;
  return out;
}

export { coreIncomeMultiplier };
