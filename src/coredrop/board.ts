import Matter from 'matter-js';
import { mulberry32 } from '../physics/rng';

/**
 * Core Drop: the Rebirth bonus board (a small Plinko-style peg board).
 *
 * Everything here is a PURE, isolated simulation: its own Matter engine, its own fixed logical coordinate system, its own constants.
 * Nothing from the main machine (gravity upgrades, Gravity Surge, ball tier, minimum rebound, chamber, pads, abilities…) is read.
 * The outcome is decided only by the physics of one ball released at a committed position with a committed seed. Nothing is
 * pre-selected, weighted or steered: the slot is whichever slot the simulated ball physically falls into.
 */

const { Engine, Bodies, Body, Composite, Events } = Matter;

/** bonus per slot, left to right */
export const SLOT_BONUS = [0.10, 0.07, 0.04, 0.02, 0.04, 0.07, 0.10] as const;
/** the four distinct bonuses, ascending */
export const BONUS_LEVELS = [0.02, 0.04, 0.07, 0.10] as const;
export type BonusLevel = (typeof BONUS_LEVELS)[number];
export const MIN_BONUS: BonusLevel = 0.02;

/**
 * Board geometry version stored with each Core Drop transaction. Bump it (and keep the old spec reachable) whenever BOARD changes, so a
 * drop committed on one geometry is never replayed on another.
 */
export const BOARD_VERSION = 1;

export interface BoardSpec {
  /** logical board size (physics units; rendering scales this to the viewport) */
  width: number;
  height: number;
  ballRadius: number;
  pegRadius: number;
  rows: number;
  /** y of the first peg row */
  rowTop: number;
  rowGap: number;
  /** horizontal distance between pegs of one row */
  pegGap: number;
  /** slot widths, left to right (sum = width) */
  slotWidths: number[];
  /** y of the top of the slot dividers (a ball whose centre is below dividerTop + ballRadius has landed) */
  dividerTop: number;
  dividerThickness: number;
  /** y of the release point (ball centre) */
  releaseY: number;
  /** the player may place the ball anywhere within ± this distance of the centre */
  releaseHalfRange: number;
  /** half-pegs mounted on both side walls on odd rows (deflect balls that slide down a wall back into the field) */
  wallBumpers: boolean;
  /** px/s² */
  gravity: number;
  restitution: number;
  pegRestitution: number;
  frictionAir: number;
  /** seeded release variation: initial sideways speed uniform in ±jitterVx px/s, position offset uniform in ±jitterX px */
  jitterVx: number;
  jitterX: number;
  /** initial downward speed, px/s */
  releaseVy: number;
}

/**
 * Final board (chosen from scripts/coredrop-tune.ts; measurements in docs/REPORT-core-drop.md).
 * DO NOT change without re-running the benchmark: every value here moves the reward distribution.
 */
export const BOARD: BoardSpec = {
  width: 300,
  height: 420,
  ballRadius: 7,
  pegRadius: 3.5,
  rows: 7,
  rowTop: 92,
  rowGap: 34,
  pegGap: 40,
  slotWidths: [25, 37, 40, 96, 40, 37, 25],
  dividerTop: 334,
  dividerThickness: 4,
  releaseY: 40,
  releaseHalfRange: 50,
  wallBumpers: true,
  gravity: 238,
  restitution: 0.53,
  pegRestitution: 0.53,
  frictionAir: 0.028,
  jitterVx: 24,
  jitterX: 1.5,
  releaseVy: 0,
};

export const PHYS = {
  /** fixed physics step (s) */
  step: 1 / 120,
  /** hard limit on a drop's simulated duration; past this the drop settles with the minimum bonus (fallback) */
  maxSeconds: 15,
  /** a ball slower than this (px/s) for stuckSeconds is considered stuck */
  stuckSpeed: 10,
  stuckSeconds: 0.8,
  /** recovery nudge: random (seeded) direction, bounded magnitude, px/s */
  recoverMin: 50,
  recoverMax: 90,
  maxSpeed: 900,
  /**
   * Internal physics scale: board units × scale = Matter pixels. Matter treats contacts slower than ~120 px/s (at 120 Hz) as resting
   * and ignores restitution; a small logical board would sit entirely in that regime. Scaling lengths and gravity together keeps
   * the motion (and times) identical in board units while every bounce is a real bounce.
   */
  scale: 4,
  /** frames recorded for playback: one every N steps */
  recordEvery: 2,
} as const;

export interface Peg { x: number; y: number }
export interface Divider { x: number }

export interface BoardGeometry {
  spec: BoardSpec;
  pegs: Peg[];
  /** x of each divider between slots (slot i spans edges[i]..edges[i+1]) */
  edges: number[];
  releaseMin: number;
  releaseMax: number;
}

export function geometry(spec: BoardSpec = BOARD): BoardGeometry {
  const pegs: Peg[] = [];
  const cx = spec.width / 2;
  const minGap = spec.ballRadius * 2 + 3; // never leave a gap the ball could wedge into
  for (let r = 0; r < spec.rows; r++) {
    const y = spec.rowTop + r * spec.rowGap;
    const off = r % 2 === 0 ? 0 : spec.pegGap / 2;
    for (let k = -10; k <= 10; k++) {
      const x = cx + off + k * spec.pegGap;
      const wallGap = Math.min(x, spec.width - x) - spec.pegRadius;
      if (wallGap < minGap) continue; // too close to a wall: would make a ball trap (or sit outside the board)
      pegs.push({ x, y });
    }
    if (spec.wallBumpers && r % 2 === 1) { pegs.push({ x: 0, y }); pegs.push({ x: spec.width, y }); }
  }
  const edges = [0];
  for (const w of spec.slotWidths) edges.push(edges[edges.length - 1] + w);
  return { spec, pegs, edges, releaseMin: cx - spec.releaseHalfRange, releaseMax: cx + spec.releaseHalfRange };
}

export function clampRelease(x: number, g: BoardGeometry = geometry()): number {
  if (!Number.isFinite(x)) return g.spec.width / 2;
  return Math.min(g.releaseMax, Math.max(g.releaseMin, x));
}

/** slot index whose landing area contains x */
export function slotAt(x: number, g: BoardGeometry): number {
  for (let i = 0; i < g.edges.length - 1; i++) if (x < g.edges[i + 1]) return i;
  return g.edges.length - 2;
}

export interface DropOutcome {
  /** landing slot (0..6), or -1 when the drop fell back */
  slot: number;
  /** bonus fraction awarded (fallback = MIN_BONUS) */
  bonus: BonusLevel;
  /** simulated seconds from release to landing (or to the limit) */
  seconds: number;
  recoveries: number;
  fallback: boolean;
  escaped: boolean;
  /** board x where the ball crossed the landing line */
  landX?: number;
  /** recorded ball positions (x, y pairs), one per PHYS.recordEvery steps; only when record = true */
  frames?: number[];
  /** peg contacts: [frameIndex, pegIndex] pairs; only when record = true */
  hits?: number[];
}

interface Tagged extends Matter.Body { cdPeg?: number }

/**
 * Simulate one drop. Deterministic for (spec, releaseX, seed): the same arguments always produce the same slot, trajectory and
 * recoveries. Rendering, frame rate and viewport size do not take part.
 */
export function simulateDrop(releaseX: number, seed: number, opts: { record?: boolean; spec?: BoardSpec; /** tuning only: no slot dividers, report the landing x */ probe?: boolean; /** diagnostics: called at each recovery nudge */ onRecover?: (x: number, y: number, t: number) => void } = {}): DropOutcome {
  const spec = opts.spec ?? BOARD;
  const g = geometry(spec);
  const rng = mulberry32(seed >>> 0);
  const engine = Engine.create({ enableSleeping: false });
  engine.gravity.x = 0;
  engine.gravity.y = 1;
  const S = PHYS.scale;
  engine.gravity.scale = (spec.gravity * S) / 1e6;
  engine.positionIterations = 8;
  engine.velocityIterations = 6;
  const W = spec.width * S, H = spec.height * S, T = 40 * S;
  const statics: Matter.Body[] = [
    Bodies.rectangle(-T / 2, H / 2, T, H * 3, { isStatic: true, restitution: 0.3, friction: 0 }),
    Bodies.rectangle(W + T / 2, H / 2, T, H * 3, { isStatic: true, restitution: 0.3, friction: 0 }),
    Bodies.rectangle(W / 2, H + T / 2, W + 2 * T, T, { isStatic: true, restitution: 0, friction: 0.5 }),
    Bodies.rectangle(W / 2, -H - T / 2, W + 2 * T, T, { isStatic: true, restitution: 0.2, friction: 0 }),
  ];
  g.pegs.forEach((p, i) => {
    const b = Bodies.circle(p.x * S, p.y * S, spec.pegRadius * S, { isStatic: true, restitution: spec.pegRestitution, friction: 0 }) as Tagged;
    b.cdPeg = i;
    statics.push(b);
  });
  const dTop = spec.dividerTop * S, dh = H - dTop, dw = spec.dividerThickness * S;
  for (let i = 1; i < (opts.probe ? 0 : g.edges.length - 1); i++) {
    const x = g.edges[i] * S;
    statics.push(Bodies.rectangle(x, dTop + dh / 2, dw, dh, { isStatic: true, restitution: 0.1, friction: 0 }));
    statics.push(Bodies.circle(x, dTop, dw / 2, { isStatic: true, restitution: 0.3, friction: 0 }));
  }
  Composite.add(engine.world, statics);

  const x0 = clampRelease(releaseX, g) + (rng() * 2 - 1) * spec.jitterX;
  const ball = Bodies.circle(x0 * S, spec.releaseY * S, spec.ballRadius * S, {
    restitution: spec.restitution, friction: 0, frictionStatic: 0, frictionAir: spec.frictionAir, inertia: Infinity, slop: 0.02,
  });
  Body.setVelocity(ball, { x: ((rng() * 2 - 1) * spec.jitterVx * S) / 60, y: (spec.releaseVy * S) / 60 });
  Composite.add(engine.world, ball);

  const frames: number[] | undefined = opts.record ? [] : undefined;
  const hits: number[] | undefined = opts.record ? [] : undefined;
  let stepIdx = 0;
  if (hits) {
    Events.on(engine, 'collisionStart', (ev) => {
      for (const p of (ev as Matter.IEventCollision<Matter.Engine>).pairs) {
        const o = (p.bodyA === ball ? p.bodyB : p.bodyA) as Tagged;
        if (o.cdPeg !== undefined) hits.push(Math.floor(stepIdx / PHYS.recordEvery), o.cdPeg);
      }
    });
  }

  const maxSteps = Math.ceil(PHYS.maxSeconds / PHYS.step);
  const landY = spec.dividerTop + spec.ballRadius;
  let slow = 0, recoveries = 0;
  let result: DropOutcome | null = null;
  for (stepIdx = 0; stepIdx < maxSteps; stepIdx++) {
    Engine.update(engine, PHYS.step * 1000);
    const v = ball.velocity;
    let sp = (Math.hypot(v.x, v.y) * 60) / S; // board units / s
    if (sp > PHYS.maxSpeed) { Body.setVelocity(ball, { x: (v.x * PHYS.maxSpeed) / sp, y: (v.y * PHYS.maxSpeed) / sp }); sp = PHYS.maxSpeed; }
    const p = { x: ball.position.x / S, y: ball.position.y / S };
    if (frames && stepIdx % PHYS.recordEvery === 0) frames.push(round2(p.x), round2(p.y));
    const t = (stepIdx + 1) * PHYS.step;
    if (!Number.isFinite(p.x + p.y) || p.x < -spec.ballRadius || p.x > spec.width + spec.ballRadius || p.y > spec.height + spec.ballRadius || p.y < -spec.height) {
      result = { slot: -1, bonus: MIN_BONUS, seconds: t, recoveries, fallback: true, escaped: true };
      break;
    }
    if (p.y >= landY) {
      const slot = slotAt(p.x, g);
      result = { slot, bonus: SLOT_BONUS[slot] as BonusLevel, seconds: t, recoveries, fallback: false, escaped: false, landX: p.x };
      break;
    }
    slow = sp < PHYS.stuckSpeed ? slow + PHYS.step : 0;
    if (slow >= PHYS.stuckSeconds) {
      // genuinely stuck: a small bounded nudge in a seeded random direction (never aimed at a slot, not player-controlled)
      opts.onRecover?.(p.x, p.y, t);
      const dir = rng() < 0.5 ? -1 : 1;
      const mag = PHYS.recoverMin + rng() * (PHYS.recoverMax - PHYS.recoverMin);
      Body.setVelocity(ball, { x: (dir * mag * S) / 60, y: (-0.6 * mag * S) / 60 });
      recoveries++;
      slow = 0;
    }
  }
  if (!result) result = { slot: -1, bonus: MIN_BONUS, seconds: PHYS.maxSeconds, recoveries, fallback: true, escaped: false };
  if (frames) {
    // settle animation inside the committed slot (presentation only: the result above is final)
    if (result.slot >= 0) {
      const bx = ball.position.x / S, by = ball.position.y / S;
      const lx = Math.min(g.edges[result.slot + 1] - spec.ballRadius - 2, Math.max(g.edges[result.slot] + spec.ballRadius + 2, bx));
      const sx = bx, sy = by, ty = spec.height - spec.ballRadius;
      const n = 18;
      for (let i = 1; i <= n; i++) { const k = i / n, e = 1 - (1 - k) * (1 - k); frames.push(round2(sx + (lx - sx) * e), round2(sy + (ty - sy) * e)); }
    }
    result.frames = frames;
    result.hits = hits;
  }
  Composite.clear(engine.world, false);
  Engine.clear(engine);
  return result;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** bonus level for a slot (−1 = fallback) */
export function bonusForSlot(slot: number): BonusLevel {
  return slot >= 0 && slot < SLOT_BONUS.length ? (SLOT_BONUS[slot] as BonusLevel) : MIN_BONUS;
}
