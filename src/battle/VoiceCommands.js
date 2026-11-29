// Voice mode for squad comms: say "form up", "cover me", "focus target"... and it happens.
// Uses the browser's built-in speech recognition (Chrome, Edge, Android Chrome, Safari 17+).
// Nothing is recorded or sent anywhere by the game; the browser handles recognition.
const PHRASES = [
  ['focus', /\b(focus|attack( my)? target|engage|hit (my|that) target|take (him|it) (out|down))\b/],
  ['cover', /\b(cover( me)?|protect me|watch my (six|back)|help me out)\b/],
  ['form', /\b(form( up)?|formation|regroup|on me|rally)\b/],
  ['free', /\b(free( hunt)?|break|weapons free|go hunt)\b/],
  ['nice', /\b(nice|good shot|great shot|good kill)\b/],
  ['thanks', /\b(thanks|thank you|cheers)\b/],
  ['help', /\b(need help|mayday|help)\b/],
  ['omw', /\b(on my way|coming|omw)\b/],
  ['ping', /\b(mark|ping|enemy (there|here)|spotted)\b/],
];
export function matchCommand(text) {
  const t = String(text || '').toLowerCase();
  for (const [id, re] of PHRASES) if (re.test(t)) return id;
  return null;
}

export class VoiceCommands {
  constructor(onCommand, onState) {
    this.onCommand = onCommand; this.onState = onState;
    const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    this.supported = !!SR; this.on = false; this.rec = null; this.SR = SR;
  }
  toggle() { return this.on ? this.stop() : this.start(); }
  start() {
    if (!this.supported || this.on) return false;
    const rec = this.rec = new this.SR();
    rec.continuous = true; rec.interimResults = true; rec.lang = navigator.language && /^en/.test(navigator.language) ? navigator.language : 'en-US';
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i], txt = r[0].transcript;
        const id = matchCommand(txt);
        // act on interim results too, so commands land fast; lock out repeats briefly
        if (id && (r.isFinal || r[0].confidence === 0 || r[0].confidence > 0.5) && performance.now() - (this.lastAt || 0) > 1200) {
          this.lastAt = performance.now(); this.onCommand(id, txt.trim());
        }
      }
    };
    rec.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { this.on = false; this.onState('denied'); } };
    rec.onend = () => { if (this.on) { try { rec.start(); } catch (_) { this.on = false; this.onState('off'); } } };
    try { rec.start(); this.on = true; this.onState('on'); } catch (_) { this.on = false; this.onState('off'); }
    return this.on;
  }
  stop() { this.on = false; try { this.rec && this.rec.stop(); } catch (_) {} this.onState('off'); return false; }
}
