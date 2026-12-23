# Maps, Map Studio and exploration

**New in v0.6.3:** select a marker directly and use Add image / Change image. See [the token artwork guide](token-artwork.md).

[Back to documentation](../README.md)

Use **Warden → Map Studio** to construct maps and **Warden → Maps** during play. Players use **Maps** for authorized, published maps. These instructions consolidate the map features available in v0.6.1.

## Immersive workspace

Open Full screen for native fullscreen or Immersive for an edge-to-edge canvas within the browser. Move windows by dragging their title, resize from any edge or corner, dock to either side, minimize, close or restore from the toolbar. Reset layout if a window becomes inconvenient. Use Clean view to hide panels while preserving the map and its camera.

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

## Dimensions and grid-cell tokens

Create a map from a size preset or set custom dimensions in Grid setup (2–96 cells per axis). Blank maps can reach 9600 × 9600 virtual pixels independent of imported raster limits. The largest preset is 96 × 96 cells.

Set a token's width and height in cells (0.5–8 per axis) to keep its map footprint consistent when zooming. A 2 × 2 token covers four cells on a square grid. The image scales on screen with the map; the footprint stays constant.

## Construction and editing

1. Open **Warden → Map Studio** and create or select a map. Calibrate its grid first if you imported a deck plan.
2. Select **Smart room** or open the **Build** inspector tab. Choose a compartment type, entrance, furnishings, and optional opposite exit. Drag the room footprint on the canvas. The preview shows its layout and flags invalid sizes/overlaps. Corridors choose opposing ends along their length; airlocks always have two hatches.
3. Enable **Connect adjacent room** to reuse matching straight bulkheads and cut an opening where the new hatch meets an unlocked wall. Align rooms to the same grid. Generated rooms are private until explicitly shared.
4. Use **Select** and click a wall, hatch or fixture. Auto layer select (on by default) switches to the correct visible, unlocked layer. Click the cyan vertices to adjust a wall, use **Insert midpoint** to split a segment, or drag an endpoint to a nearby joint. Turn off **Connected joints** for independent edits.
5. For a manually drawn hatch, select Door, leave **Anchor to wall** on, and drag along one wall segment; turn it off for an independent door. Open/close doors in their properties.
6. Click **Select complete module** in a component's properties to move, rotate (90°) or duplicate the module together. Use Build → Save selection as module, then Place module on map to preview and repeat reusable structures. Saved modules are local templates; they retain normalized geometry dimensions, so use comparable grid calibration for consistent scale across maps.
7. For individual furniture use **Stamp**, configure footprint dimensions in cells and rotate as needed. For imported images use Assets → Placement and Place token; preview before committing or drag and drop. Token sizes are measured in map cells, not screen pixels.
8. Undo/redo in the toolbar or Ctrl/Cmd+Z / Ctrl/Cmd+Shift+Z works per map during the open Studio session. Multi-part construction and hatch cuts are single transactions. History refuses to overwrite a conflicting newer change.

Smart rooms are procedural rectangular deck plans, not photorealistic renders or a ship-wide architectural solver. Existing floor and wall layouts remain editable. Shared boundaries are reused, not duplicated into independently owned walls for each room. Fog projection remains fail-closed and private objects are excluded from player data.

See [construction QA](../qa/QA-v0.5.4.md) for verification and limits.

## Grid calibration, fog and lighting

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

## Asset imports

### Import and reuse assets

Open **Assets** in Map Studio. Import individual PNG/JPEG/WebP/SVG/PDF files, a folder, a ZIP archive or an asset-library JSON backup. Files are processed locally; library data is stored in IndexedDB and stays in this browser.

- PNG and WebP transparency is preserved. SVGs are reduced to a safe self-contained graphics subset and rasterized; scripts, external references, CSS and unsupported elements are removed. PDFs are rendered by a bundled, lazy-loaded PDF.js worker: choose specific pages (e.g. `1,3-5`) when prompted. ZIP imports preserve folder paths for categorization. File limits: individual input 25 MB, ZIP 50 MB compressed/100 MB expanded, 500 files per batch, 30 PDF pages per selection.
- Asset categories use folder/file names, including Characters, Monsters, NPCs, Objects, Environments and Maps. Search names, tags and paths; rename, tag or recategorize assets. Exact input fingerprints detect duplicate imports. The library stores reduced map images, thumbnails and transparent token artwork; the source files remain unchanged.
- Choose **Assign asset to entity** to associate an image with a connected character or saved NPC/monster for token placement. Drag an asset onto the board (or click Place token), choose Use as background, or select a token and Replace token image. Placed copies remain independent, reusable and persistent. This does not overwrite the original character/NPC sheet portrait.
- Token properties support size, rotation, label visibility, border/color, health bar and status, visibility, owner, movement lock, art replacement, and manual health values (initial values may come from the linked entity). Only the assigned crew player can move an unlocked, shared token into revealed space. Health/status indicators can be edited manually or synchronized for opted-in linked entities.
- The campaign JSON includes placed maps, geometry, fog and token art. Unplaced assets are separate: choose **Export asset library** and restore the resulting JSON through the Assets importer. Original high-resolution art and original PDFs are not embedded. Keep both backups and original sources.
- Map images are compressed (up to 3200px, 400,000 data URL characters each, 1,600,000 per campaign); token art up to 256px/32,000 characters, 900,000 total token-image characters per campaign, and a 550,000-character Studio geometry editing budget. Browser storage still has global limits across campaigns. The asset catalog uses IndexedDB rather than localStorage; storage quota depends on the browser.

The editor provides 2D geometry and visual lighting markers, not 3D modeling, a full physics engine, dynamic shadows, or general line-of-sight. Tactical movement has optional wall and shut-door blocking. Map sync uses the existing Warden-authoritative projected snapshots, not a new server. Test actual internet WebRTC/relay connectivity before live games.

## Tactical exploration

- In **Warden Maps / Map Studio**, place a crew/NPC/hostile marker, select a linked entity and enable synchronization. Enable health display only when that information should be public. Player movement is separately authorized per crew token.
- Select a token, click **Route**, click waypoints, then **Confirm move**. Undo individual points or cancel before committing. Distances use the map's calibrated scale. Warden movement can override physical obstacles; player routes honor the optional wall and closed-door setting.
- In Map settings, expand **Map hierarchy & journal** to assign parent locations and journal entries. Marker inspectors support destinations and journal references; published players only see authorized targets.
- Under Exploration, expand **Tactical exploration** to set movement-triggered owner-only reveal, radius and wall blocking. Reveal nearby and flashlight toggles are in the selected token HUD. A flashlight follows the token and its last movement direction. Lighting changes do not replace fog privacy.
- Existing v0.5.5 maps load with tactical settings off. Older entity links can opt into synchronization individually. Update all clients together. See [QA-v0.5.6.md](../qa/QA-v0.5.6.md) for test scope and limitations.
