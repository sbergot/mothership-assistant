# QA report — v0.5.6 Tactical Maps & Exploration

## Release scope
Built on the complete v0.5.5 source. No dependency changes, no new storage keys and no destructive migration. Optional fields normalize when present. New entity assignments opt into live vitals; existing manually customized linked markers remain unchanged until synchronization is enabled. Existing art, journals, map editor, fog, larger dimensions and floating workspace are retained.

## Automated checks
- Production TypeScript/Vite build: PASS.
- Vitest: 142 tests passed across 20 files, including 13 tactical tests.
- New tests cover waypoint limits, malformed endpoint rejection, calibrated distance, path persistence, fog traversal, ownership, wall/door collision, individual exploration, private token reveal denial, concealed trail omission, linked vitals and redaction, journal/destination projection, hierarchy cycle prevention, free/movement-following lights, and undo for newly introduced properties.
- Existing regression suites include storage/startup, camera zoom/pan, floating layout, geometry, journaling, session state and transport.
- Python production smoke script (qa/workspace056-production.py) syntax: PASS. Browser launch attempted using installed Chromium wrapper; actual executable missing. Interactive map and live WebRTC validation NOT completed. The script is included for local execution.

## Manual acceptance checklist
1. Open a previous campaign without clearing storage. Confirm sheets, journal, saved map geometry, fullscreen layout, and 96-cell map sizes are intact.
2. In Warden Maps place a crew token. Assign a connected crew character and enable synchronization. Change HP or wounds in their character sheet; verify name/health/injury refresh. Repeat for NPC/monster. Disable synchronization and confirm custom labels remain editable. Confirm health/status are hidden unless health display is shared explicitly.
3. Select a token in either normal or immersive maps. Choose Route, add 2–3 points, inspect distance, undo a point, confirm. Select again to see the last route. Cancel via Escape. Check zoom/pan, inspector resizing, dropdowns, and token actions remain usable.
4. Connect two players on separate browsers. Give only one player movement authorization. Enforce wall blocking; test an open and closed door and a path crossing concealed tiles. Check generic movement result and server-authoritative position. Try unauthorized movement. In both player windows verify private geometry and path details are absent from received snapshots.
5. Turn on auto exploration and use Reveal nearby. Verify fog expands only for the assigned crew member, not the second player. Check individual visibility profiles, layer locks, and re-concealment. Flashlight should follow token, rotate on movement, and toggle; verify dim/blackout presets and scene preview.
6. Make ship/deck/room parent hierarchy. Create pins linked to map destinations and journal notes. Publish only one child and one journal to a selected player. Verify player navigation and journal text; unpublish a target and confirm links disappear. Confirm private destinations, unpublished journal IDs and Warden notes are absent from the recipient snapshot.
7. In Map Studio change parent property, undo/redo; verify route movements also participate in history and newer external map edits are not overwritten. Test placement workflows and shared fog privacy again.

## Intentional limits
- Routes contain up to 32 waypoints; they measure rather than enforce a movement budget. Direct moves also validate the traversed fog, not merely destination. Warden can override structural collision. Optional wall/door collision is centerline-based, not footprint collision or automatic navigation/pathfinding.
- Exploration adds visible area around an authorized crew token's destination only and preserves per-player explored history. It is radius-based, not ray-cast line of sight; Warden can reveal through walls. Unrevealed background pixels and hidden objects remain redacted before transfer; lighting is cosmetic and does not authorize information.
- Map destination links navigate published maps; they do not teleport or clone tokens. Journal integration references an existing Warden journal and displays authorized player entries; it does not duplicate notes or modify player notebooks.
- Vitals sync is read-only from character/NPC/monster records to map tokens; no damage is applied from the HUD. Offline entities retain their last known values. NPCs with no HP model provide injury status, not invented health.
- Use matching client version 0.5.6 for movement acknowledgments. No real network or visual browser pass claimed.
