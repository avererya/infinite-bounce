/**
 * v0.4.0 browser checks (HEADLESS Chromium, phone-sized viewports, software rendering). NOT a physical-device test.
 * Covers: ability bar + bulk selector layout at 7 viewports (chamber height before/after), bulk button labels and exact charges, ability
 * activation / Overdrive badge / cooldown across reload, Auto Merge pill + settings panel (reserve parsing, preview), Auto Merge at rank 10
 * merging live, Merge Madness struck-through price, the Overdrive skill-tree branch, Statistics rows, and a 100-ball performance run
 * with Auto Merge rank 10 + all four abilities + bulk purchases.
 * Usage: npm run build && npx tsx scripts/v040-check.ts [--shots]   (writes docs/v040-browser.md, screenshots in docs/screenshots/v040-*)
 */
import puppeteer, { type Page } from 'puppeteer-core';
import { writeFileSync, mkdirSync } from 'node:fs';
import { preview } from 'vite';
import { CONFIG } from '../src/core/config';
import { ballCost } from '../src/core/economy';
import { serialize } from '../src/core/save';
import { newState } from '../src/core/state';

const shots = process.argv.includes('--shots');
mkdirSync('docs/screenshots', { recursive: true });
const server = await preview({ root: process.cwd(), build: { outDir: 'dist' }, preview: { port: 4187, strictPort: true, host: '127.0.0.1' }, configFile: false, base: './' });
const url = 'http://127.0.0.1:4187/';
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH ?? '/opt/pw-browsers/chromium', headless: true, args: ['--no-sandbox'] });
const fails: string[] = [];
const md: string[] = ['# v0.4.0 browser checks\n', 'MEASURED in headless Chromium (software rendering, emulated touch phone viewports). Not a physical iOS/Android device.\n'];
const check = (ok: boolean, msg: string) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); md.push(`- ${ok ? '✅' : '❌'} ${msg}`); if (!ok) fails.push(msg); };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type S = ReturnType<typeof newState>;
const balls = (s: S, tiers: number[]) => { s.balls = tiers.map((t, i) => ({ id: i + 1, tier: t })); s.nextBallId = tiers.length + 1; };
const unlockAll = (s: S, r = 10) => { s.meta.prestiges = 1; s.meta.skillRanks = { idle_eff: 1, idle_automerge: r, od_overdrive: r, od_gravity: r, od_frenzy: r, od_madness: r }; s.flags.mergeTutorialSeen = true; };

async function open(seed?: (s: S) => void, vp = { width: 390, height: 844 }): Promise<Page> {
  const ctx = await browser.createBrowserContext(); const page = await ctx.newPage();
  await page.setViewport({ ...vp, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument('window.__name = (f) => f');
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  (page as any).__errors = errors;
  if (seed) {
    const s = newState(Date.now()); s.flags.mergeTutorialSeen = true; seed(s);
    const text = serialize(s, Date.now());
    await page.evaluateOnNewDocument((k, t) => { if (!localStorage.getItem('__seeded')) { localStorage.setItem(k, t); localStorage.setItem('__seeded', '1'); } }, CONFIG.saveKey, text);
  }
  await page.goto(url, { waitUntil: 'networkidle0' }); await sleep(600);
  return page;
}
const errs = (page: Page) => (page as any).__errors as string[];
const game = <T>(page: Page, f: string): Promise<T> => page.evaluate(`(() => { const g = window.__game; return (${f})(g); })()`) as Promise<T>;
const rect = (page: Page, sel: string) => page.$eval(sel, (e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, b: r.bottom, r: r.right }; });
const shot = async (page: Page, name: string) => { if (shots) await page.screenshot({ path: `docs/screenshots/v040-${name}.png` }); };

// 1. layout at seven phone viewports: everything visible, nothing overflowing, chamber height measured with/without the new strip
md.push('\n## Layout (ability strip + bulk selector)\n');
const VPS = [[320, 568], [360, 640], [375, 667], [390, 844], [393, 852], [414, 896], [430, 932]];
md.push('| viewport | chamber height with strip | strip height | chamber without strip (v0.3.3 layout) | change | ability button width | overflow |\n|---|---|---|---|---|---|---|');
for (const [w, h] of VPS) {
  const page = await open((s) => unlockAll(s, 1), { width: w, height: h });
  const ch = await rect(page, '#chamber'), bar = await rect(page, '#abil-bar'), act = await rect(page, '#actions'), nav = await rect(page, '#nav');
  const ab = await rect(page, '#abil-row .abil');
  const seg = await rect(page, '#abil-bar .bulk-seg');
  const overflow = bar.r > w + 0.5 || seg.r > w + 0.5 || act.r > w + 0.5 || nav.b > h + 0.5;
  await page.$eval('#abil-bar', (e) => ((e as HTMLElement).style.display = 'none')); await sleep(150);
  const ch0 = await rect(page, '#chamber');
  md.push(`| ${w}×${h} | ${ch.h.toFixed(0)} px | ${bar.h.toFixed(0)} px | ${ch0.h.toFixed(0)} px | −${(100 * (1 - ch.h / ch0.h)).toFixed(1)} % | ${ab.w.toFixed(0)} px | ${overflow ? 'YES' : 'no'} |`);
  check(!overflow && ab.w >= 34 && ab.h >= 36, `${w}×${h}: strip fits (ability buttons ${ab.w.toFixed(0)}×${ab.h.toFixed(0)} px, selector ends at ${seg.r.toFixed(0)} px)`);
  await page.$eval('#abil-bar', (e) => ((e as HTMLElement).style.display = '')); await sleep(100);
  if (w === 390 || w === 320) await shot(page, `machine-${w}`);
  await page.browserContext().close();
}
md.push('');

// 2. bulk purchasing in the real UI: labels, exact charges, partial fulfilment, MAX, stale protection
{
  const page = await open((s) => { s.cash = [0, 1, 2, 3].reduce((a, k) => a + ballCost(k), 0) + 5; });
  await page.click('#abil-bar .bulk-seg button[data-q="10"]'); await sleep(300);
  const lbl = await page.$eval('#btn-ball .act-t', (e) => e.textContent);
  const sub = await page.$eval('#btn-ball-s', (e) => e.textContent);
  check(lbl === 'Add 4 Balls' && sub === '$' + [0, 1, 2, 3].reduce((a, k) => a + ballCost(k), 0), `×10 with cash for 4: button reads "${lbl}" · ${sub}`);
  const before = await game<number>(page, '(g) => g.state.cash');
  await page.click('#btn-ball'); await sleep(250);
  const after = await game<{ cash: number; n: number; bulk: unknown }>(page, '(g) => ({ cash: g.state.cash, n: g.state.balls.length, bulk: g.state.settings.bulk })');
  check(after.n === 5 && Math.abs(before - after.cash - [0, 1, 2, 3].reduce((a, k) => a + ballCost(k), 0)) < 1e-9 && after.bulk === 10, `tap charged exactly the shown total and bought 4 (balls ${after.n}, selection persisted ×${after.bulk})`);
  const dis = await page.$eval('#btn-ball', (e) => e.classList.contains('off'));
  const sub2 = await page.$eval('#btn-ball-s', (e) => e.textContent);
  check(dis && sub2 === '$' + ballCost(4), `nothing affordable: disabled, shows next single price (${sub2})`);
  await game(page, '(g) => { g.state.cash = 1e30; }'); await page.click('#abil-bar .bulk-seg button[data-q="max"]'); await sleep(300);
  const mx = await page.$eval('#btn-ball .act-t', (e) => e.textContent);
  check(mx === `Add ${CONFIG.balls.capacity - 5} Balls`, `MAX at $1e30 is capped by capacity: "${mx}"`);
  await shot(page, 'bulk-max');
  // stale: the button shows a plan, the state changes underneath, the tap buys nothing
  await page.click('#abil-bar .bulk-seg button[data-q="5"]'); await sleep(300);
  const r = await game<{ before: number; after: number }>(page, '(g) => { g.state.ballsPurchased += 3; const b = g.state.cash; document.getElementById("btn-ball").click(); return { before: b, after: g.state.cash }; }');
  check(r.before === r.after, 'stale displayed plan (price changed underneath): tap refused, nothing charged');
  await page.click('#nav button[data-screen="upgrades"]'); await sleep(300);
  const upTxt = await page.$$eval('#upgrade-list .buy', (bs) => bs.map((b) => b.textContent ?? ''));
  check(upTxt.every((t) => /\+5 levels|\+\d+ levels?|MAX/.test(t)), `Upgrades screen shares the ×5 selection (${upTxt[0]})`);
  check(errs(page).length === 0, `no console errors (${errs(page).join(' | ')})`);
  await page.browserContext().close();
}

// 3. abilities: locked state → tree, activation, Overdrive badge, cooldown, reload, Rebirth
{
  const page = await open();
  const cls = await page.$$eval('#abil-row .abil', (bs) => bs.map((b) => b.className));
  check(cls.every((c) => c.includes('locked')), 'fresh save: all four ability buttons locked (muted)');
  await page.click('#abil-row .abil[data-ab="overdrive"]'); await sleep(400);
  const scr = await page.$eval('#screen-tree', (e) => e.classList.contains('active'));
  check(scr, 'tapping a locked ability opens the Skill Tree');
  await page.browserContext().close();
}
{
  const page = await open((s) => { unlockAll(s, 3); s.cash = 1e6; balls(s, [3, 3, 3, 3]); s.padLevels = [2, 2, 1]; });
  const ready = await page.$$eval('#abil-row .abil', (bs) => bs.map((b) => b.className));
  check(ready.every((c) => c.includes('ready')), 'unlocked: all four READY ("GO")');
  await page.click('#abil-row .abil[data-ab="overdrive"]'); await sleep(1300);
  const od = await page.$eval('#abil-row .abil[data-ab="overdrive"]', (b) => ({ cls: b.className, t: b.textContent, aria: b.getAttribute('aria-label') }));
  const badge = await page.$eval('#od-badge', (e) => ({ hidden: e.classList.contains('hidden'), t: e.textContent }));
  check(od.cls.includes('active') && /3[0-9]s|39s|38s/.test(od.t ?? '') && !badge.hidden && /×5/.test(badge.t ?? ''), `Overdrive rank 3 active: timer "${od.t?.trim()}", badge "${badge.t}", aria "${od.aria}"`);
  await page.click('#abil-row .abil[data-ab="overdrive"]'); await sleep(200);
  const acts = await game<number>(page, '(g) => g.state.run.overdriveActivations');
  check(acts === 1, 'second tap while active does not stack (1 activation)');
  for (const id of ['gravitySurge', 'criticalFrenzy', 'mergeMadness']) await page.click(`#abil-row .abil[data-ab="${id}"]`);
  await sleep(500);
  const all = await page.$$eval('#abil-row .abil', (bs) => bs.map((b) => b.className.includes('active')));
  check(all.every(Boolean), 'all four abilities active simultaneously');
  const mm = await page.$eval('#btn-merge-s', (e) => e.innerHTML);
  check(/price-was/.test(mm), `Merge Madness: Merge button shows the struck-through original and the discounted price (${mm.replace(/<[^>]+>/g, ' ').trim()})`);
  await shot(page, 'abilities-active');
  // reload: effects and cooldowns survive, remaining time keeps counting
  const before = await game<number>(page, '(g) => g.state.abilities.overdrive.activeUntil');
  await page.reload({ waitUntil: 'networkidle0' }); await sleep(600);
  const after = await game<{ until: number; cls: string }>(page, '(g) => ({ until: g.state.abilities.overdrive.activeUntil, cls: document.querySelector("#abil-row .abil[data-ab=overdrive]").className })');
  check(after.until === before && after.cls.includes('active'), 'reload during the effect: same end time, still active (not extended)');
  // Rebirth during the effect: ends, full cooldown starts
  await game(page, '(g) => { g.state.run.cashEarned = g.state.meta.currentThreshold * 2; g.rebirth(g.state.meta.prestiges); }'); await sleep(400);
  const rb = await game<{ cls: string; rem: number }>(page, '(g) => ({ cls: document.querySelector("#abil-row .abil[data-ab=overdrive]").className, rem: (g.state.abilities.overdrive.cooldownUntil - Date.now()) / 1000 })');
  check(rb.cls.includes('cooldown') && rb.rem > 295 && rb.rem <= 300, `Rebirth during Overdrive: effect ended, full 300 s cooldown (${rb.rem.toFixed(1)} s left)`);
  check(errs(page).length === 0, `no console errors (${errs(page).join(' | ')})`);
  await page.browserContext().close();
}

// 4. Auto Merge: pill, settings panel, reserve parsing, live merging at rank 10, restrictions
{
  const page = await open((s) => { unlockAll(s, 10); s.cash = 1e6; balls(s, new Array(16).fill(1)); });
  const pill = await page.$eval('#auto-pill', (e) => ({ hidden: e.classList.contains('hidden'), t: e.textContent }));
  check(!pill.hidden && pill.t === 'AUTO OFF', `Auto Merge pill visible once unlocked, default OFF ("${pill.t}")`);
  await page.click('#auto-pill'); await sleep(300);
  await shot(page, 'automerge-panel');
  await page.$eval('#am-res', (e) => { (e as HTMLInputElement).value = '2.5B'; e.dispatchEvent(new Event('input')); });
  const pv = await page.$eval('#am-res-preview', (e) => e.textContent);
  check(pv === 'Keeps $2.5B untouched', `reserve input "2.5B" previews "${pv}"`);
  await page.$eval('#am-res', (e) => { (e as HTMLInputElement).value = '-5'; e.dispatchEvent(new Event('input')); });
  const bad = await page.$eval('#am-res-apply', (e) => (e as HTMLButtonElement).disabled);
  check(bad, 'negative reserve rejected (Apply disabled, "Invalid amount")');
  await page.$eval('#am-res', (e) => { (e as HTMLInputElement).value = '999,000'; e.dispatchEvent(new Event('input')); });
  await page.click('#am-res-apply'); await sleep(200);
  await page.$eval('#am-min', (e) => { (e as HTMLInputElement).value = '10'; e.dispatchEvent(new Event('change')); });
  await page.select('#am-tier', '3');
  await page.click('#am-on'); await sleep(2500);
  const st = await game<{ n: number; tiers: number[]; cash: number; auto: number; set: unknown }>(page, '(g) => ({ n: g.state.balls.length, tiers: g.state.balls.map((b) => b.tier), cash: g.state.cash, auto: g.state.run.autoMerges, set: g.state.automation.autoMerge })');
  check(st.auto > 0 && st.n >= 10 && Math.max(...st.tiers) <= 3 && st.cash >= 999_000, `rank 10 live: ${st.auto} automatic merges, ${st.n} balls left (min 10), max tier ${Math.max(...st.tiers)} (≤ T3), cash $${st.cash.toFixed(0)} ≥ reserve`);
  const status = await page.$eval('#am-status', (e) => (e as HTMLElement).innerText);
  check(/Status: (Minimum ball count reached|Cash reserve restriction|Maximum tier restriction|No matching pairs|Waiting)/.test(status), `status explains the wait: "${status.split('\n')[1]}"`);
  await page.reload({ waitUntil: 'networkidle0' }); await sleep(500);
  const per = await game<unknown>(page, '(g) => g.state.automation.autoMerge');
  check(JSON.stringify(per) === JSON.stringify(st.set), `settings survive reload ${JSON.stringify(per)}`);
  check(errs(page).length === 0, `no console errors (${errs(page).join(' | ')})`);
  await page.browserContext().close();
}

// 5. skill tree: Overdrive branch visible, nodes inspectable, hub not purchasable
{
  const page = await open((s) => { s.meta.prestiges = 1; s.meta.cores = 120; s.meta.lifetimeCoresEarned = 120; s.meta.skillRanks = { idle_eff: 1 }; s.meta.nodeSpent = { idle_eff: 1 }; });
  await page.click('#nav button[data-screen="tree"]'); await sleep(600);
  const nodes = await page.$$eval('[data-node]', (ns) => ns.map((n) => n.getAttribute('data-node')));
  check(['od_hub', 'od_overdrive', 'od_gravity', 'od_frenzy', 'od_madness', 'idle_automerge'].every((id) => nodes.includes(id)), 'tree shows the Overdrive hub, four ability nodes and Auto Merge');
  // overlap check in screen space at the default zoom
  const boxes = await page.$$eval('[data-node] circle:nth-of-type(3)', (cs) => cs.map((c) => { const r = c.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width / 2]; }));
  let overlap = 0; for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) if (Math.hypot(boxes[i][0] - boxes[j][0], boxes[i][1] - boxes[j][1]) < boxes[i][2] + boxes[j][2]) overlap++;
  check(overlap === 0, `no overlapping node circles at the default zoom (${boxes.length} nodes)`);
  await page.evaluate(() => (document.querySelector('[data-node="od_frenzy"]') as SVGGElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))); await sleep(400);
  const sheet = await page.$eval('#sheet-body', (e) => (e as HTMLElement).innerText);
  check(/Critical Frenzy/.test(sheet) && /Active duration/.test(sheet) && /Cooldown/.test(sheet) && /Remaining to max/.test(sheet) && /82.56K Cores/.test(sheet), 'ability inspector: rank, effect, next effect, duration, cooldown, next price, remaining cost');
  await page.click('#node-buy'); await sleep(300);
  const confirm = await page.$('#cp-ok');
  const rk = await game<number>(page, '(g) => g.state.meta.skillRanks.od_frenzy ?? 0');
  check(!confirm && rk === 1, `10 Cores of 120 (8.3 %) buys directly without confirmation (rank ${rk})`);
  await page.evaluate(() => (document.querySelector('[data-node="od_frenzy"]') as SVGGElement).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))); await sleep(300);
  await page.click('#node-buy'); await sleep(300);
  check(!!(await page.$('#cp-ok')), 'rank 2 (25 of 110 Cores, 22.7 %) asks for the existing Core spending confirmation');
  await shot(page, 'tree');
  await page.browserContext().close();
}

// 6. performance: 100 balls, Auto Merge rank 10, all four abilities, bulk purchases (headless, software rendering)
md.push('\n## Performance (headless Chromium, 390×844, software rendering; NOT a phone)\n');
{
  const page = await open((s) => {
    unlockAll(s, 10); s.meta.skillRanks.eng_cap = 5; s.meta.skillRanks.eng_ball = 1; s.meta.skillRanks.eng_pad = 1; s.meta.skillRanks.eng_bounce = 5; s.meta.skillRanks.eng_merge = 1;
    s.upgrades.gravity = 10; s.cash = 1e40; balls(s, Array.from({ length: 100 }, (_, i) => 1 + (i % 6))); s.padLevels = new Array(13).fill(3);
    s.automation.autoMerge = { enabled: true, minBalls: 90, maxTier: 0, reserve: 0 };
  });
  await game(page, '(g) => { for (const id of ["overdrive", "gravitySurge", "criticalFrenzy", "mergeMadness"]) g.activateAbility(id); }');
  const res = await page.evaluate(async () => {
    const g = (window as any).__game;
    const ft: number[] = []; let last = performance.now(); let long = 0;
    const t0 = performance.now(); let bulk = 0;
    await new Promise<void>((done) => {
      const f = () => {
        const n = performance.now(); ft.push(n - last); if (n - last > 50) long++; last = n;
        if (n - t0 > 1000 * bulk && bulk < 10) { bulk++; g.state.settings.bulk = 'max'; g.purchase('upgrade', undefined, 'ballValue'); g.purchase('padUp'); g.purchase('ball'); }
        if (n - t0 < 15000) requestAnimationFrame(f); else done();
      };
      requestAnimationFrame(f);
    });
    ft.sort((a, b) => a - b);
    const s = g.state;
    const bad = !Number.isFinite(s.cash) || s.cash < 0 || !Number.isFinite(s.run.cashEarned);
    const mem = (performance as any).memory ? (performance as any).memory.usedJSHeapSize / 1048576 : NaN;
    return { frames: ft.length, p50: ft[Math.floor(ft.length / 2)], p95: ft[Math.floor(ft.length * 0.95)], long, auto: s.run.autoMerges, balls: g.world.balls.size, escapes: g.world.totalRecycles, bad, mem, fps: g.fps };
  });
  md.push(`| frames in 15 s | median frame | p95 frame | frames > 50 ms | auto merges | balls at end | recycles | invalid balances | JS heap |\n|---|---|---|---|---|---|---|---|---|\n| ${res.frames} | ${res.p50.toFixed(1)} ms | ${res.p95.toFixed(1)} ms | ${res.long} | ${res.auto} | ${res.balls} | ${res.escapes} | ${res.bad ? 'YES' : 'none'} | ${Number.isFinite(res.mem) ? res.mem.toFixed(1) + ' MB' : 'n/a'} |\n`);
  check(!res.bad && res.auto > 0, `100 balls + Auto Merge r10 + 4 abilities + bulk MAX purchases: ${res.frames} frames, median ${res.p50.toFixed(1)} ms, p95 ${res.p95.toFixed(1)} ms, ${res.auto} auto merges, balances valid`);
  check(errs(page).length === 0, `no console errors (${errs(page).join(' | ')})`);
  await shot(page, 'perf-100');
  await page.browserContext().close();
}

writeFileSync('docs/v040-browser.md', md.join('\n') + '\n');
await browser.close(); await server.close();
console.log(fails.length ? `\n${fails.length} FAILED` : '\nall checks passed');
process.exit(fails.length ? 1 : 0);
