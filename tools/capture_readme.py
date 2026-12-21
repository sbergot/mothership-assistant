"""Capture documentation screenshots of the built app in a fresh browser context."""
import json
import os
from pathlib import Path
import subprocess
import tempfile
import time
import urllib.request

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "screenshots"
PORT = int(os.environ.get("DOCS_SCREENSHOT_PORT", "4181"))
BASE = f"http://127.0.0.1:{PORT}"
GID = "12345678-1234-1234-1234-123456789abc"
CID = "demo-crew"
GAME = dict(title="Relay Nine", monsters=[], npcs=[], customEntries=[], messages=[], timers=[], ships=[])
CHAR = dict(id=CID, name="Alex Vale", characterClass="marine", pronouns="they/them",
            personalNotes="Investigate the abandoned relay.", thumbnailPath="", strength=40,
            speed=30, intellect=30, combat=40, sanity=20, fear=20, body=20, stress=2,
            minStress=2, maxWounds=2, wounds=0, maxHealth=15, health=15, bleeding=0,
            credits=100, trinket="", patch="", traumaResponse="", highScore=0, bonusStat="speed",
            skillInProgress=None, skillTrainingYearsRemaining=0, skillTrainingMonthsRemaining=0,
            skills=[], equipment=[], armor=[], weapons=[], items=[], conditions=[],
            creationComplete=True, woundEffects=[], contractors=[])


def main():
    if not (ROOT / "dist" / "index.html").is_file():
        raise SystemExit("Run npm run build first.")
    # Never attach to a user's running server by accident.
    import socket
    with socket.socket() as sock:
        try:
            sock.bind(("127.0.0.1", PORT))
        except OSError as error:
            raise SystemExit(f"Port {PORT} unavailable; set DOCS_SCREENSHOT_PORT.") from error
    with tempfile.TemporaryDirectory() as temp:
        staging = Path(temp)
        server = subprocess.Popen(
            ["node", "server/multiplayer.mjs"], cwd=ROOT,
            env={**os.environ, "PORT": str(PORT), "HOST": "127.0.0.1"},
        )
        try:
            for _ in range(50):
                if server.poll() is not None:
                    raise RuntimeError("Relay exited")
                try:
                    with urllib.request.urlopen(BASE, timeout=1):
                        break
                except OSError:
                    time.sleep(.2)
            else:
                raise RuntimeError("Relay failed to start")
            with sync_playwright() as pw:
                browser = pw.chromium.launch(
                    executable_path=os.environ.get("CHROMIUM_PATH") or None, headless=True)
                context = browser.new_context(viewport={"width": 1440, "height": 920}, device_scale_factor=1)
                page = context.new_page()
                page.set_default_timeout(12000)
                errors = []
                page.on("pageerror", lambda e: errors.append(str(e)))
                page.goto(BASE)
                demo = ROOT / "examples" / "demo.salvage"
                pack = {"manifest": json.loads((demo / "manifest.json").read_text()),
                        "entries": json.loads((demo / "content.json").read_text())}
                page.evaluate("""data => Object.entries(data).forEach(([key,value]) =>
                    localStorage.setItem(key, JSON.stringify(value)))""", {
                    "games": {GID: {"id": GID, "value": GAME}},
                    "characters": {CID: {"id": CID, "value": CHAR}},
                    "mothership-content-registry-v1": [pack]})
                shots = []
                def capture(name, label):
                    page.evaluate("document.fonts.ready")
                    page.wait_for_timeout(350)
                    if errors or "The current screen could not be displayed" in page.locator("body").inner_text():
                        raise RuntimeError(f"App error before {name}: {errors}")
                    page.screenshot(path=str(staging / (name + ".png")), animations="disabled")
                    shots.append((name, label))
                warden = BASE + "/warden/" + GID
                page.reload()
                page.get_by_text("Campaigns & sessions", exact=True).wait_for()
                capture("01-home", "Home and saved games")
                page.goto(BASE + "/player/" + CID + "/character")
                
                page.locator(".sheet-identity-fields input").first.wait_for(state="visible")
                assert page.locator(".sheet-identity-fields input").first.input_value() == "Alex Vale"
                
                capture("02-character", "Player character sheet")
                page.goto(warden + "/command")
                page.get_by_text("Relay Nine", exact=True).first.wait_for()
                capture("03-warden", "Warden command center")
                page.goto(warden + "/journal")
                page.get_by_role("button", name="New note", exact=True).first.click()
                page.get_by_label("Entry title").fill("Relay Nine — investigation")
                page.get_by_label("Entry content").fill("Check the emergency beacon.\nLocate the missing crew.\nRecord unusual signals.")
                page.get_by_role("button", name="Done", exact=True).click()
                page.get_by_role("heading", name="Relay Nine — investigation").wait_for()
                capture("04-journal", "Warden journal")
                page.goto(warden + "/map-studio")
                page.get_by_label("New map name").fill("Relay Nine deck")
                page.get_by_label("New map size").select_option("24x16")
                page.get_by_role("button", name="Create map", exact=True).click()
                page.get_by_role("button", name="Immersive", exact=True).click()
                page.locator(".immersive-controls").wait_for()
                page.get_by_role("button", name="Smart room", exact=True).click()
                overlay = page.locator(".immersive-controls")
                if page.locator(".studio-inspector").is_visible():
                    overlay.get_by_role("button", name="Inspector", exact=True).click()
                bounds = page.locator(".map-stage").bounding_box()
                page.mouse.move(bounds["x"] + bounds["width"] * .24, bounds["y"] + bounds["height"] * .22)
                page.mouse.down()
                page.mouse.move(bounds["x"] + bounds["width"] * .68, bounds["y"] + bounds["height"] * .69, steps=8)
                page.mouse.up()
                page.get_by_role("button", name="Select", exact=True).click()
                capture("05-map-studio", "Immersive Map Studio")
                page.goto(warden + "/library")
                page.get_by_role("button", name="Browse", exact=True).click()
                page.get_by_label("Search content", exact=True).fill("Hull Strain Patch")
                page.get_by_role("button", name="Hull Strain Patch", exact=False).first.click()
                capture("06-library", "Content library and entry details")
                page.get_by_role("button", name="+ Create pack", exact=True).click()
                page.get_by_role("button", name="+ Add", exact=True).click()
                page.get_by_label("Name", exact=False).first.fill("Survey cutter")
                page.get_by_role("button", name="Game mechanics", exact=True).click()
                capture("07-studio", "Visual Content Studio")
                context.close()
                browser.close()

            # Publish only a complete successful capture set.
            OUT.mkdir(parents=True, exist_ok=True)
            gallery = ["# v0.6.1 application screenshots", "", "Captured using fictional sample data.", ""]
            for name, label in shots:
                file = name + ".png"
                (OUT / file).write_bytes((staging / file).read_bytes())
                gallery.extend([f"## {label}", "", f"![{label}]({file})", ""])
            (OUT / "gallery.md").write_text("\n".join(gallery), encoding="utf-8")
        finally:
            server.terminate()
            try:
                server.wait(timeout=5)
            except subprocess.TimeoutExpired:
                server.kill()
                server.wait()


if __name__ == "__main__":
    main()
