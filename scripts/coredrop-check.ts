/**
 * Core Drop browser checks (HEADLESS Chromium, emulated phone/desktop viewports, software rendering). NOT a physical-device test.
 * Covers: Rebirth screen range, confirm → Core Drop overlay, positioning (drag, tap, keyboard), Drop, duplicate taps, reload before /
 * during / after the drop and after settlement, Skip, Continue settles once, frozen machine (no income / purchases) while pending,
 * export/import of a pending drop, two tabs, statistics + history rows, and layout (board fully visible, no overflow) at 9 viewports.
 * Usage: npm run build && npx tsx scripts/coredrop-check.ts [--shots]
 */
import { mkdirSync } from 'node:fs';
import puppeteer, { type Page } from 'puppeteer-core';
import { preview } from 'vite';
import { CONFIG, PRESTIGE } from '../src/core/config';
import { serialize } from '../src/core/save';
import { newState } from '../src/core/state';

const shots = process.argv.includes('--shots');
const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7).split(',').map(Number);
const run = (n: number) => !only || only.includes(n);
const shotDir = 'docs/screenshots/coredrop';
if (shots) mkdirSync(shotDir, { recursive: true });
const server = await preview({ root: process.cwd(), build: { outDir: 'dist' }, preview: { port: 4187, strictPort: true, host: '127.0.0.1' }, configFile: false, base: './' });
const url = 'http://127.0.0.1:4187/';
const browser = await puppeteer.launch({ protocolTimeout: 60000, executablePath: process.env.CHROME_PATH ?? '/opt/pw-browsers/chromium', headless: true, args: ['--no-sandbox'] });
const fails: string[] = [];
const check = (ok: boolean, msg: string) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails.push(msg); };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type S = ReturnType<typeof newState>;

/** an eligible save: `mult` × the threshold earned this run */
const eligibleSave = (mult = 4, prestiges = 0) => {
  const s = newState(Date.now());
  s.flags.mergeTutorialSeen = true;
  s.run.cashEarned = PRESTIGE.threshold * mult; s.lifetime.cashEarned = s.run.cashEarned; s.run.playSeconds = 900; s.lifetime.playSeconds = 900;
  s.cash = 1e6;
  if (prestiges) { s.meta.prestiges = prestiges; s.meta.cores = 50; s.meta.lifetimeCoresEarned = 50; s.meta.currentThreshold = PRESTIGE.threshold; }
  return s;
};

async function open(seed?: S | string, vp = { width: 390, height: 844 }, opts: { ctx?: any; reducedMotion?: boolean } = {}): Promise<Page> {
  const ctx = opts.ctx ?? (await browser.createBrowserContext());
  const page: Page = await ctx.newPage();
  await page.setViewport({ ...vp, deviceScaleFactor: 1, isMobile: vp.width < 700, hasTouch: vp.width < 700 });
  if (opts.reducedMotion) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.evaluateOnNewDocument('window.__name = (f) => f');
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  (page as any).__errors = errors;
  if (seed) {
    const t = typeof seed === 'string' ? seed : serialize(seed, Date.now());
    await page.evaluateOnNewDocument((k: string, v: string) => { if (!localStorage.getItem('__seeded')) { localStorage.setItem(k, v); localStorage.setItem('__seeded', '1'); } }, CONFIG.saveKey, t);
  }
  await page.goto(url, { waitUntil: 'networkidle0' }); await sleep(600);
  return page;
}
const errs = (page: Page) => (page as any).__errors as string[];
const game = <T>(page: Page, f: string): Promise<T> => page.evaluate(`(() => { const g = window.__game; return (${f})(g); })()`) as Promise<T>;
const visible = (page: Page, sel: string) => page.$eval(sel, (e) => !(e as HTMLElement).classList.contains('hidden') && (e as HTMLElement).getClientRects().length > 0).catch(() => false);
const tx = (page: Page) => game<any>(page, '(g) => g.state.pendingRebirth ? JSON.parse(JSON.stringify(g.state.pendingRebirth)) : null');
const cores = (page: Page) => game<{ cores: number; life: number; prestiges: number }>(page, '(g) => ({ cores: g.state.meta.cores, life: g.state.meta.lifetimeCoresEarned, prestiges: g.state.meta.prestiges })');
const waitFor = async (page: Page, f: string, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await game<boolean>(page, f)) return true; await sleep(100); } return false; };
async function confirmRebirth(page: Page) {
  await page.click('#nav button[data-screen="rebirth"]'); await sleep(300);
  await page.click('#rb-go'); await sleep(250);
  await page.click('#rb-confirm'); await sleep(400);
}

// 1. Rebirth screen shows base reward and the potential Core Drop range
if (run(1)) {
  const page = await open(eligibleSave(4));
  await page.click('#nav button[data-screen="rebirth"]'); await sleep(400);
  const go = await page.$eval('#rb-go', (e) => e.textContent!);
  const range = await page.$eval('#rb-drop-range', (e) => e.textContent!);
  const kv = await page.$eval('#rb-kv', (e) => (e as HTMLElement).innerText);
  // 4× threshold: base = floor(5 × sqrt(4)) = 10 → 11–11 Cores (ceil keeps tiny bases at +1)
  check(/Rebirth for 10–11 Cores/.test(go), `Rebirth button shows base–max (${go})`);
  check(/\+2% to \+10%/.test(range) && /11–11|10–11|11/.test(range), `range line (${range})`);
  check(/guaranteed \/ max/.test(kv), 'available Cores / passive bonus distinguish guaranteed vs max');
  if (shots) await page.screenshot({ path: `${shotDir}/rebirth-screen.png` });
  await page.click('#rb-go'); await sleep(300);
  const modal = await page.$eval('#modal-body', (e) => (e as HTMLElement).innerText);
  check(/Core Drop/.test(modal) && /never at risk/.test(modal), 'confirmation explains Core Drop and that the base is safe');
  await page.click('#rb-confirm'); await page.click('#rb-confirm').catch(() => {}); await sleep(500);
  check(await visible(page, '#coredrop'), 'confirm opens Core Drop');
  const t = await tx(page);
  check(t?.status === 'awaiting' && t.baseCores === 10 && t.chamber === 'box', `pending transaction locked (base ${t?.baseCores}, ${t?.status})`);
  const c = await cores(page);
  check(c.cores === 0 && c.prestiges === 0, 'nothing awarded at lock time');
  // frozen machine
  const before = await game<any>(page, '(g) => ({ cash: g.state.cash, earned: g.state.run.cashEarned, balls: g.state.balls.length })');
  const bought = await game<boolean>(page, '(g) => g.buyBall() || g.buyPad() || g.upgradePad() || g.mergeBest()');
  await sleep(1500);
  const after = await game<any>(page, '(g) => ({ cash: g.state.cash, earned: g.state.run.cashEarned, balls: g.state.balls.length })');
  check(!bought && JSON.stringify(before) === JSON.stringify(after), 'machine frozen: no purchases, merges or income while pending');
  check((await game<any>(page, '(g) => g.confirmRebirth(0, "box")')) === null, 'second Rebirth request ignored');
  if (shots) await page.screenshot({ path: `${shotDir}/aim-390x844.png` });

  // positioning: keyboard, then drag beyond the release area (clamped)
  await page.focus('#cd-canvas');
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowLeft');
  const aria = await page.$eval('#cd-canvas', (e) => Number(e.getAttribute('aria-valuenow')));
  check(aria < 50, `keyboard moves the ball (position ${aria})`);
  const box = (await (await page.$('#cd-canvas'))!.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.5, box.y + 30); await page.mouse.down(); await page.mouse.move(box.x + 2, box.y + 30, { steps: 5 }); await page.mouse.up();
  const aria2 = await page.$eval('#cd-canvas', (e) => Number(e.getAttribute('aria-valuenow')));
  check(aria2 === 0, `drag clamps to the release area (position ${aria2})`);
  const scrolled = await page.evaluate(() => document.scrollingElement!.scrollTop + window.scrollY);
  check(scrolled === 0, 'dragging does not scroll the page');

  // drop (double tap) → committed persisted before the outcome
  await page.click('#cd-drop'); await page.click('#cd-drop').catch(() => {});
  const committed = await tx(page);
  const stored = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!).state.pendingRebirth, CONFIG.saveKey);
  check(committed.status === 'committed' && stored.status === 'committed' && stored.releaseX === committed.releaseX, 'committed drop is in storage before the ball lands');
  const skipDisabled = await page.$eval('#cd-skip', (e) => (e as HTMLButtonElement).disabled);
  check(skipDisabled, 'Skip disabled after dropping');
  const t0 = Date.now();
  const landed = await waitFor(page, '(g) => g.state.pendingRebirth && g.state.pendingRebirth.status === "resolved"', 20000);
  const secs = (Date.now() - t0) / 1000;
  check(landed, `ball lands and the result resolves (${secs.toFixed(1)} s wall clock, headless)`);
  const res = await tx(page);
  await sleep(600);
  const summary = await page.$eval('#cd-summary', (e) => (e as HTMLElement).innerText);
  check(summary.includes('CORE DROP COMPLETE') && summary.includes(`+${Math.round(res.bonus * 100)}%`) && summary.includes(`${res.finalCores} Cores`), `summary shows base / bonus / total (${summary.replace(/\n/g, ' | ')})`);
  if (shots) await page.screenshot({ path: `${shotDir}/result-390x844.png` });
  // reload after landing: same result restored
  await page.reload({ waitUntil: 'networkidle0' }); await sleep(800);
  const again = await tx(page);
  check(again?.status === 'resolved' && again.slot === res.slot && again.finalCores === res.finalCores && await visible(page, '#cd-result'), 'reload after landing restores the same result');
  // Continue (rapid double tap) settles exactly once
  await page.click('#cd-continue'); await page.click('#cd-continue').catch(() => {}); await sleep(500);
  const c2 = await cores(page);
  check(c2.cores === res.finalCores && c2.life === res.finalCores && c2.prestiges === 1, `Continue settles once (${c2.cores} Cores, Rebirth ${c2.prestiges})`);
  check(!(await visible(page, '#coredrop')), 'overlay closes; next machine running');
  await page.reload({ waitUntil: 'networkidle0' }); await sleep(800);
  const c3 = await cores(page);
  check(c3.cores === res.finalCores && (await tx(page)) === null && !(await visible(page, '#coredrop')), 'reload after settlement: nothing awarded again');
  const earning = await waitFor(page, '(g) => g.state.run.cashEarned > 0', 25000);
  check(earning, 'the next machine earns after settlement');
  await page.click('#nav button[data-screen="more"]'); await sleep(250); await page.click('.menu-item[data-go="stats"]'); await sleep(500);
  const stats = await page.$eval('#stats-body', (e) => (e as HTMLElement).innerText);
  check(/Core Drop/.test(stats) && /Drops played \/ skipped\s*1 \/ 0/.test(stats) && /Core Drop \+\d+%\)/.test(stats), 'Statistics: Core Drop section + history row');
  if (shots) await page.screenshot({ path: `${shotDir}/stats.png` });
  check(errs(page).length === 0, `no page errors (${errs(page).join('; ')})`);
  await page.close();
}

// 2. reload before dropping and during the drop; skip
if (run(2)) {
  const page = await open(eligibleSave(9));
  await confirmRebirth(page);
  const t = await tx(page);
  await page.reload({ waitUntil: 'networkidle0' }); await sleep(800);
  const r = await tx(page);
  check(r?.id === t.id && r.seed === t.seed && r.status === 'awaiting' && await visible(page, '#cd-aim'), 'reload before dropping restores the pending minigame (same seed)');
  await page.click('#cd-drop'); await sleep(700);
  const c = await tx(page);
  await page.reload({ waitUntil: 'networkidle0' }); await sleep(500);
  const r2 = await tx(page);
  check(r2.status === 'committed' && r2.releaseX === c.releaseX && await visible(page, '#cd-dropping'), 'reload during the drop resumes the committed drop');
  await waitFor(page, '(g) => g.state.pendingRebirth && g.state.pendingRebirth.status === "resolved"');
  const done = await tx(page);
  const replay = await page.evaluate(`(async () => (await import('/src/coredrop/board.ts')).simulateDrop)`).catch(() => null);
  void replay;
  check(done.status === 'resolved' && done.slot >= -1, `replayed drop resolved (slot ${done.slot})`);
  await page.close();
  // skip
  const p2 = await open(eligibleSave(16));
  await confirmRebirth(p2);
  await p2.click('#cd-skip'); await sleep(400);
  const sk = await tx(p2);
  check(sk.status === 'resolved' && sk.mode === 'skipped' && sk.bonus === 0.02, 'Skip resolves at +2%');
  check((await p2.$eval('#cd-summary', (e) => (e as HTMLElement).innerText)).includes('SKIPPED'), 'skip summary');
  await p2.click('#cd-continue'); await sleep(400);
  const st = await game<any>(p2, '(g) => g.state.meta.coreDrop');
  check(st.skips === 1 && st.drops === 0 && st.landings.every((n: number) => n === 0), 'skip counted separately from physical landings');
  await p2.close();
}

// 3. export / import with a pending committed drop; two tabs
if (run(3)) {
  const page = await open(eligibleSave(4));
  await confirmRebirth(page);
  await page.click('#cd-drop'); await sleep(200);
  const exp = await game<string>(page, '(g) => g.exportSave()');
  const t = await tx(page);
  await page.close();
  const p2 = await open(eligibleSave(1));
  await game(p2, `(g) => g.importSave(${JSON.stringify(exp)})`); await sleep(400);
  const r = await tx(p2);
  check(r?.id === t.id && r.status === 'committed' && r.releaseX === t.releaseX && r.seed === t.seed && await visible(p2, '#coredrop'), 'import restores the committed drop (no new outcome)');
  await p2.close();

  const ctx = await browser.createBrowserContext();
  const a = await open(eligibleSave(4), undefined, { ctx });
  const b = await open(undefined, undefined, { ctx });
  await a.bringToFront();
  await confirmRebirth(a); await sleep(500);
  await b.bringToFront();
  check(await visible(b, '#coredrop') && (await tx(b))?.id === (await tx(a))?.id, 'second tab adopts the pending Rebirth');
  await game(b, '(g) => g.persist()'); await sleep(300);
  check((await tx(a))?.status === 'awaiting', 'a stale write from the other tab does not clear the transaction');
  await a.bringToFront();
  await a.click('#cd-skip'); await sleep(200); await a.click('#cd-continue'); await sleep(600);
  await b.bringToFront(); await sleep(300);
  const ca = await cores(a), cb = await cores(b);
  check(ca.prestiges === 1 && cb.prestiges === 1 && cb.cores === ca.cores && !(await visible(b, '#coredrop')), 'settlement propagates to the other tab');
  await b.click('#cd-continue').catch(() => {}); await sleep(300);
  check((await cores(a)).cores === ca.cores, 'no double award across tabs');
  await ctx.close();
}

// 4. layout: board fully visible, no horizontal overflow, controls on screen
const vps = [[320, 568], [360, 640], [375, 667], [390, 844], [412, 915], [430, 932], [768, 1024], [1280, 800], [844, 390]] as const;
for (const [w, h] of run(4) ? vps : []) {
  const page = await open(eligibleSave(100), { width: w, height: h }, { reducedMotion: w === 360 });
  await confirmRebirth(page);
  const m = await page.evaluate(() => {
    const r = (id: string) => document.getElementById(id)!.getBoundingClientRect();
    const cv = r('cd-canvas'), drop = r('cd-drop'), skip = r('cd-skip');
    return { cv: [cv.left, cv.top, cv.right, cv.bottom], drop: [drop.bottom, drop.height], skip: skip.bottom, vw: innerWidth, vh: innerHeight, sw: document.documentElement.scrollWidth, ratio: cv.width / cv.height };
  });
  const inside = m.cv[0] >= 0 && m.cv[1] >= 0 && m.cv[2] <= m.vw && m.cv[3] <= m.vh;
  check(inside && m.drop[0] <= m.vh && m.skip <= m.vh && m.drop[1] >= 44 && m.sw <= m.vw && Math.abs(m.ratio - 300 / 420) < 0.02,
    `${w}x${h}: board ${Math.round(m.cv[2] - m.cv[0])}x${Math.round(m.cv[3] - m.cv[1])} fully visible, Drop ${Math.round(m.drop[1])}px tall, no overflow`);
  if (shots) await page.screenshot({ path: `${shotDir}/aim-${w}x${h}.png` });
  await page.click('#cd-drop');
  await waitFor(page, '(g) => g.state.pendingRebirth && g.state.pendingRebirth.status === "resolved"', 25000);
  await sleep(500);
  const m2 = await page.evaluate(() => { const c = document.getElementById('cd-continue')!.getBoundingClientRect(); const cv = document.getElementById('cd-canvas')!.getBoundingClientRect(); return { c: c.bottom, cv: cv.bottom, vh: innerHeight, h: c.height }; });
  check(m2.c <= m2.vh && m2.cv <= m2.vh && m2.h >= 44, `${w}x${h}: result + Continue visible`);
  if (shots) await page.screenshot({ path: `${shotDir}/result-${w}x${h}.png` });
  check(errs(page).length === 0, `${w}x${h}: no page errors`);
  await page.close();
}

await browser.close();
await new Promise<void>((r) => server.httpServer.close(() => r()));
console.log(fails.length ? `\n${fails.length} FAILED` : '\nall checks passed');
process.exit(fails.length ? 1 : 0);
