# Illustrated Content Packs — v0.6.2
## Release plan and implementation
1. Extend the existing package format, not the game engine: portable imagery, bounded and validated, backward-compatible registry.
2. Make authoring visual: add a dedicated Artwork tab with previews, replacements, removal and package budget review.
3. Integrate artwork with gameplay: public gear illustrations in acquisitions and owned-item details; private NPC portraits and deck backgrounds copied into native campaign records.
4. Make reusable artwork available in the existing portrait and Map Studio libraries: explicit single-item and whole-pack copy, deduplication, category and tags.
5. Test package round trips, schema rules, privacy, existing packs, production build and relay. Provide an original sample and a browser QA script.

## Try the demo
Open Library → Import pack and select `examples/demo.illustrated-1.0.0.moshpack`.
Relay 17: Field Dossier includes an illustrated sensor, an NPC portrait and token, a deck background and a reusable visual asset. The sample is original procedural technical art under CC0; editable source JSON and rebuild tool are included. On the Warden library page activate the pack for the campaign. Search or choose Illustrated only / Gallery view. Select the NPC or map and Add to campaign; these are copied as private records, not automatically shared. The map starts with fog enabled.

## Create your own
1. Create a pack or edit an installed pack as an update. Add an entry (including Visual asset for art not associated with rules).
2. Choose Artwork. Add a PNG/JPEG/WebP under 12 MB. Studio optimizes it locally into bounded raster data, retaining alpha where the output supports it.
3. Use the relevant slots: Illustration on any entry, Portrait and Token on NPC/creature/visual asset entries, token on other non-map entries, Background on maps. Choose matching map grid dimensions before installing; preview uses the background and existing room coordinates.
4. Review & publish. The first image or visual asset upgrades a schema 1 draft to schema 2 and sets the minimum application version to 0.6.2. Use Review to check the total size and metadata, then export/install. A schema 1 draft with no visual content remains schema 1.
5. Browse installed content. Select Save portrait/map token/background to library, or use Save all reusable artwork in Installed packs. This copies, not links, into the device's existing IndexedDB libraries. Duplicate asset digests are skipped; portrait imports use stable names/fingerprints. Use Browse portrait library in a character editor or the asset panel in Map Studio to place/assign assets. Existing copies stay after uninstall. Token entity assignment is manual via Map Studio.

## Schema and size budgets
The ZIP contents remain exactly manifest.json and content.json, with no additional paths or executable content. For schema 2 set schemaVersion to 2 and minAppVersion to at least 0.6.2. Entries optionally include an images object with embedded canonical base64 data URLs for PNG, JPEG or WebP. Example structure (replace the placeholder with a valid complete data URL):
```json
{"id":"sensor","kind":"equipment","name":"Sensor","public":true,"images":{"artwork":"data:image/webp;base64,..." }}
```
| Role | Encoded characters max | Longest dimension |
|---|---:|---:|
| artwork | 120,000 | 1024 px |
| portrait | 80,000 | 768 px |
| token | 32,000 | 256 px |
| background | 400,000 | 3200 px |

Schema 1 does not permit images or the asset kind. Runtime validates base64, MIME/header consistency, dimensions, static PNG/WebP restrictions and role compatibility, rejects unknown fields and keeps the existing ZIP checks. Browser-authored images are decoded and re-encoded. Header checks do not establish that every byte of an externally generated image is decodable; malformed raster payloads can still fail to render. External URLs and SVG are not supported in the pack format. Use the existing Map Studio importer for supported SVG/PDF workflows.

The 1.5 MB package and 3 MB local registry limits are intentionally unchanged; a browser may exhaust its storage quota sooner because drafts/other saved data also occupy storage. Use small images, split large collections into multiple packages, export finished drafts and remove unneeded copies. Bulk save may partially succeed in case of quota errors; the summary reports counts.

## Privacy and multiplayer
Only illustrations on public weapons, armor and equipment from active packs travel with the existing public catalog. The full pack, private NPC portraits, tokens and deck images are not sent by catalog synchronization. Map artwork uses existing recipient-specific fog redaction on sharing. Deliberately shared map tokens or player-selected character portraits follow native publication policies. Export distributes the **whole pack**, including private entries. Everyone in a multiplayer session should update to v0.6.2; schema 1 files remain compatible, but earlier app versions do not understand illustrated catalogs.

## Scope
No large binary bundle backend, shared asset marketplace, automatic entity-token linking, multi-resolution tile server, AI asset generator or shared remote asset library. Original demo assets illustrate the feature rather than provide a large new commercial art collection. No original or third-party game art was reproduced for this demo.
