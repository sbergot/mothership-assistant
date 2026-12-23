# Changelog

## 0.6.4 — Map Workspace & Artwork Studio

- Compact map selection and creation controls; normal-mode inspector width and visibility preferences across Warden Maps, Player Maps and Map Studio.
- Four marker property tabs (Identity, Appearance, Status, Notes) with artwork always accessible; journal links moved into Notes. Remove nested inspector scroll limits in normal mode and enlarge newly opened immersive inspectors.
- Map Studio imports reusable transparent props to the furniture/object layer (independent of character tokens), with drag-and-drop, cell footprints, rotation, repeat placement, replacement, duplication, layer visibility/locking and undo/redo.
- Selected asset actions appear before the thumbnail grid; import and metadata controls can collapse.
- Shared non-destructive artwork adjustment dialog for token artwork and map assets: crop, square crop, rotate, flip, maximum output size, brightness, contrast and saturation; originals preserved.
- Existing map schema stays compatible. Prop images default private, are bounded and only projected where the existing server/host visibility rules permit.
- See [Map workspace guide](guides/workspace064.md) and [QA report](qa/QA-v0.6.4.md).

## 0.6.3 — Direct Token Artwork & Map Usability

- Added the same contextual artwork editor to Warden Maps and Map Studio in normal and immersive views.
- Added prominent inspector and selected-token HUD actions, plus a right-click menu action.
- Added searchable, paginated local asset, portrait and installed content-pack artwork pickers, explicit linked portrait reuse, direct upload, file drop/paste, staged preview, replace/remove, optional reusable library copy and duplicate detection.
- Studio select mode can select tokens across layers when auto-layer selection is enabled; drawing and editing safeguards remain.
- Art changes preserve position, footprint, rotation, health, linked entity and visibility; the Studio records a reversible history transaction.
- Added shared-player marker art preview without granting players new edit permissions. Validated image and campaign budget limits and public projection.
- See [Token artwork guide](guides/token-artwork.md) and [QA-v0.6.3](qa/QA-v0.6.3.md).

## 0.6.2 — Illustrated Content Packs & Asset Library

- Added schema 2 portable raster artwork slots, compatible with schema 1 and existing saved registry/drafts.
- Added Artwork editing, previews, thumbnail/gallery browsing, illustrated-only filter, standalone visual assets and package-size review.
- Added explicit single-entry and batch reuse of portraits, tokens and map backgrounds through existing local libraries.
- Added illustrations to equipment acquisition and customization; imported NPCs/creatures retain portraits; imported illustrated maps start private with fog enabled.
- Kept multiplayer projection restricted to explicitly public gear illustrations.
- Added original Relay 17 illustrated demo, creator guide, schemas, automated tests and browser smoke script.
- See [QA-v0.6.2](qa/QA-v0.6.2.md) for verified results and limitations.

## 0.6.1 — Content Studio & Library Experience

- Rebuilt library browsing into a compact responsive catalog, with source/category filters, sorting, entry details and contextual actions.
- Rebuilt Studio with multi-draft autosave, grouped entries, type-specific Details/Game mechanics/Advanced panels, automatic IDs, preview, duplication and removal undo.
- Added structured roll table editing and test rolls, map room preview and editable room controls.
- Added separate manifest/dependency settings, validation review, content inspection and update change counts.
- Improved installed pack management, automatic dependency activation with confirmation, dependent deactivation, update copies and full-width home library launcher.
- Integrated core/local catalog editing into the library and added visual native weapon damage components. Added player catalog source filters and a searchable Warden pack roll panel.
- Preserved schema 1 format, v0.6.0 registry and multiplayer public-only catalog projection. Added 10 Studio workflow tests.

## 0.6.0 — Expanded Library & Community Content Ecosystem

- Added compact source/category/search library and visual Content Studio with saved drafts. Preserve core/local catalog editing and backup.
- Added data-only .moshpack ZIP format, preview, export, strict validation, version upgrades, exact dependencies and campaign activation.
- Integrated community weapons, armor and equipment into existing acquisitions and rolls with provenance; copied NPCs, creatures, map layouts and mission briefings into native private campaign records.
- Added Warden roll tables and bounded declarative dice actions, and a public gear-only multiplayer catalog refreshed on activation and reconnect.
- Added original example packs, public JSON schemas, CLI, creator documentation and regression/security tests.
- See [QA-v0.6.0.md](qa/QA-v0.6.0.md) for verified test results and limitations.

## 0.5.9 — Multiplayer Reliability & LAN Hosting

- Added optional built-in Node HTTP relay and same-origin long-polling transport for trusted local networks; no external signaling or WebRTC needed in this mode.
- Added LAN invite address selection and visible transport labels. Existing PeerJS mode continues to work independently.
- Isolated Warden peer-specific offer/ICE failures, restored recoverable signaling in place, and avoided unnecessary resets on network-online events.
- Validate reconnecting candidates before replacing an active player; reject malformed character registration and ignore non-admitted channel messages.
- Protocol v4 host pushes initial public snapshots; changed-field character updates protect independent edits and avoid echoes; legacy request/full-sheet fallback retained.
- Reduced background-tab false disconnects, guarded private-message duplicate replay, and read the latest browser repository before updates.
- Added real HTTP relay/adapter concurrency tests, character patch and lifecycle tests, plus a real browser LAN smoke script.

## 0.5.8 — Compact Workspace & UI Polish

- Unified Warden campaign title, section navigation and connection status in one responsive header; removed the duplicate journal title row.
- Both personal and shared journals now use one compact toolbar, with backups and personal notebook scope/legacy actions in the Notebook menu.
- Desktop journals consume their available viewport; the document, notebook and properties scroll independently. Narrow screens retain a stacked, naturally scrolling layout.
- Focus hides both side panels and temporary organization/template trays, with direct access to reopen them.
- Compacted normal map and Map Studio headings, player campaign briefing, and Warden command navigation without changing immersive map controls.
- No storage schema, publication, route or transport changes. See [QA-v0.5.8.md](qa/QA-v0.5.8.md) for verification limits.

## 0.5.7 — Journaling Overhaul & Knowledge Management

- Reading-first journal workspace with collapsible navigator, focus mode, optional properties and compact Companion styling.
- Nested folder paths, folder rename, drag-and-drop note movement, favorites, recent notes, search, archive, trash and bulk organization.
- Lightweight native rich-text editor with Markdown storage, headings, lists, task checklists, tables, callouts, links, bounded embedded raster images, contextual insert menus and editing revision recovery.
- Stable record references and backlinks, Mothership-specific optional templates, campaign session timeline, reference navigation, and unread handout counts.
- Recipient-specific filtering of private reference IDs and labels in both journal and legacy campaign payloads; separate private Warden appendix; optional public folder label.
- Dark, movable/resizable fullscreen journal window for Warden Maps, Map Studio and player maps, with local personal notes and map-linked discoveries.
- Existing journal IDs, Markdown bodies, publication permissions, database keys and dependencies retained. 10 new focused tests; 152 total.

## 0.5.6 — Tactical Maps & Exploration

- Linked crew, NPC and hostile tokens can opt into live name, health and injury synchronization from Warden records. Player-facing health/status remains opt-in.
- Tactical HUD in normal and immersive views: route planning, focus, health severity, dice, links, owner-only reveal and token-following flashlights.
- Up to 32 waypoints, measured using calibrated grid/scale; route trail and Warden approval feedback. Host validates ownership, lock, fog coverage and optional wall/door collision.
- Parent location hierarchy, map-to-map marker destinations and journal references, with no private map or journal IDs in recipient snapshots.
- Owner-specific exploration radius and movement-triggered reveal; ambient lighting presets and directional flashlight follow.
- Fixed Warden grid dimensions to match 96-cell Studio limits; undo tracks optional newly introduced map properties.
- 13 new tactical tests; 142 total. Existing campaign data keys and dependencies retained.

## 0.5.5 — Compact Floating Workspace & Large Maps

- Fixed inherited horizontal flex sizing in the fullscreen map library; selection is now first, compact creation controls fit below it, and map status owns a compact independent panel.
- Reworked sizing and content layout across library, status, tools, tool options, inspector, objects, doors, navigation, token actions and chat. Inspector tabs stay below the draggable header; long content scrolls within panels.
- Replaced title-bar resize buttons with eight draggable border/corner hit zones, directional cursors, keyboard resize at the southeast corner, opposite-edge anchoring, useful minimum sizes and viewport bounds. Docking, minimization, closing and restored preferences retained.
- One-time migration replaces obsolete library/status dimensions; other saved floating panel preferences are kept. Reset layout remains available.
- New map-size choices: 12 × 8, 24 × 16, 48 × 32, 64 × 48 and 96 × 96. Custom grid dimensions from 2–96 cells per axis in Grid setup. Blank maps support up to a 9600 × 9600 virtual canvas; background image maps keep their aspect ratio.
- Increased camera zoom maximum from 8× to 16×, adjusted large-grid decorative geometry scale, and replaced legacy fog cell DOM nodes with a single SVG path.
- Raster image imports can retain up to 3200 px on their longest side when the existing byte budget allows; compression/downscaling and privacy-preserving redaction remain bounded.
- 10 new focused unit tests, with 129 total.

## 0.5.4 — Intelligent Map Studio

- Fixed wall picking with screen-space hit tolerance and structure priority over floors, optional automatic layer switching, and clear vertex handles.
- Weld wall endpoints and T-junctions; move coincident wall/door vertices together, protecting locked and hidden neighbors; insert intermediate vertices and cut real wall openings for anchored hatches.
- New Build inspector with nine original procedural ship room presets, furnished/unfurnished layouts, calibrated dimensions, clearance-aware fixtures, hatch entrances, adjacent straight-wall reuse, and live validation.
- Original deck materials and technical top-down furniture art; independently editable floor, wall, hatch and furniture records with bulkhead style.
- Explicit complete-module selection, local reusable cross-layer construction presets, rotated hover previews and repeat placement.
- Configurable furniture and token footprints, asset rotation, previews and repeat token placement.
- Per-map transactional undo/redo with coalescing for continuous setting edits, bounded history, no-op detection, normalized records and conflict protection.
- Smart rooms, modules and new furniture stamps are private by default. Existing fog and player projection retained; conservative padding for wider new bulkheads and hatches.
- Added 19 tests covering construction, walls, fitting, privacy and history. No dependency or storage-key migration.

## 0.5.3 — Professional Interaction & Workspace

- Replaced external local-storage hook with a first-party typed React hook, preserving legacy JSON keys, handling inaccessible/malformed reads, same-tab/cross-tab sync and visible save-failure warnings.
- Removed inherited blocking analytics script and remote favicon; use local Argon-based favicon for startup without unrelated external requests.
- Shared coordinate conversion, map commands (Ctrl/Cmd+K), expanded editor shortcuts, keyboard nudging, safe cancellation, and a dedicated clean-view shortcut (U).
- Active-layer selection outlines, four-corner rectangular/multi-object resizing, proportional Shift-resize, individual path vertex handles, atomic batch drag, contextual properties/rotate/duplicate/delete controls and screen-space alignment guides. Grid snapping takes precedence; turn it off for geometry-guided dragging.
- Persistent left/right panel docking with stacked slots, restore closed windows, dark calibration overlays and existing float/resize/minimize behavior.
- Live cyan two-point calibration preview, crosshair, configurable origin nudging, square pixel-cell shortcut and shared grid configuration in Maps and Studio.
- Added workspace and storage startup tests; retained existing session privacy and journal behavior without changing save schema or network projection.

## 0.5.2 — Professional Map Workspace & Studio Refinement

- Dark, movable floating windows with resize, minimize, close, edge/neighbor snapping, front stacking, workspace visibility presets, persistent local rectangles and reset.
- Cell-based token footprints, square presets and custom dimensions, direct resize handles, calibrated square/hex/gridless sizing and migration from legacy token scale.
- Active-layer multi-selection, box selection, copy/cut/paste, duplication, grouping, object search/name/lock/visibility/opacity/order, private layer transfers, geometry transforms and alignment.
- Wall chain, nearby wall/door snapping, corridor floor tool, wall styles, door types, extended construction stamps and local reusable construction presets.
- Route-level lazy loading and error boundaries; memoized grid/lighting and debounced camera storage. Version-aware Vite path config.
- Extended privacy projection and new unit and browser regression coverage.

## 0.5.1 — Immersive Map Experience

- Edge-to-edge browser fullscreen and an equivalent in-window immersive canvas across Player Maps, Warden Maps and Map Studio. Floating, independently toggled controls and clean view keep the map in focus.
- Shared map-relative camera, cursor-centered wheel zoom, middle/right/Space-drag panning, fit, keyboard shortcuts, minimap navigation and token quick actions. Camera positions and overlay visibility are remembered locally.
- Fullscreen chat and in-place dice actions, Warden focus crew and multiplayer pings validated against each recipient’s map visibility before routing.
- Retained map/editor data, grid alignment, fog/lighting projection, import tools, campaign and journal routes. Added camera and signal unit tests and immersive browser smoke coverage.

## 0.5.0 — Advanced Journaling

- Added fullscreen workspaces for player maps, Warden maps and Map Studio, retaining map tools and view state with an in-app fallback.
- Added a dedicated player Field journal and Warden Journal sidebar route with note templates, folders, tags, icons, color coding, pinning, archive/restore, sorting and search.
- Added a lightweight Markdown formatting toolbar, reading mode, interactive checklists, Markdown export and player notebook JSON backup/import.
- Added read-only live Warden handouts and campaign reference, with independent private player copies.
- Added Warden-only appendix, mission/session associations, recipient-selective publishing, preview and live unpublish/withdrawal. Explicit outbound allowlists prevent hidden notes and recipient information appearing in other player snapshots.
- Preserved existing campaign entries and personal notes, with local-only player notebook storage and a legacy note copy action.


## 0.4.3 — Grid Calibration, Advanced Fog of War & Lighting

- Added shared image-aligned square/hex grid transforms, two-intersection square calibration, independent horizontal/vertical pitch and origin, pixel nudges and fit-to-bounds. Integrated snapping, structural vertices, grid brush and scaled measurement.
- Added map-coordinate fog masks with rectangular/polygon, room and token-radius tools, explored history, re-conceal, and independent character profiles with layer restrictions. Legacy fog migrates conservatively.
- Added colored point lights, cone flashlights, emergency lights, darkness zones, ambient brightness, source intensity/radius and follow-token controls.
- Added recipient-specific Warden-side projection and stale-redaction protection; hidden artwork, entities, layers, lights and other player profiles omitted before delivery. Added registered-character reservation and explicit disconnected-device transfer.
- Added audience-aware player preview, independent scrolling inspectors, local Warden display toggles, and disclosure confirmations. Previous map/asset/editor/route functionality preserved.

## 0.4.2 — Professional Map and Token Importer

- Added IndexedDB asset library with bulk folder/ZIP import, thumbnail grid, search, categories, tags, duplicate detection, entity links, rename and delete.
- Added PNG/JPEG/WebP, sanitized SVG rasterization, local PDF.js page selection, transparent token images and reusable drag-and-drop artwork with background and replacement actions.
- Added token size, rotation, labels, colors, border, health and status, sharing, ownership and movement locking.
- Added independent asset-library JSON backup/restore; placed artwork and geometry remain in campaign backups.
- Preserved v0.4.1 editor, previous maps, compatibility and Warden-authoritative multiplayer. Build and automated/browser regression coverage.

## 0.4.1 — Advanced 2D Map Editor

- Added dedicated Map Studio route, responsive toolbar, canvas, properties and layers, undo/redo and player preview.
- Added freehand, walls, rectangular/polygon rooms, toggling doors, grid configuration, measure, text, terrain brush, eraser, fog, stamps and visual light markers.
- Added square/hex/gridless modes, grid dimensions, color, opacity, snapping and measurement scale.
- Added nine independently lockable, visible/hidden and opacity-controlled layers. GM annotations and hidden layers excluded from player projection; obscured geometry withheld conservatively.
- Preserved the live Maps route and prior campaign and session features.

## 0.4.0 — Interactive Maps

- Added campaign map library and dedicated Warden/player routes with a Command Center shortcut.
- Added user-imported image backgrounds and blank grids, responsive board, pan, zoom, fit, grid options, distance measurement and drag-and-drop pins and tokens.
- Added private/public map and marker visibility, Warden-only notes, fog-of-war brush, reveal/hide all and redacted image projection (unrevealed source pixels never enter the player snapshot).
- Added live player map snapshots on join/reconnect, token assignment and Warden-side validation of player movement.
- Persisted map records, images, markers and fog in existing campaign backups; older campaigns migrate automatically.
- Added map-state and simulated multi-browser smoke tests; preserved the previous campaign and multiplayer functionality.

## 0.3.0 — Campaign Management and Warden Command Center

- Added a default Warden Command Center with live crew status, campaign metrics, active missions/objectives, session desk, current location, encounter state, short links to existing tools, private quick journal capture and campaign backup.
- Added persistent per-game campaign settings, mission planning and objectives, location/faction dossiers, categorized journal and text handouts, session planning/start/end/attendance/recaps, and manual encounter order/rounds with player/NPC/monster references and archived encounters.
- Added explicit player publication of campaign briefing, mission objectives, world dossiers, journal and completed-session recaps via the new player Campaign route. Explicit allowlist prevents private notes, unrevealed names and encounter data from being transmitted.
- Added versioned normalized campaign records, single-campaign JSON backup/restore with overwrite confirmation and legacy compatibility, dedicated routes and searchable record editors.
- Preserved v0.2.3 session reliability and its Warden card fixes, along with existing Futura/Argon identity. Polished the responsive sidebar and moved the mobile chat control to the top bar.
- Added campaign regression tests and a repeatable campaign browser smoke test.

## 0.2.3 — Multiplayer reliability, session management and QA

- Added persistent per-session player outboxes, explicit acknowledgments, periodic delivery retries and a bounded Warden receipt ledger to reduce repeated/missing rolls and chat after connection interruptions.
- Added saved session name, description, searchable/filterable persistent roster, invitation links, admission locking, persistent player removal and explicit rejoin permission. Refused clients pause automatic retries until manually retried.
- Prevented same-browser duplicate character tabs from competing to reconnect; reject duplicate simultaneously connected character IDs from other browsers.
- Added public chat, Warden announcements, Warden-only notes and activity/history filters in the existing collapsible message panel. No embedded character-sheet log.
- Fixed Monster, NPC and Custom card edit, reveal/hide and delete icons with clear contrast, tooltips, keyboard focus and deletion confirmation; also adjusted attack and timer header actions.
- Added session state, outbox, admission and refusal regression coverage, plus a repeatable simulated multi-browser smoke test. Updated version labels and installation/troubleshooting documentation.

## 0.2.2 — Roll feedback, session reliability and Warden organization

- Roll action dialogs now stay open after rolling and show a severity-colored outcome directly below the controls. Removed the character-sheet recent-results lists; the optional session message panel remains the only roll history.
- Added contextual death and weapon damage dialogs, repeat rolls, and contractor roll feedback; Warden dice and threat rolls display immediate results.
- Updated PeerJS to 1.5.5. Added a stable per-game Warden code, explicit handshake, automatic backoff/retry, heartbeat recovery, open-channel guards, character-specific player identities and message deduplication. Offline session rolls remain locally visible and queue for delivery while the workspace stays open.
- Online tab supports joining/changing a session without visiting the main menu; Connections shows host readiness, errors, crew sync state and retry controls. Optional custom signaling and ICE settings are documented.
- Reorganized the Warden crew workspace into five searchable categories with compact expandable player/contractor roster, live counts, a clear header and responsive editing grids. Fixed use of stencil Futura Black for ordinary heavy text.
- Added roll severity and connection lifecycle regression tests.

## 0.2.1 — Stability and recovery

- Hardened character and Warden repositories against malformed persisted records and stale update IDs.
- Added safe local repository reload behavior when browser storage is malformed or unavailable.
- Added a global React error boundary with a safe return-to-menu recovery action; diagnostics remain local and are only shown in development.
- Improved unknown-route messaging so invalid URLs are distinct from missing saved workspaces.
- Added repository regression tests for normalization, immutable updates, stale IDs, deletion and ID generation.
- Added reduced-motion support and clearer recovery-screen styling.

## 0.2.0 — Companion interface and dedicated workspace routing

- Dedicated browser routes for main menu, character creation, player workspaces and Warden tools.
- Companion-inspired responsive character and Warden interfaces.
