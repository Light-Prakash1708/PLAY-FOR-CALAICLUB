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
const v4a = await G(() => { const w = window.__skyStrike.battle; return { mode: w.mode.id, mine: w.fighters.filter((f) => f.team === 0).length, foes: w.fighters.filter((f) => f.team === 1).length, alive: w.fighters.filter((f) => f.team === 1 && f.alive).length, trail: w.humans[0].trailRGB }; });
check('V4 survival: solo vs 2 foes, 5 reinforcements waiting, equipped trail', v4a.mode === 'survival' && v4a.mine === 1 && v4a.foes === 7 && v4a.alive === 2 && v4a.trail === '90,230,215', v4a);
await page.waitForTimeout(1500);
await G(() => { const w = window.__skyStrike.battle; w.killFighter(w.humans[0], w.fighters.find((f) => f.team === 1 && f.alive), 'bullet'); });
await page.waitForSelector('#s-bresult.on', { timeout: 9000 });
const v4b = await G(() => { const g = window.__skyStrike; return { title: document.querySelector('#s-bresult .js-rt').textContent, best: g.save.data.battle.survivalBest, played: g.save.data.battle.played }; });
check('V4b dying ends survival with SURVIVED time and a saved best', /^SURVIVED \d+:\d\d$/.test(v4b.title) && v4b.best >= 1 && v4b.played === 0, v4b);
const v4c = await G(() => { const g = window.__skyStrike; const d = g.progress.daily(); return d.map((o) => o.id + ':' + o.prog); });
check('V4c daily objectives track progress', Array.isArray(v4c) && v4c.length === 3, v4c);

// V5: achievements pay out once
const v5 = await G(() => { const g = window.__skyStrike, d = g.save.data; d.stats.kills = 100; const c0 = d.coins; const e1 = g.progress.settle(); const c1 = d.coins; const e2 = g.progress.settle(); return { first: e1.map((e) => e.name), paid: c1 - c0, again: e2.length, crimson: g.inventory.owns('trail_crimson') }; });
check('V5 achievements pay once and unlock the Crimson trail', v5.paid >= 600 && v5.again === 0 && v5.crimson, v5);
await browser.close();

// V6: tournament event link brands the game and locks the rules
({ browser, page, errs: errs } = await open({ viewport: { width: 1280, height: 720 }, url: `http://localhost:8765/index.html#event=${evCode}` }));
const v6a = await G(() => ({ banner: document.querySelector('.js-evb').textContent, shown: document.querySelector('.js-evb').style.display !== 'none', hash: location.hash }));
check('V6 event link shows the branded banner and cleans the URL', v6a.shown && /SNU Gaming Fest/.test(v6a.banner) && !/event=/.test(v6a.hash), v6a);
await page.click('[data-act=battle]', { force: true }); await page.waitForTimeout(300);
await page.screenshot({ path: '/home/claude/qa/shots/v2_event.png' });
await page.click('[data-act=bmap][data-id=desert]', { force: true });
await page.click('[data-act=bfight]', { force: true }); await page.waitForTimeout(400);
const v6b = await G(() => { const w = window.__skyStrike.battle; return { map: w.map.id, size: w.mode.size, diff: w.cfg.difficulty, event: w.cfg.event }; });
check('V6b event rules applied (map, size, skill)', v6b.map === 'ocean' && v6b.size === 2 && v6b.diff === 'easy' && v6b.event === 'snu-gaming-fest', v6b);
const m0 = await G(() => window.__skyStrike.save.data.meta.medals);
await page.waitForTimeout(5300);
await G(() => window.__skyStrike.battle._end(0));
await page.waitForSelector('#s-bresult.on', { timeout: 9000 });
const m1 = await G(() => window.__skyStrike.save.data.meta.medals);
check('V6c event battles award medals', m1 - m0 === 3, { m0, m1 });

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

// V11: admin page link opens in the game
({ browser, page } = await open({ url: 'http://localhost:8765/admin.html', stayOnLoading: true }).catch(async () => { const { chromium } = await import('/opt/npm-tools/node_modules/playwright/index.mjs'); const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] }); const p = await b.newPage(); await p.goto('http://localhost:8765/admin.html'); return { browser: b, page: p }; }));
await page.fill('#n', 'Campus Cup'); await page.selectOption('#m', 'city'); await page.click('#go');
const link = await page.textContent('#link');
await browser.close();
({ browser, page } = await open({ url: link.replace(/^.*?#/, 'http://localhost:8765/index.html#') }));
const v11 = await page.evaluate(() => window.__skyStrike.events.current && window.__skyStrike.events.current.n);
check('V11 admin-generated link opens as an event in the game', v11 === 'Campus Cup', { link: link.slice(0, 60), v11 });
await browser.close();
console.log(`\n${res.filter(Boolean).length}/${res.length} v2 checks passed`);
