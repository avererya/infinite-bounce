import { CONFIG } from '../core/config';
import { DEFAULT_CHAMBER, getChamber } from '../physics/chambers';
import { mulberry32 } from '../physics/rng';
import { PhysicsWorld } from '../physics/world';
import { edgeOf } from '../physics/chambers';
import { tierValue } from '../core/config';

export interface Measurement {
  balls: number; pads: number; seconds: number;
  hitsPerSecond: number;
  hitsPerBallPerSecond: number;
  /** share of total hits by pad slot (sums to 1) */
  slotShare: number[];
  meanSpeed: number;
  maxSpeed: number;
  recycles: number;
  recyclesPerBallPerMin: number;
  escaped: number;
  /** fraction of ball-seconds spent nearly stationary */
  slowFraction: number;
  /** wall-clock ms spent per simulated second (physics only) */
  msPerSimSecond: number;
  /** mean height (px) a ball rises between a bounce low point and its apex */
  meanBounceHeight: number;
  /** ball–ceiling collisions per ball per minute */
  ceilingHitsPerBallPerMin: number;
  /** mean ball y as a fraction of chamber height (0 = top, 1 = bottom) */
  meanYFraction: number;
  /** qualifying hits per ball (index = spawn order), over the counted seconds */
  ballHits: number[];
  /** minimum-rebound corrections and seeded sideways trap impulses per ball per minute */
  reboundBoostsPerBallPerMin: number;
  lateralKicksPerBallPerMin: number;
  /** share of ball-seconds spent low and slow right on an inactive upward-facing floor surface (not on an active pad) */
  deadFloorFraction: number;
  /** share of ball-seconds spent slow (< 120 px/s) with at least two other balls touching distance away (a pile) */
  pileupFraction: number;
  /** mean tier-weighted income per second (sum of hits × tierValue of the ball, pad level 1, no multipliers) */
  incomePerSecond: number;
}

export interface MeasureOptions {
  bouncePower?: number;
  chamber?: string;
  /** override physics tunables (minimum rebound etc.) */
  tuning?: Partial<PhysicsWorld['tuning']>;
  /** gravitational acceleration override, px/s^2 */
  gravity?: number;
  /** tier of each spawned ball in spawn order (default all tier 1) */
  tiers?: number[];
}

/** Run the real physics headlessly and measure qualifying pad hits. */
export function measure(balls: number, pads: number, seconds = 60, seed = 1, warmup = 8, opts: MeasureOptions = {}): Measurement {
  const chamber = getChamber(opts.chamber ?? DEFAULT_CHAMBER);
  const SLOTS = chamber.capacity;
  pads = Math.min(SLOTS, Math.max(1, pads));
  const counts = new Array(SLOTS).fill(0);
  const ballHits: number[] = new Array(balls).fill(0);
  const tierOf = (i: number) => opts.tiers?.[i - 1] ?? 1;
  let counting = false;
  let escaped = 0;
  const world = new PhysicsWorld({
    rng: mulberry32(seed),
    chamber,
    onPadHit: (h) => { if (counting) { counts[h.slot]++; ballHits[h.ballId - 1]++; } },
    onRecycle: (_id, why) => { if (why === 'escaped') escaped++; },
  });
  world.setPadCount(pads);
  if (opts.tuning) Object.assign(world.tuning, opts.tuning);
  if (opts.gravity !== undefined) world.setGravity(opts.gravity);
  // inactive upward-facing floor surfaces: edges whose inward normal points up
  const floors = chamber.points.map((_p, i) => edgeOf(chamber.points, i)).filter((e) => -e.ny >= CONFIG.physics.minReboundMinNy);
  const rr = CONFIG.balls.radius + 6;
  const onActivePad = (x: number, y: number) => {
    for (let i = 0; i < pads; i++) {
      const sl = chamber.slots[i];
      const dx = x - sl.cx, dy = y - sl.cy;
      const along = dx * -sl.ny + dy * sl.nx, off = dx * sl.nx + dy * sl.ny;
      if (Math.abs(along) <= sl.length / 2 + 6 && off >= 0 && off <= rr + 4) return true;
    }
    return false;
  };
  const onFloor = (x: number, y: number) => {
    for (const e of floors) {
      const dx = x - e.a.x, dy = y - e.a.y;
      const along = dx * e.ux + dy * e.uy, off = dx * e.nx + dy * e.ny;
      if (along >= -4 && along <= e.len + 4 && off >= 0 && off <= rr + 2) return true;
    }
    return false;
  };
  let deadFloor = 0, pile = 0, ballSec = 0;
  if (opts.bouncePower !== undefined) world.bouncePower = opts.bouncePower;
  // stagger spawns like a dispenser would
  let spawned = 0;
  const dt = 1 / 60;
  let sumSpeed = 0, nSpeed = 0, maxSpeed = 0, slow = 0, sumY = 0;
  const rise = new Map<number, { low: number; up: boolean }>();
  let bounceSum = 0, bounceN = 0, ceilAtStart = 0;
  const total = warmup + seconds;
  const t0 = performance.now();
  let recyclesAtStart = 0, boostAtStart = 0, kickAtStart = 0;
  for (let f = 0; f < total * 60; f++) {
    if (spawned < balls && f % 6 === 0) { world.spawnBall(++spawned, tierOf(spawned + 1)); }
    if (f === warmup * 60) { counting = true; recyclesAtStart = world.totalRecycles; ceilAtStart = world.ceilingHits; boostAtStart = world.reboundBoosts; kickAtStart = world.lateralKicks; }
    world.step(dt);
    if (counting) {
      if (f % 6 === 0) {
        const list = [...world.balls.values()];
        for (const b of list) {
          ballSec++;
          const sp = world.speedOf(b);
          const x = b.body.position.x, y = b.body.position.y;
          if (sp < 150 && onFloor(x, y) && !onActivePad(x, y)) deadFloor++;
          if (sp < 120) {
            let nb = 0;
            for (const o of list) { if (o !== b && Math.hypot(o.body.position.x - x, o.body.position.y - y) < CONFIG.balls.radius * 2.6) nb++; }
            if (nb >= 2) pile++;
          }
        }
      }
      for (const b of world.balls.values()) {
        const sp = world.speedOf(b);
        sumSpeed += sp; nSpeed++; if (sp > maxSpeed) maxSpeed = sp;
        if (sp < CONFIG.physics.stuckSpeed) slow++;
        sumY += b.body.position.y;
        // bounce height: rise from the lowest point (vy turns negative) to the apex (vy turns positive again)
        const st = rise.get(b.id) ?? { low: b.body.position.y, up: false };
        if (b.body.velocity.y < 0 && !st.up) { st.up = true; st.low = b.body.position.y; }
        else if (b.body.velocity.y >= 0 && st.up) { st.up = false; const h = st.low - b.body.position.y; if (h > 4) { bounceSum += h; bounceN++; } }
        rise.set(b.id, st);
      }
    }
  }
  const wall = performance.now() - t0;
  const totalHits = counts.reduce((a, b) => a + b, 0);
  const recycles = world.totalRecycles - recyclesAtStart;
  return {
    balls, pads, seconds,
    hitsPerSecond: totalHits / seconds,
    hitsPerBallPerSecond: totalHits / seconds / balls,
    slotShare: counts.map((c) => (totalHits ? c / totalHits : 0)),
    meanSpeed: nSpeed ? sumSpeed / nSpeed : 0,
    maxSpeed,
    recycles,
    recyclesPerBallPerMin: recycles / balls / (seconds / 60),
    escaped,
    slowFraction: nSpeed ? slow / nSpeed : 0,
    msPerSimSecond: wall / total,
    meanBounceHeight: bounceN ? bounceSum / bounceN : 0,
    ceilingHitsPerBallPerMin: (world.ceilingHits - ceilAtStart) / balls / (seconds / 60),
    meanYFraction: nSpeed ? sumY / nSpeed / CONFIG.physics.height : 0,
    ballHits,
    reboundBoostsPerBallPerMin: (world.reboundBoosts - boostAtStart) / balls / (seconds / 60),
    lateralKicksPerBallPerMin: (world.lateralKicks - kickAtStart) / balls / (seconds / 60),
    deadFloorFraction: ballSec ? deadFloor / ballSec : 0,
    pileupFraction: ballSec ? pile / ballSec : 0,
    incomePerSecond: ballHits.reduce((a, h, i) => a + h * tierValue(tierOf(i + 1)), 0) / seconds,
  };
}
