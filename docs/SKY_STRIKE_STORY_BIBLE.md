# Sky Strike: story bible (Operation Firebreak)

**Conflict:** Crimson Wing, led by Warlord **Kael Vex**, holds the Coral Coast skies. **Phoenix Squadron** is the last free fighter wing.

## Cast (`src/story/script.js` CAST)

| Character | Role | Motivation |
| --- | --- | --- |
| **Ember** (the player) | The rookie | Earn a place, then become the pilot Vex fears |
| **Capt. Rhea Sen** | Phoenix Command | Guilt over leaving her wingman behind; she wants to end the war without repeating it |
| **Falcon** | Cocky wingman | Comic relief, fiercely loyal; shot down in M9 and back in M12 |
| **Hawk** | Steady wingman | Protective; the one who asks Sen the hard question |
| **Kael Vex**, once "Kestrel" | Antagonist | Left behind in the Coral Coast evacuation on Command's order; built Crimson Wing out of that betrayal |

## The secret, step by step

| Mission | Beat |
| --- | --- |
| M3 | Vex says "Rhea" on the radio. Hawk asks how he knows her. |
| M4 | Old Coral Coast charts. Sen lost her wingman there. |
| M5 | "Kestrel-class" carrier. Falcon almost says it. |
| M7 | "He always did." Sen promises the truth after the Dreadnought. |
| M10 | The confession: Vex is Kestrel. He also survived. |
| M13 | Vex watches Sen fly instead of attacking. |
| M14 | Sen orders: nobody fires on his chute. |
| M15 | Sen begs him to eject. In the debrief, he ejects, she comes back for him, and the war ends. |

## Structure

| Act | Missions | What happens |
| --- | --- | --- |
| Act I: The Rookie | 1–4 | Ember earns a place; Vex starts to notice |
| Act II: Counter-Attack | 5–10 | The fight turns; Falcon is downed; the Dreadnought falls |
| Act III: The Warlord | 11–15 | Vex escapes; the final duel |

## How the story is delivered

- **Mission start line**, plus a **mid** beat at 50% progress.
- **Boss lines** at boss arrival and at **half health**.
- **Win line** plus a **debrief scene** (2–3 lines). It's voiced over the radio and also shown on the victory screen.
- **Reactive chatter**: kill streak, 5-kill rampage, flying clean, low health. It's low priority and dropped when the radio is busy, so it never nags.
- **Recorded voices:** none yet. Lines use the browser's speech (each character has a voice profile). ElevenLabs mp3 files plug in through `VOICE_FILES`; record `PRIORITY_LINES` and the debriefs first.

## Continuity rules

- Falcon is absent from the radio between M9 and M12 (only his M9 debrief comes from the rescue chopper).
- Vex never says "Kestrel" himself until M10.
