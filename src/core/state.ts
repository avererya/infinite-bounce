import { CONFIG, PRESTIGE, UPGRADE_IDS, type UpgradeId } from './config';

export interface BallData { id: number; tier: number }

export interface Stats {
  cashEarned: number;
  hits: number;
  crits: number;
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
}

export function newMeta(): Meta {
  return { cores: 0, lifetimeCoresEarned: 0, lifetimeCoresSpent: 0, prestiges: 0, highestCoreReward: 0, fastestPrestigeSeconds: 0, bestRunEarnings: 0, skillRanks: {}, nodeSpent: {}, currentThreshold: PRESTIGE.threshold, history: [] };
}

export interface GameState {
  version: number;
  cash: number;
  balls: BallData[];
  nextBallId: number;
  ballsPurchased: number;
  /** successful merges this run; drives cumulative merge pricing. Reset by Rebirth (lifetime.merges is not). */
  runMergeCount: number;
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
}

export interface Flags {
  /** the first-merge tip was shown and dismissed (or the player merged on their own) */
  mergeTutorialSeen: boolean;
}

export function defaultFlags(): Flags { return { mergeTutorialSeen: false }; }

export function emptyStats(): Stats {
  return {
    cashEarned: 0, hits: 0, crits: 0, ballsBought: 0, padsBought: 0, padUpgrades: 0,
    upgradesBought: 0, merges: 0, playSeconds: 0, highestTier: 1, biggestHit: 0, peakBalls: 0, peakRate: 0,
  };
}

export function defaultSettings(): Settings {
  return { trails: true, floatingText: true, reducedEffects: false, showFps: false };
}

export function newState(now = Date.now()): GameState {
  const upgrades = {} as Record<UpgradeId, number>;
  for (const id of UPGRADE_IDS) upgrades[id] = 0;
  const balls: BallData[] = [];
  for (let i = 0; i < CONFIG.balls.startingBalls; i++) balls.push({ id: i + 1, tier: 1 });
  return {
    version: CONFIG.saveVersion,
    cash: 0,
    balls,
    nextBallId: CONFIG.balls.startingBalls + 1,
    ballsPurchased: 0,
    runMergeCount: 0,
    padLevels: new Array(CONFIG.pads.startingPads).fill(1),
    upgrades,
    lifetime: emptyStats(),
    run: emptyStats(),
    rate: { ema: 0, seconds: 0 },
    lastActive: now,
    lastOfflineClaim: 0,
    settings: defaultSettings(),
    meta: newMeta(),
    flags: defaultFlags(),
  };
}

export function cloneState(s: GameState): GameState {
  return JSON.parse(JSON.stringify(s)) as GameState;
}
