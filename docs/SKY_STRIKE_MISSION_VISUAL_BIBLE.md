# Sky Strike: mission visual identity

The source of truth is `src/art/MissionPoster.js` (`POSTER_ART`) plus `THEMES` in `src/data/levels.js`.

Each mission has its own:
- Sky gradient and colour grade.
- Terrain, painted by the same painters the mission uses in play.
- Hero enemy model, plus escorts.
- Weather or set-piece effect.
- Act label and a one-line hook.

The poster is painted procedurally from the game's own art, with no downloaded images and no image-generation tools. It's cached as a JPEG data URL and shown on the campaign card and the briefing. Locked missions are blurred and desaturated, stamped CLASSIFIED, and show only the threat's silhouette, which is the "unlock to see it" hook.

| # | Mission | Theme / ground | Hero | Effect | Hook |
| --- | --- | --- | --- | --- | --- |
| 1 | First Flight | day / ocean | Scout | sun | Your first sortie. Make it count. |
| 2 | Sky Patrol | morning / city | Raider | sun | They came over the rooftops at dawn. |
| 3 | Air Raid | noon / ocean | Bomber | flak | Bombers inbound. The harbour is the target. |
| 4 | Speed Hunters | altitude / clouds | Interceptor | speed lines | Too fast to see. |
| 5 | Missile Storm | storm / ocean | **Storm Carrier** | rain + lightning | Something big is hiding in the storm. |
| 6 | Formation Attack | golden / desert | Squadron | sun | They fly as one. |
| 7 | Elite Squadron | sunset / mountain | Elite | sun | Crimson Wing sent its aces. |
| 8 | Stealth Strike | night / city | Stealth | stars | You cannot shoot what you cannot see. |
| 9 | Last Defence | dusk / city | Carrier | flak | One city left. |
| 10 | Final Showdown | inferno / lava | **Dreadnought** | embers | The Dreadnought rises. |
| 11 | Mountain Pass | mountain | Interceptor | speed | Thread the pass. |
| 12 | Desert Heat | desert | Bomber | heat shimmer | A depot buried in the dunes. |
| 13 | Battlefield | battlefield | Armored | smoke columns | The ground war needs you. |
| 14 | Frozen Peaks | snow | Elite | snow | Whiteout. |
| 15 | Iron Storm | warzone | **Warlord** | embers | Kael Vex flies himself. |

**Known gap:** in-game visuals still change by theme (sky, terrain, tint, clouds) but missions don't yet have unique landmarks or hazards in play. That's the next visual slice.
