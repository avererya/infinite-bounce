/**
 * Mobile layout + header-visibility checks in headless Chrome across portrait viewports,
 * with and without simulated notch/home-indicator safe areas.
 * Usage: npm run build && npx tsx scripts/layout-check.ts [--dist dist] [--shots]
 * Exit code 1 on any failed check.
 */
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
import { preview } from 'vite';

const arg = (k: string, d: string) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const dist = arg('dist', 'dist');
const shots = process.argv.includes('--shots');
const chrome = process.env.CHROME_PATH ?? '/usr/bin/google-chrome';

const server = await preview({ root: process.cwd(), build: { outDir: dist }, preview: { port: 4180, strictPort: true, host: '127.0.0.1' }, configFile: false, base: './' });
const url = 'http://127.0.0.1:4180/';
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--no-sandbox'] });

const viewports = [
  { name: 'iPhone SE 1st (320×568)', w: 320, h: 568 }, { name: 'small Android (360×640)', w: 360, h: 640 },
  { name: 'iPhone SE (375×667)', w: 375, h: 667 }, { name: 'iPhone 14 (390×844)', w: 390, h: 844 },
  { name: 'Pixel 7 (412×915)', w: 412, h: 915 }, { name: 'iPhone Pro Max (430×932)', w: 430, h: 932 },
  { name: 'tablet portrait (768×1024)', w: 768, h: 1024 },
];
const safeAreas = [{ name: 'no safe area', sat: 0, sab: 0 }, { name: 'notch (47/34)', sat: 47, sab: 34 }];

let failures = 0;
const rows: Record<string, unknown>[] = [];
if (shots) mkdirSync('docs/screenshots/layout', { recursive: true });

for (const vp of viewports) for (const sa of safeAreas) {
  const page = await browser.newPage();
  await page.setViewport({ width: vp.w, height: vp.h, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument('window.__name = (f) => f'); // tsx/esbuild helper used inside evaluate callbacks
  if (sa.sat || sa.sab) await page.evaluateOnNewDocument((sat, sab) => {
    document.addEventListener('DOMContentLoaded', () => {
      const st = document.createElement('style'); st.textContent = `:root{--sat:${sat}px !important;--sab:${sab}px !important}`; document.head.appendChild(st);
    });
  }, sa.sat, sa.sab);
  await page.goto(url, { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 700));
  const r = await page.evaluate(() => {
    const rect = (sel: string) => document.querySelector(sel)!.getBoundingClientRect();
    const hud = rect('#hud'), cash = rect('#hud-cash'), rate = rect('#hud-rate'), chips = rect('.hud-chips'), canvas = rect('#game'), actions = rect('#actions'), nav = rect('#nav');
    const problems: string[] = [];
    // 1. every header element fully inside the viewport
    for (const [n, b] of Object.entries({ cash, rate, chips })) if (b.top < 0 || b.left < 0 || b.right > innerWidth + 0.5 || b.bottom > innerHeight) problems.push(`${n} outside viewport`);
    // 2. nothing overlays the header: the topmost element at each header text centre is the header text itself
    for (const sel of ['#hud-cash', '#hud-rate', '#hud-balls', '#hud-pads', '#hud-tier', '#hud-run']) {
      const el = document.querySelector(sel)!, b = el.getBoundingClientRect();
      const top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      if (!top || !(el === top || el.contains(top) || top.contains(el))) problems.push(`${sel} covered by ${top?.tagName}#${top?.id}.${top?.className}`);
    }
    // 3. no blur / fade / mask / filter / low opacity on the header or any ancestor, and header bg is opaque
    for (let el: Element | null = document.querySelector('#hud'); el; el = el.parentElement) {
      const cs = getComputedStyle(el);
      if (cs.filter !== 'none' || (cs as any).backdropFilter !== 'none' && (cs as any).backdropFilter !== undefined || cs.opacity !== '1' || ((cs as any).maskImage && (cs as any).maskImage !== 'none')) problems.push(`effect on ${el.tagName}#${el.id}: filter=${cs.filter} opacity=${cs.opacity}`);
    }
    const bg = getComputedStyle(document.querySelector('#hud')!).backgroundColor;
    if (/rgba\(.*,\s*0(\.\d+)?\)$/.test(bg) || bg === 'transparent') problems.push('header background not opaque: ' + bg);
    if (getComputedStyle(document.querySelector('#hud-cash')!).textShadow !== 'none') problems.push('cash text has a text-shadow glow');
    // 4. canvas uses whole CSS pixels (no resampling blur)
    if (!Number.isInteger(canvas.width) || !Number.isInteger(canvas.height)) problems.push(`canvas CSS size fractional ${canvas.width}x${canvas.height}`);
    // 5. nav + actions reachable, no page scroll, header has breathing room below the safe area
    if (nav.bottom > innerHeight + 0.5) problems.push('bottom nav off screen');
    if (actions.bottom > nav.top + 0.5) problems.push('actions overlap nav');
    const scroll = document.documentElement.scrollHeight - innerHeight;
    if (scroll > 0) problems.push('page scrolls by ' + scroll);
    const minTarget = Math.min(...[...document.querySelectorAll<HTMLElement>('#actions button, #nav button')].map((b) => { const r = b.getBoundingClientRect(); return Math.min(r.width, r.height); }));
    if (minTarget < 44) problems.push('touch target < 44px: ' + minTarget);
    const sat = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat')) || 0;
    return { problems, topGap: Math.round(cash.top - sat - 0), canvasW: Math.round(canvas.width), canvasH: Math.round(canvas.height), hudH: Math.round(hud.height), minTarget: Math.round(minTarget), mergeText: (document.querySelector('#btn-merge') as HTMLElement).innerText.replace(/\n/g, ' | ') };
  });
  // header label clipping for the merge button text
  const mergeFits = await page.evaluate(() => { const b = document.querySelector('#btn-merge .act-t') as HTMLElement; return b.scrollWidth <= b.clientWidth + 1; });
  if (!mergeFits) r.problems.push('merge button title clipped');
  rows.push({ viewport: vp.name, safeArea: sa.name, 'header→cash gap': r.topGap, 'chamber px': `${r.canvasW}×${r.canvasH}`, 'hud h': r.hudH, 'min target': r.minTarget, result: r.problems.length ? 'FAIL: ' + r.problems.join('; ') : 'ok' });
  if (r.problems.length) failures++;
  if (shots && sa.sat === 0) await page.screenshot({ path: `docs/screenshots/layout/${vp.w}x${vp.h}.png` });
  await page.close();
}
console.table(rows);
await browser.close();
await server.close();
console.log(failures ? `${failures} layout configuration(s) FAILED` : 'all layout checks passed');
process.exit(failures ? 1 : 0);
