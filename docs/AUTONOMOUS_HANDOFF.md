
## 2026-11-29 · Battle feel, voice and view pass
- Controls: Team Battle now turns like the campaign (sensitivity applied, throttle follows stick push down to 30%, smaller dead zone, soft map edge instead of a hard yank, further look-ahead).
- Squad voice: your own commands are spoken in your voice; wingmen and friends each have a distinct voice (pitch, speed, system voice) and radio chirp; every command button has its own sound; radio static plays under speech.
- Survival: numbered waves, 3 lives with respawn, full repair and rearm between waves, bonus life every 3 waves, fixed arena (no shrinking zone), best wave saved, wave coins.
- Views: cockpit view removed. New default CHASE CAM: the world rotates so your jet always points up, the camera swings behind with a little lag, speed streaks and film-frame edges; TACTICAL (north-up) remains on V / the HUD button.
- Cinematic: kill cam (camera leans to the wreck during the slow-mo), sub-bass impact on your kills, dark animated debrief with your stat tiles.
- Share: SHARE RESULT makes a 1080x1350 result card (avatar, headline, stats, "can you beat…") and opens the share sheet or downloads it.
- Verified by automated tests only (battle 17, online 18, suite 22, v2 22, boss, profile, voice). Not yet checked on real phones, real microphones or with players.

## 2026-11-29 · Returning players always get the latest version
- Cause: the old service worker served the game cache-first and its file never changed between deploys, so browsers never saw an update and kept the first version they cached.
- Now: every build has an id (hash) stamped into index.html, sw.js and version.json. The worker fetches the page network-first (cache only when offline). Open tabs check version.json when they regain focus and every 4 minutes, and reload to the new build only when the player is on the title screen or menu (never mid-match or in an online room). Vercel headers: `/`, `/index.html`, `/sw.js`, `/manifest.webmanifest` no-cache; `/version.json` no-store.
- One-time migration: browsers still on the old worker switch over the next time they check for a worker update; the new worker then reloads those pages once.
- Tested locally (tools: /tmp scripts, `?swtest=1` enables the worker on http://localhost): new tab after deploy gets the new build, open tab on the menu updates on focus, no reload during a battle (updates on return to menu), offline still opens.
