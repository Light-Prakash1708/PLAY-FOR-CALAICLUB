# Test report: Sky Strike 2.0 (2026-11-29)

All suites ran in headless Chrome against `index.html`, with a local PeerServer for online play.

| Suite | Baseline v8.1 | 2.0 |
| --- | --- | --- |
| `npm run build` | OK (568 KB) | OK (about 600 KB) |
| `tools/qa/battle.mjs` (Team Battle, touch, cockpit, campaign radio) | 17/17 | 17/17 |
| `tools/qa/online.mjs` (2-browser CO-OP/VERSUS) | 15/15 | 15/15 |
| `tools/qa/suite.mjs` (campaign, menus, saves, perf) | 22/22 | 22/22 |
| `tools/qa/v2.mjs` (new) | n/a | 16/16 |

## What v2.mjs covers

- A forged premium item in LocalStorage is rejected; a server entitlement grants it in memory only.
- Coin purchase and equip; refused when the player is short.
- Pilot hub tabs.
- Survival roster, reinforcements, end condition and saved best.
- Daily objectives.
- Achievements pay out exactly once and unlock their trail.
- Event link branding, rule locking and medals.
- Analytics: off without a key, props sanitised, queue capped.
- Gamepad mapping and release.
- ULTRA graphics option.
- Admin page link opens in the game.
- No console errors.

## Not tested here (needs real accounts or devices)

- Supabase Edge Functions and the Razorpay checkout. The code is written, but there's no project or test keys yet.
- Android APK and the Electron/Steam build.
- Real low-end phones.
