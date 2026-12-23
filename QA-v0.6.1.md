# QA report — v0.6.1

Base: the saved v0.6.0 source archive. Compared all original archive files against working tree; no source files were missing.

## Results
| Test | Result |
|---|---|
| TypeScript and Vite production build | PASS |
| Vitest regression suite | PASS, 185 tests / 25 suites (10 new Studio tests) |
| npm run test:content | PASS, real example archives, catalog projection, uninstall |
| npm run test:multiplayer | PASS, 2 HTTP relay and production adapter tests, including 8 simultaneous clients |
| Production browser Studio workflow (qa/studio061-production.py) | BLOCKED at launch, Chromium wrapper lacks /usr/lib/chromium/chromium |
| Production browser multiplayer catalog workflow (qa/content060-production.py) | BLOCKED at launch, same missing executable |
| Visual desktop/mobile inspection, keyboard review dialog behavior, live browser editing and persistence | NOT VERIFIED |

The new targeted unit tests cover previous-draft migration, incomplete manifest-independent entry creation, unique IDs, deep private duplication, entry validation, transitive campaign dependencies, cascading deactivation, invalid exact dependency rejection, update change counts, and schema compatibility. Existing regression tests include package security, private catalog projection, journal, map, routes, storage, session, and native game record copying. No change to network message structure or relay.

## Decisions / known limitations
- All package formats, storage quotas and original content kinds remain unchanged. Version 0.6.1 is accepted as a minimum app compatibility version; missing manifest minimum retains 0.6.0 default.
- Studio autosaves in a new draft-store key, migrating the existing single draft without deleting it. Browser storage failures are reported. Simultaneous multi-tab edits of the same draft are not collaborative and may conflict. Unsaved legacy core editor form changes require explicit Save before switching views.
- Map preview supports selecting and editing rectangles, not a complete Map Studio or image asset importer. Table rows have equal probability; no executable code. Draft test rolls never log or mutate a campaign. Warden runtime table rolls remain private.
- No hosted marketplace, new package asset types, external SDK, cloud draft backup, version rollback or pack format changes.
- Browser smoke scripts are supplied for a machine with Chromium; no visual verification claim. The production build reports existing Browserslist database and npm environment warnings.

## Reproduce
    npm install
    npm run build
    npm test -- --run --pool=forks --poolOptions.forks.singleFork=true
    npm run test:content
    npm run test:multiplayer
    CHROMIUM_PATH=/path/to/chromium python qa/studio061-production.py
    CHROMIUM_PATH=/path/to/chromium python qa/content060-production.py
