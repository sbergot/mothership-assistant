# QA report — v0.5.8 Compact Workspace & UI Polish

Base: complete v0.5.7 archive. This is a targeted UI release, not a new game-data schema or multiplayer protocol version.

## Implemented and reviewed

- Warden section links (Missions, World, Journal, Sessions, Settings), counters, dedicated routes and connection action are still present in the new shared header.
- Both journal roles keep editing, templates, organizing, search, sharing, links and note-level controls. Backup actions remain available through Notebook menu; the player's scope and legacy-copy actions are under that menu.
- Focus and panel toggles retain existing note data; focus hides side panels and trays without altering the underlying note. Opening a property action leaves focus mode.
- Desktop available height is calculated from the journal's document position and the viewport; scrolling does not increase the computed height. At narrow content widths or short viewports, normal document scrolling is retained.
- Changes to map headers are scoped to non-immersive mode. Map geometry, fog, assets, journal storage, multiplayer projection, and transport code were not changed.
- No new dependencies.

## Checks

- `npm run build`: pass (TypeScript + Vite).
- `npm test -- --run --pool=forks --poolOptions.forks.singleFork=true`: 152 tests passed across 21 suites, including map, journal, storage, route, and session/privacy tests.
- `python -m py_compile qa/compact058-production.py`: pass (script syntax only).
- Production browser regression: attempted using `CHROMIUM_PATH=/usr/bin/chromium python qa/compact058-production.py`. The workspace Chromium launcher has no installed Chromium binary at its target. Browser execution was blocked before any UI assertions ran.
- Therefore measured pixel savings, real browser geometry, actual scrolling and interactive behavior are **not verified** here. No claim of live multiplayer browser validation.

## Run locally

```sh
npm ci
npm run build
npm test -- --run --pool=forks --poolOptions.forks.singleFork=true
# If Python Playwright and a browser are installed:
CHROMIUM_PATH=/usr/bin/chromium python qa/compact058-production.py
```

The included smoke checks journal creation/editing/reload, compact desktop geometry, Focus, backup menu, campaign navigation, player tabs/legacy copy, narrow screen overflow, and map journal floating window. It creates isolated test data in a new browser context.

Manual acceptance: check desktop (1440×900), laptop (1024×768), 390px mobile with expanded and collapsed sidebar, browser zoom 125%/150%, long note/large notebook, templates and properties, player sharing while connected, long campaign names, import/export file picker and immersive maps. Ensure the toolbar remains reachable and a long note can scroll independently. Back up real characters and campaigns before replacing the local project.
