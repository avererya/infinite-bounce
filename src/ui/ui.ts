import {
  bulkUpgradeQuote, lowestPadSlot, mergeablePairs, nextBallCost, nextPadCost, nextUpgradeCost, padsFull, tierCounts, upgradeAtMax,
} from '../core/actions';
import { CONFIG, UPGRADE_IDS, tierDef, type UpgradeId } from '../core/config';
import { ballCapacity, padMultiplier, padUpgradeCost, upgradeEffectValue } from '../core/economy';
import { formatDuration, formatMoney, formatNumber } from '../core/format';
import type { OfflineReport } from '../core/offline';
import { representativeRate } from '../core/rate';
import { SaveError } from '../core/save';
import type { Stats } from '../core/state';
import type { Game } from '../game';
import { PAD_SLOT_COUNT } from '../physics/geometry';
import { padColor, type Renderer } from '../render/renderer';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

type Screen = 'machine' | 'upgrades' | 'stats' | 'settings';

export class UI {
  private screen: Screen = 'machine';
  private bulk: number | 'max' = 1;
  private upgradeEls = new Map<UpgradeId, { lv: HTMLElement; fx: HTMLElement; btn: HTMLButtonElement }>();
  private sheetKind: 'merge' | 'pad' | null = null;
  private sheetSlot = -1;
  private toastTimer = 0;
  private lastSlow = 0;
  private statsBuilt = false;
  private settingsBuilt = false;

  constructor(private game: Game, private renderer: Renderer) {
    this.bindNav();
    this.buildUpgrades();
    this.bindActions();
    this.bindCanvas();
    this.refresh();
  }

  // ---------- wiring ----------
  private bindNav() {
    document.querySelectorAll<HTMLButtonElement>('#nav button').forEach((b) => {
      b.addEventListener('click', () => this.show(b.dataset.screen as Screen));
    });
    document.querySelectorAll<HTMLButtonElement>('#bulk-seg button').forEach((b) => {
      b.addEventListener('click', () => {
        this.bulk = b.dataset.q === 'max' ? 'max' : Number(b.dataset.q);
        document.querySelectorAll('#bulk-seg button').forEach((x) => x.classList.toggle('on', x === b));
        this.refresh();
      });
    });
  }

  show(s: Screen) {
    this.screen = s;
    document.querySelectorAll('.screen').forEach((e) => e.classList.toggle('active', e.id === 'screen-' + s));
    document.querySelectorAll<HTMLElement>('#nav button').forEach((b) => b.classList.toggle('on', b.dataset.screen === s));
    this.closeSheet();
    if (s === 'machine') window.dispatchEvent(new Event('resize'));
    this.refresh();
  }

  private bindActions() {
    $('btn-ball').addEventListener('click', () => this.game.buyBall());
    $('btn-pad').addEventListener('click', () => this.game.buyPad());
    $('btn-uppad').addEventListener('click', () => this.game.upgradePad());
    $('btn-merge').addEventListener('click', () => this.openMerge());
    $('sheet').addEventListener('click', (e) => { if (e.target === $('sheet')) this.closeSheet(); });
  }

  private bindCanvas() {
    const c = $('game');
    c.addEventListener('pointerdown', (e) => {
      const r = c.getBoundingClientRect();
      const w = this.renderer.toWorld(e.clientX - r.left, e.clientY - r.top);
      const slot = this.renderer.slotAt(w.x, w.y);
      if (slot >= 0) this.openPad(slot);
    });
  }

  // ---------- toast / modal ----------
  toast(msg: string) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => t.classList.add('hidden'), 2400);
  }

  modal(html: string, bind?: (root: HTMLElement) => void) {
    $('modal-body').innerHTML = html;
    $('modal').classList.remove('hidden');
    bind?.($('modal-body'));
  }
  closeModal() { $('modal').classList.add('hidden'); }

  showOffline(r: OfflineReport) {
    this.modal(`
      <h3>Welcome back!</h3>
      <div class="big">+${formatMoney(r.earnings)}</div>
      <div class="kv">
        <span>Time away</span><span>${formatDuration(r.elapsedSeconds)}</span>
        <span>Eligible time</span><span>${formatDuration(r.eligibleSeconds)}${r.capped ? ` (max ${formatDuration(r.maxSeconds)})` : ''}</span>
        <span>Saved income rate</span><span>${formatMoney(r.rate)}/s</span>
        <span>Offline efficiency</span><span>${Math.round(r.efficiency * 100)}%</span>
      </div>
      <p class="note" style="padding:0 0 10px;text-align:left">Your machine kept working while you were away. Earnings were added to your cash automatically.</p>
      <div class="btns"><button class="btn primary" id="m-ok" style="flex:1">Collect &amp; Play</button></div>`,
    (root) => root.querySelector('#m-ok')!.addEventListener('click', () => this.closeModal()));
  }

  // ---------- sheets ----------
  private openSheet(html: string) { $('sheet-body').innerHTML = html; $('sheet').classList.remove('hidden'); }
  closeSheet() { $('sheet').classList.add('hidden'); this.sheetKind = null; this.sheetSlot = -1; this.renderer.selectedSlot = -1; }

  private openMerge() {
    this.sheetKind = 'merge';
    this.renderMerge();
  }

  private renderMerge() {
    const s = this.game.state;
    const counts = tierCounts(s);
    const pairs = new Map(mergeablePairs(s).map((p) => [p.tier, p.pairs]));
    const tiers = [...counts.keys()].sort((a, b) => a - b);
    let html = `<h3>Merge Balls</h3><p class="note" style="padding:0 0 6px;text-align:left">Combine two matching balls into one of the next tier. Free, and your ball-cost scaling is untouched.</p>`;
    for (const t of tiers) {
      const d = tierDef(t), n = counts.get(t)!, p = pairs.get(t) ?? 0;
      const canMax = t < CONFIG.tiers.maxTier;
      const nd = canMax ? tierDef(t + 1) : null;
      html += `<div class="mrow"><span class="dot" style="background:radial-gradient(circle at 35% 30%,#fff,${d.color} 40%,${d.glow});box-shadow:0 0 10px ${d.glow}"></span>
        <div class="info"><b>${d.name}</b> × ${n}<small>${nd ? `${p} pair${p === 1 ? '' : 's'} → ${nd.name} (${formatMoney(nd.value)}/hit)` : 'Highest tier'}</small></div>
        ${p > 0 ? `<button class="btn primary" data-m="${t}">Merge</button>${p > 1 ? `<button class="btn" data-ma="${t}">All ${p}</button>` : ''}` : ''}</div>`;
    }
    if (!mergeablePairs(s).length) html += `<p class="note">No matching pairs yet. Buy more balls or wait for same-tier pairs.</p>`;
    html += `<div class="btns"><button class="btn" id="sheet-close" style="flex:1">Close</button></div>`;
    this.openSheet(html);
    const root = $('sheet-body');
    root.querySelectorAll<HTMLButtonElement>('[data-m]').forEach((b) => b.addEventListener('click', () => { this.game.merge(Number(b.dataset.m)); this.renderMerge(); }));
    root.querySelectorAll<HTMLButtonElement>('[data-ma]').forEach((b) => b.addEventListener('click', () => { this.game.merge(Number(b.dataset.ma), true); this.renderMerge(); }));
    root.querySelector('#sheet-close')!.addEventListener('click', () => this.closeSheet());
  }

  private openPad(slot: number) {
    this.sheetKind = 'pad';
    this.sheetSlot = slot;
    this.renderer.selectedSlot = slot;
    this.renderPad();
  }

  private renderPad() {
    const s = this.game.state, slot = this.sheetSlot;
    const lvl = s.padLevels[slot];
    let html: string;
    if (lvl === undefined) {
      const isNext = slot === s.padLevels.length;
      html = `<h3>Pad slot ${slot + 1}</h3><p class="note" style="padding:0 0 8px;text-align:left">${isNext ? 'This is the next slot to unlock.' : 'Unlock earlier slots first — pads activate in order.'}</p>
        ${isNext ? `<button class="buy" id="p-buy" style="width:100%" ${s.cash >= nextPadCost(s) ? '' : 'disabled'}>Add Pad<small>${formatMoney(nextPadCost(s))}</small></button>` : ''}`;
    } else {
      const cost = padUpgradeCost(lvl);
      html = `<h3>Pad ${slot + 1} <span style="color:${padColor(lvl)}">● Level ${lvl}</span></h3>
        <div class="kv"><span>Income multiplier</span><span>×${formatNumber(padMultiplier(lvl))}</span>
        <span>Next level</span><span>×${formatNumber(padMultiplier(lvl + 1))}</span>
        <span>Upgrade cost</span><span>${formatMoney(cost)}</span></div>
        <button class="buy" id="p-up" style="width:100%" ${s.cash >= cost ? '' : 'disabled'}>Upgrade to Level ${lvl + 1}<small>${formatMoney(cost)}</small></button>`;
    }
    html += `<div class="btns"><button class="btn" id="sheet-close" style="flex:1">Close</button></div>`;
    this.openSheet(html);
    const root = $('sheet-body');
    root.querySelector('#p-buy')?.addEventListener('click', () => { this.game.buyPad(); this.renderPad(); });
    root.querySelector('#p-up')?.addEventListener('click', () => { this.game.upgradePad(slot); this.renderPad(); });
    root.querySelector('#sheet-close')!.addEventListener('click', () => this.closeSheet());
  }

  // ---------- upgrades screen ----------
  private buildUpgrades() {
    const list = $('upgrade-list');
    list.innerHTML = '';
    for (const id of UPGRADE_IDS) {
      const u = CONFIG.upgrades[id];
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `<div class="info"><div class="nm">${u.name} <span class="lv"></span></div><div class="ds">${u.desc}</div><div class="fx"></div></div><button class="buy"></button>`;
      list.appendChild(card);
      const btn = card.querySelector('button') as HTMLButtonElement;
      btn.addEventListener('click', () => this.game.buyUpgrade(id, this.bulk));
      this.upgradeEls.set(id, { lv: card.querySelector('.lv')!, fx: card.querySelector('.fx')!, btn });
    }
  }

  private fmtEffect(id: UpgradeId, v: number): string {
    return id === 'critChance' ? `${(v * 100).toFixed(0)}%` : `×${formatNumber(v)}`;
  }

  private refreshUpgrades() {
    const s = this.game.state;
    for (const id of UPGRADE_IDS) {
      const els = this.upgradeEls.get(id)!;
      const lvl = s.upgrades[id];
      const max = CONFIG.upgrades[id].maxLevel;
      els.lv.textContent = `Lv ${lvl}${Number.isFinite(max) ? ` / ${max}` : ''}`;
      if (upgradeAtMax(s, id)) {
        els.fx.innerHTML = `Now <b>${this.fmtEffect(id, upgradeEffectValue(id, lvl))}</b> · MAX`;
        els.btn.disabled = true; els.btn.innerHTML = 'MAX';
        continue;
      }
      const q = bulkUpgradeQuote(s, id, this.bulk === 'max' ? 1 : this.bulk);
      const label = this.bulk === 'max' ? bulkUpgradeQuote(s, id, 'max') : q;
      const shown = this.bulk === 'max' && label.levels === 0 ? { levels: 1, cost: nextUpgradeCost(s, id) } : label;
      const nextLvl = lvl + shown.levels;
      els.fx.innerHTML = `Now <b>${this.fmtEffect(id, upgradeEffectValue(id, lvl))}</b> → Next <b>${this.fmtEffect(id, upgradeEffectValue(id, nextLvl))}</b>`;
      els.btn.disabled = s.cash < shown.cost;
      els.btn.innerHTML = `${formatMoney(shown.cost)}<small>+${shown.levels} level${shown.levels === 1 ? '' : 's'}</small>`;
    }
  }

  // ---------- stats / settings ----------
  private statRows(st: Stats): string {
    const row = (k: string, v: string) => `<div class="row"><span>${k}</span><b>${v}</b></div>`;
    return row('Cash earned', formatMoney(st.cashEarned)) + row('Pad hits', formatNumber(st.hits)) + row('Critical hits', formatNumber(st.crits)) +
      row('Biggest hit', formatMoney(st.biggestHit)) + row('Balls purchased', formatNumber(st.ballsBought)) + row('Pads purchased', formatNumber(st.padsBought)) +
      row('Pad upgrades', formatNumber(st.padUpgrades)) + row('Upgrades bought', formatNumber(st.upgradesBought)) + row('Merges', formatNumber(st.merges)) +
      row('Highest tier', tierDef(st.highestTier).name) + row('Time played', formatDuration(st.playSeconds));
  }

  private refreshStats() {
    const s = this.game.state;
    $('stats-body').innerHTML = `<div class="grp">Current run</div>${this.statRows(s.run)}<div class="grp">Lifetime</div>${this.statRows(s.lifetime)}
      <div class="grp">Income</div>
      <div class="row"><span>Cash / second (10s avg)</span><b>${formatMoney(this.game.rate.perSecond)}</b></div>
      <div class="row"><span>Saved offline rate</span><b>${formatMoney(representativeRate(s.rate))}/s</b></div>
      <div class="row"><span>Offline cap / efficiency</span><b>${CONFIG.offline.maxHours}h / ${Math.round(CONFIG.offline.efficiency * 100)}%</b></div>
      <div class="row"><span>Ball purchases this run</span><b>${s.ballsPurchased}</b></div>`;
  }

  private buildSettings() {
    const s = this.game.state.settings;
    const t = (k: keyof typeof s, label: string) => `<label class="toggle"><span>${label}</span><input type="checkbox" data-k="${k}" ${s[k] ? 'checked' : ''}></label>`;
    const body = $('settings-body');
    body.innerHTML = `<div class="grp">Display</div>${t('trails', 'Ball trails')}${t('floatingText', 'Floating cash text')}${t('reducedEffects', 'Reduced effects (better battery)')}${t('showFps', 'Show FPS / ball counter')}
      <div class="grp">Save data</div>
      <div class="btns"><button class="btn" id="s-save">Save now</button><button class="btn" id="s-export">Export save</button><button class="btn" id="s-import">Import save</button></div>
      <textarea id="s-text" class="hidden" placeholder="Paste an exported save here" spellcheck="false"></textarea>
      <div class="btns hidden" id="s-import-row"><button class="btn primary" id="s-import-go">Load this save</button></div>
      <div class="grp">Danger zone</div>
      <div class="btns"><button class="btn danger" id="s-reset">Reset all progress…</button></div>
      <p class="note" style="text-align:left">Infinite Bounce v0.1 · No ads, no purchases, no account. Saves live in this browser only — export to back up.</p>`;
    body.querySelectorAll<HTMLInputElement>('input[type=checkbox]').forEach((i) => i.addEventListener('change', () => this.game.setSetting(i.dataset.k as keyof typeof s, i.checked)));
    const ta = body.querySelector('#s-text') as HTMLTextAreaElement;
    body.querySelector('#s-save')!.addEventListener('click', () => { this.game.persist(); this.toast('Saved'); });
    body.querySelector('#s-export')!.addEventListener('click', async () => {
      const text = this.game.exportSave();
      ta.value = text; ta.classList.remove('hidden');
      body.querySelector('#s-import-row')!.classList.add('hidden');
      try { await navigator.clipboard.writeText(text); this.toast('Save copied to clipboard'); } catch { ta.select(); this.toast('Select the text and copy it'); }
      this.downloadSave(text);
    });
    body.querySelector('#s-import')!.addEventListener('click', () => {
      ta.value = ''; ta.classList.remove('hidden'); body.querySelector('#s-import-row')!.classList.remove('hidden'); ta.focus();
    });
    body.querySelector('#s-import-go')!.addEventListener('click', () => {
      try {
        this.game.importSave(ta.value);
        ta.classList.add('hidden'); body.querySelector('#s-import-row')!.classList.add('hidden');
        this.toast('Save imported');
        this.settingsBuilt = false; this.refresh();
      } catch (e) {
        this.toast(e instanceof SaveError ? `Import failed: ${e.message}` : 'Import failed');
      }
    });
    body.querySelector('#s-reset')!.addEventListener('click', () => this.confirmReset());
  }

  private downloadSave(text: string) {
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
      a.download = `infinite-bounce-${new Date().toISOString().slice(0, 10)}.txt`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch { /* clipboard path already offered */ }
  }

  private confirmReset() {
    this.modal(`<h3>Reset everything?</h3><p>This permanently deletes your cash, balls, pads, upgrades and lifetime statistics. This cannot be undone. Consider exporting a save first.</p>
      <label class="toggle"><span>I understand this deletes my save</span><input type="checkbox" id="r-ok"></label>
      <div class="btns"><button class="btn" id="r-cancel" style="flex:1">Cancel</button><button class="btn danger" id="r-go" style="flex:1" disabled>Erase everything</button></div>`,
    (root) => {
      const ok = root.querySelector('#r-ok') as HTMLInputElement, go = root.querySelector('#r-go') as HTMLButtonElement;
      ok.addEventListener('change', () => (go.disabled = !ok.checked));
      root.querySelector('#r-cancel')!.addEventListener('click', () => this.closeModal());
      go.addEventListener('click', () => { this.game.resetAll(); this.closeModal(); this.settingsBuilt = false; this.statsBuilt = false; this.toast('Progress reset'); this.refresh(); });
    });
  }

  // ---------- periodic refresh ----------
  /** cheap HUD update; call ~5 times per second */
  tick() {
    const g = this.game, s = g.state;
    $('hud-cash').textContent = formatMoney(s.cash);
    $('hud-rate').textContent = formatMoney(g.rate.perSecond) + '/s';
    $('hud-balls').textContent = `${s.balls.length}/${ballCapacity(s)}`;
    $('hud-pads').textContent = `${s.padLevels.length}/${PAD_SLOT_COUNT}`;
    $('hud-tier').textContent = tierDef(s.run.highestTier).name;
    $('hud-tier').style.color = tierDef(s.run.highestTier).color;
    $('hud-run').textContent = formatMoney(s.run.cashEarned);
    const fps = $('fps');
    fps.classList.toggle('hidden', !s.settings.showFps || this.screen !== 'machine');
    if (s.settings.showFps) fps.textContent = `${g.fps.toFixed(0)} fps · ${g.world.balls.size} balls · ${g.world.stepsLastFrame} steps · ${g.world.totalRecycles} recycled`;

    if (this.screen === 'machine') this.refreshActions();
    else if (this.screen === 'upgrades') this.refreshUpgrades();
    else if (this.screen === 'stats') { const now = performance.now(); if (now - this.lastSlow > 800 || !this.statsBuilt) { this.lastSlow = now; this.statsBuilt = true; this.refreshStats(); } }
    if (this.sheetKind === 'pad') this.refreshPadSheetButtons();
  }

  private refreshPadSheetButtons() {
    const s = this.game.state;
    const up = document.getElementById('p-up') as HTMLButtonElement | null;
    if (up) up.disabled = s.cash < padUpgradeCost(s.padLevels[this.sheetSlot] ?? 1);
    const buy = document.getElementById('p-buy') as HTMLButtonElement | null;
    if (buy) buy.disabled = s.cash < nextPadCost(s);
  }

  private setAct(id: string, sub: string, enabled: boolean, ready: boolean) {
    const b = $<HTMLButtonElement>(id);
    $(id + '-s').textContent = sub;
    b.classList.toggle('off', !enabled);
    b.classList.toggle('ready', enabled && ready);
  }

  private refreshActions() {
    const s = this.game.state;
    const full = s.balls.length >= ballCapacity(s);
    this.setAct('btn-ball', full ? 'FULL' : formatMoney(nextBallCost(s)), !full && s.cash >= nextBallCost(s), true);
    this.setAct('btn-pad', padsFull(s) ? 'ALL' : formatMoney(nextPadCost(s)), !padsFull(s) && s.cash >= nextPadCost(s), true);
    const low = lowestPadSlot(s);
    const upCost = padUpgradeCost(s.padLevels[low]);
    this.setAct('btn-uppad', `${formatMoney(upCost)}`, s.cash >= upCost, true);
    const pairs = mergeablePairs(s).reduce((a, p) => a + p.pairs, 0);
    this.setAct('btn-merge', pairs > 0 ? `${pairs} pair${pairs === 1 ? '' : 's'}` : 'none', pairs > 0, true);
  }

  /** full refresh after state changes */
  refresh() {
    if (this.screen === 'settings' && !this.settingsBuilt) { this.settingsBuilt = true; this.buildSettings(); }
    if (this.screen === 'settings') { /* static */ }
    if (this.screen === 'stats') { this.statsBuilt = true; this.refreshStats(); }
    if (this.sheetKind === 'merge') this.renderMerge();
    this.tick();
  }
}
