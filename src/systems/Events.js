// Sponsored editions / tournaments (Sky Strike 2.0): one build, branded by config.
// An organiser makes a link in admin.html: #event=<base64url JSON>. The game shows
// the event's name, colour, logo and sponsor, and locks the battle to its rules.
import { MAPS, DIFFICULTY, SIZES } from '../battle/battleData.js';
const KEY = 'skystrike.event';
const hex = (c) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : '#E23B3F');
const txt = (s, n) => String(s || '').replace(/[<>]/g, '').slice(0, n);

export function cleanEvent(e) {
  if (!e || typeof e !== 'object' || !e.n) return null;
  const logo = typeof e.l === 'string' && /^https:\/\/[^\s"'<>]+$/.test(e.l) ? e.l : '';
  return { v: 1, n: txt(e.n, 40), s: txt(e.s, 40), r: txt(e.r, 160), c: hex(e.c), l: logo,
    m: MAPS[e.m] ? e.m : null, z: SIZES[e.z] ? +e.z : null, d: DIFFICULTY[e.d] ? e.d : null,
    mode: e.mode === 'survival' ? 'survival' : 'team', id: txt(e.id || e.n, 40).toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    end: typeof e.end === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.end) ? e.end : '' };
}
export function encodeEvent(e) { return btoa(unescape(encodeURIComponent(JSON.stringify(e)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
export function decodeEvent(s) { try { return cleanEvent(JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))))); } catch (_) { return null; } }

export class Events {
  constructor() {
    this.current = null;
    const m = /[#&?]event=([A-Za-z0-9_-]+)/.exec(location.hash + '&' + location.search);
    if (m) {
      const e = decodeEvent(m[1]);
      if (e) { this.current = e; try { localStorage.setItem(KEY, JSON.stringify(e)); } catch (_) {} }
      try { history.replaceState(null, '', location.href.replace(/[#&?]event=[A-Za-z0-9_-]+/, '')); } catch (_) {}
    } else { try { this.current = cleanEvent(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (_) {} }
    if (this.current && this.current.end && this.current.end < new Date().toISOString().slice(0, 10)) this.leave();
  }
  leave() { this.current = null; try { localStorage.removeItem(KEY); } catch (_) {} }
  /** Battle setup with the event's rules applied (anything the event leaves open stays the player's choice). */
  apply(cfg) { const e = this.current; if (!e) return cfg; return { ...cfg, mode: e.mode, map: e.m || cfg.map, size: e.z || cfg.size, difficulty: e.d || cfg.difficulty, event: e.id }; }
}
