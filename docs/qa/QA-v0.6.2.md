# QA — v0.6.2
Base: v0.6.1 documentation/source workspace. Existing storage keys and schema 1 packages preserved. No migrations that clear player or campaign data.

## Verified
- Production `npm run build`: TypeScript and Vite production build passed.
- Vitest: 26 files, 191 tests passed (including 6 new illustrated pack tests).
- `npm run test:content`: original demo archive and public projection regression passed.
- `npm run test:multiplayer`: 2 Node integration tests passed: actual HTTP relay + production transport adapter, 8 simultaneous clients, isolation/fanout/reconnect/failure isolation; host expiry and invalid origins.
- Blackwake collection: all 14 schema 1 packages, 206 entries decoded and installed sequentially in memory.
- New original illustrated demo: built and validated with the creator CLI (4 entries).
- Tests cover illustrated ZIP serialization, schema upgrade and minimum version, rejecting unsafe URL/MIME and oversized/token-dimension inputs, role restrictions, public gear projection with artwork, hidden roles refused, private illustrated NPC/maps and native campaign preservation.

## Browser regression
`CHROMIUM_PATH=/usr/bin/chromium python qa/artwork062-production.py` was attempted after successful build. In this executor, the Chromium wrapper exists but the actual binary (/usr/lib/chromium/chromium) is missing; Playwright fails before opening a page. No claim of browser, visual, IndexedDB, drag-and-drop, wheel/keyboard or live multiplayer browser verification. The included browser regression exercises upload/preview, draft reload, schema migration, demo installation/activation, library copying, private campaign copies and narrow layout. Run with a functional local Chromium path or Playwright installation. Existing previous-release browser scripts are unchanged.

## Limitations / follow-up
- Artwork is bounded inline raster data, not independent arbitrary binary ZIP assets; 1.5 MB per package and 3 MB registry limits remain.
- Public gear artwork is included in catalog messages and owned inventory; bounded per-image/overall registry budgets limit payload, but no new live multiplayer image transfer benchmark was possible.
- Private portrait and token associations can be reused locally; token-to-entity linking remains manual. No automatic image exposure for shared NPC text.
- The browser validates decoded uploads through canvas; external imports undergo header and byte/dimension checks, not full raster decoding at install. Invalid image data may fail to render safely.
- No browser visual inspection of gallery or new editor in this environment.
