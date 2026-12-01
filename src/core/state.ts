import { CONFIG, PRESTIGE, UPGRADE_IDS, type UpgradeId } from './config';
import { DEFAULT_CHAMBER } from '../physics/chambers';

export interface BallData { id: number; tier: number }

export interface Stats {
  cashEarned: number;
  /** qualifying PHYSICAL pad collisions (a Double Hit does not add a second one) */
  hits: number;
  crits: number;
  /** collisions whose payout was duplicated by Double Hit (v0.3.2) */
  doubleHits: number;
  ballsBought: number;
  padsBought: number;
  padUpgrades: number;
  upgradesBought: number;
  merges: number;
  playSeconds: number;
  highestTier: number;
  biggestHit: number;
  /** most balls in the chamber at once */
  peakBalls: number;
  /** highest rolling (10 s average) income rate observed, $/s */
  peakRate: number;
}

export interface Settings {
  trails: boolean;
  floatingText: boolean;
  reducedEffects: boolean;
  /** show an FPS/ball counter */
  showFps: boolean;
}

export interface RateState {
  /** raw EMA of cash/sec */
  ema: number;
  /** seconds of income sampled (capped) */
  seconds: number;
}

export interface PrestigeRecord {
  /** 1-based prestige number */
  n: number;
  /** completion time, ms epoch */
  at: number;
  durationSeconds: number;
  runEarnings: number;
  cores: number;
  highestTier: number;
  peakBalls: number;
  peakRate: number;
  /** Rebirth threshold that applied to this run (older records predate the growing schedule: fixed base) */
  threshold: number;
  /** chamber the run was played in (absent in records made before v0.3, which were all Funnel runs) */
  chamber?: string;
  /**
   * Core Drop (absent on Rebirths completed before Core Drop existed: nothing is invented for them). `cores` above is always the
   * FINAL reward actually received; baseCores is the locked reward before the bonus.
   */
  baseCores?: number;
  /** landing bonus as a fraction (0.02 / 0.04 / 0.07 / 0.10) */
  dropBonus?: number;
  bonusCores?: number;
  dropMode?: CoreDropMode;
}

/** how a Core Drop bonus was decided: a physical drop that landed, the Skip option, or the stuck/timeout fallback */
export type CoreDropMode = 'played' | 'skipped' | 'fallback';

/** Lifetime Core Drop statistics (meta.coreDrop). */
export interface CoreDropStats {
  /** physical drops that landed in a slot */
  drops: number;
  skips: number;
  /** physical drops that could not resolve normally and settled at the minimum bonus */
  fallbacks: number;
  /** all bonus Cores received (landed drops + skips + fallbacks) */
  bonusCores: number;
  /** bonus Cores from skips only (so physical-drop statistics can be shown apart) */
  skipBonusCores: number;
  /** landed drops per bonus: [2 %, 4 %, 7 %, 10 %] */
  landings: number[];
  /** largest single bonus in Cores (any mode) */
  highestBonus: number;
  /** sum of the landing percentages of landed drops (for the average landing bonus) */
  sumLandingPct: number;
  /** sum of bonusCores / baseCores of landed drops (average actual bonus after whole-Core rounding) */
  sumEffectivePct: number;
}

export function emptyCoreDropStats(): CoreDropStats {
  return { drops: 0, skips: 0, fallbacks: 0, bonusCores: 0, skipBonusCores: 0, landings: [0, 0, 0, 0], highestBonus: 0, sumLandingPct: 0, sumEffectivePct: 0 };
}

/**
 * A Rebirth that has been confirmed (base reward and next chamber locked) but not yet settled. While it exists the completed machine is
 * frozen: no income (live or offline), purchases, merges, skill purchases or new Rebirths. Persisted so a reload restores it exactly.
 * State machine: awaiting → committed (drop released) → resolved (landed / fallback) → settled (object removed, Cores awarded).
 * Skip goes awaiting → resolved directly.
 */
export interface PendingRebirth {
  /** unique transaction id */
  id: string;
  status: 'awaiting' | 'committed' | 'resolved';
  /** ms epoch */
  lockedAt: number;
  /** the Rebirth number this transaction completes (meta.prestiges + 1 when locked) */
  prestigeNumber: number;
  /** locked base Core reward (all existing Core Rewards modifiers applied) */
  baseCores: number;
  /** chamber of the next run (locked) */
  chamber: string;
  /** completed-run snapshot at lock time */
  runEarnings: number;
  runSeconds: number;
  threshold: number;
  /** committed random seed (drawn at lock time, before the player positions the ball) */
  seed: number;
  /** board geometry version the drop is simulated on */
  board: number;
  /** committed release position (board units), set when the ball is dropped */
  releaseX?: number;
  committedAt?: number;
  /** resolution (status 'resolved') */
  mode?: CoreDropMode;
  /** landing slot 0..6 (−1 = none: skip or fallback) */
  slot?: number;
  bonus?: number;
  bonusCores?: number;
  finalCores?: number;
  /** simulated seconds of the drop (statistics / diagnostics) */
  dropSeconds?: number;
  recoveries?: number;
  resolvedAt?: number;
}

/** Career statistics of one chamber (completed runs only; the active run is added on display). */
export interface ChamberStats {
  runsStarted: number;
  runsCompleted: number;
  playSeconds: number;
  cashEarned: number;
  hits: number;
  highestTier: number;
  peakBalls: number;
  /** seconds; 0 = no completed Rebirth here yet */
  fastestSeconds: number;
  highestCoreReward: number;
}

export function emptyChamberStats(): ChamberStats {
  return { runsStarted: 0, runsCompleted: 0, playSeconds: 0, cashEarned: 0, hits: 0, highestTier: 1, peakBalls: 0, fastestSeconds: 0, highestCoreReward: 0 };
}

/** Permanent (cross-run) progression. Never reset by Rebirth. */
export interface Meta {
  /** unspent Cores */
  cores: number;
  lifetimeCoresEarned: number;
  lifetimeCoresSpent: number;
  prestiges: number;
  highestCoreReward: number;
  /** seconds; 0 = no prestige yet */
  fastestPrestigeSeconds: number;
  bestRunEarnings: number;
  /** purchased ranks per skill-tree node id */
  skillRanks: Record<string, number>;
  /** Cores actually paid per node (historical accounting: never recomputed from current prices) */
  nodeSpent: Record<string, number>;
  /** Rebirth threshold of the CURRENT run, persisted so a rebalance never moves the goalposts mid-run */
  currentThreshold: number;
  /** most recent runs, newest last, bounded by PRESTIGE.historyMax */
  history: PrestigeRecord[];
  /** chambers granted outside the Rebirth-count rule (pre-v0.3 saves keep the Funnel they were playing in) */
  chamberAccess: string[];
  /** per-chamber career statistics (completed runs) */
  chamberStats: Record<string, ChamberStats>;
  /** ball tiers the player has ever obtained (ascending, unique) */
  discovered: number[];
  /** Core Drop lifetime statistics (v0.4 Core Drop) */
  coreDrop: CoreDropStats;
}

export function newMeta(): Meta {
  return { cores: 0, lifetimeCoresEarned: 0, lifetimeCoresSpent: 0, prestiges: 0, highestCoreReward: 0, fastestPrestigeSeconds: 0, bestRunEarnings: 0, skillRanks: {}, nodeSpent: {}, currentThreshold: PRESTIGE.threshold, history: [], chamberAccess: [], chamberStats: {}, discovered: [1], coreDrop: emptyCoreDropStats() };
}

export interface GameState {
  version: number;
  /** chamber of the CURRENT run (fixed until the next Rebirth) */
  chamber: string;
  cash: number;
  balls: BallData[];
  nextBallId: number;
  ballsPurchased: number;
  /**
   * v0.3.3 tier-based merge pricing: successful merges this run per SOURCE tier (index = tier − 1, so [0] = Standard merges).
   * Each entry drives only that tier's merge price. Reset by Rebirth. Totals for statistics live in run.merges / lifetime.merges.
   */
  tierMergeCounts: number[];
  /** level per ACTIVE pad; index = slot index. length = active pad count */
  padLevels: number[];
  upgrades: Record<UpgradeId, number>;
  lifetime: Stats;
  run: Stats;
  rate: RateState;
  /** ms epoch of last activity (updated while playing) */
  lastActive: number;
  /** ms epoch of the last offline claim (informational / dedupe) */
  lastOfflineClaim: number;
  settings: Settings;
  meta: Meta;
  /** one-time UI flags; persist across Rebirths */
  flags: Flags;
  /** confirmed-but-unsettled Rebirth (Core Drop); absent when none (kept out of the JSON entirely) */
  pendingRebirth?: PendingRebirth;
}

export interface Flags {
  /** the first-merge tip was shown and dismissed (or the player merged on their own) */
  mergeTutorialSeen: boolean;
  /** one-time message shown after loading a migrated save (v0.3.2 Bounce Power → Gravity); cleared once shown */
  notice?: string;
}

export function defaultFlags(): Flags { return { mergeTutorialSeen: false }; }

/** one zero counter per mergeable source tier (1 … maxTier − 1) */
export function emptyTierMergeCounts(): number[] { return new Array(CONFIG.tiers.maxTier - 1).fill(0); }

export function emptyStats(): Stats {
  return {
    cashEarned: 0, hits: 0, crits: 0, doubleHits: 0, ballsBought: 0, padsBought: 0, padUpgrades: 0,
    upgradesBought: 0, merges: 0, playSeconds: 0, highestTier: 1, biggestHit: 0, peakBalls: 0, peakRate: 0,
  };
}

export function defaultSettings(): Settings {
  return { trails: true, floatingText: true, reducedEffects: false, showFps: false };
}

export function newState(now = Date.now(), cash = 0): GameState {
  const upgrades = {} as Record<UpgradeId, number>;
  for (const id of UPGRADE_IDS) upgrades[id] = 0;
  const balls: BallData[] = [];
  for (let i = 0; i < CONFIG.balls.startingBalls; i++) balls.push({ id: i + 1, tier: 1 });
  const meta = newMeta();
  meta.chamberStats[DEFAULT_CHAMBER] = { ...emptyChamberStats(), runsStarted: 1 };
  return {
    version: CONFIG.saveVersion,
    chamber: DEFAULT_CHAMBER,
    cash,
    balls,
    nextBallId: CONFIG.balls.startingBalls + 1,
    ballsPurchased: 0,
    tierMergeCounts: emptyTierMergeCounts(),
    padLevels: new Array(CONFIG.pads.startingPads).fill(1),
    upgrades,
    lifetime: emptyStats(),
    run: emptyStats(),
    rate: { ema: 0, seconds: 0 },
    lastActive: now,
    lastOfflineClaim: 0,
    settings: defaultSettings(),
    meta,
    flags: defaultFlags(),
  };
}

export function cloneState(s: GameState): GameState {
  return JSON.parse(JSON.stringify(s)) as GameState;
}

/** the state of a brand-new game (includes the one-time new-game cash grant) */
export function freshState(now = Date.now()): GameState { return newState(now, CONFIG.newGame.startingCash); }
