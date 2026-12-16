# Changelog

## 0.2.0 — Companion milestone

- Retain the Companion-inspired character sheet, Warden tools, local content and portrait libraries, ship management, and contextual action modals from the preceding development build.
- Introduce dedicated browser routes for character creation, all five player views, and all seven Warden views.
- Add Main menu navigation to expanded and collapsed session sidebars.
- Keep saved character/game records and player join codes addressable after refreshing or navigating back/forward.
- Preserve confirmed character creation steps in a local draft; revisit earlier steps without stacking class bonuses.
- Keep the desktop character overview and provide dedicated Gear and Crew workspaces.
- Add an unavailable-workspace recovery view for invalid or missing local save IDs.
- Clean up the player's PeerJS connection on workspace exit and initiate the join only when the peer is ready.
- Add route unit tests and static-host SPA fallback configuration.

Validation: isolated route TypeScript compilation and 25 direct assertions passed; 144 TS/TSX syntax checks and CSS parsing passed. Full dependency installation, production build, Vitest suite and multiplayer/browser integration remain pending (v0.2.1 stabilization).
