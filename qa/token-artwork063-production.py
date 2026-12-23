"""Production smoke: direct token art in viewer, Studio, immersive, library reuse.
Build first. Use CHROMIUM_PATH if Playwright's managed Chromium is unavailable.
"""
import os, subprocess, time, urllib.request, signal, json, base64
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
base="http://127.0.0.1:4193"
gid="12345678-1234-1234-1234-123456789abc"
server=subprocess.Popen(["node","server/multiplayer.mjs"],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,start_new_session=True,env={**os.environ,"PORT":"4193","HOST":"127.0.0.1"})
try:
 for _ in range(60):
  try:urllib.request.urlopen(base,timeout=1);break
  except Exception:time.sleep(.2)
 else:raise RuntimeError("Server failed to start")
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or None,args=["--no-sandbox"],headless=True)
  p=browser.new_page(viewport={"width":1440,"height":920});p.set_default_timeout(12000);errors=[];p.on("pageerror",lambda e:errors.append(str(e)))
  p.goto(base)
  p.evaluate("(games)=>localStorage.setItem('games',JSON.stringify(games))",{gid:{"id":gid,"value":{"title":"Token QA","monsters":[],"npcs":[],"customEntries":[],"messages":[],"timers":[],"ships":[]}}})
  p.goto(base+"/warden/"+gid+"/maps")
  p.get_by_label("New map name").fill("QA deck")
  p.get_by_role("button",name="Create map",exact=True).click()
  p.get_by_role("button",name="Add token",exact=True).click()
  stage=p.locator(".map-stage");stage.scroll_into_view_if_needed();r=stage.bounding_box()
  p.mouse.click(r["x"]+r["width"]*.4,r["y"]+r["height"]*.4)
  token=p.locator("[data-marker-id]").first;token.wait_for()
  def saved():return p.evaluate("(id)=>JSON.parse(localStorage.games)[id].value.campaign.maps[0].markers[0]",gid)
  initial=saved()
  p.locator(".map-token-hud").get_by_role("button",name="Add image",exact=True).click()
  d=p.get_by_role("dialog",name="Token artwork");d.wait_for()
  raw=json.loads((ROOT/"examples/demo.illustrated/content.json").read_text())[1]["images"]["token"]
  d.get_by_label("Upload token artwork").set_input_files({"name":"relay-token.webp","mimeType":"image/webp","buffer":base64.b64decode(raw.split(",")[1])})
  d.get_by_alt_text("Selected token artwork").wait_for()
  d.get_by_role("button",name="Apply artwork").click();d.wait_for(state="hidden")
  first=saved()
  assert first["style"]["image"].startswith("data:image/") and first["style"]["assetId"]
  assert first["id"]==initial["id"] and first["x"]==initial["x"] and first["shared"]==initial["shared"]
  assert token.locator("img").evaluate("(e)=>e.complete && e.naturalWidth>0")
  p.goto(base+"/warden/"+gid+"/map-studio")
  token=p.locator("[data-marker-id]").first;token.wait_for();token.click()
  p.locator(".map-token-hud").get_by_role("button",name="Change image",exact=True).click()
  d.wait_for();d.get_by_role("button",name="Remove artwork").click()
  d.get_by_role("button",name="Cancel",exact=True).click();assert saved()["style"]["image"]==first["style"]["image"]
  p.locator(".map-token-hud").get_by_role("button",name="Change image",exact=True).click();d.wait_for()
  d.get_by_role("button",name="Remove artwork").click();d.get_by_role("button",name="Apply artwork").click();d.wait_for(state="hidden")
  assert not saved()["style"]["image"]
  p.get_by_role("button",name="Immersive",exact=True).click()
  token.click();p.locator(".map-token-hud").get_by_role("button",name="Add image",exact=True).click();d.wait_for()
  assert d.locator(".ta-tile").count()>=1
  d.get_by_label("Search artwork").fill("relay-token")
  d.locator(".ta-tile").first.click()
  d.get_by_role("button",name="Apply artwork").click();d.wait_for(state="hidden")
  assert saved()["style"]["image"]==first["style"]["image"]
  p.get_by_role("button",name="Undo",exact=True).first.click();assert not saved()["style"]["image"]
  p.get_by_role("button",name="Redo",exact=True).first.click();assert saved()["style"]["image"]==first["style"]["image"]
  p.get_by_role("button",name="Exit full screen",exact=True).click()
  p.reload();assert saved()["style"]["image"]==first["style"]["image"]
  assert not errors,errors
  browser.close()
  print("PASS Warden artwork upload, Studio cancel/clear, fullscreen library reuse, undo/redo, reload")
finally:
 try:os.killpg(server.pid,signal.SIGTERM)
 except ProcessLookupError:pass
