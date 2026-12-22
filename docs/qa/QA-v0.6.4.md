# QA — v0.6.4
Source baseline: v0.6.3. Dependency versions unchanged. No destructive saved-data migration.

| Check | Result |
|---|---|
| npm run build (TypeScript + Vite production) | Passed |
| Vitest regression suite | 203 passed, 28 files |
| New workspace064 tests | 6 passed: prop persistence, copy/transform, layer locks and bounds, private/fogged/hidden-layer exclusion, raster field validation, crop and rotation math |
| npm run test:content | 1 passed |
| npm run test:multiplayer | 2 passed; actual HTTP relay with eight clients, reconnect, isolation, host reclaim and origin checks |
| Browser smoke | Attempted; blocked because Playwright Chromium executable is absent. System Chromium wrapper also has no binary. |
| Pixel-level editor rendering, interactive panel layout, fullscreen and end-to-end prop flow | Not verified in a browser; use included smoke locally |

Build emitted inherited CSS compatibility warnings, not build errors. Existing saved fullscreen window positions are retained; reset layout to see new defaults.
The test suite verifies pure geometry, normalization and wire projection, not browser canvas pixel output or drag/drop behavior. Prop images use the token derivative and are not high-resolution tiles. Crop uses percentage controls; no portrait-sheet-wide image editor. No new server protocol, executable content, or external image URLs added.

## Local verification (Ubuntu/WSL)

```bash
npm ci
npm run build
npx vitest run --pool=forks --poolOptions.forks.singleFork
npm run test:content
npm run test:multiplayer
python qa/workspace064-production.py
python qa/token-artwork063-production.py
```

Use a Python environment with Playwright and its Chromium binary; set CHROMIUM_PATH if using a separately installed compatible browser. Test normal and immersive modes at desktop and small viewport sizes. Keep a backup before replacing the source and preserve the same relay hostname/port to retain browser-origin storage.
