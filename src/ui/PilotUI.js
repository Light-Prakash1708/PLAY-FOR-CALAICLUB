// Pilot hub (Sky Strike 2.0): level, daily objectives, achievements and the cosmetics store.
import { ic } from '../art/Icons.js';
import { CATALOG } from '../data/catalog.js';
import { ACHIEVEMENTS } from '../systems/Progress.js';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export class PilotUI {
  constructor(ui) {
    this.ui = ui; const game = this.game = ui.game; this.tab = 'goals';
    this.el = ui.addModal('pilot', `<h3>PILOT HUB</h3>
      <div class="ph-lv js-phlv"></div>
      <div class="bs-seg ph-tabs"><button data-act="phtab" data-id="goals">OBJECTIVES</button><button data-act="phtab" data-id="store">STORE</button><button data-act="phtab" data-id="stats">RECORDS</button></div>
      <div class="ph-body js-phb"></div>
      <div class="row"><button class="btn white small" data-act="pilot-close">CLOSE</button></div>`);
    ui.on('pilot', () => this.open());
    ui.on('pilot-close', () => ui.closeModal('pilot'));
    ui.on('phtab', (el) => { this.tab = el.dataset.id; this.render(); });
    ui.on('phbuy', (el) => this.buy(el.dataset.id));
    ui.on('phanalytics', () => { const m = game.save.data.meta; m.analytics = !m.analytics; game.save.save(); this.render(); });
    ui.on('phequip', (el) => { game.inventory.equip(el.dataset.id); this.render(); ui.toast('Equipped', 'good'); });
  }
  open() { this.game.analytics.track('pilot_hub_open'); this.render(); this.ui.openModal('pilot'); }
  async buy(id) {
    const g = this.game, it = CATALOG.find((i) => i.id === id);
    if (it.currency === 'premium') {
      if (!g.backend.canBuy) { this.ui.toast('Premium store opens soon. Earned items are available now!'); return; }
      try { await g.backend.purchase(it); this.ui.toast(`${it.name} unlocked. Thank you!`, 'good'); } catch (e) { this.ui.toast(e.message, 'bad'); }
      this.render(); return;
    }
    const r = g.inventory.buy(id);
    this.ui.toast(r.ok ? `${it.name} unlocked` : r.reason, r.ok ? 'good' : 'bad');
    if (r.ok) { g.inventory.equip(id); g.ui.menu.refresh && g.ui.menu.refresh(); }
    this.render();
  }
  render() {
    const g = this.game, d = g.save.data, P = g.rewards.pilot(), $ = (s) => this.ui.$(s);
    $('.js-phlv').innerHTML = `<b>LEVEL ${P.level} · ${esc(P.rank)}</b><span class="xp"><i style="width:${Math.round(P.progress * 100)}%"></i></span><small>${ic('coin')} ${d.coins.toLocaleString()} · ${d.meta.medals} medals</small>`;
    for (const b of this.el.querySelectorAll('.ph-tabs button')) b.classList.toggle('on', b.dataset.id === this.tab);
    let h = '';
    if (this.tab === 'goals') {
      h += '<div class="ph-h">TODAY</div>' + g.progress.daily().map((o) => `<div class="ph-row ${o.claimed ? 'done' : ''}"><span>${esc(o.name)}</span><span class="ph-bar"><i style="width:${Math.min(100, Math.round(o.prog / o.goal * 100))}%"></i></span><b>${o.claimed ? 'DONE' : '+' + o.reward}</b></div>`).join('');
      h += '<div class="ph-h">ACHIEVEMENTS</div>' + ACHIEVEMENTS.map((a) => `<div class="ph-row ${d.meta.achievements[a.id] ? 'done' : ''}"><span><b>${esc(a.name)}</b><small>${esc(a.desc)}</small></span><b>${d.meta.achievements[a.id] ? 'DONE' : '+' + a.reward}</b></div>`).join('');
    } else if (this.tab === 'store') {
      h += '<div class="ph-h">ENGINE TRAILS <small>cosmetic only: no stat changes</small></div>';
      const eq = g.inventory.equipped('trail').id;
      h += CATALOG.filter((i) => g.inventory.owns(i.id) || i.platforms.includes(g.backend.platform)).map((i) => {
        const own = g.inventory.owns(i.id);
        const price = i.currency === 'premium' ? `₹${i.price}` : i.unlock ? 'ACHIEVEMENT' : i.currency === 'medals' ? `${i.price} medals` : `${i.price} ${ic('coin')}`;
        const btn = own ? (i.id === eq ? '<button class="btn small white" disabled>EQUIPPED</button>' : `<button class="btn small teal" data-act="phequip" data-id="${i.id}">EQUIP</button>`)
          : i.unlock ? '<button class="btn small white" disabled>LOCKED</button>' : `<button class="btn small" data-act="phbuy" data-id="${i.id}">${price}</button>`;
        return `<div class="ph-row ph-item r-${i.rarity}"><i class="ph-sw" style="background:rgb(${i.rgb})"></i><span><b>${esc(i.name)}</b><small>${esc(i.desc)}</small></span>${btn}</div>`;
      }).join('');
      if (!g.backend.canBuy) h += '<p class="ph-note">Premium items are not on sale yet. Everything else can be earned by playing.</p>';
    } else {
      const done = Object.values(d.levels).filter((l) => l.done).length;
      h += [['Campaign missions', `${done} / 15`], ['Team Battles', `${d.battle.wins} won of ${d.battle.played}`], ['Most kills in a battle', d.battle.best], ['Survival best', `${Math.floor(d.battle.survivalBest / 60)}:${String(d.battle.survivalBest % 60).padStart(2, '0')}`], ['Total kills', d.stats.kills]]
        .map(([k, v]) => `<div class="ph-row"><span>${k}</span><b>${v}</b></div>`).join('');
      h += `<div class="ph-row"><span>Anonymous usage stats</span><button class="toggle ${d.meta.analytics ? 'on' : ''}" data-act="phanalytics" aria-label="Analytics"></button></div>`;
    }
    $('.js-phb').innerHTML = h;
  }
}
