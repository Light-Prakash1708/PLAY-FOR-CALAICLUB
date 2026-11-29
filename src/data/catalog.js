// Unified item catalogue (Sky Strike 2.0). Every cosmetic lives here, once.
// currency: 'credits' (earned coins), 'medals' (events) or 'premium' (real money,
// verified by the backend; ownership is NEVER read from LocalStorage).
// Cosmetics only: nothing here changes aircraft stats, so multiplayer stays fair.
export const CATALOG = [
  { id: 'trail_white', name: 'Contrail', desc: 'Classic white vapour trail', cat: 'trail', rarity: 'common', price: 0, currency: 'credits', rgb: '255,255,255', platforms: ['web', 'android', 'steam'] },
  { id: 'trail_teal', name: 'Phoenix Teal', desc: 'Squadron colours', cat: 'trail', rarity: 'common', price: 400, currency: 'credits', rgb: '90,230,215', platforms: ['web', 'android', 'steam'] },
  { id: 'trail_gold', name: 'Gold Leaf', desc: 'For pilots who have seen things', cat: 'trail', rarity: 'rare', price: 1500, currency: 'credits', rgb: '255,214,90', platforms: ['web', 'android', 'steam'] },
  { id: 'trail_crimson', name: 'Crimson Ace', desc: 'Unlocked by downing 100 enemies', cat: 'trail', rarity: 'epic', price: 0, currency: 'credits', unlock: { achievement: 'kills_100' }, rgb: '255,80,80', platforms: ['web', 'android', 'steam'] },
  { id: 'trail_violet', name: 'Squad Violet', desc: 'Fly 5 online battles with a friend', cat: 'trail', rarity: 'epic', price: 0, currency: 'credits', unlock: { achievement: 'squad_5' }, rgb: '180,120,255', platforms: ['web', 'android', 'steam'] },
  { id: 'trail_phoenix_elite', name: 'Phoenix Elite', desc: 'Premium flame trail (supports the developers)', cat: 'trail', rarity: 'legendary', price: 99, currency: 'premium', sku: 'phoenix_elite_skin', rgb: '255,140,40', platforms: ['web'] },
  { id: 'trail_afterburner', name: 'Afterburner Collection', desc: 'Premium blue plasma trail', cat: 'trail', rarity: 'legendary', price: 49, currency: 'premium', sku: 'afterburner_collection', rgb: '90,170,255', platforms: ['web'] },
];
export const CATALOG_BY_ID = Object.fromEntries(CATALOG.map((i) => [i.id, i]));
