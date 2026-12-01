import { Game } from '../game';
import type { Renderer } from '../render/renderer';
import { serialize, type StorageLike } from '../core/save';
import { CONFIG } from '../core/config';
import type { GameState } from '../core/state';
import { mulberry32 } from '../physics/rng';

/**
 * v0.4.0 headless harness: the REAL Game class (frame loop, hit payouts, abilities, Auto Merge, offline baseline EMA) with a no-op
 * renderer, an in-memory storage and a controllable wall clock. Used by tests and by scripts/v040-*.ts measurements. Not a browser.
 */
export interface Clock { t: number }

export function memoryStorage(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => { data.set(k, v); }, removeItem: (k) => { data.delete(k); } };
}

export function stubRenderer(): Renderer {
  const noop = () => {};
  return { setChamber: noop, flashPad: noop, addFloat: noop, draw: noop, mergeBurst: noop, opts: {}, overdrive: false, selectedSlot: -1 } as unknown as Renderer;
}

/** install a fake Date.now (and a seeded Math.random when `seed` is given); returns a restore function */
export function installClock(clock: Clock, seed?: number): () => void {
  const now = Date.now, rnd = Math.random;
  Date.now = () => clock.t;
  if (seed !== undefined) Math.random = mulberry32(seed);
  return () => { Date.now = now; Math.random = rnd; };
}

export function headlessGame(state: GameState, clock: Clock, storage = memoryStorage()): { game: Game; storage: ReturnType<typeof memoryStorage>; step: (seconds: number, dt?: number) => void } {
  storage.setItem(CONFIG.saveKey, serialize(state, clock.t));
  const events = { changed: () => {}, offline: () => {}, toast: () => {}, rebirth: () => {}, coreDrop: () => {} };
  const game = new Game(storage, stubRenderer(), events);
  const step = (seconds: number, dt = 1 / 60) => {
    const n = Math.round(seconds / dt);
    for (let i = 0; i < n; i++) { clock.t += dt * 1000; (game as unknown as { frame(dt: number): void }).frame(dt); }
  };
  return { game, storage, step };
}
