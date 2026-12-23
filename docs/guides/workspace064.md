# Map Workspace & Artwork Studio

## Workspace
In Warden Maps, Player Maps or Map Studio, choose **Wide inspector** for more room or **Hide inspector** to concentrate on the canvas. Show inspector restores a standard column. The normal-mode preference persists locally. Immersive panels retain independent movable/resizable layouts; reset the fullscreen layout to use the new wider default. On narrow screens the inspector stacks below the canvas. Use + New map to reveal creation controls once you have maps.

The marker inspector is organized into Identity (name, type, sharing, links to entities, movement permissions), Appearance (coordinates, size, rotation, colors, label), Status (health and status text), and Notes (public details, private notes, map and journal links). Artwork is always available.

## Import furniture and objects
1. Open Warden → Map Studio → Assets. Open the importer if collapsed.
2. Import files, a folder, or an archive, or restore the asset library. PNG and WebP are useful for transparent top-down objects; existing JPEG, SVG, PDF and ZIP import support remains.
3. Choose a thumbnail; optionally assign its category to Objects or Environments under Asset metadata.
4. Set width and height in grid cells, rotation and repeat placement as desired. Choose **Place prop**, then click the map. Drag Objects/Environments assets to the map for direct prop placement; other categories default to tokens.
5. Select a placed prop to use structural object controls, move/resize, duplicate or rotate it. Change prop image opens Assets; select an asset and click Replace selected image. Props start private; use Share object with players when appropriate.

Props are embedded raster stamps on Furniture & objects, not NPC/token markers. Layer and object locking apply; hidden/unrevealed artwork is excluded from player projections. The source asset may be reused on multiple maps. Asset deletion does not remove placed art. Each embedded prop uses the existing 256 px/32 KB encoded token derivative, with a campaign-wide 750 KB encoded prop budget to limit campaign storage and network payload. This is not a full-resolution tile system.

## Adjust artwork
In a token's Add image/Change image dialog, select or upload artwork, then choose **Adjust image**. The editor previews actual output on a transparent checkerboard. Crop using percentage edges or Square crop, rotate or flip, choose a maximum output dimension (no upscaling), and adjust brightness, contrast and saturation. Reset all restores the original settings. Use adjusted image stages the edited copy; Apply artwork commits the token. Cancel leaves original artwork unchanged.

Map Studio Assets also offers Adjust image; it saves a new reusable asset instead of changing the original. Select the adjusted asset to place it as a token, prop or map background. The existing import pipeline generates safe, bounded raster derivatives. Character-sheet portrait editing is not changed in this release. The editor uses sliders, not freehand painting or interactive crop handles.

## Design references
- Owlbear Rodeo, [Assets](https://docs.owlbear.rodeo/docs/managing-assets/): distinct asset categories and direct deployment.
- Foundry Virtual Tabletop, [Tiles](https://foundryvtt.com/article/tiles/): image-backed scene objects as a distinct interaction from actor tokens.
