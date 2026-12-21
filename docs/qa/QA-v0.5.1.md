# v0.5.1 — Immersive Map Experience QA

## Release scope

Updated the supplied v0.5.0 source archive (SHA-256 `06bb59da8e361cd35dee30b0c8fbdcd383879f928f034db68bece4c4be7035d0`). No new runtime dependency or campaign data schema migration is required. Existing Companion fonts, routes, journals and asset library remain in the source.

## Automated checks

| Check | Coverage | Result |
| --- | --- | --- |
| TypeScript and production Vite build | Application compile and production bundle | Pass |
| Vitest | 81 tests across 14 files, including 6 camera/signal tests | Pass |
| Immersive maps | Native and window fallback, canvas bounding rectangle matches viewport, floating overlays without reflow, cursor-anchored zoom, right-drag without map mutation, minimap, token HUD, clean view, chat, dice, live crew focus, persisted player camera, Studio room drawing, 390px mobile | Pass |
| Journaling | Legacy migration, private and recipient-specific content, image/layout, formatting, checklist, archival and backup, player handouts, publication/withdrawal, all three fullscreen workspaces and rejected-fullscreen fallback | Pass |
| Campaign | Legacy migration, missions, world records, session archive, encounter/round controls, private rolls, command center, backups, live sharing and mobile | Pass |
| Advanced maps | Grid alignment, per-player fog and decoded redacted pixels, recipient-filtered live signals, layer restrictions, lighting, room/polygon reveal, preview, mobile and persistence | Pass |
| Maps | Map creation, image upload, private fog/markers/notes, permitted token movement, refresh, reconnect, unpublish and responsive layouts | Pass |
| Studio | Geometry, polygon, object movement/erase, layer locks, undo/redo, grid, measurement, folder/ZIP/SVG/PDF import, token transparency, drag/drop, linked assets, privacy, preview and asset backup | Pass on rerun |
| Session | Invite/join/lock/reconnect, removal/rejoin, public chat/private notes, offline roll delivery, duplicate-tab prevention, monster/NPC actions and 390px mobile | Pass |

Chromium desktop captures of Warden, Player and Studio, plus a 390x844 player mobile capture, were visually inspected. Tool text fit and wrapping overlay positioning were refined. The Studio's first optional screenshot capture timed out; its functional assertions and complete smoke suite passed with screenshots disabled. A development hot-reload interrupted one extended advanced-map run; the extended test was repeated without source edits.

## Privacy and design

- Zoom, pan, fit, local grid visibility and local fog/lighting previews are UI-only; they do not mutate a map or its publication state.
- Player minimaps and token HUDs consume only the existing per-recipient public map projection. The original background, hidden markers, secret annotations and other players' exploration profiles are not delivered to the player.
- Signals must have finite normalized coordinates and refer to a published map. The Warden validates player pings against the sender's fog, then filters delivery per recipient. Only a Warden can force a focus. Signals are short-lived and do not enter persistent chat history.
- Native fullscreen requests the root document so existing modal and chat siblings are available. The map workspace itself remains mounted and routes remain unchanged. The in-window immersive mode is also available on browsers that reject native fullscreen.
- Camera and overlay choices are stored locally, not synchronized across devices or added to campaign exports.
- The tool palette follows the existing design. The map keeps its aspect ratio; empty space is possible when a map is fitted to a differently shaped viewport.

## Reproduce

From the extracted project directory, with a supported Node version (Node 22+ recommended):

```bash
npm ci
npm test -- --run
npm run build
npm install --no-save --package-lock=false playwright ws
npx playwright install chromium
node qa/immersive-maps-smoke.mjs
node qa/journal-smoke.mjs
node qa/campaign-smoke.mjs
node qa/advanced-maps-smoke.mjs
node qa/maps-smoke.mjs
node qa/studio-smoke.mjs
node qa/session-smoke.mjs
```

Tests use Vite on port 5178 and a mock PeerJS relay on 9001; run sequentially. Optional QA_SCREENSHOT_DIR points to a pre-created directory.

## Limits and follow-up

- Automated browser tests exercise isolated Warden and player browser contexts over the local test relay. Public internet PeerJS/WebRTC, NAT/TURN, Safari/Firefox, real mobile touch gestures and multi-monitor fullscreen must still be verified in deployment.
- No separate browser window is opened: the immersive map is a dedicated full-viewport workspace within the current session. Panel visibility is persisted, not arbitrary panel positions or widths. The touch pinch implementation is limited to empty-canvas Pan/Select usage, and physical-device behavior has not been independently proven.
- The token HUD supplies common focus/details/lock/share/roll commands; advanced editing remains in the inspector. Dice reuses existing actions, not a new character sheet or encounter overlay. No new screenshot export or 3D feature is included.
- The build emits existing Browserslist age and large-bundle warnings; production compilation succeeds.
