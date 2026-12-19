# v0.4.1 + v0.4.2 — Map Studio and Asset Importer QA

## Verified
- TypeScript/Vite production build and 59 unit tests across 11 files.
- Map Studio browser smoke: map creation, rectangular and polygon rooms, wall movement and erasure, locked-layer rejection, door toggle, text/paint/stamps, undo/redo, square/hex/gridless and scaled measure.
- Imported actual transparent PNG from folder, safely rasterized SVG from ZIP, detected duplicate source file, selected PDF page 2 and rendered it with local PDF.js.
- Renamed asset, linked connected character, dragged asset onto map, set token size, rotation, visibility, health/status and movement permission; actual decoded alpha channel inspected.
- Player snapshot inspection verifies GM annotation text is excluded, hidden wall layer withheld and token layer lock disables player controls. Player preview excludes Warden-only geometry. Prior fog background projection/authorized movement tests pass.
- Asset library persists through reload and exported backup reimport skips duplicates. Map geometry persists through refresh at dedicated Studio endpoint.
- Checked desktop and 390px mobile with no horizontal overflow; visually reviewed screenshots.
- Existing session smoke and campaign smoke passed, including original character rolls, chat, session management, encounter and campaign backup behavior.
- All browser tests use the isolated local mock PeerJS relay, not real internet WebRTC/ICE. The production PeerJS code remains unchanged except shared map data extension.

## Reproduce

```bash
npm ci
npm run build
npm test -- --run
npm install --no-save --package-lock=false playwright ws
npx playwright install chromium
node qa/studio-smoke.mjs
node qa/maps-smoke.mjs
node qa/session-smoke.mjs
node qa/campaign-smoke.mjs
```

Run browser tests sequentially (ports 5178 and 9001). See README for storage limits, SVG support, fog semantics, manual health indicators, and separate asset-library backups. Real external connection, huge libraries, mobile touch gestures, all PDF/SVG variants and older browsers have not been comprehensively certified.
