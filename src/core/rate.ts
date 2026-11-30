import { CONFIG } from './config';
import type { RateState } from './state';

/**
 * Income rate tracking.
 *  - HUD: rolling average over the last N seconds.
 *  - Representative rate: bias-corrected EMA persisted in the save, used for offline earnings.
 */
export class RateTracker {
  private buckets: number[] = [];
  private acc = 0;
  private accTime = 0;

  constructor(public state: RateState) {}

  /** call each frame with dt (s) and cash earned that frame */
  tick(dt: number, earned: number): void {
    this.acc += earned;
    this.accTime += dt;
    while (this.accTime >= 1) {
      this.accTime -= 1;
      this.pushSecond(this.acc);
      this.acc = 0;
    }
  }

  private pushSecond(earned: number) {
    this.buckets.push(earned);
    if (this.buckets.length > CONFIG.stats.hudWindowSeconds) this.buckets.shift();
    const alpha = 1 - Math.exp(-1 / CONFIG.offline.emaTauSeconds);
    this.state.ema = this.state.ema * (1 - alpha) + earned * alpha;
    this.state.seconds = Math.min(CONFIG.offline.historyCapSeconds, this.state.seconds + 1);
  }

  /** true once the rolling HUD window holds a full set of samples (peak values are only recorded then) */
  get windowFull(): boolean { return this.buckets.length >= CONFIG.stats.hudWindowSeconds; }

  /** rolling cash/sec for the HUD */
  get perSecond(): number {
    const n = this.buckets.length;
    if (n === 0) return 0;
    // include the in-progress second so the HUD feels responsive
    const sum = this.buckets.reduce((a, b) => a + b, 0) + this.acc;
    return sum / (n + this.accTime);
  }
}

/** Stable representative rate (cash/sec), bias-corrected so short histories aren't underestimated. */
export function representativeRate(r: RateState): number {
  if (r.seconds < CONFIG.offline.minHistorySeconds) return 0;
  const alpha = 1 - Math.exp(-1 / CONFIG.offline.emaTauSeconds);
  const correction = 1 - Math.pow(1 - alpha, r.seconds);
  const v = correction > 0 ? r.ema / correction : 0;
  return Number.isFinite(v) && v > 0 ? v : 0;
}
