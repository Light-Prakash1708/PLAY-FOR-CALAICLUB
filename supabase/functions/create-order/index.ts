// Creates a Razorpay order. The PRICE COMES FROM THE DATABASE, never from the client.
import { admin, cors, json, rzpAuth, user } from '../_shared/util.ts';
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const u = await user(req); const { sku, platform } = await req.json();
    if (platform !== 'web') return json({ error: 'Use the platform store on this device' }, 400);
    const db = admin();
    const { data: p } = await db.from('product_catalog').select('*').eq('sku', sku).eq('active', true).single();
    if (!p || !p.platforms.includes('web')) return json({ error: 'Product not available' }, 404);
    const { data: owned } = await db.from('entitlements').select('id').eq('user_id', u.id).eq('sku', sku).eq('platform', 'web').is('revoked_at', null).maybeSingle();
    if (owned) return json({ error: 'You already own this' }, 409);
    const r = await fetch('https://api.razorpay.com/v1/orders', { method: 'POST', headers: { Authorization: rzpAuth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: p.price_paise, currency: p.currency, receipt: `${u.id.slice(0, 8)}-${Date.now()}`, notes: { sku, user_id: u.id } }) });
    const ord = await r.json();
    if (!r.ok) return json({ error: 'Could not create order' }, 502);
    await db.from('orders').insert({ user_id: u.id, sku, platform: 'web', provider_order_id: ord.id, amount_paise: p.price_paise });
    return json({ order_id: ord.id, amount: p.price_paise, currency: p.currency });
  } catch (e) { return json({ error: String(e.message || e) }, 400); }
});
