import Matter from 'matter-js';
import { CONFIG } from '../core/config';
import type { BallData } from '../core/state';
import { DEFAULT_CHAMBER, PAD_THICKNESS, WALL_THICKNESS, WORLD_H, WORLD_W, edgeOf, getChamber, type Chamber } from './chambers';
import type { Rng } from './rng';

const { Engine, Bodies, Body, Composite, Events } = Matter;
const P = CONFIG.physics;
/** Matter velocity units are px per 1/60 s */
const V = 60;

export interface PhysBall {
  id: number;
  tier: number;
  body: Matter.Body;
  /** consecutive seconds below stuckSpeed / lowEnergySpeed */
  slowTime: number;
  lowTime: number;
  /** trail ring buffer (x,y pairs) */
  trail: Float32Array;
  trailHead: number;
  trailCount: number;
  recycles: number;
}

export interface PadHit { ballId: number; tier: number; slot: number; x: number; y: number; speed: number }

export interface WorldOptions {
  rng: Rng;
  /** chamber geometry (default: The Box) */
  chamber?: Chamber;
  recordTrails?: boolean;
  onPadHit?: (hit: PadHit) => void;
  onRecycle?: (ballId: number, reason: 'stuck' | 'low-energy' | 'escaped') => void;
}

interface Tagged extends Matter.Body { ibKind?: 'ball' | 'pad' | 'wall'; ibId?: number }

export class PhysicsWorld {
  readonly engine: Matter.Engine;
  readonly balls = new Map<number, PhysBall>();
  private padBodies: Tagged[] = [];
  private activePads = 0;
  private acc = 0;
  time = 0;
  bouncePower = 1;
  stepsLastFrame = 0;
  totalRecycles = 0;
  /** diagnostics: ball–ceiling (top wall, edge 0) collision starts */
  ceilingHits = 0;
  private cooldown = new Map<number, number>();
  /** last time each ball was paid by ANY pad (blocks double payouts where two pads meet) */
  private lastAnyPad = new Map<number, number>();
  private pending: Array<{ ball: PhysBall; slot: number }> = [];
  private rng: Rng;
  private opts: WorldOptions;
  readonly chamber: Chamber;

  constructor(opts: WorldOptions) {
    this.opts = opts;
    this.rng = opts.rng;
    this.chamber = opts.chamber ?? getChamber(DEFAULT_CHAMBER);
    this.engine = Engine.create({ enableSleeping: false });
    this.engine.gravity.x = 0;
    this.engine.gravity.y = 1;
    this.engine.gravity.scale = P.gravity / 1e6; // px/ms^2
    this.engine.positionIterations = 6;
    this.engine.velocityIterations = 4;
    this.buildWalls();
    this.buildPads();
    Events.on(this.engine, 'collisionStart', (ev) => this.onCollision(ev as Matter.IEventCollision<Matter.Engine>));
    Events.on(this.engine, 'collisionActive', (ev) => this.onActive(ev as Matter.IEventCollision<Matter.Engine>));
    Events.on(this.engine, 'afterUpdate', () => this.applyKicks());
  }

  private buildWalls() {
    const walls: Matter.Body[] = [];
    for (let i = 0; i < this.chamber.points.length; i++) {
      const e = edgeOf(this.chamber.points, i);
      const mx = (e.a.x + e.b.x) / 2 - e.nx * (WALL_THICKNESS / 2);
      const my = (e.a.y + e.b.y) / 2 - e.ny * (WALL_THICKNESS / 2);
      const w = Bodies.rectangle(mx, my, e.len + WALL_THICKNESS, WALL_THICKNESS, {
        isStatic: true, angle: e.angle, restitution: P.wallRestitution, friction: 0.02, label: 'wall',
      }) as Tagged;
      w.ibKind = 'wall';
      w.ibId = i;
      walls.push(w);
    }
    Composite.add(this.engine.world, walls);
  }

  private buildPads() {
    this.padBodies = this.chamber.slots.map((s) => {
      const b = Bodies.rectangle(s.cx, s.cy, s.length, PAD_THICKNESS, {
        isStatic: true, angle: s.angle, restitution: P.padRestitution, friction: 0, label: 'pad',
        chamfer: { radius: 2 },
      }) as Tagged;
      b.ibKind = 'pad';
      b.ibId = s.index;
      return b;
    });
  }

  // ----- pads -----
  setPadCount(n: number) {
    n = Math.max(0, Math.min(this.chamber.slots.length, n));
    for (let i = 0; i < this.chamber.slots.length; i++) {
      const has = Composite.get(this.engine.world, this.padBodies[i].id, 'body') != null;
      if (i < n && !has) Composite.add(this.engine.world, this.padBodies[i]);
      else if (i >= n && has) Composite.remove(this.engine.world, this.padBodies[i]);
    }
    this.activePads = n;
  }
  get padCount() { return this.activePads; }

  // ----- balls -----
  spawnBall(id: number, tier: number, at?: { x: number; y: number; vx: number; vy: number }): PhysBall {
    const r = this.rng;
    const x = at?.x ?? this.chamber.dispenser.x + (r() - 0.5) * 24;
    const y = at?.y ?? this.chamber.dispenser.y;
    const body = Bodies.circle(x, y, CONFIG.balls.radius, {
      restitution: P.ballRestitution + (r() - 0.5) * 0.06, // controlled variation
      friction: 0, frictionStatic: 0, frictionAir: P.ballFrictionAir, density: P.ballDensity,
      slop: 0.02, label: 'ball',
    }) as Tagged;
    body.ibKind = 'ball'; body.ibId = id;
    const vx = at?.vx ?? (r() - 0.5) * P.dispenserVx;
    const vy = at?.vy ?? 60 + r() * 60;
    Body.setVelocity(body, { x: vx / V, y: vy / V });
    Composite.add(this.engine.world, body);
    const len = P.trailLength;
    const ball: PhysBall = {
      id, tier, body, slowTime: 0, lowTime: 0, recycles: 0,
      trail: new Float32Array(len * 2), trailHead: 0, trailCount: 0,
    };
    this.balls.set(id, ball);
    return ball;
  }

  removeBall(id: number) {
    const b = this.balls.get(id);
    if (!b) return;
    Composite.remove(this.engine.world, b.body);
    this.balls.delete(id);
    this.lastAnyPad.delete(id);
  }

  /** Reconcile physics bodies with the authoritative ball list. */
  syncBalls(list: BallData[]) {
    const ids = new Set(list.map((b) => b.id));
    for (const id of [...this.balls.keys()]) if (!ids.has(id)) this.removeBall(id);
    for (const b of list) {
      const ex = this.balls.get(b.id);
      if (ex) ex.tier = b.tier; else this.spawnBall(b.id, b.tier);
    }
  }

  /** Replace two balls with one at their midpoint (merge animation continuity). */
  mergeBodies(a: number, b: number, newId: number, tier: number) {
    const A = this.balls.get(a), B = this.balls.get(b);
    let at: { x: number; y: number; vx: number; vy: number } | undefined;
    if (A && B) {
      at = {
        x: (A.body.position.x + B.body.position.x) / 2,
        y: (A.body.position.y + B.body.position.y) / 2,
        vx: ((A.body.velocity.x + B.body.velocity.x) / 2) * V,
        vy: ((A.body.velocity.y + B.body.velocity.y) / 2) * V,
      };
    }
    this.removeBall(a); this.removeBall(b);
    return this.spawnBall(newId, tier, at);
  }

  recycle(ball: PhysBall, reason: 'stuck' | 'low-energy' | 'escaped') {
    const r = this.rng;
    Body.setPosition(ball.body, { x: this.chamber.dispenser.x + (r() - 0.5) * 30, y: this.chamber.dispenser.y });
    Body.setVelocity(ball.body, { x: ((r() - 0.5) * P.recycleVx) / V, y: (80 + r() * 80) / V });
    Body.setAngularVelocity(ball.body, 0);
    ball.slowTime = 0; ball.lowTime = 0; ball.trailCount = 0;
    ball.recycles++; this.totalRecycles++;
    this.opts.onRecycle?.(ball.id, reason);
  }

  // ----- collisions -----
  private onCollision(ev: Matter.IEventCollision<Matter.Engine>) {
    for (const pair of ev.pairs) {
      const a = pair.bodyA as Tagged, b = pair.bodyB as Tagged;
      let ballBody: Tagged | null = null, pad: Tagged | null = null;
      if (a.ibKind === 'ball' && b.ibKind === 'pad') { ballBody = a; pad = b; }
      else if (b.ibKind === 'ball' && a.ibKind === 'pad') { ballBody = b; pad = a; }
      if (!ballBody || !pad) {
        // diagnostics only: count ball–ceiling collisions
        const w = a.ibKind === 'wall' ? a : b.ibKind === 'wall' ? b : null;
        if (w && w.ibId === 0 && (a.ibKind === 'ball' || b.ibKind === 'ball')) this.ceilingHits++;
        continue; // ball-ball and ball-wall never pay
      }
      const ball = this.balls.get(ballBody.ibId!);
      if (!ball) continue;
      const slot = pad.ibId!;
      const s = this.chamber.slots[slot];
      // approach speed INTO the pad (pre-solve velocity); resting contact is ~0
      const approach = -(ballBody.velocity.x * s.nx + ballBody.velocity.y * s.ny) * V;
      if (approach < P.minHitSpeed) continue;
      const key = ball.id * 64 + slot;
      const last = this.cooldown.get(key);
      if (last !== undefined && this.time - last < P.hitCooldown) continue;
      const any = this.lastAnyPad.get(ball.id);
      if (any !== undefined && this.time - any < P.crossPadCooldown) continue;
      this.cooldown.set(key, this.time);
      this.lastAnyPad.set(ball.id, this.time);
      this.pending.push({ ball, slot });
      this.opts.onPadHit?.({ ballId: ball.id, tier: ball.tier, slot, x: ballBody.position.x, y: ballBody.position.y, speed: approach });
    }
  }

  /**
   * Resting/persistent contact: pays NOTHING, but an energized pad pops a slow ball back into play
   * so piles can't sit on a pad forever. Its fall back onto the pad is a normal (paid) impact.
   */
  private onActive(ev: Matter.IEventCollision<Matter.Engine>) {
    for (const pair of ev.pairs) {
      const a = pair.bodyA as Tagged, b = pair.bodyB as Tagged;
      let ballBody: Tagged | null = null, pad: Tagged | null = null;
      if (a.ibKind === 'ball' && b.ibKind === 'pad') { ballBody = a; pad = b; }
      else if (b.ibKind === 'ball' && a.ibKind === 'pad') { ballBody = b; pad = a; }
      if (!ballBody || !pad) continue;
      if (Math.hypot(ballBody.velocity.x, ballBody.velocity.y) * V > P.restKickSpeed) continue;
      const ball = this.balls.get(ballBody.ibId!);
      if (!ball) continue;
      const key = ball.id * 64 + pad.ibId! + 1e7;
      const last = this.cooldown.get(key);
      if (last !== undefined && this.time - last < P.restKickInterval) continue;
      this.cooldown.set(key, this.time);
      this.pending.push({ ball, slot: pad.ibId! });
    }
  }

  /** Energized bounce: extra kick along the pad normal with slight random jitter. */
  private applyKicks() {
    if (this.pending.length === 0) return;
    const power = Math.min(P.maxBouncePower, this.bouncePower);
    for (const { ball, slot } of this.pending) {
      const s = this.chamber.slots[slot];
      const j = (this.rng() - 0.5) * 2 * P.padKickJitter;
      const c = Math.cos(j), sn = Math.sin(j);
      const nx = s.nx * c - s.ny * sn, ny = s.nx * sn + s.ny * c;
      const kick = (P.padKick * power) / V;
      this.limit(ball.body, ball.body.velocity.x + nx * kick, ball.body.velocity.y + ny * kick);
    }
    this.pending.length = 0;
  }

  private limit(body: Matter.Body, vx: number, vy: number) {
    const max = P.maxSpeed / V;
    const sp = Math.hypot(vx, vy);
    if (sp > max) { vx *= max / sp; vy *= max / sp; }
    Body.setVelocity(body, { x: vx, y: vy });
  }

  // ----- stepping -----
  /** Advance by real dt (seconds) using a fixed-timestep accumulator. */
  step(dt: number) {
    this.acc += Math.min(dt, 0.25);
    let n = 0;
    while (this.acc >= P.fixedStep && n < P.maxStepsPerFrame) {
      this.fixedStep();
      this.acc -= P.fixedStep;
      n++;
    }
    if (n >= P.maxStepsPerFrame) this.acc = 0; // drop backlog rather than spiral
    this.stepsLastFrame = n;
    if (this.opts.recordTrails) this.recordTrails();
  }

  private fixedStep() {
    Engine.update(this.engine, P.fixedStep * 1000);
    this.time += P.fixedStep;
    const maxV = P.maxSpeed / V;
    for (const ball of this.balls.values()) {
      const body = ball.body;
      const p = body.position;
      const sp = Math.hypot(body.velocity.x, body.velocity.y);
      if (sp > maxV) this.limit(body, body.velocity.x, body.velocity.y);
      if (p.x < -20 || p.x > WORLD_W + 20 || p.y < -40 || p.y > WORLD_H + 20 || !Number.isFinite(p.x + p.y)) {
        this.recycle(ball, 'escaped');
        continue;
      }
      const speed = sp * V;
      ball.slowTime = speed < P.stuckSpeed ? ball.slowTime + P.fixedStep : 0;
      ball.lowTime = speed < P.lowEnergySpeed ? ball.lowTime + P.fixedStep : 0;
      if (ball.slowTime > P.stuckSeconds) this.recycle(ball, 'stuck');
      else if (ball.lowTime > P.lowEnergySeconds) this.recycle(ball, 'low-energy');
    }
    // keep the cooldown map from growing without bound
    if (this.cooldown.size > 4096) {
      for (const [k, t] of this.cooldown) if (this.time - t > 5) this.cooldown.delete(k);
    }
  }

  private recordTrails() {
    const len = P.trailLength;
    for (const b of this.balls.values()) {
      b.trail[b.trailHead * 2] = b.body.position.x;
      b.trail[b.trailHead * 2 + 1] = b.body.position.y;
      b.trailHead = (b.trailHead + 1) % len;
      if (b.trailCount < len) b.trailCount++;
    }
  }

  speedOf(b: PhysBall): number { return Math.hypot(b.body.velocity.x, b.body.velocity.y) * V; }
}
