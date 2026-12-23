# Direct token artwork — v0.6.3

## Workflow
1. Open the Warden's **Maps** or **Map Studio**. In Select mode click an existing token, pin or object marker, or use the normal Add token tool first.
2. Click **Add image** or **Change image** in the selected-token HUD or the Artwork block at the top of the inspector. Right-click the token and choose **Change artwork** for the same dialog. It also works in Immersive / fullscreen map mode.
3. Choose Map assets (existing Map Studio assets, including imported .moshpack token images), Portraits (the local portrait library), Content packs (installed pack tokens, portraits or illustrations without a separate asset import), or Upload. Search by name/tag/category, preview the selected image, or drop/paste an image into the dialog.
4. If the token is linked to a character, NPC or creature with an embedded portrait, the Portraits tab also offers **Use linked portrait**. This is explicit; linking a creature does not silently replace customised token art.
5. Choose Apply artwork. Uploads and imported portraits are optimized to the existing token image budget (256px longest side, up to 32,000 encoded characters). Save a reusable copy to map assets is optional and duplicate images are skipped. If local asset storage is unavailable, deselect it to apply only to the marker. Cancel discards the staged image selection; Remove artwork restores the marker's default symbol when applied.

## Quality of life and safeguards
- The same dialog works in the Warden viewer and editor. The selected token inspector automatically opens in immersive mode. The dialog follows the immersive dark palette; the normal view follows the Companion palette.
- Token/marker position, type, grid footprint, rotation, border, color, HP, status, ownership, movement lock and visibility are unchanged. A movement lock does not prevent changing artwork; a hidden or locked token layer does.
- In Map Studio, automatic layer selection allows selecting tokens from other layers in Select mode. Disable it to restrict selection to the active layer. New image changes participate in existing undo/redo history.
- A marker uses its own embedded raster image, independent of future changes to the local library. No network URLs are fetched. PNG, JPEG, WebP and sanitized SVG use the existing image importer; clipboard image support depends on browser/OS. Old images remain supported.
- The existing campaign 900,000-character token image budget is checked, accounting for the image being replaced. If a large campaign exceeds the budget, clearing artwork still works.
- Players see artwork on markers already visible under the existing Warden sharing and fog rules, with a read-only artwork preview in the player viewer. Players cannot replace another participant's marker art. Use the Warden to manage changes to campaign token appearance.
- Structural geometry (walls, rooms, doors, stamps) remains vector geometry. To use a picture as an object, place an object marker and apply art, or use the existing Map Studio Asset library placement. No changes to library format, pack schema or save keys.

## Design research
The workflow follows general VTT conventions, implemented with the existing Mothership Assistant design rather than reproducing other interfaces:
- [Foundry VTT — Tokens](https://foundryvtt.com/article/tokens/): appearance settings distinct from token dimensions, with explicit artwork selection.
- [Roll20 — Linking Tokens to Journals](https://help.roll20.net/hc/en-us/articles/360039715593-Linking-Tokens-to-Journals): uploaded and library artwork, character linkages.
- [Roll20 — Token Features](https://help.roll20.net/hc/en-us/articles/360039674573-Token-Features): contextual token settings.

## Local regression
Run the build, Vitest, relay/content tests, and the included production browser test (`CHROMIUM_PATH=/path/to/chromium python qa/token-artwork063-production.py`). The browser test requires a functional Chromium installation.
