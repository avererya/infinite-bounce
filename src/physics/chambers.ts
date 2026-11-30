import { CONFIG } from '../core/config';

/**
 * Data-driven chamber system (v0.3). A chamber is plain data: an outline, a dispenser, pad slots and an unlock rule.
 * Every chamber shares the same physics, economy, merge and permanent-progression systems; only the geometry differs.
 * World space is always CONFIG.physics.width × height (400 × 620), y down, outlines clockwise on screen.
 */

export interface Pt { x: number; y: number }

export const WALL_THICKNESS = 60;
export const PAD_THICKNESS = 7;
/** how far a pad protrudes inward past the wall surface */
export const PAD_PROTRUSION = 3;
/** clear space left between a pad end and the corner of its wall, and between neighbouring pads on the same wall (px) */
export const PAD_GAP = 4;
export const WORLD_W = CONFIG.physics.width;
export const WORLD_H = CONFIG.physics.height;
const MID_X = WORLD_W / 2;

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

/** [edge, distance of the pad's start from the edge's first point (px), pad length (px)] */
export type PadSpec = [edge: number, start: number, length: number];

export interface ChamberDef {
  /** stable identifier, persisted in saves — never rename */
  id: string;
  name: string;
  description: string;
  /** completed Rebirths required before the chamber can be chosen */
  unlock: number;
  points: Pt[];
  dispenser: Pt;
  /** pads on the centre line and on the RIGHT half; the left half is mirrored automatically, order is bottom-up */
  pads?: PadSpec[];
  /** explicit slots with names in purchase order (used where an order was approved before the chamber system existed) */
  explicit?: Array<[edge: number, start: number, length: number, name: string]>;
  /** rendering */
  accent: string;
}

export interface Chamber {
  id: string;
  name: string;
  description: string;
  unlock: number;
  points: Pt[];
  dispenser: Pt;
  slots: PadSlot[];
  capacity: number;
  accent: string;
}

export function edgeOf(points: Pt[], edge: number) {
  const a = points[edge];
  const b = points[(edge + 1) % points.length];
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  const ux = dx / len, uy = dy / len;
  return { a, b, len, ux, uy, nx: -uy, ny: ux, angle: Math.atan2(dy, dx) };
}

function slotFrom(points: Pt[], [edge, start, length]: PadSpec, index: number, name: string): PadSlot {
  const e = edgeOf(points, edge);
  // pad centre sits so that PAD_PROTRUSION px of the pad pokes into the chamber
  const off = PAD_PROTRUSION - PAD_THICKNESS / 2;
  const along = start + length / 2;
  return {
    index, edge, name,
    cx: e.a.x + e.ux * along + e.nx * off,
    cy: e.a.y + e.uy * along + e.ny * off,
    nx: e.nx, ny: e.ny, angle: e.angle, length,
  };
}

function mirrored(points: Pt[], s: PadSlot): PadSlot {
  const cx = WORLD_W - s.cx;
  let edge = -1, best = Infinity;
  for (let i = 0; i < points.length; i++) {
    const e = edgeOf(points, i);
    if (e.nx * -s.nx + e.ny * s.ny < 0.99) continue; // same inward normal as the mirrored pad
    const d = Math.abs((cx - e.a.x) * e.nx + (s.cy - e.a.y) * e.ny);
    if (d < best) { best = d; edge = i; }
  }
  return { ...s, edge, cx, nx: -s.nx, angle: Math.PI - s.angle };
}

function nameSlot(s: PadSlot): string {
  const centre = Math.abs(s.cx - MID_X) < 0.5;
  const h = s.cy > 440 ? 'Lower' : s.cy > 280 ? 'Middle' : 'Upper';
  return centre ? 'Bottom centre' : `${h} ${s.cx > MID_X ? 'right' : 'left'}`;
}

/** bottom-up purchase order: lowest first; on equal height nearest the centre first, right before left */
function bottomUp(a: PadSlot, b: PadSlot): number {
  const dy = Math.round(b.cy * 2) - Math.round(a.cy * 2);
  if (dy) return dy;
  const da = Math.abs(a.cx - MID_X), db = Math.abs(b.cx - MID_X);
  if (Math.abs(da - db) > 0.5) return da - db;
  return b.cx - a.cx;
}

export function buildChamber(def: ChamberDef): Chamber {
  let slots: PadSlot[];
  if (def.explicit) {
    slots = def.explicit.map(([edge, start, length, name], i) => slotFrom(def.points, [edge, start, length], i, name));
  } else {
    const base = (def.pads ?? []).map((p, i) => slotFrom(def.points, p, i, ''));
    const all: PadSlot[] = [];
    for (const s of base) { all.push(s); if (Math.abs(s.cx - MID_X) > 0.5) all.push(mirrored(def.points, s)); }
    all.sort(bottomUp);
    const seen = new Map<string, number>();
    const total = new Map<string, number>();
    for (const s of all) total.set(nameSlot(s), (total.get(nameSlot(s)) ?? 0) + 1);
    slots = all.map((s, i) => {
      const base = nameSlot(s);
      const k = (seen.get(base) ?? 0) + 1; seen.set(base, k);
      return { ...s, index: i, name: (total.get(base) ?? 1) > 1 ? `${base} ${k}` : base };
    });
  }
  return { id: def.id, name: def.name, description: def.description, unlock: def.unlock, points: def.points, dispenser: def.dispenser, slots, capacity: slots.length, accent: def.accent };
}

// ---------- chamber definitions ----------
const DISP: Pt = { x: CONFIG.physics.dispenserX, y: CONFIG.physics.dispenserY };

// The Funnel (v0.2.2 geometry and its approved 11-pad order, unchanged)
const FUNNEL_POINTS: Pt[] = [
  { x: 20, y: 40 }, { x: 380, y: 40 }, { x: 380, y: 360 }, { x: 262, y: 560 }, { x: 138, y: 560 }, { x: 20, y: 360 },
];
const DIAG_LEN = 232.2; const DIAG_PAD = 110; const WALL_PAD = 100; const BOTTOM_PAD = 112;
const FUNNEL_SLOTS: ChamberDef['explicit'] = [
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

// The Bowl: ellipse (rx 180, ry 250) approximated by 11 equal-angle segments below two straight upper walls.
const BOWL_SEGS = 11;
const BOWL_ARC: Pt[] = Array.from({ length: BOWL_SEGS + 1 }, (_, k) => {
  const th = (k * Math.PI) / BOWL_SEGS;
  return { x: +(200 + 180 * Math.cos(th)).toFixed(3), y: +(300 + 250 * Math.sin(th)).toFixed(3) };
});
const BOWL_POINTS: Pt[] = [{ x: 20, y: 40 }, { x: 380, y: 40 }, ...BOWL_ARC];
/** arc segment k (0 = just below the right wall) is edge k + 2; pads fill each segment minus a gap at both ends */
const bowlPads = (): PadSpec[] => {
  const out: PadSpec[] = [];
  for (let k = 0; k <= 5; k++) { // k = 5 is the centre segment (its mirror is itself)
    const len = edgeOf(BOWL_POINTS, k + 2).len;
    out.push([k + 2, PAD_GAP, len - 2 * PAD_GAP]);
  }
  out.push([1, 260 - PAD_GAP - 100, 100], [1, 260 - 2 * PAD_GAP - 200, 100]);
  return out;
};

export const CHAMBER_DEFS: ChamberDef[] = [
  {
    id: 'box', name: 'The Box', unlock: 0, accent: '#6fa8ff',
    description: 'A plain rectangle with a flat floor. Balls are not funnelled anywhere: fill the floor first, then climb the walls.',
    points: [{ x: 20, y: 40 }, { x: 380, y: 40 }, { x: 380, y: 560 }, { x: 20, y: 560 }], dispenser: DISP,
    pads: [
      [2, 147, 66], [2, 77, 66], [2, 7, 66], // bottom: centre, right of centre, far right (left half mirrored)
      [1, 400, 100], [1, 296, 100], [1, 192, 100], [1, 88, 100], // right wall, lowest → highest
    ],
  },
  {
    id: 'funnel', name: 'The Funnel', unlock: 1, accent: '#ffb347',
    description: 'The original tapered chamber: angled lower walls feed balls toward the bottom pad.',
    points: FUNNEL_POINTS, dispenser: DISP, explicit: FUNNEL_SLOTS,
  },
  {
    id: 'bowl', name: 'The Bowl', unlock: 3, accent: '#4be3b0',
    description: 'A smooth curved floor made of eleven short segments. Balls roll toward the middle and keep bouncing in a wide arc.',
    points: BOWL_POINTS, dispenser: DISP, pads: bowlPads(),
  },
  {
    id: 'hexagon', name: 'The Hexagon', unlock: 5, accent: '#c277ff',
    description: 'Six sides with pointed left and right corners. The lower slopes throw balls back toward the centre.',
    points: [{ x: 120, y: 40 }, { x: 280, y: 40 }, { x: 380, y: 300 }, { x: 280, y: 560 }, { x: 120, y: 560 }, { x: 20, y: 300 }],
    dispenser: DISP,
    pads: [[3, 58, 44], [3, 10, 44], [2, 278.6 - 4 - 82, 82], [2, 278.6 - 8 - 164, 82], [2, 278.6 - 12 - 246, 82]],
  },
  {
    id: 'diamond', name: 'The Diamond', unlock: 10, accent: '#5ee6ff',
    description: 'Tall angled sides narrowing to short flat ends. Balls spend a lot of time on the long lower slopes.',
    points: [{ x: 170, y: 40 }, { x: 230, y: 40 }, { x: 380, y: 300 }, { x: 230, y: 560 }, { x: 170, y: 560 }, { x: 20, y: 300 }],
    dispenser: DISP,
    pads: [[3, 4, 52], [2, 300.2 - 4 - 66, 66], [2, 300.2 - 8 - 132, 66], [2, 300.2 - 12 - 198, 66], [2, 300.2 - 16 - 264, 66]],
  },
  {
    id: 'hourglass', name: 'The Hourglass', unlock: 15, accent: '#ff7ab6',
    description: 'A narrow waist joins a wide upper and lower chamber. Balls are caught on the upper slopes, drop through the waist and land on a wide floor.',
    points: [
      { x: 20, y: 40 }, { x: 380, y: 40 }, { x: 380, y: 170 }, { x: 235, y: 300 }, { x: 380, y: 430 },
      { x: 380, y: 560 }, { x: 20, y: 560 }, { x: 20, y: 430 }, { x: 165, y: 300 }, { x: 20, y: 170 },
    ],
    dispenser: DISP,
    pads: [
      [5, 147, 66], [5, 77, 66], [5, 7, 66], // floor (edge 5 runs right → left along y = 560)
      [4, 26, 100], // lower right wall
      [2, 8, 85], [2, 97, 85], // upper-right slope, toward the waist
    ],
  },
  {
    id: 'tower', name: 'The Tower', unlock: 25, accent: '#ffe066',
    description: 'A tall, narrow shaft. Balls cannot spread out, so they bounce straight up and down past a stack of wall pads.',
    points: [{ x: 110, y: 40 }, { x: 290, y: 40 }, { x: 290, y: 560 }, { x: 110, y: 560 }], dispenser: DISP,
    pads: [
      [2, 64, 52], [2, 8, 52], // floor: centre and right of centre (edge 2 runs right → left)
      [1, 520 - 12 - 90, 90], [1, 520 - 12 - 184, 90], [1, 520 - 12 - 278, 90], [1, 520 - 12 - 372, 90], [1, 520 - 12 - 466, 90],
    ],
  },
  {
    id: 'trapezoid', name: 'The Trapezoid', unlock: 40, accent: '#ff8a5e',
    description: 'Narrow at the top and wide at the bottom. The leaning walls make balls glance off sideways before settling on the wide floor.',
    points: [{ x: 100, y: 40 }, { x: 300, y: 40 }, { x: 380, y: 560 }, { x: 20, y: 560 }], dispenser: DISP,
    pads: [[2, 147, 66], [2, 77, 66], [2, 7, 66], [1, 526.3 - 4 - 100, 100], [1, 526.3 - 8 - 200, 100]],
  },
  {
    id: 'octagon', name: 'The Octagon', unlock: 50, accent: '#a0ff7a',
    description: 'Eight sides: a wide floor, angled lower corners and tall straight walls. Corner shots feed pads on every side.',
    points: [
      { x: 120, y: 40 }, { x: 280, y: 40 }, { x: 380, y: 140 }, { x: 380, y: 460 },
      { x: 280, y: 560 }, { x: 120, y: 560 }, { x: 20, y: 460 }, { x: 20, y: 140 },
    ],
    dispenser: DISP,
    pads: [
      [4, 58, 44], [4, 10, 44], // floor (edge 4 runs right → left along y = 560)
      [3, 141.4 - 4 - 58, 58], [3, 141.4 - 8 - 116, 58], // lower-right diagonal
      [2, 320 - 4 - 96, 96], [2, 320 - 8 - 192, 96], [2, 320 - 12 - 288, 96], // right wall
    ],
  },
];

export const CHAMBERS: Chamber[] = CHAMBER_DEFS.map(buildChamber);
export const DEFAULT_CHAMBER = 'box';
/** the chamber every pre-v0.3 save was playing in */
export const LEGACY_CHAMBER = 'funnel';

const byId = new Map(CHAMBERS.map((c) => [c.id, c]));
export function getChamber(id: string): Chamber { return byId.get(id) ?? byId.get(DEFAULT_CHAMBER)!; }
export function isChamberId(id: unknown): id is string { return typeof id === 'string' && byId.has(id); }
