# Multiplayer and hosting

[Back to documentation](../README.md)

## Recommended: local relay

Run on the Warden's machine from the repository root:

```sh
npm ci
npm run build
npm run multiplayer
```

Use localhost:4173 on the host. Open Connections in the campaign, verify **Local / LAN relay** and **Ready to host**, and select a reachable LAN address. Share its invitation with the crew. Each player opens the host's address and selects or creates a distinct character. Keep the Warden page and server terminal open.

This same-origin Node relay needs no external signaling or WebRTC. Up to 32 simultaneous transport channels per Warden are supported (eight exercised in relay tests). It works offline after build/install. The host can inspect relayed traffic; this is not end-to-end encrypted and must not be exposed directly to the public internet.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Other computers cannot reach localhost | Use the Warden's reachable network address, not the client's localhost. |
| Connection refused | Check the relay terminal, host firewall, network interface and port. WSL may need its own networking configuration; native Node may be simpler. |
| Wrong transport | Everyone must use the same app version and transport. A PeerJS code does not identify a LAN relay session. |
| Character already registered | Have the existing owner disconnect; release that registration before transferring ownership. |
| Warden disconnected | Restart the relay if needed, reopen the campaign and let clients retry. Abrupt exits can reserve a registration for up to 90 seconds. |
| Lost local records after address change | Return to the original browser origin/profile or import a backup. |

Use the Warden Connections view to monitor admitted and registered characters. Lock after the crew joins. Rejection/retry is available through player Online.

## Browser PeerJS mode

`npm run dev` and `npm run preview` use the PeerJS transport, with default public signaling or a configured PeerServer. Copy [.env.example](../../.env.example) to `.env.local` and configure the same settings for all clients; rebuild for production. WebRTC may require an ICE/TURN service on restrictive networks. Client configuration is visible to users; never embed admin secrets.

Static deployments must support fallback to `index.html` for direct player and Warden routes. The optional LAN relay serves the built application and handles these routes.

For remote play, prefer a trusted private VPN or a properly configured HTTPS reverse proxy with access controls; the HTTP relay is not a public hosting service. Test on the actual networks before a game.

## Data and QA

All durable records remain in browser storage, tied to the origin and browser profile. Export character, journal, library and Warden campaign backups as appropriate. Never distribute private campaign exports to players.

Run `npm run test:multiplayer`; see [relay QA](../qa/QA-v0.5.9.md) and [latest QA](../qa/QA-v0.6.1.md) for verification and remaining limitations.
