"""Browser smoke test: drafts, review, installation, responsive layout. Build first."""
import os, subprocess, time, urllib.request, signal
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
base="http://127.0.0.1:4173"
gid="12345678-1234-1234-1234-123456789abc"
server=subprocess.Popen(["node","server/multiplayer.mjs"],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,start_new_session=True,env={**os.environ,"PORT":"4173","HOST":"127.0.0.1"})
try:
 for _ in range(50):
  try:urllib.request.urlopen(base,timeout=1);break
  except Exception:time.sleep(.2)
 else:raise RuntimeError("Server failed to start")
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or None,args=["--no-sandbox"],headless=True)
  page=browser.new_page(viewport={"width":1440,"height":920});errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
  page.goto(base)
  page.evaluate("(game)=>localStorage.setItem('games',JSON.stringify(game))",{gid:{"id":gid,"value":{"title":"Content QA","monsters":[],"npcs":[],"customEntries":[],"messages":[],"timers":[],"ships":[]}}})
  page.goto(base+"/warden/"+gid+"/library")
  page.get_by_role("button",name="+ Create pack",exact=True).click()
  page.get_by_role("button",name="+ Add",exact=True).click()
  page.get_by_label("Name",exact=False).first.fill("QA salvage cutter")
  page.get_by_role("button",name="Game mechanics",exact=True).click()
  page.get_by_label("Amount",exact=True).fill("3")
  page.get_by_role("button",name="Package settings",exact=True).click()
  page.get_by_label("Package name",exact=False).fill("QA pack")
  page.get_by_label("Author / creator",exact=False).fill("QA")
  page.get_by_label("License",exact=False).fill("CC0-1.0")
  page.reload()
  page.get_by_role("button",name="Content Studio",exact=True).click()
  page.get_by_role("button",name="QA salvage cutter",exact=False).click()
  page.get_by_role("button",name="Game mechanics",exact=True).click()
  assert page.get_by_label("Amount",exact=True).input_value()=="3"
  page.get_by_role("button",name="Review & publish",exact=True).click()
  page.get_by_role("button",name="Review installation",exact=True).click()
  page.get_by_role("button",name="Install package",exact=True).click()
  page.get_by_role("button",name="Activate for campaign",exact=True).click()
  page.get_by_role("button",name="Deactivate",exact=True).wait_for()
  page.set_viewport_size({"width":390,"height":844})
  page.get_by_role("button",name="Browse",exact=True).click()
  page.get_by_label("Search content",exact=True).fill("QA salvage cutter")
  page.get_by_role("button",name="QA salvage cutter",exact=False).click()
  assert page.locator(".cp-workspace").evaluate("(e)=>e.scrollWidth<=e.clientWidth+1")
  assert not errors,errors
  browser.close()
  print("PASS draft editing, reload, validation, installation, activation, narrow layout")
finally:
 try:os.killpg(server.pid,signal.SIGTERM)
 except ProcessLookupError:pass
