# Mothership Assistant

A lightweight local-first virtual tabletop and character manager for **Mothership 1E** by Tuesday Knight Games.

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

1. Start a Warden session and open **Connections**. Confirm the session code is visible and a joining player appears with an `opened` status.
2. Add an NPC, choose **Transfer to contractor**, assign a connected character, and confirm the contractor appears on that player's sheet while the NPC disappears from the Warden list.
3. Open **Library**. Edit a weapon or contractor, export its table, import it again, then use the main-menu library backup to export/import all tables.
4. Import the bundled Companion-style JSON sample or a mobile-app character export. Export the imported character again and confirm the JSON retains the Companion field layout.
5. Open **Ships**, add crew, take Life Support offline, roll emergency oxygen, then advance 24 hours. Confirm Androids and cryosleep crew are excluded from oxygen consumption.
6. Apply damage to a player wearing armor. Check that Damage Reduction is applied first, AP blocks sub-threshold damage, and an AA hit destroys armor and bypasses AP.
7. Open any Portrait picker, import a folder containing several JPG/PNG/WebP portraits, search by filename, select one, reload the app and confirm the portrait remains available in the gallery.
8. Collapse and expand the player/Warden sidebar; confirm the selected navigation item, tooltips and badges remain usable in both states.
