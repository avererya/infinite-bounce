import { CONFIG } from '../core/config';
import { DEFAULT_CHAMBER, getChamber } from '../physics/chambers';
import { mulberry32 } from '../physics/rng';
import { PhysicsWorld } from '../physics/world';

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
}

/** Run the real physics headlessly and measure qualifying pad hits. */
export function measure(balls: number, pads: number, seconds = 60, seed = 1, warmup = 8, opts: { bouncePower?: number; chamber?: string } = {}): Measurement {
  const chamber = getChamber(opts.chamber ?? DEFAULT_CHAMBER);
  const SLOTS = chamber.capacity;
  pads = Math.min(SLOTS, Math.max(1, pads));
  const counts = new Array(SLOTS).fill(0);
  let counting = false;
  let escaped = 0;
  const world = new PhysicsWorld({
    rng: mulberry32(seed),
    chamber,
    onPadHit: (h) => { if (counting) counts[h.slot]++; },
    onRecycle: (_id, why) => { if (why === 'escaped') escaped++; },
  });
  world.setPadCount(pads);
  if (opts.bouncePower !== undefined) world.bouncePower = opts.bouncePower;
  // stagger spawns like a dispenser would
  let spawned = 0;
  const dt = 1 / 60;
  let sumSpeed = 0, nSpeed = 0, maxSpeed = 0, slow = 0, sumY = 0;
  const rise = new Map<number, { low: number; up: boolean }>();
  let bounceSum = 0, bounceN = 0, ceilAtStart = 0;
  const total = warmup + seconds;
  const t0 = performance.now();
  let recyclesAtStart = 0;
  for (let f = 0; f < total * 60; f++) {
    if (spawned < balls && f % 6 === 0) { world.spawnBall(++spawned, 1); }
    if (f === warmup * 60) { counting = true; recyclesAtStart = world.totalRecycles; ceilAtStart = world.ceilingHits; }
    world.step(dt);
    if (counting) {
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
  };
}
