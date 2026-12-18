# v0.4.0 — Interactive Maps QA

## Verified
- Production TypeScript/Vite build: passed.
- Unit regression suite: 53 tests across 10 files, passed.
- New map state tests cover migration, normalization, field allowlisting, fog image projection/failure, cell positions and Warden-authorized player moves.
- Three-browser map smoke test: passed. Warden creates map, imports PNG, changes grid, enables fog, adds private notes; two isolated players receive only published maps. Tested actual decoded image pixels (revealed red test image, hidden pixels dark), inspected simulated wire payload for omitted original fogged source and private notes, confirmed private marker not transmitted. Assigned player moves a linked token, other player lacks movement controls, hidden destination blocked. Reveal/hide/unpublish propagate; refresh preserves records/routes and players reconnect. Desktop and 390px mobile widths have no horizontal overflow. No uncaught browser errors.
- Existing multiplayer smoke test: passed (invite, joining, admission lock, roster, removal/rejoin, public chat/private notes, offline roll and outbox delivery, duplicate tabs, Monster/NPC actions and mobile layout).
- Existing campaign smoke test: passed (legacy migration, world records/missions, objective publication, journal, session attendance, encounter tracker, command dashboard, complete export/restore, mobile layouts and chat).
- Visually inspected screenshots of Warden and player map workspaces; test image is a synthetic solid-color fixture, not an actual map asset.

## Reproduce

From the source folder:
```bash
npm install
npm run build
npm test -- --run
npm install --no-save --package-lock=false playwright ws
npx playwright install chromium
node qa/maps-smoke.mjs
node qa/session-smoke.mjs
node qa/campaign-smoke.mjs
```

Run browser smoke tests sequentially. They use local Vite port 5178 and simulated peer routing on port 9001. For a deployed build, the actual PeerJS transport is untouched. The test simulation does not establish real internet WebRTC/ICE, NAT traversal or TURN reliability; test separate devices and networks prior to a live game.

## Limits
Map backgrounds use compressed WebP (up to 1600px longest side, 400,000 data URL characters each, 1,600,000 characters per campaign). Back up campaign JSON regularly; browser storage is shared with other campaigns and data. A newly published fog-enabled map only transmits redacted pixels, but information already revealed cannot be recalled. No collision/line-of-sight automation, dynamic lighting, or cloud map storage. Measurement is in grid cells. Player movement is online-only and Warden-authoritative; no queued map movement when disconnected.
