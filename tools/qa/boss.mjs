import { open, BOT } from './lib.mjs';
const { browser, page, errs } = await open({ viewport: { width: 1280, height: 720 } });
await page.evaluate(BOT);
const st = await page.evaluate(() => {
  const g = window.__skyStrike; g.save.data.unlockedLevel = 15; g.startLevel(10); window.__bot(g, { god: true });
  const lv = g.world.level; lv.wavesCleared = 99; lv.waves = []; let n = 0;
  while (lv.bossState !== 'active' && n++ < 400) window.__ff(g, 0.25);
  return lv.bossState;
});
await page.waitForTimeout(2500);
await page.screenshot({ path: '/home/claude/qa/shots/boss1.png' });
// force a charge and a vent to see the tells
const r = await page.evaluate(() => { const g = window.__skyStrike, b = g.world.boss; b.tele = { a: b.def.phases[0].attacks.find((a) => a.kind === 'ring') || { kind: 'ring', count: 12, speed: 160, dmg: 6 }, t: 0.6, max: 0.9 }; return !!b; });
await page.waitForTimeout(250);
await page.screenshot({ path: '/home/claude/qa/shots/boss2.png' });
await page.waitForTimeout(600);
const v = await page.evaluate(() => { const b = window.__skyStrike.world.boss; return { vent: +b.vent.toFixed(2), hud: document.querySelector('.js-bosss').textContent, ph: document.querySelector('.js-bossph').textContent }; });
await page.screenshot({ path: '/home/claude/qa/shots/boss3.png' });
const dmg = await page.evaluate(() => { const g = window.__skyStrike, b = g.world.boss; b.vent = 2; b.invuln = 0; const h0 = b.hp; g.world.damageEnemy(b, 10, b.x, b.y, 0); const d1 = h0 - b.hp; b.vent = 0; const h1 = b.hp; g.world.damageEnemy(b, 10, b.x, b.y, 0); return [d1, h1 - b.hp]; });
const ok = st === "active" && v.vent > 0 && /WEAK POINT/.test(v.hud) && v.ph === "PHASE 1/3" && dmg[0] === 2 * dmg[1] && errs.length === 0;
console.log(`${ok ? "PASS" : "FAIL"}  boss: telegraph, weak-point window (2x damage), phase HUD  ${JSON.stringify({ st, v, dmg, errs })}`);
await browser.close();
