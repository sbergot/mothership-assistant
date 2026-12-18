# Changelog

## 0.2.1 — Stability and recovery

- Hardened character and Warden repositories against malformed persisted records and stale update IDs.
- Added safe local repository reload behavior when browser storage is malformed or unavailable.
- Added a global React error boundary with a safe return-to-menu recovery action; diagnostics remain local and are only shown in development.
- Improved unknown-route messaging so invalid URLs are distinct from missing saved workspaces.
- Added repository regression tests for normalization, immutable updates, stale IDs, deletion and ID generation.
- Added reduced-motion support and clearer recovery-screen styling.

## 0.2.0 — Companion interface and dedicated workspace routing

- Dedicated browser routes for main menu, character creation, player workspaces and Warden tools.
- Companion-inspired responsive character and Warden interfaces.
