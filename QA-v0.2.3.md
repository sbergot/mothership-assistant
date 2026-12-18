# v0.2.3 release validation

## Automated regression and build

- `npm test -- --run`: 39 tests passed in 8 files.
- `npm run build`: TypeScript and Vite production build succeeded.
- New regression tests cover old/malformed settings, recognized players and session locks, persistent removal and rejoin authorization, bounded receipts, per-character/per-session outbox persistence, corrupt/unavailable browser storage, and explicit retry after refusal.

## Multi-browser functional smoke test

Executed with a headless Chromium browser, independent Warden and player browser contexts, and a simulated local data transport:

- Invitation links prefill the session code; a player joins and appears in the Warden roster.
- Lock refuses a new character, allows a registered character to reconnect following Warden refresh, and preserves session metadata.
- Second player joins after unlock; removal persists across Warden refresh and "Allow rejoin" + retry restores access.
- Public chat reaches both players and the Warden; private Warden notes stay private.
- A disconnected player rolls in the existing severity-colored pop-up and sends a chat message; both are queued and survive a page refresh. Both deliver once after reconnect. The roll result remains in its pop-up only, not a second character-sheet activity list.
- Same-browser duplicate tab takeover stops the older tab retry loop; explicit retry resumes after the second tab closes.
- Monster and NPC card operations tested: readable icon contrast, rename, reveal/hide and delete; deletion confirmation.
- Warden connection view at 390px mobile width without horizontal page overflow.
- No uncaught browser errors in the smoke run.

## Reproduce the smoke test

Run this from the source project directory. Install the optional QA tools (not needed by the running app):
```bash
npm install
npm install --no-save --package-lock=false playwright ws
npx playwright install chromium
node qa/session-smoke.mjs
```
The test creates a local Vite server on port 5178 and mock relay on port 9001, uses temporary browser sessions, and does not change your normal browser data. The production PeerJS client is not replaced in the release build.

## Network and storage limitations

- Simulated data channels verify application-level admissions, reconnect behavior and delivery. Actual internet WebRTC/ICE, NAT traversal and TURN connectivity are **not certified** by this environment. Validate with the deployed app, two devices on separate networks and the Warden page kept open.
- Both sides should use v0.2.3 with the same signaling configuration. See the README and `.env.example` for optional PeerServer and TURN setup.
- A host acknowledgment indicates application acceptance; persisted game state still depends on browser local storage. Browser data loss, storage quota failures, abrupt crashes, and concurrent editing of the same character can still cause data conflicts. Warden character edits are live snapshot sends, not transactionally acknowledged or conflict-merged.
- Receipt retention is bounded to 5,000 IDs and game message history to 500 entries. A lock/removal is keyed to the browser + character identity, not authenticated accounts; a person with a different browser identity could join an unlocked game. No centralized authentication or cloud session database is included.
- Keep one active Warden tab and one active tab per character. Back up character and Warden game records periodically.
