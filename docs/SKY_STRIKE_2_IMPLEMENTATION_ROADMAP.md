# Sky Strike 2.0: implementation roadmap and status

| Phase | Scope | Status (2026-11-29) |
| --- | --- | --- |
| 0 Audit | Five docs, baseline tests | Done |
| 1 Visual | ULTRA tier and auto-picked quality; cosmetic engine trails in battle and campaign | Partly done. Not done: Three.js hangar, new aircraft art, slow-motion kills (needs art direction and device benchmarks) |
| 2 Gameplay | **Survival mode** (priority 1); daily objectives | Done. Boss Rush, branching choices and voice acting are next |
| 3 Economy | Catalogue, central Inventory, achievements, dailies, medals, pilot hub UI | Done |
| 4 Backend | Supabase schema with RLS; Edge Functions for entitlements, Razorpay orders, verification, webhook and refunds; client adapter | Code done. **Not deployed:** needs a Supabase project plus Razorpay test keys from the owner |
| 5 Tournaments | Event links (branding, rules, end date), `admin.html`, medals, score-validation function, leaderboard tables | Done for links. Hosted leaderboard needs Phase 4 deployed |
| 6 Platforms | Gamepad support, Electron scaffold, Android checklist | Scaffold. No APK or Steam build produced |
| 7 Analytics | Anonymous event tracking (game_open, mission_*, battle_*, checkout_*, tournament_*) with an opt-out | Done (inactive until a key is set) |

## Next steps, in order

1. Create a Supabase project, run `supabase db push`, deploy the functions, set secrets, and add the env vars on Vercel.
2. Run Razorpay in test mode end to end, then live with the 3 test SKUs.
3. Make the leaderboard page for events.
4. Android: `npx cap add android` and a Play Billing plugin, then an internal test track.
5. Visual pass (hangar showcase, aircraft art).
6. Boss Rush.
7. Steam (only after the web beta has proven out).
