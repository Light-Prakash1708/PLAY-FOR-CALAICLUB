import { admin, cors, json, user } from '../_shared/util.ts';
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const u = await user(req); const { platform = 'web' } = await req.json().catch(() => ({}));
    const { data } = await admin().from('entitlements').select('sku').eq('user_id', u.id).eq('platform', platform).is('revoked_at', null);
    return json({ skus: (data || []).map((r) => r.sku) });
  } catch (e) { return json({ error: String(e.message || e) }, 401); }
});
