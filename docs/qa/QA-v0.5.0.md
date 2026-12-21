# v0.5.0 — Advanced Journaling & Fullscreen Map Workspaces QA

## Verified

- TypeScript/Vite production build and 75 unit tests across 13 test files.
- Six new journal-state unit tests: legacy normalization, fail-closed invalid audiences/archived state, recipient-specific allowlisted projection, hidden linked records/appendix exclusion, private copies, safe public parsing, templates/checklists/search, backup import and duplicate handling.
- `qa/journal-smoke.mjs`: three isolated Chromium browser contexts with a Warden and two characters, using the existing WebSocket-based PeerJS test double. Checked targeted publication, player preview, live withdrawal, archive/restore, private appendix, actual serialized peer messages, legacy personal-note redaction, formatting/checklists, note colors/icons/tags/pins, search, private copy/annotation, personal backup export/reimport, refresh persistence, crew-wide publication, campaign reference and private mission exclusion, desktop and 390px mobile overflow, fullscreen entry/exit in all three map workspaces, preserved map settings, board fit and fallback on a rejected native fullscreen request.
- `qa/campaign-smoke.mjs`: legacy migration, missions/objectives, world, session recaps, command center, journal publication, encounters, campaign backup, mobile and live sharing.
- `qa/advanced-maps-smoke.mjs`: calibration, per-player fog and decoded redacted pixels, layer restrictions, polygon/room reveal, lighting, preview, mobile and persistence.
- `qa/maps-smoke.mjs`: map creation, image upload, private fog/markers/notes, Warden-authorized movement, reload, reconnect, unpublishing and responsive layout.
- `qa/studio-smoke.mjs`: drawing, layer locks, undo/redo, grid, measurement, folder/ZIP/SVG/PDF import, token transparency, linkage, live privacy and asset backup.
- `qa/session-smoke.mjs`: invite/join, lock, reconnect, removal, chat, offline roll delivery, duplicate-tab prevention, monster/NPC actions and mobile.

Desktop captures were visually inspected for journal and fullscreen layout; mobile journal layouts were checked for horizontal overflow. The production PeerJS/WebRTC signaling and TURN path are **not** exercised by the local peer test double. Actual deployment and cross-network multiplayer remain a separate verification step.

## Reproduce

```bash
npm ci
npm test -- --run
npm run build
npm install --no-save --package-lock=false playwright ws
npx playwright install chromium
node qa/journal-smoke.mjs
node qa/campaign-smoke.mjs
node qa/advanced-maps-smoke.mjs
node qa/maps-smoke.mjs
node qa/studio-smoke.mjs
node qa/session-smoke.mjs
```

Optional: set QA_SCREENSHOT_DIR to an existing directory to save browser captures. Run one smoke suite at a time (the local mock uses a fixed port).

## Intentional boundaries

Player notebooks are local-first, private and separate from character exports; use Journal JSON backup/import to transfer them. Warden journal data remains in campaign backups, which contain private information. Handouts are read-only and available live while connected. Edits to published contents update recipients; previously viewed or copied information cannot be erased remotely. Access is tied to session character identity, not a new account/authentication service. Formatting uses a restricted Markdown subset, not arbitrary HTML or multi-user simultaneous editing. Existing map projection and fog privacy are preserved.
