import {
  autoMergeInterval, autoMergeRank, mergeablePairs, nextMergeCost, nextPadCost, padsFull, planAutoMerge, planMerge, upgradeAtMax,
  type AutoMergeWait, type BulkKind, type BulkPlan, type MergePlan,
} from '../core/actions';
import { ABILITIES, CONFIG, UPGRADE_IDS, tierDef, tierValue, type AbilityId, type UpgradeId } from '../core/config';
import { ballCapacity, mergeCountGrowth, mergePriceWith, padMultiplier, priceMerge, pricePadUpgrade, tierMergeCount, upgradeEffectValue } from '../core/economy';
import { formatDuration, formatMoney, formatNumber, parseAmount } from '../core/format';
import { abilityStatus } from '../core/abilities';
import type { BulkQty } from '../core/state';
import type { OfflineReport } from '../core/offline';
import { representativeRate } from '../core/rate';
import { SaveError } from '../core/save';
import type { Stats } from '../core/state';
import type { Game } from '../game';
import { getChamber, CHAMBERS } from '../physics/chambers';
import { drawBallSprite, padColor, type Renderer } from '../render/renderer';
import { liveChamberStats, padCapacity } from '../core/chamberlogic';
import { RebirthView } from './rebirth';
import { CoreDropView } from './coredrop';
import type { CoreDropStats, PendingRebirth, PrestigeRecord } from '../core/state';
import { SkillTreeView } from './skilltree';
import { BRANCH_INFO } from '../core/skillconfig';
import { NODE_BY_ID, coreIncomeMultiplier, describeAbilityRank, previewPurchase, rankCost, rankOf, skillEffects, treeUnlocked, totalRanksPurchased } from '../core/skills';
import { prestigeEligible, type PrestigeResult } from '../core/prestige';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const SKILL_NAME = (id: string) => NODE_BY_ID[id].name;
const SKILL_RANK = (m: Parameters<typeof rankOf>[0], id: string) => rankOf(m, id);

type Screen = 'machine' | 'upgrades' | 'tree' | 'rebirth' | 'stats' | 'settings' | 'collection';

export class UI {
  private screen: Screen = 'machine';
  private upgradeEls = new Map<UpgradeId, { lv: HTMLElement; fx: HTMLElement; btn: HTMLButtonElement }>();
  private upgradePlans = new Map<UpgradeId, BulkPlan>();
  /** v0.4.0: the bulk plans the Machine buttons currently display (a tap executes exactly these) */
  private shownPlans: Partial<Record<BulkKind, BulkPlan>> = {};
  private sheetKind: 'pad' | 'node' | 'more' | 'auto' | null = null;
  private tree!: SkillTreeView;
  private rebirthView!: RebirthView;
  private coreDropView!: CoreDropView;
  private sheetSlot = -1;
  private toastTimer = 0;
  private lastSlow = 0;
  private statsBuilt = false;
  private settingsBuilt = false;

  constructor(private game: Game, private renderer: Renderer) {
    this.tree = new SkillTreeView($('tree-host'), game);
    this.tree.onSelect = (id) => (id ? this.openNode(id) : this.closeSheet());
    this.rebirthView = new RebirthView(game, () => this.show('tree'), (html, bind) => this.modal(html, bind), () => this.closeModal(), (tx) => this.showCoreDrop(tx));
    this.coreDropView = new CoreDropView(game, (r) => this.afterCoreDrop(r), (m) => this.toast(m));
    this.bindNav();
    $('tree-reset').addEventListener('click', () => this.tree.resetView());
    $('tree-lock-go').addEventListener('click', () => this.show('rebirth'));
    this.buildUpgrades();
    this.bindActions();
    this.bindCanvas();
    this.refresh();
  }

  // ---------- wiring ----------
  private bindNav() {
    document.querySelectorAll<HTMLButtonElement>('#nav button').forEach((b) => {
      b.addEventListener('click', () => (b.dataset.screen === 'more' ? this.openMore() : this.show(b.dataset.screen as Screen)));
    });
    // v0.4.0: one shared quantity (×1 / ×5 / ×10 / MAX) for the Machine and Upgrades selectors; persisted in settings
    document.querySelectorAll<HTMLButtonElement>('.bulk-seg button').forEach((b) => {
      b.addEventListener('click', () => {
        this.game.setBulk((b.dataset.q === 'max' ? 'max' : Number(b.dataset.q)) as BulkQty);
        this.refresh();
      });
    });
  }

  show(s: Screen) {
    this.screen = s;
    document.querySelectorAll('.screen').forEach((e) => e.classList.toggle('active', e.id === 'screen-' + s));
    document.querySelectorAll<HTMLElement>('#nav button').forEach((b) => b.classList.toggle('on', b.dataset.screen === s || (b.dataset.screen === 'more' && (s === 'stats' || s === 'settings' || s === 'collection'))));
    this.closeSheet();
    if (s === 'machine' || s === 'tree') window.dispatchEvent(new Event('resize'));
    if (s === 'tree') requestAnimationFrame(() => { this.tree.resetView(); this.tree.update(); });
    this.refresh();
  }

  private bindActions() {
    // each button executes exactly the plan it displayed (revalidated in the core; a stale plan buys nothing and the button refreshes)
    const buy = (k: BulkKind) => { if (this.game.purchase(k, this.shownPlans[k]) === 0) this.refreshActions(); };
    $('btn-ball').addEventListener('click', () => buy('ball'));
    $('btn-pad').addEventListener('click', () => buy('pad'));
    $('btn-uppad').addEventListener('click', () => buy('padUp'));
    document.querySelectorAll<HTMLButtonElement>('#abil-row .abil').forEach((b) => b.addEventListener('click', () => this.tapAbility(b.dataset.ab as AbilityId)));
    $('auto-pill').addEventListener('click', () => this.openAutoMerge());
    $('btn-merge').addEventListener('click', () => { if (!this.game.mergeBest(this.shownMerge ?? undefined)) this.refreshMerge(); });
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
  closeModal() {
    $('modal').classList.add('hidden');
    const next = this.noticeQueue.shift();
    if (next) this.showNotice(next);
  }

  private noticeQueue: string[] = [];
  /** one-time messages stored in the save (e.g. the v0.3.2 Bounce Power → Gravity migration); shown once, then cleared */
  checkNotice() {
    const f = this.game.state.flags;
    if (!f.notice) return;
    const msg = f.notice;
    delete f.notice;
    this.game.persist();
    if (!$('modal').classList.contains('hidden')) this.noticeQueue.push(msg); else this.showNotice(msg);
  }
  private showNotice(msg: string) {
    const esc = msg.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);
    this.modal(`<h3>Update 0.3.2</h3><p>${esc}</p><div class="btns"><button class="btn primary" id="n-ok" style="flex:1">OK</button></div>`,
      (root) => root.querySelector('#n-ok')!.addEventListener('click', () => this.closeModal()));
  }

  showOffline(r: OfflineReport) {
    this.modal(`
      <h3>Welcome back!</h3>
      <div class="big">+${formatMoney(r.earnings)}</div>
      <div class="kv">
        <span>Time away</span><span>${formatDuration(r.elapsedSeconds)}</span>
        <span>Eligible time</span><span>${formatDuration(r.eligibleSeconds)}${r.capped ? ` (max ${formatDuration(r.maxSeconds)})` : ''}</span>
        <span>Saved income rate</span><span>${formatMoney(r.rate)}/s</span>
        <span>Offline efficiency</span><span>${Math.round(r.efficiency * 100)}%${r.idleMastery > 1 ? ` × ${r.idleMastery.toFixed(1)} Idle Mastery` : ''}</span>
      </div>
      <p class="note" style="padding:0 0 10px;text-align:left">Your machine kept working while you were away. Earnings were added to your cash automatically.</p>
      <div class="btns"><button class="btn primary" id="m-ok" style="flex:1">Collect &amp; Play</button></div>`,
    (root) => root.querySelector('#m-ok')!.addEventListener('click', () => this.closeModal()));
  }

  // ---------- sheets ----------
  private openSheet(html: string, passthrough = false) { $('sheet-body').innerHTML = html; $('sheet').classList.toggle('passthrough', passthrough); $('sheet').classList.remove('hidden'); }
  closeSheet() { $('sheet').classList.add('hidden'); $('sheet').classList.remove('passthrough'); this.sheetKind = null; this.sheetSlot = -1; this.renderer.selectedSlot = -1; this.tree?.select(null); }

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
      const cost = pricePadUpgrade(s, lvl);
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
      btn.addEventListener('click', () => { const pl = this.upgradePlans.get(id); if (!pl || this.game.purchase('upgrade', pl, id) === 0) this.refreshUpgrades(); });
      this.upgradeEls.set(id, { lv: card.querySelector('.lv')!, fx: card.querySelector('.fx')!, btn });
    }
  }

  private fmtEffect(id: UpgradeId, v: number): string {
    if (id === 'critChance') return `${(v * 100).toFixed(0)}%`;
    if (id === 'doubleHit') return `${(v * 100).toFixed(0)}% chance`;
    if (id === 'gravity') return `×${v.toFixed(2)} gravity`;
    return `×${formatNumber(v)}`;
  }

  /** permanent skill bonus already folded into the shown effect (Gravity only) */
  private permNote(id: UpgradeId): string {
    if (id !== 'gravity') return '';
    const add = skillEffects(this.game.state.meta).gravityAdd;
    return add > 0 ? ` <span class="perm">(incl. +${Math.round(add * 100)}% permanent)</span>` : '';
  }

  private refreshUpgrades() {
    const s = this.game.state;
    for (const id of UPGRADE_IDS) {
      const els = this.upgradeEls.get(id)!;
      const lvl = s.upgrades[id];
      const max = CONFIG.upgrades[id].maxLevel;
      els.lv.textContent = `Rank ${lvl}${Number.isFinite(max) ? ` / ${max}` : ''}`;
      if (upgradeAtMax(s, id)) {
        els.fx.innerHTML = `Now <b>${this.fmtEffect(id, upgradeEffectValue(id, lvl, s))}</b> · MAX${this.permNote(id)}`;
        els.btn.disabled = true; els.btn.innerHTML = 'MAX';
        continue;
      }
      const plan = this.game.planPurchase('upgrade', id);
      this.upgradePlans.set(id, plan);
      const ok = plan.count > 0;
      const nextLvl = lvl + Math.max(1, plan.count);
      els.fx.innerHTML = `Now <b>${this.fmtEffect(id, upgradeEffectValue(id, lvl, s))}</b> → Next <b>${this.fmtEffect(id, upgradeEffectValue(id, nextLvl, s))}</b>${this.permNote(id)}`;
      els.btn.disabled = !ok;
      els.btn.innerHTML = ok ? `${formatMoney(plan.cost)}<small>+${plan.count} level${plan.count === 1 ? '' : 's'}</small>` : `${formatMoney(plan.unit)}<small>next level</small>`;
      els.btn.setAttribute('aria-label', ok ? `Buy ${plan.count} ${CONFIG.upgrades[id].name} level${plan.count === 1 ? '' : 's'} for ${formatMoney(plan.cost)}` : `${CONFIG.upgrades[id].name}: next level costs ${formatMoney(plan.unit)}`);
    }
  }

  // ---------- stats / settings ----------
  private statRows(st: Stats): string {
    const row = (k: string, v: string) => `<div class="row"><span>${k}</span><b>${v}</b></div>`;
    return row('Cash earned', formatMoney(st.cashEarned)) + row('Pad hits', formatNumber(st.hits)) + row('Critical hits', formatNumber(st.crits)) + row('Double Hits', formatNumber(st.doubleHits)) +
      row('Biggest hit', formatMoney(st.biggestHit)) + row('Balls purchased', formatNumber(st.ballsBought)) + row('Pads purchased', formatNumber(st.padsBought)) +
      row('Pad upgrades', formatNumber(st.padUpgrades)) + row('Upgrades bought', formatNumber(st.upgradesBought)) + row('Merges', formatNumber(st.merges)) +
      row('Highest tier', tierDef(st.highestTier).name) + row('Time played', formatDuration(st.playSeconds)) + this.v040Rows(st);
  }

  /** v0.4.0 statistics, shown only once they are non-zero so the screen stays short for players without the new upgrades */
  private v040Rows(st: Stats): string {
    const row = (k: string, v: string) => `<div class="row"><span>${k}</span><b>${v}</b></div>`;
    let h = '';
    if (st.autoMerges > 0) h += row('Automatic merges', formatNumber(st.autoMerges)) + row('Auto Merge spending', formatMoney(st.autoMergeSpend));
    const acts = st.overdriveActivations + st.gravitySurgeActivations + st.criticalFrenzyActivations + st.mergeMadnessActivations;
    if (acts > 0) {
      h += row('Ability activations (⚡ / ⤓ / ✦ / ⊛)', `${formatNumber(st.overdriveActivations)} / ${formatNumber(st.gravitySurgeActivations)} / ${formatNumber(st.criticalFrenzyActivations)} / ${formatNumber(st.mergeMadnessActivations)}`)
        + row('Ability active time', formatDuration(st.abilityActiveSeconds));
      if (st.overdriveEarned > 0) h += row('Earned during Overdrive', formatMoney(st.overdriveEarned)) + row('… of which Overdrive bonus', formatMoney(st.overdriveBonus));
      if (st.frenzyCrits > 0) h += row('Critical hits during Frenzy', formatNumber(st.frenzyCrits));
      if (st.madnessMerges > 0) h += row('Merges during Merge Madness', formatNumber(st.madnessMerges)) + row('Saved by Merge Madness', formatMoney(st.madnessSaved));
    }
    return h;
  }

  private refreshStats() {
    const s = this.game.state;
    const m = s.meta;
    // one consistent snapshot of related stats: copy once, and never show lifetime below the current run
    const run: Stats = { ...s.run };
    const life: Stats = { ...s.lifetime };
    for (const k of Object.keys(life) as (keyof Stats)[]) life[k] = Math.max(life[k], run[k]);
    const row = (k: string, v: string) => `<div class="row"><span>${k}</span><b>${v}</b></div>`;
    const prestigeRows = row('Total Rebirths', String(m.prestiges)) + row('Unspent Cores', formatNumber(m.cores)) + row('Lifetime Cores earned', formatNumber(m.lifetimeCoresEarned))
      + row('Lifetime Cores spent', formatNumber(m.lifetimeCoresSpent)) + row('Passive bonus from available Cores', `+${formatNumber((coreIncomeMultiplier(m) - 1) * 100)}% (×${formatNumber(coreIncomeMultiplier(m))})`)
      + row('Skill ranks purchased', String(totalRanksPurchased(m))) + row('Fastest Rebirth', m.fastestPrestigeSeconds ? formatDuration(m.fastestPrestigeSeconds) : '—')
      + row('Best single-run earnings', formatMoney(Math.max(m.bestRunEarnings, run.cashEarned))) + row('Highest Core reward', formatNumber(m.highestCoreReward))
      + row('Current run duration', formatDuration(run.playSeconds)) + row('Lifetime cash earned', formatMoney(life.cashEarned))
      + row('Rebirth requirement (this run)', formatMoney(m.currentThreshold));
    const hist = m.history.slice(-5).reverse().map((h) => `<div class="row"><span>#${h.n} · ${formatDuration(h.durationSeconds)} · req ${formatMoney(h.threshold)} · ${tierDef(h.highestTier).name}, ${h.peakBalls} balls${this.dropNote(h)}</span><b>${formatMoney(h.runEarnings)} → ${formatNumber(h.cores)}</b></div>`).join('');
    $('stats-body').innerHTML = `<div class="grp">Rebirth &amp; Cores</div>${prestigeRows}${this.coreDropRows(m.coreDrop)}${hist ? `<div class="grp">Recent Rebirths</div>${hist}` : ''}<div class="grp">Current run</div>${this.statRows(run)}<div class="row"><span>Next merge cost</span><b>${Number.isFinite(nextMergeCost(s)) ? formatMoney(nextMergeCost(s)) : '—'}</b></div>${this.mergeTierRows()}<div class="grp">Lifetime</div>${this.statRows(life)}
      ${this.chamberStatsHtml()}<div class="grp">Income</div>
      <div class="row"><span>Cash / second (10s avg)</span><b>${formatMoney(this.game.rate.perSecond)}</b></div>
      <div class="row"><span>Saved offline rate</span><b>${formatMoney(representativeRate(s.rate))}/s</b></div>
      <div class="row"><span>Offline cap / efficiency</span><b>${CONFIG.offline.maxHours}h / ${Math.round(CONFIG.offline.efficiency * 100)}%</b></div>
      <div class="row"><span>Ball purchases this run</span><b>${s.ballsPurchased}</b></div>`;
  }

  /** Core Drop part of a history row (older Rebirths have none) */
  private dropNote(h: PrestigeRecord): string {
    if (!h.dropMode || h.baseCores === undefined) return '';
    const how = h.dropMode === 'skipped' ? 'skipped' : h.dropMode === 'fallback' ? 'fallback' : 'Core Drop';
    return ` · base ${formatNumber(h.baseCores)} + ${formatNumber(h.bonusCores ?? 0)} (${how} +${Math.round((h.dropBonus ?? 0) * 100)}%)`;
  }

  private coreDropRows(c: CoreDropStats): string {
    const row = (k: string, v: string) => `<div class="row"><span>${k}</span><b>${v}</b></div>`;
    if (c.drops + c.skips + c.fallbacks === 0) return '';
    const avg = c.drops > 0 ? `${(c.sumLandingPct / c.drops).toFixed(2)}% / ${(c.sumEffectivePct / c.drops).toFixed(2)}%` : '—';
    return `<div class="grp">Core Drop</div>`
      + row('Drops played / skipped', `${formatNumber(c.drops)} / ${formatNumber(c.skips)}`)
      + row('Landings 2% · 4% · 7% · 10%', c.landings.map((n) => formatNumber(n)).join(' · '))
      + row('Avg landing / actual bonus', avg)
      + row('Bonus Cores earned (incl. skips)', `${formatNumber(c.bonusCores)}${c.skipBonusCores > 0 ? ` (${formatNumber(c.skipBonusCores)} from skips)` : ''}`)
      + row('Highest single bonus', `${formatNumber(c.highestBonus)} Cores`)
      + (c.fallbacks > 0 ? row('Unfinished drops (minimum bonus)', formatNumber(c.fallbacks)) : '');
  }

  private collectionKey = '';
  private refreshCollection() {
    const s = this.game.state;
    const disc = s.meta.discovered;
    const key = disc.join(',');
    $('col-count').textContent = `${disc.length}/${CONFIG.tiers.maxTier}`;
    if (key === this.collectionKey && $('collection-body').childElementCount) return;
    this.collectionKey = key;
    const body = $('collection-body');
    body.innerHTML = `<div class="col-grid" id="col-grid"></div><div class="card col" id="col-detail"><div class="ds">Tap a ball to see its details. Balls are discovered the first time you own one, by merging or through Starting Tier. Discoveries are permanent and survive Rebirth.</div></div>`;
    const grid = body.querySelector('#col-grid')!;
    const show = (t: number) => {
      const d = tierDef(t), found = disc.includes(t);
      body.querySelector('#col-detail')!.innerHTML = found
        ? `<div class="nm">Tier ${t} — ${d.name}</div><div class="ds">Base value ${formatMoney(tierValue(t))} per qualifying hit (${CONFIG.tiers.valueRatio}× the tier below). ${t === CONFIG.tiers.maxTier ? 'The highest tier: it cannot be merged further.' : 'Merge two of these for a ' + tierDef(t + 1).name + ' ball.'}</div>`
        : `<div class="nm">Tier ${t} — undiscovered</div><div class="ds">Merge your way up (or buy Starting Tier ranks) to obtain this ball.</div>`;
    };
    for (let t = 1; t <= CONFIG.tiers.maxTier; t++) {
      const found = disc.includes(t);
      const b = document.createElement('button');
      b.className = 'col-cell' + (found ? '' : ' unk');
      b.setAttribute('aria-label', found ? `Tier ${t} ${tierDef(t).name}` : `Tier ${t} undiscovered`);
      b.appendChild(drawBallSprite(t, 2.2, !found));
      const lab = document.createElement('span'); lab.className = 't'; lab.textContent = found ? `T${t}` : '?';
      b.appendChild(lab);
      b.addEventListener('click', () => show(t));
      grid.appendChild(b);
    }
  }

  private chamberStatsHtml(): string {
    const s = this.game.state;
    const row = (k: string, v: string) => `<div class="row"><span>${k}</span><b>${v}</b></div>`;
    return CHAMBERS.filter((c) => s.meta.chamberStats[c.id] || c.id === s.chamber).map((c) => {
      const st = liveChamberStats(s, c.id);
      return `<div class="grp">${c.name}${c.id === s.chamber ? ' (current)' : ''}</div>`
        + row('Runs started / completed', `${st.runsStarted} / ${st.runsCompleted}`) + row('Active play time', formatDuration(st.playSeconds))
        + row('Cash earned', formatMoney(st.cashEarned)) + row('Pad hits', formatNumber(st.hits)) + row('Highest ball tier', `${tierDef(st.highestTier).name} (T${st.highestTier})`)
        + row('Most balls at once', String(st.peakBalls)) + row('Fastest Rebirth', st.fastestSeconds ? formatDuration(st.fastestSeconds) : '—') + row('Highest Core reward', formatNumber(st.highestCoreReward));
    }).join('');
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
      <p class="note" style="text-align:left">Infinite Bounce v${CONFIG.appVersion} · No ads, no purchases, no account. Saves live in this browser only — export to back up.</p>`;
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
        this.checkNotice();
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

  // ---------- skill tree / rebirth / more ----------
  private refreshTree() {
    const m = this.game.state.meta;
    $('tree-cores').textContent = formatNumber(m.cores);
    $('tree-lock').classList.toggle('hidden', treeUnlocked(m));
    this.tree.update();
    if (this.sheetKind === 'node' && this.tree.selected) this.renderNode(this.tree.selected, false);
  }

  private openNode(id: string) {
    this.sheetKind = 'node';
    this.renderNode(id, true);
  }

  private renderNode(id: string, fresh: boolean) {
    const d = SkillTreeView.details(this.game, id);
    const n = d.node, m = this.game.state.meta;
    const color = BRANCH_INFO[n.branch].color;
    const unlocked = treeUnlocked(m);
    const tag = n.reserved ? '<span class="tag">RESERVED</span>' : n.timing === 'nextRun' ? '<span class="tag next">NEXT RUN</span>' : n.id === 'rebirth' || n.hub ? '' : '<span class="tag">INSTANT</span>';
    let body: string;
    if (n.id === 'rebirth') {
      body = `<p class="ds">${n.desc}</p>`;
    } else if (n.hub) {
      body = `<p class="ds">${n.desc}</p><p class="ds">${BRANCH_INFO[n.branch].blurb} Abilities are activated from the Machine screen. They never boost offline earnings and are never activated automatically.</p>`;
    } else if (n.reserved) {
      body = `<p class="ds">${n.desc} This slot is reserved and can't be purchased yet.</p>`;
    } else {
      const reqs = n.prereqs.map((p) => ({ name: SKILL_NAME(p), ok: unlocked && SKILL_RANK(m, p) >= n.prereqRanks }));
      let remaining = 0; for (let r = d.rank; r < n.maxRank; r++) remaining += rankCost(n, r);
      const nextTxt = n.timing === 'nextRun' ? 'Applies when you start your next run after a Rebirth — not to the current machine.' : n.ability ? 'Applies to your next activation. An effect that is already running keeps the strength and duration it was activated with.' : 'Applies immediately.';
      body = `<p class="ds">${n.desc}</p>
        <div class="kv"><span>Rank</span><span>${d.rank} / ${n.maxRank}</span>
        <span>Current effect</span><span>${d.current}</span>
        <span>After next rank</span><span>${d.next}</span>
        <span>Next rank price</span><span>${d.atMax ? '—' : formatNumber(d.cost) + ' Core' + (d.cost === 1 ? '' : 's')}</span>
        <span>Remaining to max</span><span>${d.atMax ? '—' : formatNumber(remaining) + ' Cores'}</span>
        <span>Requires</span><span>${reqs.map((r) => `<span style="color:${r.ok ? 'var(--good)' : 'var(--bad)'}">${r.name} ${r.ok ? '✓' : '✗'}</span>`).join(', ')}</span>
        ${this.nodeExtraRows(n.id, d.rank)}
        <span>Your Cores</span><span>${formatNumber(m.cores)}</span></div>
        <div class="ds">${nextTxt}</div>
        <button class="buy" id="node-buy" style="width:100%;margin-top:8px" ${d.status === 'available' && unlocked ? '' : 'disabled'}>${d.atMax ? 'MAXED' : !unlocked ? 'Unlocks after first Rebirth' : d.status === 'locked' ? 'Locked' : d.status === 'unaffordable' ? `Need ${formatNumber(d.cost)} Core${d.cost === 1 ? '' : 's'}` : `Buy rank ${d.rank + 1}<small>${formatNumber(d.cost)} Core${d.cost === 1 ? '' : 's'}</small>`}</button>
        ${n.id === 'idle_automerge' && d.rank > 0 ? '<button class="btn" id="node-config" style="width:100%;margin-top:6px">Auto Merge settings…</button>' : ''}
        <p class="warn">Permanent: purchases cannot be refunded or respecced.</p>`;
    }
    const html = `<h3><span style="color:${color}">${n.icon}</span> ${n.name} ${tag}</h3>${body}`;
    if (fresh || $('sheet-body').dataset.node !== id) { this.openSheet(html + '', true); $('sheet-body').dataset.node = id; }
    else $('sheet-body').innerHTML = html;
    $('node-config')?.addEventListener('click', () => { this.show('machine'); this.openAutoMerge(); });
    $('node-buy')?.addEventListener('click', () => {
      const pv = previewPurchase(this.game.state, id);
      if (pv && pv.canBuy && pv.needsConfirm) { this.confirmCorePurchase(id, pv.rank); return; }
      const r = this.game.buySkill(id, pv?.rank);
      if (!r.ok) this.toast('Cannot buy: ' + r.reason);
      else this.toast(`${n.name} rank ${r.rank}`);
      this.refreshTree();
    });
  }

  /** v0.4.0 inspector rows for ability and Auto Merge nodes (active duration, cooldown, live state) */
  private nodeExtraRows(id: string, rank: number): string {
    const n = NODE_BY_ID[id];
    if (n.ability) {
      const def = ABILITIES[n.ability];
      const st = abilityStatus(this.game.state, n.ability, Date.now());
      const live = st.phase === 'active' ? `active (${Math.ceil(st.remaining)} s left, rank ${this.game.state.abilities[n.ability].rank} snapshot)` : st.phase === 'cooldown' ? `recharging (${Math.ceil(st.remaining)} s)` : st.phase === 'ready' ? 'ready' : 'locked';
      return `<span>Active duration</span><span>${rank > 0 ? def.durations[rank - 1] + ' s' : '—'}${rank < n.maxRank ? ` → ${def.durations[rank]} s` : ''}</span>
        <span>Cooldown</span><span>${def.cooldown} s after the effect ends</span>
        <span>Now</span><span>${live}</span>`;
    }
    if (id === 'idle_automerge') {
      const iv = CONFIG.autoMerge.intervals;
      return `<span>Interval</span><span>${rank > 0 ? this.fmtIv(iv[rank - 1]) : '—'}${rank < iv.length ? ` → ${this.fmtIv(iv[rank])}` : ''}</span>`;
    }
    return '';
  }

  /** Confirmation for permanent purchases costing more than 10 % of the available Cores. Revalidated on confirm. */
  private confirmCorePurchase(id: string, expectedRank: number) {
    const pv = previewPurchase(this.game.state, id)!;
    const n = NODE_BY_ID[id];
    const x = (v: number) => `${formatNumber(v)}×`;
    const pct = (v: number) => `${formatNumber(v * 100)}%`;
    this.modal(`
      <h3>Confirm Core Purchase</h3>
      <p><b>${n.name} — Rank ${pv.nextRank}</b></p>
      <p>Cost: <b>${formatNumber(pv.cost)} Core${pv.cost === 1 ? '' : 's'}</b></p>
      <p>This purchase will consume <b>${pct(pv.fraction)}</b> of your available Cores.</p>
      <div class="kv">
        <span>Available Cores</span><span>${formatNumber(pv.available)} → ${formatNumber(pv.remaining)}</span>
        <span>Passive income bonus</span><span>+${pct(pv.multBefore - 1)} → +${pct(pv.multAfter - 1)}</span>
        <span>Passive multiplier</span><span>${x(pv.multBefore)} → ${x(pv.multAfter)} (−${pct(pv.passiveReduction)} of the passive bonus)</span>
        <span>Permanent benefit</span><span>${pv.effectNow} → ${pv.effectNext}</span>
        <span>Applies</span><span>${pv.timing === 'nextRun' ? 'after your next Rebirth' : 'immediately'}</span>
      </div>
      <p class="note" style="padding:0 0 8px;text-align:left">The passive bonus only counts Cores you keep. The upgrade's own effect is not netted into those figures. Purchases are permanent: no refunds or respec.</p>
      <div class="btns"><button class="btn" id="cp-cancel" style="flex:1">Cancel</button><button class="btn primary" id="cp-ok" style="flex:1">Confirm Purchase</button></div>`,
    (root) => {
      root.querySelector('#cp-cancel')!.addEventListener('click', () => this.closeModal());
      const ok = root.querySelector('#cp-ok') as HTMLButtonElement;
      ok.addEventListener('click', () => {
        if (ok.disabled) return;
        ok.disabled = true; // repeated taps cannot buy twice (also bound to the displayed rank)
        this.closeModal();
        const r = this.game.buySkill(id, expectedRank);
        this.toast(r.ok ? `${n.name} rank ${r.rank}` : r.reason === 'stale' ? 'Purchase no longer applies (already bought)' : 'Cannot buy: ' + r.reason);
        this.refreshTree();
      });
    });
  }

  private openMore() {
    this.sheetKind = 'more';
    this.openSheet(`<h3>More</h3>
      <button class="menu-item" data-go="stats"><i>≣</i>Statistics</button>
      <button class="menu-item" data-go="collection"><i>◉</i>Ball Collection</button>
      <button class="menu-item" data-go="settings"><i>✿</i>Settings</button>
      <div class="btns"><button class="btn" id="sheet-close" style="flex:1">Close</button></div>`);
    $('sheet-body').querySelectorAll<HTMLButtonElement>('[data-go]').forEach((b) => b.addEventListener('click', () => this.show(b.dataset.go as Screen)));
    $('sheet-body').querySelector('#sheet-close')!.addEventListener('click', () => this.closeSheet());
  }

  /** open Core Drop for a pending Rebirth (just confirmed, or restored after reload / import / another tab) */
  showCoreDrop(tx: PendingRebirth) {
    this.closeSheet();
    if (!$('modal').classList.contains('hidden')) $('modal').classList.add('hidden');
    this.coreDropView.show(tx);
    this.refresh();
  }

  /** the Rebirth was settled from Core Drop's Continue button: the next machine is running */
  private afterCoreDrop(r: PrestigeResult) {
    this.tree.select(null);
    this.show('machine');
    this.toast(`Rebirth #${r.prestigeNumber} complete: +${formatNumber(r.cores)} Cores`);
    if (r.prestigeNumber === 1) {
      this.modal(`<h3>Skill Tree unlocked</h3><p>Spend your Cores on permanent upgrades. Unspent Cores keep adding +1% income each.</p>
        <div class="btns"><button class="btn primary" id="rb-sum-tree" style="flex:1">Open Skill Tree</button><button class="btn" id="rb-sum-ok" style="flex:1">Play</button></div>`, (root) => {
        root.querySelector('#rb-sum-ok')!.addEventListener('click', () => this.closeModal());
        root.querySelector('#rb-sum-tree')!.addEventListener('click', () => { this.closeModal(); this.show('tree'); });
      });
    }
    this.refresh();
  }

  showRebirth(r: PrestigeResult) {
    this.closeSheet();
    this.tree.select(null);
    this.modal(this.rebirthView.summaryHtml(r), (root) => {
      root.querySelector('#rb-sum-ok')!.addEventListener('click', () => { this.closeModal(); this.show('machine'); });
      root.querySelector('#rb-sum-tree')!.addEventListener('click', () => { this.closeModal(); this.show('tree'); });
    });
    this.show('machine');
    this.refresh();
  }

  // ---------- periodic refresh ----------
  /** cheap HUD update; call ~5 times per second */
  tick() {
    const g = this.game, s = g.state;
    $('hud-cash').textContent = formatMoney(s.cash);
    $('hud-rate').textContent = formatMoney(g.rate.perSecond) + '/s';
    $('hud-balls').textContent = `${s.balls.length}/${ballCapacity(s)}`;
    $('hud-pads').textContent = `${s.padLevels.length}/${padCapacity(s)}`;
    $('chamber-name').textContent = getChamber(s.chamber).name;
    $('hud-tier').textContent = tierDef(s.run.highestTier).name;
    $('hud-tier').style.color = tierDef(s.run.highestTier).color;
    $('hud-run').textContent = formatMoney(s.run.cashEarned);
    const fps = $('fps');
    fps.classList.toggle('hidden', !s.settings.showFps || this.screen !== 'machine');
    if (s.settings.showFps) fps.textContent = `${g.fps.toFixed(0)} fps · ${g.world.balls.size} balls · ${g.world.stepsLastFrame} steps · ${g.world.totalRecycles} recycled`;

    if (this.screen === 'machine') this.refreshActions();
    else if (this.screen === 'upgrades') this.refreshUpgrades();
    else if (this.screen === 'tree') this.refreshTree();
    else if (this.screen === 'rebirth') this.rebirthView.refresh();
    else if (this.screen === 'stats') { const now = performance.now(); if (now - this.lastSlow > 800 || !this.statsBuilt) { this.lastSlow = now; this.statsBuilt = true; this.refreshStats(); } }
    $('rebirth-badge').classList.toggle('hidden', !prestigeEligible(s) || !!s.pendingRebirth);
    // the transaction was settled elsewhere (another tab, an import): close a stale Core Drop overlay
    if (this.coreDropView.open && !s.pendingRebirth) this.coreDropView.hide();
    if (this.sheetKind === 'pad') this.refreshPadSheetButtons();
  }

  private refreshPadSheetButtons() {
    const s = this.game.state;
    const up = document.getElementById('p-up') as HTMLButtonElement | null;
    if (up) up.disabled = s.cash < pricePadUpgrade(s, s.padLevels[this.sheetSlot] ?? 1);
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
    const q = s.settings.bulk;
    document.querySelectorAll<HTMLButtonElement>('.bulk-seg button').forEach((b) => b.classList.toggle('on', (b.dataset.q === 'max' ? 'max' : Number(b.dataset.q)) === q));
    const full = s.balls.length >= ballCapacity(s);
    const act = (id: string, kind: BulkKind, one: string, many: (n: number) => string, maxed: string | null) => {
      const plan = this.game.planPurchase(kind);
      this.shownPlans[kind] = plan;
      const t = $(id).querySelector('.act-t') as HTMLElement;
      if (maxed !== null) { t.textContent = one; this.setAct(id, maxed, false, true); $(id).setAttribute('aria-label', `${one}: ${maxed}`); return; }
      const ok = plan.count > 0;
      t.textContent = ok && plan.count > 1 ? many(plan.count) : one;
      this.setAct(id, formatMoney(ok ? plan.cost : plan.unit), ok, true);
      $(id).setAttribute('aria-label', ok ? `${plan.count > 1 ? many(plan.count) : one} for ${formatMoney(plan.cost)}` : `${one}: next costs ${formatMoney(plan.unit)}`);
    };
    act('btn-ball', 'ball', 'Add Ball', (n) => `Add ${n} Balls`, full ? 'FULL' : null);
    act('btn-pad', 'pad', 'Add Pad', (n) => `Add ${n} Pads`, padsFull(s) ? 'ALL' : null);
    act('btn-uppad', 'padUp', 'Upgrade Pad', (n) => `Upgrade ×${n}`, null);
    this.refreshMerge();
    this.refreshAbilities();
    this.refreshAutoPill();
  }

  // ---------- v0.4.0 abilities ----------
  private tapAbility(id: AbilityId) {
    const st = abilityStatus(this.game.state, id, Date.now());
    if (st.phase === 'locked') { this.show('tree'); requestAnimationFrame(() => { this.tree.select(ABILITIES[id].node); this.openNode(ABILITIES[id].node); }); return; }
    if (st.phase !== 'ready') { this.toast(st.phase === 'active' ? `${ABILITIES[id].name} is already active` : `${ABILITIES[id].name} recharging: ${this.clock(st.remaining)}`); return; }
    const r = this.game.activateAbility(id);
    if (r.ok) this.toast(`${ABILITIES[id].name}: ${describeAbilityRank(id, st.rank)}`);
    this.refreshAbilities();
  }

  private clock(sec: number): string {
    const t = Math.max(0, Math.ceil(sec));
    return t >= 60 ? `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` : `${t}s`;
  }

  private refreshAbilities() {
    const s = this.game.state, now = Date.now();
    let od = 0;
    document.querySelectorAll<HTMLButtonElement>('#abil-row .abil').forEach((b) => {
      const id = b.dataset.ab as AbilityId, d = ABILITIES[id];
      const st = abilityStatus(s, id, now);
      const phase = this.game.rebirthPending && st.phase === 'ready' ? 'cooldown' : st.phase;
      b.style.setProperty('--c', d.color);
      b.className = `abil ${phase}`;
      const t = b.querySelector('.abil-t') as HTMLElement;
      const label = phase === 'locked' ? '' : phase === 'ready' ? 'GO' : this.clock(st.remaining);
      if (t.textContent !== label) t.textContent = label;
      const stateTxt = phase === 'locked' ? 'locked, opens the skill tree' : phase === 'ready' ? `ready: ${describeAbilityRank(id, st.rank)}` : phase === 'active' ? `active, ${Math.ceil(st.remaining)} seconds left` : `recharging, ${Math.ceil(st.remaining)} seconds left`;
      b.setAttribute('aria-label', `${d.name}: ${stateTxt}`);
      b.title = `${d.name} — ${stateTxt}`;
      let fill = b.querySelector('.abil-fill') as HTMLElement | null;
      if (phase === 'active' && st.duration > 0) {
        if (!fill) { fill = document.createElement('span'); fill.className = 'abil-fill'; b.appendChild(fill); }
        fill.style.width = `${Math.max(0, Math.min(100, (st.remaining / st.duration) * 100))}%`;
      } else fill?.remove();
      if (id === 'overdrive' && phase === 'active') od = st.value;
    });
    const badge = $('od-badge');
    badge.classList.toggle('hidden', od <= 1);
    if (od > 1) badge.textContent = `⚡ ×${od} income`;
  }

  // ---------- v0.4.0 Auto Merge ----------
  private static WAIT_TEXT: Record<AutoMergeWait | 'next', string> = {
    locked: 'Locked', disabled: 'Disabled', 'min-balls': 'Minimum ball count reached', 'no-pairs': 'No matching pairs',
    'max-tier': 'Maximum tier restriction', cash: 'Insufficient cash', reserve: 'Cash reserve restriction', next: 'Waiting for next interval',
  };

  private refreshAutoPill() {
    const s = this.game.state, pill = $('auto-pill');
    const r = autoMergeRank(s);
    pill.classList.toggle('hidden', r <= 0);
    if (r <= 0) return;
    const set = s.automation.autoMerge;
    const p = planAutoMerge(s, Date.now());
    const reason = p.kind === 'ready' ? 'next' : p.reason;
    const txt = !set.enabled ? 'AUTO OFF' : reason === 'next' ? `AUTO ${this.fmtIv(autoMergeInterval(s))}` : `AUTO · ${UI.WAIT_SHORT[reason]}`;
    if (pill.textContent !== txt) pill.textContent = txt;
    pill.className = `auto-pill${set.enabled ? (reason === 'next' ? ' on' : ' wait') : ''}`;
    pill.setAttribute('aria-label', `Auto Merge ${set.enabled ? 'on' : 'off'}: ${UI.WAIT_TEXT[reason]}. Open settings.`);
    if (this.sheetKind === 'auto') this.refreshAutoStatus();
  }
  private static WAIT_SHORT: Record<AutoMergeWait | 'next', string> = {
    locked: 'locked', disabled: 'off', 'min-balls': 'min balls', 'no-pairs': 'no pairs', 'max-tier': 'max tier', cash: 'need cash', reserve: 'reserve', next: '',
  };
  private fmtIv(sec: number): string { return `${sec < 1 ? sec.toFixed(sec < 0.25 ? 1 : 2).replace(/0+$/, '') : sec}s`; }

  private openAutoMerge() {
    const s = this.game.state;
    if (autoMergeRank(s) <= 0) { this.show('tree'); requestAnimationFrame(() => { this.tree.select('idle_automerge'); this.openNode('idle_automerge'); }); return; }
    this.sheetKind = 'auto';
    const set = s.automation.autoMerge, cap = ballCapacity(s);
    const tiers = ['<option value="0">Unlimited</option>'];
    for (let t = 2; t <= CONFIG.tiers.maxTier; t++) tiers.push(`<option value="${t}" ${set.maxTier === t ? 'selected' : ''}>T${t} ${tierDef(t).name}</option>`);
    this.openSheet(`<h3><span style="color:#c277ff">⇉</span> Auto Merge</h3>
      <div class="am-status" id="am-status"></div>
      <label class="toggle"><span>Auto Merge enabled</span><input type="checkbox" id="am-on" ${set.enabled ? 'checked' : ''}></label>
      <div class="am-row"><label for="am-min">Minimum ball count<br><span class="hint">Never merges below this (1–${cap})</span></label><input type="number" id="am-min" min="1" max="${cap}" step="1" value="${Math.min(cap, set.minBalls)}" inputmode="numeric"></div>
      <div class="am-row"><label for="am-tier">Maximum resulting tier<br><span class="hint">Higher merges stay manual</span></label><select id="am-tier">${tiers.join('')}</select></div>
      <div class="am-row"><label for="am-res">Minimum cash reserve<br><span class="hint">e.g. 750K, 5M, 2.5B, 1e12</span></label><input type="text" id="am-res" value="${set.reserve > 0 ? formatNumber(set.reserve) : '0'}" autocomplete="off" spellcheck="false"></div>
      <div class="am-row"><span class="hint" id="am-res-preview"></span><button class="btn small" id="am-res-apply">Apply reserve</button></div>
      <div class="am-err" id="am-err"></div>
      <p class="note" style="text-align:left;padding:4px 0">Manual merges and purchases ignore these restrictions. Auto Merge runs only while the machine is running: never offline, and missed intervals are not replayed.</p>
      <div class="btns"><button class="btn" id="sheet-close" style="flex:1">Close</button></div>`);
    const root = $('sheet-body');
    const on = root.querySelector('#am-on') as HTMLInputElement, min = root.querySelector('#am-min') as HTMLInputElement;
    const tier = root.querySelector('#am-tier') as HTMLSelectElement, res = root.querySelector('#am-res') as HTMLInputElement;
    const err = root.querySelector('#am-err') as HTMLElement, prev = root.querySelector('#am-res-preview') as HTMLElement;
    on.addEventListener('change', () => { this.game.setAutoMerge({ enabled: on.checked }); this.refreshAutoStatus(); });
    min.addEventListener('change', () => {
      const v = Math.floor(Number(min.value));
      if (!Number.isFinite(v) || v < 1 || v > ballCapacity(this.game.state)) { err.textContent = `Minimum ball count must be a whole number from 1 to ${ballCapacity(this.game.state)}.`; min.value = String(this.game.state.automation.autoMerge.minBalls); return; }
      err.textContent = ''; min.value = String(v); this.game.setAutoMerge({ minBalls: v }); this.refreshAutoStatus();
    });
    tier.addEventListener('change', () => { this.game.setAutoMerge({ maxTier: Number(tier.value) || 0 }); this.refreshAutoStatus(); });
    const preview = () => {
      const v = parseAmount(res.value);
      prev.textContent = v === null ? 'Invalid amount' : `Keeps ${formatMoney(v)} untouched`;
      prev.style.color = v === null ? 'var(--bad)' : '';
      (root.querySelector('#am-res-apply') as HTMLButtonElement).disabled = v === null || v === this.game.state.automation.autoMerge.reserve;
      return v;
    };
    res.addEventListener('input', preview);
    root.querySelector('#am-res-apply')!.addEventListener('click', () => {
      const v = preview();
      if (v === null) { err.textContent = 'Enter a non-negative amount such as 750K, 5M, 2.5B or 1e12.'; return; }
      err.textContent = ''; this.game.setAutoMerge({ reserve: v }); this.toast(`Auto Merge reserve: ${formatMoney(v)}`); preview(); this.refreshAutoStatus();
    });
    preview();
    root.querySelector('#sheet-close')!.addEventListener('click', () => this.closeSheet());
    this.refreshAutoStatus();
  }

  private refreshAutoStatus() {
    const el = document.getElementById('am-status');
    if (!el) return;
    const s = this.game.state, set = s.automation.autoMerge;
    const p = planAutoMerge(s, Date.now());
    const reason = p.kind === 'ready' ? 'next' : p.reason;
    const spendable = Math.max(0, s.cash - set.reserve);
    const html = `<b>${set.enabled ? 'ACTIVE' : 'OFF'}</b> · rank ${autoMergeRank(s)} · one merge every ${this.fmtIv(autoMergeInterval(s))}<br>Status: ${UI.WAIT_TEXT[reason]}${p.kind === 'ready' ? ` (next: T${p.tier}→T${p.tier + 1} for ${formatMoney(p.cost)})` : p.cost !== undefined ? ` (cheapest allowed: T${p.tier}→T${p.tier! + 1} for ${formatMoney(p.cost)})` : ''}<br>May spend: ${formatMoney(spendable)} of ${formatMoney(s.cash)} · Auto merges this run: ${formatNumber(s.run.autoMerges)}`;
    if (el.innerHTML !== html) el.innerHTML = html;
  }

  /** current-run merge count and next price for every tier merged or mergeable this run (explains why prices differ by tier) */
  private mergeTierRows(): string {
    const s = this.game.state;
    const tiers = new Set<number>();
    s.tierMergeCounts.forEach((n, i) => { if (n > 0) tiers.add(i + 1); });
    for (const p of mergeablePairs(s)) tiers.add(p.tier);
    return [...tiers].sort((a, b) => a - b).map((t) => `<div class="row"><span>${tierDef(t).name} merges · next price</span><b>${formatNumber(tierMergeCount(s, t))} · ${formatMoney(priceMerge(s, t))}</b></div>`).join('');
  }

  /** one-time, dismissible first-merge hint (shown only when a pair exists AND a merge is affordable) */
  private maybeMergeTip(ready: boolean) {
    const f = this.game.state.flags;
    const tip = $('tip');
    if (f.mergeTutorialSeen || !ready) { if (f.mergeTutorialSeen) tip.classList.add('hidden'); return; }
    if (!tip.classList.contains('hidden')) return;
    $('tip-text').textContent = 'Merge two matching balls into a more valuable ball. Higher-tier balls earn more cash with every pad hit. Each tier has its own merge price, so Standard merges stay cheap.';
    tip.classList.remove('hidden');
    $('tip-ok').onclick = () => { f.mergeTutorialSeen = true; tip.classList.add('hidden'); this.game.persist(); };
  }

  /** the plan the Merge button currently shows; a tap performs exactly this merge (revalidated) and nothing else */
  private shownMerge: MergePlan | null = null;
  private mergePairKey = '';

  private refreshMerge() {
    const s = this.game.state;
    const now = Date.now();
    const plan = planMerge(s, now);
    this.shownMerge = plan;
    const b = $<HTMLButtonElement>('btn-merge');
    b.disabled = plan.kind !== 'ready';
    const title = b.querySelector('.act-t') as HTMLElement;
    title.textContent = 'Merge';
    const pair = $('btn-merge-pair');
    if (plan.kind === 'none') {
      this.setAct('btn-merge', 'need 2 alike', false, false);
      if (this.mergePairKey !== '') { pair.innerHTML = ''; this.mergePairKey = ''; }
      b.style.removeProperty('--tier'); b.title = 'Two balls of the same tier are required';
      b.setAttribute('aria-label', 'Merge: two balls of the same tier are required');
      return;
    }
    this.maybeMergeTip(plan.kind === 'ready');
    const from = tierDef(plan.tier), to = tierDef(plan.tier + 1);
    // compact pair indicator: two source balls → result ball (tier numbers keep it readable without the full names)
    const key = `${plan.tier}`;
    if (this.mergePairKey !== key) {
      this.mergePairKey = key;
      const dot = (c: string, g: string) => `<i style="background:${c};box-shadow:0 0 4px ${g}"></i>`;
      pair.innerHTML = `${dot(from.color, from.glow)}${dot(from.color, from.glow)}<b>›</b>${dot(to.color, to.glow)}<em>T${plan.tier}→${plan.tier + 1}</em>`;
    }
    const n = tierMergeCount(s, plan.tier);
    const why = plan.kind === 'ready'
      ? 'the highest-tier pair you can afford'
      : 'no pair is affordable yet; this is the cheapest pair';
    b.title = `${from.name} + ${from.name} → ${to.name} (${why}). Each ball tier has its own merge price: ${from.name} merges this run: ${n}; each one raises only the next ${from.name} price ×${mergeCountGrowth(plan.tier)}.`;
    b.setAttribute('aria-label', `Merge ${from.name} + ${from.name} into ${to.name} for ${formatMoney(plan.cost)}`);
    b.style.setProperty('--tier', to.glow);
    this.setAct('btn-merge', formatMoney(plan.cost), plan.kind === 'ready', true);
    // Merge Madness: show the undiscounted price struck through next to the discounted one (compact: the sub-label only)
    const full = mergePriceWith(s, plan.tier, 0);
    if (full > plan.cost) {
      $('btn-merge-s').innerHTML = `<span class="price-was">${formatMoney(full)}</span>${formatMoney(plan.cost)}`;
      b.setAttribute('aria-label', `Merge ${from.name} + ${from.name} into ${to.name} for ${formatMoney(plan.cost)}, Merge Madness discount from ${formatMoney(full)}`);
    }
  }

  /** full refresh after state changes */
  refresh() {
    if (this.screen === 'settings' && !this.settingsBuilt) { this.settingsBuilt = true; this.buildSettings(); }
    if (this.screen === 'settings') { /* static */ }
    if (this.screen === 'stats') { this.statsBuilt = true; this.refreshStats(); }
    if (this.screen === 'rebirth') this.rebirthView.refresh();
    if (this.screen === 'tree') this.refreshTree();
    if (this.screen === 'collection') this.refreshCollection();
    this.tick();
  }
}
