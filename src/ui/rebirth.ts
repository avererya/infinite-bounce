import { prestigeThresholdFor, tierDef } from '../core/config';
import { formatDuration, formatMoney, formatNumber } from '../core/format';
import { currentThreshold, nextCoreProgress, prestigeEligible, prestigeReward, startingLoadout, type PrestigeResult } from '../core/prestige';
import { coreIncomeMultiplier, treeUnlocked } from '../core/skills';
import type { Game } from '../game';
import { CHAMBERS, getChamber } from '../physics/chambers';
import { chamberUnlocked, newlyUnlockedByNextRebirth } from '../core/chamberlogic';
import { chamberPreviewSvg } from './chamberview';
import { coreDropRange } from '../core/rebirthtx';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const pct = (m: number) => `+${formatNumber((m - 1) * 100)}%`;

/** The Rebirth (prestige) screen. Skeleton is built once; numbers are updated in place so taps are never lost. */
export class RebirthView {
  private built = false;
  /** chamber chosen for the NEXT run (applied only when the Rebirth is confirmed) */
  private selected = '';
  private chKey = '';
  constructor(private game: Game, private openTree: () => void, private confirm: (html: string, bind: (root: HTMLElement) => void) => void, private closeModal: () => void, private resume: (tx: NonNullable<Game['state']['pendingRebirth']>) => void) {}

  private build() {
    const body = $('rebirth-body');
    body.innerHTML = `
      <div class="card col" id="rb-intro">
        <div class="nm">Rebirth</div>
        <div class="ds">Reset your machine to earn <b>Cores</b>, a permanent currency. Every <b>unspent</b> Core adds <b>+1% income</b> while you hold it, and Cores buy permanent skill-tree upgrades — spending Cores lowers the passive bonus, so choose what to buy. You can Rebirth any time you are eligible — there is no cooldown. Each completed Rebirth raises the next requirement slightly (2%), so keep growing your machine.</div>
      </div>

      <div class="card col" id="rb-progress-card">
        <div class="row" style="border:0;padding:0"><span>Run earnings</span><b id="rb-earned">$0</b></div>
        <div class="bar"><i id="rb-bar"></i></div>
        <div class="row" style="border:0;padding:0"><span id="rb-req-label">Required</span><b id="rb-req">$1M</b></div>
        <div class="ds" id="rb-first-preview"></div>
      </div>

      <div class="card col hidden" id="rb-pending-card">
        <div class="nm">Core Drop in progress</div>
        <div class="ds" id="rb-pending-txt">Your Rebirth is confirmed. Finish Core Drop to collect your Cores and start the next machine.</div>
        <button class="btn primary" id="rb-resume">Resume Core Drop</button>
      </div>

      <div class="card col hidden" id="rb-ready-card">
        <div class="ds" style="text-align:center">Rebirth now to receive</div>
        <div class="big" style="text-align:center" id="rb-reward">0 Cores</div>
        <div class="ds rb-drop" style="text-align:center" id="rb-drop-range"></div>
        <div class="kv" id="rb-kv"></div>
        <div class="ds">Progress to the next extra Core</div>
        <div class="bar thin"><i id="rb-next-bar"></i></div>
        <div class="ds" id="rb-next-txt"></div>
      </div>

      <button class="btn primary rb-go" id="rb-go" disabled>Rebirth</button>
      <button class="btn rb-tree" id="rb-tree">Open Skill Tree</button>

      <div class="card col" id="rb-chamber-card">
        <div class="nm">Next chamber</div>
        <div class="ds">Choose where your next run takes place. It is free, applies when you Rebirth, and cannot be changed mid-run. Chambers unlock permanently with completed Rebirths.</div>
        <div class="ch-grid" id="rb-chambers"></div>
        <div class="ch-desc" id="rb-ch-desc"></div>
      </div>

      <div class="card col" id="rb-next-run">
        <div class="nm">Your next run starts with</div>
        <div class="ds" id="rb-loadout"></div>
      </div>

      <div class="grp">What resets</div>
      <div class="ds list-ds">Cash · balls and tiers · pads and pad levels · regular cash upgrades · run statistics and income history.</div>
      <div class="grp">What stays forever</div>
      <div class="ds list-ds">Cores (spent and unspent) · skill-tree purchases · lifetime statistics · prestige history · settings.</div>
      <p class="note" id="rb-footnote"></p>`;
    $('rb-go').addEventListener('click', () => this.askConfirm());
    $('rb-resume').addEventListener('click', () => { const p = this.game.state.pendingRebirth; if (p) this.resume(p); });
    $('rb-tree').addEventListener('click', () => this.openTree());
    this.built = true;
  }

  refresh() {
    if (!this.built) this.build();
    const s = this.game.state, m = s.meta;
    const pending = s.pendingRebirth;
    $('rb-pending-card').classList.toggle('hidden', !pending);
    const eligible = prestigeEligible(s) && !pending;
    const earned = s.run.cashEarned;
    $('rb-earned').textContent = formatMoney(earned);
    const T = currentThreshold(s);
    $('rb-req').textContent = formatMoney(T);
    ($('rb-bar') as HTMLElement).style.width = `${Math.min(100, (earned / T) * 100)}%`;
    $('rb-req-label').textContent = eligible ? 'Requirement met' : 'Required to Rebirth';
    $('rb-first-preview').textContent = m.prestiges === 0
      ? `Your first Rebirth at ${formatMoney(T)} earns ${prestigeReward(s, T)} Cores. Earn more first and the reward grows with the square root of your run earnings.`
      : `Rebirth #${m.prestiges + 1} needs ${formatMoney(T)} and earns ${prestigeReward(s, T)} Cores at the threshold; more earnings mean more Cores. The next requirement after this one: ${formatMoney(prestigeThresholdFor(m.prestiges + 1))}.`;
    $('rb-ready-card').classList.toggle('hidden', !eligible);
    $('rb-progress-card').classList.toggle('hidden', false);
    const go = $<HTMLButtonElement>('rb-go');
    go.disabled = !eligible;
    const reward = prestigeReward(s);
    const range = coreDropRange(reward);
    go.textContent = pending ? 'Rebirth confirmed (Core Drop pending)' : eligible ? `Rebirth for ${formatNumber(reward)}–${formatNumber(range.max)} Cores` : 'Rebirth (not yet eligible)';
    $('rb-tree').classList.toggle('hidden', !treeUnlocked(m));
    if (eligible) {
      const cur = coreIncomeMultiplier(m);
      const afterMin = coreIncomeMultiplier({ cores: m.cores + range.min }), afterMax = coreIncomeMultiplier({ cores: m.cores + range.max });
      $('rb-reward').textContent = `${formatNumber(reward)} Core${reward === 1 ? '' : 's'}`;
      $('rb-drop-range').textContent = `Base reward · Core Drop bonus +2% to +10% · potential total ${formatNumber(range.min)}–${formatNumber(range.max)} Cores`;
      $('rb-kv').innerHTML = [
        ['Run earnings', formatMoney(earned)], ['This requirement', formatMoney(T)],
        ['Base Core reward now', formatNumber(reward)], ['Core Drop bonus', `+${formatNumber(range.minBonus)} to +${formatNumber(range.maxBonus)}`],
        ['Potential total reward', `${formatNumber(range.min)}–${formatNumber(range.max)}`], ['Next Core needs', `${formatMoney(nextCoreProgress(s).remaining)} more`],
        ['Available Cores now', formatNumber(m.cores)], ['Available after (guaranteed / max)', `${formatNumber(m.cores + range.min)} / ${formatNumber(m.cores + range.max)}`],
        ['Passive bonus now', pct(cur)], ['Passive bonus after (guaranteed / max)', `${pct(afterMin)} / ${pct(afterMax)}`],
        ['Lifetime Cores (career)', `${formatNumber(m.lifetimeCoresEarned)} → ${formatNumber(m.lifetimeCoresEarned + range.min)}–${formatNumber(m.lifetimeCoresEarned + range.max)}`],
        ['Current run duration', formatDuration(s.run.playSeconds)], ['Rebirth number', `#${m.prestiges + 1}`],
        ['Next requirement', formatMoney(prestigeThresholdFor(m.prestiges + 1))],
      ].map(([k, v]) => `<span>${k}</span><span>${v}</span>`).join('');
      const p = nextCoreProgress(s);
      ($('rb-next-bar') as HTMLElement).style.width = `${(p.fraction * 100).toFixed(1)}%`;
      $('rb-next-txt').textContent = `${formatMoney(p.remaining)} more run earnings for Core #${formatNumber(p.next)}`;
    }
    this.refreshChambers();
    $('rb-loadout').innerHTML = this.loadoutHtml();
    $('rb-footnote').textContent = m.prestiges > 0
      ? `Rebirths: ${m.prestiges} · Available Cores: ${formatNumber(m.cores)} · Passive bonus ${pct(coreIncomeMultiplier(m))}`
      : 'The skill tree unlocks after your first Rebirth.';
  }

  /** the chamber that would be used if the player Rebirthed now */
  private chosen(): string {
    const s = this.game.state;
    if (!this.selected || !chamberUnlocked(s.meta, this.selected, s.meta.prestiges + 1)) this.selected = s.chamber;
    return this.selected;
  }

  private refreshChambers() {
    const s = this.game.state, m = s.meta;
    const chosen = this.chosen();
    const key = `${m.prestiges}|${s.chamber}|${chosen}|${m.chamberAccess.join(',')}`;
    const host = $('rb-chambers');
    if (key !== this.chKey || !host.childElementCount) {
      this.chKey = key;
      const fresh = new Set(newlyUnlockedByNextRebirth(m).map((c) => c.id));
      host.innerHTML = CHAMBERS.map((c) => {
        const open = chamberUnlocked(m, c.id, m.prestiges + 1);
        const state = c.id === chosen ? 'sel' : open ? '' : 'locked';
        const sub = open ? `${c.capacity} pads${c.id === s.chamber ? ' · current' : ''}` : `Unlocks at ${c.unlock} Rebirths`;
        return `<button class="ch-card ${state}" data-ch="${c.id}" ${open ? '' : 'aria-disabled="true"'} aria-label="${c.name}, ${sub}${c.id === chosen ? ', selected' : ''}">${fresh.has(c.id) ? '<span class="ch-new">NEW</span>' : ''}${chamberPreviewSvg(c, { locked: !open, width: 48 })}<span class="ch-n">${c.name}</span><span class="ch-s">${sub}</span></button>`;
      }).join('');
      host.querySelectorAll<HTMLButtonElement>('.ch-card').forEach((b) => b.addEventListener('click', () => {
        const id = b.dataset.ch!;
        if (!chamberUnlocked(this.game.state.meta, id, this.game.state.meta.prestiges + 1)) return;
        this.selected = id; this.chKey = ''; this.refreshChambers(); $('rb-loadout').innerHTML = this.loadoutHtml();
      }));
    }
    const c = getChamber(chosen);
    $('rb-ch-desc').textContent = `${c.name}: ${c.description}`;
  }

  private loadoutHtml(): string {
    const lo = startingLoadout(this.game.state, this.chosen());
    const parts: string[] = [];
    parts.push(`${lo.ballCount} × ${tierDef(lo.ballTier).name} (tier ${lo.ballTier}) ball${lo.ballCount === 1 ? '' : 's'}`);
    parts.push(`${lo.padCount} pad${lo.padCount === 1 ? '' : 's'} at level ${lo.padLevel}`);
    if (lo.cash > 0) parts.push(`${formatMoney(lo.cash)} starting cash`);
    if (lo.freeUpgradeLevel > 0) parts.push(`+${lo.freeUpgradeLevel} free level${lo.freeUpgradeLevel === 1 ? '' : 's'} in every cash upgrade`);
    return parts.join(' · ') + (this.game.state.meta.prestiges === 0 ? '<br><span style="color:var(--dim)">Head Start nodes in the skill tree make this stronger.</span>' : '');
  }

  private askConfirm() {
    const s = this.game.state;
    if (!prestigeEligible(s) || s.pendingRebirth) return;
    const reward = prestigeReward(s);
    const range = coreDropRange(reward);
    const expected = s.meta.prestiges;
    const chamber = this.chosen();
    this.confirm(`
      <h3>Rebirth?</h3>
      <p>Base reward: <b style="color:var(--good)">${formatNumber(reward)} Core${reward === 1 ? '' : 's'}</b>, locked in when you confirm. Then play <b>Core Drop</b> for a bonus of +2% to +10% (total <b>${formatNumber(range.min)}–${formatNumber(range.max)} Cores</b>), or skip it for +2%. Your base reward is never at risk.</p>
      <p><b>Resets:</b> your cash, balls, pads, pad levels, regular cash upgrades and run statistics.<br><b>Stays:</b> all Cores, skill-tree upgrades, lifetime statistics, Rebirth history and settings.</p>
      <p style="font-size:13px">Available Cores: ${formatNumber(s.meta.cores)} → <b>${formatNumber(s.meta.cores + range.min)}–${formatNumber(s.meta.cores + range.max)}</b> (passive bonus ${pct(coreIncomeMultiplier(s.meta))} → ${pct(coreIncomeMultiplier({ cores: s.meta.cores + range.min }))}–${pct(coreIncomeMultiplier({ cores: s.meta.cores + range.max }))}) · Next Rebirth needs <b>${formatMoney(prestigeThresholdFor(s.meta.prestiges + 1))}</b> run earnings (this one: ${formatMoney(currentThreshold(s))}).</p>
      <p style="color:var(--dim);font-size:13px">Next run in <b>${getChamber(this.chosen()).name}</b>${this.chosen() === s.chamber ? '' : ' (chamber change)'}: ${this.loadoutHtml().replace(/<br>.*$/, '')}</p>
      <div class="btns"><button class="btn" id="rb-cancel" style="flex:1">Not yet</button><button class="btn primary" id="rb-confirm" style="flex:1">Rebirth now</button></div>`,
    (root) => {
      root.querySelector('#rb-cancel')!.addEventListener('click', () => this.closeModal());
      const btn = root.querySelector('#rb-confirm') as HTMLButtonElement;
      btn.addEventListener('click', () => {
        btn.disabled = true; // rapid taps can't submit twice; the game also binds to the prestige count
        this.closeModal();
        this.game.confirmRebirth(expected, chamber); // locks the base reward + chamber and opens Core Drop
      });
    });
  }

  /** brief celebration + reward summary after a successful Rebirth */
  summaryHtml(r: PrestigeResult): string {
    const lo = r.loadout;
    return `
      <div class="rebirth-burst" aria-hidden="true"><i></i><i></i><i></i></div>
      <h3 style="text-align:center">Reborn!</h3>
      <div class="big rebirth-reward" style="text-align:center">+${formatNumber(r.cores)} Core${r.cores === 1 ? '' : 's'}</div>
      <div class="kv">
        <span>Run earnings</span><span>${formatMoney(r.runEarnings)}</span>
        <span>Run time</span><span>${formatDuration(r.durationSeconds)}</span>
        <span>Permanent income bonus</span><span>${pct(r.incomeBonusBefore)} → ${pct(r.incomeBonusAfter)}</span>
        <span>Rebirth #</span><span>${r.prestigeNumber}</span>
        <span>Next requirement</span><span>${formatMoney(r.nextThreshold)}</span>
        <span>New chamber</span><span>${getChamber(r.chamber).name}</span>
        <span>New run</span><span>${lo.ballCount} × ${tierDef(lo.ballTier).name} (tier ${lo.ballTier}), ${lo.padCount} pad${lo.padCount === 1 ? '' : 's'}${lo.cash ? ', ' + formatMoney(lo.cash) : ''}</span>
      </div>
      ${r.prestigeNumber === 1 ? '<p class="note" style="padding:0 0 8px">The Skill Tree is now unlocked — spend your Cores on permanent upgrades.</p>' : ''}
      <div class="btns"><button class="btn primary" id="rb-sum-tree" style="flex:1">Open Skill Tree</button><button class="btn" id="rb-sum-ok" style="flex:1">Play</button></div>`;
  }

}
