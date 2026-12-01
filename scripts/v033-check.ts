/**
 * v0.3.3 browser flow checks (HEADLESS Chrome, phone-sized viewports, software rendering). NOT a physical-device test.
 * Covers: tier-based merge prices on the Merge button, pair indicator, highest-affordable selection and lower-tier fallback, disabled
 * state with the cheapest price, rapid taps, max-tier balls, v7 → v8 save migration, huge prices / save-reload without NaN or
 * Infinity, per-tier rows on the Statistics screen, first-merge tutorial, and the Merge button layout at 7 viewport sizes.
 * Usage: npm run build && npx tsx scripts/v033-check.ts [--shots]
 */
import puppeteer, { type Page } from 'puppeteer-core';
import { preview } from 'vite';
import { CONFIG } from '../src/core/config';
import { mergeCost } from '../src/core/economy';
import { serialize } from '../src/core/save';
import { newState } from '../src/core/state';

const shots = process.argv.includes('--shots');
const server = await preview({ root: process.cwd(), build: { outDir: 'dist' }, preview: { port: 4186, strictPort: true, host: '127.0.0.1' }, configFile: false, base: './' });
const url = 'http://127.0.0.1:4186/';
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH ?? '/opt/pw-browsers/chromium', headless: true, args: ['--no-sandbox'] });
const fails: string[] = [];
const check = (ok: boolean, msg: string) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails.push(msg); };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type S = ReturnType<typeof newState>;
const balls = (s: S, tiers: number[]) => { s.balls = tiers.map((t, i) => ({ id: i + 1, tier: t })); s.nextBallId = tiers.length + 1; };

async function open(seed?: (s: S) => void | string, vp = { width: 390, height: 844 }): Promise<Page> {
  const ctx = await browser.createBrowserContext(); const page = await ctx.newPage();
  await page.setViewport({ ...vp, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument('window.__name = (f) => f');
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  (page as any).__errors = errors;
  if (seed) {
    const s = newState(Date.now()); s.flags.mergeTutorialSeen = true; const raw = seed(s);
    const text = typeof raw === 'string' ? raw : serialize(s, Date.now());
    await page.evaluateOnNewDocument((k, t) => { if (!localStorage.getItem('__seeded')) { localStorage.setItem(k, t); localStorage.setItem('__seeded', '1'); } }, CONFIG.saveKey, text);
  }
  await page.goto(url, { waitUntil: 'networkidle0' }); await sleep(700);
  return page;
}
const errs = (page: Page) => (page as any).__errors as string[];
const text = (page: Page, sel: string) => page.$eval(sel, (e) => (e as HTMLElement).innerText);
const game = <T>(page: Page, f: string): Promise<T> => page.evaluate(`(() => { const g = window.__game; return (${f})(g); })()`) as Promise<T>;
const mergeState = (page: Page) => game<{ cash: number; counts: number[]; tiers: number[]; merges: number; disabled: boolean; sub: string; pair: string; title: string }>(page,
  '(g) => ({ cash: g.state.cash, counts: g.state.tierMergeCounts, tiers: g.state.balls.map((b) => b.tier).sort((a, b) => a - b), merges: g.state.run.merges, disabled: document.getElementById("btn-merge").disabled, sub: document.getElementById("btn-merge-s").textContent, pair: document.getElementById("btn-merge-pair").textContent, title: document.getElementById("btn-merge").title })');
const go = async (page: Page, screen: string) => {
  await page.click('#nav button[data-screen="more"]'); await sleep(250); await page.click(`.menu-item[data-go="${screen}"]`); await sleep(400);
};

// 1. fresh game: Merge label, no pair, then a Standard pair at $25 charged exactly
{
  const page = await open();
  const lbl = (await text(page, '#btn-merge .act-t')).trim();
  check(lbl === 'Merge', `primary label stays "Merge" (${lbl})`);
  let st = await mergeState(page);
  check(st.disabled && /need 2 alike/.test(st.sub) && st.pair === '', 'one ball: disabled, "need 2 alike", no pair indicator');
  await game(page, '(g) => g.buyBall()'); // the new-game $10 pays for the second ball
  await game(page, '(g) => { g.state.cash = 100; }');
  await sleep(400);
  st = await mergeState(page);
  check(!st.disabled && st.sub === '$25' && /T1→2/.test(st.pair), `Standard pair: enabled at $25 with pair indicator (${st.sub}, ${st.pair})`);
  const before = st.cash;
  await page.click('#btn-merge'); await sleep(300);
  const after = await mergeState(page);
  check(after.cash <= before - 25 + 1 && after.cash >= before - 25, `tap charges the displayed $25 (cash ${before.toFixed(2)} → ${after.cash.toFixed(2)}; income may add cents)`);
  check(after.counts[0] === 1 && after.counts.slice(1).every((x) => x === 0), 'only the Standard counter rose');
  check(errs(page).length === 0, `no console errors (${errs(page).join(' | ')})`);
}

// 2. playtest-like machine: 20 Standard + 2 Amethyst, $2M: the Amethyst pair is unaffordable, so the button offers Standard → Copper
{
  const page = await open((s) => { s.chamber = 'funnel'; balls(s, [...new Array(20).fill(1), 2, 3, 6, 6]); s.cash = 2e6; s.padLevels = [2, 2, 2, 2, 2, 2, 2]; s.meta.chamberAccess = ['funnel', 'box']; s.tierMergeCounts[0] = 19; });
  const st = await mergeState(page);
  check(!st.disabled && /T1→2/.test(st.pair) && st.sub === `$${mergeCost(1, 19)}`, `highest AFFORDABLE pair offered (Standard, ${st.sub}) instead of the unaffordable Amethyst pair`);
  check(/Each ball tier has its own merge price/.test(st.title), 'tooltip explains per-tier pricing');
  await page.click('#btn-merge'); await sleep(250);
  const a = await mergeState(page);
  check(a.tiers.filter((t) => t === 6).length === 2 && a.counts[0] === 20 && a.counts[5] === 0, 'Amethyst pair untouched, Standard counter 19 → 20');
  if (shots) await page.screenshot({ path: 'docs/screenshots/v033-merge-fallback.png' });
  await game(page, '(g) => { g.state.cash = 1e9; }'); await sleep(450);
  const b = await mergeState(page);
  check(/T6→7/.test(b.pair) && b.sub === '$13.45M', `with enough cash the Amethyst pair is selected (${b.pair} ${b.sub})`);
  await page.click('#btn-merge'); await sleep(250);
  const c = await mergeState(page);
  check(c.tiers.includes(7) && c.counts[5] === 1 && Math.abs(1e9 - c.cash - 13_445_600) < 5e5, 'Amethyst merge charged $13.45M and created a Ruby');
  check(errs(page).length === 0, 'no console errors');
}

// 3. nothing affordable: disabled, cheapest pair price shown; taps do nothing
{
  const page = await open((s) => { balls(s, [1, 1, 4, 4]); s.cash = 3; s.tierMergeCounts[0] = 120; });
  const st = await mergeState(page);
  check(mergeCost(1, 120) > mergeCost(4) && st.disabled && st.sub === '$68.6K' && /T4→5/.test(st.pair), `disabled with the CHEAPEST pair price: Emerald ${st.sub}, not the heavily merged Standard pair (${mergeCost(1, 120)})`);
  await page.click('#btn-merge'); await page.click('#btn-merge'); await sleep(200);
  const a = await mergeState(page);
  check(a.merges === 0 && a.counts.every((x) => x === 0 || x === 120), 'taps on a disabled button change nothing');
}

// 4. rapid taps: cash for exactly two Standard merges
{
  const page = await open((s) => { balls(s, [1, 1, 1, 1, 1, 1]); s.cash = 25 + mergeCost(1, 1) + 1; s.padLevels = [1]; });
  await game(page, '(g) => { g.state.cash = 25 + ' + mergeCost(1, 1) + ' + 1; }');
  for (let i = 0; i < 12; i++) await page.click('#btn-merge', { delay: 0 });
  await sleep(300);
  const st = await mergeState(page);
  check(st.merges === 2 && st.counts[0] === 2, `12 rapid taps with cash for two merges → exactly 2 merges (${st.merges})`);
  check(st.cash >= 1 && st.cash < 2, `cash left = $1 + a little income (${st.cash.toFixed(3)})`);
}

// 5. max-tier balls only: no merge
{
  const page = await open((s) => { balls(s, [25, 25, 24]); s.cash = 1e300; });
  const st = await mergeState(page);
  check(st.disabled && /need 2 alike/.test(st.sub), 'two Infinity balls cannot merge');
}

// 6. v7 (v0.3.2) save: migrates once, counters 0, totals/cash/inventory kept, tutorial flag kept
{
  const s = newState(Date.now()); balls(s, [1, 1, 1, 6, 6]); s.cash = 2_220_000; s.run.merges = 35; s.lifetime.merges = 140; s.flags.mergeTutorialSeen = true;
  s.meta.prestiges = 3; s.meta.cores = 250; s.meta.lifetimeCoresEarned = 260; s.meta.discovered = [1, 2, 3, 4, 5, 6];
  const st: any = JSON.parse(JSON.stringify(s)); delete st.tierMergeCounts; st.runMergeCount = 35; st.version = 7;
  const v7 = JSON.stringify({ v: 7, savedAt: Date.now(), state: st });
  const page = await open(() => v7);
  const r = await game<any>(page, '(g) => ({ v: g.state.version, counts: g.state.tierMergeCounts, run: g.state.run.merges, life: g.state.lifetime.merges, cash: g.state.cash, tiers: g.state.balls.map((b) => b.tier), legacy: "runMergeCount" in g.state, tut: g.state.flags.mergeTutorialSeen, cores: g.state.meta.cores, disc: g.state.meta.discovered })');
  check(r.v === CONFIG.saveVersion && r.counts.length === 24 && r.counts.every((x: number) => x === 0) && !r.legacy, 'v7 save → v8: 24 per-tier counters at 0, global counter removed');
  check(r.run === 35 && r.life === 140 && r.cash >= 2_220_000 && r.cash < 2_300_000 && r.tiers.join() === '1,1,1,6,6' && r.tut && r.cores === 250 && r.disc.join() === '1,2,3,4,5,6', 'merge totals, cash, balls, tutorial flag, Cores and collection preserved');
  await game(page, '(g) => g.persist()');
  const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), CONFIG.saveKey);
  check(saved.v === CONFIG.saveVersion && Array.isArray(saved.state.tierMergeCounts) && !('runMergeCount' in saved.state), 'saved back as v8 (migration runs once)');
  await page.reload({ waitUntil: 'networkidle0' }); await sleep(500);
  const again = await game<any>(page, '(g) => ({ counts: g.state.tierMergeCounts, run: g.state.run.merges })');
  check(again.counts.every((x: number) => x === 0) && again.run === 35, 'reload after migration: unchanged');
}

// 7. huge prices: Eternal pair with a large counter, $1e300 — readable price, no NaN/Infinity in UI or save
{
  const page = await open((s) => { balls(s, [24, 24, 23, 23]); s.cash = 1e300; s.tierMergeCounts[23] = 400; s.tierMergeCounts[22] = 5; });
  const st = await mergeState(page);
  check(!/NaN|Infinity|undefined/.test(st.sub + st.pair) && !/NaN|undefined/.test(st.title) && /T24→25/.test(st.pair), `huge price formats (${st.sub})`);
  await page.click('#btn-merge'); await sleep(300);
  await game(page, '(g) => g.persist()');
  const raw = await page.evaluate((k) => localStorage.getItem(k)!, CONFIG.saveKey);
  check(!/NaN|Infinity|null/.test(raw.replace(/"notice":null/, '')), 'save contains no NaN / Infinity / null amounts');
  await page.reload({ waitUntil: 'networkidle0' }); await sleep(500);
  const r = await game<any>(page, '(g) => ({ counts: g.state.tierMergeCounts, top: Math.max(...g.state.balls.map((b) => b.tier)), cash: g.state.cash })');
  check(r.counts[23] === 401 && r.top === 25 && Number.isFinite(r.cash), `counter 400 → 401 persisted, Infinity ball created, cash finite`);
}

// 8. statistics: per-tier rows
{
  const page = await open((s) => { balls(s, [1, 1, 3, 3]); s.tierMergeCounts[0] = 7; s.tierMergeCounts[1] = 2; s.cash = 10; s.run.merges = 9; s.lifetime.merges = 9; });
  await go(page, 'stats');
  const body = await text(page, '#stats-body');
  check(/Standard merges · next price\s*7 · \$/.test(body) && /Copper merges · next price\s*2 · \$/.test(body) && /Gold merges · next price\s*0 · \$4\.9K/.test(body), 'Statistics lists merges and next price per tier');
  if (shots) await page.screenshot({ path: 'docs/screenshots/v033-stats.png' });
}

// 9. first-merge tutorial is preserved
{
  const page = await open((s) => { s.flags.mergeTutorialSeen = false; balls(s, [1, 1]); s.cash = 50; });
  const vis = await page.$eval('#tip', (e) => !e.classList.contains('hidden'));
  const tip = await text(page, '#tip-text');
  check(vis && /Merge two matching balls/.test(tip) && /own merge price/.test(tip), 'first-merge tip shows (mentions per-tier prices)');
}

// 10. layout: 7 viewports; Merge button keeps its size and the pair indicator fits
for (const [w, h] of [[320, 568], [360, 640], [375, 667], [390, 844], [412, 915], [430, 932], [768, 1024]]) {
  const page = await open((s) => { balls(s, [...new Array(12).fill(1), 6, 6]); s.cash = 5e5; s.tierMergeCounts[0] = 30; }, { width: w, height: h });
  const m = await page.evaluate(() => {
    const b = document.getElementById('btn-merge')!.getBoundingClientRect();
    const others = ['btn-ball', 'btn-pad', 'btn-uppad'].map((id) => document.getElementById(id)!.getBoundingClientRect().height);
    const p = document.getElementById('btn-merge-pair')!;
    const s = document.getElementById('btn-merge-s')!;
    return { h: b.height, w: b.width, others, pairFits: p.scrollWidth <= p.clientWidth + 1 && p.getBoundingClientRect().right <= b.right + 0.5, subFits: s.getBoundingClientRect().right <= b.right + 0.5, overflow: document.documentElement.scrollWidth > innerWidth };
  });
  check(Math.abs(m.h - Math.max(...m.others)) < 0.5 && m.h <= 64, `${w}×${h}: Merge button ${m.w.toFixed(0)}×${m.h.toFixed(0)} px, same height as the other actions (${m.others.map((x) => x.toFixed(0)).join('/')})`);
  check(m.pairFits && m.subFits && !m.overflow, `${w}×${h}: pair indicator and price fit inside the button, no horizontal overflow`);
  if (shots && (w === 320 || w === 390)) await page.screenshot({ path: `docs/screenshots/v033-machine-${w}x${h}.png` });
}

await browser.close();
await new Promise<void>((r) => server.httpServer.close(() => r()));
console.log(fails.length ? `\n${fails.length} FAILED` : '\nall checks passed');
process.exit(fails.length ? 1 : 0);
