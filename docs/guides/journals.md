# Campaigns and journals

[Back to documentation](../README.md)

## Warden campaign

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

## Current notebook workflow

Open Journal from the player or Warden sidebar. Select a note to read it; **Edit** opens the rich-text editor, **Done** returns to the reader. **+ Note** creates a blank document. Templates are optional. Switch to Markdown when editing raw syntax or advanced text formatting. Use **Properties** for sharing, folder, tags, colors, private appendix, exports and recovery.

Use **+** beside folders to specify paths such as Ship / Deck / Lab. Drag notes into folders or use Organize for bulk moving/archiving. Empty folder shortcuts and the last selection are stored locally. Move a note to Trash to restore or permanently delete it later. Session Timeline uses the existing Warden session data.

Type / or @ at a word boundary in the rich editor to insert blocks or reference existing records. References store IDs, not copied titles. Backlinks are in Properties. A map link opens the map without replacing camera preferences. In fullscreen maps click Journal, or double-click a linked marker to open the dark journal window. Create a new discovery from the map to retain the map reference.

Warden publication is explicitly opt-in. The private appendix is never projected, and unpublished reference IDs/labels are removed. A new note's internal folder is private by default; set a separate public folder name if needed. Legacy published folder labels retain their previous behavior. Update all clients together.

No data-clearing migration is required. Back up characters and campaigns before updating. See [QA-v0.5.7.md](../qa/QA-v0.5.7.md) for acceptance checks and current limitations.

## Personal notes and handouts

Players can browse private My notes, live Warden handouts and campaign references. Save a handout as an independent personal copy, or create a note from a template. Use Properties for appearance, tags and folder, and export your notebook separately from the character export. Notes stay local and private unless deliberately shared by the Warden.

## Publication safety

New Warden notes are private. Set Entire crew or Selected characters explicitly; review the handout before publishing. Private appendices and unauthorized record references are omitted from the player projection. Changing recipients requires confirming publication again. Revocation removes live handouts, not copies already made or information already read.

Full campaign backups include private notes. Keep them private. See [journal QA](../qa/QA-v0.5.7.md).
