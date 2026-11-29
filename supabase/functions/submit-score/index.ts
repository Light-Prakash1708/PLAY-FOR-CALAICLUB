// Weekly challenge / leaderboard score submission with plausibility checks (flags impossible results instead of trusting them).
import { admin, cors, json, user } from '../_shared/util.ts';
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const u = await user(req); const b = await req.json();
    const kills = Math.floor(+b.kills), seconds = Math.floor(+b.seconds), mode = b.mode === 'survival' ? 'survival' : 'team';
    if (!(kills >= 0 && seconds > 0)) return json({ error: 'bad score' }, 400);
    const db = admin();
    const { data: ev } = await db.from('challenges').select('*').eq('id', String(b.challenge)).eq('active', true).single();
    if (!ev || (ev.ends_at && new Date(ev.ends_at) < new Date())) return json({ error: 'Event not open' }, 404);
    const flagged = seconds > (mode === 'survival' ? 620 : 260) || kills > Math.ceil(seconds / 4) + 2;
    await db.from('challenge_entries').insert({ event_id: ev.id, user_id: u.id, call_sign: String(b.call_sign || '').slice(0, 12), mode, kills, seconds, won: !!b.won, flagged });
    if (!flagged) {
      const { data: cur } = await db.from('leaderboard_scores').select('*').eq('event_id', ev.id).eq('user_id', u.id).maybeSingle();
      if (!cur || kills > cur.best_kills || (mode === 'survival' && seconds > cur.best_seconds))
        await db.from('leaderboard_scores').upsert({ event_id: ev.id, user_id: u.id, call_sign: String(b.call_sign || '').slice(0, 12), best_kills: Math.max(kills, cur?.best_kills || 0), best_seconds: Math.max(seconds, cur?.best_seconds || 0), updated_at: new Date().toISOString() });
    }
    return json({ ok: true, flagged });
  } catch (e) { return json({ error: String(e.message || e) }, 400); }
});
