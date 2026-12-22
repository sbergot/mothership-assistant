# QA — v0.6.3
Base: v0.6.2 illustrated content source. No saved-data key or map format changes. All artwork metadata remains the existing token style image/assetId fields.

## Verified
- TypeScript and Vite production build passed.
- 27 Vitest files, 197 tests passed (6 new token artwork cases).
- New unit tests cover replacing artwork on movement-locked linked tokens without changing properties, removal/idempotency, normalization, invalid image and hidden/locked layer rejection, campaign budget, Studio history undo/redo, and recipient map projection including hidden/fogged markers and stripping asset IDs.
- Content Node regression passed (existing packages and public catalog).
- Relay Node integration exercised 8 simultaneous clients and the existing reconnect/failure isolation checks.

## Browser regression
The production smoke script `qa/token-artwork063-production.py` covers Warden upload, saved image, Studio select/remove/cancel, immersive library reuse, undo and redo, reload. A browser run was attempted with the system Chromium path. The wrapper is present but its executable is missing in this environment; no browser window opened. Browser interaction, native fullscreen, clipboard/drop, IndexedDB visual flows and live multiplayer browser behavior remain unverified. Run locally on WSL with Chrome/Chromium or Playwright's managed Chromium.

## Scope
The Warden alone changes campaign tokens; players see the existing filtered public projection. Existing movement and fog policies are unchanged. Structural artwork is still placed as object markers; vector walls/rooms are not arbitrary raster sprites. The browser upload optimization and local storage quota remain unchanged. Preview shows a bounded representation, not a new cropping editor.
