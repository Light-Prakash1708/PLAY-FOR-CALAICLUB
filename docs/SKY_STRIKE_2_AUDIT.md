# Sky Strike 2.0: Phase 0 audit

As of 2026-11-29, baseline `main` @ f3d767e (v8.1), tagged as branch `baseline-v8.1`. Work happens on `sky-strike-2.0`.

## Tests run on the baseline (actually executed)

| Suite | Command | Result |
| --- | --- | --- |
| Build | `npm run build` | OK, 568 KB single file |
| Team Battle | `node tools/qa/battle.mjs` | 17/17 |
| Online (2 browsers, local PeerServer) | `node tools/qa/online.mjs` | 15/15 |
| General (campaign, menus, saves, touch, perf) | `node tools/qa/suite.mjs` | 22/22 |

## What works

- 15-mission campaign (Operation Firebreak) with bosses, 10 aircraft, upgrades, daily reward and a versioned, validated save.
- Team Battle (2v2 to 4v4) with bots, a shrinking zone, missiles, flares, a shield, a cockpit view, target lock and the airbase take-off.
- Online CO-OP and VERSUS through a 6-letter room code (PeerJS, host-authoritative), with no sign-in.
- Touch and keyboard controls with rebinding; adaptive quality guard; PWA with offline cache; single-file build.

## Weaknesses found

| Area | Finding | Severity |
| --- | --- | --- |
| Security | `?dev=1` on the **live site** unlocked every aircraft and gave 999,999 coins (a separate save slot, but still a free full unlock) | High, **fixed** |
| Economy | Coins, unlocks and upgrades are plain LocalStorage numbers. That's fine for single-player, but nothing paid or competitive can rely on them. | High (design) |
| Accounts | No backend, cloud save, analytics or purchase verification | High for commercial use |
| Platform | No gamepad support (Steam needs it); Capacitor has a config file only, with no native project or plugins | Medium |
| Repo | `media/SKY-STRIKE-promo-reel.mp4` (37 MB) and `dist/` are committed. Clones are slow; dist commits are noisy. | Low |
| Online | No TURN relay, so some strict Wi-Fi networks can't connect | Medium |
| Visual | All 2D Canvas with good sprite caching (`PlaneArt` cache, `Terrain` cache, pooled VFX). There's no ULTRA tier and no auto-picked default. | Low, **fixed** |
| QA | Test files hard-code `/opt/npm-tools` and `/home/claude` paths | Low |

## Commercial audit

- **Coin flows:** mission payouts (`RewardManager.settle`), battle payouts (`Game.rewardBattle`), daily reward. **Sinks:** aircraft unlock and upgrades (`UpgradeManager`).
- **Manipulation risk:** anyone can edit the save. That's acceptable for earned single-player progress, so the rule is that premium ownership and tournament scores never come from the client (now enforced in `Inventory` and the backend).
- **Purchase verification points:** `create-order` (server price), `verify-payment` (signature plus captured status), `razorpay-webhook` (idempotent). Play Billing and Steam need separate adapters.

## Platform audit

- **PWA:** manifest and service worker OK (cache bumped to `sky-strike-v2-0`).
- **Android:** Capacitor config points at `dist/app`. `npx cap add android` hasn't been run, and Play Billing needs a native plugin.
- **Steam:** the game runs in Chromium, so Electron is compatible (`desktop/` scaffold added; not packaged or tested on Windows here).
