import { getChamber, edgeOf, type PadSlot, type Pt } from './chambers';

export type { Pt, PadSlot };
export { WALL_THICKNESS, PAD_THICKNESS, PAD_PROTRUSION, PAD_GAP, WORLD_W, WORLD_H } from './chambers';

/**
 * Compatibility aliases for the original (Funnel) chamber. v0.3 code uses the chamber registry
 * (`src/physics/chambers.ts`); these remain for tools and tests that predate it.
 */
const FUNNEL = getChamber('funnel');
export const CHAMBER_POINTS: Pt[] = FUNNEL.points;
export const PAD_SLOTS: PadSlot[] = FUNNEL.slots;
export const PAD_SLOT_COUNT = PAD_SLOTS.length;
export const edgeInfo = (edge: number) => edgeOf(CHAMBER_POINTS, edge);
