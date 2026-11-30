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
export const PAD_LENGTH = 56;
/** the starter pad on the bottom flat is wider so the first ball pays out quickly */
export const BOTTOM_PAD_LENGTH = 104;
export const PAD_THICKNESS = 7;
/** how far a pad protrudes inward past the wall surface */
export const PAD_PROTRUSION = 3;

export interface PadSlot {
  index: number;
  edge: number;
  cx: number; cy: number;
  /** unit inward normal */
  nx: number; ny: number;
  /** angle of the pad along the wall (radians) */
  angle: number;
  length: number;
}

/** [edge index, t along edge]. Order = activation order (first = bottom pad). */
const SLOT_DEFS: Array<[number, number]> = [
  [3, 0.5],   // 0 bottom
  [2, 0.5],   // 1 lower right diagonal
  [4, 0.5],   // 2 lower left diagonal
  [1, 0.75],  // 3 right wall, low
  [5, 0.25],  // 4 left wall, low
  [1, 0.25],  // 5 right wall, high
  [5, 0.75],  // 6 left wall, high
  [1, 0.5],   // 7 right wall, middle   (v0.2.1: was a ceiling pad)
  [5, 0.5],   // 8 left wall, middle    (v0.2.1: was a ceiling pad)
  [2, 0.18],  // 9 right diagonal upper
  [4, 0.18],  // 10 left diagonal upper
];

export function edgeInfo(edge: number) {
  const a = CHAMBER_POINTS[edge];
  const b = CHAMBER_POINTS[(edge + 1) % CHAMBER_POINTS.length];
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  const ux = dx / len, uy = dy / len;
  return { a, b, len, ux, uy, nx: -uy, ny: ux, angle: Math.atan2(dy, dx) };
}

export const PAD_SLOTS: PadSlot[] = SLOT_DEFS.map(([edge, t], index) => {
  const e = edgeInfo(edge);
  // center sits so that PAD_PROTRUSION px of the pad pokes into the chamber
  const off = PAD_PROTRUSION - PAD_THICKNESS / 2;
  return {
    index, edge,
    cx: e.a.x + (e.b.x - e.a.x) * t + e.nx * off,
    cy: e.a.y + (e.b.y - e.a.y) * t + e.ny * off,
    nx: e.nx, ny: e.ny, angle: e.angle, length: index === 0 ? BOTTOM_PAD_LENGTH : PAD_LENGTH,
  };
});

export const PAD_SLOT_COUNT = PAD_SLOTS.length;

export const WORLD_W = CONFIG.physics.width;
export const WORLD_H = CONFIG.physics.height;
