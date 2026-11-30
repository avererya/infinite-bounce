import { PAD_THICKNESS, type Chamber } from '../physics/chambers';

/** Small SVG outline of a chamber with its pad sockets (used by the Rebirth chamber picker). No external assets. */
export function chamberPreviewSvg(c: Chamber, opts: { locked?: boolean; padsFilled?: number; width?: number } = {}): string {
  const w = opts.width ?? 54;
  const pts = c.points.map((p) => `${p.x},${p.y}`).join(' ');
  const stroke = opts.locked ? '#4a5463' : c.accent;
  const pads = c.slots.map((s) => {
    const filled = opts.padsFilled === undefined ? true : s.index < opts.padsFilled;
    const dx = Math.cos(s.angle) * s.length / 2, dy = Math.sin(s.angle) * s.length / 2;
    return `<line x1="${(s.cx - dx).toFixed(1)}" y1="${(s.cy - dy).toFixed(1)}" x2="${(s.cx + dx).toFixed(1)}" y2="${(s.cy + dy).toFixed(1)}" stroke="${opts.locked ? '#5b6676' : filled ? c.accent : '#6b7788'}" stroke-width="${PAD_THICKNESS * 2.4}" stroke-linecap="round" opacity="${filled ? 1 : 0.45}"/>`;
  }).join('');
  const disp = `<rect x="${c.dispenser.x - 24}" y="14" width="48" height="22" rx="6" fill="${opts.locked ? '#3a4452' : '#566175'}"/>`;
  return `<svg class="chpv" viewBox="0 0 400 620" width="${w}" height="${Math.round((w * 620) / 400)}" aria-hidden="true">
    <polygon points="${pts}" fill="#0c1118" stroke="${stroke}" stroke-width="16" stroke-linejoin="round"/>${disp}${pads}</svg>`;
}
