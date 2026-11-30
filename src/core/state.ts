import { CONFIG, UPGRADE_IDS, type UpgradeId } from './config';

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

export interface GameState {
  version: number;
  cash: number;
  balls: BallData[];
  nextBallId: number;
  ballsPurchased: number;
  /** successful merges this run; drives cumulative merge pricing. Resets on prestige (lifetime.merges does not). */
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
}

export function emptyStats(): Stats {
  return {
    cashEarned: 0, hits: 0, crits: 0, ballsBought: 0, padsBought: 0, padUpgrades: 0,
    upgradesBought: 0, merges: 0, playSeconds: 0, highestTier: 1, biggestHit: 0,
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
  };
}

export function cloneState(s: GameState): GameState {
  return JSON.parse(JSON.stringify(s)) as GameState;
}
