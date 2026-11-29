# Sky Strike 2.0: architecture

```
main.js → Game (core/Game.js) ── GameLoop (rAF) ── update/render
  ├─ World (campaign)         ├─ BattleWorld (Team Battle / Survival) ── NetSync ⇄ Net (PeerJS)
  ├─ SaveManager (LocalStorage, validated, versioned)
  ├─ UpgradeManager / RewardManager (earned coins)
  ├─ Inventory  ← catalog.js         (NEW: single source of ownership)
  ├─ Progress   (NEW: achievements, daily objectives)
  ├─ Events     (NEW: sponsored editions via #event= link)
  ├─ Analytics  (NEW: PostHog, off unless a key is set, anonymous)
  ├─ Backend    (NEW: Supabase REST + Edge Functions, off unless configured)
  └─ UI: Menu, Hangar, Battle, Online, Pilot hub (NEW), Settings, Controls
```

## Trust boundaries

- **Client:** gameplay, earned coins, earned cosmetics. Edits only hurt the player's own game.
- **Server (Supabase):** entitlements, orders, transactions, tournament scores, leaderboards. Players have RLS read-only access to their own rows. Every write goes through Edge Functions with the service role.
- **Premium ownership:** `Inventory.owns()` checks in-memory entitlements fetched from `entitlements` on each launch. It never reads LocalStorage.

## Runtime config

Set at build time from environment variables and embedded as `window.SKY_CONFIG`. Only public values are embedded; the build refuses any key named like a secret.

| Env var | Use |
| --- | --- |
| `SKY_SUPABASE_URL`, `SKY_SUPABASE_ANON_KEY` | Accounts (anonymous), cloud save, entitlements |
| `SKY_RAZORPAY_KEY_ID` | Opens Checkout (web only) |
| `SKY_POSTHOG_KEY` | Analytics |

Server secrets are set with `supabase secrets set`: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`. The Supabase service role is provided automatically.

## Platforms

- **Web:** `dist/sky-strike.html` (single file) and `dist/app/` (PWA, plus `admin.html` for organisers).
- **Android:** Capacitor wraps `dist/app`. Purchases must use Play Billing (adapter not built); the web Razorpay store is hidden there.
- **Steam:** Electron (`desktop/`) loads the single file. Purchases need Steamworks microtransactions; there are no ads and no Razorpay inside Steam.
