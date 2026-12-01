import { CONFIG } from './config';

/**
 * Permanent skill tree: pure data. Every number here is a balance knob.
 * Logic (costs, prerequisites, aggregated effects) lives in skills.ts.
 */

export type Branch = 'root' | 'income' | 'headstart' | 'engineering' | 'idle' | 'overdrive';
export type Timing = 'immediate' | 'nextRun';

export type EffectKey =
  | 'ballValue' | 'padIncome' | 'critChance' | 'critPower' | 'globalIncome' | 'coreRewards'
  | 'startCash' | 'startBalls' | 'startPads' | 'startTier' | 'startPadLevel' | 'freeUpgrades'
  | 'ballCapacity' | 'ballDiscount' | 'padDiscount' | 'gravity' | 'mergeDiscount' | 'upgradeDiscount'
  | 'offlineEfficiency' | 'offlineDuration' | 'idleMastery'
  | 'autoMerge' | 'ability'
  | 'none';

export interface SkillNodeDef {
  id: string;
  name: string;
  desc: string;
  branch: Branch;
  /** position in tree space (root at 0,0); y grows downward */
  x: number; y: number;
  /** prerequisite node ids; each needs at least `prereqRanks` purchased ranks (default 1) */
  prereqs: string[];
  prereqRanks: number;
  maxRank: number;
  baseCost: number;
  costGrowth: number;
  /** optional explicit Cores per rank (index = current rank); overrides baseCost × growth^rank */
  costs?: number[];
  /** effect per rank, in the unit given by `unit` */
  effectPerRank: number;
  effect: EffectKey;
  /** how the effect is shown: 'pct' (0.2 → +20%), 'pp' (percentage points), 'mult' (+0.25x), 'flat', 'cash', 'hours' */
  unit: 'pct' | 'pp' | 'mult' | 'flat' | 'cash' | 'hours' | 'tier' | 'level' | 'interval' | 'ability';
  timing: Timing;
  icon: string;
  /** future content: shown in the tree but never purchasable */
  reserved?: boolean;
  /**
   * v0.4.0 branch hub: a free, always-owned junction (like the Rebirth Core) from which independent nodes fan out. Never purchasable,
   * counts as rank 1 for prerequisites, costs nothing.
   */
  hub?: boolean;
  /** v0.4.0 active ability unlocked/strengthened by this node (Overdrive branch) */
  ability?: 'overdrive' | 'gravitySurge' | 'criticalFrenzy' | 'mergeMadness';
}

/** price growth per purchased rank (v0.2.2: 1.5 -> 1.85; early ranks stay cheap, the tail of the tree takes months) */
const G = 1.85;
const SP = 112; // spacing along a branch (large enough that the first node's rank label clears the Rebirth Core ring)

type Dir = { dx: number; dy: number; px: number; py: number };
const DIRS: Record<'income' | 'headstart' | 'engineering' | 'idle', Dir> = {
  income: { dx: 0, dy: -1, px: 1, py: 0 },
  headstart: { dx: 1, dy: 0, px: 0, py: 1 },
  engineering: { dx: 0, dy: 1, px: -1, py: 0 },
  idle: { dx: -1, dy: 0, px: 0, py: -1 },
};
/** place the i-th (1-based) node of a branch along its arm with a gentle zig-zag so the tree looks organic */
function pos(b: keyof typeof DIRS, i: number): { x: number; y: number } {
  const d = DIRS[b];
  const side = i % 2 === 0 ? 1 : -1;
  const lateral = i === 1 ? 0 : side * 34;
  return { x: d.dx * SP * i + d.px * lateral, y: d.dy * SP * i + d.py * lateral };
}

function chain(
  b: keyof typeof DIRS,
  rows: Array<Omit<SkillNodeDef, 'branch' | 'x' | 'y' | 'prereqs' | 'prereqRanks' | 'costGrowth' | 'timing'> & { timing?: Timing; costGrowth?: number }>,
): SkillNodeDef[] {
  return rows.map((r, idx) => ({
    ...r,
    branch: b,
    ...pos(b, idx + 1),
    prereqs: [idx === 0 ? 'rebirth' : rows[idx - 1].id],
    prereqRanks: 1,
    costGrowth: r.costGrowth ?? G,
    timing: r.timing ?? 'immediate',
  }));
}

/**
 * Starting Tier: rank r starts every starting ball at tier r + 1.
 * v0.3: 12 ranks — ranks 1–3 keep their v0.2.2 prices (50 / 250 / 1,250), each later rank costs 4× the previous one.
 * v0.3.2: 20 ranks (up to Antimatter, tier 21). Ranks 1–12 keep their exact prices; ranks 13–20 grow by START_TIER_TAIL_GROWTH per
 * rank (2× / 3× / 4× compared in docs/v032-prices.md).
 */
export const START_TIER_GROWTH = 4;
export const START_TIER_TAIL_GROWTH = 4;
export const START_TIER_LEGACY_RANKS = 12;
export const START_TIER_RANKS = 20;
export function startTierCosts(tailGrowth = START_TIER_TAIL_GROWTH, ranks = START_TIER_RANKS): number[] {
  const c = [50, 250, 1250];
  while (c.length < START_TIER_LEGACY_RANKS) c.push(Math.ceil(c[c.length - 1] * START_TIER_GROWTH));
  while (c.length < ranks) c.push(Math.ceil(c[c.length - 1] * tailGrowth));
  return c;
}
export const START_TIER_COSTS: number[] = startTierCosts();

/**
 * Starting Balls: rank r adds r balls to the single default starting ball.
 * v0.2.2–v0.3.1: 10 ranks at ceil(3 × 1.85^rank). v0.3.2: 49 ranks (50 starting balls). Ranks 1–10 keep their exact prices; later ranks
 * follow a staged curve (see startBallsCosts and docs/v032-prices.md).
 */
export const START_BALLS_LEGACY_RANKS = 10;
export const START_BALLS_RANKS = 49;
export interface StartBallsCurve { id: string; label: string; stages: Array<{ upTo: number; growth: number }> }
export const START_BALLS_CURVES: StartBallsCurve[] = [
  { id: 'continue', label: 'continue ×1.85 per rank', stages: [{ upTo: 49, growth: 1.85 }] },
  { id: 'steeper', label: '×2.2 per rank from rank 11', stages: [{ upTo: 49, growth: 2.2 }] },
  { id: 'staged', label: 'staged: ×1.85 to rank 20, ×2.0 to 31, ×2.4 to 49', stages: [{ upTo: 20, growth: 1.85 }, { upTo: 31, growth: 2.0 }, { upTo: 49, growth: 2.4 }] },
];
export const START_BALLS_CURVE = 'staged';
export function startBallsCosts(curveId = START_BALLS_CURVE, ranks = START_BALLS_RANKS): number[] {
  const curve = START_BALLS_CURVES.find((c) => c.id === curveId) ?? START_BALLS_CURVES[0];
  const c: number[] = [];
  for (let r = 0; r < START_BALLS_LEGACY_RANKS; r++) c.push(Math.ceil(3 * Math.pow(1.85, r))); // the exact v0.2.2–v0.3.1 prices
  while (c.length < ranks) {
    const rank = c.length + 1; // the rank being priced (1-based)
    const g = (curve.stages.find((st) => rank <= st.upTo) ?? curve.stages[curve.stages.length - 1]).growth;
    c.push(Math.ceil(c[c.length - 1] * g));
  }
  return c;
}
export const START_BALLS_COSTS: number[] = startBallsCosts();

export const ROOT_ID = 'rebirth';
export const OVERDRIVE_HUB_ID = 'od_hub';

/** v0.4.0 Core prices of every ability rank (index = current rank); total 82,560 per ability */
export const ABILITY_COSTS: ReadonlyArray<number> = [10, 25, 75, 200, 500, 1250, 3000, 7500, 20000, 50000];

function overdriveBranch(): SkillNodeDef[] {
  const hub = { x: 150, y: -150 };
  const FAN = 220;
  const rows: Array<{ id: string; ability: NonNullable<SkillNodeDef['ability']>; name: string; desc: string; icon: string; deg: number }> = [
    { id: 'od_overdrive', ability: 'overdrive', name: 'Overdrive', icon: '⚡', deg: 0, desc: 'Active ability: multiplies all live machine income for a short time.' },
    { id: 'od_gravity', ability: 'gravitySurge', name: 'Gravity Surge', icon: '⤓', deg: 30, desc: 'Active ability: temporarily adds baseline gravity on top of your Gravity upgrades.' },
    { id: 'od_frenzy', ability: 'criticalFrenzy', name: 'Critical Frenzy', icon: '✦', deg: 60, desc: 'Active ability: every qualifying pad hit is a critical hit for a short time.' },
    { id: 'od_madness', ability: 'mergeMadness', name: 'Merge Madness', icon: '⊛', deg: 90, desc: 'Active ability: deep temporary discount on merges (manual and automatic).' },
  ];
  return [
    {
      id: OVERDRIVE_HUB_ID, name: 'Overdrive', desc: 'Active abilities. Each ability is unlocked independently: none of them requires another.',
      branch: 'overdrive', x: hub.x, y: hub.y, prereqs: [ROOT_ID], prereqRanks: 1, maxRank: 1, baseCost: 0, costGrowth: G,
      effectPerRank: 0, effect: 'none', unit: 'flat', timing: 'immediate', icon: '⚡', hub: true,
    },
    ...rows.map((r): SkillNodeDef => ({
      id: r.id, name: r.name, desc: r.desc, branch: 'overdrive',
      x: Math.round(hub.x + FAN * Math.cos((r.deg * Math.PI) / 180)), y: Math.round(hub.y - FAN * Math.sin((r.deg * Math.PI) / 180)),
      prereqs: [OVERDRIVE_HUB_ID], prereqRanks: 1, maxRank: 10, baseCost: ABILITY_COSTS[0], costGrowth: G, costs: [...ABILITY_COSTS],
      effectPerRank: 0, effect: 'ability', unit: 'ability', timing: 'immediate', icon: r.icon, ability: r.ability,
    })),
  ];
}

export const SKILL_NODES: SkillNodeDef[] = [
  {
    id: ROOT_ID, name: 'Rebirth Core', desc: 'The heart of the machine. Always unlocked; every branch grows from here.',
    branch: 'root', x: 0, y: 0, prereqs: [], prereqRanks: 0, maxRank: 1, baseCost: 0, costGrowth: G,
    effectPerRank: 0, effect: 'none', unit: 'flat', timing: 'immediate', icon: '◈',
  },

  // ---------------- A: Income (green) ----------------
  ...chain('income', [
    { id: 'inc_ball', name: 'Ball Value', desc: 'Permanent bonus to all ball income.', maxRank: 10, baseCost: 1, effectPerRank: 0.2, effect: 'ballValue', unit: 'pct', icon: '●' },
    { id: 'inc_pad', name: 'Pad Income', desc: 'Permanent bonus to income from pads.', maxRank: 10, baseCost: 3, effectPerRank: 0.15, effect: 'padIncome', unit: 'pct', icon: '▬' },
    { id: 'inc_critc', name: 'Critical Chance', desc: 'Extra critical-hit chance (percentage points, total capped at 100%).', maxRank: 10, baseCost: 5, effectPerRank: 0.01, effect: 'critChance', unit: 'pp', icon: '✧' },
    { id: 'inc_critp', name: 'Critical Power', desc: 'Bigger critical payouts.', maxRank: 10, baseCost: 8, effectPerRank: 0.25, effect: 'critPower', unit: 'mult', icon: '✸' },
    { id: 'inc_global', name: 'Global Income', desc: 'Permanent bonus to all income.', maxRank: 10, baseCost: 15, effectPerRank: 0.25, effect: 'globalIncome', unit: 'pct', icon: 'Σ' },
    { id: 'inc_core', name: 'Core Rewards', desc: 'Bonus Cores from every Rebirth.', maxRank: 10, baseCost: 25, effectPerRank: 0.1, effect: 'coreRewards', unit: 'pct', icon: '◆' },
  ]),

  // ---------------- B: Head Start (blue) ----------------
  ...chain('headstart', [
    { id: 'hs_cash', name: 'Starting Cash', desc: 'Begin each new run with extra cash.', maxRank: 10, baseCost: 1, effectPerRank: 100, effect: 'startCash', unit: 'cash', icon: '$', timing: 'nextRun' },
    { id: 'hs_balls', name: 'Starting Balls', desc: 'Begin each new run with extra balls (they start at your Starting Tier).', maxRank: START_BALLS_RANKS, baseCost: 3, costs: START_BALLS_COSTS, effectPerRank: 1, effect: 'startBalls', unit: 'flat', icon: '◉', timing: 'nextRun' },
    { id: 'hs_pads', name: 'Starting Pads', desc: 'Begin each new run with extra active pads.', maxRank: 5, baseCost: 5, effectPerRank: 1, effect: 'startPads', unit: 'flat', icon: '▭', timing: 'nextRun' },
    { id: 'hs_tier', name: 'Starting Tier', desc: 'Every starting ball begins at a higher tier.', maxRank: START_TIER_RANKS, baseCost: 10, costs: START_TIER_COSTS, effectPerRank: 1, effect: 'startTier', unit: 'tier', icon: '▲', timing: 'nextRun' },
    { id: 'hs_padlvl', name: 'Starting Pad Level', desc: 'Every starting pad begins at a higher level.', maxRank: 3, baseCost: 15, costs: [75, 375, 1875], effectPerRank: 1, effect: 'startPadLevel', unit: 'level', icon: '⇧', timing: 'nextRun' },
    { id: 'hs_free', name: 'Free Upgrades', desc: 'Begin each run with free levels in every regular cash upgrade.', maxRank: 5, baseCost: 25, effectPerRank: 1, effect: 'freeUpgrades', unit: 'level', icon: '✚', timing: 'nextRun' },
  ]),

  // ---------------- C: Engineering (gold) ----------------
  ...chain('engineering', [
    { id: 'eng_cap', name: 'Ball Capacity', desc: 'More simultaneous balls in the chamber.', maxRank: 5, baseCost: 1, effectPerRank: 10, effect: 'ballCapacity', unit: 'flat', icon: '▦' },
    { id: 'eng_ball', name: 'Ball Discount', desc: 'Cheaper ball purchases.', maxRank: 10, baseCost: 3, effectPerRank: 0.03, effect: 'ballDiscount', unit: 'pct', icon: '%' },
    { id: 'eng_pad', name: 'Pad Discount', desc: 'Cheaper new pads.', maxRank: 10, baseCost: 5, effectPerRank: 0.03, effect: 'padDiscount', unit: 'pct', icon: '≡' },
    // v0.3.2: was Bounce Power. Same id, prerequisites, prices and ranks; each rank now adds +5 % of baseline gravity (stacks with the regular upgrade)
    { id: 'eng_bounce', name: 'Gravity', desc: 'Permanently stronger gravity: +5% of base gravity per rank, added to the regular Gravity upgrade.', maxRank: 5, baseCost: 8, effectPerRank: 0.05, effect: 'gravity', unit: 'pct', icon: '↓' },
    { id: 'eng_merge', name: 'Merge Discount', desc: 'Cheaper merges.', maxRank: 10, baseCost: 15, effectPerRank: 0.05, effect: 'mergeDiscount', unit: 'pct', icon: '⊕' },
    { id: 'eng_upg', name: 'Upgrade Discount', desc: 'Cheaper regular and pad upgrades.', maxRank: 10, baseCost: 25, effectPerRank: 0.03, effect: 'upgradeDiscount', unit: 'pct', icon: '⚙' },
  ]),

  // ---------------- D: Idle (purple) ----------------
  // v0.4.0: the main arm keeps Offline Efficiency → Offline Duration → Idle Mastery (unchanged ids, prices, prerequisites). Auto Merge
  // replaces the reserved "Automatic Merging" slot (same id, never purchasable before, so no save holds ranks for it) and now branches off
  // Offline Efficiency on its own spur, so it never requires Offline Duration or Idle Mastery. The two remaining reserved automation slots
  // (never implemented, by design) continue the main arm after Idle Mastery.
  ...chain('idle', [
    { id: 'idle_eff', name: 'Offline Efficiency', desc: 'Earn more while away (percentage points).', maxRank: 10, baseCost: 1, effectPerRank: 0.05, effect: 'offlineEfficiency', unit: 'pp', icon: '☾' },
    { id: 'idle_dur', name: 'Offline Duration', desc: 'Earn for longer while away.', maxRank: 10, baseCost: 3, effectPerRank: 2, effect: 'offlineDuration', unit: 'hours', icon: '◔' },
    { id: 'idle_mastery', name: 'Idle Mastery', desc: 'Offline-only reward multiplier.', maxRank: 5, baseCost: 10, effectPerRank: 0.1, effect: 'idleMastery', unit: 'pct', icon: '★' },
    // reserved future automation — visible, never purchasable
    { id: 'idle_autobuy', name: 'Automatic Purchasing', desc: 'Reserved slot. Not planned for this release.', maxRank: 1, baseCost: 0, effectPerRank: 0, effect: 'none', unit: 'flat', icon: '⌁', reserved: true },
    { id: 'idle_smart', name: 'Smart Machine', desc: 'Reserved slot. Not planned for this release.', maxRank: 1, baseCost: 0, effectPerRank: 0, effect: 'none', unit: 'flat', icon: '⌁', reserved: true },
  ]),
  {
    id: 'idle_automerge', name: 'Auto Merge',
    desc: 'Automatically performs one merge per interval while the machine is running, following your Auto Merge settings. Never merges offline.',
    branch: 'idle', x: -168, y: 128, prereqs: ['idle_eff'], prereqRanks: 1, maxRank: 10, baseCost: 10, costGrowth: G,
    costs: [...CONFIG.autoMerge.costs], effectPerRank: 0, effect: 'autoMerge', unit: 'interval', timing: 'immediate', icon: '⇉',
  },

  // ---------------- E: Overdrive (amber, v0.4.0) ----------------
  // A free hub on the diagonal between Income and Head Start; the four abilities fan out from it and are independent of each other.
  ...overdriveBranch(),
];

export const BRANCH_INFO: Record<Branch, { name: string; color: string; blurb: string }> = {
  root: { name: 'Rebirth', color: '#e8eef6', blurb: '' },
  income: { name: 'Income', color: '#3dff9b', blurb: 'Earn more, and earn more Cores.' },
  headstart: { name: 'Head Start', color: '#4aa8ff', blurb: 'Begin every run with a stronger machine.' },
  engineering: { name: 'Engineering', color: '#ffb300', blurb: 'More balls, cheaper purchases.' },
  idle: { name: 'Idle', color: '#c277ff', blurb: 'Earn more while you are away, and automate merging.' },
  overdrive: { name: 'Overdrive', color: '#ffb547', blurb: 'Active abilities: free to activate, each with its own cooldown.' },
};
