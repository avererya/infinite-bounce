/**
 * Smoke test in a real (headless) Chrome against the production build:
 * loads the game at a phone viewport, plays for a few seconds, checks for console errors,
 * takes screenshots and reports frame rate with 20/35/50 balls.
 * NOTE: headless Chrome here uses software rendering on a server CPU. It is NOT a mobile-device benchmark.
 * Usage: npm run build && npx vite preview --port 4173 & npx tsx scripts/browser-check.ts [url]
 */
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const url = process.argv[2] ?? 'http://localhost:4173/';
const chrome = process.env.CHROME_PATH ?? '/usr/bin/google-chrome';
mkdirSync('docs/screenshots', { recursive: true });

const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--no-sandbox', '--disable-gpu-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const errors: string[] = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
await page.goto(url, { waitUntil: 'networkidle0' });
await new Promise((r) => setTimeout(r, 500));

const game = () => page.evaluate(() => { const g = (window as any).__game; return { cash: g.state.cash, balls: g.state.balls.length, fps: g.fps, hits: g.state.run.hits }; });
console.log('initial', await game());
await page.evaluate(() => { (window as any).__game.state.settings.showFps = true; });
await new Promise((r) => setTimeout(r, 6000));
console.log('after 6s', await game());
await page.screenshot({ path: 'docs/screenshots/machine-1ball.png' });

// give lots of cash and buy things through the real UI buttons
await page.evaluate(() => { const g = (window as any).__game; g.addCheatCash(1e9); });
for (let i = 0; i < 4; i++) await page.click('#btn-pad');
for (let i = 0; i < 4; i++) await page.click('#btn-uppad');

const results: Record<string, unknown>[] = [];
for (const target of [20, 35, 50]) {
  await page.evaluate((n) => { const g = (window as any).__game; while (g.state.balls.length < n) { g.state.cash += 1e9; if (!g.buyBall()) break; } }, target);
  await new Promise((r) => setTimeout(r, 1500));
  const samples: number[] = [];
  for (let i = 0; i < 6; i++) { await new Promise((r) => setTimeout(r, 1000)); samples.push((await game()).fps); }
  const info = await page.evaluate(() => { const g = (window as any).__game; return { balls: g.world.balls.size, recycled: g.world.totalRecycles, hits: g.state.run.hits }; });
  results.push({ target, avgFps: +(samples.reduce((a, b) => a + b, 0) / samples.length).toFixed(1), minFps: +Math.min(...samples).toFixed(1), ...info });
  await page.screenshot({ path: `docs/screenshots/machine-${target}balls.png` });
}
console.log('fps results (headless software-rendered Chrome, NOT a phone):');
console.table(results);

for (const s of ['upgrades', 'tree', 'rebirth', 'stats', 'settings']) {
  if (s === 'stats' || s === 'settings') { await page.click('#nav-more'); await new Promise((r) => setTimeout(r, 200)); await page.click(`[data-go="${s}"]`); }
  else await page.click(`#nav button[data-screen="${s}"]`);
  await new Promise((r) => setTimeout(r, 400));
  await page.screenshot({ path: `docs/screenshots/${s}.png` });
}
await page.click('#nav button[data-screen="machine"]');
// one-tap smart merge through the real button: 50 tier-1 balls, no cash -> disabled; with cash -> exactly one merge per tap
const mergeState = () => page.evaluate(() => { const g = (window as any).__game; const b = document.querySelector('#btn-merge') as HTMLButtonElement; return { balls: g.state.balls.length, cash: g.state.cash, disabled: b.disabled, label: b.innerText.replace(/\n/g, ' | '), merges: g.state.run.merges }; });
await page.evaluate(() => { const g = (window as any).__game; g.state.cash = 0; g.applyState(); g.ev.changed(); });
await new Promise((r) => setTimeout(r, 400));
const poor = await mergeState();
console.log('merge button, no cash:', poor);
await page.evaluate(() => { const g = (window as any).__game; g.state.cash = 1e6; });
await new Promise((r) => setTimeout(r, 400));
const before = await mergeState();
await page.click('#btn-merge');
await new Promise((r) => setTimeout(r, 120));
await page.screenshot({ path: 'docs/screenshots/merge-effect.png' });
const after = await mergeState();
console.log('merge button, rich:', before, '-> after one tap:', after);
if (!(poor.disabled && !before.disabled && after.balls === before.balls - 1 && after.merges === before.merges + 1)) { errors.push('merge button behaviour unexpected'); }
await page.screenshot({ path: 'docs/screenshots/merge-after.png' });

// layout checks: nothing scrolls on the machine screen and touch targets are large enough
const layout = await page.evaluate(() => {
  const min = [...document.querySelectorAll<HTMLElement>('#actions button, #nav button')].map((b) => b.getBoundingClientRect()).map((r) => Math.min(r.width, r.height));
  return { docScroll: document.documentElement.scrollHeight - innerHeight, minTouchTarget: Math.min(...min) };
});
console.log('layout', layout);
console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'no console errors');
await browser.close();
process.exit(errors.length ? 1 : 0);
