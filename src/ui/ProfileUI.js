// Pilot profile: call sign (with a pilot-style name generator) and an avatar editor.
// The avatar is the same chibi pilot the radio uses, so it fits the game's look,
// and it appears on the main menu and in online lobbies.
import { pilotSVG } from '../story/PilotFigure.js';

const ADJ = ['IRON', 'NEON', 'GHOST', 'STORM', 'SOLAR', 'SILENT', 'RED', 'CRIMSON', 'ARCTIC', 'VOLT', 'NOVA', 'ROGUE', 'COBALT', 'BLAZE', 'SHADOW', 'TITAN'];
const NOUN = ['VIPER', 'RAVEN', 'FALCO', 'HAWKEYE', 'JACKAL', 'MAVERIK', 'SABRE', 'COMET', 'HORNET', 'BANSHEE', 'TALON', 'RAPTOR', 'MUSTANG', 'WRAITH', 'NOMAD', 'ORBIT'];
const SOLO = ['ACE', 'BLITZ', 'DUSTY', 'JINX', 'ROOK', 'SPARKY', 'TORQUE', 'ZULU', 'ECHO', 'KILO', 'PIXEL', 'BINGO'];
export function randomCallSign() {
  const r = (a) => a[(Math.random() * a.length) | 0];
  const s = Math.random() < 0.65 ? r(ADJ) + ' ' + r(NOUN) : r(SOLO) + '-' + (10 + ((Math.random() * 89) | 0));
  return s.slice(0, 12);
}
export const cleanCallSign = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9 _.-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12);

const OPTS = {
  skin: ['#F2C9A6', '#E0B38E', '#D9A27A', '#C98D63', '#A8704C', '#7A4E33'],
  helmet: ['#2E5E6E', '#7A4A2A', '#4F5B3A', '#1F7A80', '#5A2F6E', '#B33A3A', '#E0E4E8', '#1C1C22'],
  jacket: ['#24384F', '#6B3E26', '#5A4A32', '#2F4A5C', '#3A2A4A', '#4A4F57'],
  lens: ['#7FE0D8', '#9FE3FF', '#FFB347', '#FF5E5E', '#B98CFF', '#3C6E58'],
  badge: ['#FFD24A', '#3D8BFF', '#E23B3F', '#5AE6D7', '#B98CFF', '#FFFFFF'],
};
const EXTRA = [['none', 'NONE'], ['headset', 'HEADSET'], ['mustache', 'MOUSTACHE'], ['grin', 'GRIN'], ['visor', 'VISOR']];
export const DEFAULT_AVATAR = { skin: '#E0B38E', helmet: '#1F7A80', jacket: '#2F4A5C', lens: '#9FE3FF', badge: '#FFD24A', goggles: 'up', extra: 'headset', decal: true };
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return `#${[f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('')}`; };
/** Full look for pilotSVG from the saved avatar. */
export function avatarLook(a) {
  a = { ...DEFAULT_AVATAR, ...(a || {}) };
  return { ...a, skinD: shade(a.skin, 0.84), helmetD: shade(a.helmet, 0.72), jacketD: shade(a.jacket, 0.72), collar: '#E9E2D2' };
}
export function avatarSVG(a) { return pilotSVG('me', avatarLook(a)); }
export function cleanAvatar(a) {
  const o = { ...DEFAULT_AVATAR };
  if (!a || typeof a !== 'object') return o;
  for (const k of Object.keys(OPTS)) if (OPTS[k].includes(a[k])) o[k] = a[k];
  if (a.goggles === 'up' || a.goggles === 'down') o.goggles = a.goggles;
  if (EXTRA.some((e) => e[0] === a.extra)) o.extra = a.extra;
  o.decal = a.decal !== false;
  return o;
}

export class ProfileUI {
  constructor(ui) {
    this.ui = ui; const game = this.game = ui.game;
    const sw = (k) => `<div class="pr-row"><span>${k.toUpperCase()}</span><div class="pr-sw">${OPTS[k].map((c) => `<button data-act="prset" data-k="${k}" data-v="${c}" style="--c:${c}" aria-label="${k} ${c}"></button>`).join('')}</div></div>`;
    this.el = ui.addModal('profile', `<h3>PILOT PROFILE</h3>
      <div class="pr-top"><div class="pr-av js-prav"></div>
        <div class="pr-name"><label>CALL SIGN</label><div class="pr-in"><input class="js-prname" maxlength="12" autocomplete="off" spellcheck="false" aria-label="Call sign"><button class="btn small teal" data-act="prroll" aria-label="Random call sign">🎲</button></div>
        <div class="pr-sugg js-prsugg"></div></div></div>
      <div class="pr-edit">${sw('skin')}${sw('helmet')}${sw('jacket')}${sw('lens')}${sw('badge')}
        <div class="pr-row"><span>GOGGLES</span><div class="pr-chips"><button data-act="prset" data-k="goggles" data-v="up">UP</button><button data-act="prset" data-k="goggles" data-v="down">ON</button></div></div>
        <div class="pr-row"><span>EXTRA</span><div class="pr-chips">${EXTRA.map(([v, l]) => `<button data-act="prset" data-k="extra" data-v="${v}">${l}</button>`).join('')}</div></div>
        <div class="pr-row"><span>HELMET WING</span><div class="pr-chips"><button data-act="prset" data-k="decal" data-v="1">ON</button><button data-act="prset" data-k="decal" data-v="0">OFF</button></div></div>
      </div>
      <div class="row"><button class="btn white small" data-act="prrandom">RANDOMISE LOOK</button><button class="btn" data-act="prsave">SAVE PILOT</button></div>`);
    this.nameIn = this.el.querySelector('.js-prname');
    this.nameIn.addEventListener('input', () => { const v = cleanCallSign(this.nameIn.value); if (v !== this.nameIn.value.toUpperCase().trim() || v.length > 12) this.nameIn.value = v; });
    this.nameIn.addEventListener('keydown', (e) => e.stopPropagation());
    ui.on('profile', () => this.open());
    ui.on('prroll', () => { this.nameIn.value = randomCallSign(); this._sugg(); });
    ui.on('prsugg', (el) => { this.nameIn.value = el.dataset.v; });
    ui.on('prset', (el) => { const k = el.dataset.k; this.draft[k] = k === 'decal' ? el.dataset.v === '1' : el.dataset.v; this.render(); });
    ui.on('prrandom', () => { for (const k of Object.keys(OPTS)) this.draft[k] = OPTS[k][(Math.random() * OPTS[k].length) | 0]; this.draft.extra = EXTRA[(Math.random() * EXTRA.length) | 0][0]; this.draft.goggles = Math.random() < 0.5 ? 'up' : 'down'; this.render(); });
    ui.on('prsave', () => this.save());
  }
  open(first = false) {
    const d = this.game.save.data;
    this.first = first;
    this.draft = { ...cleanAvatar(d.meta.avatar) };
    this.nameIn.value = d.battle.name || (first ? randomCallSign() : '');
    this._sugg(); this.render();
    this.ui.openModal('profile');
  }
  _sugg() { this.el.querySelector('.js-prsugg').innerHTML = [0, 1, 2].map(() => { const n = randomCallSign(); return `<button data-act="prsugg" data-v="${n}">${n}</button>`; }).join(''); }
  render() {
    this.el.querySelector('.js-prav').innerHTML = avatarSVG(this.draft);
    for (const b of this.el.querySelectorAll('[data-act=prset]')) { const k = b.dataset.k, v = k === 'decal' ? (this.draft.decal ? '1' : '0') : this.draft[k]; b.classList.toggle('on', b.dataset.v === v); }
  }
  save() {
    const d = this.game.save.data, name = cleanCallSign(this.nameIn.value);
    if (name.length < 2) { this.ui.toast('Pick a call sign (2+ letters)', 'bad'); return; }
    d.battle.name = name; d.meta.avatar = cleanAvatar(this.draft); d.meta.profileSet = true;
    this.game.save.save();
    this.ui.closeModal('profile');
    this.ui.toast(`Welcome aboard, ${name}`, 'good');
    this.game.analytics.track('profile_saved', { first: !!this.first });
    if (this.ui.menu.refresh) this.ui.menu.refresh();
  }
}
