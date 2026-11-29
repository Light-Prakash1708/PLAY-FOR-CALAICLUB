// Campaign map: ten mission cards plus the mission-briefing dialog.
import { ic } from '../art/Icons.js';
import { starChip, coinChip } from './UI.js';
import { LINES, CAST } from '../story/script.js';
import { LEVELS } from '../data/levels.js';
import { AIRCRAFT_BY_ID } from '../data/aircraft.js';
import { fmt, formatTime } from '../core/utils.js';
import { posterURL, POSTER_ART } from '../art/MissionPoster.js';

const stars3 = (n) => `<span class="stars3">${[1, 2, 3].map((i) => ic('star', i <= n ? 'on' : '')).join('')}</span>`;
const pips = (n) => `<span class="pips">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;

export class LevelSelectUI {
  constructor(ui) {
    this.ui = ui; const game = this.game = ui.game;
    this.el = ui.addScreen('levels', `
      <div class="head"><button class="ibtn" data-act="to-menu">${ic('back')}</button><h2>CAMPAIGN</h2>${starChip()}${coinChip()}</div>
      <div class="scroll js-levels"></div>`);
    ui.addModal('brief', `<div class="brief-poster js-bposter"></div><div class="kicker js-bk"></div><h3 class="js-bn"></h3><div class="brief-act js-bact"></div><p class="js-bd"></p>
      <div class="brief-quote js-bq"></div>
      <div class="brief-box">
        <div class="line"><span>Objective</span><b class="js-bo" style="font-size:1.15em"></b></div>
        <div class="line"><span>Difficulty</span><span class="js-bdiff"></span></div>
        <div class="line"><span>Reward</span><b class="js-br"></b></div>
        <div class="line"><span>3-star target</span><b class="js-bp" style="font-size:1.1em"></b></div>
        <div class="line"><span>Aircraft</span><b class="js-ba"></b></div>
      </div>
      <div class="row"><button class="btn white small" data-act="brief-close">BACK</button><button class="btn" data-act="brief-go">${ic('play')}START</button></div>`);
    ui.on('to-menu', () => {
      if (ui.returnTo === 'bsetup') { ui.returnTo = null; ui.battle.openSetup(); }     // hangar opened from battle setup
      else game.enterMenu();
    });
    ui.on('level', (el) => this.openBrief(+el.dataset.id));
    ui.on('brief-close', () => ui.closeModal('brief'));
    ui.on('brief-go', () => { ui.closeModal('brief'); game.startLevel(this.pending); });
  }
  refresh() {
    const d = this.game.save.data;
    this.ui.$('.js-levels').innerHTML = LEVELS.map((l) => {
      const rec = d.levels[l.id] || { stars: 0, best: 0, done: false };
      const locked = l.id > d.unlockedLevel;
      const art = POSTER_ART[l.id] || {}, next = !locked && !rec.done;
      return `<button class="lv card ${locked ? 'locked' : ''} ${rec.done ? 'done' : ''} ${next ? 'next' : ''}" data-act="level" data-id="${l.id}">
        <span class="lv-poster" data-pid="${l.id}" data-locked="${locked ? 1 : 0}">
          <span class="lv-act">${art.act || ''}</span>
          <span class="lv-no">MISSION ${String(l.id).padStart(2, '0')}</span>
          ${locked ? `<span class="lv-lock">${ic('lock')}</span>` : stars3(rec.stars)}
          ${next ? '<span class="lv-new">NEXT MISSION</span>' : ''}
          <span class="lv-title"><span class="name">${l.name}${rec.done ? ic('check', 'ok') : ''}</span><span class="lv-tag">${locked ? `Complete Mission ${l.id - 1} to declassify` : art.tag || ''}</span></span>
        </span>
        <span class="info">
          <span class="brief">${locked ? (art.boss ? 'Intel: a heavy enemy signature has been detected.' : 'Intel classified until you clear the previous mission.') : l.brief}</span>
          <span class="meta">${pips(l.difficulty)}<span class="rew">${ic('coin')}${fmt(l.reward)}</span><span class="best">${rec.best ? 'BEST ' + fmt(rec.best) : ''}</span></span></span>
      </button>`;
    }).join('');
    this._paintPosters();
  }
  /** Paints posters a few at a time so opening the campaign never stalls a frame for long. */
  _paintPosters() {
    const els = [...this.ui.$('.js-levels').querySelectorAll('.lv-poster')];
    let i = 0;
    const step = () => {
      const t0 = performance.now();
      while (i < els.length && performance.now() - t0 < 12) {
        const el = els[i++], l = LEVELS[+el.dataset.pid - 1], url = posterURL(l, el.dataset.locked === '1');
        if (url) el.style.backgroundImage = `url(${url})`;
      }
      if (i < els.length) requestAnimationFrame(step);
    };
    const go = () => (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(step));
    go();
  }
  openBrief(id) {
    const d = this.game.save.data, ui = this.ui;
    if (id > d.unlockedLevel) { this.game.audio.sfx('error'); ui.toast(`Complete Mission ${id - 1} to unlock`, 'bad'); return; }
    const l = LEVELS[id - 1], rec = d.levels[id];
    this.pending = id;
    ui.$('.js-bk').textContent = `MISSION ${l.id} OF ${LEVELS.length}`;
    { const u = posterURL(l, false), p = ui.$('.js-bposter'); p.style.backgroundImage = u ? `url(${u})` : ''; p.textContent = (POSTER_ART[l.id] || {}).tag || ''; }
    ui.$('.js-bn').textContent = l.name;
    ui.$('.js-bd').textContent = l.brief;
    // the story beat for this mission, as a radio quote
    ui.$('.js-bact').textContent = id <= 4 ? 'OPERATION FIREBREAK · ACT I: THE ROOKIE' : id <= 10 ? 'OPERATION FIREBREAK · ACT II: COUNTER-ATTACK' : 'OPERATION FIREBREAK · ACT III: THE WARLORD';
    const q = LINES[`m${id}.start`];
    ui.$('.js-bq').innerHTML = q ? `<b style="color:${CAST[q.who].color}">${CAST[q.who].name}</b>“${q.text.replace(/\{name\}/g, d.battle.name || 'Ember')}”` : '';
    ui.$('.js-bo').textContent = l.objective.label;
    ui.$('.js-bdiff').innerHTML = pips(l.difficulty);
    const replay = rec && rec.done;
    ui.$('.js-br').innerHTML = `${ic('coin')}${fmt(replay ? Math.round(l.reward * 0.35) : l.reward)}${replay ? ' <small style="font-family:var(--body);font-size:.5em;opacity:.7">replay</small>' : ''}`;
    ui.$('.js-bp').textContent = `70% health, under ${formatTime(l.par)}`;
    ui.$('.js-ba').textContent = AIRCRAFT_BY_ID[d.selected].name;
    ui.openModal('brief');
  }
}
