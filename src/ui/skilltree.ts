import { ROOT_ID, SKILL_NODES, BRANCH_INFO, type SkillNodeDef } from '../core/skillconfig';
import { NODE_BY_ID, describeEffect, nodeStatus, rankCost, rankOf, treeUnlocked, type NodeStatus } from '../core/skills';
import { formatNumber } from '../core/format';
import type { Game } from '../game';

const SVGNS = 'http://www.w3.org/2000/svg';
const R = 29;
export const TREE_MIN_SCALE = 0.3;
export const TREE_MAX_SCALE = 2.6;
export const TREE_START_SCALE = 0.72;

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}, parent?: Element): SVGElementTagNameMap[K] {
  const e = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  parent?.appendChild(e);
  return e;
}

/**
 * Interactive skill tree (SVG): drag/touch to pan, pinch / wheel to zoom, tap a node to inspect it.
 * View state is exposed through data attributes on the <svg> so tests can assert pan/zoom behaviour.
 */
export class SkillTreeView {
  readonly svg: SVGSVGElement;
  private g: SVGGElement;
  private nodeEls = new Map<string, { g: SVGGElement; circle: SVGCircleElement; ring: SVGCircleElement; icon: SVGTextElement; rank: SVGTextElement; name: SVGTextElement }>();
  private edgeEls: Array<{ line: SVGPathElement; from: string; to: string }> = [];
  tx = 0; ty = 0; scale = TREE_START_SCALE;
  private pointers = new Map<number, { x: number; y: number }>();
  private dragMoved = false;
  private downAt: { x: number; y: number; id: string | null } | null = null;
  private pinchStart: { dist: number; scale: number; cx: number; cy: number; tx: number; ty: number } | null = null;
  selected: string | null = null;
  onSelect: (id: string | null) => void = () => {};

  constructor(private host: HTMLElement, private game: Game) {
    this.svg = el('svg', { class: 'tree-svg', role: 'application', 'aria-label': 'Skill tree' });
    this.svg.style.touchAction = 'none';
    this.g = el('g', {}, this.svg);
    this.defs();
    this.build();
    host.appendChild(this.svg);
    this.bind();
    new ResizeObserver(() => { if (!this.initialized) this.resetView(); }).observe(host);
  }

  private initialized = false;

  private defs() {
    const defs = el('defs', {}, this.svg);
    const f = el('filter', { id: 'node-glow', x: '-60%', y: '-60%', width: '220%', height: '220%' }, defs);
    el('feDropShadow', { dx: 0, dy: 0, stdDeviation: 5, 'flood-color': '#ffffff', 'flood-opacity': 0.55 }, f);
  }

  private build() {
    // edges first (under nodes)
    for (const n of SKILL_NODES) {
      for (const p of n.prereqs) {
        const a = NODE_BY_ID[p];
        const line = el('path', { class: 'edge', d: this.edgePath(a, n), 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' }, this.g);
        this.edgeEls.push({ line, from: p, to: n.id });
      }
    }
    for (const n of SKILL_NODES) {
      const color = BRANCH_INFO[n.branch].color;
      const g = el('g', { class: 'node', 'data-node': n.id, transform: `translate(${n.x} ${n.y})`, tabindex: 0, role: 'button', 'aria-label': n.name }, this.g);
      // big transparent hit target for fingers
      el('circle', { r: R + 14, fill: 'transparent' }, g);
      const ring = el('circle', { r: R + 6, fill: 'none', 'stroke-width': 4, 'stroke-linecap': 'round', transform: 'rotate(-90)', stroke: color }, g);
      const circle = el('circle', { r: R, 'stroke-width': 3, stroke: color }, g);
      const icon = el('text', { class: 'node-icon', y: 8, 'text-anchor': 'middle', 'font-size': n.id === ROOT_ID ? 30 : 24 }, g);
      icon.textContent = n.icon;
      const name = el('text', { class: 'node-name', y: R + 22, 'text-anchor': 'middle', 'font-size': 12 }, g);
      name.textContent = n.name;
      const rank = el('text', { class: 'node-rank', y: R + 37, 'text-anchor': 'middle', 'font-size': 12 }, g);
      this.nodeEls.set(n.id, { g, circle, ring, icon, rank, name });
    }
  }

  private edgePath(a: SkillNodeDef, b: SkillNodeDef): string {
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    // slight curve for an organic look
    const dx = b.x - a.x, dy = b.y - a.y;
    const cx = mx - dy * 0.12, cy = my + dx * 0.12;
    return `M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`;
  }

  // ---------- state-driven styling ----------
  update() {
    const s = this.game.state;
    const unlocked = treeUnlocked(s.meta);
    this.svg.classList.toggle('tree-locked', !unlocked);
    for (const n of SKILL_NODES) {
      const e = this.nodeEls.get(n.id)!;
      const status: NodeStatus = n.id === ROOT_ID || n.hub ? 'maxed' : nodeStatus(s.meta, n);
      const rank = rankOf(s.meta, n.id);
      const color = BRANCH_INFO[n.branch].color;
      e.g.setAttribute('class', `node st-${status}${rank > 0 && rank < n.maxRank ? ' partial' : ''}${this.selected === n.id ? ' selected' : ''}`);
      e.g.style.setProperty('--c', color);
      e.g.removeAttribute('filter');
      if (status === 'available' && unlocked) e.circle.setAttribute('filter', 'url(#node-glow)'); else e.circle.removeAttribute('filter');
      e.circle.setAttribute('stroke', status === 'locked' || status === 'reserved' ? '#3a4656' : color);
      e.circle.setAttribute('fill', status === 'maxed' ? color : status === 'reserved' ? '#0e1319' : '#121821');
      e.icon.setAttribute('fill', status === 'maxed' ? '#08121a' : status === 'locked' || status === 'reserved' ? '#5b697d' : color);
      e.name.setAttribute('fill', status === 'locked' || status === 'reserved' ? '#6b7a8e' : '#dbe5f1');
      e.rank.setAttribute('fill', status === 'maxed' ? color : '#8a99ad');
      e.rank.textContent = n.id === ROOT_ID || n.hub ? '' : n.reserved ? 'reserved' : `${rank}/${n.maxRank}`;
      // progress ring for partially / fully upgraded nodes
      const frac = n.id === ROOT_ID || n.reserved || n.hub ? 0 : rank / n.maxRank;
      const circ = 2 * Math.PI * (R + 6);
      e.ring.setAttribute('stroke-dasharray', `${circ * frac} ${circ}`);
      e.ring.setAttribute('opacity', frac > 0 ? '1' : '0');
      if (status === 'reserved') e.circle.setAttribute('stroke-dasharray', '5 5'); else e.circle.removeAttribute('stroke-dasharray');
    }
    for (const ed of this.edgeEls) {
      const from = NODE_BY_ID[ed.from], to = NODE_BY_ID[ed.to];
      const open = rankOf(s.meta, from.id) >= to.prereqRanks && !to.reserved && unlocked;
      ed.line.setAttribute('stroke', open ? BRANCH_INFO[to.branch].color : '#2a3441');
      ed.line.setAttribute('opacity', open ? '0.85' : '0.7');
      if (to.reserved) ed.line.setAttribute('stroke-dasharray', '2 9'); else ed.line.removeAttribute('stroke-dasharray');
    }
  }

  // ---------- pan / zoom ----------
  private apply() {
    this.g.setAttribute('transform', `translate(${this.tx} ${this.ty}) scale(${this.scale})`);
    this.svg.dataset.scale = this.scale.toFixed(3);
    this.svg.dataset.tx = this.tx.toFixed(1);
    this.svg.dataset.ty = this.ty.toFixed(1);
  }

  resetView() {
    const r = this.host.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    this.initialized = true;
    this.scale = TREE_START_SCALE;
    this.tx = r.width / 2;
    this.ty = r.height / 2 - 10;
    this.apply();
  }

  /** zoom keeping the point (px,py) (host-relative CSS px) fixed */
  zoomAt(px: number, py: number, factor: number) {
    const ns = Math.min(TREE_MAX_SCALE, Math.max(TREE_MIN_SCALE, this.scale * factor));
    const k = ns / this.scale;
    this.tx = px - (px - this.tx) * k;
    this.ty = py - (py - this.ty) * k;
    this.scale = ns;
    this.apply();
  }

  private local(e: PointerEvent | WheelEvent) {
    const r = this.host.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  private bind() {
    const svg = this.svg;
    svg.addEventListener('wheel', (e) => {
      e.preventDefault();
      const p = this.local(e);
      this.zoomAt(p.x, p.y, Math.exp(-e.deltaY * 0.0015));
    }, { passive: false });

    svg.addEventListener('pointerdown', (e) => {
      try { svg.setPointerCapture?.(e.pointerId); } catch { /* synthetic or already-released pointer */ }
      const p = this.local(e);
      this.pointers.set(e.pointerId, p);
      if (this.pointers.size === 1) {
        this.dragMoved = false;
        const hit = (e.target as Element).closest?.('[data-node]');
        this.downAt = { x: p.x, y: p.y, id: hit ? hit.getAttribute('data-node') : null };
      } else if (this.pointers.size === 2) {
        this.dragMoved = true; // a pinch is never a tap
        const [a, b] = [...this.pointers.values()];
        this.pinchStart = { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, scale: this.scale, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, tx: this.tx, ty: this.ty };
      }
    });

    svg.addEventListener('pointermove', (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      const prev = this.pointers.get(e.pointerId)!;
      const p = this.local(e);
      this.pointers.set(e.pointerId, p);
      if (this.pointers.size === 1) {
        if (!this.dragMoved && this.downAt && Math.hypot(p.x - this.downAt.x, p.y - this.downAt.y) > 7) this.dragMoved = true;
        if (this.dragMoved) { this.tx += p.x - prev.x; this.ty += p.y - prev.y; this.apply(); }
      } else if (this.pointers.size >= 2 && this.pinchStart) {
        const [a, b] = [...this.pointers.values()];
        const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
        const ns = Math.min(TREE_MAX_SCALE, Math.max(TREE_MIN_SCALE, this.pinchStart.scale * (dist / this.pinchStart.dist)));
        const k = ns / this.pinchStart.scale;
        // keep the world point under the initial pinch centre under the current centre (also pans)
        this.tx = cx - (this.pinchStart.cx - this.pinchStart.tx) * k;
        this.ty = cy - (this.pinchStart.cy - this.pinchStart.ty) * k;
        this.scale = ns;
        this.apply();
      }
    });

    const end = (e: PointerEvent) => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) this.pinchStart = null;
      if (this.pointers.size === 0) {
        if (!this.dragMoved && this.downAt) this.tap(this.downAt.id);
        this.downAt = null;
      } else if (this.pointers.size === 1) {
        // continue panning with the remaining finger without a jump
        this.downAt = null;
      }
    };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', (e) => { this.pointers.delete(e.pointerId); this.pinchStart = null; this.downAt = null; });
    svg.addEventListener('keydown', (e) => {
      const t = (e.target as Element).closest?.('[data-node]');
      if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); this.tap(t.getAttribute('data-node')); }
    });
  }

  private tap(id: string | null) {
    this.selected = id;
    this.update();
    this.onSelect(id);
  }

  select(id: string | null) { this.selected = id; this.update(); }

  /** summary text for a node, shared by the inspection sheet and tests */
  static details(game: Game, id: string) {
    const s = game.state, n = NODE_BY_ID[id];
    const rank = rankOf(s.meta, id);
    const atMax = rank >= n.maxRank;
    return {
      node: n, rank, atMax,
      status: id === ROOT_ID || n.hub ? ('maxed' as NodeStatus) : nodeStatus(s.meta, n),
      current: rank > 0 ? describeEffect(n, rank) : '—',
      next: atMax ? 'MAX' : describeEffect(n, rank + 1),
      cost: atMax || n.reserved || n.hub ? 0 : rankCost(n, rank),
      prereqNames: n.prereqs.map((p) => `${NODE_BY_ID[p].name}${n.prereqRanks > 1 ? ` rank ${n.prereqRanks}` : ''}`),
      costFmt: formatNumber,
    };
  }
}
