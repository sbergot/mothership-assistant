# Application screenshots

[Back to documentation](../README.md)

Actual application screenshots should represent the current v0.6.1 build, not a mockup or an older release. A working Chromium browser was unavailable when this documentation was reorganized; no unverified screenshots are included.

## Generate the gallery

From the repository root, on a machine with a working browser:

```bash
npm ci
npm run build
python -m pip install playwright
python -m playwright install chromium
python tools/capture_readme.py
```

The Python script starts an isolated relay on localhost:4181 and uses fictional sample characters and campaign data in a new browser context. It does not read your ordinary browser profile or its saved games. It captures the home screen, player sheet, Warden command center, journal, immersive map workspace, library and Studio. A running production build is required; the script stops its own relay on exit.

Set `CHROMIUM_PATH` to an existing Chromium executable if needed. If port 4181 is unavailable, stop the other process or set `DOCS_SCREENSHOT_PORT` to a free port.

After generation, review the PNG files under this directory for clipping, private data and visual quality before committing. The script writes `gallery.md` only if all captures succeed. Link reviewed screenshots from the main README as desired.

For publication, use only screenshots and fonts you have the right to redistribute.
