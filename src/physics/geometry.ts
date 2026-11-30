import { CONFIG } from '../core/config';

export interface Pt { x: number; y: number }

/** Chamber interior outline, clockwise on screen (y down). World is 400x620. */
export const CHAMBER_POINTS: Pt[] = [
  { x: 20, y: 40 },   // top-left
  { x: 380, y: 40 },  // top-right
  { x: 380, y: 360 }, // right wall bottom
  { x: 262, y: 560 }, // bottom-right
  { x: 138, y: 560 }, // bottom-left
  { x: 20, y: 360 },  // left wall bottom
];

export const WALL_THICKNESS = 60;
export const PAD_THICKNESS = 7;
/** how far a pad protrudes inward past the wall surface */
export const PAD_PROTRUSION = 3;
/** clear space left between a pad end and the corner of its wall, and between neighbouring pads on the same wall (px) */
export const PAD_GAP = 4;

export interface PadSlot {
  index: number;
  edge: number;
  cx: number; cy: number;
  /** unit inward normal */
  nx: number; ny: number;
  /** angle of the pad along the wall (radians) */
  angle: number;
  length: number;
  /** human-readable position (used by the UI and docs) */
  name: string;
}

/**
 * Bottom-up unlock order (v0.2.2). Each entry: [edge, distance of the pad's start from the edge's first point (px), pad length (px), name].
 * Edges (see CHAMBER_POINTS): 1 right wall (top→bottom), 2 lower-right diagonal (top→bottom), 3 bottom flat (right→left),
 * 4 lower-left diagonal (bottom→top), 5 left wall (bottom→top).
 * Pads on a wall are PAD_GAP from the corners and from each other, so adjacent pads sit close without touching.
 */
const DIAG_LEN = 232.2; // |edge 2| = |edge 4|
const DIAG_PAD = 110;
const WALL_PAD = 100;
const BOTTOM_PAD = 112;
const SLOT_DEFS: Array<[number, number, number, string]> = [
  [3, (124 - BOTTOM_PAD) / 2, BOTTOM_PAD, 'Bottom centre'],
  [2, DIAG_LEN - PAD_GAP - DIAG_PAD, DIAG_PAD, 'Lower right angle'],
  [4, PAD_GAP, DIAG_PAD, 'Lower left angle'],
  [2, DIAG_LEN - 2 * PAD_GAP - 2 * DIAG_PAD, DIAG_PAD - 0.4, 'Upper right angle'],
  [4, 2 * PAD_GAP + DIAG_PAD, DIAG_PAD - 0.4, 'Upper left angle'],
  [1, 320 - PAD_GAP - WALL_PAD, WALL_PAD, 'Lower right wall'],
  [5, PAD_GAP, WALL_PAD, 'Lower left wall'],
  [1, 320 - 2 * PAD_GAP - 2 * WALL_PAD, WALL_PAD, 'Middle right wall'],
  [5, 2 * PAD_GAP + WALL_PAD, WALL_PAD, 'Middle left wall'],
  [1, 320 - 3 * PAD_GAP - 3 * WALL_PAD, WALL_PAD, 'Upper right wall'],
  [5, 3 * PAD_GAP + 2 * WALL_PAD, WALL_PAD, 'Upper left wall'],
];

export function edgeInfo(edge: number) {
  const a = CHAMBER_POINTS[edge];
  const b = CHAMBER_POINTS[(edge + 1) % CHAMBER_POINTS.length];
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  const ux = dx / len, uy = dy / len;
  return { a, b, len, ux, uy, nx: -uy, ny: ux, angle: Math.atan2(dy, dx) };
}

export const PAD_SLOTS: PadSlot[] = SLOT_DEFS.map(([edge, start, length, name], index) => {
  const e = edgeInfo(edge);
  // pad centre sits so that PAD_PROTRUSION px of the pad pokes into the chamber
  const off = PAD_PROTRUSION - PAD_THICKNESS / 2;
  const along = start + length / 2;
  return {
    index, edge, name,
    cx: e.a.x + e.ux * along + e.nx * off,
    cy: e.a.y + e.uy * along + e.ny * off,
    nx: e.nx, ny: e.ny, angle: e.angle, length,
  };
});

export const PAD_SLOT_COUNT = PAD_SLOTS.length;

export const WORLD_W = CONFIG.physics.width;
export const WORLD_H = CONFIG.physics.height;
