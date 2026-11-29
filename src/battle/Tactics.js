// Squad comms and tactics for Team Battle (offline wingmen AND online friends).
// Orders steer the AI wingmen on your team (BotBrain reads world.orders):
//   FOCUS  - everyone attacks the jet you have locked / are facing
//   COVER  - wingmen hunt whoever is chasing you
//   FORM   - wingmen fly a V-formation on you and only break to defend it
//   FREE   - back to free hunting
// Quick chat lines and map pings go to your online friend as well.
import { TEAMS } from './battleData.js';
import { angDiff } from '../core/utils.js';
import { VIEW } from './viewRot.js';

export const COMMS = [
  { id: 'focus', key: '1', label: 'FOCUS MY TARGET', short: 'FOCUS', order: true, say: 'Focus fire on my target!', ack: ['Copy, Lead. Going for it.', 'On it.', 'Target acquired.'] },
  { id: 'cover', key: '2', label: 'COVER ME', short: 'COVER', order: true, say: 'Cover me!', ack: ['Got your six, Lead.', 'Moving to cover.', 'I see them. Covering.'] },
  { id: 'form', key: '3', label: 'FORM UP', short: 'FORM UP', order: true, say: 'Form up on me!', ack: ['Forming up.', 'Tucking in on your wing.', 'In formation, Lead.'] },
  { id: 'free', key: '4', label: 'FREE HUNT', short: 'FREE', order: true, say: 'Break and attack. Free hunt!', ack: ['Breaking. Weapons free.', 'Happy hunting.'] },
  { id: 'nice', key: '5', label: 'NICE SHOT!', short: 'NICE', say: 'Nice shot!' },
  { id: 'thanks', key: '6', label: 'THANKS!', short: 'THANKS', say: 'Thanks, that was close!' },
  { id: 'help', key: '7', label: 'NEED HELP!', short: 'HELP', say: 'Need help! They\'re on me!' },
  { id: 'omw', key: '8', label: 'ON MY WAY', short: 'OMW', say: 'On my way!' },
  { id: 'ping', key: 'G', label: 'PING TARGET', short: 'PING', say: 'Enemy marked!' },
];
// each pilot gets their own voice: named wingmen keep theirs, everyone else is spread over the squad voices
const SQUAD_VOICES = ['viper', 'ghost', 'blaze', 'nova'];
export function voiceFor(f) {
  if (!f) return 'wing';
  if (f.human && !f.remote) return 'you';
  const tag = String(f.tag || f.name || '');
  if (/FALCON/i.test(tag)) return 'falcon';
  if (/HAWK/i.test(tag)) return 'hawk';
  let h = 0; for (let i = 0; i < tag.length; i++) h = (h * 31 + tag.charCodeAt(i)) | 0;
  return SQUAD_VOICES[Math.abs(h) % SQUAD_VOICES.length];
}
export const COMMS_BY_ID = Object.fromEntries(COMMS.map((c) => [c.id, c]));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const cleanChat = (s) => String(s || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);

export class Tactics {
  constructor(world) {
    this.w = world;
    this.pings = []; this.log = []; this.coolT = 0; this.chatT = 0;
    this.el = null; this.wheel = null;
  }
  reset() {
    const w = this.w;
    w.orders = [null, null];
    this.pings.length = 0; this.log.length = 0; this.coolT = 0; this.chatT = 0; this.myOrders = 0;
    this.wingmen = w.humans.length ? w.fighters.filter((f) => f.team === w.humans[0].team && f.brain) : [];
    this.renderLog();
  }

  /** A human issues a command. `fromNet` = it arrived from the online friend. */
  issue(f, id, fromNet = false, extra = {}) {
    const w = this.w, c = COMMS_BY_ID[id];
    if (!c || !f || w.over) return false;
    const mine = f.human;
    if (mine && !fromNet) {
      if (this.coolT > 0) return false;
      this.coolT = 0.6;
    }
    let target = extra.tgt != null ? w.fighters[extra.tgt] : null;
    if (!target && (id === 'focus' || id === 'ping') && mine) target = w.missileTarget(f, w.tlkTgt) || this._facing(f);
    if (c.order) {
      // the host decides what bots do; the guest only shows the order
      w.orders[f.team] = { mode: id, leader: f, target: id === 'focus' ? target : null, t: w.time };
      if (id === 'focus' && target) this._ping(target.x, target.y, f.team, f, target, 6);
    }
    if (id === 'ping') {
      const x = extra.x != null ? extra.x : target ? target.x : f.x + Math.cos(f.a) * 360;
      const y = extra.y != null ? extra.y : target ? target.y : f.y + Math.sin(f.a) * 360;
      this._ping(x, y, f.team, f, target, 7);
    }
    const friendly = w.humans[0] && f.team === w.humans[0].team;
    if (friendly || (fromNet && !c.order)) this.add(f.tag === 'YOU' ? 'YOU' : f.tag, c.say, TEAMS[f.team].rgb, mine);
    if (w.sync && mine && !fromNet) w.sync.net.send({ t: 'cm', id, from: w.fighters.indexOf(f), tgt: target ? w.fighters.indexOf(target) : -1 });
    // wingmen answer orders over the radio, and a formation flash shows they heard it
    if (c.order && friendly && this.wingmen.length) {
      const bot = this.wingmen.find((b) => b.alive) || this.wingmen[0];
      setTimeout(() => {
        if (w.over || !w.running) return;
        const line = c.ack[(Math.random() * c.ack.length) | 0];
        this.add(bot.tag, line, TEAMS[bot.team].rgb, false);
        if (w.game.radio && mine) w.game.radio.sayRaw(voiceFor(bot), line, 'normal', bot.tag);
      }, 650);
      for (const b of this.wingmen) if (b.alive) w.vfx.ring(b.x, b.y, 8, 40, 0.4, TEAMS[b.team].rgb, 3);
    }
    // every command has its own sound, so you know what was called without looking
    w.realAudio.sfx('c_' + id);
    w.vibrate && w.vibrate(c.order ? [18, 30, 18] : 14);
    // the call goes out over the radio in the caller's own voice: yours when you press it,
    // your friend's (a different voice) when it arrives over the network
    if (w.game.radio && (friendly || !c.order)) {
      if (mine && !fromNet) w.game.radio.sayRaw('you', c.say, 'normal', (w.game.save.data.battle.name || 'YOU').toUpperCase());
      else if (fromNet) w.game.radio.sayRaw(f.remote ? 'wing' : voiceFor(f), c.say, 'normal', f.tag);
    }
    if (mine) { if (c.order) this.myOrders++; w.game.analytics.track('squad_comm', { id, online: !!w.sync }); }
    return true;
  }
  chat(f, text, fromNet = false) {
    const w = this.w; text = cleanChat(text);
    if (!text || !f) return false;
    if (!fromNet) { if (this.chatT > 0) return false; this.chatT = 1; if (w.sync) w.sync.net.send({ t: 'ct', from: w.fighters.indexOf(f), text }); }
    this.add(f.human ? 'YOU' : f.tag, text, TEAMS[f.team].rgb, f.human);
    w.realAudio.sfx(f.human ? 'chirpYou' : 'comm');
    if (fromNet && w.game.radio) w.game.radio.sayRaw('wing', text, 'normal', f.tag);
    return true;
  }
  /** Teammate saved you (or you saved them): a big social moment. */
  saved(saver, savedF) {
    const w = this.w, me = w.humans[0];
    const txt = saver === me ? `YOU SAVED ${savedF.tag}` : savedF === me ? `SAVED BY ${saver.tag}!` : `${saver.tag} SAVED ${savedF.tag}`;
    w.game.battleHud.callout(txt);
    w.realAudio.sfx('allyScore');
  }
  _facing(f) {
    let best = null, bs = 1e9;
    for (const o of this.w.fighters) {
      if (!o.alive || o.team === f.team) continue;
      const d = Math.hypot(o.x - f.x, o.y - f.y), err = Math.abs(angDiff(f.a, Math.atan2(o.y - f.y, o.x - f.x)));
      if (d < 1100 && err < 0.9) { const s = d + err * 500; if (s < bs) { bs = s; best = o; } }
    }
    return best;
  }
  _ping(x, y, team, by, target, life) {
    this.pings = this.pings.filter((p) => p.by !== by);
    this.pings.push({ x, y, team, by, target, t: 0, life });
  }
  add(who, text, rgb, mine) {
    this.log.push({ who, text, rgb, mine, t: 6 });
    if (this.log.length > 4) this.log.shift();
    this.renderLog();
  }
  update(dt) {
    this.coolT -= dt; this.chatT -= dt;
    for (const p of this.pings) { p.t += dt; if (p.target && p.target.alive) { p.x = p.target.x; p.y = p.target.y; } }
    this.pings = this.pings.filter((p) => p.t < p.life && (!p.target || p.target.alive));
    let dirty = false;
    for (const l of this.log) { l.t -= dt; if (l.t <= 0) dirty = true; }
    if (dirty) { this.log = this.log.filter((l) => l.t > 0); this.renderLog(); }
    // an order fades once its target is gone
    const w = this.w;
    for (let i = 0; i < 2; i++) { const o = w.orders && w.orders[i]; if (o && o.mode === 'focus' && (!o.target || !o.target.alive)) w.orders[i] = null; }
  }
  renderLog() {
    if (!this.el) return;
    this.el.innerHTML = this.log.map((l) => `<div class="cm ${l.mine ? 'me' : ''}" style="--c:${l.rgb}"><b>${esc(l.who)}</b> ${esc(l.text)}</div>`).join('');
  }
  /** World-space markers: pings, focus target, formation links. */
  render(ctx, cam) {
    const w = this.w, me = w.humans[0], s = 1 / cam.z;
    if (!me) return;
    for (const p of this.pings) {
      if (p.team !== me.team) continue;
      const k = 1 - p.t / p.life, pulse = (p.t * 1.6) % 1;
      ctx.save(); ctx.translate(p.x, p.y);
      ctx.strokeStyle = `rgba(255,214,90,${0.9 * k})`; ctx.lineWidth = 2.5 * s;
      ctx.beginPath(); ctx.arc(0, 0, (26 + pulse * 40) * s, 0, Math.PI * 2); ctx.globalAlpha = 1 - pulse; ctx.stroke(); ctx.globalAlpha = 1;
      ctx.rotate(Math.PI / 4); ctx.strokeRect(-14 * s, -14 * s, 28 * s, 28 * s); ctx.rotate(-Math.PI / 4);
      ctx.rotate(-VIEW.rot); ctx.fillStyle = `rgba(255,214,90,${k})`; ctx.font = `bold ${Math.round(12 * s)}px "Bebas Neue", Impact, sans-serif`; ctx.textAlign = 'center';
      ctx.fillText(p.target ? (w.orders[me.team] && w.orders[me.team].target === p.target ? 'FOCUS' : 'MARKED') : 'HERE', 0, -24 * s);
      ctx.restore();
    }
    const o = w.orders && w.orders[me.team];
    if (o && o.mode === 'form') {
      ctx.save(); ctx.strokeStyle = 'rgba(120,220,255,0.35)'; ctx.lineWidth = 1.5 * s; ctx.setLineDash([6 * s, 8 * s]);
      for (const b of this.wingmen) if (b.alive && b.inFormation) { ctx.beginPath(); ctx.moveTo(o.leader.x, o.leader.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      ctx.restore();
    }
  }
  /** Off-screen pings get an edge arrow (screen space). */
  renderEdge(ctx, cam, vw, vh) {
    const me = this.w.humans[0]; if (!me) return;
    for (const p of this.pings) {
      if (p.team !== me.team) continue;
      const [ox, oy] = this.w._toScreen(cam, p.x, p.y), sx = ox + vw / 2, sy = oy + vh / 2;
      if (sx > 20 && sx < vw - 20 && sy > 20 && sy < vh - 20) continue;
      const a = Math.atan2(sy - vh / 2, sx - vw / 2), r = Math.min(vw, vh) / 2 - 34;
      const x = vw / 2 + Math.cos(a) * Math.min(r * 1.6, vw / 2 - 30), y = vh / 2 + Math.sin(a) * Math.min(r, vh / 2 - 30);
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      ctx.fillStyle = 'rgba(255,214,90,0.95)'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-6, -8); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }
  /** The order currently active for your team, for the HUD chip. */
  activeOrder() { const me = this.w.humans[0], o = me && this.w.orders && this.w.orders[me.team]; return o ? COMMS_BY_ID[o.mode].short + (o.leader === me ? '' : ` · ${o.leader.tag}`) : ''; }
}
