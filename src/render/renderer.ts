import { CONFIG, PAD_LEVEL_COLORS, tierDef } from '../core/config';
import { DEFAULT_CHAMBER, PAD_THICKNESS, WORLD_H, WORLD_W, getChamber, type Chamber } from '../physics/chambers';
import type { PhysicsWorld } from '../physics/world';

interface FloatText { x: number; y: number; text: string; age: number; life: number; color: string; size: number; active: boolean }

export interface RenderOptions { trails: boolean; floatingText: boolean; reducedEffects: boolean }

/** Canvas 2D renderer: all procedural art, no external assets. */
export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private bg: HTMLCanvasElement | null = null;
  private dpr = 1;
  
  private scale = 1; private offX = 0; private offY = 0;
  private sprites = new Map<number, HTMLCanvasElement>();
  private floats: FloatText[] = [];
  private chamber: Chamber = getChamber(DEFAULT_CHAMBER);
  private flash: number[] = new Array(this.chamber.slots.length).fill(0);
  private time = 0;
  private bursts: Array<{ x: number; y: number; age: number; color: string; core: string }> = [];
  selectedSlot = -1;
  /** v0.4.0: Overdrive running → restrained amber chamber border glow (two plain strokes, no blur/filters) */
  overdrive = false;
  private chamberPath: Path2D | null = null;
  opts: RenderOptions = { trails: true, floatingText: true, reducedEffects: false };

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    for (let i = 0; i < CONFIG.render.maxFloatingTexts; i++) {
      this.floats.push({ x: 0, y: 0, text: '', age: 0, life: 1, color: '#fff', size: 12, active: false });
    }
  }

  /** switch to another chamber's outline and pad sockets */
  setChamber(c: Chamber) {
    if (c === this.chamber) return;
    this.chamber = c;
    this.flash = new Array(c.slots.length).fill(0);
    this.selectedSlot = -1;
    this.bg = null;
  }

  resize(cssW: number, cssH: number) {
    // whole CSS pixels: a fractional canvas size is resampled by the browser and looks soft
    cssW = Math.floor(cssW); cssH = Math.floor(cssH);
    this.dpr = Math.min(CONFIG.render.maxDpr, window.devicePixelRatio || 1);
    this.canvas.width = Math.max(1, Math.round(cssW * this.dpr));
    this.canvas.height = Math.max(1, Math.round(cssH * this.dpr));
    this.canvas.style.width = cssW + 'px';
    this.canvas.style.height = cssH + 'px';
    this.scale = Math.min(cssW / WORLD_W, cssH / WORLD_H);
    this.offX = (cssW - WORLD_W * this.scale) / 2;
    this.offY = (cssH - WORLD_H * this.scale) / 2;
    this.bg = null; // rebuild background
  }

  /** client (CSS px relative to canvas) -> world coordinates */
  toWorld(px: number, py: number) {
    return { x: (px - this.offX) / this.scale, y: (py - this.offY) / this.scale };
  }

  /** nearest pad slot to a world point (within radius), or -1 */
  slotAt(wx: number, wy: number, radius = 34): number {
    let best = -1, bd = radius * radius;
    for (const s of this.chamber.slots) {
      const d = (s.cx - wx) ** 2 + (s.cy - wy) ** 2;
      if (d < bd) { bd = d; best = s.index; }
    }
    return best;
  }

  /** brief expanding ring + sparks where a merge happened */
  mergeBurst(x: number, y: number, color: string, core: string) {
    if (this.bursts.length > 6) this.bursts.shift();
    this.bursts.push({ x, y, age: 0, color, core });
  }

  flashPad(slot: number) { this.flash[slot] = 1; }

  addFloat(x: number, y: number, text: string, color: string, big: boolean) {
    if (!this.opts.floatingText) return;
    let f = this.floats.find((q) => !q.active);
    if (!f) { // recycle the oldest
      f = this.floats.reduce((a, b) => (b.age / b.life > a.age / a.life ? b : a));
    }
    f.x = x + (Math.random() - 0.5) * 10; f.y = y; f.text = text; f.age = 0;
    f.life = big ? 1.1 : 0.8; f.color = color; f.size = big ? 15 : 11; f.active = true;
  }

  // ---------- sprites ----------
  private sprite(tier: number): HTMLCanvasElement {
    let c = this.sprites.get(tier);
    if (c) return c;
    c = drawBallSprite(tier, this.dpr * this.scale);
    this.sprites.set(tier, c);
    return c;
  }

  // ---------- static background ----------
  private buildBackground() {
    const c = document.createElement('canvas');
    c.width = this.canvas.width; c.height = this.canvas.height;
    const g = c.getContext('2d')!;
    g.setTransform(this.dpr * this.scale, 0, 0, this.dpr * this.scale, this.offX * this.dpr, this.offY * this.dpr);
    // page backdrop
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#07090d'; g.fillRect(0, 0, c.width, c.height);
    g.restore();
    // outer casing
    const path = new Path2D();
    const CHAMBER_POINTS = this.chamber.points;
    CHAMBER_POINTS.forEach((p, i) => (i ? path.lineTo(p.x, p.y) : path.moveTo(p.x, p.y)));
    path.closePath();
    this.chamberPath = path;
    // casing (metal frame): big stroke
    g.lineJoin = 'round';
    g.strokeStyle = '#1b222c'; g.lineWidth = 46; g.stroke(path);
    g.strokeStyle = '#2a3340'; g.lineWidth = 38; g.stroke(path);
    g.strokeStyle = '#232b36'; g.lineWidth = 30; g.stroke(path);
    // interior
    const gr = g.createLinearGradient(0, 40, 0, 560);
    gr.addColorStop(0, '#0f141b'); gr.addColorStop(1, '#0a0d12');
    g.fillStyle = gr; g.fill(path);
    // faint grid
    g.save(); g.clip(path);
    g.strokeStyle = 'rgba(120,150,190,0.05)'; g.lineWidth = 1;
    for (let x = 0; x <= WORLD_W; x += 20) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, WORLD_H); g.stroke(); }
    for (let y = 0; y <= WORLD_H; y += 20) { g.beginPath(); g.moveTo(0, y); g.lineTo(WORLD_W, y); g.stroke(); }
    const vg = g.createRadialGradient(200, 300, 40, 200, 300, 330);
    vg.addColorStop(0, 'rgba(60,90,140,0.10)'); vg.addColorStop(1, 'rgba(0,0,0,0.45)');
    g.fillStyle = vg; g.fillRect(0, 0, WORLD_W, WORLD_H);
    g.restore();
    // inner lip
    g.strokeStyle = '#3b4656'; g.lineWidth = 2; g.stroke(path);
    g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 1; g.stroke(path);
    // rivets
    g.fillStyle = '#566175';
    for (let i = 0; i < CHAMBER_POINTS.length; i++) {
      const a = CHAMBER_POINTS[i], b = CHAMBER_POINTS[(i + 1) % CHAMBER_POINTS.length];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      const n = Math.floor(len / 40);
      const dx = (b.x - a.x) / len, dy = (b.y - a.y) / len;
      const nx = dy, ny = -dx; // outward
      for (let k = 0; k <= n; k++) {
        const t = (k + 0.5) / (n + 1) * len;
        g.beginPath(); g.arc(a.x + dx * t + nx * 15, a.y + dy * t + ny * 15, 1.8, 0, Math.PI * 2); g.fill();
      }
    }
    // dispenser machine
    const dx = this.chamber.dispenser.x;
    g.fillStyle = '#323c4a';
    g.beginPath(); g.moveTo(dx - 52, 6); g.lineTo(dx + 52, 6); g.lineTo(dx + 52, 28); g.lineTo(dx + 24, 52); g.lineTo(dx - 24, 52); g.lineTo(dx - 52, 28); g.closePath(); g.fill();
    g.strokeStyle = '#4a586b'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#10151c';
    g.beginPath(); g.roundRect(dx - 17, 40, 34, 14, 4); g.fill();
    g.fillStyle = '#5b697d'; g.fillRect(dx - 40, 14, 80, 4);
    g.fillStyle = '#ffb300';
    for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(dx - 32 + i * 16, 24, 2.2, 0, Math.PI * 2); g.fill(); }
    this.bg = c;
  }

  // ---------- frame ----------
  draw(world: PhysicsWorld, padLevels: number[], dt: number) {
    this.time += dt;
    const ctx = this.ctx;
    if (!this.bg) this.buildBackground();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(this.bg!, 0, 0);
    ctx.setTransform(this.dpr * this.scale, 0, 0, this.dpr * this.scale, this.offX * this.dpr, this.offY * this.dpr);

    if (this.overdrive && this.chamberPath) {
      const pulse = this.opts.reducedEffects ? 0.5 : 0.42 + 0.18 * Math.sin(this.time * 4);
      ctx.save(); ctx.lineJoin = 'round';
      ctx.strokeStyle = `rgba(255,181,71,${(pulse * 0.35).toFixed(3)})`; ctx.lineWidth = 10; ctx.stroke(this.chamberPath);
      ctx.strokeStyle = `rgba(255,200,110,${pulse.toFixed(3)})`; ctx.lineWidth = 2.5; ctx.stroke(this.chamberPath);
      ctx.restore();
    }
    this.drawPads(ctx, padLevels, dt);
    this.drawBalls(ctx, world);
    this.drawBursts(ctx, dt);
    this.drawFloats(ctx, dt);
  }

  private drawBursts(ctx: CanvasRenderingContext2D, dt: number) {
    const life = 0.55;
    ctx.globalCompositeOperation = 'lighter';
    this.bursts = this.bursts.filter((b) => (b.age += dt) < life);
    for (const b of this.bursts) {
      const t = b.age / life, e = 1 - (1 - t) * (1 - t);
      ctx.globalAlpha = (1 - t) * 0.9;
      ctx.strokeStyle = b.color; ctx.lineWidth = 4 * (1 - t) + 1;
      ctx.beginPath(); ctx.arc(b.x, b.y, 8 + e * 38, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = b.core; ctx.globalAlpha = (1 - t) * 0.5;
      ctx.beginPath(); ctx.arc(b.x, b.y, 6 + e * 14, 0, Math.PI * 2); ctx.fill();
      if (!this.opts.reducedEffects) {
        ctx.globalAlpha = (1 - t) * 0.9; ctx.fillStyle = b.core;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + 0.4, r = 10 + e * 34;
          ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r, 2.2 * (1 - t) + 0.4, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }

  private drawPads(ctx: CanvasRenderingContext2D, levels: number[], dt: number) {
    const fx = !this.opts.reducedEffects;
    for (const s of this.chamber.slots) {
      const lvl = levels[s.index];
      ctx.save();
      ctx.translate(s.cx, s.cy);
      ctx.rotate(s.angle);
      if (lvl === undefined) {
        // empty socket
        ctx.strokeStyle = s.index === levels.length ? 'rgba(120,180,255,0.35)' : 'rgba(110,125,145,0.22)';
        ctx.setLineDash([4, 4]); ctx.lineWidth = 1.5;
        ctx.strokeRect(-s.length / 2, -PAD_THICKNESS / 2, s.length, PAD_THICKNESS);
      } else {
        const color = padColor(lvl);
        const f = this.flash[s.index];
        this.flash[s.index] = Math.max(0, f - dt * 5);
        if (fx) {
          ctx.shadowColor = color;
          ctx.shadowBlur = 6 + 14 * f + Math.min(10, lvl);
        }
        ctx.fillStyle = mix(color, '#ffffff', f * 0.8);
        ctx.beginPath(); ctx.roundRect(-s.length / 2, -PAD_THICKNESS / 2, s.length, PAD_THICKNESS, 3); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(-s.length / 2 + 4, -PAD_THICKNESS / 2 + 1, s.length - 8, 1.5);
        // level pips
        if (lvl > 1) {
          ctx.fillStyle = 'rgba(0,0,0,0.55)';
          ctx.font = 'bold 6px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(String(lvl), 0, 0.3);
        }
      }
      ctx.restore();
      if (s.index === this.selectedSlot) {
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.arc(s.cx + s.nx * 8, s.cy + s.ny * 8, 24, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    ctx.setLineDash([]);
  }

  private drawBalls(ctx: CanvasRenderingContext2D, world: PhysicsWorld) {
    const r = CONFIG.balls.radius;
    const len = CONFIG.physics.trailLength;
    const showTrails = this.opts.trails;
    // trails (additive)
    if (showTrails) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (const b of world.balls.values()) {
        if (b.trailCount < 2) continue;
        const def = tierDef(b.tier);
        ctx.strokeStyle = def.trail;
        const n = b.trailCount;
        // draw in 3 bands of decreasing alpha/width
        for (let band = 0; band < 3; band++) {
          const from = Math.floor((band * (n - 1)) / 3), to = Math.floor(((band + 1) * (n - 1)) / 3);
          if (to <= from) continue;
          ctx.globalAlpha = 0.08 + 0.17 * ((band + 1) / 3);
          ctx.lineWidth = r * (0.5 + 0.8 * ((band + 1) / 3));
          ctx.beginPath();
          for (let i = from; i <= to; i++) {
            const idx = (b.trailHead - n + i + len * 2) % len;
            const x = b.trail[idx * 2], y = b.trail[idx * 2 + 1];
            if (i === from) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }
    // balls via cached sprites
    ctx.globalCompositeOperation = this.opts.reducedEffects ? 'source-over' : 'lighter';
    const inv = 1 / (this.dpr * this.scale);
    ctx.save();
    for (const b of world.balls.values()) {
      const spr = this.sprite(b.tier);
      const w = spr.width * inv;
      ctx.drawImage(spr, b.body.position.x - w / 2, b.body.position.y - w / 2, w, w);
    }
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
  }

  private drawFloats(ctx: CanvasRenderingContext2D, dt: number) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const f of this.floats) {
      if (!f.active) continue;
      f.age += dt;
      if (f.age >= f.life) { f.active = false; continue; }
      const t = f.age / f.life;
      ctx.globalAlpha = 1 - t * t;
      ctx.font = `800 ${f.size}px system-ui, sans-serif`;
      const y = f.y - 10 - t * 26;
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.strokeText(f.text, f.x, y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, y);
    }
    ctx.globalAlpha = 1;
  }
}

/**
 * Draws one ball tier into its own canvas (cached by the renderer, so the per-frame cost is a single drawImage).
 * Tiers differ by colour, glow size, a surface mark (`pattern`), concentric energy rings and orbiting sparks.
 * `px` = canvas pixels per world unit. Also used by the ball-collection screen.
 */
export function drawBallSprite(tier: number, px: number, silhouette = false): HTMLCanvasElement {
  const def = tierDef(tier);
  const r = CONFIG.balls.radius;
  const ringExtra = def.rings ? 3 + def.rings * 2.2 : 0;
  const glowR = Math.max(r * def.glowSize, r + ringExtra + 2);
  const size = Math.ceil(glowR * 2 * px + 4);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const k = size / 2;
  const rr = r * px;
  if (silhouette) {
    g.fillStyle = '#1b2430';
    g.beginPath(); g.arc(k, k, rr, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#33414f'; g.lineWidth = Math.max(1, rr * 0.12); g.stroke();
    return c;
  }
  const gr = g.createRadialGradient(k, k, rr * 0.4, k, k, k);
  gr.addColorStop(0, hexA(def.glow, 0.55));
  gr.addColorStop(1, hexA(def.glow, 0));
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  const bd = g.createRadialGradient(k - rr * 0.35, k - rr * 0.4, rr * 0.1, k, k, rr);
  bd.addColorStop(0, '#ffffff');
  bd.addColorStop(0.35, def.color);
  bd.addColorStop(1, def.glow);
  g.fillStyle = bd;
  g.beginPath(); g.arc(k, k, rr, 0, Math.PI * 2); g.fill();
  // surface mark, clipped to the ball
  g.save();
  g.beginPath(); g.arc(k, k, rr, 0, Math.PI * 2); g.clip();
  const mark = 'rgba(0,0,0,0.42)', hi = 'rgba(255,255,255,0.75)';
  g.lineWidth = Math.max(1, rr * 0.16); g.lineCap = 'round';
  switch (def.pattern) {
    case 'band': g.fillStyle = mark; g.fillRect(k - rr, k - rr * 0.18, rr * 2, rr * 0.36); break;
    case 'cross': g.strokeStyle = hi; g.beginPath(); g.moveTo(k - rr * 0.7, k); g.lineTo(k + rr * 0.7, k); g.moveTo(k, k - rr * 0.7); g.lineTo(k, k + rr * 0.7); g.stroke(); break;
    case 'facet': g.strokeStyle = mark; g.beginPath(); for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; g.moveTo(k + Math.cos(a) * rr, k + Math.sin(a) * rr); g.lineTo(k - Math.cos(a) * rr, k - Math.sin(a) * rr); } g.stroke(); break;
    case 'stripes': g.strokeStyle = mark; g.beginPath(); for (const o of [-0.45, 0.45]) { g.moveTo(k + rr * o, k - rr); g.lineTo(k + rr * o, k + rr); } g.stroke(); break;
    case 'dots': g.fillStyle = mark; for (const [x, y] of [[-0.4, -0.35], [0.45, -0.1], [-0.1, 0.5]]) { g.beginPath(); g.arc(k + rr * x, k + rr * y, rr * 0.2, 0, Math.PI * 2); g.fill(); } break;
    case 'swirl': g.strokeStyle = mark; g.beginPath(); g.arc(k, k, rr * 0.5, 0.3, Math.PI * 1.7); g.stroke(); break;
    case 'bolt': g.strokeStyle = 'rgba(0,0,0,0.55)'; g.beginPath(); g.moveTo(k + rr * 0.2, k - rr * 0.8); g.lineTo(k - rr * 0.3, k + rr * 0.05); g.lineTo(k + rr * 0.3, k + rr * 0.05); g.lineTo(k - rr * 0.2, k + rr * 0.8); g.stroke(); break;
    case 'eye': g.fillStyle = 'rgba(0,0,0,0.6)'; g.beginPath(); g.arc(k, k, rr * 0.5, 0, Math.PI * 2); g.fill(); g.fillStyle = hi; g.beginPath(); g.arc(k, k, rr * 0.2, 0, Math.PI * 2); g.fill(); break;
    case 'star': g.strokeStyle = hi; g.beginPath(); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4; g.moveTo(k + Math.cos(a) * rr * 0.75, k + Math.sin(a) * rr * 0.75); g.lineTo(k - Math.cos(a) * rr * 0.75, k - Math.sin(a) * rr * 0.75); } g.stroke(); break;
    case 'halo': g.strokeStyle = hi; g.beginPath(); g.arc(k, k, rr * 0.55, 0, Math.PI * 2); g.stroke(); break;
    case 'split': g.fillStyle = mark; g.fillRect(k, k - rr, rr, rr * 2); break;
    default: break;
  }
  g.restore();
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = Math.max(1, rr * 0.08);
  g.beginPath(); g.arc(k, k, rr, 0, Math.PI * 2); g.stroke();
  // energy rings and orbiting sparks outside the ball
  for (let i = 0; i < def.rings; i++) {
    const rad = rr + (3 + i * 2.2) * px;
    g.strokeStyle = hexA(def.glow, 0.85 - i * 0.2); g.lineWidth = Math.max(1, px * 0.9);
    g.beginPath(); g.arc(k, k, rad, 0, Math.PI * 2); g.stroke();
  }
  if (def.sparks > 0) {
    const rad = rr + (3 + Math.max(0, def.rings - 1) * 2.2) * px;
    g.fillStyle = '#ffffff';
    for (let i = 0; i < def.sparks; i++) {
      const a = (i / def.sparks) * Math.PI * 2 + 0.3;
      g.beginPath(); g.arc(k + Math.cos(a) * rad, k + Math.sin(a) * rad, Math.max(1, px * 0.9), 0, Math.PI * 2); g.fill();
    }
  }
  return c;
}

export function padColor(level: number): string {
  if (level <= PAD_LEVEL_COLORS.length) return PAD_LEVEL_COLORS[level - 1];
  const hue = (level * 37) % 360;
  return `hsl(${hue} 100% 65%)`;
}

function hexA(color: string, a: number): string {
  if (color.startsWith('#')) {
    const n = parseInt(color.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }
  return color.replace(/\)$/, ` / ${a})`);
}

function mix(c1: string, c2: string, t: number): string {
  if (!c1.startsWith('#') || t <= 0) return c1;
  const a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16);
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}
