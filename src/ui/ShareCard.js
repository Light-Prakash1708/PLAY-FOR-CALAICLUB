// Share card: a 1080x1350 picture of a battle result (made for Instagram / WhatsApp / X),
// with the pilot's avatar, the headline, their stats and a "beat my score" challenge line.
import { avatarSVG } from './ProfileUI.js';

const W = 1080, H = 1350;

function loadSVG(svg) {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => res(img); img.onerror = () => res(null);
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.includes('xmlns') ? svg : svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'));
  });
}

/** Draws the card and returns { canvas, blob }. */
export async function makeShareCard(r, pilot, avatar) {
  const me = r.board.find((b) => b.human) || { kills: 0, assists: 0, deaths: 0, dmg: 0 };
  const won = r.mode !== 'survival' && r.winner === me.team;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  // sky
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, won ? '#0B2A4A' : '#2A0F1A'); sky.addColorStop(0.55, '#0A1424'); sky.addColorStop(1, '#05080F');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  // speed streaks
  g.globalAlpha = 0.18;
  for (let i = 0; i < 26; i++) {
    const y = (i * 97) % H, x = (i * 331) % W, len = 180 + (i * 53) % 260;
    g.strokeStyle = i % 3 ? '#7FB3FF' : '#FFD24A'; g.lineWidth = 2 + (i % 3);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - len, y + len * 0.35); g.stroke();
  }
  g.globalAlpha = 1;
  // glow behind the avatar
  const glow = g.createRadialGradient(W / 2, 430, 20, W / 2, 430, 380);
  glow.addColorStop(0, won ? 'rgba(90,230,215,0.45)' : 'rgba(255,90,110,0.35)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = glow; g.fillRect(0, 0, W, 900);

  g.textAlign = 'center';
  g.fillStyle = '#FFD24A'; g.font = '800 46px system-ui, sans-serif';
  g.fillText('SKY STRIKE', W / 2, 110);
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.font = '600 28px system-ui, sans-serif';
  g.fillText(`${r.mode === 'survival' ? 'SURVIVAL' : `${r.size}v${r.size} TEAM BATTLE`} · ${String(r.map || '').toUpperCase()}`, W / 2, 160);

  const img = await loadSVG(avatarSVG(avatar));
  if (img) {
    g.save(); g.beginPath(); g.arc(W / 2, 430, 210, 0, Math.PI * 2); g.closePath();
    g.fillStyle = 'rgba(255,255,255,0.06)'; g.fill(); g.clip();
    g.drawImage(img, W / 2 - 230, 200, 460, 460); g.restore();
    g.lineWidth = 8; g.strokeStyle = won ? '#5AE6D7' : r.mode === 'survival' ? '#FFD24A' : '#FF5A6E';
    g.beginPath(); g.arc(W / 2, 430, 214, 0, Math.PI * 2); g.stroke();
  }
  g.fillStyle = '#fff'; g.font = '800 64px system-ui, sans-serif';
  g.fillText(String(pilot || 'PILOT').toUpperCase(), W / 2, 740);

  g.font = '900 104px system-ui, sans-serif';
  g.fillStyle = won ? '#5AE6D7' : r.mode === 'survival' ? '#FFD24A' : '#FF8A9A';
  g.fillText(r.title, W / 2, 870, W - 80);

  // stat tiles
  const stats = r.mode === 'survival'
    ? [['WAVES', r.waves || 0], ['KILLS', me.kills], ['TIME', `${Math.floor(r.time / 60)}:${String(Math.floor(r.time % 60)).padStart(2, '0')}`]]
    : [['KILLS', me.kills], ['ASSISTS', me.assists], ['SCORE', `${r.score[0]}-${r.score[1]}`]];
  const tw = 290, gap = 30, x0 = (W - (tw * 3 + gap * 2)) / 2;
  stats.forEach(([k, v], i) => {
    const x = x0 + i * (tw + gap), y = 950;
    g.fillStyle = 'rgba(255,255,255,0.08)'; roundRect(g, x, y, tw, 170, 26); g.fill();
    g.fillStyle = '#fff'; g.font = '800 76px system-ui, sans-serif'; g.fillText(String(v), x + tw / 2, y + 95);
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.font = '700 26px system-ui, sans-serif'; g.fillText(k, x + tw / 2, y + 142);
  });
  g.fillStyle = '#FFD24A'; g.font = '800 40px system-ui, sans-serif';
  g.fillText(r.mode === 'survival' ? `CAN YOU BEAT WAVE ${r.waves || 0}?` : `CAN YOU BEAT ${me.kills} KILLS?`, W / 2, 1210);
  g.fillStyle = 'rgba(255,255,255,0.5)'; g.font = '600 28px system-ui, sans-serif';
  g.fillText(location.protocol === 'file:' ? 'Play free in your browser' : location.host, W / 2, 1268);

  const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
  return { canvas: c, blob };
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

/** Opens the phone's share sheet with the card (and a challenge link); falls back to a download. */
export async function shareCard(r, pilot, avatar, link, text) {
  const { blob } = await makeShareCard(r, pilot, avatar);
  if (!blob) return 'fail';
  const file = new File([blob], 'sky-strike-result.png', { type: 'image/png' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Sky Strike', text: `${text} ${link || ''}`.trim() });
      return 'shared';
    }
  } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'sky-strike-result.png';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return 'downloaded';
}
