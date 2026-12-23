# QA report — v0.6.0
Release date: 2026-12-21

## Source audit
Based on the saved v0.5.9 source archive. Compared each original archive entry against the working tree; no source files were missing. The existing native item pickers clone item definitions into inventories, so pack gear uses the same item types and adds stable source provenance. The existing local library key and game/character repositories remain unchanged. New registry and Studio draft keys are additive. Campaign activation is an optional Game field; absent means no campaign packs active. Existing backups spread/preserve Game fields. Copies of NPCs, creatures, maps and missions use native campaign storage; publication defaults private. No changes to journal/map workspace implementation or relay server. Full data migration across every possible existing user backup has not been browser-tested.

## Automated verification

| Test | Result |
|---|---|
| npm run build (TypeScript + Vite production) | PASS |
| npm test -- --run --pool=forks --poolOptions.forks.singleFork=true | PASS, 175 tests / 24 suites (16 new content tests) |
| npm run test:content | PASS, release demo archives, provenance, active catalog projection and uninstall |
| npm run test:multiplayer | PASS, 2 real HTTP relay/production transport tests, including 8 simultaneous clients, isolation, fanout, reconnection and failure isolation |
| 10,000 synthetic searchable records, 20 repeated searches | PASS, 30.5 ms total on this machine; approximately 1.53 ms per query (in-memory filtering only, not rendering or import capacity) |
| Production Chromium multiplayer smoke and new content smoke | BLOCKED at browser launch; /usr/bin/chromium wrapper cannot find /usr/lib/chromium/chromium |
| PeerJS external signaling/cloud browsers | NOT VERIFIED |
| Manual visual, mobile layout, end-to-end catalog purchase and browser reconnect | NOT VERIFIED |

The Vite build emitted only the existing stale Browserslist data notice and npm's environment config warning; final main JS chunk about 428.39 kB (121.41 kB gzip). No security audit by an independent team. No claims of zero defects.

## New coverage
ZIP structure, path traversal/unknown file rejection, malformed headers, expanded-size limits, prototype keys, unknown fields, invalid numeric bounds, duplicate IDs, minimum app version, dependency cycles/exact versions, installation update/removal rules, invalid active dependency sets, duplicate projected IDs, public gear-only serialization, owned-definition preservation, bounded dice, 10k search, native campaign record creation, map geometry validation, and original demo package archive checks. ZIP central and local headers, file extent, and CRC32 are verified before accepting parsed content. The new browser test is included as qa/content060-production.py for a machine with Chromium installed.

## Known scope and risks
- A data-only local ecosystem, not a hosted marketplace or executable plugin SDK. Images/binary assets, ZIP subfolders, arbitrary script, remote URL installs, package signatures and registry of internet packs deferred; standalone map and token imports remain unchanged.
- Single installed version per package ID; exact dependencies, no version ranges, pinning or rollback UI. Installing a newer version changes future catalog definitions in all campaigns that activate this ID. Existing acquired native inventory is a full snapshot.
- Local storage limited to 3 MB plus actual browser quota; no IndexedDB asset storage. Installed packages must be independently backed up using Export. Saved campaign backups preserve activation IDs, not the package registry itself. Install dependency first. In another campaign an uninstalled ID can remain as a missing reference.
- Full adventure support is a private mission briefing, map support is private grid plus rectangular rooms/labels. No bundled images, multi-map adventure graph, imported token assets, weighted tables or stat-mutating actions. Core/local contractor editing retained but no pack contractor template kind.
- Public gear library sync is implemented and its projection tested; actual separate browser consumption, visual quality and live acquisition remain unverified due to Chromium. Connected players see the projected pack gear along with their existing core and local catalogs. Current session model remains intended for trusted participants, not anti-cheat or authenticated public hosting.
- Source code is not an exact reproduction of the official app UI; prior project's typography and theme are maintained. The community system makes no claim to official publisher approval.

## Reproduce
From project root, install dependencies, run the three test commands above and npm run build. Start LAN hosting with npm run multiplayer. For browser tests with Python Playwright and working Chromium, run:
    CHROMIUM_PATH=/path/to/chromium python qa/content060-production.py
    CHROMIUM_PATH=/path/to/chromium python qa/multiplayer059-production.py
