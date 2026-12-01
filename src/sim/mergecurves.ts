import { CONFIG, type MergeStage } from '../core/config';

/**
 * v0.3.3 merge price candidates benchmarked in docs/v033-*.md (analysis only; the game reads CONFIG.merge).
 * `stages` use the same data format as CONFIG.merge.stages; countGrowth is filled in per experiment.
 */
export interface Curve { id: string; label: string; stages: Array<{ fromTier: number; baseGrowth: number }> }

export const BASE_CURVES: Curve[] = [
  { id: 'U10', label: '10× every tier', stages: [{ fromTier: 1, baseGrowth: 10 }] },
  { id: 'U12', label: '12× every tier', stages: [{ fromTier: 1, baseGrowth: 12 }] },
  { id: 'U14', label: '14× every tier (primary candidate)', stages: [{ fromTier: 1, baseGrowth: 14 }] },
  { id: 'U16', label: '16× every tier', stages: [{ fromTier: 1, baseGrowth: 16 }] },
  { id: 'S14-12-8', label: 'staged 14× (T1–T6) / 12× (T7–T12) / 8× (T13+)', stages: [{ fromTier: 1, baseGrowth: 14 }, { fromTier: 7, baseGrowth: 12 }, { fromTier: 13, baseGrowth: 8 }] },
  { id: 'S14-10-6', label: 'staged 14× (T1–T6) / 10× (T7–T12) / 6× (T13+)', stages: [{ fromTier: 1, baseGrowth: 14 }, { fromTier: 7, baseGrowth: 10 }, { fromTier: 13, baseGrowth: 6 }] },
  { id: 'S14-8-4.25', label: 'staged 14× (T1–T6) / 8× (T7–T12) / 4.25× (T13+)', stages: [{ fromTier: 1, baseGrowth: 14 }, { fromTier: 7, baseGrowth: 8 }, { fromTier: 13, baseGrowth: 4.25 }] },
];

/** countGrowth per source tier: a number (uniform) or [low (T1–T6), mid (T7–T12), high (T13+)] */
export type Growth = number | [number, number, number];

export function makeStages(curve: Curve, growth: Growth): MergeStage[] {
  const g = (t: number) => (typeof growth === 'number' ? growth : t >= 13 ? growth[2] : t >= 7 ? growth[1] : growth[0]);
  const cut = new Set<number>([1, ...curve.stages.map((x) => x.fromTier), ...(typeof growth === 'number' ? [] : [7, 13])]);
  return [...cut].sort((a, b) => a - b).map((fromTier) => {
    const base = [...curve.stages].reverse().find((x) => fromTier >= x.fromTier)!;
    return { fromTier, baseGrowth: base.baseGrowth, countGrowth: g(fromTier) };
  });
}

/** swap the live merge config (new array identity so the economy's price cache rebuilds); returns a restore function */
export function useStages(stages: MergeStage[], firstPrice = 25): () => void {
  const m = CONFIG.merge as unknown as { stages: ReadonlyArray<MergeStage>; firstPrice: number };
  const old = m.stages, oldFirst = m.firstPrice;
  m.stages = stages; m.firstPrice = firstPrice;
  return () => { m.stages = old; m.firstPrice = oldFirst; };
}

export function growthLabel(g: Growth): string {
  return typeof g === 'number' ? `${Math.round((g - 1) * 100)}%` : g.map((x) => `${Math.round((x - 1) * 100)}`).join('/') + '%';
}
