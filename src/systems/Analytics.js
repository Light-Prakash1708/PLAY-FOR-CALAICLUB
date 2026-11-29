// Lightweight, privacy-first analytics (Sky Strike 2.0).
// Sends nothing unless a PostHog key is configured (window.SKY_CONFIG.posthogKey)
// AND the player has not switched analytics off. No names, emails or IPs are
// collected: only an anonymous random install id and the event name + numbers.
const MAX_QUEUE = 50;
export class Analytics {
  constructor(game) {
    this.game = game; this.queue = []; this.sent = 0;
    const cfg = (typeof window !== 'undefined' && window.SKY_CONFIG) || {};
    this.key = cfg.posthogKey || ''; this.host = (cfg.posthogHost || 'https://eu.i.posthog.com').replace(/\/$/, '');
    try { this.id = localStorage.getItem('skystrike.aid') || (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)); localStorage.setItem('skystrike.aid', this.id); } catch (_) { this.id = 'anon'; }
    this.platform = /Electron/.test(navigator.userAgent) ? 'steam' : (window.Capacitor ? 'android' : 'web');
    setInterval(() => this.flush(), 15000);
    window.addEventListener('pagehide', () => this.flush(true));
  }
  get enabled() { const m = this.game.save && this.game.save.data.meta; return !!this.key && (!m || m.analytics !== false); }
  track(event, props = {}) {
    const clean = {};
    for (const [k, v] of Object.entries(props)) if (typeof v === 'number' || typeof v === 'boolean' || (typeof v === 'string' && v.length <= 40)) clean[k] = v;
    this.queue.push({ event, properties: { ...clean, distinct_id: this.id, platform: this.platform, $process_person_profile: false }, timestamp: new Date().toISOString() });
    if (this.queue.length > MAX_QUEUE) this.queue.shift();
  }
  flush(beacon = false) {
    if (!this.enabled || !this.queue.length) { if (!this.enabled) this.queue.length = Math.min(this.queue.length, MAX_QUEUE); return; }
    const body = JSON.stringify({ api_key: this.key, batch: this.queue.splice(0) });
    this.sent++;
    try {
      if (beacon && navigator.sendBeacon) navigator.sendBeacon(`${this.host}/batch/`, body);
      else fetch(`${this.host}/batch/`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
    } catch (_) { /* analytics must never break the game */ }
  }
}
