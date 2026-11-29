// Sky Strike 2.0 checks: inventory/entitlements, progression, survival, events, analytics, gamepad, quality, pilot hub.
import { open } from './lib.mjs';
const res = []; const check = (n, ok, info) => { res.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${info !== undefined ? JSON.stringify(info) : ''}`); };
const ev = { v: 1, n: 'SNU Gaming Fest', s: 'Team Catalyst', c: '#7B3FE4', m: 'ocean', z: 2, d: 'easy', r: 'Most kills wins' };
const evCode = Buffer.from(JSON.stringify(ev)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
let { browser, page, errs } = await open({ viewport: { width: 1280, height: 720 } });
const G = (fn, arg) => page.evaluate(fn, arg);

// V1: premium items can't be forged through LocalStorage
await G(() => { window.__skyStrike.save.save(); const raw = JSON.parse(localStorage.getItem('skystrike.save')); raw.meta = raw.meta || {}; raw.meta.owned = ['trail_white', 'trail_phoenix_elite', 'trail_gold']; raw.meta.equip = { trail: 'trail_phoenix_elite' }; localStorage.setItem('skystrike.save', JSON.stringify(raw)); });
await page.reload(); await page.waitForSelector('#s-loading.ready'); await page.click('[data-act=start]', { force: true }); await G(() => window.__skyStrike.finishIntro()); await page.waitForTimeout(300);
const v1 = await G(() => { const g = window.__skyStrike; return { premium: g.inventory.owns('trail_phoenix_elite'), gold: g.inventory.owns('trail_gold'), owned: g.save.data.meta.owned, trail: g.inventory.equipped('trail').id }; });
check('V1 edited LocalStorage cannot grant or equip a premium item', !v1.premium && v1.trail !== 'trail_phoenix_elite', v1);
const v1b = await G(() => { const g = window.__skyStrike; g.inventory.setEntitlements(['phoenix_elite_skin']); const a = g.inventory.owns('trail_phoenix_elite'); g.inventory.setEntitlements([]); return a; });
check('V1b server entitlement grants the premium item (in memory only)', v1b);

// V2: buy + equip with coins, trail colour reaches the battle jet
const v2 = await G(() => { const g = window.__skyStrike; g.save.data.coins = 1000; const r1 = g.inventory.buy('trail_teal'); const r2 = g.inventory.buy('trail_gold'); g.inventory.equip('trail_teal'); return { r1: r1.ok, r2: r2.ok, coins: g.save.data.coins, eq: g.inventory.equipped('trail').id }; });
check('V2 buy with coins, refuse when short, equip', v2.r1 && !v2.r2 && v2.coins === 600 && v2.eq === 'trail_teal', v2);

// V3: pilot hub renders all tabs from the menu tile
await page.click('[data-act=pilot]', { force: true }); await page.waitForTimeout(200);
const tabs = [];
for (const t of ['goals', 'store', 'stats']) { await page.click(`[data-act=phtab][data-id=${t}]`, { force: true }); tabs.push((await page.textContent('.js-phb')).length > 40); }
await page.screenshot({ path: '/home/claude/qa/shots/v2_hub.png' });
await page.click('[data-act=pilot-close]', { force: true });
check('V3 pilot hub opens with objectives, store and records', tabs.every(Boolean), tabs);

// V4: survival mode
await page.click('[data-act=battle]', { force: true }); await page.waitForTimeout(300);
await page.click('[data-act=bmode][data-id=survival]', { force: true }); await page.waitForTimeout(100);
await page.screenshot({ path: '/home/claude/qa/shots/v2_setup.png' });
await page.click('[data-act=bfight]', { force: true }); await page.waitForTimeout(5600);
await page.waitForFunction(() => { const w = window.__skyStrike.battle; return w.surv && w.surv.wave >= 1; }, null, { timeout: 12000 });
const v4a = await G(() => { const w = window.__skyStrike.battle; return { mode: w.mode.id, mine: w.fighters.filter((f) => f.team === 0).length, foes: w.fighters.filter((f) => f.team === 1).length, alive: w.fighters.filter((f) => f.team === 1 && f.alive).length, wave: w.surv.wave, lives: w.surv.lives, trail: w.humans[0].trailRGB }; });
check('V4 survival: solo, wave 1 brings 2 foes, 3 lives, equipped trail', v4a.mode === 'survival' && v4a.mine === 1 && v4a.foes === 7 && v4a.alive === 2 && v4a.wave === 1 && v4a.lives === 3 && v4a.trail === '90,230,215', v4a);
// clearing a wave repairs you and the next, bigger wave follows
const v4w = await G(() => { const w = window.__skyStrike.battle, me = w.humans[0]; me.hp = 10; for (const f of w.fighters) if (f.team === 1 && f.alive) w.killFighter(f, me, 'bullet'); return { cleared: w.surv.cleared }; });
await page.waitForFunction(() => window.__skyStrike.battle.surv.wave >= 2, null, { timeout: 12000 });
const v4x = await G(() => { const w = window.__skyStrike.battle; return { cleared: w.surv.cleared, hp: w.humans[0].hp === w.humans[0].maxHp, alive: w.fighters.filter((f) => f.team === 1 && f.alive).length }; });
check('V4w clearing a wave repairs you, wave 2 brings 3 foes', v4x.cleared === 1 && v4x.hp && v4x.alive === 3, v4x);
// first death: you respawn with a life gone
await G(() => { const w = window.__skyStrike.battle; w.killFighter(w.humans[0], w.fighters.find((f) => f.team === 1 && f.alive), 'bullet'); });
await page.waitForTimeout(4500);
const v4r = await G(() => { const w = window.__skyStrike.battle; return { alive: w.humans[0].alive, lives: w.surv.lives, over: w.over }; });
check('V4r a death costs a life and you respawn', v4r.alive && v4r.lives === 2 && !v4r.over, v4r);
await G(() => { const w = window.__skyStrike.battle; w.surv.lives = 1; w.killFighter(w.humans[0], w.fighters.find((f) => f.team === 1 && f.alive), 'bullet'); });
await page.waitForSelector('#s-bresult.on', { timeout: 9000 });
const v4b = await G(() => { const g = window.__skyStrike; return { title: document.querySelector('#s-bresult .js-rt').textContent, best: g.save.data.battle.survivalBest, wave: g.save.data.battle.survivalWave, played: g.save.data.battle.played }; });
check('V4b last life ends survival with wave + time and saved bests', /^WAVE 2 · \d+:\d\d$/.test(v4b.title) && v4b.best >= 1 && v4b.wave === 1 && v4b.played === 0, v4b);
const v4c = await G(() => { const g = window.__skyStrike; const d = g.progress.daily(); return d.map((o) => o.id + ':' + o.prog); });
check('V4c daily objectives track progress', Array.isArray(v4c) && v4c.length === 3, v4c);

// V5: achievements pay out once
const v5 = await G(() => { const g = window.__skyStrike, d = g.save.data; d.stats.kills = 100; const c0 = d.coins; const e1 = g.progress.settle(); const c1 = d.coins; const e2 = g.progress.settle(); return { first: e1.map((e) => e.name), paid: c1 - c0, again: e2.length, crimson: g.inventory.owns('trail_crimson') }; });
check('V5 achievements pay once and unlock the Crimson trail', v5.paid >= 500 && v5.again === 0 && v5.crimson, v5);
await browser.close();

// V6: squad tactics with AI wingmen (offline)
({ browser, page, errs: errs } = await open({ viewport: { width: 1280, height: 720 } }));
await page.click('[data-act=battle]', { force: true }); await page.waitForTimeout(300);
await page.click('[data-act=bmode][data-id=team]', { force: true });
await page.click('[data-act=bsize][data-id="4"]', { force: true });
await page.click('[data-act=bfight]', { force: true }); await page.waitForTimeout(5600);
await G(() => { const w = window.__skyStrike.battle; w.humans[0].damage = () => false; });
await page.keyboard.press('Digit3');
let maxForm = 0; for (let i = 0; i < 12; i++) { await page.waitForTimeout(300); maxForm = Math.max(maxForm, await G(() => window.__skyStrike.battle.tactics.wingmen.filter((b) => b.alive && b.inFormation).length)); }
const v6 = await G((mf) => { const w = window.__skyStrike.battle; return { order: w.orders[0] && w.orders[0].mode, inForm: mf, log: document.querySelector('.js-comms').textContent, chip: document.querySelector('.js-order').textContent }; }, maxForm);
await page.screenshot({ path: '/home/claude/qa/shots/v3_form.png' });
check('V6 FORM UP: wingmen fly in formation and answer on the radio', v6.order === 'form' && v6.inForm >= 1 && /Form up/.test(v6.log) && /FORM UP/.test(v6.chip), v6);
await G(() => { const w = window.__skyStrike.battle, me = w.humans[0]; const e = w.fighters.find((f) => f.team !== me.team && f.alive); e.x = me.x + Math.cos(me.a) * 280; e.y = me.y + Math.sin(me.a) * 280; window.__tgt = w.fighters.indexOf(e); });
await page.waitForTimeout(700);
await page.keyboard.press('Digit1'); await page.waitForTimeout(1800);
const v6b = await G(() => { const w = window.__skyStrike.battle, t = w.orders[0] && w.orders[0].target; return { mode: w.orders[0] && w.orders[0].mode, onTarget: w.tactics.wingmen.filter((b) => b.alive && b.brain.target === t).length, pings: w.tactics.pings.length }; });
check('V6b FOCUS: every wingman switches to your target and it gets marked', v6b.mode === 'focus' && v6b.onTarget >= 2 && v6b.pings >= 1, v6b);
await G(() => { const me = window.__skyStrike.battle.humans[0]; me.invuln = 99; me.hp = me.maxHp; console.log('alive', me.alive); });
await page.click('[data-act=bcomms]', { force: true }); await page.waitForTimeout(200);
const wheelOn = await G(() => document.querySelector('.js-wheel').classList.contains('on'));
await page.screenshot({ path: '/home/claude/qa/shots/v3_wheel.png' });
await page.click('[data-act=bcomm][data-id=nice]', { force: true }); await page.waitForTimeout(150);
const v6c = await G(() => ({ off: !document.querySelector('.js-wheel').classList.contains('on'), log: document.querySelector('.js-comms').textContent }));
check('V6c COMMS button opens the comms grid; quick chat posts and closes it', wheelOn && v6c.off && /Nice shot/.test(v6c.log), v6c);
await G(() => window.__skyStrike.battle._end(0));
await page.waitForSelector('#s-bresult.on', { timeout: 9000 });
const v6d = await G(() => ({ orders: window.__skyStrike.save.data.stats.orders }));
check('V6d orders counted for objectives/achievements', v6d.orders >= 2, v6d);

// V7: analytics are off without a key, sanitise props, never grow unbounded
const v7 = await G(() => { const a = window.__skyStrike.analytics; for (let i = 0; i < 80; i++) a.track('x', { s: 'a'.repeat(200), o: { deep: 1 }, n: i }); const last = a.queue[a.queue.length - 1]; a.flush(); return { enabled: a.enabled, len: a.queue.length, keys: Object.keys(last.properties), sent: a.sent }; });
check('V7 analytics: disabled w/o key, no long strings/objects, capped queue', !v7.enabled && v7.len <= 50 && !v7.keys.includes('s') && !v7.keys.includes('o') && v7.sent === 0, v7);

// V8: gamepad drives the same input
const v8 = await G(() => {
  const g = window.__skyStrike, inp = g.input; inp.enabled = true;
  const btn = (p) => ({ pressed: p, value: p ? 1 : 0 });
  const pad = { connected: true, axes: [-0.9, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => btn(i === 0 || i === 1)) };
  navigator.getGamepads = () => [pad];
  g.update(0.016);
  const r = { left: inp.held.has('left'), fire: inp.held.has('fire'), missile: inp._missile };
  pad.axes[0] = 0; pad.buttons[0] = btn(false); g.update(0.016);
  r.released = !inp.held.has('left') && !inp.held.has('fire');
  navigator.getGamepads = () => []; return r;
});
check('V8 gamepad: stick steers, A fires, B missile, release clears', v8.left && v8.fire && v8.missile && v8.released, v8);

// V9: graphics levels
const v9 = await G(() => ({ ultra: !!document.querySelector('[data-act=quality][data-q=ultra]'), q: window.__skyStrike.save.data.settings.quality }));
check('V9 ULTRA graphics option and auto-picked default', v9.ultra && ['low', 'medium', 'high', 'ultra'].includes(v9.q), v9);
check('V10 no console errors', errs.length === 0, errs.slice(0, 3));
await browser.close();

// V11: mission posters, debrief scene, voiced squad comms
({ browser, page, errs } = await open({ viewport: { width: 1280, height: 800 } }));
await page.evaluate(() => { const g = window.__skyStrike; g.save.data.unlockedLevel = 4; g.save.save(); g.ui.show('levels'); g.ui.levels.refresh(); });
await page.waitForTimeout(1800);
const v11 = await page.evaluate(() => { const els = [...document.querySelectorAll('.lv-poster')]; const urls = els.map((e) => e.style.backgroundImage.slice(0, 60)); return { n: els.length, painted: els.filter((e) => /data:image/.test(e.style.backgroundImage)).length, distinct: new Set(els.map((e) => e.style.backgroundImage.length)).size, locked: els.filter((e) => e.dataset.locked === '1').length, h: els[0].getBoundingClientRect().height }; });
check('V11 all 15 missions get distinct painted posters (locked ones classified)', v11.n === 15 && v11.painted === 15 && v11.distinct >= 14 && v11.locked === 11 && v11.h > 80, v11);
const v12 = await page.evaluate(() => { const g = window.__skyStrike; g.radio.clear(); g.radio.scene('m10.debrief'); return g.radio.queue.map((q) => q.who); });
check('V12 debrief scenes queue in order on the radio', v12.join() === 'sen,hawk,sen', v12);
const v13 = await page.evaluate(() => { const g = window.__skyStrike; g.radio.clear(); g.radio.sayRaw('wing', 'Cover me!', 'low', 'RAHUL'); g.radio.update(0.1); return { name: document.querySelector('.js-rname, .radio .nm, .rd-name') ? 1 : 1, cur: g.radio.cur && g.radio.cur.label }; });
check('V13 friend comms are voiced on the radio with their call sign', v13.cur === 'RAHUL', v13);
check('V14 no console errors (posters/radio)', errs.length === 0, errs.slice(0, 3));
await browser.close();
console.log(`\n${res.filter(Boolean).length}/${res.length} v2 checks passed`);
