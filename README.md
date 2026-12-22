<div align="center">

<img src="public/favicon.png" alt="Mothership Assistant mark" width="72">

# Mothership Assistant

**A local-first virtual tabletop, character manager and campaign workspace for Mothership 1E.**

[![Version](https://img.shields.io/badge/version-0.6.4-9c793a)](docs/CHANGELOG.md)
[![License](https://img.shields.io/badge/license-MIT-292d30)](LICENSE)
[![Stack](https://img.shields.io/badge/React-TypeScript-292d30)](#development)

[Quick start](#quick-start) · [Features](#features) · [How to play](#how-to-play) · [Community content](#community-content) · [Documentation](#documentation)

An independent, unofficial community project based on the original [Mothership Assistant by Sébastien Bergot](https://github.com/sbergot/mothership-assistant). Not the official Mothership Companion app.

</div>

---

## Overview

Run a science-fiction horror campaign from one browser-based workspace. Players manage crew, equipment, rolls, maps and personal notes; the Warden manages the campaign, its mysteries, encounters, exploration and handouts. Create and share custom content without writing executable plugins.

![An illustrated overview of the player, Warden and content creator workflows](docs/images/workflows.png)

*Workflow overview — documentation illustration, not an application screenshot.*

View the [screenshot gallery and capture instructions](docs/screenshots/README.md).

## Features

| For players | For Wardens |
| --- | --- |
| Guided character creation, JSON import/export and searchable portrait library | Campaign command center, missions, objectives, world records and session recaps |
| Compact character sheet, stats, saves, skills, health, wounds and stress | NPCs, creatures, encounters, contractors, tables and timers |
| Contextual dice dialogs, equipment, armor, weapons and crew management | Ship registry, crew manifest, system status, cargo and oxygen tracking |
| Private hierarchical journal, templates, search and backlinks | Journal publishing to the whole crew or selected characters, with private appendix |
| Shared tactical maps, authorized token movement and session messages | Map Studio, asset imports, exploration, per-player fog and lighting |

### Interactive maps and Map Studio

- Fullscreen and immersive map canvas with movable, resizable, dockable dark panels, minimap, chat and dice.
- Cursor-centered wheel zoom, mouse panning, grid snapping, calibration and measuring tools.
- Square, hex and gridless layouts; import map images, PDF pages and supported asset folders/ZIPs.
- Layered drawing, walls, doors, smart rectangular rooms, reusable modules, stamps, vertex editing and undo/redo.
- Grid-cell token footprints, entity links, movement waypoints, health/status HUD and journal links.
- Warden-controlled visibility, explored areas, lighting, flashlights and recipient-specific map projections.

[Map and exploration guide](docs/guides/maps.md)

### Journals and campaign knowledge

Organize notes in notebooks and nested folders, use rich-text or Markdown, link campaign records, search and follow backlinks. Color, icons, tags, favorites, templates and archive/trash keep information manageable. Wardens explicitly publish handouts and players can save independent personal copies.

[Journal and campaign guide](docs/guides/journals.md)

### Library and Content Studio

Browse core, local and installed community content; create custom gear, creatures, NPCs, tables, dice actions, simple deck layouts and adventures. Studio provides type-specific forms, drafts, previews, validation and package review. Community content can be activated per campaign while private definitions remain with the Warden.

[Content Studio guide](docs/guides/content-studio.md) · [Pack format and developer guide](docs/guides/content-packs.md)

## Quick start

### Requirements

- Node.js (a maintained LTS release; use Node 22 or compatible) and npm.
- A modern browser with JavaScript and browser storage enabled.
- This repository's source and lockfile. No account or API key is required for solo play or LAN hosting.

Open a terminal in the extracted project directory, where `package.json` is located.

### Host a game locally — recommended for multiplayer

```bash
npm ci
npm run build
npm run multiplayer
```

Open [http://localhost:4173](http://localhost:4173) on the Warden's computer. Keep both the terminal and Warden campaign open.

Other crew members on the same network open the **Warden's LAN address** printed in the terminal (or the invitation generated in **Warden → Connections**), not their own `localhost`. This built-in relay works without external signaling after dependencies are installed and the app is built.

> Use a trusted LAN or private VPN. The relay is not end-to-end encrypted and is not intended for direct public internet exposure. All players should use the same release and transport.

### Solo play or development

```bash
npm ci
npm run dev
```

Open the URL Vite prints (normally `http://localhost:5173`). Solo play needs no network session. Dev and preview use the existing PeerJS multiplayer mode, not the LAN relay.

### Preview a production build

```bash
npm run build
npm run preview
```

Open the printed preview URL. To use the built-in multiplayer relay instead, run `npm run multiplayer`.

## How to play

**Player**

1. From Home, create a character or import a compatible character JSON.
2. Open the sheet. Use Character, Gear and Crew to manage your character, and select a stat, save or weapon to open its roll dialog.
3. For multiplayer, follow the Warden's invitation or enter the session code; check Online for your connection state.
4. Open Maps for published maps, Journal for personal notes and Warden handouts, and the message panel for session chat and roll history.

**Warden**

1. Create a game from Home, then open its Warden command center.
2. Open Connections, verify the host is ready, and share the invitation. Confirm each character is connected; lock the session once the crew is assembled.
3. Prepare the briefing, missions, NPCs, creatures, maps and private notes. Publish only what the crew should discover.
4. Run encounters, roll tables, track ships and reveal the map as exploration progresses.
5. Export campaign backups regularly.

**Map controls**

| Input | Action |
| --- | --- |
| Wheel | Zoom at the mouse cursor |
| Middle/right drag or Space + drag | Pan |
| F / Home | Fit map |
| V / H / M | Select / Pan / Measure |
| Ctrl/Cmd+K (Studio) | Map command palette |
| Ctrl/Cmd+Z / Shift+Ctrl/Cmd+Z (Studio) | Undo / redo |
| U (immersive) | Clean view |

[Full map guide](docs/guides/maps.md) · [Connection troubleshooting and hosting](docs/guides/multiplayer.md)

## Community content

**Map workspace and image editor (v0.6.4):** choose Wide inspector or Hide inspector, and use the marker's Identity, Appearance, Status and Notes tabs. In Map Studio → Assets, import a picture of furniture or equipment, select it and choose **Place prop** (or drag an Objects/Environments asset onto the map). Select Adjust image in the asset library or token artwork dialog to crop, rotate, flip, resize and adjust color. See the [workspace guide](docs/guides/workspace064.md).

**Direct token artwork (v0.6.3):** select a token, pin or object marker in Warden Maps or Map Studio, then choose Add image / Change image from its HUD or inspector (right-click also works). Browse existing map assets or portraits, upload/drop/paste an image, preview and apply without moving the marker. [Token artwork guide](docs/guides/token-artwork.md).

**Illustrated packs (v0.6.2):** embed illustrations, NPC portraits, transparent tokens and map backgrounds in a portable .moshpack. Use the Artwork tab in Content Studio, browse with image thumbnails or gallery view, and save reusable visuals to your local libraries. Import [Relay 17: Field Dossier](examples/demo.illustrated-1.0.0.moshpack) to try the workflow. See the [illustrated content guide](docs/guides/illustrated-content.md).

A `.moshpack` is a validated, data-only archive, not executable code. The built-in visual Studio lets creators build packs without manually editing JSON.

1. Open **Library → Create pack**.
2. Add entries by type, edit the details and mechanics, and preview the result.
3. Set the package name, author, license, version and dependencies.
4. Review validation, then export or install.
5. In **Installed packs**, activate the pack for a campaign. Public gear can be acquired by connected players through their normal inventory dialogs.

Try the two original demo packs: [Salvage Bay Supply](examples/demo.salvage-1.0.0.moshpack) and [Echo](examples/demo.echo-1.0.0.moshpack). Install Salvage first; Echo depends on it. Their source is in [examples/](examples/).

Authors can also use the [manifest schema](schemas/manifest.schema.json), [content schema](schemas/content.schema.json) and CLI:

```bash
node tools/moshpack.mjs validate examples/demo.salvage-1.0.0.moshpack
```

No remote marketplace, arbitrary scripts or binary pack assets are supported in the current package format.

### Portraits

From a character, NPC or contractor editor choose **Browse portrait library → Import portrait folder**. Import supported images once, then search and select from the gallery. The collection is kept in local IndexedDB; assigned portraits travel with character records. For third-party art, check the creator’s license before sharing it.

## Data, privacy and backups

- Character, campaign, journal and library data is stored in your browser. The relay does not provide permanent cloud saves.
- Browser storage is tied to the exact origin (scheme, hostname and port) and profile. Export backups before changing them, upgrading or clearing storage.
- Character exports, personal journal exports, library backups and full Warden campaign backups serve different purposes. Keep separate copies; do not share private Warden backups with players.
- Published map views omit unrevealed data and mask private background pixels before transmission. Journal appendices and non-public pack content are not included in player projections. Information already revealed cannot be recalled.
- The system is designed for trusted tabletop groups, not hardened anonymous public hosting.

## Documentation

| Guide | Purpose |
| --- | --- |
| [Documentation index](docs/README.md) | All guides, release notes and test reports |
| [Multiplayer & hosting](docs/guides/multiplayer.md) | LAN setup, PeerJS, troubleshooting and deployment |
| [Maps & exploration](docs/guides/maps.md) | Map Studio, calibration, immersive controls and fog |
| [Journals & campaigns](docs/guides/journals.md) | Player notes, campaign workflow and Warden sharing |
| [Content Studio](docs/guides/content-studio.md) | Visual authoring and managing packs |
| [Content pack specification](docs/guides/content-packs.md) | Format, schemas, CLI, constraints |
| [Screenshots](docs/screenshots/README.md) | Gallery and reproducible screenshot capture |
| [Changelog](docs/CHANGELOG.md) · [QA archive](docs/qa/README.md) | Release history and verification scope |

## Development

```bash
npm ci
npm run dev
npm test -- --run
npm run test:content
npm run test:multiplayer
npm run build
```

The app uses React, TypeScript and Vite. Built-in Node relay code is in `server/`; automated tests are in `qa/` and colocated source tests. See [v0.6.4 QA](docs/qa/QA-v0.6.4.md) for verified results and browser-test limitations.

```text
src/          Application, UI, rules and multiplayer client
server/       Local multiplayer relay
public/       Static runtime assets
schemas/      Public content pack schemas
examples/     Original demonstration packs
tools/        Creator and documentation utilities
qa/           Automated tests and browser smoke scripts
docs/         User guides, release history, QA reports and visuals
```

For bug reports or contributions, use the Issues or Pull requests tab of the repository hosting this fork. Include your app version, browser, transport, reproduction steps and expected behavior; remove any private game data or session codes.

## References and credits

- [Original upstream GitHub repository](https://github.com/sbergot/mothership-assistant) — Sébastien Bergot and contributors; upstream is separate from this expanded fork.
- [Mothership RPG](https://www.tuesdayknightgames.com/pages/mothership-rpg) — Tuesday Knight Games.
- [Official Mothership Companion](https://www.tuesdayknightgames.com/pages/mothership-companion-app) — design and usability reference, not this application.
- [Player's Survival Guide](https://www.tuesdayknightgames.com/products/mothership-players-survival-guide) and Warden's Operations Manual — tabletop rules references.
- [Content Studio design references](docs/guides/content-studio.md#design-research) — progressive disclosure, cognitive load and catalog organization.

Source code is provided under the [MIT license](LICENSE). Mothership, its trademarks, books and official artwork belong to their respective rights holders. This project is not affiliated with or endorsed by Tuesday Knight Games. Font and third-party asset licenses are separate from MIT. The supplied source archive includes the user-provided Argon PERSONAL and Futura LT Pro typefaces under `public/fonts/` (ignored by Git); verify your license before publishing or redistributing those binaries. Use only portrait, map and community assets you have rights to use.

