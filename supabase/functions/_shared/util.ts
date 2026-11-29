// Shared helpers for Sky Strike Edge Functions (Deno). Secrets come from `supabase secrets set`.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
export const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
export const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
export const admin = () => createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
/** The signed-in player, from the request's JWT. */
export async function user(req: Request) {
  const jwt = (req.headers.get('Authorization') || '').replace('Bearer ', '');
  const { data, error } = await admin().auth.getUser(jwt);
  if (error || !data.user) throw new Error('not signed in');
  return data.user;
}
export async function hmacHex(secret: string, msg: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, '0')).join('');
}
export function safeEqual(a: string, b: string) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
export const rzpAuth = () => 'Basic ' + btoa(`${Deno.env.get('RAZORPAY_KEY_ID')}:${Deno.env.get('RAZORPAY_KEY_SECRET')}`);
/** Grants the item for a paid order exactly once (unique constraints make repeats harmless). */
export async function grant(db: ReturnType<typeof admin>, orderId: string) {
  const { data: o } = await db.from('orders').select('*').eq('id', orderId).single();
  if (!o) throw new Error('order not found');
  await db.from('orders').update({ status: 'paid' }).eq('id', o.id);
  await db.from('entitlements').upsert({ user_id: o.user_id, sku: o.sku, platform: o.platform, order_id: o.id, revoked_at: null }, { onConflict: 'user_id,sku,platform' });
}
