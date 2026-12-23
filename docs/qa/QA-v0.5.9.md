# v0.5.9 — Multiplayer Reliability & LAN Hosting QA

## Scope and audit

Base: v0.5.8. The previous transport depended on public PeerJS signaling even for local use. Host-level peer errors could tear down unrelated players. Joining requested overlapping snapshots, replacement connections took over before validation, and whole-sheet updates risked overwriting unrelated edits. Local storage repository updates could run before a storage event from another tab arrived.

The new LAN relay is opt-in via `npm run multiplayer` after building. Existing dev/preview Internet mode remains PeerJS. Routes, campaign/map/journal schema, private map and journal recipient projection, local storage keys, and session codes are retained. The transport is selected by the server that serves the application. Relay server is intended for trusted LAN/private VPN, not unauthenticated public Internet. The session code is an invitation, not robust account authentication. Channel routing is checked using random endpoint tokens; the server operator can inspect relayed payloads. Server state is in memory only. No additional dependencies.

## Tests

- Production build: TypeScript + Vite — passed.
- Vitest: 159 passed in 22 suites, including existing regression suites plus field-level character synchronization and host signaling isolation tests.
- `npm run test:multiplayer`: 2 passed. Actual HTTP server and application RelayPeer adapter. Eight simultaneous clients, per-channel targeted data, ordered broadcasts, single-player disconnect/reconnect, unavailable session isolation, duplicate host, unauthorized channel send, invalid origin, and expired host recovery. Test uses actual loopback HTTP, not mock transport. Does not exercise React admission logic or actual WebRTC in this test.
- `qa/multiplayer059-production.py`: full browser smoke for actual relay, Warden plus three independent player contexts, chat, individual and host refresh. Requires Python Playwright and installed Chromium. Python syntax check passed. The browser test was attempted against the real production relay; Chromium's launcher could not locate /usr/lib/chromium/chromium. No browser assertions executed (environment blocked).
- No production internet/TURN, WSL LAN across machines, mobile sleep, real-world Wi-Fi, or public deployment validated. No claim that all networks or 32 clients under large map load are verified.

## Run on your machine

```sh
npm ci
npm run build
npm test -- --run --pool=forks --poolOptions.forks.singleFork=true
npm run test:multiplayer
# Optional real browser test (requires free port 4173 and installed Python Playwright/Chromium)
CHROMIUM_PATH=/usr/bin/chromium python qa/multiplayer059-production.py
npm run multiplayer
```

Manual acceptance: 3–8 unique characters joining at once; same browser with different character tabs; second tab of same character; connecting while session is locked; register/unregister/release; Warden refresh; player refresh; Wi-Fi disable/re-enable; chat and dice during reconnect; Warden damage and simultaneous player stress edit; fog and private journal visibility with two different recipients; many uploaded maps; navigation; Warden shutdown/restart; peer transport with two remote networks. For the relay, test different devices using the Warden's reachable network address.

Limitations: no server-side durable campaign database, authenticated user accounts, end-to-end encryption, TURN provisioning or automatic fallback across transports; no claim of offline character conflict resolution across devices or atomic cross-tab localStorage updates. Connected same-field edits use Warden arrival order and sequenced echoes; this is not a distributed offline conflict-resolution system. The player sheet is the reconnect source. Full browser validation of these interactions remains pending. Host abrupt exit may require waiting for peer lease expiry (up to 90s). Use version-matched clients and make backups.
