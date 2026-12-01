/**
 * Central, data-driven configuration. All gameplay, economy and physics
 * balance values live here (or in src/core/measured.ts, which is generated
 * from headless physics measurements). Nothing else should hardcode balance.
 */

/** surface mark drawn on a ball's sprite (so tiers differ by more than colour) */
export type TierPattern =
  | 'plain' | 'band' | 'cross' | 'facet' | 'stripes' | 'dots' | 'swirl' | 'bolt' | 'eye' | 'star' | 'halo' | 'split';

export interface TierDef {
  name: string;
  /** base cash per hit: baseValue × valueRatio^(tier − 1) */
  value: number;
  color: string;
  glow: string;
  trail: string;
  /** glow radius multiplier */
  glowSize: number;
  pattern: TierPattern;
  /** concentric energy rings around the ball (advanced tiers) */
  rings: number;
  /** small orbiting sparks drawn on the outer ring */
  sparks: number;
}

type TierRow = Omit<TierDef, 'value' | 'trail'> & { trail?: string };
const T = (name: string, color: string, glow: string, glowSize: number, pattern: TierPattern, rings = 0, sparks = 0, trail?: string): TierRow =>
  ({ name, color, glow, glowSize, pattern, rings, sparks, trail });

/**
 * Data-driven tier table. Adding a tier = adding a row here and raising CONFIG.tiers.maxTier; tiers beyond the table are
 * generated procedurally (see tierDef). Names of tiers 1–8 are unchanged from v0.2; tiers 9–25 are new in v0.3.
 */
export const TIER_TABLE: TierRow[] = [
  T('Standard', '#dfe6ee', '#9fb4cc', 1.4, 'plain', 0, 0, '#b8c7d9'),
  T('Copper', '#ff9b5e', '#ff6a1f', 1.7, 'band', 0, 0, '#ff8a4a'),
  T('Gold', '#ffd84a', '#ffb300', 2.0, 'cross', 0, 0, '#ffd24a'),
  T('Emerald', '#3dff9b', '#00d46a', 2.3, 'facet', 0, 0, '#2dffa0'),
  T('Sapphire', '#4aa8ff', '#1569ff', 2.6, 'stripes', 0, 0, '#4aa8ff'),
  T('Amethyst', '#c277ff', '#9a2dff', 2.9, 'dots', 0, 0, '#c277ff'),
  T('Ruby', '#ff4466', '#ff0a3c', 3.2, 'split', 0, 0, '#ff4466'),
  T('Plasma', '#ffffff', '#00f0ff', 3.8, 'swirl', 1, 0, '#7af8ff'),
  T('Diamond', '#d6f6ff', '#6fe0ff', 3.8, 'facet', 1, 0),
  T('Obsidian', '#3a3158', '#9d5cff', 3.7, 'split', 1, 0),
  T('Titanium', '#d3dae4', '#7f95b0', 3.7, 'stripes', 1, 0),
  T('Inferno', '#ff8a3a', '#ff3b00', 4.0, 'swirl', 1, 2),
  T('Frost', '#cdeeff', '#59b8ff', 4.0, 'star', 1, 2),
  T('Toxic', '#c2ff4a', '#58c400', 4.0, 'dots', 1, 2),
  T('Electric', '#fff35c', '#2de2ff', 4.1, 'bolt', 1, 3),
  T('Solar', '#ffe27a', '#ff8a00', 4.2, 'halo', 2, 3),
  T('Lunar', '#eef0ff', '#8f9bff', 4.2, 'band', 2, 3),
  T('Nebula', '#e58cff', '#6a3dff', 4.3, 'swirl', 2, 4),
  T('Quantum', '#8dffe6', '#ff3df2', 4.3, 'dots', 2, 4),
  T('Cosmic', '#a8b4ff', '#2b1bff', 4.4, 'star', 2, 5),
  T('Antimatter', '#ff6fb0', '#00fff0', 4.5, 'split', 3, 5),
  T('Singularity', '#2a1850', '#ffffff', 4.6, 'eye', 3, 5),
  T('Celestial', '#fff6c9', '#ffd95e', 4.7, 'halo', 3, 6),
  T('Eternal', '#ffffff', '#ffb0ff', 4.8, 'star', 3, 6),
  T('Infinity', '#ffffff', '#3dffd0', 5.0, 'eye', 3, 8),
];

/** one stage of the tier-based merge price curve (see CONFIG.merge) */
export interface MergeStage {
  /** first SOURCE tier this stage applies to */
  fromTier: number;
  /** basePrice(t + 1) / basePrice(t) for source tiers t in this stage */
  baseGrowth: number;
  /** price multiplier per successful merge of that source tier in the current run */
  countGrowth: number;
}

export const CONFIG = {
  /** a brand-new save begins with this much cash (v0.3: a lone ball in The Box earns ≈ 0.1 $/s, so without it the first extra ball takes minutes) */
  newGame: { startingCash: 10 },
  /** app version (keep in sync with package.json and public/sw.js; a test enforces this) */
  appVersion: '0.4.1',
  saveVersion: 10,
  saveKey: 'infinite-bounce:save',
  backupKey: 'infinite-bounce:save.bak',

  tiers: {
    /** value(tier) = baseValue * valueRatio^(tier-1); v0.3.1: 4.25 (was 3). Fractional values are kept unrounded. */
    baseValue: 1,
    valueRatio: 4.25,
    /** highest tier that exists (v0.3: 25). Add rows to TIER_TABLE and raise this to extend. */
    maxTier: 25,
  },

  balls: {
    startingBalls: 1,
    capacity: 50,
    baseCost: 10,
    /** cost = ceil(baseCost * costGrowth^(paid ball purchases this run)); starting balls from skills are not paid purchases */
    costGrowth: 1.25,
    radius: 8,
  },

  merge: {
    /**
     * Tier-based merge pricing (v0.3.3). The price of merging two balls of SOURCE tier t (→ one ball of tier t + 1) is
     *   ceil(basePrice(t) × countGrowth(t)^(successful merges of tier t this run) × (1 − Merge Discount)), never below MIN_PRICE
     * Each source tier has its own counter (state.tierMergeCounts); merging one tier never changes another tier's price; all counters
     * reset on Rebirth. basePrice(1) = firstPrice; basePrice(t + 1) = basePrice(t) × baseGrowth of the stage that contains t.
     * Stages are data: a stage applies to every source tier from `fromTier` up to the next stage's `fromTier` − 1.
     * Selected by simulation (docs/REPORT-v0.3.3.md, docs/v033-*.md); edit here to rebalance, nothing else hardcodes merge prices.
     */
    firstPrice: 25,
    stages: [
      { fromTier: 1, baseGrowth: 14, countGrowth: 1.10 },
      { fromTier: 7, baseGrowth: 10, countGrowth: 1.10 },
      { fromTier: 13, baseGrowth: 6, countGrowth: 1.05 },
    ] as ReadonlyArray<MergeStage>,
  },

  pads: {
    /** maximum number of pad slots (defined by geometry, see physics/geometry.ts) */
    startingPads: 1,
    /** cost of the n-th additional pad = baseCost * costGrowth^(n-1) */
    baseCost: 100,
    costGrowth: 6.5,
    /** upgrade cost from level L to L+1 = upgradeBaseCost * upgradeGrowth^(L-1) */
    upgradeBaseCost: 1500,
    upgradeGrowth: 25,
    /** multiplier at level L = 2^(L-1); explicit table is overridable */
    multiplierBase: 2,
  },

  crit: {
    baseChance: 0.05,
    baseMultiplier: 2,
    /** total crit chance (base + regular upgrade + skill tree) can never exceed this */
    maxChance: 1,
  },

  upgrades: {
    ballValue: {
      name: 'Ball Value',
      desc: 'Increases income from every ball.',
      baseCost: 450, costGrowth: 6.5, maxLevel: Infinity,
      /** effect(level) = 1 + perLevel * level */
      perLevel: 0.3,
    },
    padEfficiency: {
      name: 'Pad Efficiency',
      desc: 'Increases income from all active pads.',
      baseCost: 900, costGrowth: 7.5, maxLevel: Infinity,
      perLevel: 0.25,
    },
    gravity: {
      name: 'Gravity',
      desc: 'Stronger gravity: balls fall faster and strike pads more often.',
      baseCost: 400, costGrowth: 3.5, maxLevel: 10,
      /** +5 % of baseline gravitational acceleration per rank (adds to the permanent Gravity node, see gravityMultiplier) */
      perLevel: 0.05,
    },
    doubleHit: {
      name: 'Double Hit',
      desc: 'Chance that a pad hit pays out twice.',
      baseCost: 150, costGrowth: 3.5, maxLevel: 50,
      /** +1 percentage point of Double Hit chance per rank */
      perLevel: 0.01,
    },
    critChance: {
      name: 'Critical Chance',
      desc: 'Chance that a hit pays out a critical multiplier.',
      baseCost: 300, costGrowth: 3.5, maxLevel: 35,
      perLevel: 0.02,
    },
    critMultiplier: {
      name: 'Critical Multiplier',
      desc: 'Increases the payout of critical hits.',
      baseCost: 600, costGrowth: 4, maxLevel: Infinity,
      perLevel: 0.2,
    },
  },

  offline: {
    maxHours: 4,
    efficiency: 0.5,
    /** away shorter than this is ignored (seconds) */
    minAwaySeconds: 30,
    /** representative rate = bias-corrected EMA with this time constant (s) */
    emaTauSeconds: 60,
    /** need this many seconds of sampled play before offline pays out */
    minHistorySeconds: 30,
    historyCapSeconds: 3600,
  },

  /**
   * v0.4.0 Auto Merge (Idle branch node idle_automerge). Rank r performs at most ONE automatic merge per intervals[r − 1] seconds while
   * the machine is running (no offline merges, no catch-up batches). Prices are Cores per rank (index = current rank).
   */
  autoMerge: {
    intervals: [60, 30, 15, 10, 5, 2, 1, 0.5, 0.25, 0.1] as ReadonlyArray<number>,
    costs: [10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000] as ReadonlyArray<number>,
  },

  /** v0.4.0 manual bulk purchasing: hard ceiling on units one MAX purchase may plan (prices grow geometrically, so it is never reached in play) */
  bulk: { options: [1, 5, 10, 'max'] as ReadonlyArray<number | 'max'>, maxUnits: 10000 },

  stats: {
    /** rolling window for the HUD cash/second display (seconds) */
    hudWindowSeconds: 10,
  },

  save: {
    autosaveSeconds: 5,
  },

  physics: {
    width: 400,
    height: 620,
    /** fixed physics step in seconds */
    fixedStep: 1 / 120,
    maxStepsPerFrame: 8,
    gravity: 700, // px/s^2
    ballRestitution: 0.96,
    wallRestitution: 0.8,
    padRestitution: 0.95,
    ballFrictionAir: 0.0002,
    ballDensity: 0.002,
    maxSpeed: 800, // px/s hard clamp (anti-tunneling)
    /** energized pad kick added along the pad's inward normal (px/s) */
    padKick: 300,
    /** random angle jitter on pad kicks (radians, +/-) */
    padKickJitter: 0.14,
    /** slow balls resting on a pad get popped (unpaid) after this interval (s) */
    restKickInterval: 0.25,
    restKickSpeed: 260,
    /** per-ball-per-pad cooldown for income (s) */
    hitCooldown: 0.12,
    /** a ball cannot be paid by two different pads within this window (stops double payouts at pad boundaries) (s) */
    crossPadCooldown: 0.05,
    /** minimum approach speed (px/s) for a contact to count as a hit */
    minHitSpeed: 60,
    /**
     * pad-kick multiplier clamp. v0.3.2: Bounce Power was replaced by Gravity, so the game always kicks at ×1; the knob stays for
     * the physics experiments (scripts/bounce-*.ts) that compare against the old upgrade.
     */
    maxBouncePower: 2.5,
    /**
     * v0.3.2 compatibility adjustment (docs/gravity-compat.md): the energized pad kick scales with (gravity multiplier)^this, so a kicked
     * ball rises to the SAME height at every gravity (0.5 = √g). Without it crowded machines in The Tower lose up to 55 % income at ×1.75
     * (pile-ups); with it no measured cell is below ×1.00. Applies only to the kick, never to the speed clamp.
     */
    gravityKickExponent: 0.5,
    /**
     * v0.3.1 minimum rebound energy: a ball landing on an upward-facing floor surface (ordinary floor, slope or pad, selected by the
     * surface normal) leaves it with at least the speed that lifts it `minReboundFraction` of the chamber height. Stronger rebounds are
     * untouched, only the surface-normal component is raised (horizontal/tangential motion is preserved). 0 disables.
     */
    minReboundFraction: 0.10,
    /** surfaces count as floor when their inward normal points up by at least this much (|ny|) */
    minReboundMinNy: 0.35,
    /** on sloped floors the required normal speed is scaled by |ny|^this (1 = proportional, 0 = full minimum on every slope); 0.5 measured best (docs/rebound-experiments.md) */
    minReboundNyPower: 0.5,
    /** per ball and surface: at most one minimum-rebound correction per this many seconds (no repeats on persistent contact) */
    minReboundCooldown: 0.1,
    /** secondary failsafe: after this many consecutive low-tangential-speed floor rebounds a seeded sideways impulse is added */
    trapStreak: 4,
    trapTangentSpeed: 30,
    trapImpulseMin: 40,
    trapImpulseMax: 90,
    /** recycling */
    stuckSpeed: 40, // px/s
    stuckSeconds: 1.0,
    lowEnergySpeed: 120,
    lowEnergySeconds: 3,
    /** trail length in samples */
    trailLength: 14,
    /** full width (px/s) of the random horizontal speed a ball leaves the dispenser with, for a new ball / a recycled ball */
    dispenserVx: 160,
    recycleVx: 220,
    /** dispenser drop point */
    dispenserX: 200,
    dispenserY: 62,
  },

  render: {
    maxDpr: 2,
    maxFloatingTexts: 36,
  },
} as const;

export type UpgradeId = keyof typeof CONFIG.upgrades;
export const UPGRADE_IDS = Object.keys(CONFIG.upgrades) as UpgradeId[];

export function tierValue(tier: number): number {
  return CONFIG.tiers.baseValue * Math.pow(CONFIG.tiers.valueRatio, tier - 1);
}

export function tierDef(tier: number): TierDef {
  const row = TIER_TABLE[tier - 1];
  if (row) return { ...row, trail: row.trail ?? row.glow, value: tierValue(tier) };
  // beyond the table: procedural, so adding tiers never requires touching code that assumes a fixed count
  const hue = (tier * 47) % 360;
  return {
    name: `Tier ${tier}`,
    value: tierValue(tier),
    color: `hsl(${hue} 100% 80%)`,
    glow: `hsl(${hue} 100% 55%)`,
    trail: `hsl(${hue} 100% 70%)`,
    glowSize: 5,
    pattern: 'eye', rings: 3, sparks: 8,
  };
}

export const PAD_LEVEL_COLORS = ['#7d8da3', '#4aa8ff', '#3dff9b', '#ffd84a', '#ff7a3d', '#ff4466', '#c277ff', '#ffffff'];

/** Rebirth (prestige) tuning — all values centralized here. */
export const PRESTIGE = {
  /** base total cash earned this run required for the FIRST Rebirth (NOT current cash) */
  threshold: 5_000_000,
  /** the fixed threshold used by v0.2.0–v0.2.1 (kept for save migration + history of older runs) */
  legacyThreshold: 7_500_000,
  /** the v0.2.3 base threshold (Funnel calibration); runs started under it keep their persisted value */
  v023Threshold: 15_000_000,
  /** each completed Rebirth multiplies the next threshold by this: ceil(threshold × growth^completedPrestiges) */
  thresholdGrowth: 1.02,
  /** baseCores = rewardScale × sqrt(runCashEarned / threshold); awarded = floor(baseCores × rewardMultiplier) */
  rewardScale: 5,
  /** every lifetime Core earned adds this much (additive) to the global income multiplier */
  incomeBonusPerCore: 0.01,
  /** how many completed runs are kept in the history list (lifetime aggregates are kept separately) */
  historyMax: 50,
  /** minimum run duration (s) to count as a "fastest prestige" record (guards against bogus values) */
  minDurationRecord: 1,
};

/**
 * v0.2.1–v0.3.2 global cumulative merge pricing: ceil(baseCost × costGrowth^(merges of ANY tier this run) × discount).
 * NOT used by the game since v0.3.3; kept only so analysis scripts and reports can compare old and new pricing.
 */
export const LEGACY_GLOBAL_MERGE = { baseCost: 25, costGrowth: 1.45 } as const;

/** Smallest price any discounted purchase can have. */
export const MIN_PRICE = 1;

/** Rebirth threshold for a run that starts after `completedPrestiges` Rebirths (growth is a config knob; 1.00 = fixed). */
export function prestigeThresholdFor(completedPrestiges: number, growth = PRESTIGE.thresholdGrowth): number {
  return Math.ceil(PRESTIGE.threshold * Math.pow(growth, Math.max(0, completedPrestiges)));
}

// ---------------------------------------------------------------------------------------------------------------------------------
// v0.4.0 active abilities (Overdrive skill-tree branch). Pure data: rank r (1-based) uses index r − 1. Activation is free; each ability
// has its own cooldown that starts when its effect ends. Effects and durations are snapshotted at activation.
// ---------------------------------------------------------------------------------------------------------------------------------
export type AbilityId = 'overdrive' | 'gravitySurge' | 'criticalFrenzy' | 'mergeMadness';
export const ABILITY_IDS: AbilityId[] = ['overdrive', 'gravitySurge', 'criticalFrenzy', 'mergeMadness'];

export interface AbilityDef {
  id: AbilityId;
  name: string;
  /** skill-tree node that unlocks and ranks it */
  node: string;
  /** effect value per rank: Overdrive income multiplier, Gravity Surge +fraction of BASELINE gravity, Critical Frenzy crit chance, Merge Madness discount */
  values: ReadonlyArray<number>;
  /** active duration per rank, seconds */
  durations: ReadonlyArray<number>;
  /** seconds after the effect ends */
  cooldown: number;
  icon: string;
  color: string;
  short: string;
}

const ranks10 = (f: (r: number) => number) => Array.from({ length: 10 }, (_, i) => f(i + 1));

export const ABILITIES: Record<AbilityId, AbilityDef> = {
  overdrive: {
    id: 'overdrive', name: 'Overdrive', node: 'od_overdrive', icon: '⚡', color: '#ffb547', short: 'OD',
    values: ranks10((r) => 2 + r), durations: ranks10((r) => 25 + 5 * r), cooldown: 300,
  },
  gravitySurge: {
    id: 'gravitySurge', name: 'Gravity Surge', node: 'od_gravity', icon: '⤓', color: '#4aa8ff', short: 'GS',
    values: ranks10((r) => Math.round((0.45 + 0.05 * r) * 100) / 100), durations: ranks10((r) => 18 + 2 * r), cooldown: 180,
  },
  criticalFrenzy: {
    id: 'criticalFrenzy', name: 'Critical Frenzy', node: 'od_frenzy', icon: '✦', color: '#c277ff', short: 'CF',
    values: ranks10(() => 1), durations: ranks10((r) => 10 + 5 * r), cooldown: 300,
  },
  mergeMadness: {
    id: 'mergeMadness', name: 'Merge Madness', node: 'od_madness', icon: '⊛', color: '#3dff9b', short: 'MM',
    values: ranks10((r) => Math.round((0.73 + 0.02 * r) * 100) / 100), durations: ranks10((r) => 25 + 5 * r), cooldown: 300,
  },
};
