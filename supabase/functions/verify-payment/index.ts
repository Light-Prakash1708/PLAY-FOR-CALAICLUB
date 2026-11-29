// Verifies the checkout signature AND asks Razorpay that the payment is captured, then grants.
import { admin, cors, grant, hmacHex, json, rzpAuth, safeEqual, user } from '../_shared/util.ts';
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const u = await user(req); const { order_id, payment_id, signature } = await req.json();
    const expected = await hmacHex(Deno.env.get('RAZORPAY_KEY_SECRET')!, `${order_id}|${payment_id}`);
    if (!signature || !safeEqual(expected, signature)) return json({ error: 'Invalid signature' }, 400);
    const db = admin();
    const { data: o } = await db.from('orders').select('*').eq('provider_order_id', order_id).eq('user_id', u.id).single();
    if (!o) return json({ error: 'Order not found' }, 404);
    const pr = await fetch(`https://api.razorpay.com/v1/payments/${payment_id}`, { headers: { Authorization: rzpAuth() } });
    const pay = await pr.json();
    if (!pr.ok || pay.order_id !== order_id || pay.status !== 'captured' || pay.amount !== o.amount_paise) return json({ error: 'Payment not captured yet' }, 402);
    const { error: dup } = await db.from('transactions').insert({ order_id: o.id, provider: 'razorpay', provider_event_id: `pay:${payment_id}`, type: 'payment.verified', payload: pay });
    if (!dup || dup.code === '23505') await grant(db, o.id);      // repeat calls are harmless
    return json({ ok: true });
  } catch (e) { return json({ error: String(e.message || e) }, 400); }
});
