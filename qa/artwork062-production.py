"""Production browser regression for illustrated Content Studio and portable assets."""
import os, subprocess, time, urllib.request, signal, json, base64
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
base="http://127.0.0.1:4192"
gid="12345678-1234-1234-1234-123456789abc"
server=subprocess.Popen(["node","server/multiplayer.mjs"],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,start_new_session=True,env={**os.environ,"PORT":"4192","HOST":"127.0.0.1"})
try:
 for _ in range(60):
  try:urllib.request.urlopen(base,timeout=1);break
  except Exception:time.sleep(.2)
 else:raise RuntimeError("Server failed to start")
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or None,args=["--no-sandbox"],headless=True)
  page=browser.new_page(viewport={"width":1440,"height":920});errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
  page.goto(base)
  page.evaluate("(game)=>localStorage.setItem('games',JSON.stringify(game))",{gid:{"id":gid,"value":{"title":"Illustrated QA","monsters":[],"npcs":[],"customEntries":[],"messages":[],"timers":[],"ships":[]}}})
  page.goto(base+"/warden/"+gid+"/library")
  page.get_by_role("button",name="+ Create pack",exact=True).click()
  page.get_by_role("button",name="+ Add",exact=True).click()
  page.get_by_role("button",name="Artwork",exact=True).click()
  raw=json.loads((ROOT/"examples/demo.illustrated/content.json").read_text())[0]["images"]["artwork"]
  page.get_by_label("Upload Illustration",exact=True).set_input_files({"name":"test.webp","mimeType":"image/webp","buffer":base64.b64decode(raw.split(",")[1])})
  page.locator(".cp-art-slot-preview img").first.wait_for()
  assert page.locator(".cp-art-slot-preview img").first.evaluate("(e)=>e.complete && e.naturalWidth>0")
  assert page.evaluate("JSON.parse(localStorage.getItem('mothership-content-studio-drafts-v2'))[0].pack.manifest.schemaVersion")==2
  page.reload()
  page.get_by_role("button",name="Content Studio",exact=True).click()
  page.get_by_role("button",name="New weapon",exact=False).first.click()
  page.get_by_role("button",name="Artwork",exact=True).click()
  page.locator(".cp-art-slot-preview img").first.wait_for()
  page.locator('input[type=file][accept=".moshpack,.zip"]').set_input_files(str(ROOT/"examples/demo.illustrated-1.0.0.moshpack"))
  page.get_by_role("button",name="Install package",exact=True).click()
  page.get_by_role("button",name="Activate for campaign",exact=True).click()
  page.get_by_role("button",name="Browse contents",exact=True).click()
  page.get_by_role("button",name="Iona Venn",exact=False).first.click()
  page.get_by_role("button",name="Save portrait to library",exact=True).click()
  page.get_by_text("Saved to portrait library.",exact=True).wait_for()
  page.get_by_role("button",name="Save map token to library",exact=True).click()
  page.get_by_text("Saved to map asset library.",exact=True).wait_for()
  page.get_by_role("button",name="Add to campaign",exact=True).click()
  page.get_by_text("Copied into campaign as a private editable record.",exact=True).wait_for()
  page.get_by_role("button",name="Relay 17 maintenance bay",exact=False).first.click()
  page.get_by_role("button",name="Add to campaign",exact=True).click()
  page.set_viewport_size({"width":390,"height":844})
  assert page.locator(".cp-workspace").evaluate("(e)=>e.scrollWidth<=e.clientWidth+1")
  assert not errors,errors
  browser.close()
  print("PASS upload, preview, schema migration, draft reload, demo import, activation, portrait/token library reuse, private campaign copies, narrow viewport")
finally:
 try:os.killpg(server.pid,signal.SIGTERM)
 except ProcessLookupError:pass
