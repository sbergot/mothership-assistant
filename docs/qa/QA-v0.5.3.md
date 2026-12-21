# QA report — v0.5.3 Professional Interaction & Workspace

## Baseline and compatibility

Complete v0.5.2 source archive plus review of the later storage hotfix archive. The 8-file hotfix's third-party interop workaround is superseded by a first-party React hook; the old JSON keys and existing serialized campaign, map, token, character and journal formats are retained. The change is additive to the saved window layout: optional dock side. There is no migration that clears data.

The map projection, per-player fog masking, hidden-layer filtering, recipient signal checks and multiplayer message schema are unchanged. Existing fonts and assets remain. The inherited remote analytics and favicon requests were removed for a local-first startup; the favicon is now local, based on the provided Argon font.

## Executed checks

| Check | Result |
| --- | --- |
| TypeScript and Vite production build (`npm run build`, Vite 4.5.2 / Node 24.24.0, included lockfile) | PASS |
| Unit suite (`npm test -- --run --pool=forks --poolOptions.forks.singleFork=true`) | PASS — 100 tests, 17 files |
| Existing unit regression tests (90), including map projections, hidden geometry, per-audience fog, lighting, journals, token footprints, locality, camera, routes, damage/rolls and storage records | PASS |
| New interaction/storage tests (10) — coordinate clamps, resize constraints, group transforms and metadata, visibility-safe guides, edge docking, storage initialization with actual React server renderer, invalid/blocked reads | PASS |
| Production preview HTTP requests to home, character creator, player character route, Warden map, Warden Map Studio and Warden journal route; module entry and local favicon | PASS — HTTP delivery only |
| Python browser smoke syntax validation | PASS |
| Production Chromium interactive E2E run | BLOCKED — Chromium executable not installed in this workspace; system launcher referred to a missing executable |
| Live multiplayer connection using real PeerJS and browser UI visual confirmation | Not rerun in this environment |
| Vite 8.4.4 production build / browser test | Not exercised here; tested with archive's locked Vite 4.5.2. No external storage-hook import remains. |

The initial new resize boundary test exposed a floating-point overshoot (1.0000000000000002); the resize helper now clamps the final coordinates and the test passes. A build-time test incompatibility with the JSX dev runtime was resolved using React.createElement in the storage-render test. No production browser execution is claimed.

## Controls to verify in a real browser

1. **Startup and saved data:** export your real campaign/character backups first. Install with `npm ci`. Build and preview. Verify home, existing character sheet, creation draft, Warden command and journal routes. Reload each route. Test install in a separate browser profile before switching the active campaign. Do not clear local storage.
2. **Input:** test mouse wheel cursor-anchor zoom, middle/right/Space-drag pan, cancel active drag with Escape, Enter to finish polygon, touch pan, focus and typing in inspector inputs without triggering tools. U toggles clean view; Tab navigates controls.
3. **Selection:** create two rooms. Select and Shift-select, drag together, verify one undo per gesture. Resize corners, Shift-resize proportions, move a wall/door/polygon vertex, rotate 15°, nudge via arrows, duplicate and delete from the context bar. Confirm lock/hidden/other-layer items cannot be edited.
4. **Guides:** disable grid snapping, move a room toward nearby visible active-layer edges/centers. Cyan guides should appear within seven screen pixels. Enable grid snapping to prioritize the calibrated grid; the guide button shows standby.
5. **Command palette:** button or Ctrl/Cmd+K; filter, navigate with arrows, Enter to apply, Escape to return. Player commands must not offer Warden actions.
6. **Docking:** enter immersive mode, cycle a floating inspector left/right/float with the dock icon, dock multiple panels on the same side, drag to undock, resize, collapse, close/restore, use reset and presets, reload. Check desktop and a narrow viewport.
7. **Calibration:** pick two printed intersections after entering known cell counts; verify cyan preview and crosshairs; commit, nudge by chosen pixel increments, square pixel-cell shortcut, cancel/restart. Verify old revealed regions do not change in map-space. Test hex manual alignment.
8. **Multiplayer:** with a Warden and two distinct player browser profiles, publish a map with different fog profiles, confirm redacted pixels/private notes and hidden objects never appear on other recipients, verify player token ownership/movement, reconnect, chat and dice. Existing mock peer suites in qa/ are preserved for use in a browser-enabled environment.

## Repeatable test

The included `qa/workspace053-production.py` opens the **built production preview**, seeds synthetic saved data in isolated browser contexts, tests routes, creation, command palette, geometry resize, docking, calibration and reload, and checks malformed storage and page errors. It requires Python Playwright and an installed Chromium:

```bash
npm ci
npm run build
python -m pip install playwright
python -m playwright install chromium
python qa/workspace053-production.py
```

Set `CHROMIUM_PATH` to an existing Chromium executable if preferred, and `QA_SCREENSHOT_PATH` if you want a screenshot. This E2E script is provided but its browser assertions were not executed here. The original v0.5.2 browser suites remain available in qa/.

## Deliberate design boundaries

- Smart object guides take precedence only with grid snapping disabled; calibrated grid snapping otherwise wins.
- Rectangles and multi-object selections have corner resize handles. Single walls, doors and polygons with up to 30 points expose individual vertex handles; connected wall topology and intelligent room construction are later roadmap items. No 3D engine or dynamic line of sight added.
- Docking creates vertical edge stacks, not a fully tabbed desktop docking framework. Short viewports may require minimizing or hiding panels.
- Accurate two-point calibration is square-grid only. Hex alignment remains manual.
- No live multiplayer or browser-rendered visual QA is certified for this update. Treat this as a locally build-tested source release candidate until real browser and session checks pass.
