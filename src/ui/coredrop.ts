import { BOARD, PHYS, SLOT_BONUS, clampRelease, geometry, simulateDrop, type DropOutcome } from '../coredrop/board';
import { formatNumber } from '../core/format';
import { coreDropRange } from '../core/rebirthtx';
import { coreIncomeMultiplier } from '../core/skills';
import type { PendingRebirth } from '../core/state';
import type { PrestigeResult } from '../core/prestige';
import type { Game } from '../game';
import { getChamber } from '../physics/chambers';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const G = geometry(BOARD);
const pctLabel = (b: number) => `${Math.round(b * 100)}%`;
/** bonus colours (also labelled with the percentage, so colour is never the only cue) */
const SLOT_COLOR: Record<number, { fill: string; text: string; name: string }> = {
  2: { fill: '#8d97a6', text: '#e6ebf2', name: 'silver' },
  4: { fill: '#3d8bff', text: '#cfe2ff', name: 'blue' },
  7: { fill: '#a65bff', text: '#ead9ff', name: 'purple' },
  10: { fill: '#ffc83d', text: '#fff1c4', name: 'gold' },
};
const slotColor = (i: number) => SLOT_COLOR[Math.round(SLOT_BONUS[i] * 100)];

type Phase = 'aim' | 'dropping' | 'result';

/**
 * The Core Drop overlay. It only presents: every state change goes through Game (lock → commit → resolve/skip → settle), and the
 * landing slot shown is the one the transaction recorded. The animation replays the recorded physics frames of the committed drop.
 */
export class CoreDropView {
  private tx: PendingRebirth | null = null;
  private phase: Phase = 'aim';
  private aimX = BOARD.width / 2;
  private sim: DropOutcome | null = null;
  private t0 = 0;
  private raf = 0;
  private scale = 1;
  private ox = 0;
  private dpr = 1;
  private pegFlash = new Float32Array(G.pegs.length);
  private dragging = false;
  private built = false;
  private continuing = false;
  /** index of the last PHYSICS frame (settle frames follow it) */
  private landFrame = 0;

  constructor(private game: Game, private onDone: (r: PrestigeResult) => void, private toast: (m: string) => void) {}

  get open(): boolean { return this.tx !== null; }

  private reducedMotion(): boolean {
    return this.game.state.settings.reducedEffects || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  private build() {
    if (this.built) return;
    this.built = true;
    const cv = $<HTMLCanvasElement>('cd-canvas');
    cv.addEventListener('pointerdown', (e) => {
      if (this.phase !== 'aim') return;
      this.dragging = true;
      cv.setPointerCapture(e.pointerId);
      this.aimAt(e.clientX);
      e.preventDefault();
    });
    cv.addEventListener('pointermove', (e) => { if (this.dragging && this.phase === 'aim') { this.aimAt(e.clientX); e.preventDefault(); } });
    const end = () => { this.dragging = false; };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('keydown', (e) => {
      if (this.phase !== 'aim') return;
      const step = e.shiftKey ? 10 : 2;
      if (e.key === 'ArrowLeft') this.setAim(this.aimX - step);
      else if (e.key === 'ArrowRight') this.setAim(this.aimX + step);
      else if (e.key === 'Home') this.setAim(G.releaseMin);
      else if (e.key === 'End') this.setAim(G.releaseMax);
      else if (e.key === 'Enter' || e.key === ' ') this.drop();
      else return;
      e.preventDefault();
    });
    $('cd-left').addEventListener('click', () => this.setAim(this.aimX - 5));
    $('cd-right').addEventListener('click', () => this.setAim(this.aimX + 5));
    $('cd-drop').addEventListener('click', () => this.drop());
    $('cd-skip').addEventListener('click', () => this.skip());
    $('cd-continue').addEventListener('click', () => this.continueRebirth());
    new ResizeObserver(() => this.resize()).observe($('cd-board'));
  }

  /** open (or re-open) for a pending transaction; restores whichever step it is in */
  show(tx: PendingRebirth) {
    this.build();
    const same = this.tx?.id === tx.id;
    this.tx = tx;
    this.continuing = false;
    $('coredrop').classList.remove('hidden');
    document.body.classList.add('cd-open');
    const r = coreDropRange(tx.baseCores);
    $('cd-base').textContent = `${formatNumber(tx.baseCores)} Core${tx.baseCores === 1 ? '' : 's'}`;
    $('cd-range').textContent = `+2% to +10% · total ${formatNumber(r.min)}–${formatNumber(r.max)} Cores`;
    if (tx.status === 'awaiting') {
      if (!same || this.phase !== 'aim') { this.phase = 'aim'; this.aimX = BOARD.width / 2; this.sim = null; }
    } else if (tx.status === 'committed') {
      if (!(same && this.phase === 'dropping')) this.startPlayback(tx); // reload during the drop: replay the committed drop
    } else {
      if (!(same && this.phase === 'result')) {
        this.sim = tx.mode === 'skipped' || tx.releaseX === undefined ? null : simulateDrop(tx.releaseX, tx.seed, { record: true });
        this.t0 = -1; // restored result: show the ball resting in its slot
        this.phase = 'result';
      }
    }
    this.syncControls();
    this.resize();
    this.loop();
    if (this.phase === 'aim') requestAnimationFrame(() => $('cd-canvas').focus({ preventScroll: true }));
  }

  hide() {
    this.tx = null;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    $('coredrop').classList.add('hidden');
    document.body.classList.remove('cd-open');
  }

  private aimAt(clientX: number) {
    const r = $('cd-canvas').getBoundingClientRect();
    this.setAim((clientX - r.left - this.ox) / this.scale);
  }

  private setAim(x: number) {
    if (this.phase !== 'aim') return;
    this.aimX = clampRelease(x, G);
    const cv = $('cd-canvas');
    const pos = Math.round(((this.aimX - G.releaseMin) / (G.releaseMax - G.releaseMin)) * 100);
    cv.setAttribute('aria-valuenow', String(pos));
    cv.setAttribute('aria-valuetext', `Release position ${pos} of 100`);
  }

  private drop() {
    const tx = this.tx;
    if (!tx || this.phase !== 'aim' || tx.status !== 'awaiting') return;
    const committed = this.game.dropCoreBall(tx.id, this.aimX);
    if (!committed) { this.toast('Could not save the drop. Check storage and try again.'); return; }
    this.startPlayback(committed);
  }

  private startPlayback(tx: PendingRebirth) {
    this.tx = tx;
    this.sim = simulateDrop(tx.releaseX!, tx.seed, { record: true });
    this.landFrame = this.sim.fallback ? this.sim.frames!.length / 2 - 1 : this.sim.frames!.length / 2 - 1 - 18;
    this.phase = 'dropping';
    this.t0 = performance.now();
    this.pegFlash.fill(0);
    this.syncControls();
    this.loop();
  }

  private skip() {
    const tx = this.tx;
    if (!tx || this.phase !== 'aim') return;
    const r = this.game.skipCoreDrop(tx.id);
    if (!r) return;
    this.tx = r;
    this.sim = null;
    this.phase = 'result';
    this.syncControls();
  }

  private landed() {
    const tx = this.tx;
    if (!tx) return;
    const r = this.game.resolveCoreDrop(tx.id);
    if (r) this.tx = r;
    this.phase = 'result';
    this.syncControls();
  }

  private continueRebirth() {
    const tx = this.tx;
    if (!tx || this.phase !== 'result' || this.continuing) return;
    this.continuing = true; // repeated taps cannot settle twice (settlement is also bound to the transaction id and status)
    ($('cd-continue') as HTMLButtonElement).disabled = true;
    const r = this.game.settleCoreDrop(tx.id);
    this.hide();
    if (r) this.onDone(r);
  }

  private syncControls() {
    const tx = this.tx;
    const aim = this.phase === 'aim';
    $('cd-aim').classList.toggle('hidden', !aim);
    $('cd-dropping').classList.toggle('hidden', this.phase !== 'dropping');
    $('cd-result').classList.toggle('hidden', this.phase !== 'result');
    ($('cd-drop') as HTMLButtonElement).disabled = !aim;
    ($('cd-skip') as HTMLButtonElement).disabled = !aim;
    ($('cd-continue') as HTMLButtonElement).disabled = this.phase !== 'result' || this.continuing;
    $('cd-canvas').setAttribute('aria-disabled', aim ? 'false' : 'true');
    if (aim) this.setAim(this.aimX);
    if (this.phase === 'result' && tx && tx.status === 'resolved') {
      const m = this.game.state.meta;
      const after = coreIncomeMultiplier({ cores: m.cores + (tx.finalCores ?? 0) });
      const mode = tx.mode === 'skipped' ? 'Skipped (minimum bonus)' : tx.mode === 'fallback' ? 'Minimum bonus (the drop could not finish)' : `Landed in a ${pctLabel(tx.bonus!)} slot`;
      const big = tx.mode === 'played' && tx.bonus === 0.1;
      $('cd-result').classList.toggle('jackpot', big);
      $('cd-summary').innerHTML = `
        <div class="cd-done">${tx.mode === 'skipped' ? 'CORE DROP SKIPPED' : 'CORE DROP COMPLETE'}</div>
        <div class="kv">
          <span>Base reward</span><span>${formatNumber(tx.baseCores)} Cores</span>
          <span>Landing bonus</span><span>+${pctLabel(tx.bonus!)}</span>
          <span>Bonus Cores</span><span>+${formatNumber(tx.bonusCores!)}</span>
        </div>
        <div class="cd-total">Total reward: <b>${formatNumber(tx.finalCores!)} Cores</b></div>
        <div class="cd-sub">${mode} · Passive bonus after Rebirth +${formatNumber((after - 1) * 100)}% · Next run: ${getChamber(tx.chamber).name}</div>`;
    }
  }

  // ---------- rendering ----------
  private resize() {
    if (!this.tx) return;
    const host = $('cd-board');
    const cv = $<HTMLCanvasElement>('cd-canvas');
    const w = host.clientWidth, h = host.clientHeight;
    if (w <= 0 || h <= 0) return;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    // one uniform scale for the fixed logical board: the viewport never changes the physics, only the drawing size
    this.scale = Math.min(w / BOARD.width, h / BOARD.height);
    const cw = Math.floor(BOARD.width * this.scale), ch = Math.floor(BOARD.height * this.scale);
    cv.style.width = `${cw}px`;
    cv.style.height = `${ch}px`;
    cv.width = Math.round(cw * this.dpr);
    cv.height = Math.round(ch * this.dpr);
    this.ox = 0;
    this.draw(performance.now());
  }

  private loop() {
    if (this.raf || !this.tx) return;
    const tick = (t: number) => {
      this.raf = 0;
      if (!this.tx) return;
      this.draw(t);
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  /** current recorded frame index (playback speed: real time; 3× for reduced motion, same frames and result) */
  private frameIndex(now: number): number {
    const speed = this.reducedMotion() ? 3 : 1;
    const perFrame = PHYS.step * PHYS.recordEvery;
    return Math.floor(((now - this.t0) / 1000) * speed / perFrame);
  }

  private draw(now: number) {
    const cv = $<HTMLCanvasElement>('cd-canvas');
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const k = this.scale * this.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.setTransform(k, 0, 0, k, 0, 0);
    const W = BOARD.width, H = BOARD.height, fx = !this.reducedMotion();

    // board
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0d1220'); bg.addColorStop(1, '#090c14');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // release area
    ctx.fillStyle = this.phase === 'aim' ? 'rgba(180,120,255,0.12)' : 'rgba(180,120,255,0.05)';
    ctx.fillRect(G.releaseMin - BOARD.ballRadius, BOARD.releaseY - BOARD.ballRadius - 6, G.releaseMax - G.releaseMin + 2 * BOARD.ballRadius, BOARD.ballRadius * 2 + 12);
    ctx.strokeStyle = 'rgba(190,140,255,0.45)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.strokeRect(G.releaseMin - BOARD.ballRadius, BOARD.releaseY - BOARD.ballRadius - 6, G.releaseMax - G.releaseMin + 2 * BOARD.ballRadius, BOARD.ballRadius * 2 + 12);
    ctx.setLineDash([]);

    // slots
    const landed = this.phase === 'result' && this.tx?.status === 'resolved' && this.tx.mode === 'played' ? this.tx.slot ?? -1 : -1;
    for (let i = 0; i < 7; i++) {
      const x0 = G.edges[i], x1 = G.edges[i + 1], c = slotColor(i);
      const on = i === landed;
      ctx.globalAlpha = on ? 0.55 : 0.2;
      ctx.fillStyle = c.fill;
      ctx.fillRect(x0, BOARD.dividerTop, x1 - x0, H - BOARD.dividerTop);
      ctx.globalAlpha = 1;
      ctx.fillStyle = c.fill;
      ctx.fillRect(x0 + 1, H - 5, x1 - x0 - 2, 5);
      if (on) { ctx.strokeStyle = c.text; ctx.lineWidth = 2; ctx.strokeRect(x0 + 1, BOARD.dividerTop + 1, x1 - x0 - 2, H - BOARD.dividerTop - 2); }
      ctx.fillStyle = c.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 ${x1 - x0 < 32 ? 9 : 11}px system-ui, sans-serif`;
      ctx.fillText(pctLabel(SLOT_BONUS[i]), (x0 + x1) / 2, BOARD.dividerTop + 26);
      if (SLOT_BONUS[i] === 0.1) { ctx.font = '9px system-ui, sans-serif'; ctx.fillText('★', (x0 + x1) / 2, BOARD.dividerTop + 40); }
    }
    // dividers
    ctx.fillStyle = '#5d6b80';
    for (let i = 1; i < 7; i++) {
      const x = G.edges[i];
      ctx.fillRect(x - BOARD.dividerThickness / 2, BOARD.dividerTop, BOARD.dividerThickness, H - BOARD.dividerTop);
      ctx.beginPath(); ctx.arc(x, BOARD.dividerTop, BOARD.dividerThickness / 2, 0, Math.PI * 2); ctx.fill();
    }

    // ball position (recorded frames) + peg flashes
    let bx = this.aimX, by = BOARD.releaseY, showBall = this.phase === 'aim';
    const f = this.sim?.frames;
    if (f && (this.phase === 'dropping' || this.phase === 'result')) {
      const n = f.length / 2;
      let i = this.phase === 'result' && this.t0 < 0 ? n - 1 : Math.min(n - 1, this.frameIndex(now));
      if (i < 0) i = 0;
      bx = f[2 * i]; by = f[2 * i + 1]; showBall = true;
      const hits = this.sim!.hits!;
      if (this.phase === 'dropping') for (let h = 0; h < hits.length; h += 2) if (hits[h] <= i && hits[h] > i - 12) this.pegFlash[hits[h + 1]] = Math.max(this.pegFlash[hits[h + 1]], 1 - (i - hits[h]) / 12);
      if (this.phase === 'dropping' && i >= this.landFrame) this.landed();
    }

    // pegs
    for (let p = 0; p < G.pegs.length; p++) {
      const peg = G.pegs[p];
      const fl = fx ? this.pegFlash[p] : 0;
      if (fl > 0.02) { ctx.fillStyle = `rgba(200,160,255,${(0.5 * fl).toFixed(3)})`; ctx.beginPath(); ctx.arc(peg.x, peg.y, BOARD.pegRadius + 4 * fl, 0, Math.PI * 2); ctx.fill(); }
      const g = ctx.createRadialGradient(peg.x - 1, peg.y - 1, 0.5, peg.x, peg.y, BOARD.pegRadius);
      g.addColorStop(0, '#f4f7fb'); g.addColorStop(1, '#7f8ea3');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(peg.x, peg.y, BOARD.pegRadius, 0, Math.PI * 2); ctx.fill();
    }
    this.pegFlash.forEach((v, i) => (this.pegFlash[i] = v * 0.9));

    // walls
    ctx.fillStyle = '#2a3441';
    ctx.fillRect(0, 0, 2, H); ctx.fillRect(W - 2, 0, 2, H);

    // ball (glowing Core)
    if (showBall) {
      const r = BOARD.ballRadius;
      if (fx) { const glow = ctx.createRadialGradient(bx, by, 1, bx, by, r * 2.4); glow.addColorStop(0, 'rgba(190,110,255,0.55)'); glow.addColorStop(1, 'rgba(190,110,255,0)'); ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(bx, by, r * 2.4, 0, Math.PI * 2); ctx.fill(); }
      const g = ctx.createRadialGradient(bx - r * 0.35, by - r * 0.35, 0.5, bx, by, r);
      g.addColorStop(0, '#f6e8ff'); g.addColorStop(0.45, '#b46bff'); g.addColorStop(1, '#5a1fa8');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(240,220,255,0.7)'; ctx.lineWidth = 0.8; ctx.stroke();
      if (this.phase === 'aim') {
        ctx.strokeStyle = 'rgba(210,170,255,0.35)'; ctx.setLineDash([2, 4]);
        ctx.beginPath(); ctx.moveTo(bx, by + r + 2); ctx.lineTo(bx, BOARD.rowTop - BOARD.pegRadius - 4); ctx.stroke(); ctx.setLineDash([]);
      }
    }
  }
}
