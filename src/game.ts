import {
  addCash, autoMergeInterval, autoMergeOnce, stepAutoMergeTimer, ballsFull, executeBulk, executeMerge, lowestPadSlot, mergeBest, planBulk, type BulkKind, type BulkPlan,
  type MergePlan, type MergeResult, recordHit, rollDoubleHit, upgradePad,
} from './core/actions';
import { CONFIG, tierDef, type AbilityId, type UpgradeId } from './core/config';
import { expectedCritFactor, gravityKickScale, hitValue, liveCritChance, stateGravity, stateGravityMultiplier } from './core/economy';
import { NO_EFFECTS, activateAbility, activeEffects, syncAbilityClock, tickAbilityStats, type ActivateResult, type ActiveEffects } from './core/abilities';
import { addAmount } from './core/numeric';
import type { AutoMergeSettings } from './core/state';
import { formatMoney } from './core/format';
import { claimOffline, type OfflineReport } from './core/offline';
import { performPrestige, type PrestigeResult } from './core/prestige';
import { buySkill, type BuyResult } from './core/skills';
import { commitDrop, lockRebirth, resolveDrop, settleRebirth, skipDrop } from './core/rebirthtx';
import type { PendingRebirth } from './core/state';
import { RateTracker } from './core/rate';
import { cloneState, freshState, type GameState } from './core/state';
import { loadGame, saveGame, wipeSave, exportString, importString, deserialize as deserializeState, type StorageLike } from './core/save';
import { PhysicsWorld } from './physics/world';
import { getChamber } from './physics/chambers';
import { Renderer, padColor } from './render/renderer';

export interface GameEvents {
  /** state changed through a player action (purchase etc.) */
  changed(): void;
  offline(report: OfflineReport): void;
  toast(msg: string): void;
  rebirth(result: PrestigeResult): void;
  /** a Core Drop transaction is pending (just locked, or restored after a reload / import / another tab) */
  coreDrop(tx: PendingRebirth): void;
}

/** Wires state + physics + renderer together and runs the frame loop. */
export class Game {
  state: GameState;
  world: PhysicsWorld;
  rate: RateTracker;
  private earnedThisFrame = 0;
  /** v0.4.0: the same frame's earnings with temporary ability payout effects removed (offline baseline) */
  private baselineThisFrame = 0;
  /** v0.4.0: effects of the running abilities, refreshed every frame and before every transaction */
  fx: ActiveEffects = NO_EFFECTS;
  private appliedGravity = -1;
  /** v0.4.0 Auto Merge: seconds since the last attempt (transient: resets on reload and Rebirth; never accumulates missed attempts) */
  private autoMergeTimer = 0;
  private abilitySecAcc = 0;
  /** latest automatic merge (UI flash / tests) */
  lastAutoMerge: MergeResult | null = null;
  autoMergeCount = 0;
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
    const fx = this.fx;
    // two independent rolls per qualifying collision: critical (100 % during Critical Frenzy), then Double Hit (repeats the final payout)
    const crit = Math.random() < liveCritChance(s, fx);
    const v = hitValue(s, tier, level, crit, fx);
    const double = rollDoubleHit(s, Math.random());
    const total = recordHit(s, v, crit, double);
    this.earnedThisFrame += total;
    // offline baseline: what this collision would have paid without temporary abilities (Overdrive exact, Frenzy as the normal expectation)
    const k = double ? 2 : 1;
    this.baselineThisFrame += fx.frenzy ? hitValue(s, tier, level, false) * expectedCritFactor(s) * k : total / fx.incomeMult;
    if (fx.incomeMult > 1) for (const st of [s.run, s.lifetime]) { st.overdriveEarned = addAmount(st.overdriveEarned, total); st.overdriveBonus = addAmount(st.overdriveBonus, total * (1 - 1 / fx.incomeMult)); }
    if (fx.frenzy && crit) { s.run.frenzyCrits++; s.lifetime.frenzyCrits++; }
    this.renderer.flashPad(slot);
    this.renderer.addFloat(x, y, (crit ? '★' : '') + '+' + formatMoney(total) + (double ? ' ×2' : ''), crit ? '#ffd84a' : double ? '#7af8ff' : padColor(level) === '#7d8da3' ? '#cfe3ff' : padColor(level), crit);
  }

  /** push authoritative state into physics (after load/purchase/merge) */
  applyState() {
    this.renderer.setChamber(getChamber(this.state.chamber));
    this.world.setPadCount(this.state.padLevels.length);
    this.fx = activeEffects(this.state, Date.now());
    this.applyGravity();
    this.world.syncBalls(this.state.balls);
    this.renderer.opts = { ...this.state.settings };
  }

  /** Gravity = regular + permanent + Gravity Surge (additive, relative to baseline); minimum rebound and √g kick follow it */
  private applyGravity() {
    const g = stateGravityMultiplier(this.state, this.fx);
    if (g === this.appliedGravity) return;
    this.appliedGravity = g;
    this.world.setGravity(stateGravity(this.state, this.fx));
    this.world.bouncePower = gravityKickScale(g); // constant kick height (docs/gravity-compat.md)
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

  /** true while a confirmed Rebirth (Core Drop) is unsettled: the completed machine is frozen */
  get rebirthPending(): boolean { return !!this.state.pendingRebirth; }

  private frame(dt: number) {
    const now = Date.now();
    syncAbilityClock(this.state, now);
    this.fx = activeEffects(this.state, now);
    this.applyGravity(); // Surge start/expiry takes effect on the next physics step
    this.renderer.overdrive = this.fx.incomeMult > 1;
    if (this.rebirthPending) {
      // frozen machine: no physics, no income, no play time; keep drawing the last frame under the Core Drop overlay
      this.renderer.draw(this.world, this.state.padLevels, 0);
      this.rate.tick(dt, 0);
      this.earnedThisFrame = 0;
      return;
    }
    this.world.step(dt);
    this.renderer.draw(this.world, this.state.padLevels, dt);
    // Gravity Surge changes the hit RATE, which cannot be separated per hit: those seconds (plus 3 s of settling) are left out of the offline EMA
    const gs = this.state.abilities.gravitySurge;
    const exclude = gs.activeUntil > 0 && now < gs.activeUntil + 3000 && now >= gs.startedAt;
    this.rate.tick(dt, this.earnedThisFrame, this.baselineThisFrame, exclude);
    this.earnedThisFrame = 0;
    this.baselineThisFrame = 0;
    this.abilitySecAcc += dt;
    if (this.abilitySecAcc >= 1) { tickAbilityStats(this.state, now, this.abilitySecAcc); this.abilitySecAcc = 0; }
    this.tickAutoMerge(dt, now);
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
    if (this.rebirthPending) {
      // neither the completed machine nor the next one earns while the Rebirth is unsettled
      this.state.lastActive = Date.now();
      this.persist();
      this.ev.coreDrop(this.state.pendingRebirth!);
      this.ev.changed();
      return;
    }
    const report = claimOffline(this.state, Date.now());
    this.persist(); // persist immediately so a reload cannot claim twice
    if (report.awarded) { this.welcome = report; this.ev.offline(report); }
    this.ev.changed();
  }

  onHidden() { this.persist(); }
  onVisible() { this.handleOffline(); this.last = performance.now(); }

  /**
   * Auto Merge: at most one attempt per interval of the current rank; the timer never banks more than one interval, so a long frame
   * (or a hidden tab: the frame loop does not run at all) never produces a catch-up batch. Uses the shared merge transaction.
   */
  private tickAutoMerge(dt: number, now: number) {
    const iv = autoMergeInterval(this.state);
    if (!Number.isFinite(iv) || !this.state.automation.autoMerge.enabled || this.rebirthPending) { this.autoMergeTimer = 0; return; }
    const step = stepAutoMergeTimer(this.autoMergeTimer, dt, iv);
    this.autoMergeTimer = step.timer;
    if (!step.fire) return;
    const r = autoMergeOnce(this.state, now);
    if (!r) return;
    this.lastAutoMerge = r; this.autoMergeCount++;
    this.showMerge(r, false);
    this.world.syncBalls(this.state.balls);
    this.ev.changed();
  }

  // ---------- player actions ----------
  private done(msg?: string) {
    this.applyState();
    this.persist();
    if (msg) this.ev.toast(msg);
    this.ev.changed();
  }

  /** v0.4.0 bulk purchase plan for the Machine / Upgrades buttons (pure; what the button shows) */
  planPurchase(kind: BulkKind, id?: UpgradeId): BulkPlan {
    return planBulk(this.state, kind, this.state.settings.bulk, id);
  }

  /**
   * Execute exactly the plan the button showed (revalidated: same count and total from the current state, else nothing is bought).
   * Without a plan, the current selection is planned now.
   */
  purchase(kind: BulkKind, shown?: BulkPlan, id?: UpgradeId): number {
    if (this.rebirthPending) return 0;
    if (kind === 'ball' && ballsFull(this.state)) { this.ev.toast('Chamber is at capacity — merge balls to free a slot'); return 0; }
    const plan = shown ?? this.planPurchase(kind, id);
    const slot = kind === 'padUp' ? lowestPadSlot(this.state) : -1;
    const n = executeBulk(this.state, plan) ?? 0;
    if (n > 0) { if (slot >= 0) this.renderer.flashPad(slot); this.done(); }
    return n;
  }

  buyBall(): boolean { return this.purchase('ball', planBulk(this.state, 'ball', 1)) > 0; }
  buyPad(): boolean { return this.purchase('pad', planBulk(this.state, 'pad', 1)) > 0; }

  upgradePad(slot?: number): boolean {
    if (this.rebirthPending) return false;
    if (slot === undefined) return this.purchase('padUp', planBulk(this.state, 'padUp', 1)) > 0;
    const ok = upgradePad(this.state, slot);
    if (ok) { this.renderer.flashPad(slot); this.done(); }
    return ok;
  }

  buyUpgrade(id: UpgradeId, count: number | 'max'): boolean {
    const q = count === 'max' ? 'max' : (Math.max(1, Math.floor(count)) as 1);
    return this.purchase('upgrade', planBulk(this.state, 'upgrade', q, id), id) > 0;
  }

  setBulk(q: GameState['settings']['bulk']) { this.state.settings.bulk = q; this.persist(); this.ev.changed(); }

  // ---------- v0.4.0 abilities / automation ----------
  activateAbility(id: AbilityId): ActivateResult {
    if (this.rebirthPending) return { ok: false, reason: 'cooldown' };
    const r = activateAbility(this.state, id, Date.now());
    if (r.ok) { this.fx = activeEffects(this.state, Date.now()); this.applyGravity(); this.persist(); this.ev.changed(); }
    return r;
  }

  setAutoMerge(p: Partial<AutoMergeSettings>) {
    Object.assign(this.state.automation.autoMerge, p);
    this.autoMergeTimer = 0;
    this.persist();
    this.ev.changed();
  }

  private showMerge(r: MergeResult, burst = true) {
    const ball = this.world.mergeBodies(r.removed[0], r.removed[1], r.created, r.tier);
    if (burst || !this.state.settings.reducedEffects) this.renderer.mergeBurst(ball.body.position.x, ball.body.position.y, tierDef(r.tier).glow, tierDef(r.tier).color);
    if (burst) this.renderer.addFloat(ball.body.position.x, ball.body.position.y - 14, `${tierDef(r.tier).name}!`, tierDef(r.tier).color, true);
  }

  /**
   * One tap = exactly one merge: the highest-tier affordable matching pair. `shown` = the plan the button displayed; when given, only
   * that pair at that price is performed (revalidated: pair present, price unchanged, affordable), so the charge always matches the
   * displayed price. Without it the plan is made now. Returns false (nothing charged) when the merge is no longer valid.
   */
  mergeBest(shown?: MergePlan): boolean {
    if (this.rebirthPending) return false;
    const now = Date.now();
    const r = shown ? executeMerge(this.state, shown, now) : mergeBest(this.state, now);
    if (!r) return false;
    this.state.flags.mergeTutorialSeen = true; // the player found merging on their own
    this.showMerge(r);
    this.done();
    return true;
  }

  buySkill(id: string, expectedRank?: number): BuyResult {
    if (this.rebirthPending) return { ok: false, reason: 'rebirth-pending' };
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
    this.startNextRun();
    this.ev.rebirth(r);
    this.ev.changed();
    return r;
  }

  private startNextRun() {
    this.rate = new RateTracker(this.state.rate);
    this.earnedThisFrame = 0; this.baselineThisFrame = 0;
    this.autoMergeTimer = 0; // the Auto Merge timer restarts with the new run (settings persist)
    this.world = this.makeWorld(); // rebuild the chamber from the new starting inventory
    this.appliedGravity = -1;
    this.applyState();
    this.persist();
  }

  // ---------- Core Drop Rebirth transaction (src/core/rebirthtx.ts) ----------
  /**
   * Confirm Rebirth: lock the base reward + chamber and open Core Drop. `expectedPrestiges` binds the request to the screen the
   * player saw, so a stale or repeated confirmation is ignored. The lock is written to storage immediately.
   */
  confirmRebirth(expectedPrestiges: number, chamber: string): PendingRebirth | null {
    const now = Date.now();
    const tx = lockRebirth(this.state, now, expectedPrestiges, chamber); // also ends running abilities (cooldowns start now)
    if (!tx) return null;
    this.earnedThisFrame = 0; this.baselineThisFrame = 0;
    // Auto Merge stops with the locked machine; its settings persist and the timer restarts with the next run
    this.autoMergeTimer = 0; this.lastAutoMerge = null; this.autoMergeCount = 0;
    this.fx = activeEffects(this.state, now);
    this.applyGravity();
    this.persist();
    this.ev.coreDrop(tx);
    this.ev.changed();
    return tx;
  }

  /**
   * Release the ball. The committed position is persisted BEFORE the outcome is computed; if that write fails the drop is not
   * started (a reload would otherwise restore an un-dropped ball). Returns the transaction, or null if the drop was not committed.
   */
  dropCoreBall(txId: string, releaseX: number): PendingRebirth | null {
    const before = this.state.pendingRebirth ? { ...this.state.pendingRebirth } : undefined;
    const tx = commitDrop(this.state, txId, releaseX, Date.now());
    if (!tx) return null;
    if (!this.persist()) { this.state.pendingRebirth = before; return null; }
    return tx;
  }

  /** The committed ball has reached its slot (or the presentation finished): record the result. Idempotent. */
  resolveCoreDrop(txId: string): PendingRebirth | null {
    const p = this.state.pendingRebirth;
    if (p && p.id === txId && p.status === 'resolved') return p;
    const tx = resolveDrop(this.state, txId, Date.now());
    if (tx) this.persist();
    return tx;
  }

  skipCoreDrop(txId: string): PendingRebirth | null {
    const tx = skipDrop(this.state, txId, Date.now());
    if (tx) this.persist();
    return tx;
  }

  /**
   * Continue: settle the Rebirth (award + reset + next machine) in one mutation and one save write. A second call finds no resolved
   * transaction and does nothing. If the write fails, the in-memory game continues and the stored save still holds the resolved
   * transaction, so a reload settles it exactly once (nothing is lost or doubled).
   */
  settleCoreDrop(txId: string): PrestigeResult | null {
    const r = settleRebirth(this.state, txId, Date.now());
    if (!r) return null;
    this.startNextRun();
    this.ev.changed();
    return r;
  }

  /**
   * Another tab wrote the save. Adopt it when it is AHEAD of this tab in the Rebirth transaction (more Rebirths, or a pending
   * transaction this tab does not know / a later step of the same one), so a stale tab can neither keep a frozen machine running nor
   * overwrite a pending or settled transaction with older data.
   */
  onExternalSave(text: string | null) {
    if (!text) return;
    let other: GameState;
    try { other = deserializeState(text); } catch { return; }
    const mine = this.state;
    const order = { awaiting: 1, committed: 2, resolved: 3 } as const;
    const step = (p: GameState['pendingRebirth']) => (p ? order[p.status] : 0);
    const ahead = other.meta.prestiges > mine.meta.prestiges
      || (other.meta.prestiges === mine.meta.prestiges && other.pendingRebirth && (!mine.pendingRebirth
        || (other.pendingRebirth.id === mine.pendingRebirth.id && step(other.pendingRebirth) > step(mine.pendingRebirth))));
    if (!ahead) {
      // this tab is ahead (e.g. it holds a pending transaction the other tab's autosave just overwrote): write it back
      if (mine.pendingRebirth && (!other.pendingRebirth || other.pendingRebirth.id !== mine.pendingRebirth.id) && other.meta.prestiges === mine.meta.prestiges) this.persist();
      return;
    }
    this.replaceState(other);
    if (other.pendingRebirth) this.ev.coreDrop(other.pendingRebirth);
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
    if (st.pendingRebirth) this.ev.coreDrop(st.pendingRebirth); // an imported pending Core Drop resumes in its committed state
  }

  resetAll() {
    wipeSave(this.storage);
    this.replaceState(freshState());
    this.persist();
  }

  private replaceState(st: GameState) {
    this.state = st;
    this.rate = new RateTracker(st.rate);
    this.autoMergeTimer = 0;
    // rebuild physics from scratch
    this.world = this.makeWorld();
    this.appliedGravity = -1;
    this.applyState();
    this.ev.changed();
  }

  snapshot(): GameState { return cloneState(this.state); }
  addCheatCash(n: number) { addCash(this.state, n); }
}
