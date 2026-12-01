import {
  addCash, buyBall, buyPad, buyUpgrade, ballsFull, executeMerge, lowestPadSlot, mergeBest, type MergePlan, recordHit, rollDoubleHit, upgradeLowestPad, upgradePad,
} from './core/actions';
import { CONFIG, tierDef, type UpgradeId } from './core/config';
import { gravityKickScale, hitValue, stateCritChance, stateGravity, stateGravityMultiplier } from './core/economy';
import { formatMoney } from './core/format';
import { claimOffline, type OfflineReport } from './core/offline';
import { performPrestige, type PrestigeResult } from './core/prestige';
import { buySkill, type BuyResult } from './core/skills';
import { RateTracker } from './core/rate';
import { cloneState, freshState, type GameState } from './core/state';
import { loadGame, saveGame, wipeSave, exportString, importString, type StorageLike } from './core/save';
import { PhysicsWorld } from './physics/world';
import { getChamber } from './physics/chambers';
import { Renderer, padColor } from './render/renderer';

export interface GameEvents {
  /** state changed through a player action (purchase etc.) */
  changed(): void;
  offline(report: OfflineReport): void;
  toast(msg: string): void;
  rebirth(result: PrestigeResult): void;
}

/** Wires state + physics + renderer together and runs the frame loop. */
export class Game {
  state: GameState;
  world: PhysicsWorld;
  rate: RateTracker;
  private earnedThisFrame = 0;
  private secAcc = 0;
  private saveAcc = 0;
  private last = 0;
  private raf = 0;
  private running = false;
  fps = 0;
  private fpsAcc = 0; private fpsFrames = 0;
  loadError?: string;
  recovered = false;
  welcome: OfflineReport | null = null;

  constructor(private storage: StorageLike, private renderer: Renderer, private ev: GameEvents) {
    const loaded = loadGame(storage);
    this.state = loaded.state;
    this.loadError = loaded.error;
    this.recovered = loaded.recoveredFromBackup;
    this.rate = new RateTracker(this.state.rate);
    this.world = this.makeWorld();
    this.applyState();
    if (!loaded.fresh) this.handleOffline();
    else this.persist();
  }

  private makeWorld(): PhysicsWorld {
    return new PhysicsWorld({
      rng: Math.random,
      chamber: getChamber(this.state.chamber),
      recordTrails: true,
      onPadHit: (h) => this.onPadHit(h.slot, h.tier, h.x, h.y),
    });
  }

  private onPadHit(slot: number, tier: number, x: number, y: number) {
    const s = this.state;
    const level = s.padLevels[slot];
    if (level === undefined) return;
    // two independent rolls per qualifying collision: critical, then Double Hit (which repeats the final payout, crit included)
    const crit = Math.random() < stateCritChance(s);
    const v = hitValue(s, tier, level, crit);
    const double = rollDoubleHit(s, Math.random());
    const total = recordHit(s, v, crit, double);
    this.earnedThisFrame += total;
    this.renderer.flashPad(slot);
    this.renderer.addFloat(x, y, (crit ? '★' : '') + '+' + formatMoney(total) + (double ? ' ×2' : ''), crit ? '#ffd84a' : double ? '#7af8ff' : padColor(level) === '#7d8da3' ? '#cfe3ff' : padColor(level), crit);
  }

  /** push authoritative state into physics (after load/purchase/merge) */
  applyState() {
    this.renderer.setChamber(getChamber(this.state.chamber));
    this.world.setPadCount(this.state.padLevels.length);
    this.world.setGravity(stateGravity(this.state)); // Gravity upgrade (regular + permanent); minimum rebound follows it
    this.world.bouncePower = gravityKickScale(stateGravityMultiplier(this.state)); // constant kick height (docs/gravity-compat.md)
    this.world.syncBalls(this.state.balls);
    this.renderer.opts = { ...this.state.settings };
  }

  // ---------- lifecycle ----------
  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const loop = (t: number) => {
      if (!this.running) return;
      const dt = Math.min(0.25, Math.max(0, (t - this.last) / 1000));
      this.last = t;
      this.frame(dt);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() { this.running = false; cancelAnimationFrame(this.raf); }

  private frame(dt: number) {
    this.world.step(dt);
    this.renderer.draw(this.world, this.state.padLevels, dt);
    this.rate.tick(dt, this.earnedThisFrame);
    this.earnedThisFrame = 0;
    this.secAcc += dt;
    if (this.secAcc >= 1) {
      const whole = Math.floor(this.secAcc);
      this.secAcc -= whole;
      this.state.lifetime.playSeconds += whole;
      this.state.run.playSeconds += whole;
      this.state.lastActive = Date.now();
      this.trackPeaks();
    }
    this.saveAcc += dt;
    if (this.saveAcc >= CONFIG.save.autosaveSeconds) { this.saveAcc = 0; this.persist(); }
    this.fpsAcc += dt; this.fpsFrames++;
    if (this.fpsAcc >= 0.5) { this.fps = this.fpsFrames / this.fpsAcc; this.fpsAcc = 0; this.fpsFrames = 0; }
  }

  private trackPeaks() {
    const st = this.state;
    const n = st.balls.length;
    for (const stats of [st.run, st.lifetime]) {
      stats.peakBalls = Math.max(stats.peakBalls, n);
      // only trust the rolling rate once it has a full window of samples
      if (this.rate.windowFull) stats.peakRate = Math.max(stats.peakRate, this.rate.perSecond);
    }
  }

  persist(): boolean {
    this.state.lastActive = Date.now();
    const ok = saveGame(this.storage, this.state);
    if (!ok) this.ev.toast('Could not save (storage full or blocked)');
    return ok;
  }

  /** Called on load and when the tab becomes visible again. */
  handleOffline() {
    const report = claimOffline(this.state, Date.now());
    this.persist(); // persist immediately so a reload cannot claim twice
    if (report.awarded) { this.welcome = report; this.ev.offline(report); }
    this.ev.changed();
  }

  onHidden() { this.persist(); }
  onVisible() { this.handleOffline(); this.last = performance.now(); }

  // ---------- player actions ----------
  private done(msg?: string) {
    this.applyState();
    this.persist();
    if (msg) this.ev.toast(msg);
    this.ev.changed();
  }

  buyBall(): boolean {
    if (ballsFull(this.state)) { this.ev.toast('Chamber is at capacity — merge balls to free a slot'); return false; }
    const id = buyBall(this.state);
    if (id === null) return false;
    this.done();
    return true;
  }

  buyPad(): boolean {
    const slot = buyPad(this.state);
    if (slot === null) return false;
    this.done();
    return true;
  }

  upgradePad(slot?: number): boolean {
    const target = slot ?? lowestPadSlot(this.state);
    const ok = slot === undefined ? upgradeLowestPad(this.state) !== null : upgradePad(this.state, target);
    if (ok) { this.renderer.flashPad(target); this.done(); }
    return ok;
  }

  buyUpgrade(id: UpgradeId, count: number | 'max'): boolean {
    const n = buyUpgrade(this.state, id, count);
    if (n > 0) this.done();
    return n > 0;
  }

  /**
   * One tap = exactly one merge: the highest-tier affordable matching pair. `shown` = the plan the button displayed; when given, only
   * that pair at that price is performed (revalidated: pair present, price unchanged, affordable), so the charge always matches the
   * displayed price. Without it the plan is made now. Returns false (nothing charged) when the merge is no longer valid.
   */
  mergeBest(shown?: MergePlan): boolean {
    const r = shown ? executeMerge(this.state, shown) : mergeBest(this.state);
    if (!r) return false;
    this.state.flags.mergeTutorialSeen = true; // the player found merging on their own
    const ball = this.world.mergeBodies(r.removed[0], r.removed[1], r.created, r.tier);
    this.renderer.mergeBurst(ball.body.position.x, ball.body.position.y, tierDef(r.tier).glow, tierDef(r.tier).color);
    this.renderer.addFloat(ball.body.position.x, ball.body.position.y - 14, `${tierDef(r.tier).name}!`, tierDef(r.tier).color, true);
    this.done();
    return true;
  }

  buySkill(id: string, expectedRank?: number): BuyResult {
    const r = buySkill(this.state, id, expectedRank);
    if (r.ok) this.done();
    return r;
  }

  /**
   * Rebirth. `expectedPrestiges` binds the confirmation to the screen the player saw, so a stale or
   * double tap cannot award twice. The save is written immediately.
   */
  rebirth(expectedPrestiges: number, chamber?: string): PrestigeResult | null {
    const r = performPrestige(this.state, Date.now(), expectedPrestiges, chamber ?? this.state.chamber);
    if (!r) return null;
    this.rate = new RateTracker(this.state.rate);
    this.earnedThisFrame = 0;
    this.world = this.makeWorld(); // rebuild the chamber from the new starting inventory
    this.applyState();
    this.persist();
    this.ev.rebirth(r);
    this.ev.changed();
    return r;
  }

  setSetting<K extends keyof GameState['settings']>(k: K, v: GameState['settings'][K]) {
    this.state.settings[k] = v;
    this.renderer.opts = { ...this.state.settings };
    this.persist();
    this.ev.changed();
  }

  // ---------- save management ----------
  exportSave(): string { this.persist(); return exportString(this.state); }

  /** throws SaveError on invalid input; on success replaces state */
  importSave(text: string) {
    const st = importString(text);
    this.replaceState(st);
    this.persist();
  }

  resetAll() {
    wipeSave(this.storage);
    this.replaceState(freshState());
    this.persist();
  }

  private replaceState(st: GameState) {
    this.state = st;
    this.rate = new RateTracker(st.rate);
    // rebuild physics from scratch
    this.world = this.makeWorld();
    this.applyState();
    this.ev.changed();
  }

  snapshot(): GameState { return cloneState(this.state); }
  addCheatCash(n: number) { addCash(this.state, n); }
}
