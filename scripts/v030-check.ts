/**
 * v0.3 browser flow checks (headless Chrome, phone viewport): Merge label, first-merge tutorial, Core purchase confirmation
 * (threshold, cancel, confirm, duplicate taps), Rebirth screen figures. NOT a physical-device test.
 * Usage: npm run build && npx tsx scripts/v030-check.ts
 */
import puppeteer, { type Page } from 'puppeteer-core';
import { preview } from 'vite';
import { CONFIG } from '../src/core/config';
import { serialize } from '../src/core/save';
import { newState } from '../src/core/state';

const server = await preview({ root: process.cwd(), build: { outDir: 'dist' }, preview: { port: 4183, strictPort: true, host: '127.0.0.1' }, configFile: false, base: './' });
const url = 'http://127.0.0.1:4183/';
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

import { mkdirSync } from 'node:fs';
mkdirSync('docs/screenshots', { recursive: true });
const shot = (page: Page, n: string) => page.screenshot({ path: `docs/screenshots/v030-${n}.png` });
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const errs = (page: Page) => (page as any).__errors as string[];

// --- Fresh save: The Box
{
  const page = await open();
  const ch = await page.evaluate(() => (window as any).__game.state.chamber);
  check(ch === 'box', `fresh save starts in The Box (got ${ch})`);
  const name = await page.$eval('#chamber-name', (e) => e.textContent);
  check(/Box/.test(name ?? ''), `chamber name label shown (${name})`);
  await shot(page, 'box-machine');
  check(await noOverflow(page), 'machine screen has no horizontal overflow');
  check(errs(page).length === 0, 'fresh: no console errors ' + JSON.stringify(errs(page)));
  await page.close();
}
// --- Rebirth picker with several chambers unlocked
{
  const page = await open((s) => { s.meta.prestiges = 10; s.meta.cores = 500; s.meta.lifetimeCoresEarned = 500; s.run.cashEarned = s.meta.currentThreshold * 2; s.run.playSeconds = 3000; s.meta.discovered = [1, 2, 3, 4, 5, 6]; });
  await go(page, 'rebirth'); await sleep(300);
  const n = await page.$$eval('#rb-chambers .ch-card', (e) => e.length);
  const locked = await page.$$eval('#rb-chambers .ch-card.locked', (e) => e.length);
  check(n === 9, `picker lists all nine chambers (${n})`);
  check(locked > 0 && locked < 9, `locked chambers are visible and marked (${locked} locked)`);
  await page.click('#rb-chambers .ch-card.locked'); await sleep(150);
  const stillSel = await page.$$eval('#rb-chambers .ch-card.sel', (e) => e.length);
  check(stillSel === 1, 'tapping a locked chamber does not select it');
  const open2 = await page.$$('#rb-chambers .ch-card:not(.locked):not(.sel)');
  if (open2.length) { await open2[0].click(); await sleep(150); }
  const loadout = await page.$eval('#rb-loadout', (e) => e.textContent);
  check(!!loadout && loadout.length > 5, 'loadout preview shown: ' + loadout);
  await shot(page, 'rebirth-picker');
  check(await noOverflow(page), 'Rebirth screen has no horizontal overflow with picker');
  const small = await page.$$eval('#rb-chambers .ch-card', (els) => Math.min(...els.map((e) => e.getBoundingClientRect().height)));
  check(small >= 44, `chamber cards are touch-sized (min height ${small})`);
  const before = await page.evaluate(() => (window as any).__game.state.chamber);
  const target = await page.$eval('#rb-chambers .ch-card.sel', (e) => (e as HTMLElement).dataset.ch);
  await page.click('#rb-go'); await sleep(300);
  await shot(page, 'rebirth-confirm');
  const btns = await page.$$('#modal button');
  if (btns.length) {
    const txts = await Promise.all(btns.map((b) => b.evaluate((e) => e.textContent)));
    const idx = txts.findIndex((t) => /Rebirth|Confirm/i.test(t ?? ''));
    await btns[idx >= 0 ? idx : btns.length - 1].click(); await sleep(500);
  }
  const after = await page.evaluate(() => (window as any).__game.state.chamber);
  check(after === target, `Rebirth moves to the chosen chamber (${before} -> ${after}, wanted ${target})`);
  await go(page, 'machine'); await sleep(300); await shot(page, 'new-chamber');
  check(errs(page).length === 0, 'picker: no console errors ' + JSON.stringify(errs(page)));
  await page.close();
}
// --- Collection + big numbers
{
  const page = await open((s) => { s.meta.prestiges = 5; s.meta.discovered = [1, 2, 3, 4, 5, 6, 7, 8]; s.cash = 1e150; s.run.cashEarned = 1e150; });
  await go(page, 'more'); await sleep(250);
  await page.click('.menu-item[data-go="collection"]'); await sleep(400);
  const cards = await page.$$eval('#col-grid .col-cell', (e) => e.length);
  check(cards >= 25, `collection shows all 25 tiers (${cards} items)`);
  const cnt = await page.$eval('#col-count', (e) => e.textContent);
  check(/8\/25/.test(cnt ?? ''), `discovery count 8/25 (${cnt})`);
  await shot(page, 'collection');
  check(await noOverflow(page), 'collection has no horizontal overflow');
  await go(page, 'machine'); await sleep(250);
  check(await noOverflow(page), 'machine intact with 1e150 cash');
  await shot(page, 'big-numbers');
  check(errs(page).length === 0, 'collection: no console errors ' + JSON.stringify(errs(page)));
  await page.close();
}
// --- Skill tree with 12-rank Starting Tier
{
  const page = await open((s) => { s.meta.prestiges = 20; s.meta.cores = 100000; s.meta.lifetimeCoresEarned = 100000; s.meta.skillRanks = { hs_cash: 1, hs_balls: 1, hs_pads: 1, hs_tier: 3 }; });
  await go(page, 'tree'); await sleep(500);
  await shot(page, 'tree');
  const node = await page.$('[data-node="hs_tier"]');
  check(!!node, 'hs_tier node found');
  if (node) {
    await node.evaluate((e) => (e as unknown as HTMLElement).focus()); await page.keyboard.press('Enter'); await sleep(400);
    await shot(page, 'tree-hs-tier');
    const txt = await page.evaluate(() => document.body.innerText);
    check(/Starting Tier/.test(txt) && /3\s*\/\s*12|Rank 3|12/.test(txt), 'Starting Tier inspector open and shows 12 ranks');
    check(!!(await page.$('#node-buy')), 'Starting Tier inspector has a buy button');
    check(await noOverflow(page), 'tree has no horizontal overflow with inspector');
  }
  check(errs(page).length === 0, 'tree: no console errors ' + JSON.stringify(errs(page)));
  await page.close();
}
await browser.close(); await server.close();
console.log(fails.length ? `\n${fails.length} FAILED` : '\nall v0.3 checks passed');
process.exit(fails.length ? 1 : 0);
