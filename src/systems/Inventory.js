// Central inventory service: the ONLY place that decides what a player owns.
// Earned items (credits / medals / achievements) live in the local save.
// Premium items come from verified server entitlements held in memory only,
// so editing LocalStorage can never grant a paid item.
import { CATALOG, CATALOG_BY_ID } from '../data/catalog.js';

export class Inventory {
  constructor(game) { this.game = game; this.entitlements = new Set(); }
  get meta() { return this.game.save.data.meta; }
  /** Called by Backend after it verifies entitlements with the server. */
  setEntitlements(skus) { this.entitlements = new Set(skus || []); this.game.save.data.meta.equip.trail = this.equipped('trail').id; }
  owns(id) {
    const it = CATALOG_BY_ID[id];
    if (!it) return false;
    if (it.currency === 'premium') return this.entitlements.has(it.sku);
    if (it.unlock && it.unlock.achievement) return !!this.meta.achievements[it.unlock.achievement];
    return it.price === 0 || this.meta.owned.includes(id);
  }
  /** Buy with an in-game currency. Premium purchases go through Backend.purchase(). */
  buy(id) {
    const it = CATALOG_BY_ID[id], d = this.game.save.data;
    if (!it || this.owns(id)) return { ok: false, reason: 'Already owned' };
    if (it.currency === 'premium') return { ok: false, reason: 'premium' };
    if (it.unlock) return { ok: false, reason: 'Unlock it by earning the achievement' };
    const wallet = it.currency === 'medals' ? 'medals' : 'coins';
    const have = wallet === 'medals' ? d.meta.medals : d.coins;
    if (have < it.price) return { ok: false, reason: `Need ${it.price - have} more ${wallet === 'medals' ? 'medals' : 'coins'}` };
    if (wallet === 'medals') d.meta.medals -= it.price; else d.coins -= it.price;
    d.meta.owned.push(id);
    this.game.save.save();
    this.game.analytics.track('cosmetic_bought', { item: id });
    return { ok: true };
  }
  equip(id) {
    const it = CATALOG_BY_ID[id];
    if (!it || !this.owns(id)) return false;
    this.meta.equip[it.cat] = id; this.game.save.save(); return true;
  }
  /** The equipped item of a category, falling back to the free default if it is no longer owned. */
  equipped(cat) {
    const id = this.meta.equip[cat];
    if (id && this.owns(id)) return CATALOG_BY_ID[id];
    return CATALOG.find((i) => i.cat === cat && i.price === 0 && !i.unlock);
  }
  trailRGB() { return this.equipped('trail').rgb; }
}
