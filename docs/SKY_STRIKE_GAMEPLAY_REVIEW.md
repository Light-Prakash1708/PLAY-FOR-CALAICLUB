# Sky Strike: gameplay review (2026-11-29)

Reviewed by running the game in headless Chrome: screenshots, automated playthroughs and two-browser online matches. **Not reviewed:** real phones, real gamepads, or a human playtest.

## Findings and what was done

| # | Problem (observed) | Fix this iteration |
| --- | --- | --- |
| 1 | Multiplayer had no interaction between players beyond both being in the match | **Squad comms**: 4 orders, 4 quick-chat lines, a ping, typed chat (Enter), a lobby chat with emotes, "SAVED BY ..." callouts, squad bonds, a 25% co-op bonus |
| 2 | AI wingmen ignored the player | **Tactics** in BotBrain: FOCUS (all hit your target), COVER (hunt your chasers), FORM UP (V-formation, break only to defend), FREE. Wingmen answer by voice. |
| 3 | The campaign list was numbered boxes; missions looked the same | **Mission posters** and CLASSIFIED teasers for locked missions |
| 4 | The story was disconnected one-liners | Sen/Vex secret arc, 15 debrief scenes, boss half-health lines, reactive chatter |
| 5 | ULTRA graphics crashed the campaign renderer (background particles read past the end of their array) | Fixed in `Background.renderFront` |

## Backlog (scored: Impact / Effort / Risk)

| Priority | Item | I/E/R |
| --- | --- | --- |
| 1 | Mission-specific mechanics: escort, defend an installation, hazard flight (M9, M11, M13 are strong candidates) | H/H/M |
| 2 | In-mission landmarks and hazards per mission (towers, carriers, AA sites) | H/M/L |
| 3 | First-time tutorial overlay for comms (a one-time "press 3 to form up" tip) | M/L/L |
| 4 | Gamepad mapping for comms (d-pad is steering; use L3/R3 or hold LB plus face buttons) | M/L/L |
| 5 | Recorded ElevenLabs voices for the M10 and M15 debriefs and boss lines | H/M/L (needs the owner's account) |
| 6 | Boss Rush mode | M/M/L |
| 7 | Hangar 3D showcase (benchmark first) | M/H/M |
