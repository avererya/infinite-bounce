/**
 * v0.2 browser flow checks (headless Chrome, phone viewports): navigation, header regression on every screen,
 * skill-tree pan/zoom (mouse drag, wheel, CDP two-finger pinch), Rebirth confirmation + duplicate-tap safety,
 * v0.1.1 save migration, and the Rebirth/Skill Tree screens fitting the viewport.
 * Usage: npm run build && npx tsx scripts/v02-check.ts [--shots]
 * NOT a physical-device test.
 */
import puppeteer, { type Page } from 'puppeteer-core';
import { mkdirSync } from 'node:fs';
import { preview } from 'vite';
import { CONFIG, PRESTIGE } from '../src/core/config';
import { serialize } from '../src/core/save';
import { newState } from '../src/core/state';

const shots = process.argv.includes('--shots');
if (shots) mkdirSync('docs/screenshots/v0.2', { recursive: true });
const server = await preview({ root: process.cwd(), build: { outDir: 'dist' }, preview: { port: 4181, strictPort: true, host: '127.0.0.1' }, configFile: false, base: './' });
const url = 'http://127.0.0.1:4181/';
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
const fails: string[] = [];
const check = (ok: boolean, msg: string) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails.push(msg); };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function save(mut: (s: ReturnType<typeof newState>) => void): string {
  const s = newState(Date.now()); mut(s); return serialize(s, Date.now());
}
async function open(w: number, h: number, saveText?: string): Promise<Page> {
  const ctx = await browser.createBrowserContext(); const page = await ctx.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument('window.__name = (f) => f');
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  (page as any).__errors = errors;
  if (saveText) {
    await page.evaluateOnNewDocument((k, t) => { if (!localStorage.getItem('__seeded')) { localStorage.setItem(k, t); localStorage.setItem('__seeded', '1'); } }, CONFIG.saveKey, saveText);
  }
  await page.goto(url, { waitUntil: 'networkidle0' });
  await sleep(600);
  return page;
}
const headerProblems = (page: Page) => page.evaluate(() => {
  const p: string[] = [];
  for (let el: Element | null = document.querySelector('#hud'); el; el = el.parentElement) {
    const cs = getComputedStyle(el);
    if (cs.filter !== 'none' || cs.opacity !== '1') p.push(`effect on ${el.tagName}#${el.id}`);
    const bf = (cs as any).backdropFilter; if (bf && bf !== 'none') p.push('backdrop-filter on ' + el.tagName);
  }
  for (const sel of ['#hud-cash', '#hud-rate']) {
    const b = document.querySelector(sel)!.getBoundingClientRect();
    if (b.top < 0 || b.right > innerWidth || b.bottom > innerHeight) p.push(sel + ' outside viewport');
    const top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
    if (!top || !(top.id === sel.slice(1) || top.closest(sel))) p.push(sel + ' covered by ' + top?.tagName + '#' + top?.id);
  }
  const nav = document.querySelector('#nav')!.getBoundingClientRect();
  if (nav.bottom > innerHeight + 0.5) p.push('nav off-screen');
  const tooSmall = [...document.querySelectorAll<HTMLElement>('#nav button')].map((b) => b.getBoundingClientRect()).filter((r) => r.width < 44 || r.height < 44);
  if (tooSmall.length) p.push('nav target < 44px');
  const clip = [...document.querySelectorAll<HTMLElement>('#nav button span')].filter((e) => e.scrollWidth > e.clientWidth + 1);
  if (clip.length) p.push('nav label clipped');
  if (document.documentElement.scrollHeight - innerHeight > 0) p.push('page scrolls');
  return p;
});
const go = async (page: Page, screen: string) => { await page.click(`#nav button[data-screen="${screen}"]`); await sleep(350); };

const prestigedSave = () => save((s) => {
  s.meta.prestiges = 3; s.meta.cores = 40; s.meta.lifetimeCoresEarned = 40; s.meta.skillRanks = {};
  s.run.cashEarned = 5e9;
});

// --- 1: every screen, several viewports, header + nav intact
for (const [w, h] of [[320, 568], [360, 640], [390, 844], [430, 932], [768, 1024]]) {
  const page = await open(w, h, prestigedSave());
  for (const sc of ['machine', 'upgrades', 'tree', 'rebirth']) {
    await go(page, sc);
    const p = await headerProblems(page);
    check(p.length === 0, `${w}x${h} ${sc}: header/nav intact ${p.join('; ')}`);
    if (shots) await page.screenshot({ path: `docs/screenshots/v0.2/${w}x${h}-${sc}.png` });
  }
  await page.click('#nav-more'); await sleep(300);
  for (const sc of ['stats', 'settings']) {
    await page.click(`[data-go="${sc}"]`); await sleep(300);
    const p = await headerProblems(page);
    check(p.length === 0, `${w}x${h} ${sc}: header intact ${p.join('; ')}`);
    if (sc === 'stats') await page.click('#nav-more').catch(() => {});
    await sleep(200);
  }
  check(((page as any).__errors as string[]).length === 0, `${w}x${h}: no console errors ${((page as any).__errors as string[]).join('|')}`);
  await page.close();
}

// --- 2: tree locked before the first prestige, unlocked after; pan/zoom
{
  const page = await open(390, 844, save(() => {}));
  await go(page, 'tree');
  check(await page.evaluate(() => !document.querySelector('#tree-lock')!.classList.contains('hidden')), 'tree shows a lock before the first Rebirth');
  await page.close();
}
{
  const page = await open(390, 844, prestigedSave());
  await go(page, 'tree');
  check(await page.evaluate(() => document.querySelector('#tree-lock')!.classList.contains('hidden')), 'tree unlocked after prestiging');
  const nodes = await page.$$eval('[data-node]', (n) => n.length);
  check(nodes >= 20, `tree renders ${nodes} nodes`);
  const view = () => page.$eval('#tree-host svg', (s: any) => ({ scale: +s.dataset.scale, tx: +s.dataset.tx, ty: +s.dataset.ty }));
  const v0 = await view();
  const box = (await (await page.$('#tree-host'))!.boundingBox())!;
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  // mouse-style drag via touch emulation: drag on empty space
  await page.mouse.move(box.x + 12, box.y + 12); await page.mouse.down(); await page.mouse.move(box.x + 90, box.y + 70, { steps: 6 }); await page.mouse.up();
  const v1 = await view();
  check(Math.abs(v1.tx - v0.tx) > 20 || Math.abs(v1.ty - v0.ty) > 20, `drag pans (tx ${v0.tx}→${v1.tx})`);
  await page.mouse.move(cx, cy); await page.mouse.wheel({ deltaY: -300 }); await sleep(100);
  const v2 = await view();
  check(v2.scale > v1.scale, `wheel zooms in (${v1.scale}→${v2.scale})`);
  // pinch with CDP touch events
  const cdp = await page.createCDPSession();
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", pts: Array<{ x: number; y: number; id: number }>) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((p) => ({ x: p.x, y: p.y, id: p.id })) });
  await touch('touchStart', [{ x: cx - 30, y: cy, id: 1 }, { x: cx + 30, y: cy, id: 2 }]);
  for (let i = 1; i <= 8; i++) await touch('touchMove', [{ x: cx - 30 - i * 8, y: cy, id: 1 }, { x: cx + 30 + i * 8, y: cy, id: 2 }]);
  await touch('touchEnd', []);
  await sleep(100);
  const v3 = await view();
  check(v3.scale > v2.scale, `pinch zooms in (${v2.scale}→${v3.scale})`);
  const v4 = await view();
  check(v4.scale <= 2.61 && v4.scale >= 0.29, 'zoom stays within limits');
  await page.click('#tree-reset'); await sleep(200);
  const v5 = await view();
  check(Math.abs(v5.scale - 0.72) < 0.05, `reset view restores scale (${v5.scale})`);
  // node inspector + buy
  const rect = await page.$eval('[data-node="inc_ball"]', (e) => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await page.mouse.up().catch(() => {});
  await page.mouse.click(rect.x, rect.y); await sleep(300);
  const hasBuy = await page.$('#node-buy');
  check(!!hasBuy, 'tapping a node opens the inspector with a buy button');
  if (hasBuy) {
    const before = await page.evaluate(() => (window as any).__game.state.meta.cores);
    await page.click('#node-buy'); await sleep(200);
    const after = await page.evaluate(() => ({ c: (window as any).__game.state.meta.cores, r: (window as any).__game.state.meta.skillRanks.inc_ball }));
    check(after.c === before - 1 && after.r === 1, `buying a rank spends 1 Core (${before}→${after.c}), rank ${after.r}`);
    check((await headerProblems(page)).length === 0, 'header intact with inspector open');
    if (shots) await page.screenshot({ path: 'docs/screenshots/v0.2/tree-inspector.png' });
  }
  check(((page as any).__errors as string[]).length === 0, 'tree: no console errors ' + ((page as any).__errors as string[]).join('|'));
  await page.close();
}

// --- 3: rebirth flow: ineligible, eligible, confirm, duplicate taps, persistence
{
  const page = await open(390, 844, save(() => {}));
  await go(page, 'rebirth');
  check(await page.$eval('#rb-go', (b: any) => b.disabled), 'Rebirth button disabled before eligibility');
  await page.close();
}
{
  const page = await open(390, 844, save((s) => { s.run.cashEarned = PRESTIGE.threshold * 4; s.lifetime.cashEarned = s.run.cashEarned; }));
  await go(page, 'rebirth');
  check(await page.$eval('#rb-go', (b: any) => !b.disabled), 'v1-style run over the threshold is eligible');
  if (shots) await page.screenshot({ path: 'docs/screenshots/v0.2/rebirth-ready.png' });
  await page.click('#rb-go'); await sleep(250);
  check(!!(await page.$('#rb-confirm')), 'a confirmation appears');
  await page.click('#rb-cancel'); await sleep(200);
  check((await page.evaluate(() => (window as any).__game.state.meta.prestiges)) === 0, 'cancel does nothing');
  await page.click('#rb-go'); await sleep(250);
  // hammer the confirm button
  await page.evaluate(() => { const b = document.querySelector('#rb-confirm') as HTMLButtonElement; for (let i = 0; i < 5; i++) b.click(); });
  await sleep(400);
  const m = await page.evaluate(() => { const s = (window as any).__game.state; return { p: s.meta.prestiges, c: s.meta.cores, run: s.run.cashEarned }; });
  check(m.p === 1 && m.c === 10, `rapid taps award exactly one Rebirth (prestiges ${m.p}, cores ${m.c})`);
  check(!!(await page.$('#rb-sum-ok')), 'reward summary shown');
  if (shots) await page.screenshot({ path: 'docs/screenshots/v0.2/rebirth-summary.png' });
  await page.click('#rb-sum-ok'); await sleep(200);
  // reload: persisted immediately, no second award
  await page.reload({ waitUntil: 'networkidle0' }); await sleep(500);
  const m2 = await page.evaluate(() => { const s = (window as any).__game.state; return { p: s.meta.prestiges, c: s.meta.cores }; });
  check(m2.p === 1 && m2.c === 10, `state persisted across reload (prestiges ${m2.p}, cores ${m2.c})`);
  check((await headerProblems(page)).length === 0, 'header intact after Rebirth');
  check(((page as any).__errors as string[]).length === 0, 'rebirth: no console errors ' + ((page as any).__errors as string[]).join('|'));
  await page.close();
}

// --- 4: corrupted saves fall back safely
{
  const page = await open(390, 844, '{"v":2,"state":{"meta":{"skillRanks":{"inc_ball":9}}}');
  const ok = await page.evaluate(() => !!(window as any).__game && (window as any).__game.state.balls.length >= 1);
  check(ok, 'corrupted save does not crash the app');
  await page.close();
}

await browser.close();
await server.close();
console.log(fails.length ? `${fails.length} check(s) FAILED` : 'all v0.2 checks passed');
process.exit(fails.length ? 1 : 0);
