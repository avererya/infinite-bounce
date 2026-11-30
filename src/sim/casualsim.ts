import { addCash } from '../core/actions';
import { CONFIG } from '../core/config';
import { representativeRate } from '../core/rate';
import { offlineLimits } from '../core/offline';
import { performPrestige } from '../core/prestige';
import { SKILL_NODES, type Branch } from '../core/skillconfig';
import { coreIncomeMultiplier, totalNodeCost, totalRanksPurchased, totalSpent } from '../core/skills';
import { freshState } from '../core/state';
import { PURCHASE_STRATEGIES, pickChamber, shouldPrestige, spendCores, type ChamberStrategy, type PrestigePolicyId, type SkillPolicyId, type SpendMode } from './prestigesim';
import { incomeRate } from './simulator';

/**
 * Casual-play economy simulation. SIMULATED, not measured from players.
 * A player opens the game `sessions` times per day for `minutesPerDay` of perfect-reaction active play in total (balanced buyer),
 * and is away for the rest of the day. Away time earns exactly what the real offline rules award: the SAVED representative rate
 * (the game's own bias-corrected EMA of earned cash, tau 60 s, reset by every Rebirth, needs 30 s of history; v0.3.1 uses the real
 * RateState/representativeRate instead of the instantaneous income at the end of the session) × min(away, cap) × efficiency ×
 * Idle Mastery. No offline purchases and no offline Rebirth (Rebirth happens only during active play, as soon as the policy allows).
 * Elapsed-time accounting: session seconds + away seconds of a day always add up to exactly 24 h (checked by a test).
 */
export interface CasualProfile { id: string; label: string; minutesPerDay: number; sessions?: number; skill: SkillPolicyId; prestige: PrestigePolicyId; spend?: SpendMode; chamber?: ChamberStrategy }
export const CASUAL_PROFILES: CasualProfile[] = [
  { id: 'brief', label: 'Brief (5 min/day, one session)', minutesPerDay: 5, skill: 'balanced', prestige: 'x5' },
  { id: 'casual', label: 'Casual (15 min/day, one session)', minutesPerDay: 15, skill: 'balanced', prestige: 'x5' },
  { id: 'regular', label: 'Regular (30 min/day, one session)', minutesPerDay: 30, skill: 'balanced', prestige: 'x5' },
  { id: 'short', label: 'Short sessions (3 × 10 min/day)', minutesPerDay: 30, sessions: 3, skill: 'balanced', prestige: 'x5' },
  { id: 'engaged', label: 'Engaged (60 min/day)', minutesPerDay: 60, skill: 'balanced', prestige: 'x5' },
  { id: 'twice', label: 'Two sessions (2 × 30 min/day)', minutesPerDay: 60, sessions: 2, skill: 'balanced', prestige: 'x5' },
  { id: 'optimizer', label: 'Optimizer (120 min/day)', minutesPerDay: 120, skill: 'balanced', prestige: 'x5' },
];
export const CASUAL_DAY_MARKS = [1, 7, 30, 90, 180, 365];

export interface CasualSnapshot {
  day: number; prestiges: number; lifetimeCores: number; ranks: number; treePct: number;
  spentByBranch: Record<string, number>; chamber: string; tierRank: number; ballsRank: number; avgRunMinutes: number; offlineShare: number; startIncome: number; available: number;
}

export function simulateCasual(p: CasualProfile, days = 180): { profile: CasualProfile; snaps: CasualSnapshot[]; activeSeconds: number; awaySeconds: number } {
  const s = freshState(0);
  const buyer = PURCHASE_STRATEGIES[0];
  buyer.reset?.();
  const tracker = { best: 0 };
  // "tree %" is measured against the tree without the Starting Tier tail (ranks 4–12 are a separate, deliberately huge goal)
  const treeTotal = SKILL_NODES.filter((n) => !n.reserved && n.id !== 'rebirth').reduce((a, n) => a + (n.id === 'hs_tier' ? 1550 : totalNodeCost(n)), 0);
  let offlineCash = 0, totalCash = 0, runActiveSeconds = 0, runCount = 0, runSecondsSum = 0, t = 0;
  const alpha = 1 - Math.exp(-1 / CONFIG.offline.emaTauSeconds);
  let activeTotal = 0, awayTotal = 0;
  const snaps: CasualSnapshot[] = [];
  const doPrestige = (): void => {
    const dur = s.run.playSeconds + 0;
    const r = performPrestige(s, t * 1000, undefined, pickChamber(s, p.chamber ?? 'best'));
    if (!r) return;
    runCount++; runSecondsSum += dur;
    s.rate = { ema: 0, seconds: 0 }; // the real game resets the saved rate on Rebirth
    spendCores(s, p.skill, p.spend ?? 'balanced');
    buyer.reset?.(); tracker.best = 0;
  };
  const k = p.sessions ?? 1;
  const sessionSec = (p.minutesPerDay * 60) / k;
  const gap = (24 * 3600 - p.minutesPerDay * 60) / k;
  for (let day = 1; day <= days; day++) {
    for (let ses = 0; ses < k; ses++) {
      if (day > 1 || ses > 0) {
        // returning player: offline award for the gap before this session (the real rule: cap, efficiency, Idle Mastery)
        const lim = offlineLimits(s);
        const cash = representativeRate(s.rate) * Math.min(gap, lim.maxSeconds) * lim.efficiency * lim.idleMastery;
        addCash(s, cash); offlineCash += cash; totalCash += cash;
        t += gap; awayTotal += gap;
      }
      for (let sec = 0; sec < sessionSec; sec++) {
        const inc = incomeRate(s);
        addCash(s, inc); totalCash += inc;
        s.rate = { ema: s.rate.ema * (1 - alpha) + inc * alpha, seconds: Math.min(CONFIG.offline.historyCapSeconds, s.rate.seconds + 1) };
        t++; runActiveSeconds++; activeTotal++;
        s.run.playSeconds += 1; s.lifetime.playSeconds += 1;
        s.run.peakBalls = Math.max(s.run.peakBalls, s.balls.length);
        for (let g = 0; g < 400 && buyer.step(s); g++) { /* spend */ }
        if (shouldPrestige(s, p.prestige, tracker)) doPrestige();
      }
    }
    if (CASUAL_DAY_MARKS.includes(day)) {
      const by: Record<string, number> = {};
      for (const n of SKILL_NODES) if (!n.reserved && n.id !== 'rebirth') { const b: Branch = n.branch; by[b] = (by[b] ?? 0) + (s.meta.nodeSpent[n.id] ?? 0); }
      snaps.push({
        day, prestiges: s.meta.prestiges, lifetimeCores: s.meta.lifetimeCoresEarned, ranks: totalRanksPurchased(s.meta),
        treePct: Math.min(100, (100 * (totalSpent(s.meta) - Math.max(0, (s.meta.nodeSpent.hs_tier ?? 0) - 1550))) / treeTotal), spentByBranch: by, chamber: s.chamber, tierRank: s.meta.skillRanks.hs_tier ?? 0, ballsRank: s.meta.skillRanks.hs_balls ?? 0,
        avgRunMinutes: runCount ? runSecondsSum / runCount / 60 : 0, offlineShare: totalCash > 0 ? offlineCash / totalCash : 0,
        startIncome: coreIncomeMultiplier(s.meta), available: s.meta.cores,
      });
    }
  }
  void runActiveSeconds;
  return { profile: p, snaps, activeSeconds: activeTotal, awaySeconds: awayTotal };
}
