// Bundles the modular source into one self-contained HTML file
// (dist/sky-strike.html) that runs by double-click, with fonts inlined.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';

const res = await build({ entryPoints: ['main.js'], bundle: true, format: 'iife', minify: true, write: false, target: 'es2019' });
let css = readFileSync('style.css', 'utf8');
css = css.replace(/url\("(assets\/fonts\/[^"]+)"\)/g, (_, p) => `url("data:font/woff2;base64,${readFileSync(p).toString('base64')}")`);
let html = readFileSync('index.html', 'utf8');
// Public runtime config from environment variables (Vercel project settings). Only PUBLIC values go here:
// the Supabase anon key, the Razorpay key id and the PostHog project key are designed to be public.
const pub = { supabaseUrl: process.env.SKY_SUPABASE_URL, supabaseAnonKey: process.env.SKY_SUPABASE_ANON_KEY, razorpayKeyId: process.env.SKY_RAZORPAY_KEY_ID, posthogKey: process.env.SKY_POSTHOG_KEY };
for (const k of Object.keys(pub)) if (!pub[k]) delete pub[k];
if (/secret|service/i.test(JSON.stringify(Object.keys(pub)))) throw new Error('refusing to embed secrets');
html = html.replace('<script type="module" src="main.js"></script>', `<script>window.SKY_CONFIG = ${JSON.stringify(pub)};</script>\n<script type="module" src="main.js"></script>`);
html = html.replace('<link rel="stylesheet" href="style.css">', () => `<style>${css}</style>`);
html = html.replace(/<script type="module" src="main.js"><\/script>/, () => `<script>${res.outputFiles[0].text.replace(/<\/script/g, '<\\/script')}</script>`);
mkdirSync('dist', { recursive: true });
writeFileSync('dist/sky-strike.html', html);
// developer build: same game with everything unlocked and a separate save slot
writeFileSync('dist/sky-strike-dev.html', html.replace('<title>SKY STRIKE</title>', '<title>SKY STRIKE (Dev)</title>\n<script>window.SKY_DEV = true;</script>'));
console.log('dist/sky-strike.html', (html.length / 1024).toFixed(0) + ' KB');

// dist/app: the same game as an installable web app (manifest + offline cache + icons).
// Upload this folder to any HTTPS host, or point Capacitor at it to build an APK.
rmSync('dist/app', { recursive: true, force: true });    // start clean so deleted pages never linger
mkdirSync('dist/app/assets/icons', { recursive: true });
// every build gets an id (hash of the game). It is stamped into the page, the service worker and version.json,
// so returning players are moved to a new deploy automatically (see sw.js and the update check below).
const BUILD = createHash('sha1').update(html).digest('hex').slice(0, 12);
const updater = `<script>(function () {
  var B = '${BUILD}'; window.SKY_BUILD = B;
  if (!('serviceWorker' in navigator) || (location.protocol !== 'https:' && !/[?&]swtest=1/.test(location.search))) return;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(function () {});
  // independent of the worker: ask the server which build is live; the game switches over at a calm moment
  function check() {
    fetch('version.json', { cache: 'no-store' }).then(function (x) { return x.json(); }).then(function (v) { if (v && v.build && v.build !== B) window.__skyUpdate = v.build; }).catch(function () {});
    navigator.serviceWorker.getRegistration().then(function (r) { if (r) r.update().catch(function () {}); }).catch(function () {});
  }
  window.__skyCheck = check;
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') check(); });
  window.addEventListener('focus', check);
  setTimeout(check, 4000); setInterval(check, 4 * 60 * 1000);
})();</script>`;
const pwa = html
  .replace('<title>SKY STRIKE</title>', '<title>SKY STRIKE</title>\n<link rel="manifest" href="manifest.webmanifest">\n<link rel="apple-touch-icon" href="assets/icons/icon-192.png">')
  .replace('</body>', () => updater + '\n</body>');
writeFileSync('dist/app/index.html', pwa);
for (const f of ['manifest.webmanifest', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png', 'assets/icons/icon-maskable-512.png']) copyFileSync(f, 'dist/app/' + f);
writeFileSync('dist/app/sw.js', readFileSync('sw.js', 'utf8').replaceAll('__BUILD__', BUILD));
writeFileSync('dist/app/version.json', JSON.stringify({ build: BUILD }));
console.log('build', BUILD);
console.log('dist/app/ (installable web app)');
