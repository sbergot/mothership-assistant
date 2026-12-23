# Content Studio & Library

For v0.6.2 artwork editing and import, see [Illustrated content](illustrated-content.md).

[Back to documentation](../README.md)

## Workflow
1. Warden → Library, or Home → Open content library. The home launcher opens a wide workspace instead of squeezing the editor into the backup card.
2. Browse filters by category, package, active campaign or local/core source. Use text search and sorting. Select an entry to see its stats, description, visibility, map layout or table outcomes. Pack entries can be copied into the current draft; copies get a unique identity and default private.
3. Create pack starts a separate draft, leaving previous drafts intact. Choose a draft from the selector. Add entries by type, without first filling the manifest. The entry list is grouped by type and searchable; edit Details, Game mechanics or Advanced. The live preview reflects the draft. Duplicate entries start private; removed entries can be restored using Undo removal while the draft is open.
4. Configure package identity, author, license, version, minimum compatibility and exact dependencies in Package settings. IDs are automatically generated on creation but editable under advanced settings. Do not change existing IDs for updates.
5. Review validates the package and individual entries. Export the complete package, or open installation review. Installation review lists the contents, visibility count, requirements and update differences. It refuses to install invalid, duplicate-version or dependency-incompatible packs.
6. Installed packs is a master/detail manager. Select the pack, then browse, export, edit as an update, activate or deactivate it. Activation can include required dependencies with confirmation. Deactivation can include active dependents with confirmation. Uninstall remains dependency-protected.
7. Connected players see only the existing public gear projection; their acquisition dialogs now support source filters and search (including package ID, description and weapon type). Warden Tables provides a searchable selector and private roll result for pack tables/actions.
8. The Core & local editor is available as a dedicated Warden library tab. Existing table import/export and contractor editor remain; local weapon damage components now have visual controls plus optional advanced JSON.

## Storage and compatibility
Schema 1 .moshpack files remain compatible. The existing registry, campaign and character keys are unchanged. Studio drafts are stored in mothership-content-studio-drafts-v2; the former single draft is read as a migration fallback and left untouched. Entries persist as they are edited even if incomplete. Validation is required only before packaging or installation. In-browser quota errors are surfaced in the Studio toolbar. Export a completed package to make an independent backup; invalid drafts do not have a portable backup format in this release.

The old app's 1.5 MB archive/expanded package budget and 3 MB registry budget remain. Drafts are also subject to browser storage quota. Multi-tab concurrent editing of the same draft is not a collaborative editing system. No server API or player privacy policy was changed.

## Design research
- Nielsen Norman Group, Progressive Disclosure: https://www.nngroup.com/articles/progressive-disclosure/
- Nielsen Norman Group, 4 Principles to Reduce Cognitive Load in Forms: https://www.nngroup.com/articles/4-principles-reduce-cognitive-load/
- Foundry VTT, Compendium Packs: https://foundryvtt.com/article/compendium/

The update applies these general patterns: grouped type-specific forms, editor/preview separation, contextual actions, reusable document libraries and a separate review phase. It does not duplicate another application's proprietary visual design. The existing Companion paper/charcoal/brass palette and Futura typography remain.

## Remaining scope
In v0.6.1 no new executable SDK, marketplace, binary pack assets, weighted tables or full visual map/adventure authoring were added; map content still uses schema-1 rectangle layouts, now with live grid preview and selectable room editing. No automatic version rollback. Native browser visual regression remains outstanding; see [QA-v0.6.1](../qa/QA-v0.6.1.md).
