# Sky Strike: QA scorecard (2026-11-29, headless Chrome on Linux)

| Suite | Result |
| --- | --- |
| `npm run build` | OK (about 640 KB single file) |
| `tools/qa/battle.mjs` | 17/17 |
| `tools/qa/online.mjs` (2 browsers, local PeerServer) | 18/18, including lobby chat, battle chat/quick chat and the guest's orders reaching the host |
| `tools/qa/suite.mjs` | 22/22 (two tests updated: ULTRA is now a valid quality setting, and the reward check includes objective payouts) |
| `tools/qa/v2.mjs` | 20/20: inventory, survival, tactics (formation, focus, comms grid), posters, debrief scenes, voiced comms, analytics, gamepad |

## Readiness gates

| Gate | Status |
| --- | --- |
| First-time player can start fast | Pass (no sign-up) |
| Every mission visually distinct | **Partial:** posters and themes are distinct; in-play landmarks are not yet |
| Varied mission objectives | **Partial** (kills, waves, boss, survive); escort and defend are missing |
| Story continuity | Pass (see story bible) |
| Purchases unforgeable on the client | Pass (V1) |
| Purchases sandbox-tested | **Blocked:** needs Supabase plus Razorpay test keys |
| Performance measured on real devices | **Not done:** no device lab here |
| Store assets, trailer, privacy policy | **Not done** |
