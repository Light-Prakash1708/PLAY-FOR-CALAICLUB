// Razorpay webhook: payment.captured / order.paid grant, payment.failed marks failed,
// refund.processed revokes. Duplicate deliveries are ignored via transactions.provider_event_id.
import { admin, grant, hmacHex, json, safeEqual } from '../_shared/util.ts';
Deno.serve(async (req) => {
  const raw = await req.text();
  const sig = req.headers.get('x-razorpay-signature') || '';
  const expected = await hmacHex(Deno.env.get('RAZORPAY_WEBHOOK_SECRET')!, raw);
  if (!safeEqual(expected, sig)) return json({ error: 'bad signature' }, 400);
  const ev = JSON.parse(raw), db = admin();
  const eventId = req.headers.get('x-razorpay-event-id') || `${ev.event}:${ev.created_at}:${ev.payload?.payment?.entity?.id || ''}`;
  const pay = ev.payload?.payment?.entity, orderId = pay?.order_id || ev.payload?.order?.entity?.id;
  const { data: o } = orderId ? await db.from('orders').select('*').eq('provider_order_id', orderId).maybeSingle() : { data: null };
  const { error } = await db.from('transactions').insert({ order_id: o?.id ?? null, provider: 'razorpay', provider_event_id: eventId, type: ev.event, payload: ev });
  if (error?.code === '23505') return json({ ok: true, duplicate: true });
  if (!o) return json({ ok: true, ignored: true });
  if ((ev.event === 'payment.captured' || ev.event === 'order.paid') && (!pay || pay.amount === o.amount_paise)) await grant(db, o.id);
  if (ev.event === 'payment.failed' && o.status === 'created') await db.from('orders').update({ status: 'failed' }).eq('id', o.id);
  if (ev.event === 'refund.processed' || ev.event === 'payment.dispute.lost') {
    await db.from('orders').update({ status: 'refunded' }).eq('id', o.id);
    await db.from('entitlements').update({ revoked_at: new Date().toISOString() }).eq('order_id', o.id);
  }
  return json({ ok: true });
});
