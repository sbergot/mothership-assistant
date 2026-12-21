# Mothership Assistant — historical README

> Archived release-by-release documentation. Use the [current README](../../README.md) and [guides](../README.md) for current procedures.

A lightweight local-first virtual tabletop and character manager for **Mothership 1E** by Tuesday Knight Games.

## v0.5.9 — Multiplayer Reliability & LAN Hosting

### Recommended for local play (including multiple computers)

Run the following on the Warden's computer:

```sh
npm ci
npm run build
npm run multiplayer
```

Open `http://localhost:4173` on that computer (same default port as the previous preview, so existing local data is normally retained). Keep the terminal and Warden campaign open. In Warden → Connections, verify **Local / LAN relay** and **Ready to host**. Select the reachable network interface for your invitation or use the printed LAN address. Players on other computers must open the Warden computer's reachable LAN address, not their own localhost, then enter the same code or use the invite URL and select/create their own character. For multiple tabs on the same machine, localhost is fine: use different characters. For a character already registered to another browser, disconnect and release its registration before transferring ownership.

This is a built-in same-origin Node HTTP relay, not PeerJS, STUN, or TURN. No external signaling server or extra npm dependency is required. It supports up to 32 simultaneous transport channels per Warden (tested with 8), and can be used without internet after dependencies are installed and the app is built. No automatic port forwarding. A host running within WSL may need its LAN networking configured or may be easier to run with native Windows Node. Check the host firewall and ensure the clients can reach the printed address; VPN/virtual adapters may list addresses that other clients cannot reach. Do not expose the HTTP relay directly to the public internet; use a trusted LAN/private VPN or a properly configured HTTPS reverse proxy with access controls. The relay is in-memory and state remains on the Warden/player browsers; use campaign exports for backups. The relay administrator can see relayed data; it is not end-to-end encrypted.

### Internet play (existing option)

`npm run dev` and `npm run preview` still use PeerJS (default public signaling or your configured PeerServer/ICE servers). All players must use the same transport/host configuration. External WebRTC may still require TURN on restrictive networks; use the existing .env.example to configure it. Local relay and PeerJS session codes are not interchangeable as endpoints. Use same version for all players.

### Testing and recovery

- Use the Connections page to check connection state and registered characters. Lock after all crew join. Retry from player Online when rejected; do not remove the player unless you intend to revoke their access.
- If the server stops, restart it, reopen the Warden campaign and allow the clients to retry. An abrupt host exit can leave a relay registration reserved for up to 90 seconds; graceful page close sends a leave request.
- New protocol v4 supports changed-field character synchronization, host-pushed initial history and personalized published state, while retaining the legacy full-sheet/request path. While connected, Warden-confirmed changes are echoed with a sequence so simultaneous same-field edits reconcile in arrival order; different-field edits no longer require a full-sheet overwrite. Offline reconnect still starts from the player’s saved sheet. Local storage stays origin-specific; export/import when changing port, address, or browser profile.
- Run `npm run test:multiplayer` for direct relay/adapter integration tests. See QA-v0.5.9.md.

## v0.5.8 — Compact Workspace & UI Polish

- **Warden:** campaign navigation now lives beside the campaign name and connection indicator. On smaller screens the section buttons wrap below it.
- **Journal (both roles):** use the toolbar for common actions; open **Notebook menu** for backup import/export. In My notes, **Notebook scope & legacy data** now lives in that menu. Escape or clicking outside closes it.
- **Focus** hides the notebook and properties; exit Focus restores them. Templates and Organize remain accessible. On desktop long notes scroll inside the reading/editing area rather than pushing the entire workspace down.
- Normal map headers, player campaign briefing and command navigation also use less vertical space. Immersive map controls are unchanged.
- See QA-v0.5.8.md for the test results and outstanding visual checks. Back up your existing data before updating.

## v0.5.5 — Compact Floating Workspace & Large Maps

- Open Maps in immersive mode to choose a map from the compact selector or create a new map. Choose its initial size in the creation row (12 × 8 through 96 × 96).
- Drag a floating window by its title to move it. **Hover any edge or corner, then drag to resize**. The opposite edge stays anchored; the bottom-right corner can also be focused by keyboard and resized with arrow keys. Dock, minimize and close remain in the title bar. Reset layout restores compact defaults.
- Choose **Grid setup → Map size preset**, or enter custom columns and rows (2–96). Blank maps use a virtual canvas of 100 pixels per cell; imported backgrounds retain their aspect ratio. Choose your size before drawing for predictable cell-based room sizes. Resizing existing grids keeps normalized object positions and visibility areas; it changes their footprint measured in cells rather than appending new space at a boundary.
- The max zoom is now 16× (1600%). For large background imports, file compression and existing campaign image limits still apply. Fog remains on the existing 96 × 96 mask, so precision is limited to that resolution.
- See **QA-v0.5.5.md** for verification and outstanding manual checks.

## v0.5.4 — Intelligent Map Studio

### Build a ship interior

1. Open **Warden → Map Studio** and create or select a map. Calibrate its grid first if you imported a deck plan.
2. Select **Smart room** or open the **Build** inspector tab. Choose a compartment type, entrance, furnishings, and optional opposite exit. Drag the room footprint on the canvas. The preview shows its layout and flags invalid sizes/overlaps. Corridors choose opposing ends along their length; airlocks always have two hatches.
3. Enable **Connect adjacent room** to reuse matching straight bulkheads and cut an opening where the new hatch meets an unlocked wall. Align rooms to the same grid. Generated rooms are private until explicitly shared.
4. Use **Select** and click a wall, hatch or fixture. Auto layer select (on by default) switches to the correct visible, unlocked layer. Click the cyan vertices to adjust a wall, use **Insert midpoint** to split a segment, or drag an endpoint to a nearby joint. Turn off **Connected joints** for independent edits.
5. For a manually drawn hatch, select Door, leave **Anchor to wall** on, and drag along one wall segment; turn it off for an independent door. Open/close doors in their properties.
6. Click **Select complete module** in a component's properties to move, rotate (90°) or duplicate the module together. Use Build → Save selection as module, then Place module on map to preview and repeat reusable structures. Saved modules are local templates; they retain normalized geometry dimensions, so use comparable grid calibration for consistent scale across maps.
7. For individual furniture use **Stamp**, configure footprint dimensions in cells and rotate as needed. For imported images use Assets → Placement and Place token; preview before committing or drag and drop. Token sizes are measured in map cells, not screen pixels.
8. Undo/redo in the toolbar or Ctrl/Cmd+Z / Ctrl/Cmd+Shift+Z works per map during the open Studio session. Multi-part construction and hatch cuts are single transactions. History refuses to overwrite a conflicting newer change.

Smart rooms are procedural rectangular deck plans, not photorealistic renders or a ship-wide architectural solver. Existing floor and wall layouts remain editable. Shared boundaries are reused, not duplicated into independently owned walls for each room. Fog projection remains fail-closed and private objects are excluded from player data.

See **QA-v0.5.4.md** for verification and limits.

## v0.5.3 — Professional Interaction & Workspace

### Quick start

- Open Map Studio and use **Commands** (Ctrl/Cmd+K with the map focused, or anywhere in immersive mode) to search tools and actions. Studio shortcuts: V Select, H Pan, M Measure, B Draw, W Wall, R Room, D Door, T Text, E Erase, P Stamp. Enter completes a wall chain/polygon; Escape cancels the current gesture. F fits the map, G toggles the local grid, U toggles clean view in immersive mode. Tab remains available for keyboard navigation.
- Select an unlocked object on the active layer. Drag the selection to move; Shift-click adds/removes objects. Drag a gold corner to resize a rectangular or multi-object selection; hold Shift to preserve proportions. Cyan handles move individual vertices on a selected wall, door or polygon (up to 30 points). Arrow keys nudge selected geometry by a grid cell; Shift+arrow nudges by one map-image pixel. Use the contextual bar to rotate, duplicate, delete, inspect or deselect.
- **Smart guides** align visible active-layer object edges and centers within seven screen pixels while dragging with grid snapping disabled. Enable grid snapping to prioritize the calibrated grid. Guides and local grid display preferences are remembered.
- In fullscreen, use the dock icon in each floating window title to cycle left edge, right edge, then floating. Windows dock in a vertical stack. Drag a title to undock. Closed windows can be restored using the toolbar's **Restore window** selector, or by toggling their group. Use **Reset layout** if needed.
- In Grid setup, enter the number of cells between two intersections and choose **Pick two intersections**. Click the first intersection, move the cursor to the second, and check the cyan preview grid. Click to commit. Use Restart points or Cancel to abort; use configurable pixel nudges and Square pixel cells to refine alignment. Hex grids still use manual size and origin settings.
- This release removes the previous third-party storage hook. The old character/campaign/library/draft storage keys and formats are retained. Before updating, export your backups and use `npm ci` to install the included lockfile. A storage write failure now displays a warning rather than silently pretending to save.
- Startup no longer loads the inherited third-party analytics script or remote favicon. Multiplayer still requires the configured PeerJS transport.

### Verification

Run `npm test -- --run` and `npm run build`. See QA-v0.5.3.md for the tested scope. The optional production browser smoke requires Python Playwright and installed Chromium (`python -m playwright install chromium`); run `python qa/workspace053-production.py` after building, or set CHROMIUM_PATH to an installed executable.

## v0.5.2 — Professional Map Workspace & Studio Refinement

### Immersive windows

Open Maps or Map Studio and click **Full screen** or **Immersive**. The map fills the viewport behind dark floating panels. Drag a panel by its title bar; drag the small lower-right-arrow control in the title bar to resize. Use the minus/plus button to minimize or expand and X to close. Toggle the corresponding toolbar group off and back on to reopen a closed window, or use **Reset layout**. Window positions snap to edges/nearby windows; clicking a window brings it forward. Positions, sizes, minimization and overlay choices are stored locally for each workspace. The toolbar provides Exploration, Editing, Combat and Minimal visibility presets. The inspector's tabs remain grouped within a single resizable window.

### Token footprints

Tokens now occupy a specified width and height in grid cells. A one-cell token keeps its relationship to the grid when zooming. Choose 0.5, 1, 2, 3 or 4-cell square presets or enter custom dimensions (0.5–8 cells per axis). Select an unlocked token and drag its gold resize handle to resize about the center. Artwork maintains its image aspect ratio within the footprint; labels remain screen-readable. Pins remain location icons. For hex grids the footprint is an envelope based on hex pitch; for gridless maps configured map divisions provide the scale. Even integer-sized square-grid tokens snap to cell boundaries on the even axis. Legacy size values are migrated to an equivalent cell count because earlier tokens used fixed screen pixels. These are visual footprints, not new collision or occupancy rules.

### Studio editing

- Shift-click objects or Shift-drag an empty canvas rectangle for selection. Object list selection is limited to the active layer. Ctrl/Cmd-click also toggles a geometry selection.
- Copy, cut, paste, duplicate, group and ungroup selections using the object browser; keyboard shortcuts Ctrl/Cmd+C, X, V, D and Delete work when the canvas has focus.
- Search, rename, lock/hide, adjust opacity, reorder within each layer, or move an object into applicable terrain/object/annotation layers. Transfers become private until explicitly shared again. Locked and hidden layers remain protected.
- Scale and rotate selected point geometry, align left/top and distribute horizontally via inspector controls. Use the Wall chain tool to place connected vertices, then Finish wall chain. Nearby existing wall vertices and segments help snap walls and doors.
- Corridor creates a labeled rectangular floor piece. Wall styles and door types are available in properties. These tools still use the underlying 2D element model rather than a CAD-style topology engine.
- Additional environmental stamps and reusable local construction presets: select objects on an active layer, open Construction presets in the object browser, enter a name and Save selection as preset. Place a preset on its matching active layer. Preset geometry is created private by default. Existing bulk asset import and drag-and-drop continue to work.

### Build and compatibility

The Warden map, Studio, campaign, encounter and journal workspaces use lazy-loaded route chunks, with recoverable route error boundaries. Grid/lighting SVG rendering is memoized and camera preferences debounced. The locked Vite 4 build retains its path plugin; the config uses native path resolution when run with Vite 8 or later. No new runtime dependency was introduced. Update all Warden and player clients together; existing campaign/journal backups are still supported. New object metadata and token dimensions are normalized on import. The existing per-recipient fog projection continues to govern disclosure; hidden objects and editor-only grouping/name metadata are not transmitted.

## v0.5.1 — Immersive Map Experience

All three map views (Player Maps, Warden Maps and Map Studio) now use the same normalized camera and full-window canvas. **Full screen** requests browser fullscreen; **Immersive** opens the same edge-to-edge workspace without hiding browser chrome. Exit returns to the existing route without resetting the map or editor. No map data migration is required. Update Warden and player clients together.

| Input | Action |
| --- | --- |
| Mouse wheel | Zoom around the cursor, 25%–800% of fit |
| Middle or right mouse drag | Pan without editing |
| Space + left drag / Pan tool | Pan |
| F or Home / Fit | Center and fit the map |
| + / − | Zoom around viewport center |
| V / H / M | Select / Pan / Measure |
| G | Toggle local grid |
| Alt-click / Ping button | Send a live visible-position ping |
| Warden Focus crew | Center eligible connected players at a revealed position |
| Ctrl/Cmd+Z / Shift+Ctrl/Cmd+Z (Studio) | Undo / redo |
| U (with map focused) | Toggle clean view |
| Escape / Exit | Cancel editing or exit immersive mode; native Escape follows browser behavior |

Click the map to focus keyboard navigation. Two-finger pinch on empty canvas is available in Pan/Select mode; use Pan mode to avoid editing. Floating controls toggle the tool palette, map selector, inspector, object list, minimap, chat and dice. Clean view hides panels without changing publication or grid settings. Click the minimap to recenter; selecting a token opens a quick HUD and double-click or Details opens the inspector. Warden-only lock/share actions respect editor layer permissions. Dice uses the existing contextual player dialogs or Warden dice dialog; rolls still appear in the session log.

Camera zoom/center and overlay choices are remembered locally. Warden focus and pings are ephemeral; the Warden checks the map is published and each recipient is authorized for the location before sending it. The player minimap consumes only the already-redacted player projection, not the original Warden artwork. Camera preferences are never part of campaign backups or multiplayer broadcasts.

## v0.5.0 — Advanced Journaling

The player and Warden now have dedicated Journal routes. The existing campaign journal is migrated automatically; existing notes and previously published whole-crew entries are retained. Update all Warden and player clients to the current release.

### Player field journal

Open **Journal** in the character sidebar. It has three views:

- **My notes** — a private, per-character notebook. Create general notes, character logs, session logs, clues, objectives, documents, events, contacts and locations. Use Notebook scope to browse everything, general character notes, or notes for the current campaign.
- **Warden handouts** — read live publications intended for this character. Publications are read-only; **Save copy to my journal** creates an independent, editable private note.
- **Campaign reference** — browse the Warden's published briefing, missions, objectives, world records and finished session recaps. Save any item to your own notebook.

Create a blank note or use a template. Edit the title, category and folder, pin important entries, open **Properties** for seven colors, eleven icons and tags, or use the search, category, folder, tag and pinned filters. Write with the formatting toolbar, then switch to **Read / checklist** to view formatted text and tick tasks. Archive notes instead of deleting them; restore them through Archive. Individual notes export as Markdown.

Changes to personal notebooks are saved in this browser without being transmitted to the Warden or other players. Use **Export backup** and **Import backup** in the Journal to move notes between browsers; importing adds missing IDs without replacing existing notes. The new notebook is separate from the character JSON export. Existing character-sheet personal notes remain intact; **Copy character sheet notes** makes a private journal copy.

### Warden journal and handouts

Open **Journal** in the Warden sidebar or Campaign → Journal. Create and organize notes with the same editor, templates, appearance and filters as the player's notebook. In **Links & private appendix**, associate a note with a mission or session and keep preparation, hidden outcomes and secrets in the Warden-only appendix.

- A new entry starts private. Choose Entire crew or Selected characters under **Player publication**. For individual sharing, select registered characters.
- Review with **Preview player handout**. Enable **Publish entire entry** to send the public title, content, color, icon, tags, folder and published linked-record titles. Private appendices, other recipients, and unpublished linked records are omitted from the network payload.
- Edits to published content update recipients live. Changing the audience unpublishes the entry; publish again to confirm the new audience. Uncheck publishing or archive a note to remove it from players' live handouts.
- The Warden's journal is saved in campaign storage. Export a private journal JSON or use the full campaign JSON backup in Campaign → Settings to preserve and restore all Warden records and notes. Do not share Warden backups with players.

Publications appear only while connected. Saved player copies and information that an authorized recipient already saw cannot be remotely revoked. Session connection/identity rules remain those of the Companion; use locked sessions for controlled membership. This is a local-first notebook with live Warden publication, not cloud account synchronization or a simultaneous collaborative text editor.

The journal interface follows the existing Companion typography and compact neutral visual style. The formatting editor supports a safe Markdown subset (headings, bold, italic, lists, quotes, inline code and checklists), rather than a full HTML or WYSIWYG editor.

## v0.4.3 — Grid Calibration, Advanced Fog of War & Lighting

This release builds on v0.4.2 and uses the same campaign records, Maps and Map Studio routes. All Warden and player clients should update together, then reload their sessions.

### Align a map to its printed grid

1. Import an image normally (Map Studio → Assets, or Maps → Map settings).
2. Open **Grid** in Maps or the **Grid** tool / **Grid setup** in Map Studio. Choose square, staggered-row hexagonal or gridless, customize color/opacity and enable snapping.
3. For square grids, count the cells between two diagonally separated printed intersections (e.g. 5 across and 4 down). Enter those counts and select **Pick two intersections**. Click the first and opposite intersections on the canvas. Zoom in if necessary. Using several cells reduces placement error.
4. Refine **Cell width / height** and **Origin X / Y** in pixels of the stored raster, or nudge the grid by one pixel with the arrow controls. Both axes may differ. **Fit to bounds** returns to the configured columns/rows. Hex maps use manual pitch and origin; square calibration is axis-aligned and does not rotate or deskew scanned images.
5. The same saved transform drives the overlay, token snapping, structural vertex snapping, fog brush and measured distances in both routes and the player board. Units per cell multiply straight-line distance; this is not a pathfinding or movement-cost system.

Changing calibration or grid dimensions preserves exploration rather than moving the fog with the grid. Replacing the background resets alignment and fog, so a new map image cannot inherit a previous reveal.

### Exploration

Open **Exploration** in either Warden map workspace. Enable fog *before publishing* a map with private regions. Select **Everyone / default crew** or an individual connected or previously registered character. Global edits update the default and existing personal profiles; an individual edit clones the default on first use. Reset an individual profile to inherit the current default.

- Rectangle: choose Reveal/Conceal mode, choose Rectangle and drag.
- Polygon: choose Polygon area, click vertices and choose Finish fog polygon.
- Brush: drag across the square or hex grid, or across the configured cells on a gridless map.
- Room: select a room drawn in Map Studio (rectangle or polygon) and reveal/conceal its region, including the room border.
- Token: select a token and a radius measured in grid cells to reveal/conceal around its current position. This is a deliberate Warden action, not automatic token vision through walls.
- Layer: select a layer and conceal it from the current audience. It is omitted from that audience's network payload even when the map itself is published.
- Conceal audience retains an explored mask but removes current visibility. Explored-but-concealed tiles show a different shade of darkness, not a copy of the old artwork.
- Use Map Studio's **Player preview → Preview as** to see a recipient's actual filtered snapshot. Warden-only Lights/Fog camera buttons temporarily disable the local overlays without changing player visibility.

Fog uses a map-coordinate 96 × 96 bit mask, independent of the drawn grid. Region boundaries are quantized to fog tiles; room reveals include a small border. The existing coarse reveal list migrates conservatively when advanced fog is first used. Up to 40 individual profiles per map are supported.

### Lighting

Open **Lighting**. Set ambient brightness or the emergency ambience preset, choose a point light, flashlight, emergency light or darkness zone, then **Place light on map** and click. Select a source to change its name, color, radius, intensity, visibility and enabled state. Flashlights have adjustable direction/cone angle and can follow map tokens. Fixed lights have numeric position controls. A map supports up to 80 light sources.

Lighting is a visual exploration effect. It does not reveal fog, automatically follow line of sight, obstruct movement, simulate physics or cast wall shadows. Hidden or private lights never reach the player snapshot.

### Multiplayer visibility and safety

The Warden owns the unredacted campaign. Each admitted character receives a separately projected map snapshot, containing only that recipient's masks, permitted layer data, revealed shared geometry and tokens, and a raster physically painted over at concealed pixels *before encoding and transmission*. GM annotations, original concealed pixels, hidden token images, private light sources and other characters' profiles are omitted. An asynchronous redaction from an older revision is discarded if the map changes or the player disconnects.

A registered character cannot be claimed by an unrelated new browser just because its player is offline. For legitimate device transfers, release the disconnected registration in **Connections**, temporarily unlock the session and verify the replacement player. Lock the session after the crew joins. This is a peer-to-peer, trusted-table session model, not an account-based authentication service.

Concealing content prevents it from appearing in future snapshots; previously disclosed material may have been saved and cannot be revoked. Publishing with fog off or disabling fog on a published map can disclose the whole visible background and shared content; confirmation is required for these actions. Use the actual player preview to check sharing before publishing.

The production PeerJS connection has not been certified across unrelated internet networks in this release; automated browser QA uses a local mock relay and inspects actual serialized messages and decoded raster pixels. Keep campaign backups before updating.

## v0.4.2 — Map Studio and Asset Importer (includes v0.4.1)

**Maps** remains the live gameplay workspace. **Map Studio** is a separate Warden editor at `/warden/:gameId/map-studio`, sharing the same campaign map records. The existing player Maps endpoint is unchanged. This combined release includes the advanced 2D editor and professional image/token importer milestones.

### Create and edit maps

1. Open **Map Studio** from the Warden sidebar or Command Center and create/select a map. Existing v0.4.0 maps open automatically with default layers and token appearance.
2. Select a tool from the left toolbar. Drag to create a wall, rectangular room, door, paint stroke or freehand path; click individual vertices and **Finish polygon** for polygon rooms. Click to place text, stamps, pins, tokens or visual light markers. Select an object on the active layer and drag it to move; use Eraser to delete it. Doors toggle open/closed in Properties or the live Maps door controls. Map and token properties remain editable without leaving the canvas.
3. **Layers** has nine independent visibility, lock and opacity controls. Select a layer to edit it; selecting a creation tool activates its normal target layer. Draw/Text default to GM annotations, but their drawing-layer selector also allows public terrain or object annotations. GM annotation geometry is never published. Locked/hidden layers cannot be edited; the Warden's fog overlay visibility and opacity do not bypass actual player fog.
4. Choose **Grid** for square, staggered hexagonal or gridless, dimensions, opacity, color, snapping and measurement scale/units. Distance measurement is straight-line in configured cell units (not pathfinding or hex step counts). The existing fog mask uses rectangular reveal cells in all grid modes.
5. The Properties and Layers tabs, Undo/Redo (20 editor snapshots during the open map), and Player preview provide a compact workflow. Undo restores a previous editor snapshot, including positions, but preserves publication state; use it carefully during live play.
6. Publish maps and individual public objects/tokens when ready. Fogged backgrounds are masked before transfer. Public geometry intersecting hidden cells is withheld as a whole until its bounding region is revealed; this avoids transmitting hidden geometry. Never publish sensitive information to players prematurely.

### Import and reuse assets

Open **Assets** in Map Studio. Import individual PNG/JPEG/WebP/SVG/PDF files, a folder, a ZIP archive or an asset-library JSON backup. Files are processed locally; library data is stored in IndexedDB and stays in this browser.

- PNG and WebP transparency is preserved. SVGs are reduced to a safe self-contained graphics subset and rasterized; scripts, external references, CSS and unsupported elements are removed. PDFs are rendered by a bundled, lazy-loaded PDF.js worker: choose specific pages (e.g. `1,3-5`) when prompted. ZIP imports preserve folder paths for categorization. File limits: individual input 25 MB, ZIP 50 MB compressed/100 MB expanded, 500 files per batch, 30 PDF pages per selection.
- Asset categories use folder/file names, including Characters, Monsters, NPCs, Objects, Environments and Maps. Search names, tags and paths; rename, tag or recategorize assets. Exact input fingerprints detect duplicate imports. The library stores reduced map images, thumbnails and transparent token artwork; the source files remain unchanged.
- Choose **Assign asset to entity** to associate an image with a connected character or saved NPC/monster for token placement. Drag an asset onto the board (or click Place token), choose Use as background, or select a token and Replace token image. Placed copies remain independent, reusable and persistent. This does not overwrite the original character/NPC sheet portrait.
- Token properties support size, rotation, label visibility, border/color, health bar and status, visibility, owner, movement lock, art replacement, and manual health values (initial values may come from the linked entity). Only the assigned crew player can move an unlocked, shared token into revealed space. Health/status indicators are manual map state, not continuous character-sheet synchronization.
- The campaign JSON includes placed maps, geometry, fog and token art. Unplaced assets are separate: choose **Export asset library** and restore the resulting JSON through the Assets importer. Original high-resolution art and original PDFs are not embedded. Keep both backups and original sources.
- Map images retain the v0.4.0 compression budget (up to 1600px, 400,000 data URL characters each, 1,600,000 per campaign); token art up to 256px/32,000 characters, 900,000 total token-image characters per campaign, and a 550,000-character Studio geometry editing budget. Browser storage still has global limits across campaigns. The asset catalog uses IndexedDB rather than localStorage; storage quota depends on the browser.

This release provides 2D geometry and visual lighting markers, not 3D modeling, automatic collision, dynamic shadows, or line-of-sight. Map sync uses the existing Warden-authoritative projected snapshots, not a new server. Test actual internet WebRTC/relay connectivity before live games.

## v0.4.0 — Interactive Maps

Open **Maps** from the Warden sidebar or Command Center. Players have a separate Maps tab at `/player/:characterId/maps?session=...`. Wardens use `/warden/:gameId/maps`. Refreshing retains the workspace route.

### Running a map
1. Create a named map. Choose deck, tactical, location or system as its category. Start with a blank grid or import your own PNG, JPEG or WebP file.
2. Set the grid dimensions (2–40 columns and rows), grid visibility and snapping. Pan, zoom, fit and measure distances in grid cells; no particular game-unit scale is imposed.
3. Place pins or tokens using the toolbar. Select or drag any marker; edit its type, name, position, player details and Warden-only notes in the inspector. Crew tokens can be linked to a connected character and optionally allow that character to move their own token. Use the marker list for crowded maps.
4. Enable fog of war **before** publishing a secret map. Use Reveal/Hide to brush individual cells or use Reveal all/Hide all. Grid resizing or replacing the background resets revealed cells.
5. Check **Publish map to players**. Markers must also be explicitly shared, and markers in hidden cells remain private. Players receive the latest published maps when connecting/reconnecting. Player moves are authoritative on the Warden: only assigned, permitted, visible crew tokens may move to visible positions.
6. Export a campaign backup from the Command Center. Maps, compressed backgrounds, fog and markers are included with the campaign.

### Map storage and visibility
- Images remain in the Warden's browser and are compressed to WebP (up to 1600 pixels on the longest side, up to 400,000 data URL characters each and a 1,600,000-character image budget per campaign). Original files are not changed. Browser storage is shared across campaigns; keep backups and remove unused images if storage becomes limited.
- The player snapshot omits private maps, unshared or fogged markers, private notes and original hidden image pixels. When fog is enabled, the Warden renders a masked background before transmission. Content once published or revealed may have been copied by players and cannot be recalled.
- Map movement is live only. Fog, markers, zoom and panning are not a full physics/line-of-sight engine; no automatic collision, dynamic wall shadows or external cloud image storage is included.
- For real network sessions, use the existing session settings and connection troubleshooting below. Map synchronization has been exercised with simulated multi-browser connections; deployment across separate internet networks still requires a real WebRTC connectivity check.

## v0.3.0 — Campaign Management and Warden Command Center

Open a saved campaign (including a v0.2.x game), or create one from the main menu. The Warden now lands on the **Command Center** by default. Existing explicit Warden routes and the original character/gear/crew workspaces still work.

### Campaign workflow

1. **Campaign → Settings:** set the campaign name/status, briefing, private notes and current location.
2. **World:** build location and faction dossiers, including public descriptions and private Warden notes.
3. **Missions:** plan missions, add objectives, link a location, set a reward and track progress. Publish a mission and separately reveal individual objectives when appropriate. Unrevealed objective names and unshared location names never enter the player briefing.
4. **Sessions:** create a planned session, set a date and linked mission, prepare an agenda, start it during play, then end it and write a recap. Only one campaign session can be active; connected characters are recorded as attendees, including mid-session arrivals. A campaign session is a record of play, not a network login session; ending it does not disconnect players.
5. **Journal:** record events, text handouts, clues and notes; publish an entire entry only when intended. The dashboard's quick capture always creates a private journal entry.
6. **Encounters:** add characters from the registered/live crew, monsters, NPCs or custom participants. Arrange the manual order, start an encounter, advance/rewind turns and rounds, mark participants out, roll private NPC/monster combat or instinct and archive the encounter. Health/wounds are read from existing records or the last-known player summary, not duplicated. This is a manual tracker; it does not prescribe an initiative rule or automatically apply damage.

### Sharing and storage

- Players have a dedicated **Campaign** route with search and categories for published briefing, missions, world information, journal and completed-session recaps.
- The Warden explicitly publishes individual records. Separate Warden-only notes, unrevealed objectives, encounter data, preparation and unpublished entries are not transmitted. Unpublishing removes the entry from connected clients' current view; it cannot erase information already seen or copied by a player.
- Campaign records live in the existing browser-local game repository and are normalized when accessed. Existing game IDs, stable session codes, ships, monsters, NPCs, timers, messages and character data are preserved.
- Use **Export backup** on Command or **Export campaign JSON** in Settings to download one full campaign (including Warden secrets). Restore it with **Import games** on the main menu; replacing an existing campaign ID requires confirmation. Export on a regular basis. Player character sheets and the standalone library/portrait collection retain their existing separate backup mechanisms.
- The compact Warden sidebar and campaign tabs use dedicated routes: `/warden/:id/command`, `missions`, `world`, `journal`, `sessions`, `campaign`, and `encounters`. Player briefing: `/player/:id/campaign?session=...`. Routes support refresh and browser navigation.
- On narrow screens the navigation can collapse and the message panel toggle moves into the top bar to avoid obstructing editor controls.

See [QA-v0.3.0.md](../qa/QA-v0.3.0.md) for validation and repeatable browser smoke tests.

## v0.2.3 — Multiplayer reliability, session management and QA

- Warden **Connections** is now a session-management page: edit the campaign name/description, copy an invitation link or code, lock admission to registered players, search/filter the roster, remove a player, and explicitly allow them to rejoin.
- Player identity and last-synced summary, removal state, session description and lock survive refreshes and game exports. A recognized, unblocked player can reconnect even when the session is locked.
- Rolls and chat waiting for delivery are stored in the player's browser, keyed by session code and character. They can survive refresh, navigation and reopening the same session. Successful delivery is acknowledged; unacknowledged messages are retried periodically and after reconnect. The Warden keeps recent receipt IDs separately from the visible history.
- The optional chat panel supports messages, Warden announcements and Warden-only notes, plus activity filtering. Rolls still display their severity-colored result in the original pop-up, not a second log on the sheet.
- High-contrast, labeled edit, reveal/hide and delete actions on Monster, NPC and Custom cards; matching accessible actions for timers and attacks. Monster, NPC and Custom entry deletion asks for confirmation.

### Roll dialogs and Warden workspace

- Roll results appear directly inside the open action dialog. Green indicates success, red failure, stronger colors critical outcomes, amber damage/panic/wound effects, and gray neutral totals. The collapsible chat remains the roll history.
- The Warden's Crew workspace has separate searchable Players, Contractors, Monsters, NPCs and Custom tabs; expand roster rows to see additional stats.

### Joining an online game
1. Warden: open a saved game, then **Connections**. Wait for **Ready to host**, then copy the session code or invitation link.
2. Players: open their own saved character and choose **Online**, paste the code, and choose **Join session**. Alternatively open the invitation link; it pre-fills the main menu session code. Choose a saved character (or create one), then join.
3. The Warden sees synced players on **Crew** and **Connections**. Open the floating chat control on either device to see rolls.
4. Keep the Warden page open. The code survives route navigation and host refresh; players retry automatically. Both sides can retry manually when needed. Rolls and chat created during a temporary disconnect queue in local browser storage and retry when you rejoin the same session with the same character. A session code grants joining access, not authenticated user accounts. Lock/remove controls use browser + character identity and are not an authentication or security boundary. Do not share session links publicly.

### Connection troubleshooting
- Upgrade every player and the Warden to v0.3.0. Existing v0.2.2 stable game codes and stored character/game records remain usable.
- If the host is not Ready, check that it can reach the signaling server and is not hosting the same saved game in another tab/device.
- If signaling succeeds but the connection times out, WebRTC may be blocked by a firewall, VPN, restrictive NAT, or corporate network. Both sides should allow WebRTC, use HTTPS for public deployment, and try another network.
- The default is PeerJS cloud signaling and the library's default ICE settings. For a managed deployment, copy the example variables from `.env.example` into `.env.local`, configure your own PeerServer and TURN service if necessary, and rebuild. Both Warden and players must use the same signaling configuration. ICE credentials are client-visible: use appropriately scoped, short-lived credentials. The app does not bundle a hosted signaling or TURN server.
- Run only one Warden tab per saved game and one active player tab per character. The newer player tab takes over the same browser identity; another browser with a duplicate active character ID is refused. The Online panel supports explicit retry after a refusal.
- Chat/history and receipts remain local-first (last 500 messages and 5,000 receipt IDs per game); browser-storage failure, data clearing, and simultaneous edits are not solved by this protocol. Warden character updates are still live snapshot sends rather than transactional operations.
- Run `npm test -- --run` and `npm run build` for regression/build checks. Validate connectivity on the actual deployment and networks before a game: local/mocked transport tests cannot certify public WebRTC or TURN availability.

See [QA-v0.2.3.md](../qa/QA-v0.2.3.md) for the automated and browser smoke checks and reproducible test instructions.

## Implemented features

- Character creation, solo play, PeerJS multiplayer sessions and Warden tools.
- Warden **Connections** tab for the session code and live player connection state.
- Warden **Library** tab for editing, adding, duplicating, deleting, importing and exporting weapon, armor, equipment and contractor tables.
- Local library persistence through browser `localStorage` (`mothership-library`), plus full library backup/restore from the main menu.
- Character-level customization of owned weapons, armor, equipment and contractors.
- Warden NPC-to-contractor transfer. The Warden chooses the player character who receives the contractor; the app rolls the contractor's initial Loyalty Save (2d10+10), transfers the NPC's Combat, Instinct and Wounds, and removes the NPC from the NPC list. The updated character is synchronized to the connected player's browser.
- Companion-style mobile character JSON import/export. The adapter is tested against the repository's bundled `src/Rules/exportedChar.ts` export sample and supports wrapped or unwrapped character records.
- Local portrait library for player characters, contractors and NPCs. Import an entire folder once, browse/search the collection inside the editor, and assign a portrait without selecting a file for every character. The optimized portrait library is stored in IndexedDB; each assigned character portrait is embedded in that character record for export and multiplayer sync.
- Warden ship management: vessel registry, campaign-defined hull/fuel tracks, systems, crew manifest, cargo, upkeep, debt and life-support oxygen tracking.
- Companion-inspired compact two-column character dashboard, responsive Character / Gear / Crew tabs, collapsible application sidebar, collapsible session message panel, denser controls and a reusable styled select component.

## Visual language and character-sheet layout

The character dashboard follows the information architecture of the official Mothership Companion's desktop character screen:

- **Wide workspaces:** a compact two-column sheet. Character identity, status, stats, saves and skills stay in the left column; weapons, armor, equipment, notes and contractors stay in the right column.
- **Narrow workspaces:** container-aware **Character / Gear / Crew** tabs replace the long single-column page. The tabs appear based on the actual character-sheet width, including when the session message panel is open.
- **Identity:** portrait on the left with name, pronouns, class and High Score alongside it.
- **Status:** compact Health, Wounds and Stress gauges; trauma response and conditions remain visible, while less-frequent Panic, Damage, Wound and Death actions are grouped under **More actions**.
- **Session messages:** hidden by default so the character sheet can use the full workspace. The message log can be opened as a separate side column on wide screens or below the workspace on narrow screens; it never overlays the sheet.
- **Controls:** compact cards, circular stat/save values, clear labels and a restrained black, white and grey palette inspired by the official Companion.
- **Typography:** the supplied Argon PERSONAL typeface is used for the Mothership wordmark and M lettermark. The supplied Futura LT Pro family is used throughout the interface, with Book for body copy and Medium/Bold/Heavy/Black for hierarchy. Font files are served locally from `public/fonts`.
- **Readability:** navigation, labels, buttons, gauges and secondary Warden text use larger minimum sizes than the earlier compact pass; density comes from layout rather than tiny typography.
- **Character creator:** all nine creation steps now use the same black sidebar, step progress, grey Companion panels, Futura controls and responsive layout as the rest of the app.

This is a responsive adaptation of the Companion's layout rather than a pixel-for-pixel copy. The app remains an independent community project.

## Mothership rules handling

The supplied Player's Survival Guide and Warden's Operations Manual are used as the rules reference:

- Armor damage resolution follows the Player's Survival Guide, p. 28: Damage Reduction is applied first; AP blocks damage below its threshold and is destroyed when the threshold is met; Anti-Armor (AA) destroys and ignores armor.
- Contractor stats, Loyalty, monthly salary and hazard pay follow the Player's Survival Guide, pp. 40–41.
- Emergency oxygen tracking follows the Player's Survival Guide, p. 33: when Life Support is offline, roll 1d10 multiplied by maximum crew capacity; subtract breathing crewmembers every 24 hours and a further 2 per crewmember engaging in strenuous activity. Androids and crew in cryosleep do not consume oxygen. The low-oxygen Disadvantage and critical Body/Death Save thresholds are shown in the ship manager.
- Ship encounter guidance follows the Warden's Operations Manual, p. 39. The manager is deliberately a Warden tracker: the supplied manuals do not define a universal ship stat block or fixed hull/fuel economy, so hull, fuel, capacity, upkeep and system tracks are campaign-defined fields rather than presented as official rules.

## Portrait packs

The app does not bundle or hotlink third-party portrait assets. Download a portrait collection such as [Ashen-Victor's sci-fi character portrait pack](https://ashen-victor.itch.io/sci-fi-character-portraits-poject), extract it, then open **Browse portrait library → Import portrait folder** from a character, NPC or contractor editor. The app scans supported image files, optimizes them in-browser, skips already-imported files, and stores them in IndexedDB on that device. After the initial import, select portraits from the in-app searchable gallery; the native file picker is not needed for each character. The free Ashen-Victor pack is marked **CC BY-NC 4.0**; provide attribution and use it only in accordance with the non-commercial license. The portrait library itself is device-local and is not included in character exports, but each selected portrait is embedded in its character record.

## Development

```bash
npm install
npm run dev
npm test -- --run
npm run build
```

All application data is stored locally in the browser. Export character, game and library backups before clearing browser data or moving to another device. Multiplayer sessions use PeerJS.

## Project

- Repository: https://github.com/sbergot/mothership-assistant
- Issues: https://github.com/sbergot/mothership-assistant/issues
- Tuesday Knight Games: https://www.tuesdayknightgames.com/

## Quick acceptance checks

1. Start a Warden session and open **Connections**. Confirm the session code is visible and a joining player appears with a Connected status.
2. Add an NPC, choose **Transfer to contractor**, assign a connected character, and confirm the contractor appears on that player's sheet while the NPC disappears from the Warden list.
3. Open **Library**. Edit a weapon or contractor, export its table, import it again, then use the main-menu library backup to export/import all tables.
4. Import the bundled Companion-style JSON sample or a mobile-app character export. Export the imported character again and confirm the JSON retains the Companion field layout.
5. Open **Ships**, add crew, take Life Support offline, roll emergency oxygen, then advance 24 hours. Confirm Androids and cryosleep crew are excluded from oxygen consumption.
6. Apply damage to a player wearing armor. Check that Damage Reduction is applied first, AP blocks sub-threshold damage, and an AA hit destroys armor and bypasses AP.
7. Open any Portrait picker, import a folder containing several JPG/PNG/WebP portraits, search by filename, select one, reload the app and confirm the portrait remains available in the gallery.
8. Collapse and expand the player/Warden sidebar; confirm the selected navigation item, tooltips and badges remain usable in both states.

## v0.2.0 — Companion milestone and navigation

This version uses browser History API routes rather than a single in-memory menu state. No new routing dependency is needed.

| URL | Workspace |
| --- | --- |
| `/` | Main menu |
| `/characters/new` | Character creator (confirmed steps are saved as a local draft) |
| `/player/<character-id>/character` | Character overview |
| `/player/<character-id>/gear` | Gear |
| `/player/<character-id>/crew` | Contractors |
| `/player/<character-id>/roll` | Roll chooser |
| `/player/<character-id>/online` | Online session information |
| `/warden/<game-id>/crew` | Warden crew |
| `/warden/<game-id>/tables` | Tables |
| `/warden/<game-id>/roll` | Dice |
| `/warden/<game-id>/timers` | Timers |
| `/warden/<game-id>/connections` | Connections |
| `/warden/<game-id>/library` | Library |
| `/warden/<game-id>/ships` | Ships |

Player multiplayer URLs retain the connection code as `?session=...`. Navigation between sections does not recreate the session component. Refresh restores the selected saved record and section; contextual action dialogs intentionally do not restore after reload. Local storage remains browser/origin-specific. A Warden reload recreates the PeerJS host with the same stable session code; players retry and resync automatically. Solo message history is session-local and roll outcomes are scoped to their open dialog. The creator saves confirmed steps, not edits that have not yet been confirmed. Use the Main menu button to leave either workspace. Browser Back/Forward works between routes.

### Run and deploy

`npm ci`, then `npm run dev`. Vite serves deep links through its SPA fallback. Production hosts must serve `index.html` for client-side paths that do not match an existing asset (HTTP 200). `public/_redirects` supplies the rule for compatible hosts. For nginx, use `location / { try_files $uri $uri/ /index.html; }`. Deploy at the root of an origin; a subdirectory deployment needs a base-path adaptation. Keep the existing origin to retain local saves.

### Fonts

The release archive does not redistribute typeface binaries. Retain the `public/fonts` folder from your previous local project, or extract your supplied licensed Argon and Futura files there before building. Required names are `ArgonPERSONAL-Regular.otf`, `FuturaLTProBook.otf`, `FuturaLTProMedium.otf`, `FuturaLTProBold.otf`, `FuturaLTProHeavy.otf`, and `FuturaLTProBlack.otf`. The UI uses fallbacks when these files are absent. Review font licenses before public deployment.

### v0.2.0 acceptance checks

- Create a character, confirm a few steps, refresh and check that the confirmed draft resumes. Return to an earlier step and verify class modifiers do not stack.
- Open an existing character, switch to Gear/Crew, refresh each route, and use browser Back/Forward. Use Main menu to exit.
- Create and resume a Warden game, navigate each Warden tool, reload and verify the same saved game and view appear.
- Try a missing character/game URL; the application should show a recovery screen, not crash.
- Open a weapon action modal, roll, and verify the result in the dialog and the optional chat history. Check that the modal does not navigate away from its workspace.
- Join a live Warden session, navigate between player views and verify the connection is not recreated. Refresh the player URL and verify the join attempt uses the same session code. Leave through Main menu and verify peer cleanup.

## v0.5.6 — Tactical Maps & Exploration

- In **Warden Maps / Map Studio**, place a crew/NPC/hostile marker, select a linked entity and enable synchronization. Enable health display only when that information should be public. Player movement is separately authorized per crew token.
- Select a token, click **Route**, click waypoints, then **Confirm move**. Undo individual points or cancel before committing. Distances use the map's calibrated scale. Warden movement can override physical obstacles; player routes honor the optional wall and closed-door setting.
- In Map settings, expand **Map hierarchy & journal** to assign parent locations and journal entries. Marker inspectors support destinations and journal references; published players only see authorized targets.
- Under Exploration, expand **Tactical exploration** to set movement-triggered owner-only reveal, radius and wall blocking. Reveal nearby and flashlight toggles are in the selected token HUD. A flashlight follows the token and its last movement direction. Lighting changes do not replace fog privacy.
- Existing v0.5.5 maps load with tactical settings off. Older entity links can opt into synchronization individually. Update all clients together. See **QA-v0.5.6.md** for test scope and limitations.

## v0.5.7 — Journaling Overhaul

Open Journal from the player or Warden sidebar. Select a note to read it; **Edit** opens the rich-text editor, **Done** returns to the reader. **+ Note** creates a blank document. Templates are optional. Switch to Markdown when editing raw syntax or advanced text formatting. Use **Properties** for sharing, folder, tags, colors, private appendix, exports and recovery.

Use **+** beside folders to specify paths such as Ship / Deck / Lab. Drag notes into folders or use Organize for bulk moving/archiving. Empty folder shortcuts and the last selection are stored locally. Move a note to Trash to restore or permanently delete it later. Session Timeline uses the existing Warden session data.

Type / or @ at a word boundary in the rich editor to insert blocks or reference existing records. References store IDs, not copied titles. Backlinks are in Properties. A map link opens the map without replacing camera preferences. In fullscreen maps click Journal, or double-click a linked marker to open the dark journal window. Create a new discovery from the map to retain the map reference.

Warden publication is explicitly opt-in. The private appendix is never projected, and unpublished reference IDs/labels are removed. A new note's internal folder is private by default; set a separate public folder name if needed. Legacy published folder labels retain their previous behavior. Update all clients together.

No data-clearing migration is required. Back up characters and campaigns before updating. See QA-v0.5.7.md for acceptance checks and current limitations.

## v0.6.0 community content

See [CONTENT-PACKS.md](../guides/content-packs.md) for installing, activating, authoring, sharing, and validating data-only packages. Two original packs are in examples/. Public JSON schemas are in schemas/. For tests, see [QA-v0.6.0.md](../qa/QA-v0.6.0.md).

## v0.6.1 Content Studio & Library

See [CONTENT-STUDIO-v0.6.1.md](../guides/content-studio.md) for updated workflows and [QA-v0.6.1.md](../qa/QA-v0.6.1.md) for test results. The schema-1 package documentation remains in CONTENT-PACKS.md.
