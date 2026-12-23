# QA report — v0.5.5 Compact Floating Workspace & Large Maps

## Scope
Based on v0.5.4 with focused immersive panel and map-size refinements. No new dependencies. Character, campaign, journal, multiplayer and asset data schemas retained. The floating window preference key is now v3, with migration that preserves all old windows except library/status, whose oversized defaults are replaced.

## Verification
- TypeScript and production Vite build: passed.
- Unit tests: 129 tests, 19 suites, including 10 new workspace tests.
- New tests cover eight resize directions and opposite-edge anchoring, minimum size and viewport constraints, minimized docked height, preference migration, large-map normalization, grid snapping, large hex grids, cell footprints, zoom and fog/visibility round-trip.
- Existing regression suites cover smart rooms, connected walls, private map projections, journal, session, storage and route behavior.
- Optional browser script `qa/workspace055-production.py`: Python syntax verified. Attempted browser launch, blocked by missing Playwright Chromium binary (system Chromium wrapper also has no executable). No interactive or visual browser pass claimed.

## Manual acceptance checks
1. Create a map via the 96 × 96 preset, open Grid setup and verify 96 columns/rows, fit map and zoom to 1600%. Place a token, room and hatch and verify sizing.
2. Open Maps in fullscreen. Confirm compact library/status, selector above the creation row, and no vertical flex stretching or horizontal overflow. Select a long-named map. Create a new map from the size dropdown.
3. For each panel, hover and drag every edge and corner. Confirm correct pointer shape, anchored opposite edge, no unintended map action, and access to scrollbars and controls.
4. Resize the inspector, minimize/expand, dock left/right, close/restore, exit and re-enter immersive mode. Verify the new panel geometry persists. Test Reset layout.
5. Check on a narrow viewport and after toolbar wrap; verify panel bounds. Repeat in Warden Maps and Player Maps, including chat, token HUD, minimap and door controls.
6. Import a high-resolution background, verify compression and fog redaction in a live player session. Confirm other features remain intact.

## Deliberate limits
- 96 cells per axis; 9600 virtual pixels per axis for blank maps. Raster up to 3200 pixels per side subject to the existing compressed image byte ceiling.
- Fog remains a 96 × 96 normalized visibility mask; high-density grids have correspondingly limited fog precision. Private content remains filtered before delivery.
- Changing an existing map's size is a re-grid/resize preserving normalized positions and visibility, not spatial expansion that adds empty space without shifting cell-relative positions. Choose the desired map size before constructing rooms.
- No live multiplayer or visual browser acceptance test was possible in the current environment.
