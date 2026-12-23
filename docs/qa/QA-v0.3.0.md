# v0.3.0 — release validation

## Automated validation
- `npm test -- --run`: 48 tests passed in 9 files, including all 39 previous tests.
- `npm run build`: TypeScript and Vite production build succeeded.
- Campaign tests cover existing game migration, malformed record normalization, campaign export/import envelope, linked record deletion, one active session/encounter, attendee capture, encounter ordering/rounds/skip-out behavior, and explicit allowlisted player publication.
- Routes round-trip all old and new Warden and player views.

## Browser functional validation
Multi-browser testing uses Chromium, separate Warden/player contexts and a simulated local transport:
- Legacy game with no campaign data opens the Command Center, creates persistent missions and objectives, records locations/factions and publishes marked information.
- Private world/mission notes, unrevealed objectives, preparation and quick capture do not reach players; publishing and revoking shared records updates connected players.
- Journal/handouts and session recaps appear in the searchable player Campaign workspace.
- Starting/ending campaign sessions preserves the record, timestamps, and attendance including a mid-session join.
- Encounter participants link to live sources; manual turns/rounds advance and survive refresh; private threat roll uses the existing result dialog; archived encounter persists.
- Campaign data exports to JSON and can be restored via the main menu. Existing ID is retained with replacement confirmation.
- Command, campaign editor, player briefing and open chat were checked on desktop and at 390px mobile width without horizontal page overflow. Mobile navigation collapses; mobile chat opens via the top bar.
- Prior multiplayer smoke test also passed: invitation, joining, lock/remove/rejoin, public chat/private notes, offline roll and message refresh/delivery, duplicate character tab takeover, and Monster/NPC edit/reveal/delete.
- No uncaught browser errors in the completed smoke runs.

## Reproduce
From the source project directory:
```bash
npm install
npm install --no-save --package-lock=false playwright ws
npx playwright install chromium
node qa/session-smoke.mjs
node qa/campaign-smoke.mjs
```
Run the two smoke tests sequentially. They create temporary isolated browsers and use local ports 5178 and 9001. Production PeerJS is not replaced in the release build.

## Operating limits
- Campaign data is local to the Warden's browser, not a cloud database, and depends on browser storage and periodic backups. Existing Warden game records keep their stable game IDs/codes. Player sheets, external portrait library and standalone library tables use separate backup mechanisms.
- Only a deliberately selected projection of published campaign content is transmitted. Unpublishing cannot revoke information a player already read or copied. Inactive/offline viewers need the Warden to reconnect to receive current information; previous campaign content is not cached as a separate player-side database.
- Encounter tracking is manual, not automated Mothership initiative or damage application; Warden character edits still use live snapshot sends. Concurrent character editing conflict resolution and authenticated accounts are outside this release.
- The network simulation validates application behavior, not real internet WebRTC/ICE, NAT traversal or TURN. Test the deployed game using separate devices/networks before a live session. Refer to README and .env.example for optional signaling/relay configuration.
