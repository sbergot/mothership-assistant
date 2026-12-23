"""Production smoke for v0.6.4. Build first, then run with Playwright Chromium."""
import base64, json, os, subprocess, time, urllib.request, signal
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
BASE="http://127.0.0.1:4194"
GID="12345678-1234-1234-1234-123456789abc"
server=subprocess.Popen(["node","server/multiplayer.mjs"],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,start_new_session=True,env={**os.environ,"PORT":"4194","HOST":"127.0.0.1"})
try:
 for _ in range(60):
  try: urllib.request.urlopen(BASE,timeout=1); break
  except Exception: time.sleep(.2)
 else: raise RuntimeError("Server unavailable")
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or None,args=["--no-sandbox"])
  p=browser.new_page(viewport={"width":1600,"height":900}); p.set_default_timeout(12000)
  errors=[]; p.on("pageerror",lambda e:errors.append(str(e)))
  p.goto(BASE);p.evaluate("(games)=>localStorage.setItem('games',JSON.stringify(games))",{GID:{"id":GID,"value":{"title":"Workspace QA","monsters":[],"npcs":[],"customEntries":[],"messages":[],"timers":[],"ships":[]}}})
  p.goto(BASE+"/warden/"+GID+"/map-studio")
  p.get_by_label("New map name").fill("Prop QA");p.get_by_role("button",name="Create map",exact=True).click()
  p.get_by_role("button",name="Wide inspector",exact=True).click()
  assert p.locator(".map-inspector-wide").count()==1
  p.get_by_role("button",name="Hide inspector",exact=True).click()
  assert not p.locator(".studio-inspector").is_visible()
  p.get_by_role("button",name="Show inspector",exact=True).click()
  p.get_by_role("button",name="Assets",exact=True).click()
  raw=json.loads((ROOT/"examples/demo.illustrated/content.json").read_text())[1]["images"]["token"]
  p.get_by_label("Import map and token files").set_input_files({"name":"terminal.webp","mimeType":"image/webp","buffer":base64.b64decode(raw.split(",")[1])})
  p.locator(".studio-asset-grid button").first.click()
  p.get_by_role("button",name="Adjust image",exact=True).click()
  d=p.get_by_role("dialog",name="Adjust image");d.get_by_role("button",name="Square crop").click()
  d.get_by_role("button",name="Rotate right").click()
  d.get_by_role("button",name="Use adjusted image").click();d.wait_for(state="hidden")
  p.get_by_role("button",name="Place prop",exact=True).click()
  stage=p.locator(".map-stage");stage.scroll_into_view_if_needed();r=stage.bounding_box()
  p.mouse.click(r["x"]+r["width"]*.5,r["y"]+r["height"]*.5)
  def saved():return p.evaluate("(id)=>JSON.parse(localStorage.games)[id].value.campaign.maps[0]",GID)
  prop=saved()["elements"][0]; assert prop["image"].startswith("data:image/") and prop["layer"]=="objects" and not prop["shared"]
  assert not saved()["markers"]
  p.get_by_role("button",name="Undo",exact=True).first.click();assert not saved()["elements"]
  p.get_by_role("button",name="Redo",exact=True).first.click();assert saved()["elements"][0]["image"]==prop["image"]
  p.reload();assert saved()["elements"][0]["image"]==prop["image"]
  assert not errors,errors
  browser.close()
  print("PASS inspector controls, image adjustment, prop placement, undo/redo, reload")
finally:
 try:os.killpg(server.pid,signal.SIGTERM)
 except ProcessLookupError:pass
