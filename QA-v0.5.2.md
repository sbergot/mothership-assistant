# v0.5.2 — Professional Map Workspace & Studio Refinement

## Source and compatibility

Built from v0.5.1 (archive SHA-256 `a7e791e9ffc6d04c654005d2f15a4924ba674afc08bdf29762271dd88845eb08`). Version updated in package manifest, lockfile, and main menu. Existing campaign, character, journal and IndexedDB asset records are retained. The source archive does not include node_modules, generated dist files or local environment secrets.

Token widths/heights in cells are optional in old input and normalized on load. Earlier fixed-pixel token scale has no unique world-space equivalent, so its numerical multiplier becomes the cell footprint. New marker and element metadata is validated; map projection excludes hidden or fully transparent geometry and editor-only name/group/lock metadata. Pings and authorized token movement continue to use per-character fog and the Warden-side checks.

## Test coverage

- Production build: TypeScript + Vite 4.5.2 (locked dependency), no errors.
- 90 Vitest tests, 15 test files: includes new window rectangle validation/snapping, legacy footprint migration, calibrated grid sizing, square-cell center/edge snapping, public token projection, group translation, selection filtering, rotate room into polygon, door snapping and hidden-object omission.
- Browser tests run on Chromium desktop (1380×900) and mobile-sized 390×844 viewports over the existing local PeerJS test double. The new dedicated workspace test checks moving/resizing/collapsing the Inspector, a scoped dark computed color, reopening, persisted layout on reload, map edge-to-edge size, cursor wheel anchor, grid-relative token sizing, direct token resize, minimap, chat/dice, live focus, Studio room creation, duplication, grouping, construction presets (new geometry private), locking and mobile overflow.
- Prior suites cover journaling and handouts, campaign/encounter management, per-player fog and wire privacy, map image import, token authorization, grid calibration, geometry editor, asset folder/ZIP/SVG/PDF import, live session reconnect and message delivery.
- Desktop and mobile screenshots were visually inspected during development; titlebar spacing, dark Inspector fields, tool palette readability and token scale were refined.

## Build size (same locked Vite toolchain)

| Asset | v0.5.1 | v0.5.2 |
|---|---:|---:|
| Main minified JS | 512.50 kB | 363.38 kB |
| Main JS gzip | 144.89 kB | 98.30 kB |

This is a bundle-size reduction, not a measured network loading or frame-rate improvement. Map Studio, map workspace, journal, campaign, command and encounter routes now have separate chunks. PDF.js and worker remain separate. The build still reports an outdated Browserslist database; it does not fail. Vite 8 compatibility path was added but Vite 8 itself was not installed or tested here.

## Reproduce

From the extracted project directory, with a supported Node version (Node 22+ recommended):

```bash
npm ci
npm test -- --run
npm run build
npm install --no-save --package-lock=false playwright ws
npx playwright install chromium
node qa/workspace052-smoke.mjs
node qa/immersive-maps-smoke.mjs
node qa/journal-smoke.mjs
node qa/campaign-smoke.mjs
node qa/advanced-maps-smoke.mjs
node qa/maps-smoke.mjs
node qa/studio-smoke.mjs
node qa/session-smoke.mjs
```

Browser tests use local ports 5178 and 9001; run sequentially. Optional QA_SCREENSHOT_DIR can point to an existing directory.

## Limits

- Floating panel docking is implemented as edge/neighbor snapping, not a split-pane dock layout with tabbed docking. Inspector tabs (layers, assets, fog and lighting) stay together. The dice dialog remains a modal; window theme is dark in immersive mode. Camera controls remain anchored. Window drag/resize is through title bars. Saved preferences are browser-local, not multi-device synchronized; Combat preset is a panel visibility arrangement, not a new encounter overlay.
- Token footprints are visual sizing and snapping, not a new collision/occupancy engine. A hex footprint is a pitch-based envelope rather than explicit multi-hex occupancy. Pins remain readable screen-sized symbols. Artwork fits its token box preserving aspect ratio; no separate portrait aspect-lock toggle.
- Studio selection/grouping/clipboard/presets operate on geometry in the active editable layer, not mixed token-and-wall selections. Object transform buttons operate on points; arbitrary vector artwork transforms, a full CAD corridor topology engine, and graphical scaling handles for all geometry are not included. Straight corridor floors, wall chains, nearby snap assistance, simple wall/door style variants and selection guides are supported. Construction presets are local geometry and existing imported assets are reusable, not a new library of licensed artwork. 
- Local mocks do not prove PeerJS/WebRTC behavior over the public internet/NAT/TURN. Physical touchscreen behavior, Firefox/Safari, very large-map frame-rate/memory benchmarks, and encrypted or hostile public-network deployments are not independently validated.
- Regression tests cover the workflows named above; no claim is made that software can be guaranteed free of defects.

## Final release results

All eight Chromium browser smoke scripts completed with exit code 0 on the final source: workspace052, immersive-maps, journal, campaign, advanced-maps, maps, studio, session. Production build and 90/90 unit tests passed. The generated ZIP was validated separately for archive integrity.
