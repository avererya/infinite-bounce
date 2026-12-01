import './ui/styles.css';
import { Game } from './game';
import { Renderer } from './render/renderer';
import { UI } from './ui/ui';
import { CONFIG } from './core/config';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const chamber = document.getElementById('chamber') as HTMLElement;
const renderer = new Renderer(canvas);

let ui: UI | null = null;
let pendingOffline: Parameters<UI['showOffline']>[0] | null = null;
let pendingCoreDrop: Parameters<UI['showCoreDrop']>[0] | null = null;

function storage(): Storage | { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void } {
  try {
    const t = '__t';
    localStorage.setItem(t, '1'); localStorage.removeItem(t);
    return localStorage;
  } catch {
    const m = new Map<string, string>(); // storage blocked: run in-memory
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
  }
}

const game = new Game(storage(), renderer, {
  changed: () => ui?.refresh(),
  offline: (r) => { if (ui) ui.showOffline(r); else pendingOffline = r; },
  toast: (m) => ui?.toast(m),
  rebirth: (r) => ui?.showRebirth(r),
  coreDrop: (tx) => { if (ui) ui.showCoreDrop(tx); else pendingCoreDrop = tx; },
});

function resize() {
  const r = chamber.getBoundingClientRect();
  if (r.width > 0 && r.height > 0) renderer.resize(r.width, r.height);
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 100));
new ResizeObserver(resize).observe(chamber);

ui = new UI(game, renderer);
resize();
if (pendingOffline) ui.showOffline(pendingOffline);
if (pendingCoreDrop && game.state.pendingRebirth) ui.showCoreDrop(game.state.pendingRebirth); // reload during Core Drop: restore it
if (game.recovered) ui.toast('Main save was damaged — restored from backup');
else if (game.loadError) ui.toast('Saved game was unreadable; started fresh');
ui.checkNotice();

game.start();
setInterval(() => ui!.tick(), 200);

document.addEventListener('visibilitychange', () => {
  if (document.hidden) game.onHidden(); else game.onVisible();
});
window.addEventListener('pagehide', () => game.onHidden());
// another tab saved: never let a stale tab overwrite (or keep running past) a pending / settled Core Drop Rebirth
window.addEventListener('storage', (e) => { if (e.key === CONFIG.saveKey) game.onExternalSave(e.newValue); });
window.addEventListener('beforeunload', () => game.onHidden());

// PWA service worker (production builds only)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  // When a new service worker (new app version) takes control, reload once so the player never runs a stale cached build.
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !reloaded) { reloaded = true; game.persist(); location.reload(); }
  });
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((r) => r.update()).catch(() => { /* offline install optional */ }));
}

// debugging / testing hook
(window as unknown as { __game: Game }).__game = game;
