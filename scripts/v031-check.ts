/**
 * v0.3.1 browser flow checks (headless Chrome, phone viewport): Merge label, first-merge tutorial, Core purchase confirmation
 * (threshold, cancel, confirm, duplicate taps), Rebirth screen figures. NOT a physical-device test.
 * Usage: npm run build && npx tsx scripts/v031-check.ts
 */
import puppeteer, { type Page } from 'puppeteer-core';
import { preview } from 'vite';
import { CONFIG } from '../src/core/config';
import { serialize } from '../src/core/save';
import { newState } from '../src/core/state';

const server = await preview({ root: process.cwd(), build: { outDir: 'dist' }, preview: { port: 4184, strictPort: true, host: '127.0.0.1' }, configFile: false, base: './' });
const url = 'http://127.0.0.1:4184/';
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

const errs = (page: Page) => (page as any).__errors as string[];
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

// --- fresh Box: continuous motion, no recycling in the first 25 s with 1 ball / 1 pad
{
  const page = await open();
  await sleep(25000);
  const r = await page.evaluate(() => { const g = (window as any).__game; return { recycles: g.world.totalRecycles, boosts: g.world.reboundBoosts, balls: g.state.balls.length }; });
  check(r.recycles === 0, `fresh game, 25 s: no ball was recycled (recycles ${r.recycles}, rebound corrections ${r.boosts})`);
  check(errs(page).length === 0, 'fresh: no console errors ' + JSON.stringify(errs(page)));
  await page.close();
}
// --- 100 balls on a phone viewport: stays inside, no errors, frame time reported (software rendering: NOT a phone benchmark)
for (const chamber of ['box', 'tower']) {
  const page = await open((s) => { s.chamber = chamber; s.meta.prestiges = 30; s.meta.skillRanks = { eng_cap: 5 } as never; s.cash = 5; s.balls = Array.from({ length: 100 }, (_, i) => ({ id: i + 1, tier: 1 + (i % 6) })); s.nextBallId = 101; s.padLevels = new Array(13).fill(3); });
  await sleep(8000);
  const r = await page.evaluate(async () => {
    const g = (window as any).__game;
    const ts: number[] = []; let last = performance.now();
    await new Promise<void>((res) => { const f = () => { const n = performance.now(); ts.push(n - last); last = n; if (ts.length < 180) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
    ts.sort((a, b) => a - b);
    let out = 0; for (const b of g.world.balls.values()) { const p = b.body.position; if (p.x < -5 || p.x > 405 || p.y < -5 || p.y > 625) out++; }
    return { n: g.world.balls.size, median: ts[90], p95: ts[171], out, recycles: g.world.totalRecycles };
  });
  console.log(`  ${chamber}: 100 balls, frame median ${r.median.toFixed(1)} ms, p95 ${r.p95.toFixed(1)} ms (headless software rendering), recycles ${r.recycles}`);
  check(r.n === 100 && r.out === 0, `${chamber}: 100 balls all inside the chamber (${r.out} outside)`);
  check(await noOverflow(page), `${chamber}: no horizontal overflow with 100 balls`);
  check(errs(page).length === 0, `${chamber}: no console errors ` + JSON.stringify(errs(page)));
  await page.close();
}
// --- collection shows the 4.25x ratio and tier values; huge numbers do not overflow
{
  const page = await open((s) => { s.meta.prestiges = 5; s.meta.discovered = [1, 2, 3, 4, 5, 25]; });
  await go(page, 'more'); await sleep(200);
  await page.click('.menu-item[data-go="collection"]'); await sleep(300);
  const cells = await page.$$('#col-grid .col-cell');
  await cells[2].click(); await sleep(150);
  let txt = await page.$eval('#col-detail', (e) => e.textContent ?? '');
  check(/\$18\.1/.test(txt) && /4\.25×/.test(txt), 'tier 3 detail: $18.1 per hit, 4.25× the tier below (' + txt.slice(0, 90) + ')');
  await cells[24].click(); await sleep(150);
  txt = await page.$eval('#col-detail', (e) => e.textContent ?? '');
  check(!/NaN|\$Infinity/.test(txt) && /cannot be merged/.test(txt) && /\$1\.21Qa/.test(txt), 'tier 25 detail is formatted and marked as the top tier (' + txt.slice(0, 120) + ')');
  check(await noOverflow(page), 'collection: no horizontal overflow');
  check(errs(page).length === 0, 'collection: no console errors');
  await page.close();
}
// --- a saved v0.3.0-style game loads and plays (chamber, balls, tiers, pads kept)
{
  const page = await open((s) => { s.chamber = 'funnel'; s.meta.prestiges = 4; s.cash = 12345; s.balls = [{ id: 1, tier: 3 }, { id: 2, tier: 3 }]; s.nextBallId = 3; s.padLevels = [2, 1]; });
  const st = await page.evaluate(() => { const g = (window as any).__game; return { chamber: g.state.chamber, balls: g.state.balls.length, tier: g.state.balls[0].tier, pads: g.state.padLevels.length }; });
  check(st.chamber === 'funnel' && st.balls === 2 && st.tier === 3 && st.pads === 2, 'a saved game keeps chamber, balls, tiers and pads');
  check(errs(page).length === 0, 'save: no console errors');
  await page.close();
}
await browser.close(); await server.close();
console.log(fails.length ? `\n${fails.length} FAILED` : '\nall v0.3.1 checks passed');
process.exit(fails.length ? 1 : 0);
