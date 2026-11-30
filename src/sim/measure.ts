import { CONFIG } from '../core/config';
import { PAD_SLOT_COUNT } from '../physics/geometry';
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
}

/** Run the real physics headlessly and measure qualifying pad hits. */
export function measure(balls: number, pads: number, seconds = 60, seed = 1, warmup = 8): Measurement {
  pads = Math.min(PAD_SLOT_COUNT, Math.max(1, pads));
  const counts = new Array(PAD_SLOT_COUNT).fill(0);
  let counting = false;
  let escaped = 0;
  const world = new PhysicsWorld({
    rng: mulberry32(seed),
    onPadHit: (h) => { if (counting) counts[h.slot]++; },
    onRecycle: (_id, why) => { if (why === 'escaped') escaped++; },
  });
  world.setPadCount(pads);
  // stagger spawns like a dispenser would
  let spawned = 0;
  const dt = 1 / 60;
  let sumSpeed = 0, nSpeed = 0, maxSpeed = 0, slow = 0;
  const total = warmup + seconds;
  const t0 = performance.now();
  let recyclesAtStart = 0;
  for (let f = 0; f < total * 60; f++) {
    if (spawned < balls && f % 6 === 0) { world.spawnBall(++spawned, 1); }
    if (f === warmup * 60) { counting = true; recyclesAtStart = world.totalRecycles; }
    world.step(dt);
    if (counting) {
      for (const b of world.balls.values()) {
        const sp = world.speedOf(b);
        sumSpeed += sp; nSpeed++; if (sp > maxSpeed) maxSpeed = sp;
        if (sp < CONFIG.physics.stuckSpeed) slow++;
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
  };
}
