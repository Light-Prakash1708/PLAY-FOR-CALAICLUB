# Autonomous handoff (2026-11-29)

**Branch:** `social-and-cinematic`, merged into `main`. **Tests:** battle 17/17, online 18/18, suite 22/22, v2 20/20.

## Done this session

1. Removed the college fest / tournament direction:
   - Deleted `admin.html` and `src/systems/Events.js`, and removed the event banners and event tests.
   - The violet trail is now unlocked by the squad achievement.
   - Supabase tables were renamed to `challenges` / `challenge_entries` (never deployed, so nothing needed migrating).
2. Squad comms and tactics: `src/battle/Tactics.js`, BotBrain orders/formation, NetSync messages `cm`/`ct`/`sv`, the COMMS grid, keys 1–8 and G, and Enter for typed chat.
3. Social lobby: chat with emotes, a recent-squadmates list with bonds, a 25% co-op coin bonus, achievements (Wingmate, Wingmen, Squadron Leader) and new dailies (orders, online).
4. Mission posters (`src/art/MissionPoster.js`) on the campaign cards and the briefing, with locked missions shown as CLASSIFIED teasers.
5. Story: the Sen/Vex secret arc, debrief scenes (radio plus victory screen), boss half-health lines, reactive chatter, new comm/order radio sounds, and friend lines voiced through `Radio.sayRaw`.
6. Bug fix: the ULTRA graphics crash in `Background.renderFront`.

## Exact next action

Build one mission-specific mechanic: **M9 Last Defence → "defend the city radar"**. Add a `defend` objective type in `LevelManager` with an installation entity that has health. Enemies target it, and the mission fails if it falls. Show its health on the HUD, then add a qa check.

After that: per-mission landmarks, the comms tutorial tip, gamepad comms, and the portal build flag.
