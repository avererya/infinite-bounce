/**
 * Central, data-driven configuration. All gameplay, economy and physics
 * balance values live here (or in src/core/measured.ts, which is generated
 * from headless physics measurements). Nothing else should hardcode balance.
 */

export interface TierDef {
  name: string;
  /** base cash per hit */
  value: number;
  color: string;
  glow: string;
  trail: string;
  /** glow radius multiplier */
  glowSize: number;
}

/** Named, hand-tuned tiers. Tiers beyond this list are generated procedurally. */
const NAMED_TIERS: Array<Omit<TierDef, 'value'>> = [
  { name: 'Standard', color: '#dfe6ee', glow: '#9fb4cc', trail: '#b8c7d9', glowSize: 1.4 },
  { name: 'Copper', color: '#ff9b5e', glow: '#ff6a1f', trail: '#ff8a4a', glowSize: 1.7 },
  { name: 'Gold', color: '#ffd84a', glow: '#ffb300', trail: '#ffd24a', glowSize: 2.0 },
  { name: 'Emerald', color: '#3dff9b', glow: '#00d46a', trail: '#2dffa0', glowSize: 2.3 },
  { name: 'Sapphire', color: '#4aa8ff', glow: '#1569ff', trail: '#4aa8ff', glowSize: 2.6 },
  { name: 'Amethyst', color: '#c277ff', glow: '#9a2dff', trail: '#c277ff', glowSize: 2.9 },
  { name: 'Ruby', color: '#ff4466', glow: '#ff0a3c', trail: '#ff4466', glowSize: 3.2 },
  { name: 'Plasma', color: '#ffffff', glow: '#00f0ff', trail: '#7af8ff', glowSize: 3.8 },
];

export const CONFIG = {
  /** app version (keep in sync with package.json and public/sw.js; a test enforces this) */
  appVersion: '0.2.0',
  saveVersion: 3,
  saveKey: 'infinite-bounce:save',
  backupKey: 'infinite-bounce:save.bak',

  tiers: {
    /** value(tier) = baseValue * valueRatio^(tier-1) */
    baseValue: 1,
    valueRatio: 3,
    /** highest tier that exists. Code supports more; raise this to extend. */
    maxTier: 8,
  },

  balls: {
    startingBalls: 1,
    capacity: 50,
    baseCost: 25,
    /** cost = baseCost * costGrowth^(ballsPurchasedThisRun) */
    costGrowth: 1.22,
    radius: 8,
  },

  merge: {
    /**
     * Cumulative merge pricing (v0.2.1): price of the NEXT merge, for any tier =
     *   ceil(baseCost × costGrowth^runMergeCount × (1 − Merge Discount))
     * runMergeCount = successful merges this run (reset by Rebirth). Chosen by simulation, see docs/ECONOMY.md.
     * The minimum price (MIN_PRICE, $1) always applies; baseCost 0 ≈ free merging.
     */
    baseCost: 250,
    costGrowth: 1.35,
  },

  pads: {
    /** maximum number of pad slots (defined by geometry, see physics/geometry.ts) */
    startingPads: 1,
    /** cost of the n-th additional pad = baseCost * costGrowth^(n-1) */
    baseCost: 150,
    costGrowth: 5.5,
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
      baseCost: 300, costGrowth: 6.5, maxLevel: Infinity,
      /** effect(level) = 1 + perLevel * level */
      perLevel: 0.3,
    },
    padEfficiency: {
      name: 'Pad Efficiency',
      desc: 'Increases income from all active pads.',
      baseCost: 600, costGrowth: 7.5, maxLevel: Infinity,
      perLevel: 0.25,
    },
    bouncePower: {
      name: 'Bounce Power',
      desc: 'Energized pad bounces kick harder (safe limits apply).',
      baseCost: 90, costGrowth: 4.5, maxLevel: 20,
      perLevel: 0.05,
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
    maxSpeed: 1050, // px/s hard clamp (anti-tunneling)
    /** energized pad kick added along the pad's inward normal (px/s) */
    padKick: 450,
    /** random angle jitter on pad kicks (radians, +/-) */
    padKickJitter: 0.14,
    /** slow balls resting on a pad get popped (unpaid) after this interval (s) */
    restKickInterval: 0.25,
    restKickSpeed: 260,
    /** per-ball-per-pad cooldown for income (s) */
    hitCooldown: 0.12,
    /** minimum approach speed (px/s) for a contact to count as a hit */
    minHitSpeed: 60,
    /** safe bounce power multiplier clamp */
    /** total bounce power (regular upgrade + skill tree, additive) is clamped here; physics also clamps speed */
    maxBouncePower: 2.5,
    /** recycling */
    stuckSpeed: 40, // px/s
    stuckSeconds: 1.0,
    lowEnergySpeed: 120,
    lowEnergySeconds: 3,
    /** trail length in samples */
    trailLength: 14,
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
  const named = NAMED_TIERS[tier - 1];
  if (named) return { ...named, value: tierValue(tier) };
  const hue = (tier * 47) % 360;
  return {
    name: `Tier ${tier}`,
    value: tierValue(tier),
    color: `hsl(${hue} 100% 80%)`,
    glow: `hsl(${hue} 100% 55%)`,
    trail: `hsl(${hue} 100% 70%)`,
    glowSize: 4 + Math.min(2, (tier - 9) * 0.1),
  };
}

export const PAD_LEVEL_COLORS = ['#7d8da3', '#4aa8ff', '#3dff9b', '#ffd84a', '#ff7a3d', '#ff4466', '#c277ff', '#ffffff'];

/** Rebirth (prestige) tuning — all values centralized here. */
export const PRESTIGE = {
  /** total cash earned this run required to Rebirth (NOT current cash) */
  threshold: 50_000_000_000,
  /** baseCores = rewardScale × sqrt(runCashEarned / threshold); awarded = floor(baseCores × rewardMultiplier) */
  rewardScale: 5,
  /** every lifetime Core earned adds this much (additive) to the global income multiplier */
  incomeBonusPerCore: 0.01,
  /** how many completed runs are kept in the history list (lifetime aggregates are kept separately) */
  historyMax: 50,
  /** minimum run duration (s) to count as a "fastest prestige" record (guards against bogus values) */
  minDurationRecord: 1,
};

/** Smallest price any discounted purchase can have. */
export const MIN_PRICE = 1;
