/**
 * v0.2.3 browser flow checks (headless Chrome, phone viewport): Merge label, first-merge tutorial, Core purchase confirmation
 * (threshold, cancel, confirm, duplicate taps), Rebirth screen figures. NOT a physical-device test.
 * Usage: npm run build && npx tsx scripts/v023-check.ts
 */
import puppeteer, { type Page } from 'puppeteer-core';
import { preview } from 'vite';
import { CONFIG } from '../src/core/config';
import { serialize } from '../src/core/save';
import { newState } from '../src/core/state';

const server = await preview({ root: process.cwd(), build: { outDir: 'dist' }, preview: { port: 4182, strictPort: true, host: '127.0.0.1' }, configFile: false, base: './' });
const url = 'http://127.0.0.1:4182/';
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
const fails: string[] = [];
const check = (ok: boolean, msg: string) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails.push(msg); };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function open(mut?: (s: ReturnType<typeof newState>) => void): Promise<Page> {
  const ctx = await browser.createBrowserContext(); const page = await ctx.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument('window.__name = (f) => f');
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  (page as any).__errors = errors;
  if (mut) { const s = newState(Date.now()); mut(s); await page.evaluateOnNewDocument((k, t) => { if (!localStorage.getItem('__seeded')) { localStorage.setItem(k, t); localStorage.setItem('__seeded', '1'); } }, CONFIG.saveKey, serialize(s, Date.now())); }
  await page.goto(url, { waitUntil: 'networkidle0' }); await sleep(600);
  return page;
}
const go = async (page: Page, screen: string) => { await page.click(`#nav button[data-screen="${screen}"]`); await sleep(350); };
const vis = (page: Page, sel: string) => page.evaluate((q) => { const e = document.querySelector(q); return !!e && !e.classList.contains('hidden') && (e as HTMLElement).offsetParent !== null || (!!e && getComputedStyle(e).position === 'fixed' && !e.classList.contains('hidden')); }, sel);

// --- Merge label + tutorial
{
  const page = await open((s) => { s.cash = 1000; s.balls = [{ id: 1, tier: 1 }, { id: 2, tier: 1 }]; s.nextBallId = 3; });
  await sleep(400);
  const label = await page.$eval('#btn-merge .act-t', (e) => e.textContent);
  const price = await page.$eval('#btn-merge-s', (e) => e.textContent);
  check(label === 'Merge', `merge button label is "Merge" (got "${label}")`);
  check(/^\$50$/.test(price ?? ''), `merge price shown ($50, got ${price})`);
  check(await vis(page, '#tip'), 'first-merge tip is shown when a pair exists and a merge is affordable');
  const txt = await page.$eval('#tip-text', (e) => e.textContent);
  check(/more valuable ball/.test(txt ?? ''), 'tip text explains merging');
  await page.click('#tip-ok'); await sleep(200);
  check(!(await vis(page, '#tip')), 'tip is dismissible');
  const seen = await page.evaluate(() => (window as any).__game.state.flags.mergeTutorialSeen);
  check(seen === true, 'tip completion is stored');
  await page.reload({ waitUntil: 'networkidle0' }); await sleep(500);
  check(!(await vis(page, '#tip')), 'tip does not return after reload');
  check(((page as any).__errors as string[]).length === 0, 'merge/tutorial: no console errors ' + JSON.stringify((page as any).__errors));
  await page.close();
}
// --- Core purchase confirmation
{
  const page = await open((s) => { s.meta.prestiges = 1; s.meta.cores = 5; s.meta.lifetimeCoresEarned = 5; });
  await go(page, 'tree'); await sleep(300);
  // select inc_ball (1 Core = 20 % of 5 -> confirmation)
  const sel = async (id: string) => { await page.evaluate((i) => { const g: any = document.querySelector(`[data-node="${i}"]`); g.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1, clientX: 0, clientY: 0 })); }, id); };
  void sel;
  await page.evaluate(() => { const n = document.querySelector('[data-node="inc_ball"]') as SVGGElement; const r = n.getBoundingClientRect(); (window as any).__pt = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  const pt = await page.evaluate(() => (window as any).__pt);
  await page.mouse.click(pt.x, pt.y); await sleep(300);
  check(!!(await page.$('#node-buy')), 'inspector with buy button opens');
  await page.click('#node-buy'); await sleep(250);
  check(await vis(page, '#modal'), 'confirmation shows for a purchase above 10% of available Cores');
  const body = await page.$eval('#modal-body', (e) => e.textContent ?? '');
  check(/Confirm Core Purchase/.test(body) && /20%/.test(body) && /5 → 4/.test(body) && /\+5% → \+4%/.test(body) && /immediately/.test(body), 'confirmation lists cost share, balances, passive bonus before/after and timing: ' + body.slice(0, 220).replace(/\s+/g, ' '));
  await page.click('#cp-cancel'); await sleep(200);
  let st = await page.evaluate(() => { const g = (window as any).__game; return { cores: g.state.meta.cores, rank: g.state.meta.skillRanks.inc_ball ?? 0 }; });
  check(st.cores === 5 && st.rank === 0, 'cancel buys nothing');
  await page.click('#node-buy'); await sleep(250);
  await page.evaluate(() => { const b = document.querySelector('#cp-ok') as HTMLButtonElement; b.click(); b.click(); b.click(); });
  await sleep(300);
  st = await page.evaluate(() => { const g = (window as any).__game; return { cores: g.state.meta.cores, rank: g.state.meta.skillRanks.inc_ball ?? 0 }; });
  check(st.cores === 4 && st.rank === 1, `confirming buys exactly once despite repeated taps (cores ${st.cores}, rank ${st.rank})`);
  check(((page as any).__errors as string[]).length === 0, 'confirmation: no console errors ' + JSON.stringify((page as any).__errors));
  // no confirmation at <= 10 %
  await page.evaluate(() => { const g = (window as any).__game; g.state.meta.cores = 100; });
  await page.evaluate(() => { const n = document.querySelector('[data-node="inc_pad"]') as SVGGElement; const r = n.getBoundingClientRect(); (window as any).__pt = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  const p2 = await page.evaluate(() => (window as any).__pt);
  await page.mouse.click(p2.x, p2.y); await sleep(300);
  await page.click('#node-buy'); await sleep(250);
  st = await page.evaluate(() => { const g = (window as any).__game; return { cores: g.state.meta.cores, rank: g.state.meta.skillRanks.inc_pad ?? 0 }; });
  check(st.rank === 1 && !(await vis(page, '#modal')), 'a purchase of 3% of available Cores needs no confirmation');
  await page.close();
}
// --- Rebirth screen
{
  const page = await open((s) => { s.run.cashEarned = s.meta.currentThreshold * 2; s.lifetime.cashEarned = s.run.cashEarned; s.run.playSeconds = 3000; });
  await go(page, 'rebirth'); await sleep(300);
  const txt = await page.$eval('#rebirth-body', (e) => e.textContent ?? '');
  for (const k of ['Core reward now', 'Next Core needs', 'Available Cores now', 'Available after Rebirth', 'Passive bonus now', 'Passive bonus after', 'Next requirement']) check(txt.includes(k), `Rebirth screen shows "${k}"`);
  check(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)), 'Rebirth screen has no horizontal overflow');
  await page.close();
}
await browser.close(); await server.close();
console.log(fails.length ? `\n${fails.length} FAILED` : '\nall v0.2.3 checks passed');
process.exit(fails.length ? 1 : 0);
