// Mission posters: one original, procedurally painted key-art poster per campaign mission.
// Built from the game's own terrain painters and aircraft art, so every poster
// matches what the player then flies through. Rendered once, cached as image URLs.
//
// POSTER_ART is the Mission Visual Identity table: hero enemy, escorts, weather /
// effects, light and a one-line hook for each mission (see docs/SKY_STRIKE_MISSION_VISUAL_BIBLE.md).
import { THEMES } from '../data/levels.js';
import { groundTile } from '../systems/Terrain.js';
import { getSprite } from './PlaneArt.js';
import { ENEMY_ART, PLAYER_ART } from './planeSpecs.js';
import { ENEMIES } from '../data/enemies.js';

export const POSTER_ART = {
  1: { hero: 'scout', esc: ['scout', 'scout'], fx: 'sun', act: 'ACT I · THE ROOKIE', tag: 'Your first sortie. Make it count.' },
  2: { hero: 'fighter', esc: ['scout'], fx: 'sun', act: 'ACT I · THE ROOKIE', tag: 'They came over the rooftops at dawn.' },
  3: { hero: 'bomber', esc: ['scout', 'scout', 'fighter'], fx: 'flak', act: 'ACT I · THE ROOKIE', tag: 'Bombers inbound. The harbour is the target.' },
  4: { hero: 'interceptor', esc: ['interceptor'], fx: 'speed', act: 'ACT I · THE ROOKIE', tag: 'Too fast to see. Too fast to run from.' },
  5: { hero: 'stormCarrier', esc: ['fighter', 'fighter'], fx: 'storm', act: 'ACT II · COUNTER-ATTACK', tag: 'Something big is hiding in the storm.', boss: true },
  6: { hero: 'squadron', esc: ['squadron', 'squadron', 'squadron'], fx: 'sun', act: 'ACT II · COUNTER-ATTACK', tag: 'They fly as one. Break the formation.' },
  7: { hero: 'elite', esc: ['elite'], fx: 'sun', act: 'ACT II · COUNTER-ATTACK', tag: 'Crimson Wing sent its aces.' },
  8: { hero: 'stealth', esc: ['stealth'], fx: 'stars', act: 'ACT II · COUNTER-ATTACK', tag: 'You cannot shoot what you cannot see.' },
  9: { hero: 'carrier', esc: ['fighter', 'interceptor', 'fighter'], fx: 'flak', act: 'ACT II · COUNTER-ATTACK', tag: 'Every jet they have. One city left.' },
  10: { hero: 'dreadnought', esc: ['elite', 'elite'], fx: 'embers', act: 'ACT II · COUNTER-ATTACK', tag: 'The Dreadnought rises. End this.', boss: true },
  11: { hero: 'interceptor', esc: ['fighter', 'fighter'], fx: 'speed', act: 'ACT III · THE WARLORD', tag: 'Thread the pass. Walls of rock on both sides.' },
  12: { hero: 'bomber', esc: ['interceptor', 'fighter'], fx: 'heat', act: 'ACT III · THE WARLORD', tag: 'A weapons depot buried in the dunes.' },
  13: { hero: 'armored', esc: ['fighter', 'fighter', 'scout'], fx: 'smoke', act: 'ACT III · THE WARLORD', tag: 'The ground war needs you overhead.' },
  14: { hero: 'elite', esc: ['stealth', 'interceptor'], fx: 'snow', act: 'ACT III · THE WARLORD', tag: 'Whiteout. Radar is useless up here.' },
  15: { hero: 'warlord', esc: ['elite', 'elite', 'squadron'], fx: 'embers', act: 'ACT III · THE WARLORD', tag: 'Kael Vex flies himself. Bring him down.', boss: true },
};

const W = 640, H = 300;
const cache = new Map();
function rng(seed) { let s = seed * 9301 + 49297; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

/** Returns a cached data URL for mission `l` (locked posters are painted dark and blurred). */
export function posterURL(l, locked) {
  const key = l.id + (locked ? 'L' : '');
  if (cache.has(key)) return cache.get(key);
  let url = '';
  try { url = paint(l, locked).toDataURL('image/jpeg', 0.82); } catch (_) { url = ''; }
  cache.set(key, url);
  return url;
}

function sprite(type, size) {
  const spec = ENEMY_ART[type] || PLAYER_ART[type];
  if (!spec) return null;
  return getSprite('poster-' + type + size, spec, size);
}
function plane(g, type, x, y, a, size, glow) {
  const spr = sprite(type, size); if (!spr) return;
  g.save(); g.translate(x, y);
  // ground shadow
  g.save(); g.translate(18, 26); g.rotate(a); g.globalAlpha = 0.28; g.filter = 'blur(3px) brightness(0)';
  g.drawImage(spr.c, -spr.half, -spr.half, spr.half * 2, spr.half * 2); g.restore();
  g.rotate(a);
  if (glow) { g.shadowColor = glow; g.shadowBlur = 18; }
  g.drawImage(spr.c, -spr.half, -spr.half, spr.half * 2, spr.half * 2);
  // engine flame behind the jet (planes point up, so "behind" is +y)
  const fl = g.createRadialGradient(0, spr.half * 0.78, 1, 0, spr.half * 0.78, size * 0.42);
  fl.addColorStop(0, 'rgba(255,240,200,0.95)'); fl.addColorStop(0.4, 'rgba(255,150,60,0.6)'); fl.addColorStop(1, 'rgba(255,90,40,0)');
  g.shadowBlur = 0; g.fillStyle = fl; g.beginPath(); g.ellipse(0, spr.half * 0.86, size * 0.12, size * 0.38, 0, 0, Math.PI * 2); g.fill();
  g.restore();
}

function paint(l, locked) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), th = THEMES[l.theme] || THEMES.day, art = POSTER_ART[l.id] || POSTER_ART[1], r = rng(l.id * 7 + 3);
  // 1. terrain far below (the same painter the mission uses), tilted for depth
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, th.top); sky.addColorStop(1, th.bottom);
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  if (th.ground) {
    const tile = groundTile(th.ground, th.tint);
    g.save();
    g.translate(W / 2, H * 0.62); g.transform(1, 0, -0.18, 0.55, 0, 0); g.rotate(-0.12 + r() * 0.24);
    const pat = g.createPattern(tile, 'repeat'); pat.setTransform(new DOMMatrix().scale(0.42).translate(r() * 900, r() * 900));
    g.fillStyle = pat; g.fillRect(-W * 1.6, -H * 1.4, W * 3.2, H * 2.8);
    g.restore();
    // aerial haze: terrain fades into sky toward the horizon
    const hz = g.createLinearGradient(0, 0, 0, H);
    hz.addColorStop(0, th.top); hz.addColorStop(0.22, th.bottom); hz.addColorStop(0.5, 'rgba(0,0,0,0)');
    g.fillStyle = hz; g.fillRect(0, 0, W, H);
  }
  if (th.tint) { g.fillStyle = th.tint; g.fillRect(0, 0, W, H); }
  // 2. light source
  if (art.fx === 'sun' || art.fx === 'heat') {
    const sx = W * (0.15 + r() * 0.2), sun = g.createRadialGradient(sx, H * 0.18, 4, sx, H * 0.18, 260);
    sun.addColorStop(0, 'rgba(255,250,225,0.95)'); sun.addColorStop(0.15, 'rgba(255,230,170,0.5)'); sun.addColorStop(1, 'rgba(255,220,150,0)');
    g.globalCompositeOperation = 'screen'; g.fillStyle = sun; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
  }
  if (art.fx === 'stars' || th.stars) for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`; g.fillRect(r() * W, r() * H * 0.45, 1.4, 1.4); }
  // 3. cloud banks
  const cc = th.cloud || ['#fff', '#eee', '#ccc'];
  for (let i = 0; i < 7; i++) {
    const cx = r() * W, cy = H * (0.25 + r() * 0.7), s = 40 + r() * 70;
    g.globalAlpha = 0.55 + r() * 0.3;
    for (let k = 0; k < 5; k++) { g.fillStyle = cc[k % cc.length]; g.beginPath(); g.arc(cx + (k - 2) * s * 0.45, cy + Math.sin(k * 1.7) * s * 0.18, s * (0.5 + (k % 2) * 0.2), 0, Math.PI * 2); g.fill(); }
  }
  g.globalAlpha = 1;
  // 4. combat: escorts, hero enemy, the player's jet chasing with tracers
  const hx = W * 0.66, hy = H * 0.44, heroSize = art.boss ? Math.min(150, (ENEMIES[art.hero] || {}).size * 1.6 || 120) : 74;
  const ha = -0.55 - r() * 0.3;
  art.esc.forEach((t, i) => plane(g, t, hx + (i % 2 ? 1 : -1) * (70 + i * 34), hy + 50 + i * 26, ha + (r() - 0.5) * 0.2, 34, null));
  if (locked) {
    // classified: only a silhouette of the threat
    const spr = sprite(art.hero, heroSize);
    if (spr) { g.save(); g.translate(hx, hy); g.rotate(ha); g.filter = 'brightness(0)'; g.globalAlpha = 0.85; g.drawImage(spr.c, -spr.half, -spr.half, spr.half * 2, spr.half * 2); g.restore(); }
  } else plane(g, art.hero, hx, hy, ha, heroSize, art.boss ? 'rgba(255,80,60,0.7)' : null);
  const px = W * 0.2, py = H * 0.82, pa = Math.atan2(hy - py, hx - px) + Math.PI / 2;
  if (!locked) {
    g.strokeStyle = 'rgba(255,230,140,0.85)'; g.lineWidth = 2;
    for (let i = 0; i < 4; i++) { const t0 = 0.18 + i * 0.12; g.beginPath(); g.moveTo(px + (hx - px) * t0, py + (hy - py) * t0); g.lineTo(px + (hx - px) * (t0 + 0.06), py + (hy - py) * (t0 + 0.06)); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(px - 60, py + 90); g.quadraticCurveTo(px - 10, py + 30, px, py); g.stroke();
  }
  plane(g, 'ember', px, py, pa, 46, null);
  // 5. weather and set-piece effects
  g.save();
  if (art.fx === 'storm') { g.strokeStyle = 'rgba(220,235,245,0.35)'; g.lineWidth = 1.2; for (let i = 0; i < 120; i++) { const x = r() * W, y = r() * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y + 18); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2.5; g.beginPath(); let x = W * 0.42, y = 0; g.moveTo(x, y); while (y < H * 0.6) { x += (r() - 0.5) * 40; y += 24; g.lineTo(x, y); } g.stroke(); }
  if (art.fx === 'flak') for (let i = 0; i < 14; i++) { const x = r() * W, y = r() * H * 0.8, s = 6 + r() * 12; const f = g.createRadialGradient(x, y, 0, x, y, s * 2); f.addColorStop(0, 'rgba(255,220,150,0.9)'); f.addColorStop(0.4, 'rgba(90,80,80,0.6)'); f.addColorStop(1, 'rgba(60,60,60,0)'); g.fillStyle = f; g.beginPath(); g.arc(x, y, s * 2, 0, Math.PI * 2); g.fill(); }
  if (art.fx === 'speed') { g.strokeStyle = 'rgba(255,255,255,0.4)'; for (let i = 0; i < 40; i++) { const y = r() * H, x = r() * W; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 120 + r() * 160, y - 40 - r() * 50); g.stroke(); } }
  if (art.fx === 'embers') for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,${120 + r() * 100},60,${0.4 + r() * 0.6})`; g.beginPath(); g.arc(r() * W, r() * H, 1 + r() * 2.2, 0, Math.PI * 2); g.fill(); }
  if (art.fx === 'snow') for (let i = 0; i < 110; i++) { g.fillStyle = `rgba(255,255,255,${0.5 + r() * 0.5})`; g.beginPath(); g.arc(r() * W, r() * H, 0.8 + r() * 2, 0, Math.PI * 2); g.fill(); }
  if (art.fx === 'smoke' || art.fx === 'heat') for (let i = 0; i < 4; i++) { const x = W * (0.08 + r() * 0.9), y = H; const sm = g.createLinearGradient(x, y, x + 40, 0); sm.addColorStop(0, art.fx === 'heat' ? 'rgba(255,220,170,0.35)' : 'rgba(40,40,40,0.55)'); sm.addColorStop(1, 'rgba(60,60,60,0)'); g.fillStyle = sm; g.beginPath(); g.moveTo(x - 14, y); g.quadraticCurveTo(x + 30, H * 0.5, x + 70, 0); g.lineTo(x + 130, 0); g.quadraticCurveTo(x + 60, H * 0.5, x + 14, y); g.fill(); }
  g.restore();
  // 6. cinematic grade + vignette
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
  const bottom = g.createLinearGradient(0, H * 0.45, 0, H);
  bottom.addColorStop(0, 'rgba(8,12,20,0)'); bottom.addColorStop(1, 'rgba(8,12,20,0.78)');
  g.fillStyle = bottom; g.fillRect(0, 0, W, H);
  if (locked) {
    const out = document.createElement('canvas'); out.width = W; out.height = H;
    const o = out.getContext('2d'); o.filter = 'blur(5px) saturate(0.35) brightness(0.55)'; o.drawImage(c, 0, 0); o.filter = 'none';
    o.save(); o.translate(W * 0.5, H * 0.42); o.rotate(-0.12);
    o.strokeStyle = 'rgba(226,59,63,0.9)'; o.lineWidth = 5; o.strokeRect(-150, -34, 300, 68);
    o.fillStyle = 'rgba(226,59,63,0.95)'; o.font = '400 54px "Bebas Neue", Impact, sans-serif'; o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillText('CLASSIFIED', 0, 3);
    o.restore();
    return out;
  }
  return c;
}
