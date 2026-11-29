// Backend client (Sky Strike 2.0): accounts, cloud save, verified purchases.
// OFF unless window.SKY_CONFIG has supabaseUrl + supabaseAnonKey (public values).
// Secrets (service role, Razorpay key secret) live only in Supabase Edge Functions.
// Ownership of paid items comes from the server's entitlements table, never from the client.
export class Backend {
  constructor(game) {
    this.game = game;
    const c = (typeof window !== 'undefined' && window.SKY_CONFIG) || {};
    this.url = (c.supabaseUrl || '').replace(/\/$/, ''); this.anon = c.supabaseAnonKey || ''; this.rzpKey = c.razorpayKeyId || '';
    this.platform = /Electron/.test(navigator.userAgent) ? 'steam' : (window.Capacitor ? 'android' : 'web');
    this.session = null; this.status = this.enabled ? 'idle' : 'off';
  }
  get enabled() { return !!(this.url && this.anon); }
  get canBuy() { return this.enabled && this.platform === 'web' && !!this.rzpKey; }
  async _fetch(path, opt = {}) {
    const headers = { apikey: this.anon, 'Content-Type': 'application/json', ...(opt.headers || {}) };
    if (this.session) headers.Authorization = `Bearer ${this.session.access_token}`;
    const res = await fetch(this.url + path, { ...opt, headers });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error || body.msg || body.message || `HTTP ${res.status}`);
    return body;
  }
  _fn(name, payload) { return this._fetch(`/functions/v1/${name}`, { method: 'POST', body: JSON.stringify(payload || {}) }); }
  /** Anonymous account (no sign-up form). Keeps playing offline if the server can't be reached. */
  async init() {
    if (!this.enabled) return;
    try {
      let s = null; try { s = JSON.parse(localStorage.getItem('skystrike.session') || 'null'); } catch (_) {}
      if (s && s.refresh_token) s = await this._fetch('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: s.refresh_token }) }).catch(() => null);
      if (!s) s = await this._fetch('/auth/v1/signup', { method: 'POST', body: JSON.stringify({ data: {} }) });
      this.session = s; localStorage.setItem('skystrike.session', JSON.stringify({ refresh_token: s.refresh_token }));
      this.status = 'online';
      await this.refreshEntitlements();
    } catch (e) { this.status = 'offline'; }
  }
  async refreshEntitlements() {
    if (!this.session) return;
    const r = await this._fn('entitlements', { platform: this.platform });
    this.game.inventory.setEntitlements(r.skus || []);
  }
  /** Web purchase via Razorpay. The server creates the order, verifies the signature and grants the item. */
  async purchase(item) {
    if (!this.canBuy) throw new Error(this.platform === 'web' ? 'Store is not available yet' : 'Purchases on this platform are coming soon');
    if (!this.session) await this.init();
    this.game.analytics.track('checkout_started', { item: item.id });
    const order = await this._fn('create-order', { sku: item.sku, platform: 'web' });   // server looks up the price
    await loadScript('https://checkout.razorpay.com/v1/checkout.js');
    const paid = await new Promise((resolve, reject) => {
      const rz = new window.Razorpay({ key: this.rzpKey, order_id: order.order_id, amount: order.amount, currency: order.currency, name: 'Sky Strike', description: item.name,
        handler: resolve, modal: { ondismiss: () => reject(new Error('Payment cancelled')) }, theme: { color: '#1F7A80' } });
      rz.on('payment.failed', (r) => reject(new Error((r.error && r.error.description) || 'Payment failed')));
      rz.open();
    });
    await this._fn('verify-payment', { order_id: paid.razorpay_order_id, payment_id: paid.razorpay_payment_id, signature: paid.razorpay_signature });
    await this.refreshEntitlements();
    this.game.analytics.track('purchase_verified', { item: item.id });
  }
  async saveCloud() {
    if (!this.session) return;
    const uid = this.session.user && this.session.user.id;
    await this._fetch('/rest/v1/player_saves?on_conflict=user_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify({ user_id: uid, data: this.game.save.data, updated_at: new Date().toISOString() }) }).catch(() => {});
  }
}
function loadScript(src) {
  return new Promise((res, rej) => { if (document.querySelector(`script[src="${src}"]`)) return res(); const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load checkout')); document.head.appendChild(s); });
}
