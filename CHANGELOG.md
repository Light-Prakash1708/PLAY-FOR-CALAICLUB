# Changelog

## 2.0.0 (2026-11-29)

**Added**
- **Survival mode** (Team Battle setup, MODE → SURVIVAL): you alone against 2 foes, and another reinforcement joins about every 22 s (up to 7). The run lasts until you go down, or 10 minutes. Best time is saved.
- **Pilot hub** (menu tile):
  - Three daily objectives, the same for everyone on a given date.
  - 8 achievements, each paying out coins once.
  - A records tab, with an analytics opt-out.
  - A **cosmetics store** for engine trails, cosmetic only. Trails can be bought with coins or medals, unlocked through achievements, or bought as premium items (verified by the server).
- Central **Inventory** service and **item catalogue**. Premium ownership comes only from server entitlements, so editing LocalStorage cannot grant it.
- **Sponsored editions / tournaments:**
  - `admin.html` builds a branded `#event=` link with name, sponsor, logo, colour, rules, locked map/size/skill and an end date.
  - The game shows the event and enforces its rules.
  - Event battles award medals.
- **Backend (not deployed):**
  - Supabase schema with row-level security.
  - Edge Functions: `entitlements`, `create-order` (server-side price), `verify-payment` (signature plus captured check), `razorpay-webhook` (idempotent, revokes on refund) and `submit-score` (plausibility flags).
  - Client adapter, switched on by environment variables.
- **Analytics:** anonymous PostHog events that stay off until a key is set. Props are sanitised, the queue is capped, and players can opt out.
- **Gamepad support:** standard mapping (stick or d-pad to steer, A/RT fire, B missile, X boost, Y shield, LB flares, RB special, Start pause, Back view).
- **ULTRA graphics** and an auto-picked default from device memory and cores. The lag guard steps down from ULTRA.
- **Desktop (Electron) scaffold** for a future Steam build. Build-time public config (`SKY_*` env vars) that refuses secrets.

**Fixed**
- `?dev=1` no longer unlocks everything on the live site. It now works only on localhost or in the dev build.
- Survival's FIGHT button label.
- Service worker cache bumped to `sky-strike-v2-0`.

**Docs**
- `docs/` holds the audit, architecture, roadmap, risk register, monetisation spec, release checklists and test report.
