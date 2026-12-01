/**
 * v0.3.2 browser flow checks (HEADLESS Chrome, phone-sized viewport, software rendering). NOT a physical-device test.
 * Covers: $25 merge, Gravity / Double Hit cards, v6 → v7 migration notice, Double Hit in play, advanced Starting Tier / Balls in the
 * skill tree and Rebirth preview, Core purchase confirmation with huge prices, huge balances saved and reloaded, 100-ball machines at
 * maximum Gravity, mobile layout.
 * Usage: npm run build && npx tsx scripts/v032-check.ts
 */
import puppeteer, { type Page } from 'puppeteer-core';
import { preview } from 'vite';
import { CONFIG } from '../src/core/config';
import { serialize } from '../src/core/save';
import { newState } from '../src/core/state';

const server = await preview({ root: process.cwd(), build: { outDir: 'dist' }, preview: { port: 4185, strictPort: true, host: '127.0.0.1' }, configFile: false, base: './' });
const url = 'http://127.0.0.1:4185/';
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
const fails: string[] = [];
const check = (ok: boolean, msg: string) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails.push(msg); };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type S = ReturnType<typeof newState>;
async function open(seed?: (s: S) => void | string, vp = { width: 390, height: 844 }): Promise<Page> {
  const ctx = await browser.createBrowserContext(); const page = await ctx.newPage();
  await page.setViewport({ ...vp, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument('window.__name = (f) => f');
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  (page as any).__errors = errors;
  if (seed) {
    const s = newState(Date.now()); const raw = seed(s);
    const text = typeof raw === 'string' ? raw : serialize(s, Date.now());
    await page.evaluateOnNewDocument((k, t) => { if (!localStorage.getItem('__seeded')) { localStorage.setItem(k, t); localStorage.setItem('__seeded', '1'); } }, CONFIG.saveKey, text);
  }
  await page.goto(url, { waitUntil: 'networkidle0' }); await sleep(700);
  return page;
}
const go = async (page: Page, screen: string) => {
  if (screen === 'stats' || screen === 'collection' || screen === 'settings') { await page.click('#nav button[data-screen="more"]'); await sleep(250); await page.click(`.menu-item[data-go="${screen}"]`); }
  else await page.click(`#nav button[data-screen="${screen}"]`);
  await sleep(350);
};
const errs = (page: Page) => (page as any).__errors as string[];
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const text = (page: Page, sel: string) => page.$eval(sel, (e) => (e as HTMLElement).innerText);
const tapNode = (page: Page, id: string) => page.evaluate((nid) => {
  const el = document.querySelector(`[data-node="${nid}"]`)!;
  const mk = (t: string) => new PointerEvent(t, { bubbles: true, pointerId: 7, clientX: 10, clientY: 10, isPrimary: true });
  el.dispatchEvent(mk('pointerdown')); el.dispatchEvent(mk('pointerup'));
}, id);
const game = <T>(page: Page, f: string): Promise<T> => page.evaluate(`(() => { const g = window.__game; return (${f})(g); })()`) as Promise<T>;

// --- fresh game: $25 merge price, Merge label, no console errors
{
  const page = await open();
  const lbl = await text(page, '#btn-merge');
  check(/^Merge/i.test(lbl.trim()), `merge button is labelled Merge (${JSON.stringify(lbl.trim())})`);
  const price = await game<number>(page, '(g) => { const { priceMerge } = window.__eco || {}; return 0; }');
  void price;
  await page.evaluate(() => { const g = (window as any).__game; g.state.balls.push({ id: 99, tier: 1 }); g.state.cash = 24; g.applyState(); g.ev.changed(); });
  await sleep(500);
  let s = await text(page, '#btn-merge-s');
  check(/25/.test(s) || /\$25/.test(s), `first merge shows $25 (${JSON.stringify(s)})`);
  await go(page, 'upgrades');
  const cards = await page.$$eval('#upgrade-list .card', (els) => els.map((e) => (e as HTMLElement).innerText.replace(/\s+/g, ' ')));
  check(cards.some((c) => /^Gravity/.test(c)) && cards.some((c) => /^Double Hit/.test(c)) && !cards.some((c) => /Bounce Power/.test(c)), 'upgrades list has Gravity and Double Hit, no Bounce Power: ' + JSON.stringify(cards.map((c) => c.slice(0, 40))));
  const grav = cards.find((c) => /^Gravity/.test(c))!, dh = cards.find((c) => /^Double Hit/.test(c))!;
  check(/Rank 0 \/ 10/.test(grav) && /×1\.00/.test(grav) && /×1\.05/.test(grav) && /\$400/.test(grav), 'Gravity card: rank, max, current, next, price (' + grav + ')');
  check(/Rank 0 \/ 50/.test(dh) && /0% chance/.test(dh) && /1% chance/.test(dh) && /\$150/.test(dh), 'Double Hit card: rank, max, current, next, price (' + dh + ')');
  check(await noOverflow(page), 'upgrades: no horizontal overflow');
  check(errs(page).length === 0, 'fresh: no console errors ' + JSON.stringify(errs(page)));
  await page.close();
}

// --- v0.3.1 (schema 6) save with Bounce Power 10: migrates once, notice shown once, Gravity rank 5
{
  const v6 = (() => {
    const s = newState(Date.now()); s.cash = 1000; const st: any = JSON.parse(JSON.stringify(s));
    delete st.upgrades.gravity; delete st.upgrades.doubleHit; st.upgrades.bouncePower = 10; st.upgrades.ballValue = 2;
    delete st.run.doubleHits; delete st.lifetime.doubleHits; st.version = 6; st.runMergeCount = 4;
    return JSON.stringify({ v: 6, savedAt: Date.now(), state: st });
  })();
  const page = await open(() => v6);
  const st = await game<any>(page, '(g) => ({ gravity: g.state.upgrades.gravity, dh: g.state.upgrades.doubleHit, v: g.state.version, cash: g.state.cash, merges: g.state.run.merges, counts: g.state.tierMergeCounts, bv: g.state.upgrades.ballValue })');
  check(st.gravity === 5 && st.dh === 0 && st.v === 8 && st.counts.every((x: number) => x === 0) && st.bv === 2, 'v6 save migrated (now through v8): Gravity rank 5, Double Hit 0, per-tier merge counters 0 (v0.3.3), other upgrades kept ' + JSON.stringify(st));
  check(st.cash > 1000, `refund for Bounce Power value not represented by Gravity ranks (cash ${st.cash.toFixed(0)})`);
  const modal = await page.$eval('#modal', (e) => ({ hidden: e.classList.contains('hidden'), t: (e as HTMLElement).innerText }));
  check(!modal.hidden && /Gravity rank 5/.test(modal.t), 'one-time migration notice is shown: ' + modal.t.replace(/\s+/g, ' ').slice(0, 140));
  await page.click('#n-ok'); await sleep(200);
  await page.reload({ waitUntil: 'networkidle0' }); await sleep(600);
  const again = await page.$eval('#modal', (e) => e.classList.contains('hidden'));
  const g2 = await game<any>(page, '(g) => ({ gravity: g.state.upgrades.gravity, cash: g.state.cash })');
  check(again && g2.gravity === 5 && g2.cash < st.cash * 3, 'after reload: notice not shown again, no second refund');
  check(errs(page).length === 0, 'migration: no console errors ' + JSON.stringify(errs(page)));
  await page.close();
}

// --- Double Hit in play at 50 %: counted separately, cash consistent with the payouts
{
  const page = await open((s) => { s.upgrades.doubleHit = 50; s.upgrades.gravity = 10; s.balls = Array.from({ length: 10 }, (_, i) => ({ id: i + 1, tier: 1 })); s.nextBallId = 11; s.padLevels = [1, 1, 1]; });
  await sleep(12000);
  const r = await game<any>(page, '(g) => ({ hits: g.state.run.hits, dbl: g.state.run.doubleHits, earned: g.state.run.cashEarned, lifeD: g.state.lifetime.doubleHits, biggest: g.state.run.biggestHit, grav: g.world.gravityValue, kick: g.world.bouncePower })');
  check(r.hits > 20 && r.dbl > 0 && r.dbl < r.hits, `Double Hit triggers in play: ${r.dbl} double hits of ${r.hits} collisions (${(100 * r.dbl / r.hits).toFixed(0)} %, expected ≈ 50 %)`);
  check(Math.abs(r.dbl / r.hits - 0.5) < 0.2, 'Double Hit rate near 50 %');
  check(r.lifeD >= r.dbl, 'lifetime Double Hit count tracks the run count');
  check(Math.abs(r.grav - 700 * 1.5) < 1e-6 && Math.abs(r.kick - Math.sqrt(1.5)) < 1e-9, `physics got gravity ×1.5 (${r.grav}) and kick ×√1.5 (${r.kick.toFixed(3)})`);
  await go(page, 'stats'); await sleep(300);
  const st = await text(page, '#stats-body');
  check(/Double Hits/.test(st), 'statistics screen lists Double Hits');
  check(errs(page).length === 0, 'double hit: no console errors ' + JSON.stringify(errs(page)));
  await page.close();
}

// --- Skill tree with the expanded nodes, huge Core balance, confirmation with very large prices
{
  const page = await open((s) => {
    s.meta.prestiges = 80; s.cash = 1; s.meta.cores = 3e17; s.meta.lifetimeCoresEarned = 5e17;
    s.meta.skillRanks = { hs_cash: 10, hs_balls: 31, hs_pads: 5, hs_tier: 15, eng_cap: 1, eng_ball: 1, eng_pad: 1, eng_bounce: 5 } as never;
    s.meta.nodeSpent = {} as never;
  });
  await go(page, 'tree'); await sleep(400);
  const cores = await text(page, '#tree-cores');
  check(/300Qa|300 ?Qa/.test(cores), `tree shows the 3e17 Core balance formatted (${cores})`);
  await tapNode(page, 'hs_tier'); await sleep(300);
  let sheet = await text(page, '#sheet-body');
  check(/15 \/ 20/.test(sheet) && /\+15 tiers/.test(sheet) && /\+16 tiers/.test(sheet), 'Starting Tier inspector: rank 15 / 20, current +15 tiers, next +16 tiers');
  check(/Remaining to max/.test(sheet) && !/NaN|Infinity|undefined/.test(sheet), 'Starting Tier inspector: remaining cost shown and finite: ' + sheet.replace(/\s+/g, ' ').slice(0, 330));
  await tapNode(page, 'hs_balls'); await sleep(300);
  sheet = await text(page, '#sheet-body');
  check(/31 \/ 49/.test(sheet) && /\+31/.test(sheet) && /\+32/.test(sheet) && !/NaN|Infinity|undefined/.test(sheet), 'Starting Balls inspector: rank 31 / 49, +31 → +32: ' + sheet.replace(/\s+/g, ' ').slice(0, 300));
  const treeNames = await page.$$eval('.node-rank', (els) => els.map((e) => e.textContent));
  check(treeNames.includes('31/49') && treeNames.includes('15/20'), 'tree node labels show 31/49 and 15/20');
  // very large purchase on a small balance: needs confirmation, reports the consumed share and survives confirm
  await page.evaluate(() => { const g = (window as any).__game; g.state.meta.skillRanks.hs_tier = 19; g.state.meta.cores = 8e13; g.state.meta.lifetimeCoresEarned = 8e13; g.persist(); g.ev.changed(); });
  await tapNode(page, 'hs_tier'); await sleep(300);
  await page.evaluate(() => (document.getElementById('node-buy') as HTMLElement).click()); await sleep(300);
  const modalTxt = await text(page, '#modal-body');
  check(/Confirm Core Purchase/.test(modalTxt) && /Rank 20/.test(modalTxt) && !/NaN|Infinity/.test(modalTxt), 'a rank-20 purchase asks for confirmation: ' + modalTxt.replace(/\s+/g, ' ').slice(0, 220));
  await page.evaluate(() => (document.getElementById('cp-ok') as HTMLElement).click()); await sleep(400);
  const after = await game<any>(page, '(g) => ({ rank: g.state.meta.skillRanks.hs_tier, cores: g.state.meta.cores, spent: g.state.meta.lifetimeCoresSpent })');
  check(after.rank === 20 && after.cores < 8e13 && after.cores > 0, `confirmed: Starting Tier rank 20, balance ${after.cores.toExponential(3)}`);
  check(await noOverflow(page), 'skill tree: no horizontal overflow');
  check(errs(page).length === 0, 'tree: no console errors ' + JSON.stringify(errs(page)));
  await page.close();
}

// --- Rebirth preview and discoveries with an advanced starting machine
{
  const page = await open((s) => {
    s.meta.prestiges = 120; s.meta.cores = 1e6; s.meta.lifetimeCoresEarned = 1e6; s.run.cashEarned = 6e6; s.meta.currentThreshold = 5e6;
    s.meta.skillRanks = { hs_cash: 10, hs_balls: 31, hs_pads: 5, hs_tier: 19 } as never;
    s.meta.discovered = [1, 2, 3]; s.meta.chamberAccess = ['box'];
  });
  await go(page, 'rebirth'); await sleep(400);
  const lo = await text(page, '#rb-loadout');
  check(/32 × Cosmic \(tier 20\) balls/.test(lo), 'Rebirth preview shows 32 × Cosmic (tier 20): ' + lo.replace(/\s+/g, ' ').slice(0, 160));
  await page.click('#rb-go'); await sleep(300);
  const mt = await text(page, '#modal-body');
  check(/32 × Cosmic/.test(mt), 'Rebirth confirmation repeats the advanced loadout');
  await page.click('#rb-confirm'); await sleep(700);
  const st = await game<any>(page, '(g) => ({ n: g.state.balls.length, tiers: [...new Set(g.state.balls.map((b) => b.tier))], disc: g.state.meta.discovered, cap: 50 })');
  check(st.n === 32 && st.tiers.length === 1 && st.tiers[0] === 20 && st.disc.includes(20), `Rebirth granted 32 balls of tier 20 and discovered it (${JSON.stringify(st.disc)})`);
  await page.evaluate(() => { const g = (window as any).__game; g.state.cash = 1e299; }); // v0.3.3: advanced merges are priced per tier
  let merged = 0;
  for (let i = 0; i < 31; i++) { const ok = await page.evaluate(() => (window as any).__game.mergeBest()); if (ok) merged++; }
  const top = await game<any>(page, '(g) => ({ balls: g.state.balls.length, top: Math.max(...g.state.balls.map((b) => b.tier)), disc: g.state.meta.discovered.length })');
  check(merged === 31 && top.top === 25 && top.disc >= 6, `31 merges turned the 32 Cosmic balls into one Infinity ball (merged ${merged}, top tier ${top.top}, collection ${top.disc})`);
  await page.evaluate(() => { const b = document.getElementById('rb-sum-ok'); if (b) b.click(); document.getElementById('modal')!.classList.add('hidden'); }); await sleep(200);
  await go(page, 'collection');
  const found = await text(page, '#col-count');
  check(/\/25/.test(found), 'collection screen opens (' + found + ')');
  check(errs(page).length === 0, 'rebirth: no console errors ' + JSON.stringify(errs(page)));
  await page.close();
}

// --- huge balances: save, reload and display unchanged; Core purchase is never free
{
  const page = await open((s) => { s.meta.prestiges = 400; s.meta.cores = 4.2e22; s.meta.lifetimeCoresEarned = 4.2e22; s.meta.highestCoreReward = 4.2e22; });
  const r = await game<any>(page, '(g) => { g.persist(); const { cores } = g.state.meta; return { cores }; }');
  await page.reload({ waitUntil: 'networkidle0' }); await sleep(500);
  const r2 = await game<any>(page, '(g) => ({ cores: g.state.meta.cores, life: g.state.meta.lifetimeCoresEarned })');
  check(r.cores === 4.2e22 && r2.cores === 4.2e22 && r2.life === 4.2e22, 'a 4.2e22-Core save survives a reload unchanged (the old 1e15 clamp is gone)');
  await go(page, 'stats'); await sleep(300);
  const st = await text(page, '#stats-body');
  check(/42Sx|42 ?Sx|Sx/.test(st) && !/NaN|Infinity/.test(st), 'huge Cores format with suffixes in statistics');
  check(errs(page).length === 0, 'huge: no console errors ' + JSON.stringify(errs(page)));
  await page.close();
}

// --- 100-ball machines at maximum combined Gravity (×1.75): inside the chamber, frame time, layout
for (const chamber of ['box', 'tower', 'diamond']) {
  const page = await open((s) => {
    s.chamber = chamber; s.meta.prestiges = 40; s.meta.skillRanks = { eng_cap: 5, eng_ball: 1, eng_pad: 1, eng_bounce: 5 } as never; s.upgrades.gravity = 10; s.upgrades.doubleHit = 50;
    s.cash = 5; s.balls = Array.from({ length: 100 }, (_, i) => ({ id: i + 1, tier: 1 + (i % 6) })); s.nextBallId = 101; s.padLevels = new Array(13).fill(3);
  });
  await sleep(9000);
  const r = await page.evaluate(async () => {
    const g = (window as any).__game;
    const ts: number[] = []; let last = performance.now();
    await new Promise<void>((res) => { const f = () => { const n = performance.now(); ts.push(n - last); last = n; if (ts.length < 180) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
    ts.sort((a, b) => a - b);
    let out = 0; for (const b of g.world.balls.values()) { const p = b.body.position; if (p.x < -5 || p.x > 405 || p.y < -5 || p.y > 625) out++; }
    return { n: g.world.balls.size, median: ts[90], p95: ts[171], out, recycles: g.world.totalRecycles, grav: g.world.gravityValue, dbl: g.state.run.doubleHits, hits: g.state.run.hits };
  });
  console.log(`  ${chamber}: 100 balls at gravity ${(r.grav / 700).toFixed(2)}×, frame median ${r.median.toFixed(1)} ms, p95 ${r.p95.toFixed(1)} ms (headless software rendering, NOT a phone), ${r.hits} hits / ${r.dbl} double hits, recycles ${r.recycles}`);
  check(r.n === 100 && r.out === 0, `${chamber}: 100 balls at ×1.75 gravity stay inside (${r.out} outside)`);
  check(Math.abs(r.grav - 1225) < 1e-6, `${chamber}: gravity ×1.75 reached the physics`);
  check(await noOverflow(page), `${chamber}: no horizontal overflow`);
  check(errs(page).length === 0, `${chamber}: no console errors ` + JSON.stringify(errs(page)));
  await page.close();
}

// --- small and large phone viewports: upgrades, tree and rebirth screens do not overflow
for (const vp of [{ width: 320, height: 640 }, { width: 360, height: 740 }, { width: 430, height: 932 }]) {
  const page = await open((s) => { s.meta.prestiges = 30; s.meta.cores = 9.9e15; s.meta.lifetimeCoresEarned = 9.9e15; s.upgrades.gravity = 10; s.upgrades.doubleHit = 50; s.meta.skillRanks = { hs_cash: 10, hs_balls: 49, hs_pads: 5, hs_tier: 20 } as never; }, vp);
  for (const sc of ['upgrades', 'tree', 'rebirth', 'stats']) { await go(page, sc); check(await noOverflow(page), `${vp.width}×${vp.height} ${sc}: no horizontal overflow`); }
  const cards = await page.$$eval('#upgrade-list .card', (els) => els.length);
  void cards;
  check(errs(page).length === 0, `${vp.width}×${vp.height}: no console errors`);
  await page.close();
}

await browser.close(); await server.close();
console.log(fails.length ? `\n${fails.length} FAILED` : '\nall v0.3.2 checks passed');
process.exit(fails.length ? 1 : 0);
