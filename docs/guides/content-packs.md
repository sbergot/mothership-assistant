# Mothership Assistant content packs — format 1

[Back to documentation](../README.md) · [Current visual Studio guide](content-studio.md)

## Use the library
- Warden: open **Library** in your campaign. Browse core, local, and installed community gear; change the source filter, category, or search text. The existing detailed core/local editor (including contractors) remains available under **Manage core & local catalog**.
- From the main menu, choose **Open content library**. Core/local library backups continue to work separately.
- Import a local .moshpack from a trusted creator; review name, license, dependencies and the number of gear entries designated public. Install. Packs are local to this browser, not automatically installed in all browsers.
- In Installed packs, activate each required dependency first, then the pack for the current campaign. Activation does not publish adventure content. To use demo content, install demo.salvage first, then demo.echo; activate both.
- Browse entries: armor, equipment and weapons become selectable in native purchase/acquisition screens. Offline characters see locally installed gear. In a connected session the Warden supplies only the active pack's gear explicitly marked public. Existing core and local catalogs remain intact.
- NPC, creature, map and adventure entries have an Add to campaign button. It makes a new editable copy (NPC/monster, deck map, or mission). All begin private. Edit a copied map in Map Studio and explicitly share suitable map elements before publishing. Roll tables/actions are available in Library and Warden Tables; rolls are private and logged as Warden-only messages.
- Use Content Studio to create a package and edit entries. Drafts autosave locally as you edit in v0.6.1. Use Review & publish to validate before exporting or installing; export a completed pack as an independent backup. Edit copy of an installed package, bump its version, review and install. Use Export to share with others. Package IDs and entry IDs must remain stable if the content is an update.
- Deactivate a pack in any campaign to remove its future catalog availability. Uninstall removes its library definitions, not previously acquired inventory or campaign records. It refuses to remove installed dependencies. A campaign elsewhere may retain a missing-pack reference: reinstall the pack or remove the reference in that campaign's library.

## Container format

A .moshpack is a standard ZIP archive containing exactly two UTF-8 files at the root:
- manifest.json: object; see [manifest schema](../../schemas/manifest.schema.json).
- content.json: array of data entries; see [content schema](../../schemas/content.schema.json).

Use ordinary ZIP STORE/DEFLATE, no encryption, additional files, comments, data descriptors, ZIP64 or paths. Max 1,500,000 bytes for the archive and total expanded source; canonical parsed JSON is subject to the same limit. The registry has a 3,000,000-byte application limit and is also subject to browser storage quota. Up to 10,000 entries per pack is a structural ceiling, not a promise that 10,000 full records fit those byte limits. Imported text is rendered as text, not executable code. No JavaScript, HTML execution, arbitrary URLs or separate binary ZIP members are supported. Schema 2 permits bounded embedded raster artwork (see [illustrated content](illustrated-content.md)). Unknown fields are rejected. Schemas describe structure; runtime additionally validates byte budgets, duplicates, dependencies, supported app version, room boundaries and archive integrity.

Manifest example:

    {"schemaVersion":1,"id":"myname.salvage","name":"Salvage supplies","version":"1.0.0","author":"My Name","license":"CC0-1.0","minAppVersion":"0.6.0","dependencies":[]}

Content example:

    [
      {"id":"repair-film","kind":"equipment","name":"Repair Film","description":"A diagnostic patch.","cost":25,"public":true,"tags":["repair"]},
      {"id":"finds","kind":"table","name":"Locker finds","options":["A spare cable","A jammed latch","An empty canister"]}
    ]

Required entry properties: id, kind, name. Other fields use safe defaults. All identifiers are lowercase alphanumeric, dots and hyphens; package IDs must contain a dot. packId:entryId is the stable catalog key. Versions are numeric major.minor.patch; minimum app version is enforced; exact dependencies use {"id":"myname.other","version":"1.0.0"}. One version is installed per ID; updates must be strictly newer and rejected if installed dependents require the old version. Cycles, missing dependencies and duplicate IDs are rejected. Activation references are pack IDs, so future acquisitions use installed updates; owned items retain copied data and provenance. No downgrade/version pin UI yet.

## Entry types and gameplay
| Kind | Fields | Integration |
|---|---|---|
| weapon | cost, category, range, damageDice, damageType, damageMode, critical, antiArmor, magazine | Native weapons and damage roll pipeline; magazine 0 means no ammunition counter |
| equipment | cost, description | Native inventory |
| armor | cost, ap | Native armor inventory/health protection |
| npc | combat, instinct, wounds | Warden NPC record |
| creature | combat, instinct, wounds, health, damage fields | Warden monster with one editable attack |
| table | options | Equal-probability random result, 1–100 text options |
| action | dice | Bounded d2–d100 textual result; no stat mutation or arbitrary code |
| map | cols, rows, rooms | Grid (2–96 cells per axis), private rectangular rooms and annotation labels; room coordinates and dimensions are integer cells |
| adventure | description | Private editable mission briefing |
| asset (schema 2) | images | Reusable standalone visual asset |

public: true opts only weapons/equipment/armor into the multiplayer acquisition catalog when the pack is active. It does not publish NPCs, adventure text, rooms, tables, or action descriptions. Only public gear fields, its optional illustration and its stable key/version are projected. Other artwork roles are never projected by the catalog. Client-side catalog is memory-only and cleared on reset/reconnect; player cannot send pack installations to Warden. The existing session is intended for trusted participants, not an authenticated public marketplace. Existing character editing and publication policies remain unchanged.

## Creator CLI
Requires Node and the installed development dependencies. From project root:

    node tools/moshpack.mjs validate examples/demo.salvage-1.0.0.moshpack
    node tools/moshpack.mjs inspect examples/demo.echo-1.0.0.moshpack
    node tools/moshpack.mjs build examples/demo.salvage my-new-pack.moshpack

The build command refuses to overwrite an existing output. Validation uses the same runtime parser as the application. Individual validation does not resolve installed dependencies; the installer does.

## Distribution
Original examples in examples/ are CC0-1.0 example content. Keep creator attribution and accurate licensing metadata for your own packs. Do not redistribute proprietary books, artwork, fonts or third-party content without permission. The examples are unofficial and fictional.

## Roadmap / boundaries
Hosted community marketplace, remote URL installs, digital signatures, separate binary asset members, full adventure dependencies (multiple linked scenes/handouts), native pack contractor definitions, advanced automation scripts, weighted tables and a full developer SDK remain outside this release. Existing standalone map/token importer and full Map Studio remain available.
