// Team Battle screens: setup (pilot, battleground, skill, invite link), the
// in-battle HUD, pause and the results scoreboard (with friend challenges).
import { ic } from '../art/Icons.js';
import { fmt, formatTime } from '../core/utils.js';
import { MAPS, DIFFICULTY, BATTLE, TEAMS, MODES, SIZES } from '../battle/battleData.js';
import { AIRCRAFT_BY_ID } from '../data/aircraft.js';
import { primaryName, FIRE_MODES } from '../systems/Keybinds.js';
import { makeInvite } from '../battle/Invite.js';
import { OnlineUI } from './OnlineUI.js';
import { copyText } from './copy.js';
import { COMMS, COMMS_BY_ID } from '../battle/Tactics.js';
import { VoiceCommands } from '../battle/VoiceCommands.js';
import { shareCard } from './ShareCard.js';

export class BattleUI {
  constructor(ui) {
    this.ui = ui; const game = this.game = ui.game;
    // ---------- setup ----------
    this.setup = ui.addScreen('bsetup', `
      <div class="head"><button class="ibtn" data-act="menu-back" aria-label="Back">${ic('back')}</button><h2>TEAM BATTLE</h2></div>
      <div class="scroll bs-body">
        <div class="bs-challenge card js-chal"></div>
        <div class="bs-online js-onbar" style="display:none"></div>
        <div class="bs-pilot card">
          <label class="bs-name"><span>PILOT</span><input class="js-name" maxlength="12" placeholder="Your call sign" autocomplete="off" spellcheck="false"></label>
          <div class="bs-plane js-plane"></div>
        </div>
        <div class="bs-label">MODE</div>
        <div class="bs-seg bs-size js-mode"><button data-act="bmode" data-id="team">TEAM BATTLE<small>Squad vs squad, 4 min</small></button><button data-act="bmode" data-id="survival">SURVIVAL<small>Solo vs growing waves</small></button></div>
        <div class="bs-label">BATTLEGROUND</div>
        <div class="bs-lockmsg">Your friend is hosting: they pick the battleground, squad size and skill.</div>
        <div class="bs-maps">${Object.values(MAPS).map((m) => `<button class="bs-map m-${m.id}" data-act="bmap" data-id="${m.id}"><b>${m.name}</b><span>${m.sub}</span></button>`).join('')}</div>
        <div class="bs-label js-sizel">SQUAD SIZE</div>
        <div class="bs-seg bs-size js-size">${Object.entries(SIZES).map(([id, z]) => `<button data-act="bsize" data-id="${id}">${z.name}<small>${z.sub}</small></button>`).join('')}</div>
        <div class="bs-label">ENEMY SKILL</div>
        <div class="bs-seg js-diff">${Object.entries(DIFFICULTY).map(([id, d]) => `<button data-act="bdiff" data-id="${id}">${d.name}</button>`).join('')}</div>
        <div class="bs-label">VIEW</div>
        <div class="bs-seg bs-size js-view"><button data-act="bview" data-id="chase">CHASE CAM<small>Behind your jet, cinematic</small></button><button data-act="bview" data-id="top">TACTICAL<small>North-up, see the whole fight</small></button></div>
        <div class="bs-label">FIRING</div>
        <div class="bs-seg bs-size js-fire"><button data-act="bfire" data-id="auto">AUTO<small>Guns shoot when lined up</small></button><button data-act="bfire" data-id="hold">MANUAL<small>Hold FIRE to shoot</small></button></div>
        <div class="bs-rules card">
          <div><b>${formatTime(BATTLE.ROUND_TIME)}</b><span>round</span></div>
          <div><b class="js-kt">14</b><span>kills to win</span></div>
          <div><b class="js-sq">3v3</b><span class="js-sqs">you + 2 wingmen</span></div>
        </div>
        <div class="bs-help js-help"></div>
      </div>
      <div class="bs-foot">
        <div class="bs-row">
          <button class="btn white small" data-act="controls">${ic('gear')}CONTROLS</button>
          <button class="btn teal small" data-act="binvite">${ic('plane')}PLAY WITH A FRIEND</button>
        </div>
        <button class="btn play bs-go" data-act="bfight">FIGHT!<small class="js-gosub"></small></button>
      </div>`);
    ui.on('menu-back', () => { this.challenge = null; game.enterMenu(); });
    ui.on('bmap', (el) => { this.cfg.map = el.dataset.id; this._saveCfg(); this.refreshSetup(); });
    ui.on('bdiff', (el) => { this.cfg.difficulty = el.dataset.id; this._saveCfg(); this.refreshSetup(); });
    ui.on('bmode', (el) => { if (this.online.net.connected) { ui.toast('Survival is a solo mode. Leave the room to play it.'); return; } this.cfg.mode = el.dataset.id; this._saveCfg(); this.refreshSetup(); });
    ui.on('bsize', (el) => { this.cfg.size = +el.dataset.id; this._saveCfg(); this.refreshSetup(); });
    ui.on('bview', (el) => { this.cfg.view = el.dataset.id; this._saveCfg(); this.refreshSetup(); });
    ui.on('bfight', () => {
      this._saveCfg();
      const net = this.online.net;
      if (net.connected && net.isHost) this.online.start();
      else if (net.connected) ui.toast('The host starts the battle. Hang tight!');
      else game.startBattle(this._cfg());
    });
    ui.on('binvite', () => this.online.open());
    ui.on('bhangar', () => { ui.returnTo = 'bsetup'; ui.hangar.open('stats'); });
    const name = this.setup.querySelector('.js-name');
    name.addEventListener('input', () => {
      const v = name.value.toUpperCase().replace(/[^A-Z0-9 _.-]/g, '').slice(0, 12);
      if (v !== name.value) name.value = v;
      game.save.data.battle.name = v.trim(); game.save.save();
    });
    name.addEventListener('keydown', (e) => { if (e.key === 'Enter') name.blur(); });

    // ---------- HUD ----------
    const el = this.hud = ui.addScreen('battle', `
      <div class="bt-top">
        <div class="bt-score">
          <div class="tm blue"><b class="js-s0">0</b><span>BLUE</span></div>
          <div class="bt-mid"><div class="bt-time js-time">2:30</div><div class="bt-goal js-goal"></div></div>
          <div class="tm red"><span>RED</span><b class="js-s1">0</b></div>
        </div>
        <div class="bt-bars"><i class="b0 js-bar0"></i><i class="b1 js-bar1"></i></div>
        <div class="bt-zone js-zone"></div>
      </div>
      <button class="hud-pause bt-pause" data-act="bpause" aria-label="Pause">${ic('pause')}</button>
      <button class="bt-viewbtn" data-act="bview3d" aria-label="Switch view"><b class="js-vlabel">VIEW</b></button>
      <canvas class="bt-map js-map" width="160" height="160"></canvas>
      <div class="bt-feed js-feed"></div>
      <div class="bt-comms js-comms" aria-live="polite"></div>
      <div class="bt-order js-order"></div>
      <div class="bt-dock js-dock">
        <button class="dk js-commsbtn" data-act="bcomms" aria-label="Squad comms">${ic('chat')}<em>COMMS</em></button>
        <button class="dk js-mic" data-act="bmic" aria-label="Voice commands">${ic('mic')}<i></i><em>VOICE</em></button>
        <button class="dk fm js-fmbtn" data-act="bfiremode" aria-label="Switch fire mode">${ic('crosshair')}<em class="js-fmtxt">AUTO</em></button>
      </div>
      <div class="bt-heard js-heard"></div>
      <div class="bt-wheel js-wheel">${COMMS.map((c) => `<button data-act="bcomm" data-id="${c.id}" class="${c.order ? 'ord' : ''}"><i>${c.key}</i>${c.label}</button>`).join('')}<button data-act="bchatopen" class="chatb js-chatb"><i>↵</i>TYPE A MESSAGE</button></div>
      <form class="bt-chat js-chat"><input maxlength="60" placeholder="Message your squad (Enter to send, Esc to cancel)" aria-label="Chat message" autocomplete="off"></form>
      <div class="bt-panel js-panel">
        <div class="bp-name js-pn">YOU</div>
        <div class="bp-row">${ic('heart')}<div class="bp-bar hp"><i class="js-hp"></i></div></div>
        <div class="bp-row gun">${ic('crosshair')}<div class="bp-bar heat"><i class="js-heat"></i></div><b class="js-ammo">180</b></div>
        <div class="bp-row">${ic('missile')}<span class="pips js-mp"></span>${ic('flare')}<span class="pips fl js-fp"></span></div>
        <div class="bp-row r-sh">${ic('shield')}<div class="bp-bar sh"><i class="js-sh"></i></div></div>
        <div class="bp-row r-bst">${ic('boost')}<div class="bp-bar bst"><i class="js-bst"></i></div></div>
      </div>
      <div class="banner js-bbanner"><div class="b1"></div><div class="b2"></div></div>
      <div class="bt-count js-count"></div>
      <div class="bt-call js-call"></div>
      <div class="hint js-bhint"><span></span></div>
      <div class="bt-down js-down"><b></b><span></span></div>
      <div class="warn js-bwarn">MISSILE LOCK</div>
      <div class="bt-help js-ihelp"></div>
      <div class="bt-keys js-keys"></div>
      <div class="bt-ctl js-ctl">
        <div class="joy-zone js-bzone"><div class="joy js-bjoy"><div class="knob js-bknob"></div></div><span class="joy-tip">DRAG TO STEER</span></div>
        <div class="bt-acts">
          <button class="act fire js-bfire" aria-label="Fire">${ic('crosshair')}<span class="mode js-fmode">AUTO</span></button>
          <button class="act missile js-bmissile" aria-label="Missile">${ic('missile')}<span class="cnt">4</span></button>
          <button class="act shieldb js-bshield" aria-label="Shield">${ic('shield')}</button>
          <button class="act boost js-bboost" aria-label="Boost">${ic('boost')}</button>
          <button class="act flare js-bflare" aria-label="Flares">${ic('flare')}<span class="cnt">3</span></button>
        </div>
      </div>`);
    const q = (s) => el.querySelector(s);
    this.n = { s0: q('.js-s0'), s1: q('.js-s1'), time: q('.js-time'), goal: q('.js-goal'), bar0: q('.js-bar0'), bar1: q('.js-bar1'), zone: q('.js-zone'),
      map: q('.js-map'), feed: q('.js-feed'), banner: q('.js-bbanner'), count: q('.js-count'), hint: q('.js-bhint'), warn: q('.js-bwarn'), help: q('.js-ihelp'),
      call: q('.js-call'), down: q('.js-down'), ctl: q('.js-ctl'), keys: q('.js-keys'), fmode: q('.js-fmode') };
    this.p = { name: q('.js-pn'), hp: q('.js-hp'), heat: q('.js-heat'), ammo: q('.js-ammo'), mp: q('.js-mp'), fp: q('.js-fp'), bst: q('.js-bst'), sh: q('.js-sh'),
      fire: q('.js-bfire'), missile: q('.js-bmissile'), boost: q('.js-bboost'), flare: q('.js-bflare'), shield: q('.js-bshield') };
    this.mapCtx = this.n.map.getContext('2d');
    game.battle.input.bindTouch({ zone: q('.js-bzone'), base: q('.js-bjoy'), knob: q('.js-bknob'),
      fire: this.p.fire, missile: this.p.missile, boost: this.p.boost, flare: this.p.flare, shield: this.p.shield });
    ui.on('bpause', () => game.pause());
    ui.on('bview3d', () => { if (game.battle.running && !game.battle.over) game.battle.toggleView(); });
    // one tap switches between auto fire (guns shoot when a target is lined up) and manual (hold to fire)
    ui.on('bfiremode', () => this.cycleFireMode());
    ui.on('bfire', (el) => { this.cfgFire(el.dataset.id); });

    // ---------- pause ----------
    ui.addScreen('bpause', `<div class="panel card bpp"><div class="kicker js-bpk">TEAM BATTLE</div><h3 class="res-title">PAUSED</h3>
      <p class="js-bpo" style="text-align:center;font-size:.76em;color:var(--ink-soft);margin:.3em 0 0"></p>
      <div class="stack bpp-btns">
        <button class="btn" data-act="resume">${ic('play')}RESUME</button>
        <button class="btn white" data-act="brestart">${ic('replay')}RESTART</button>
        <button class="btn white" data-act="controls">${ic('gear')}CONTROLS</button>
        <button class="btn white" data-act="pause-settings">${ic('sound')}SETTINGS</button>
        <button class="btn white" data-act="quit">${ic('home')}MAIN MENU</button>
      </div></div>`, 'overlay');
    ui.on('brestart', () => { if (this.online.net.connected) this.online.again(); else game.startBattle(this._cfg()); });

    // ---------- results ----------
    ui.addScreen('bresult', `<div class="panel card bres">
      <div class="kicker js-rk"></div>
      <div class="res-title js-rt">VICTORY</div>
      <div class="bres-score"><span class="blue js-r0">0</span><i>-</i><span class="red js-r1">0</span></div>
      <div class="bres-vs js-rvs"></div>
      <div class="bres-me js-rme"></div>
      <div class="bres-board js-board"></div>
      <div class="res-note js-rnote"></div>
      <div class="row" style="display:flex;gap:.6em;margin-top:.8em">
        <button class="btn white small" data-act="bsetup" style="flex:1">${ic('gear')}CHANGE</button>
        <button class="btn" data-act="brestart" style="flex:1.6">${ic('replay')}PLAY AGAIN</button>
      </div>
      <div class="row" style="display:flex;gap:.6em;margin-top:.6em">
        <button class="btn gold small js-bshare" data-act="bshare" style="flex:1">${ic('star')}SHARE RESULT</button>
        <button class="btn teal small" data-act="bchallenge" style="flex:1">${ic('plane')}CHALLENGE</button>
      </div>
      <div style="text-align:center"><button class="link" data-act="quit" style="color:var(--ink-soft)">Main menu</button></div></div>`, 'overlay');
    ui.on('bsetup', () => { this.online.toSetup(); this.openSetup(); });
    ui.on('bchallenge', () => this.share(this.lastResult));
    ui.on('bshare', () => this.shareResult(this.lastResult));

    // ---------- share link ----------
    ui.addModal('invite', `<h3 class="js-ivt">INVITE A FRIEND</h3><p class="js-ivx"></p>
      <input class="iv-link js-ivl" readonly>
      <p class="iv-note js-ivn"></p>
      <div class="row"><button class="btn white small" data-act="invite-close">CLOSE</button><button class="btn small teal js-ivc" data-act="invite-copy">COPY LINK</button></div>`);
    ui.on('invite-close', () => ui.closeModal('invite'));
    ui.on('invite-copy', () => this._copy());

    const d = game.save.data.battle;
    this.cfg = { map: 'desert', difficulty: 'normal', size: 3, view: 'chase', ...(d && d.cfg) };
    this.challenge = null;
    this.c = {};
    this.hintT = 0; this.mapT = 0;
    this.online = new OnlineUI(game, ui, this);
  }

  _cfg() { return { mode: this.online && this.online.net.connected ? 'team' : (this.cfg.mode || 'team'), map: this.cfg.map, difficulty: this.cfg.difficulty, size: this.cfg.size, view: this.cfg.view, challenge: this.challenge }; }
  _saveCfg() { const d = this.game.save.data; d.battle.cfg = { mode: this.cfg.mode || 'team', map: this.cfg.map, difficulty: this.cfg.difficulty, size: this.cfg.size, view: this.cfg.view }; this.game.save.save(); }
  pilotName() { return this.game.save.data.battle.name || 'A PILOT'; }

  // ---- setup ----------------------------------------------------------------------
  /** Opens setup; `challenge` (from an invite link) presets the battleground and shows the target. */
  openSetup(challenge) {
    if (challenge) {
      this.challenge = challenge;
      if (MAPS[challenge.m]) this.cfg.map = challenge.m;
      if (DIFFICULTY[challenge.d]) this.cfg.difficulty = challenge.d;
      if (SIZES[challenge.z]) this.cfg.size = challenge.z;
    }
    this.game.enterBattleSetup();
    this.refreshSetup();
    this.ui.show('bsetup');
  }
  refreshSetup() {
    if (this.online) { this.online.pushLobby(); this.online.refreshBar(); }
    const s = this.setup, g = this.game, touch = this._touch();
    // a guest in a friend's room sees (and fights on) the host's choices
    const on = this.online, hostCfg = on && on.net.isGuest && on.net.connected ? on.hostCfg : null;
    const cfg = hostCfg ? { ...this.cfg, map: MAPS[hostCfg.map] ? hostCfg.map : 'desert', size: SIZES[hostCfg.size] ? +hostCfg.size : 3, difficulty: DIFFICULTY[hostCfg.difficulty] ? hostCfg.difficulty : 'normal' } : this.cfg;
    s.classList.toggle('bs-locked', !!hostCfg);
    for (const b of s.querySelectorAll('.bs-map')) b.classList.toggle('on', b.dataset.id === cfg.map);
    for (const b of s.querySelectorAll('.js-diff button')) b.classList.toggle('on', b.dataset.id === cfg.difficulty);
    for (const b of s.querySelectorAll('.js-size button')) b.classList.toggle('on', +b.dataset.id === +cfg.size);
    const mode = cfg.mode || 'team';
    for (const b of s.querySelectorAll('.js-mode button')) b.classList.toggle('on', b.dataset.id === mode);
    const solo = mode === 'survival';
    s.querySelector('.js-gosub').textContent = `${solo ? 'SURVIVAL' : `${cfg.size}v${cfg.size}`} · ${MAPS[cfg.map].name} · ${DIFFICULTY[cfg.difficulty].name}`;
    s.querySelector('.js-size').style.display = s.querySelector('.js-sizel').style.display = solo ? 'none' : '';
    for (const b of s.querySelectorAll('.js-view button')) b.classList.toggle('on', b.dataset.id === cfg.view);
    this._fireUI();
    s.querySelector('.js-kt').textContent = solo ? '∞' : SIZES[cfg.size].killTarget;
    s.querySelector('.js-kt').nextElementSibling.textContent = solo ? 'waves' : 'kills to win';
    s.querySelector('.js-kt').parentElement.previousElementSibling.firstChild.textContent = solo ? '10:00' : formatTime(BATTLE.ROUND_TIME);
    s.querySelector('.js-sq').textContent = solo ? 'SOLO' : `${cfg.size}v${cfg.size}`;
    s.querySelector('.js-sqs').textContent = solo ? '3 lives' : `you + ${cfg.size - 1} wingm${cfg.size === 2 ? 'an' : 'en'}`;
    s.querySelector('.js-name').value = g.save.data.battle.name || '';
    const keys = g.save.data.settings.keys, fm = FIRE_MODES[g.save.data.settings.fireMode];
    s.querySelector('.js-help').innerHTML = touch
      ? `<b>Drag on the left</b> to steer. Fire mode: <b>${fm.name}</b>. Shield blocks every hit for ${BATTLE.SHIELD_TIME} s.`
      : `<b>${primaryName(keys, 'up')}${primaryName(keys, 'left')}${primaryName(keys, 'down')}${primaryName(keys, 'right')}</b> steer · <b>${primaryName(keys, 'fire')}</b> fire (${fm.name.toLowerCase()}) · <b>${primaryName(keys, 'missile')}</b> missile · <b>${primaryName(keys, 'shield')}</b> shield · <b>${primaryName(keys, 'boost')}</b> boost · <b>${primaryName(keys, 'flare')}</b> flares`;
    const a = AIRCRAFT_BY_ID[g.save.data.selected];
    s.querySelector('.js-plane').innerHTML = `Flying <b>${a.name}</b> <button class="link" data-act="bhangar">change</button>`;

    const ch = s.querySelector('.js-chal'), c = this.challenge;
    ch.style.display = c ? '' : 'none';
    if (c) {
      ch.innerHTML = c.k >= 0
        ? `<div class="kicker">CHALLENGE</div><b>${esc(c.n)}</b> shot down <b>${c.k}</b> on <b>${(MAPS[c.m] || MAPS.desert).name}</b> (${(DIFFICULTY[c.d] || DIFFICULTY.normal).name}). Beat it!`
        : `<div class="kicker">INVITE</div><b>${esc(c.n)}</b> wants you on <b>${(MAPS[c.m] || MAPS.desert).name}</b> (${(DIFFICULTY[c.d] || DIFFICULTY.normal).name}). Same battle, then compare scores.`;
    }
  }
  _touch() { return this.game.input.usedTouch || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches); }

  // ---- invite / challenge link ------------------------------------------------------
  share(result) {
    const me = result && result.board.find((b) => b.human);
    const inv = makeInvite({ n: this.pilotName(), m: result ? result.mapId : this.cfg.map, d: result ? result.difficulty : this.cfg.difficulty, k: me ? me.kills : -1, w: result && result.winner === 0 ? 1 : 0, z: result ? result.size : this.cfg.size });
    const $ = (s) => this.ui.$(s);
    $('.js-ivt').textContent = result ? 'CHALLENGE A FRIEND' : 'INVITE A FRIEND';
    $('.js-ivx').textContent = result
      ? `Your friend gets the same battleground and skill level, and has to beat your ${me.kills} kill${me.kills === 1 ? '' : 's'}.`
      : 'Your friend opens the link and lands in the same battle setup. Each of you flies one jet; compare scores after the round.';
    $('.js-ivl').value = inv.url;
    $('.js-ivn').textContent = inv.local ? 'This copy of the game is opened from a file, so the link only works on this device. Put the game online (Netlify / Vercel / GitHub Pages) and the same button gives a link anyone can open.' : '';
    this._invite = inv;
    this.ui.openModal('invite');
    if (navigator.share && !inv.local) navigator.share({ title: 'Sky Strike', text: inv.text, url: inv.url }).catch(() => {});
  }
  async shareResult(r) {
    if (!r) return;
    const btn = this.ui.$('.js-bshare'), me = r.board.find((b) => b.human);
    const inv = makeInvite({ n: this.pilotName(), m: r.mapId, d: r.difficulty, k: me ? me.kills : -1, w: r.winner === 0 ? 1 : 0, z: r.size });
    const text = r.mode === 'survival' ? `I reached wave ${r.waves || 0} in Sky Strike survival. Beat that:` : `${r.title} in Sky Strike with ${me ? me.kills : 0} kills. Beat my score:`;
    btn.lastChild.textContent = 'MAKING CARD...';
    let how = 'fail';
    try { how = await shareCard(r, this.pilotName(), this.game.save.data.meta.avatar, inv.local ? '' : inv.url, text); } catch (_) {}
    btn.lastChild.textContent = how === 'downloaded' ? 'SAVED!' : how === 'shared' ? 'SHARED!' : 'SHARE RESULT';
    setTimeout(() => { btn.lastChild.textContent = 'SHARE RESULT'; }, 1800);
    this.game.analytics.track('share_card', { how, mode: r.mode });
  }
  _copy() {
    const inp = this.ui.$('.js-ivl'), btn = this.ui.$('.js-ivc');
    copyText(this._invite.text + ' ' + inp.value).then((ok) => {
      if (!ok) { inp.focus(); inp.select(); }
      btn.textContent = ok ? 'COPIED!' : 'SELECT + COPY';
      setTimeout(() => { btn.textContent = 'COPY LINK'; }, 1600);
    });
  }

  // ---- HUD ------------------------------------------------------------------------
  reset(world) {
    const n = this.n, s = this.game.save.data.settings;
    this.c = {};
    this.world = world;
    this.hud.classList.toggle('touch', !!world.touch);
    this.hud.classList.toggle('intro', world.phase === 'intro');
    this.hud.classList.toggle('over', !!world.over);
    n.goal.textContent = `FIRST TO ${world.mode.killTarget}`;
    n.feed.innerHTML = '';
    n.banner.className = 'banner js-bbanner';
    n.hint.classList.remove('on'); this.hintT = 0;
    n.count.className = 'bt-count js-count';
    n.down.classList.remove('on');
    n.call.className = 'bt-call js-call';
    // on-screen controls on every device (like the campaign): touch, mouse and pen all work
    n.ctl.style.display = '';
    n.keys.style.display = world.touch ? 'none' : '';
    const solo = !!world.surv;
    const tip = this.hud.querySelector('.joy-tip'); if (tip) tip.textContent = world.touch ? 'DRAG TO STEER' : 'DRAG HERE OR USE ' + primaryName(s.keys, 'up') + primaryName(s.keys, 'left') + primaryName(s.keys, 'down') + primaryName(s.keys, 'right');
    this.hud.classList.toggle('solo', solo);
    this._fireUI();
    this.p.name.textContent = this.game.save.data.battle.name || 'YOU';
    n.fmode.textContent = FIRE_MODES[s.fireMode].name;
    this.p.fire.classList.toggle('automode', s.fireMode === 'auto');
    const k = s.keys;
    // keyboard: the buttons carry their own key, so the strip only shows steering and the extras
    const keyOf = { missile: 'missile', shieldb: 'shield', boost: 'boost', flare: 'flare', fire: 'fire' };
    for (const b of this.hud.querySelectorAll('.bt-acts .act')) {
      const a = Object.keys(keyOf).find((c) => b.classList.contains(c));
      let kb = b.querySelector('.kb'); if (!kb) { kb = document.createElement('span'); kb.className = 'kb'; b.appendChild(kb); }
      kb.textContent = a ? primaryName(k, keyOf[a]) : '';
    }
    n.keys.innerHTML = `<span><kbd>${primaryName(k, 'up')}${primaryName(k, 'left')}${primaryName(k, 'down')}${primaryName(k, 'right')}</kbd>STEER</span><span><kbd>${primaryName(k, 'view')}</kbd>VIEW</span>`
      + (solo ? '' : '<span><kbd>1-4</kbd>ORDERS</span><span><kbd>5-8</kbd>CHAT</span><span><kbd>G</kbd>PING</span>') + '<span><kbd>T</kbd>FIRE MODE</span>';
    n.help.innerHTML = world.touch
      ? 'DRAG ON THE LEFT TO STEER<br>' + (s.fireMode === 'auto' ? 'Guns fire when an enemy is lined up' : 'Hold FIRE to shoot') + ' · stay inside the zone'
      : `${primaryName(k, 'up')} ${primaryName(k, 'left')} ${primaryName(k, 'down')} ${primaryName(k, 'right')} to steer · ${primaryName(k, 'shield')} shield · ${primaryName(k, 'missile')} missile<br>Stay inside the shrinking zone`;
    this.mapSize = 0;
    this.update(world, 0);
  }
  /** Auto fire <-> manual (hold). Saved, and applied to the running battle at once. */
  cycleFireMode() {
    const s = this.game.save.data.settings;
    this.cfgFire(s.fireMode === 'auto' ? 'hold' : 'auto');
    const auto = s.fireMode === 'auto';
    this.hint(auto ? 'AUTO FIRE: guns shoot when an enemy is lined up' : 'MANUAL FIRE: hold FIRE to shoot', 2.2);
    this.game.audio.sfx(auto ? 'c_form' : 'c_cover');
  }
  cfgFire(mode) {
    if (!FIRE_MODES[mode]) return;
    const s = this.game.save.data.settings;
    s.fireMode = mode; this.game.save.save();
    if (this.game.battle) { this.game.battle.input.fireMode = mode; this.game.battle.input.toggled = false; }
    this._fireUI();
  }
  _fireUI() {
    const s = this.game.save.data.settings, auto = s.fireMode === 'auto';
    if (this.n && this.n.fmode) this.n.fmode.textContent = FIRE_MODES[s.fireMode].name;
    if (this.p && this.p.fire) this.p.fire.classList.toggle('automode', auto);
    const b = this.ui.$('.js-fmbtn'); if (b) { b.classList.toggle('on', auto); b.querySelector('.js-fmtxt').textContent = auto ? 'AUTO' : 'MANUAL'; b.setAttribute('aria-label', auto ? 'Auto fire on: tap for manual' : 'Manual fire: tap for auto'); }
    if (this.setup) for (const x of this.setup.querySelectorAll('.js-fire button')) x.classList.toggle('on', x.dataset.id === (auto ? 'auto' : 'hold'));
  }
  showControls(on) {
    this.hud.classList.toggle('intro', false);
    this.hud.classList.toggle('over', !on);
  }
  _set(key, val, fn) { if (this.c[key] !== val) { this.c[key] = val; fn(val); } }

  /** Squad comms: keys 1-8 + G, the COMMS button (touch) and Enter for typed chat when online. */
  _initComms() {
    const g = this.game, ui = this.ui, root = ui.$('#s-battle') || document;
    const wheel = ui.$('.js-wheel'), chat = ui.$('.js-chat'), inp = chat.querySelector('input');
    const live = () => g.mode === 'battle' && g.battle.running && !g.battle.over && g.battle.phase === 'play' && !!g.battle.humans[0];      // comms work while respawning too
    const issue = (id) => { if (live()) g.battle.tactics.issue(g.battle.humans[0], id); wheel.classList.remove('on'); };
    ui.on('bcomms', () => { if (live()) { wheel.classList.toggle('on'); ui.$('.js-chatb').style.display = g.net && g.net.connected ? '' : 'none'; } });
    ui.on('bcomm', (el) => issue(el.dataset.id));
    // voice mode: speak your commands
    const mic = ui.$('.js-mic'), heard = ui.$('.js-heard');
    this.voice = new VoiceCommands((id, txt) => {
      if (!live()) return;
      heard.textContent = `🎙 "${txt.slice(0, 40)}" → ${COMMS_BY_ID[id].label}`; heard.classList.remove('on'); void heard.offsetWidth; heard.classList.add('on');
      issue(id);
    }, (st) => {
      mic.classList.toggle('on', st === 'on');
      if (st === 'denied') ui.toast('Microphone blocked. Allow it in the browser to use voice commands.', 'bad');
      else if (st === 'on') { heard.textContent = 'Voice on: say "form up", "cover me", "focus target", "nice shot"...'; heard.classList.remove('on'); void heard.offsetWidth; heard.classList.add('on'); }
    });
    if (!this.voice.supported) mic.style.display = 'none';
    ui.on('bmic', () => this.voice.toggle());
    const openChat = () => { if (!live() || !(g.net && g.net.connected)) return; wheel.classList.remove('on'); chat.classList.add('on'); g.battle.input.reset(); g.battle.input.setEnabled(false); inp.value = ''; inp.focus(); };
    const closeChat = () => { chat.classList.remove('on'); inp.blur(); if (live()) { g.battle.input.reset(); g.battle.input.setEnabled(true); } };
    ui.on('bchatopen', openChat);
    chat.addEventListener('submit', (e) => { e.preventDefault(); if (live() && inp.value.trim()) g.battle.tactics.chat(g.battle.humans[0], inp.value); closeChat(); });
    inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); closeChat(); } });
    inp.addEventListener('blur', () => setTimeout(() => { if (chat.classList.contains('on') && document.activeElement !== inp) closeChat(); }, 100));
    window.addEventListener('keydown', (e) => {
      if (!live() || e.repeat || /INPUT|TEXTAREA/.test((e.target && e.target.tagName) || '')) return;
      if (e.code === 'Enter') { e.preventDefault(); openChat(); return; }
      const bound = Object.values(g.save.data.settings.keys).some((v) => v.includes(e.code));
      if (e.code === 'KeyT' && !bound) { e.preventDefault(); this.cycleFireMode(); return; }
      if (g.battle.surv) return;                                    // survival: no squad to talk to
      if (e.code === 'KeyM' && this.voice.supported) { e.preventDefault(); this.voice.toggle(); return; }
      const c = COMMS.find((x) => (x.key === 'G' ? e.code === 'KeyG' : e.code === 'Digit' + x.key || e.code === 'Numpad' + x.key));
      if (c) { e.preventDefault(); issue(c.id); }
    });
    this.commsReady = true;
  }

  update(w, dt) {
    if (!this.commsReady) this._initComms();
    w.tactics.el = this.n.comms || (this.n.comms = this.ui.$('.js-comms'));
    const ord = w.tactics.activeOrder(), oe = this.n.order || (this.n.order = this.ui.$('.js-order'));
    if (oe._t !== ord) { oe._t = ord; oe.textContent = ord ? `ORDER: ${ord}` : ''; oe.classList.toggle('on', !!ord); }
    const n = this.n, p = this.p, h = w.humans[0];
    this._set('s0', w.score[0], (v) => { n.s0.textContent = v; n.bar0.style.width = Math.min(100, (v / w.mode.killTarget) * 100) + '%'; this._bump(n.s0); });
    this._set('s1', w.score[1], (v) => { n.s1.textContent = v; n.bar1.style.width = Math.min(100, (v / w.mode.killTarget) * 100) + '%'; this._bump(n.s1); });
    const sv = w.surv;
    if (sv) this._set('goal', `s${sv.wave}.${sv.lives}`, () => { n.goal.innerHTML = `WAVE ${sv.wave || 1} <span class="bt-lives">${'<i></i>'.repeat(Math.max(0, sv.lives))}</span>`; });
    else this._set('goal', w.sudden ? -1 : w.mode.killTarget, (v) => { n.goal.textContent = v < 0 ? 'NEXT KILL WINS' : `FIRST TO ${v}`; });
    const tLeft = w.sudden ? w.suddenT : w.roundT;
    this._set('t', Math.ceil(tLeft), (v) => { n.time.textContent = formatTime(Math.max(0, v)); n.time.classList.toggle('low', v <= 30); });
    // zone status
    const z = w.zone;
    let zt, zc = '';
    if (h.alive && w.phase !== 'intro' && !z.inside(h.x, h.y)) { zt = `OUTSIDE ZONE! -${Math.round(z.dps)} HP/s`; zc = 'bad'; }
    else if (sv) {
      const left = w.fighters.filter((f) => f.team === 1 && f.alive).length;
      if (sv.active) { zt = `${left} HOSTILE${left === 1 ? '' : 'S'} LEFT`; zc = left <= 1 ? 'warn' : ''; }
      else { zt = `WAVE ${sv.wave + 1} IN ${Math.max(0, Math.ceil(sv.next))}`; zc = 'quiet'; }
    }
    else if (z.shrinking) { zt = 'ZONE CLOSING IN'; zc = 'warn'; }
    else if (z.countdown > 0) { zt = `ZONE SHRINKS IN ${formatTime(Math.ceil(z.countdown))}`; if (z.countdown > 10) zc = 'quiet'; }
    else { zt = 'FINAL ZONE'; zc = 'quiet'; }
    this._set('z', zt + zc, () => { n.zone.textContent = zt; n.zone.className = 'bt-zone js-zone ' + zc; });
    // keyboard hint bar fades once you've had time to learn it
    this._set('keysFade', w.phase === 'play' && w.time > 14 ? 1 : 0, (v) => n.keys.classList.toggle('faded', !!v));
    // pilot panel and buttons
    this._set('hp', Math.ceil((h.alive ? h.hp / h.maxHp : 0) * 50), (v) => { p.hp.style.width = v * 2 + '%'; p.hp.parentNode.className = 'bp-bar hp' + (v <= 12 ? ' low' : v <= 25 ? ' mid' : ''); });
    this._set('ht', Math.round(h.heat * 20) + (h.overheat ? 100 : 0), () => { p.heat.style.width = h.heat * 100 + '%'; p.heat.parentNode.classList.toggle('over', h.overheat); });
    this._set('am', h.ammo, (v) => { p.ammo.textContent = v; p.ammo.classList.toggle('low', v <= 30); });
    this._set('mp', h.missiles + '/' + h.maxMissiles, () => { p.mp.innerHTML = '<i class="on"></i>'.repeat(h.missiles) + '<i></i>'.repeat(Math.max(0, h.maxMissiles - h.missiles)); p.missile.querySelector('.cnt').textContent = h.missiles; p.missile.classList.toggle('empty', h.missiles <= 0); });
    this._set('fp', h.flares, (v) => { p.fp.innerHTML = '<i class="on"></i>'.repeat(v) + '<i></i>'.repeat(Math.max(0, BATTLE.FLARES - v)); p.flare.querySelector('.cnt').textContent = v; p.flare.classList.toggle('empty', v <= 0); });
    this._set('bs', Math.round((1 - Math.max(0, h.boostCd) / BATTLE.BOOST_CD) * 20), (v) => { p.bst.style.width = v * 5 + '%'; p.boost.classList.toggle('cool', v < 20); p.boost.style.setProperty('--p', v / 20); });
    const shK = h.shieldT > 0 ? 100 + Math.round((h.shieldT / BATTLE.SHIELD_TIME) * 20) : Math.round((1 - Math.max(0, h.shieldCd) / (BATTLE.SHIELD_CD + BATTLE.SHIELD_TIME)) * 20);
    this._set('sh', shK, (v) => {
      const on = v >= 100, frac = on ? (v - 100) / 20 : v / 20;
      p.sh.style.width = frac * 100 + '%'; p.sh.parentNode.classList.toggle('on', on);
      p.shield.classList.toggle('active', on); p.shield.classList.toggle('cool', !on && v < 20); p.shield.style.setProperty('--p', on ? 1 : frac);
    });
    this._set('mc', Math.round((1 - Math.max(0, h.missileCd) / BATTLE.MISSILE_CD) * 20), (v) => { p.missile.classList.toggle('cool', v < 20); p.missile.style.setProperty('--p', v / 20); });
    this._set('fire', h.overheat ? 2 : h.firing ? 1 : 0, (v) => { p.fire.classList.toggle('hot', v === 2); p.fire.classList.toggle('firing', v === 1); });
    this._set('tog', w.input.toggled ? 1 : 0, (v) => p.fire.classList.toggle('latched', !!v));
    this._set('v3d', w.chase ? 1 : 0, (v) => { this.hud.querySelector('.js-vlabel').textContent = v ? 'MAP' : 'CHASE'; this.hud.classList.toggle('chase', !!v); });
    if (!h.alive && !w.over) this._set('rs', Math.ceil(h.respawnT), (v) => { n.down.lastElementChild.textContent = `RESPAWN IN ${Math.max(1, v)}`; });
    this._set('th', w.missiles.threats > 0 && !w.over ? 1 : 0, (v) => { n.warn.classList.toggle('on', !!v); p.flare.classList.toggle('alert', !!v); p.shield.classList.toggle('alert', !!v && h.flares <= 0); });
    // kill feed
    const top = w.feed.length ? w.feed[w.feed.length - 1].id : 0;
    if (w.feed.length !== this.c.feedLen || top !== this.c.feedTop) {
      this.c.feedLen = w.feed.length; this.c.feedTop = top;
      n.feed.innerHTML = w.feed.map((e) => {
        const kn = e.killer ? `<b style="color:${TEAMS[e.kt].main}">${esc(e.killer)}</b>` : '';
        const how = e.how === 'missile' ? ic('missile') : e.how === 'zone' ? '<em>ZONE</em>' : ic('crosshair');
        return `<div class="${e.human ? 'me' : ''}">${kn}${how}<b style="color:${TEAMS[e.vt].main}">${esc(e.victim)}</b></div>`;
      }).join('');
    }
    // radar
    this.mapT -= dt;
    if (this.mapT <= 0) {
      this.mapT = 0.066;
      const css = this.n.map.clientWidth || 140, dpr = Math.min(2, window.devicePixelRatio || 1), S = Math.round(css * dpr);
      if (S !== this.mapSize) { this.mapSize = S; this.n.map.width = this.n.map.height = S; }
      w.drawMinimap(this.mapCtx, S);
    }
    if (this.hintT > 0) { this.hintT -= dt; if (this.hintT <= 0) n.hint.classList.remove('on'); }
  }
  _bump(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }

  banner(title, sub = '', dur = 2, danger = false) {
    const b = this.n.banner;
    b.className = 'banner js-bbanner';
    void b.offsetWidth;
    b.children[0].textContent = title;
    b.children[1].textContent = sub; b.children[1].style.display = sub ? '' : 'none';
    b.className = 'banner js-bbanner on' + (danger ? ' danger' : '');
    clearTimeout(this._bt);
    this._bt = setTimeout(() => { b.classList.add('out'); this._bt = setTimeout(() => { b.className = 'banner js-bbanner'; }, 320); }, dur * 1000);
  }
  countdown(txt) {
    const c = this.n.count;
    c.className = 'bt-count js-count';
    void c.offsetWidth;
    c.textContent = txt;
    c.className = 'bt-count js-count on' + (txt.length > 2 ? ' go' : '');
    clearTimeout(this._ct);
    this._ct = setTimeout(() => { c.className = 'bt-count js-count'; }, txt.length > 2 ? 1150 : 950);
  }
  callout(text, pi = 0, small = false) {
    const c = this.n.call;
    c.className = 'bt-call js-call';
    void c.offsetWidth;
    c.textContent = text;
    c.className = 'bt-call js-call on' + (small ? ' small' : '');
    clearTimeout(this._clt);
    this._clt = setTimeout(() => { c.className = 'bt-call js-call'; }, 1550);
  }
  hint(text, dur = 2) {
    const h = this.n.hint;
    h.firstElementChild.textContent = text;
    h.classList.add('on');
    this.hintT = dur;
  }
  down(f, text) {
    this.n.down.firstElementChild.textContent = text;
    this.n.down.classList.add('on');
    this.c.rs = -1;
  }
  up() { this.n.down.classList.remove('on'); }

  // ---- pause / results -----------------------------------------------------------
  showPause(world) {
    this.ui.$('.js-bpk').textContent = `${world.mode.name} · ${world.map.name}`;
    this.ui.$('.js-bpo').textContent = `${TEAMS[0].name} ${world.score[0]} - ${world.score[1]} ${TEAMS[1].name} · ${formatTime(Math.ceil(world.roundT))} left`;
    this.ui.overlay('bpause');
  }
  showResult(r, reward) {
    if (this.voice && this.voice.on) this.voice.stop();
    const $ = (s) => this.ui.$(s);
    this.lastResult = r;
    const me = r.board.find((b) => b.human);
    $('.js-rk').textContent = `${r.map} · ${(DIFFICULTY[r.difficulty] || DIFFICULTY.normal).name} · ${formatTime(Math.round(r.time))}`;
    const t = $('.js-rt');
    t.textContent = r.title;
    t.className = 'res-title js-rt ' + (r.winner < 0 ? '' : r.winner === me.team ? 'win' : 'lose');
    $('.js-r0').textContent = r.score[0]; $('.js-r1').textContent = r.score[1];
    $('.bres-score').style.display = r.mode === 'survival' ? 'none' : '';
    const tiles = r.mode === 'survival'
      ? [['WAVES', r.waves || 0], ['KILLS', me.kills], ['DAMAGE', fmt(me.dmg || 0)], ['STREAK', me.best || 0]]
      : [['KILLS', me.kills], ['ASSISTS', me.assists], ['DAMAGE', fmt(me.dmg || 0)], ['STREAK', me.best || 0]];
    $('.js-rme').innerHTML = tiles.map(([k, v], i) => `<div style="--d:${0.25 + i * 0.08}s"><b>${v}</b><span>${k}</span></div>`).join('');
    $('#s-bresult .bres').classList.toggle('won', r.winner >= 0 && r.winner === me.team && r.mode !== 'survival');
    const c = r.challenge, vs = $('.js-rvs');
    if (c && c.k >= 0) {
      const beat = me.kills > c.k, tie = me.kills === c.k;
      vs.innerHTML = `<b>${beat ? 'CHALLENGE WON!' : tie ? 'CHALLENGE TIED' : 'CHALLENGE LOST'}</b> You ${me.kills} vs ${esc(c.n)} ${c.k}`;
      vs.className = 'bres-vs js-rvs on ' + (beat ? 'good' : tie ? '' : 'bad');
    } else if (r.online) {
      const fr = esc(r.online.friend || 'your friend');
      vs.innerHTML = r.online.mode === 'versus' ? `<b>ONLINE VERSUS</b> vs ${fr}` : `<b>ONLINE CO-OP</b> with ${fr}`;
      vs.className = 'bres-vs js-rvs on';
    } else vs.className = 'bres-vs js-rvs';
    const on = r.online && this.online.net.connected;
    this.ui.$('[data-act=bchallenge]').style.display = on ? 'none' : '';
    this.ui.root.querySelector('#s-bresult [data-act=brestart]').lastChild.textContent = on && !r.online.host ? 'ASK FOR REMATCH' : 'PLAY AGAIN';
    const mvp = [...r.board].sort((a, b) => (b.kills * 3 + b.assists - b.deaths) - (a.kills * 3 + a.assists - a.deaths))[0];
    const row = (b) => `<tr class="t${b.team}${b.human ? ' me' : ''}"><td>${b === mvp ? '<em>MVP</em> ' : ''}${esc(b.human ? this.game.save.data.battle.name || 'YOU' : b.name)}</td><td>${b.kills}</td><td>${b.assists}</td><td>${b.deaths}</td></tr>`;
    $('.js-board').innerHTML = `<table><thead><tr><th>PILOT</th><th>K</th><th>A</th><th>D</th></tr></thead><tbody>${
      [0, 1].map((team) => r.board.filter((b) => b.team === team).sort((a, b) => b.kills - a.kills).map(row).join('')).join('<tr class="gap"><td colspan="4"></td></tr>')}</tbody></table>`;
    $('.js-rnote').innerHTML = reward ? `${ic('coin')} +${fmt(reward.coins)} coins earned${r.newBestWave ? ` · NEW BEST: WAVE ${r.waves}!` : reward.best ? ' · NEW BEST!' : ''}` : '';
    this.ui.overlay('bresult');
  }
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
