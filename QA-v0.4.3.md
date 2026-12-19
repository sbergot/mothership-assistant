# v0.4.3 — Grid Calibration, Advanced Fog of War & Lighting QA

## Verified

- TypeScript and Vite production build completed successfully.
- 69 unit tests across 12 files, including legacy campaign migration, calibration math, square and hex snapping, scaled distance, hex brushing, fog migration, rectangle/polygon/room/radius edits, explored memory and re-concealment, per-player layer restrictions, lighting projection, authorized movement, fail-closed invalid masks and character-registration protection.
- `qa/advanced-maps-smoke.mjs`: calibrated a real imported raster using two diagonal intersections and pixel origin controls, switched between live Maps and Studio, published to two isolated browser contexts, revealed different rectangular and polygonal areas, examined actual serialized map messages per recipient and decoded raster pixels, verified concealed contacts and lights were absent from the other player's data, hid/re-enabled a token layer, created and configured a cone flashlight and emergency ambience, concealed an audience while preserving exploration, revealed a drawn room, selected recipient preview, checked 390px mobile layout, and verified saved calibration/lighting after refresh.
- The previous `qa/maps-smoke.mjs` passed (image upload, fog pixels, private notes and markers, authorized movement, reconnect, unpublish and responsive layouts).
- The previous `qa/studio-smoke.mjs` passed (geometry, isolated layers, locks, undo/redo, grid modes, measure, PNG folder, duplicate detection, safe SVG/ZIP and PDF page, token transparency/linkage, player privacy, preview and asset backup).
- The previous `qa/session-smoke.mjs` and `qa/campaign-smoke.mjs` passed (original connection, chat, character, campaign, encounter, backup and mobile regression checks).

## Reproduce

```bash
npm ci
npm test -- --run
npm run build
npm install --no-save --package-lock=false playwright ws
npx playwright install chromium
node qa/advanced-maps-smoke.mjs
node qa/maps-smoke.mjs
node qa/studio-smoke.mjs
node qa/session-smoke.mjs
node qa/campaign-smoke.mjs
```

Run browser tests sequentially (ports 5178 and 9001). The browser tests use the isolated mock PeerJS relay, not real internet WebRTC/ICE. The release was tested with isolated Chromium browser contexts; platform-specific browser/graphics differences and public NAT traversal remain unverified.

## Known design bounds

- Two-point square calibration assumes axis-aligned printed lines; hex alignment is manual staggered-row pitch and offset. No scan-rotation, skew correction or automatic image grid recognition.
- Fog is quantized to 96 × 96 memory tiles per map. Room reveals include a small safety margin around the border. Explored-but-concealed regions retain mask memory, not their previously visible image.
- Warden-controlled token-radius reveal is manual. Lighting is visual and not a line-of-sight, dynamic-shadow or collision engine.
- Previously transmitted material cannot be recalled. The session uses the existing peer identity and admission controls; it is not an account-based authentication system. Lock a session after the crew joins and use explicit registration release for a disconnected player changing browsers.
- Existing browser storage limits apply. Keep campaign and asset-library backups. All clients should update to v0.4.3 before a session.
