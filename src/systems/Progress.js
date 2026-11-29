// Player level, achievements and daily objectives (Sky Strike 2.0).
// Rewards are coins (credits) only: no paid power, no loot boxes.
export const ACHIEVEMENTS = [
  { id: 'first_kill', name: 'First Blood', desc: 'Down your first enemy', reward: 100, test: (d) => d.stats.kills >= 1 },
  { id: 'kills_100', name: 'Centurion', desc: 'Down 100 enemies (unlocks the Crimson Ace trail)', reward: 500, test: (d) => d.stats.kills >= 100 },
  { id: 'win_battle', name: 'Squadron Victory', desc: 'Win a Team Battle', reward: 150, test: (d) => d.battle.wins >= 1 },
  { id: 'wins_10', name: 'Veteran', desc: 'Win 10 Team Battles', reward: 600, test: (d) => d.battle.wins >= 10 },
  { id: 'ace_5', name: 'Ace in a Day', desc: '5 kills in one battle', reward: 250, test: (d) => d.battle.best >= 5 },
  { id: 'survive_180', name: 'Still Flying', desc: 'Survive 3 minutes in Survival', reward: 300, test: (d) => d.battle.survivalBest >= 180 },
  { id: 'squad_first', name: 'Wingmate', desc: 'Play an online battle with a friend', reward: 150, test: (d) => (d.meta.squad || []).some((e) => e.games >= 1) },
  { id: 'squad_5', name: 'Wingmen', desc: '5 online battles with the same friend (unlocks Squad Violet)', reward: 400, test: (d) => (d.meta.squad || []).some((e) => e.games >= 5) },
  { id: 'orders_20', name: 'Squadron Leader', desc: 'Give your wingmen 20 orders', reward: 200, test: (d) => (d.stats.orders || 0) >= 20 },
  { id: 'missions_5', name: 'Rookie No More', desc: 'Complete 5 campaign missions', reward: 300, test: (d) => Object.values(d.levels).filter((l) => l.done).length >= 5 },
  { id: 'campaign', name: 'Operation Firebreak', desc: 'Finish the campaign', reward: 2000, test: (d) => d.levels[15] && d.levels[15].done },
];
const DAILY_POOL = [
  { id: 'kills', name: 'Down 12 enemies', goal: 12, reward: 150 },
  { id: 'battles', name: 'Play 2 Team Battles', goal: 2, reward: 120 },
  { id: 'orders', name: 'Give your squad 5 orders', goal: 5, reward: 120 },
  { id: 'online', name: 'Fly a battle with a friend online', goal: 1, reward: 200 },
  { id: 'win', name: 'Win a Team Battle', goal: 1, reward: 150 },
  { id: 'mission', name: 'Complete a campaign mission', goal: 1, reward: 120 },
  { id: 'survive', name: 'Survive 90 s in Survival', goal: 90, reward: 150 },
];
export const DAILY_BY_ID = Object.fromEntries(DAILY_POOL.map((o) => [o.id, o]));
const dayKey = (t = new Date()) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;

export function levelFor(xp) { const lv = Math.floor(Math.sqrt(xp / 100)) + 1; const base = (lv - 1) ** 2 * 100, next = lv ** 2 * 100; return { lv, prog: (xp - base) / (next - base), next }; }

export class Progress {
  constructor(game) { this.game = game; }
  get d() { return this.game.save.data; }
  /** Today's three objectives, picked the same way for everyone on that date. */
  daily() {
    const m = this.d.meta, today = dayKey();
    if (m.daily.day !== today) {
      let h = 0; for (const c of today) h = (h * 31 + c.charCodeAt(0)) >>> 0;
      const pool = [...DAILY_POOL], list = [];
      while (list.length < 3) list.push({ id: pool.splice(h % pool.length, 1)[0].id, prog: 0, claimed: false }), h = (h * 1103515245 + 12345) >>> 0;
      m.daily = { day: today, list };
    }
    return m.daily.list.map((o) => ({ ...o, ...DAILY_BY_ID[o.id], done: o.prog >= DAILY_BY_ID[o.id].goal }));
  }
  _bump(id, n, max = false) {
    this.daily();
    for (const o of this.d.meta.daily.list) if (o.id === id) o.prog = max ? Math.max(o.prog, n) : o.prog + n;
  }
  /** Pays out finished objectives and new achievements; returns what was earned. */
  settle() {
    const d = this.d, earned = [];
    for (const o of this.daily()) if (o.done && !o.claimed) {
      d.meta.daily.list.find((x) => x.id === o.id).claimed = true; d.coins += o.reward; earned.push({ name: o.name, reward: o.reward, kind: 'daily' });
    }
    for (const a of ACHIEVEMENTS) if (!d.meta.achievements[a.id] && a.test(d)) {
      d.meta.achievements[a.id] = true; d.coins += a.reward; earned.push({ name: a.name, reward: a.reward, kind: 'achievement' });
      this.game.analytics.track('achievement', { id: a.id });
    }
    d.coins = Math.min(9999999, d.coins);
    if (earned.length) this.game.save.save();
    return earned;
  }
  onBattle(r, me) {
    if (r.mode === 'survival') this._bump('survive', Math.floor(r.time), true);
    else { this._bump('battles', 1); if (r.winner === me.team) this._bump('win', 1); if (r.online) this._bump('online', 1); }
    if (r.orders) this._bump('orders', r.orders);
    this._bump('kills', me.kills);
    return this.settle();
  }
  onMission(won, kills) { if (won) this._bump('mission', 1); this._bump('kills', kills || 0); return this.settle(); }
}
