// Pilot hub: your pilot card, today's goals, achievement badges, the trail store and records.
// Designed to be understood at a glance: what you can earn, how, and what (optionally) costs money.
import { ic } from '../art/Icons.js';
import { CATALOG } from '../data/catalog.js';
import { ACHIEVEMENTS } from '../systems/Progress.js';
import { avatarSVG } from './ProfileUI.js';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const GOAL_ICON = { kills: '✈️', battles: '⚔️', win: '🏆', mission: '🎯', survive: '⏱️', orders: '📡', online: '🤝' };
const ACH_ICON = { first_kill: '🎯', kills_100: '💯', win_battle: '🏆', wins_10: '🎖️', ace_5: '⭐', survive_180: '⏱️', squad_first: '🤝', squad_5: '👥', orders_20: '📡', missions_5: '🛫', campaign: '🔥' };
const RARITY = { common: 'COMMON', rare: 'RARE', epic: 'EPIC', legendary: 'LEGENDARY' };

export class PilotUI {
  constructor(ui) {
    this.ui = ui; const game = this.game = ui.game; this.tab = 'goals';
    this.el = ui.addModal('pilot', `
      <div class="ph-card js-phcard"></div>
      <div class="ph-earn"><span>${ic('coin')} Earn coins from</span><b>🛫 Missions</b><b>⚔️ Battles</b><b>📅 Daily goals</b><b>🏅 Badges</b></div>
      <div class="ph-tabs"><button data-act="phtab" data-id="goals">📅 GOALS</button><button data-act="phtab" data-id="store">🎨 STORE</button><button data-act="phtab" data-id="stats">📊 RECORDS</button></div>
      <div class="ph-body js-phb"></div>
      <div class="row"><button class="btn white small" data-act="pilot-close">CLOSE</button></div>`);
    ui.on('pilot', () => this.open());
    ui.on('pilot-close', () => ui.closeModal('pilot'));
    ui.on('phtab', (el) => { this.tab = el.dataset.id; this.render(); });
    ui.on('phbuy', (el) => this.buy(el.dataset.id));
    ui.on('phedit', () => { ui.closeModal('pilot'); ui.profile.open(); });
    ui.on('phanalytics', () => { const m = game.save.data.meta; m.analytics = !m.analytics; game.save.save(); this.render(); });
    ui.on('phequip', (el) => { game.inventory.equip(el.dataset.id); this.render(); ui.toast('Trail equipped. Fly to see it!', 'good'); });
  }
  open() { this.game.analytics.track('pilot_hub_open'); this.render(); this.ui.openModal('pilot'); }
  async buy(id) {
    const g = this.game, it = CATALOG.find((i) => i.id === id);
    if (it.currency === 'premium') {
      g.analytics.track('cosmetic_viewed', { item: id });
      if (!g.backend.canBuy) { this.ui.toast('Supporter packs open soon. Thanks for wanting to support Sky Strike!'); return; }
      try { await g.backend.purchase(it); this.ui.toast(`${it.name} unlocked. Thank you!`, 'good'); } catch (e) { this.ui.toast(e.message, 'bad'); }
      this.render(); return;
    }
    const r = g.inventory.buy(id);
    this.ui.toast(r.ok ? `${it.name} unlocked and equipped` : r.reason, r.ok ? 'good' : 'bad');
    if (r.ok) { g.inventory.equip(id); g.ui.menu.refresh && g.ui.menu.refresh(); }
    this.render();
  }
  _resetIn() { const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0); const s = (m - n) / 1000; return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`; }
  _trail(rgb) { return `<span class="ph-trail" style="--t:${rgb}"><i></i><svg viewBox="0 0 24 24"><path d="M12 2 L14 9 L22 12 L14 14 L13 20 L16 22 L8 22 L11 20 L10 14 L2 12 L10 9 Z" fill="#fff" stroke="#223" stroke-width="1"/></svg></span>`; }
  render() {
    const g = this.game, d = g.save.data, P = g.rewards.pilot(), $ = (s) => this.ui.$(s);
    const done = Object.keys(d.meta.achievements).length;
    $('.js-phcard').innerHTML = `<button class="ph-av" data-act="phedit" aria-label="Edit pilot">${avatarSVG(d.meta.avatar)}<i>EDIT</i></button>
      <div class="ph-id"><b>${esc(d.battle.name || 'ROOKIE')}</b><span>LEVEL ${P.level} · ${esc(P.rank)}</span><span class="ph-xp"><i style="width:${Math.round(P.progress * 100)}%"></i></span></div>
      <div class="ph-wallet"><b>${ic('coin')}${d.coins.toLocaleString()}</b><span>COINS</span><small>🏅 ${done}/${ACHIEVEMENTS.length} badges</small></div>`;
    for (const b of this.el.querySelectorAll('.ph-tabs button')) b.classList.toggle('on', b.dataset.id === this.tab);
    let h = '';
    if (this.tab === 'goals') {
      h += `<div class="ph-h">TODAY'S GOALS <small>resets in ${this._resetIn()}</small></div><div class="ph-goals">`;
      h += g.progress.daily().map((o) => { const pct = Math.min(100, Math.round(o.prog / o.goal * 100)); return `<div class="ph-goal ${o.claimed ? 'done' : ''}">
        <span class="gi">${GOAL_ICON[o.id] || '⭐'}</span><b>${esc(o.name)}</b>
        <span class="ph-bar"><i style="width:${pct}%"></i></span><span class="gp">${o.claimed ? '✓ PAID' : `${Math.min(o.prog, o.goal)}/${o.goal}`}</span>
        <span class="gr">${ic('coin')}${o.reward}</span></div>`; }).join('') + '</div>';
      h += '<div class="ph-h">BADGES <small>each pays coins once</small></div><div class="ph-badges">';
      h += ACHIEVEMENTS.map((a) => { const got = !!d.meta.achievements[a.id]; return `<div class="ph-badge ${got ? 'got' : ''}" title="${esc(a.desc)}"><span>${ACH_ICON[a.id] || '🏅'}</span><b>${esc(a.name)}</b><small>${got ? 'EARNED' : esc(a.desc)}</small><em>${ic('coin')}${a.reward}</em></div>`; }).join('') + '</div>';
    } else if (this.tab === 'store') {
      const eq = g.inventory.equipped('trail').id, plat = g.backend.platform;
      const card = (i) => {
        const own = g.inventory.owns(i.id);
        let btn;
        if (own) btn = i.id === eq ? '<button class="btn small white" disabled>✓ EQUIPPED</button>' : `<button class="btn small teal" data-act="phequip" data-id="${i.id}">EQUIP</button>`;
        else if (i.unlock) btn = `<button class="btn small white" disabled>🔒 BADGE</button>`;
        else if (i.currency === 'premium') btn = `<button class="btn small gold" data-act="phbuy" data-id="${i.id}">₹${i.price}</button>`;
        else btn = `<button class="btn small" data-act="phbuy" data-id="${i.id}">${ic('coin')}${i.price}</button>`;
        return `<div class="ph-item r-${i.rarity} ${own ? 'own' : ''}">${this._trail(i.rgb)}<div class="ii"><span class="rar">${RARITY[i.rarity]}</span><b>${esc(i.name)}</b><small>${esc(i.desc)}</small></div>${btn}</div>`;
      };
      const earned = CATALOG.filter((i) => i.currency !== 'premium'), paid = CATALOG.filter((i) => i.currency === 'premium' && (i.platforms.includes(plat) || g.inventory.owns(i.id)));
      h += `<div class="ph-note big">🎨 <b>Engine trails</b> change how your jet looks in battle and campaign. <b>Cosmetic only</b>: they never change speed, damage or health.</div>`;
      h += `<div class="ph-h">EARN WITH COINS <small>free · just play</small></div><div class="ph-store">${earned.map(card).join('')}</div>`;
      if (paid.length) h += `<div class="ph-h prem">SUPPORTER PACKS <small>optional · real money · funds new missions</small></div><div class="ph-store">${paid.map(card).join('')}</div>
        <p class="ph-note">${g.backend.canBuy ? 'Payments are processed securely. Purchases are cosmetic and stay on your account.' : 'Supporter packs are not on sale yet. Everything else can be earned by playing.'}</p>`;
    } else {
      const lv = Object.values(d.levels).filter((l) => l.done).length, sb = d.battle.survivalBest;
      const tile = (icon, v, k) => `<div class="ph-stat"><span>${icon}</span><b>${v}</b><small>${k}</small></div>`;
      h += '<div class="ph-stats">' + tile('🛫', `${lv}/15`, 'Campaign missions') + tile('🏆', `${d.battle.wins}`, `Battles won of ${d.battle.played}`) + tile('✈️', d.stats.kills, 'Total kills') + tile('⭐', d.battle.best, 'Best kills in a battle') + tile('⏱️', `${Math.floor(sb / 60)}:${String(sb % 60).padStart(2, '0')}`, 'Survival best') + tile('🤝', (d.meta.squad || []).length, 'Squadmates') + '</div>';
      h += `<div class="ph-row"><span>Share anonymous usage stats (helps balance the game)</span><button class="toggle ${d.meta.analytics ? 'on' : ''}" data-act="phanalytics" aria-label="Analytics"></button></div>`;
    }
    $('.js-phb').innerHTML = h;
  }
}
