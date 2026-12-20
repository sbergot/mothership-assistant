# QA report — v0.5.4 Intelligent Map Studio

## Build and verification

Baseline: v0.5.3 source archive. Existing local storage keys, routing, journal, map/asset formats, fullscreen, and session transport retained. Package and lockfile version updated to 0.5.4; no new dependencies.

- `npm run build` — TypeScript and production Vite build passed using the included dependency versions (Vite 4.5.2). The build emits a non-blocking outdated Browserslist data notice.
- `npm test -- --run --pool=forks --poolOptions.forks.singleFork=true` — 119 tests across 18 suites passed, including 19 new v0.5.4 tests.
- Production preview HTTP checks — root, character creator, player character route, Warden Map Studio route and Warden map route all returned the SPA shell; generated map and index chunks served successfully. This confirms delivery, not client-side rendering.
- Added optional `qa/workspace054-production.py`; passes Python syntax compilation. Real browser execution was attempted but blocked at Chromium launch (both Playwright's browser binary and the system Chromium binary were missing). This is not a passed browser test.
- No live multiplayer session or browser screenshot review was possible. Existing transport, session, privacy, journal, route and storage unit regressions passed.

## New coverage

| Area | Verified by tests |
|---|---|
| Wall picking | Thin geometry wins over broad floors at 250, 800 and 2500 pixel canvas scales; layer isolation and locked/hidden wall handling |
| Connected walls | T-junction split, propagation to coincident endpoints and locked neighbor rejection |
| Hatches | Cut host wall into remaining segments; private host keeps hatch private; locked wall rejected |
| Smart rooms | All nine templates, fixture bounds, central route clearance, no fixture collisions, doors and default private state |
| Construction validation | Both corridor orientations, minimum footprints, overlap checks, locked layer checks |
| Adjacency | Reuse matching boundary, real door opening and explicit connection toggle |
| Modules | Rotation, bounds validation, private fresh IDs, preserved group structure and fixture orientation |
| Multiplayer data | Private and fully concealed generated objects excluded from projection; group IDs and private names stripped |
| Undo and redo | Atomic normalized room data, preserved unrelated external fields and publish state, conflict detection, coalescing/no-op handling |

## Manual acceptance checklist (not run in this environment)

1. Export a backup. Install from the bundled lockfile (`npm ci`) and build. Open home, character sheet, journal, Warden and Map Studio; refresh routes.
2. On a new map, use Smart room → Crew quarters. Drag a rectangle at least 4 × 3 calibrated cells. Inspect deck art, bunks, hatch and circulation. Undo then redo the entire footprint.
3. Draw a wall; switch to terrain and Select. Click just beside the stroke at several camera zoom levels. Confirm wall properties and cyan vertex handles. Lock the wall layer and verify no accidental change. Disable Auto layer select and confirm isolation.
4. Draw a wall chain into another wall and move a connected vertex. Test locked neighbor rejection. Draw a hatch on a wall and verify the actual wall opening and open/close state.
5. Build an adjacent room with a matching entrance, then select the entire module, save and place it with 90° rotation. Verify that only intended geometry changes and repeat placement works.
6. Test furniture stamps and imported token preview with non-square footprints. Rotate, place, repeat, and verify cell sizing when zooming. Test a boundary-rejected placement.
7. Enter immersive mode, show/hide movable inspector, Build, assets, tools and chat. Check on a smaller viewport. Run the optional browser smoke with a working Chromium.
8. Join from a second browser as a player. Publish the map, enable fog and selectively share geometry; confirm unpublished/hidden modules cannot be retrieved by the player. Confirm journaling and dice continue working.

## Design choices and known limitations

- Smart rooms are original deterministic procedural technical deck plans with sensible fixture sizes and a reserved access spine, not photorealistic art or an AI architectural generator. The builder is rectangular (including corridors); existing manual polygons remain available. No automatic free-form room detection or ship-wide constraint solving.
- Connected walls use coincident vertices and straight segment junctions. Adjacent rooms share an existing boundary; they do not have a parametric room graph, and structural edits do not automatically re-furnish or reshape neighboring floors. Conservative overlap checks may reject irregular existing geometry.
- Saved modules are local templates in the existing construction preset key and keep normalized map geometry; changing grid scale between maps may change their cell footprint. Room templates are recalculated using each map's grid.
- Undo/redo is in memory for the open Studio instance (60 entries per map, with a history-size budget); new edits clear redo. It does not roll back live session publication, and interference from a newer map edit may require manual recovery.
- New rooms, reusable module copies, and footprint stamps start private. Warden can share individual pieces or an explicitly selected module. Previously transmitted player information cannot be recalled.
- No dependency upgrade to Vite 8 was attempted. Browser rendering and live PeerJS behavior still need acceptance testing with the user's deployment.

## Research-informed approach

The workflow was informed by Foundry VTT's wall endpoints/segments and Dungeondraft's room, wall, portal and object placement workflows. Implementation and deck artwork are original and use the project's existing companion visual language.
