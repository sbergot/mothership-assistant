# v0.2.2 release validation

## Automated regression and build
- `npm test -- --run`: 32 tests passed in 7 files.
- `npm run build`: TypeScript and Vite production build succeeded.
- PeerJS dependency updated to 1.5.5.

## Browser functional smoke test
Three independent browser contexts were used with a local simulated data transport (one Warden and two players). Passed:
- Stable host session code and host readiness.
- Two players join and appear in the Warden roster.
- Live character edits synchronize to the Warden.
- Critical success and critical failure render in the open roll dialog, with no recent-results section on the character sheet.
- Each connected player's roll appears once in all three chat panels.
- Host refresh reconnects both players with the same code; player refresh reconnects.
- A disconnected player's roll remains visible and is delivered once following reconnect.
- Warden searchable roster and 390px mobile layout without horizontal page overflow.
- No uncaught browser errors in the smoke test.

## Network validation limitation
A local PeerJS signaling server was reached by player and Warden browsers. The execution environment did not produce WebRTC ICE candidates, preventing end-to-end testing with actual WebRTC data channels. The browser smoke test therefore used simulated channels to verify application-level synchronization, retry and message delivery. Real public-network connectivity is not certified. Test the deployed version on two separate devices/networks before a live session. Refer to README and .env.example for custom signaling/ICE/TURN deployment options.

## Known operating constraints
- Unsent queued rolls are retained only in the open player workspace; leaving/reloading before they are delivered can discard them.
- Use the newly generated stable code rather than a v0.2.1 temporary code, and update the Warden and all players.
- Run only one Warden host per saved game and preferably one active session tab per character.
